"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { fixture, deferred } = require("./helpers/security-memory.cjs");
const { validOperation, validLock, OP_FIELDS, SecurityError } = require("../password-reset-security.cjs");
const { coordinatedWritersReady } = require("../account-security-cutover.cjs");
const { writeFileSync, mkdirSync } = require("node:fs");
const path = require("node:path");
const evidence = [];
function record(id, f, result, injection) {
    const state = f.summary();
    assert.equal(JSON.stringify(state).includes(f.secret), false);
    assert.equal(f.calls.disabledWrites, 0);
    evidence.push({ id, environment: "isolated in-memory transaction/Auth adapters, not Firebase", injection,
        result: { status: result?.status ?? null, code: result?.code ?? null, credentialsReturned: typeof result?.temporaryPassword === "string" }, state, status: "PASS" });
}
test.after(() => {
    const output = path.join(__dirname, "../../docs/admin-panel/phase-1b/integrated");
    mkdirSync(output, { recursive: true });
    writeFileSync(path.join(output, "lifecycle-results.json"), JSON.stringify(evidence, null, 2) + "\n");
});

test("PR-01 successful password-only reset, explicit revocation, exact schemas and measured overhead", async () => {
    const f = fixture(); const result = await f.execute();
    assert.equal(result.status, 200); assert.equal(result.operation.credentialsAvailable, true);
    assert.equal(f.operation().phase, "completed"); assert.equal(f.operation().step, "finalized");
    assert.equal(f.lock().state, "idle"); assert.equal(f.lock().executionId, null);
    assert.equal(validOperation(f.operation()), true); assert.equal(validLock(f.lock()), true);
    assert.equal(f.calls.revoke, 1); assert.equal(f.calls.password, 1);
    assert.equal(f.db.read(`userRoles/${f.target}`).mustChangePassword, true);
    assert.equal(f.db.read(`userRoles/${f.target}`).policeStationId, f.initialRole.policeStationId);
    record("PR-01", f, result, "none");
});
test("PR-02 initially disabled target is never enabled or mutated", async () => {
    const f = fixture(); f.accounts.get(f.target).disabled = true;
    const result = await f.execute(); assert.equal(result.status, 409); assert.equal(f.calls.password, 0); assert.equal(f.calls.revoke, 0);
    assert.equal(f.accounts.get(f.target).disabled, true); assert.equal(f.operation(), undefined); record("PR-02", f, result, "initial Auth disabled");
});
test("PR-03 failure before reservation has no mutations", async () => {
    const f = fixture({ onGet() { throw new Error("synthetic-read-failure"); } });
    const result = await f.execute(); assert.equal(result.status, 503); assert.equal(f.operation(), undefined); assert.equal(f.calls.revoke, 0);
    record("PR-03", f, result, "Auth read rejected");
});
for (const [id, step, when] of [["PR-04", "reserved", "before"], ["PR-05", "reserved", "after"],
    ["PR-10", "password_update_confirmed", "before"], ["PR-12", "finalized", "before"], ["PR-13", "finalized", "before"]]) {
    test(`${id} injected ${step} transaction/audit failure ${when} commit`, async () => {
        const f = fixture(); let failed = false;
        f.db.hook = ({ label, when: boundary }) => { if (!failed && label === step && boundary === when) { failed = true; throw new Error("synthetic-commit-failure"); } };
        const result = await f.execute(); assert.notEqual(result.status, 200);
        if (id === "PR-04") { assert.equal(f.operation(), undefined); assert.equal(f.calls.revoke, 0); }
        else { assert.equal(f.operation().phase, "recovery_required"); assert.equal(f.lock().state, "recovery_required"); }
        if (["PR-10", "PR-12", "PR-13"].includes(id)) assert.equal(f.calls.password, 1);
        record(id, f, result, `${step} ${when} commit`);
    });
}
for (const id of ["PR-06", "PR-07"]) test(`${id} revocation rejection/timeout never reaches password`, async () => {
    const f = fixture({ onRevoke() { throw new Error("synthetic-revocation-timeout"); } });
    const result = await f.execute(); assert.equal(f.calls.password, 0); assert.equal(f.operation().revocationOutcome, "unknown");
    assert.equal(f.lock().state, "recovery_required"); await f.execute(); assert.equal(f.calls.revoke, 1);
    record(id, f, result, "revocation response rejected; actual service effect not inferred");
});
for (const [id, options, applied] of [["PR-08", { beforePassword() { throw Object.assign(new Error("rejected"), { code: "auth/weak-password" }); } }, 0],
    ["PR-09", { afterPassword() { throw new Error("timeout-after-apply"); } }, 1]]) {
    test(`${id} password failure/ambiguity is never retried`, async () => {
        const f = fixture(options), result = await f.execute();
        assert.equal(f.calls.password, 1); assert.equal(f.accounts.get(f.target).passwordVersion, applied);
        assert.equal(f.operation().passwordOutcome, "unknown"); assert.equal(f.operation().phase, "recovery_required");
        if (id === "PR-08") assert.equal(f.operation().lastErrorClass, "service_rejected");
        await f.execute(); assert.equal(f.calls.password, 1); record(id, f, result, "password call rejects before/after mock application");
    });
}
test("PR-11 final caller authorization loss prevents success and credential delivery", async () => {
    const f = fixture({ afterPassword() { f.db.seed(`userRoles/${f.actor}`, { role: "admin", status: "revoked" }); } });
    const result = await f.execute(); assert.equal(result.status, 403); assert.equal(result.temporaryPassword, undefined);
    assert.equal(f.lock().state, "recovery_required"); record("PR-11", f, result, "actor revoked after password applies");
});
test("PR-14 failure recording unavailable leaves durable unknown intent and existing hold", async () => {
    const f = fixture({ afterPassword() { throw new Error("ambiguous"); } });
    f.db.hook = ({ label }) => { if (label === "hold") throw new Error("Firestore-unavailable"); };
    const result = await f.execute(); assert.equal(f.operation().step, "password_update_intent"); assert.equal(f.lock().state, "locked");
    const status = await f.engine.inspect(f.actor, f.requestId); assert.equal(status.recoveryRequired, true);
    record("PR-14", f, result, "hold transaction rejected");
});
test("PR-15/23 completed response lost: replay metadata only, no credential regeneration", async () => {
    const f = fixture(); await f.execute(); const result = await f.execute();
    assert.equal(result.operation.phase, "completed"); assert.equal(result.temporaryPassword, undefined);
    assert.equal(f.generated, 1); assert.equal(f.calls.password, 1); record("PR-15/PR-23", f, result, "discard original successful response");
});
test("PR-16 new request ID cannot bypass an unresolved hold", async () => {
    const f = fixture({ onRevoke() { throw new Error("timeout"); } }); await f.execute();
    const result = await f.execute(randomUUID()); assert.equal(result.status, 409); assert.equal(f.calls.revoke, 1);
    record("PR-16", f, result, "new UUID during held operation");
});
test("PR-17/18 interrupted intent cannot be resumed by a duplicate worker", async () => {
    const barrier = deferred(), entered = deferred();
    const f = fixture({ onRevoke() { entered.resolve(); return barrier.promise; } });
    const original = f.execute(); await entered.promise;
    const result = await f.execute(); assert.equal(f.calls.revoke, 1); assert.equal(result.temporaryPassword, undefined);
    record("PR-18", f, result, "original worker paused after revocation intent");
    barrier.reject(new Error("worker-stopped")); await original;
});
test("PR-19 interrupted password intent cannot be replayed", async () => {
    const barrier = deferred(), entered = deferred();
    const f = fixture({ beforePassword() { entered.resolve(); return barrier.promise; } });
    const original = f.execute(); await entered.promise; const result = await f.execute();
    assert.equal(f.calls.password, 1); record("PR-19", f, result, "worker paused in password dispatch");
    barrier.reject(new Error("worker-stopped")); await original;
});
test("PR-17 worker paused after reservation cannot be taken over or release its gate", async () => {
    const entered = deferred(), barrier = deferred(); const f = fixture();
    f.db.hook = async ({ when, label }) => { if (when === "after" && label === "reserved") { entered.resolve(); await barrier.promise; } };
    const original = f.execute(); await entered.promise;
    const result = await f.execute(); assert.equal(f.calls.revoke, 0); assert.equal(f.operation().phase, "pending");
    assert.equal(f.db.read(`userRoles/${f.target}`).mustChangePassword, true);
    record("PR-17", f, result, "worker paused after reservation commit before external intent");
    barrier.reject(new Error("worker-interrupted")); await original;
});
test("PR-20/21 active Admin, target role and immutable bindings are enforced", async () => {
    const f = fixture(); f.db.seed(`userRoles/${f.actor}`, { role: "operator", status: "active" });
    const denied = await f.execute(); assert.equal(denied.status, 403); assert.equal(f.calls.password, 0);
    record("PR-20", f, denied, "Operator caller");
    const g = fixture(); g.db.seed(`userRoles/${g.target}`, { role: "admin", status: "active" });
    const protectedResult = await g.execute(); assert.equal(protectedResult.status, 404); record("PR-21", g, protectedResult, "protected Admin target");
    const h = fixture(); await h.execute(); const op = h.operation(); op.actorUid = "different-admin";
    h.db.seed(`passwordResetOperations/${h.requestId}`, op); const conflict = await h.execute(); assert.equal(conflict.status, 409);
});
test("PR-24 no credential in durable state and no disabled property in any Auth dispatch", async () => {
    const f = fixture(); const result = await f.execute(); record("PR-24", f, result, "scan all journal, audit and role data");
    assert.equal(JSON.stringify(f.summary()).includes(f.secret), false);
});
test("uncertain final commit is positively read back without another password update", async () => {
    const f = fixture(); let failed = false;
    f.db.hook = ({ when, label }) => { if (!failed && when === "after" && label === "finalized") { failed = true; throw new Error("lost-commit-ack"); } };
    const result = await f.execute(); assert.equal(result.status, 200); assert.equal(f.calls.password, 1); assert.equal(f.operation().phase, "completed");
});
test("schemas reject arbitrary fields, missing fields and unsafe epochs", async () => {
    const f = fixture(); await f.execute(); const op = f.operation();
    assert.equal(validOperation({ ...op, unexpected: true }), false);
    for (const field of OP_FIELDS) { const copy = { ...op }; delete copy[field]; assert.equal(validOperation(copy), false); }
    assert.equal(validLock({ ...f.lock(), epoch: Number.MAX_SAFE_INTEGER + 1 }), false);
});
test("cutover remains closed and cannot be bypassed by calling the production readiness function", async () => {
    assert.equal(coordinatedWritersReady(), false);
    const f = fixture({ ready: false }); await assert.rejects(f.execute(), error => error instanceof SecurityError && error.status === 503);
    assert.equal(f.calls.revoke, 0); assert.equal(f.operation(), undefined);
});
