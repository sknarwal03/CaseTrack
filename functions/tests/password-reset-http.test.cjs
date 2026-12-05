"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { fixture } = require("./helpers/security-memory.cjs");
const { createPasswordResetEndpoints } = require("../password-reset-http.cjs");

function response() { return { statusCode: 200, headers: {}, status(code) { this.statusCode = code; return this; },
    set(name, value) { this.headers[name] = value; return this; }, json(body) { this.body = body; return this; }, end() {} }; }
function request(f, overrides = {}) { return { method: "POST", headers: { authorization: "Bearer synthetic-token", "idempotency-key": f.requestId },
    body: { uid: f.target, requestId: f.requestId }, ...overrides }; }

test("HTTP success, metadata-only replay, legacy contract and idempotency mismatch", async () => {
    const f = fixture();
    const endpoints = createPasswordResetEndpoints({ security: f.engine, cors: () => true, authorize: async () => f.actor });
    const first = response(); await endpoints.reset(request(f), first);
    assert.equal(first.statusCode, 200); assert.equal(first.body.operation.credentialsAvailable, true);
    assert.equal(first.headers["Cache-Control"], "no-store, max-age=0");
    const replay = response(); await endpoints.reset(request(f), replay); assert.equal(replay.body.temporaryPassword, undefined);
    const legacy = response(); await endpoints.reset(request(f, { body: { uid: f.target } }), legacy); assert.equal(legacy.statusCode, 426);
    const mismatch = response(); await endpoints.reset(request(f, { headers: { "idempotency-key": "wrong" } }), mismatch); assert.equal(mismatch.statusCode, 400);
    const injectedActor = response(); await endpoints.reset(request(f, { body: { uid: f.target, requestId: f.requestId, actorUid: "injected" } }), injectedActor);
    assert.equal(injectedActor.statusCode, 400); assert.equal(f.calls.password, 1);
});
test("PR-22 reconciliation is unavailable even to an active Admin; no state changes", async () => {
    const f = fixture(); const endpoints = createPasswordResetEndpoints({ security: f.engine, cors: () => true, authorize: async () => f.actor });
    const before = JSON.stringify(f.summary()); const result = response();
    await endpoints.reconcile(request(f, { body: { action: "force_unlock", operationId: f.requestId } }), result);
    assert.equal(result.statusCode, 503); assert.equal(result.body.code, "reconciliation_unavailable"); assert.equal(JSON.stringify(f.summary()), before);
});

function rootHandlers(f) {
    const auth = { ...f.auth, async verifyIdToken(token, checkRevoked) {
        assert.equal(checkRevoked, true);
        if (token === "revoked-token") throw Object.assign(new Error("not-for-output"), { code: "auth/id-token-revoked" });
        return { uid: f.actor };
    } };
    const exports = {};
    const context = { exports, Buffer, process: { env: { ADMIN_PANEL_ALLOWED_ORIGINS: "https://synthetic.invalid" } }, console: { error() {} },
        require(name) {
            if (name.startsWith("./")) return require("../" + name.slice(2));
            if (name === "node:crypto") return require(name);
            if (name === "firebase-admin/app") return { initializeApp: () => ({}) };
            if (name === "firebase-admin/auth") return { getAuth: () => auth };
            if (name === "firebase-admin/firestore") return { getFirestore: () => f.db, FieldValue: f.fieldValue, FieldPath: { documentId: () => "__name__" } };
            if (name === "firebase-functions/v2/https") return { onRequest: (_, handler) => handler };
            throw new Error("Unexpected import");
        }
    };
    vm.createContext(context); vm.runInContext(fs.readFileSync(path.join(__dirname, "../admin-role-management.cjs"), "utf8"), context);
    return exports;
}
for (const mode of ["missing", "revoked-token", "operator", "inactive-admin", "password-pending-admin"]) {
    test(`actual root status/reset/reconciliation authorization rejects ${mode}`, async () => {
        const f = fixture();
        if (mode === "operator") f.db.seed(`userRoles/${f.actor}`, f.initialRole);
        if (mode === "inactive-admin") f.db.seed(`userRoles/${f.actor}`, { role: "admin", status: "revoked" });
        if (mode === "password-pending-admin") f.db.seed(`userRoles/${f.actor}`, { role: "admin", status: "active", mustChangePassword: true });
        const handlers = rootHandlers(f);
        for (const [name, method] of [["resetOperatorPassword", "POST"], ["getPasswordResetOperation", "GET"], ["reconcilePasswordResetOperation", "POST"]]) {
            const res = response();
            await handlers[name](request(f, { method, query: { operationId: f.requestId }, headers: { authorization: mode === "missing" ? "" : `Bearer ${mode === "revoked-token" ? mode : "synthetic-token"}` } }), res);
            assert.equal(res.statusCode, ["missing", "revoked-token"].includes(mode) ? 401 : 403);
            assert.equal(res.headers["Cache-Control"], "no-store, max-age=0");
        }
        assert.equal(f.calls.password, 0); assert.equal(f.operation(), undefined);
    });
}
test("actual production root reset stays cutover-blocked, while authorized status is safe", async () => {
    const f = fixture(); const handlers = rootHandlers(f); const res = response();
    await handlers.resetOperatorPassword(request(f), res);
    assert.equal(res.statusCode, 503); assert.equal(res.body.code, "coordination_cutover_required"); assert.equal(f.calls.password, 0);
    await f.execute(); const status = response();
    await handlers.getPasswordResetOperation(request(f, { method: "GET", query: { operationId: f.requestId } }), status);
    assert.equal(status.statusCode, 200); assert.equal(status.body.operation.credentialsAvailable, false);
    assert.equal(JSON.stringify(status.body).includes(f.secret), false);
    assert.equal(Object.hasOwn(status.body.operation, "executionId"), false);
});
