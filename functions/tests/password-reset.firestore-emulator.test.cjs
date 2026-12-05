"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID, randomBytes } = require("node:crypto");
const { initializeApp, deleteApp } = require("firebase-admin/app");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");
const { getAuth } = require("firebase-admin/auth");
const { createPasswordResetSecurity } = require("../password-reset-security.cjs");
const ready = /^(127\.0\.0\.1|localhost):\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST || "")
    && /^(127\.0\.0\.1|localhost):\d+$/.test(process.env.FIREBASE_AUTH_EMULATOR_HOST || "")
    && /^demo-/.test(process.env.GCLOUD_PROJECT || "");

test("isolated real Firestore/Auth emulator: reset, contention, replay, disabled target", {
    skip: !ready ? "Requires explicit demo project and loopback Auth/Firestore emulators" : false, timeout: 90000
}, async () => {
    const app = initializeApp({ projectId: process.env.GCLOUD_PROJECT }, `phase1b-${randomUUID()}`);
    const db = getFirestore(app), auth = getAuth(app);
    const actor = `p1b-admin-${randomUUID()}`, target = `p1b-operator-${randomUUID()}`;
    const requestId = randomUUID(); let passwordCalls = 0, revokeCalls = 0;
    const initialPassword = randomBytes(24).toString("base64url");
    try {
        await auth.createUser({ uid: target, email: `${target}@example.test`, password: initialPassword });
        await db.collection("userRoles").doc(actor).set({ role: "admin", status: "active" });
        await db.collection("userRoles").doc(target).set({ role: "operator", status: "active", securityRevision:0, passwordResetGateOwner:null, policeStationId: "synthetic-station", mustChangePassword: false });
        const service = createPasswordResetSecurity({ db, fieldValue: FieldValue, coordinatedWritersReady: () => true,
            auth: {
                getUser: uid => auth.getUser(uid),
                revokeRefreshTokens: async uid => { revokeCalls++; return auth.revokeRefreshTokens(uid); },
                updateUser: async (uid, fields) => {
                    assert.deepEqual(Object.keys(fields), ["password"]); passwordCalls++;
                    return auth.updateUser(uid, fields);
                }
            }
        });
        const results = await Promise.all([service.execute(actor, target, requestId), service.execute(actor, target, requestId)]);
        assert.equal(results.filter(result => result.temporaryPassword).length, 1);
        assert.equal(passwordCalls, 1); assert.equal(revokeCalls, 1);
        assert.equal((await auth.getUser(target)).disabled, false);
        assert.equal((await db.collection("passwordResetOperations").doc(requestId).get()).data().phase, "completed");
        assert.equal((await db.collection("accountSecurityOperations").doc(target).get()).data().state, "idle");
        const replay = await service.execute(actor, target, requestId);
        assert.equal(replay.temporaryPassword, undefined); assert.equal(passwordCalls, 1);
        await auth.updateUser(target, { disabled: true }); // Synthetic fixture security action, never reset code.
        const rejected = await service.execute(actor, target, randomUUID());
        assert.equal(rejected.status, 409); assert.equal((await auth.getUser(target)).disabled, true); assert.equal(passwordCalls, 1);
        // Real emulator persistence/dispatch verified; not a claim about production ID-token revocation semantics.
    } finally {
        // Data is confined to a disposable demo emulator. No pre-existing record
        // is deleted here; stopping the test-owned emulator discards its state.
        await deleteApp(app);
    }
});
