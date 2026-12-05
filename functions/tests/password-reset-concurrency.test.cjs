"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { fixture, deferred } = require("./helpers/security-memory.cjs");

test("CC-01 different resets for same UID: one owner and one application dispatch", async () => {
    const entered = deferred(), barrier = deferred(); const f = fixture({ onRevoke() { entered.resolve(); return barrier.promise; } });
    const original = f.execute(); await entered.promise;
    const competing = await f.execute(randomUUID()); assert.equal(competing.status, 409); assert.equal(f.calls.revoke, 1);
    barrier.resolve(); assert.equal((await original).status, 200); assert.equal(f.calls.password, 1);
});
test("CC-02 concurrent same-ID requests: replay does not resume an existing intent", async () => {
    const entered = deferred(), barrier = deferred(); const f = fixture({ onRevoke() { entered.resolve(); return barrier.promise; } });
    const original = f.execute(); await entered.promise;
    const duplicate = await f.execute(); assert.equal(duplicate.temporaryPassword, undefined); assert.equal(f.calls.revoke, 1);
    barrier.resolve(); await original; assert.equal(f.calls.password, 1);
});
test("CC-03 different UIDs make progress while another Auth request is pending", async () => {
    const entered = deferred(), barrier = deferred(); let paused = true;
    const f = fixture({ onRevoke() { if (paused) { paused = false; entered.resolve(); return barrier.promise; } } });
    const other = "synthetic-other";
    f.db.seed(`userRoles/${other}`, f.initialRole);
    f.accounts.set(other, { uid: other, email: "other@example.test", disabled: false, passwordVersion: 0 });
    const original = f.execute(); await entered.promise;
    const independent = await f.execute(randomUUID(), other); assert.equal(independent.status, 200);
    barrier.resolve(); await original; assert.equal(f.calls.password, 2);
});
test("CC-13 stale execution ID cannot finalize or clear a changed ownership record", async () => {
    const entered = deferred(), barrier = deferred(); const f = fixture({ onRevoke() { entered.resolve(); return barrier.promise; } });
    const original = f.execute(); await entered.promise;
    const lock = f.lock(); lock.executionId = randomUUID(); lock.epoch++;
    f.db.seed(`accountSecurityOperations/${f.target}`, lock);
    barrier.resolve(); const result = await original; assert.equal(result.status, 409);
    assert.equal(f.lock().executionId, lock.executionId); assert.equal(f.lock().epoch, lock.epoch); assert.equal(f.lock().state, "locked");
    assert.equal(f.calls.password, 0);
});
test("CC-14 suspension adapter invalidates in-flight reset, preserves hold and disabled state", async () => {
    const entered = deferred(), barrier = deferred(); const f = fixture({ beforePassword() { entered.resolve(); return barrier.promise; } });
    const original = f.execute(); await entered.promise;
    await f.db.runTransaction(async tx => {
        const applyInvalidation = await f.engine.prepareSuspension(tx, f.target);
        tx.update(f.db.collection("userRoles").doc(f.target), { status: "revoked" }); applyInvalidation();
    });
    f.accounts.get(f.target).disabled = true;
    barrier.resolve(); const result = await original;
    assert.equal(result.temporaryPassword, undefined); assert.equal(f.accounts.get(f.target).disabled, true);
    assert.equal(f.lock().state, "recovery_required"); assert.equal(f.lock().epoch, 2);
    assert.equal(f.operation().phase, "recovery_required"); assert.equal(f.calls.disabledWrites, 0);
});
test("CC-15 actor authority loss before password intent prevents password dispatch", async () => {
    const entered = deferred(), barrier = deferred(); const f = fixture({ onRevoke() { entered.resolve(); return barrier.promise; } });
    const original = f.execute(); await entered.promise;
    f.db.seed(`userRoles/${f.actor}`, { role: "admin", status: "revoked" }); barrier.resolve();
    assert.equal((await original).status, 403); assert.equal(f.calls.password, 0);
});
test("CC-18 retryable transaction callback never contains an Auth mutation", async () => {
    const f = fixture(); f.db.retryNext = true; const result = await f.execute();
    assert.equal(result.status, 200); assert.equal(f.db.metrics.retries, 1); assert.equal(f.calls.revoke, 1); assert.equal(f.calls.password, 1);
});
test("shared availability guard rejects active and unresolved ownership without releasing it", async () => {
    const f = fixture({ onRevoke() { throw new Error("uncertain"); } }); await f.execute();
    await assert.rejects(f.db.runTransaction(tx => f.engine.assertAvailable(tx, f.target)), error => error.code === "account_security_hold");
    assert.equal(f.lock().state, "recovery_required");
});
test("existing consuming setup blocks reservation; other setup states remain policy-blocked", async () => {
    for (const status of ["consuming", "issued", "used"]) {
        const f = fixture(); f.db.seed(`operatorSetupActionCodes/${f.target}`, { status });
        const result = await f.execute(); assert.notEqual(result.status, 200); assert.equal(f.calls.revoke, 0); assert.equal(f.operation(), undefined);
    }
});
test("new audit cannot overwrite a reserved-event collision", async () => {
    const f = fixture(); const auditPath = `userRoles/${f.target}/history/${f.requestId}-reserved`;
    f.db.seed(auditPath, { preserved: true }); const result = await f.execute();
    assert.notEqual(result.status, 200); assert.deepEqual(f.db.read(auditPath), { preserved: true }); assert.equal(f.calls.password, 0);
});
