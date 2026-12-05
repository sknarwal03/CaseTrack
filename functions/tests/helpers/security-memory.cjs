"use strict";
const { randomUUID } = require("node:crypto");
const { createPasswordResetSecurity } = require("../../password-reset-security.cjs");
class Stamp {
    constructor(value) { this.value = value; }
    toMillis() { return this.value; }
    toJSON() { return this.value; }
}
const clone = value => value instanceof Stamp ? new Stamp(value.value) : Array.isArray(value) ? value.map(clone)
    : value && typeof value === "object" ? Object.fromEntries(Object.entries(value).map(([key, item]) => [key, clone(item)])) : value;
const deferred = () => { let resolve, reject; const promise = new Promise((a, b) => { resolve = a; reject = b; }); return { promise, resolve, reject }; };

function memoryDb() {
    const documents = new Map(), versions = new Map(), metrics = { reads: 0, writes: 0, transactions: 0, retries: 0 };
    let sequence = 1, tail = Promise.resolve();
    const marker = { __serverTimestamp: true };
    const stamp = value => value === marker || value?.__serverTimestamp === true || value?.methodName === "FieldValue.serverTimestamp" ? new Stamp(sequence)
        : value?.methodName === "FieldValue.delete" ? {__delete:true} : value instanceof Stamp ? clone(value) : Array.isArray(value) ? value.map(stamp) : value && typeof value === "object"
            ? Object.fromEntries(Object.entries(value).map(([key, item]) => [key, stamp(item)])) : value;
    const snapshot = reference => ({ exists: documents.has(reference.path),
        data: () => clone(documents.get(reference.path)), updateTime: new Stamp(versions.get(reference.path) || 1) });
    const ref = path => ({ path, id:path.split("/").at(-1), collection: name => ({ doc: id => ref(`${path}/${name}/${id}`) }),
        async get() { metrics.reads++; return snapshot(this); } });
    const db = {
        documents, metrics, hook: null, retryNext: false,
        collection: name => ({ doc: id => ref(`${name}/${id}`) }),
        seed(path, value) { documents.set(path, clone(value)); versions.set(path, sequence++); },
        read(path) { return clone(documents.get(path)); },
        async runTransaction(callback) {
            const previous = tail; const release = deferred(); tail = release.promise; await previous;
            try {
                metrics.transactions++;
                const makeTx = writes => {
                    let wrote = false;
                    return {
                        async get(reference) { if (wrote) throw new Error("read-after-write"); metrics.reads++; return snapshot(reference); },
                        create(reference, value) { wrote = true; writes.push({ mode: "create", path: reference.path, value }); },
                        set(reference, value) { wrote = true; writes.push({ mode: "set", path: reference.path, value }); },
                        update(reference, value) { wrote = true; writes.push({ mode: "update", path: reference.path, value }); }
                    };
                };
                if (db.retryNext) { db.retryNext = false; metrics.retries++; await callback(makeTx([])); }
                const writes = [], result = await callback(makeTx(writes));
                const operationWrite = writes.find(write => write.path.startsWith("passwordResetOperations/"));
                const label = operationWrite?.value.phase === "recovery_required" ? "hold" : operationWrite?.value.step || "other";
                await db.hook?.({ when: "before", label, writes });
                for (const write of writes) {
                    if (write.mode === "create" && documents.has(write.path)) throw new Error("already-exists");
                    if (write.mode === "update" && !documents.has(write.path)) throw new Error("not-found");
                }
                sequence++;
                for (const write of writes) {
                    const materialized=stamp(write.mode === "update" ? { ...documents.get(write.path), ...write.value } : write.value);
                    for(const key of Object.keys(materialized))if(materialized[key]?.__delete || materialized[key]?._methodName==="FieldValue.delete")delete materialized[key];
                    documents.set(write.path,materialized);
                    versions.set(write.path, sequence); metrics.writes++;
                }
                await db.hook?.({ when: "after", label, writes });
                return result;
            } finally { release.resolve(); }
        }
    };
    return { db, fieldValue: { serverTimestamp: () => marker, delete:()=>({__delete:true}) } };
}

function fixture(options = {}) {
    const { db, fieldValue } = memoryDb();
    const actor = "synthetic-admin", target = "synthetic-operator", requestId = randomUUID();
    const initialRole = { role: "operator", status: "active", policeStationId: "synthetic-station", mustChangePassword: false, securityRevision:0, passwordResetGateOwner:null };
    db.seed(`userRoles/${actor}`, { role: "admin", status: "active" });
    db.seed(`userRoles/${target}`, initialRole);
    const accounts = new Map([[target, { uid: target, email: "synthetic@example.test", disabled: false, passwordVersion: 0 }]]);
    const calls = { get: 0, revoke: 0, password: 0, disabledWrites: 0 };
    const auth = {
        async getUser(uid) { calls.get++; await options.onGet?.(uid, calls.get); const account = accounts.get(uid); if (!account) throw new Error("missing-account"); return { ...account }; },
        async revokeRefreshTokens(uid) { calls.revoke++; await options.onRevoke?.(uid); },
        async updateUser(uid, fields) {
            if (Object.hasOwn(fields, "disabled")) { calls.disabledWrites++; throw new Error("forbidden-disabled-write"); }
            if (Object.keys(fields).join() !== "password") throw new Error("unexpected-auth-fields");
            calls.password++;
            await options.beforePassword?.(uid);
            accounts.get(uid).passwordVersion++;
            await options.afterPassword?.(uid);
        }
    };
    let generated = 0, initialState = null;
    const secret = `Synthetic-in-memory-${randomUUID()}`;
    const engine = createPasswordResetSecurity({ db, auth, fieldValue, coordinatedWritersReady: () => options.ready !== false,
        passwordFactory: () => { generated++; return secret; } });
    return { db, fieldValue, actor, target, requestId, auth, calls, accounts, engine, initialRole,
        get generated() { return generated; }, secret,
        execute: (id = requestId, uid = target) => {
            if (!initialState) initialState = { auth: { ...accounts.get(uid) }, role: db.read(`userRoles/${uid}`),
                operation: db.read(`passwordResetOperations/${id}`) || null, coordination: db.read(`accountSecurityOperations/${uid}`) || null };
            return engine.execute(actor, uid, id);
        },
        operation: () => db.read(`passwordResetOperations/${requestId}`),
        lock: () => db.read(`accountSecurityOperations/${target}`),
        summary() { return { initialState, auth: { ...accounts.get(target) }, role: db.read(`userRoles/${target}`), operation: db.read(`passwordResetOperations/${requestId}`),
            coordination: db.read(`accountSecurityOperations/${target}`), audit: [...db.documents.entries()].filter(([path]) => path.includes('/history/')).map(([path, value]) => ({ path, value })),
            dispatch: { ...calls }, metrics: { ...db.metrics } }; }
    };
}
module.exports = { fixture, memoryDb, Stamp, deferred };
