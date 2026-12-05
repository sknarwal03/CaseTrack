"use strict";
const shared = require("./account-security.cjs");

const { randomUUID, randomBytes } = require("node:crypto");
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const UID = /^[A-Za-z0-9_-]{1,128}$/;
const PHASES = ["pending", "in_progress", "completed", "failed_safely_recovered", "recovery_required"];
const STEPS = ["reserved", "revocation_intent", "revocation_confirmed", "password_update_intent", "password_update_confirmed", "finalized"];
const OUTCOMES = ["not_attempted", "confirmed", "unknown"];
const STAGES = [null, "reservation", "revocation", "password_update", "final_validation", "finalization", "compensation", "reconciliation"];
const ERRORS = [null, "authorization_changed", "target_changed", "ownership_lost", "service_rejected", "service_unavailable", "outcome_unknown", "audit_unavailable", "state_conflict"];
const KINDS = ["password_reset", "role_transition", "operator_provisioning", "first_password_change", "setup_completion", "self_password_change"];
const OP_FIELDS = "schemaVersion action requestId actorUid targetUid executionId securityEpoch phase step originalDisabled originalMustChangePassword originalRole originalStatus originalPoliceStationId originalRoleUpdateTime passwordOutcome revocationOutcome lastFailureStage lastErrorClass createdAt updatedAt completedAt credentialReplayable".split(" ");
const LOCK_FIELDS = "schemaVersion epoch activeOperationId executionId actorUid operationKind state updatedAt".split(" ");
const AUDIT_FIELDS = "action operationId actorUid targetUid securityEpoch step occurredAt".split(" ");
const timestamp = value => value && typeof value.toMillis === "function" && Number.isFinite(value.toMillis());
const integer = value => Number.isSafeInteger(value) && value >= 0;
const exact = (value, fields) => value && typeof value === "object" && !Array.isArray(value)
    && Object.keys(value).length === fields.length && fields.every(field => Object.hasOwn(value, field));
const admin = role => role?.role === "admin" && role.status === "active" && role.mustChangePassword !== true
    && (role.policeStationId === undefined || role.policeStationId === null);
const station = role => typeof role?.policeStationId === "string" ? role.policeStationId : null;
const eligible = role => role?.role === "operator" && role.status === "active";

function validOperation(op) {
    return exact(op, op?.schemaVersion===2 ? [...OP_FIELDS,"gateSecurityRevision"] : OP_FIELDS) && [1,2].includes(op.schemaVersion) && (op.schemaVersion!==2 || integer(op.gateSecurityRevision)) && op.action === "temporary_password_reset"
        && UUID.test(op.requestId) && UUID.test(op.executionId) && typeof op.actorUid === "string" && op.actorUid.length > 0
        && UID.test(op.targetUid) && integer(op.securityEpoch) && PHASES.includes(op.phase) && STEPS.includes(op.step)
        && op.originalDisabled === false && typeof op.originalMustChangePassword === "boolean"
        && op.originalRole === "operator" && op.originalStatus === "active"
        && (op.originalPoliceStationId === null || typeof op.originalPoliceStationId === "string")
        && timestamp(op.originalRoleUpdateTime) && OUTCOMES.includes(op.passwordOutcome) && OUTCOMES.includes(op.revocationOutcome)
        && STAGES.includes(op.lastFailureStage) && ERRORS.includes(op.lastErrorClass)
        && timestamp(op.createdAt) && timestamp(op.updatedAt) && (op.completedAt === null || timestamp(op.completedAt))
        && op.credentialReplayable === false
        && (op.phase === "completed" || op.completedAt === null)
        && (op.phase !== "pending" || (op.step === "reserved" && op.passwordOutcome === "not_attempted" && op.revocationOutcome === "not_attempted"))
        && (op.phase !== "in_progress" || !["reserved", "finalized"].includes(op.step))
        && (op.phase !== "completed" || (op.step === "finalized" && timestamp(op.completedAt)
            && op.passwordOutcome === "confirmed" && op.revocationOutcome === "confirmed"));
}

function validLock(lock) {
    return exact(lock, LOCK_FIELDS) && lock.schemaVersion === 1 && integer(lock.epoch)
        && typeof lock.actorUid === "string" && lock.actorUid.length > 0 && timestamp(lock.updatedAt)
        && ["idle", "locked", "recovery_required"].includes(lock.state)
        && (lock.state === "idle"
            ? lock.activeOperationId === null && lock.executionId === null && lock.operationKind === null
            : UUID.test(lock.activeOperationId) && UUID.test(lock.executionId) && KINDS.includes(lock.operationKind));
}

class SecurityError extends Error {
    constructor(code, status = 409) { super(code); this.code = code; this.status = status; }
}
function requireState(condition, code = "state_conflict", status = 409) {
    if (!condition) throw new SecurityError(code, status);
}
function metadata(op) {
    requireState(validOperation(op));
    return { operationId: op.requestId, targetUid: op.targetUid, phase: op.phase, step: op.step,
        passwordOutcome: op.passwordOutcome, revocationOutcome: op.revocationOutcome,
        recoveryRequired: op.phase === "recovery_required" || op.step.endsWith("_intent"),
        credentialsAvailable: false, nextAction: op.phase === "completed" ? "completed_no_credential_replay" : "inspect_only" };
}

function createPasswordResetSecurity({ db, auth, fieldValue, uuid = randomUUID,
    passwordFactory = () => randomBytes(24).toString("base64url"), coordinatedWritersReady = () => false }) {
    const opRef = id => db.collection("passwordResetOperations").doc(id);
    const lockRef = uid => db.collection("accountSecurityOperations").doc(uid);
    const roleRef = uid => db.collection("userRoles").doc(uid);
    const eventRef = (uid, id, event) => roleRef(uid).collection("history").doc(`${id}-${event}`);
    const ts = () => fieldValue.serverTimestamp();
    const audit = (op, event) => ({ action: `password_reset_${event}`, operationId: op.requestId,
        actorUid: op.actorUid, targetUid: op.targetUid, securityEpoch: op.securityEpoch, step: op.step, occurredAt: ts() });
    const matches = (op, lock, ctx) => validOperation(op) && op.schemaVersion===2 && validLock(lock)
        && op.requestId === ctx.requestId && op.actorUid === ctx.actorUid && op.targetUid === ctx.targetUid
        && op.executionId === ctx.executionId && op.securityEpoch === ctx.securityEpoch
        && lock.state === "locked" && lock.operationKind === "password_reset" && lock.activeOperationId === ctx.requestId
        && lock.executionId === ctx.executionId && lock.epoch === ctx.securityEpoch && lock.actorUid === ctx.actorUid;

    async function state(tx, ctx) {
        const [operation, lock, actor, target] = await Promise.all([
            tx.get(opRef(ctx.requestId)), tx.get(lockRef(ctx.targetUid)), tx.get(roleRef(ctx.actorUid)), tx.get(roleRef(ctx.targetUid))
        ]);
        const op = operation.data(), coordination = lock.data();
        requireState(matches(op, coordination, ctx), "ownership_lost");
        requireState(admin(actor.data()), "authorization_changed", 403);
        requireState(eligible(target.data()) && station(target.data()) === op.originalPoliceStationId
            && target.data().mustChangePassword === true && shared.roleProof(target.data()) && target.data().securityRevision===op.gateSecurityRevision && target.data().passwordResetGateOwner?.operationId===op.requestId && target.data().passwordResetGateOwner?.executionId===op.executionId && target.data().passwordResetGateOwner?.securityEpoch===op.securityEpoch, "target_changed");
        return { op, coordination };
    }

    async function reserve(actorUid, targetUid, requestId, executionId, originalAuth) {
        return db.runTransaction(async tx => {
            const [operation, lock, actor, target, history, setup] = await Promise.all([
                tx.get(opRef(requestId)), tx.get(lockRef(targetUid)), tx.get(roleRef(actorUid)), tx.get(roleRef(targetUid)),
                tx.get(eventRef(targetUid, requestId, "reserved")), tx.get(db.collection("operatorSetupActionCodes").doc(targetUid))
            ]);
            requireState(admin(actor.data()), "authorization_changed", 403);
            if (operation.exists) {
                const op = operation.data();
                requireState(validOperation(op) && op.actorUid === actorUid && op.targetUid === targetUid, "operation_binding_conflict");
                return { replay: op };
            }
            requireState(!history.exists, "audit_unavailable");
            requireState(!lock.exists || (validLock(lock.data()) && lock.data().state === "idle"), "account_security_hold");
            requireState(eligible(target.data()) && target.updateTime && timestamp(target.updateTime), "target_changed", 404);
            requireState(originalAuth.uid === targetUid && !originalAuth.disabled && typeof originalAuth.email === "string", "target_changed", 409);
            requireState(shared.setupAllowsReset(setup), "setup_in_progress");
            if(setup.exists && setup.data().status==='used') {
                const t=setup.data(),attempt=await tx.get(lockRef(targetUid).collection('attempts').doc(t.securityOperationId));
                requireState(shared.validAttempt(attempt.data())&&attempt.data().phase==='completed'&&attempt.data().operationKind==='setup_completion'&&attempt.data().targetUid===targetUid&&attempt.data().operationId===t.securityOperationId&&attempt.data().executionId===t.securityExecutionId&&attempt.data().securityEpoch===t.securityEpoch,'setup_in_progress');
            }
            requireState(shared.roleProof(target.data()), "security_migration_required",503);
            const gateSecurityRevision=shared.revision(target.data());
            const epoch = (lock.exists ? lock.data().epoch : 0) + 1;
            requireState(integer(epoch), "state_conflict");
            const op = { schemaVersion: 2, gateSecurityRevision, action: "temporary_password_reset", requestId, actorUid, targetUid, executionId,
                securityEpoch: epoch, phase: "pending", step: "reserved", originalDisabled: false,
                originalMustChangePassword: target.data().mustChangePassword === true, originalRole: "operator", originalStatus: "active",
                originalPoliceStationId: station(target.data()), originalRoleUpdateTime: target.updateTime,
                passwordOutcome: "not_attempted", revocationOutcome: "not_attempted", lastFailureStage: null, lastErrorClass: null,
                createdAt: ts(), updatedAt: ts(), completedAt: null, credentialReplayable: false };
            tx.create(opRef(requestId), op);
            tx.set(lockRef(targetUid), { schemaVersion: 1, epoch, activeOperationId: requestId, executionId, actorUid,
                operationKind: "password_reset", state: "locked", updatedAt: ts() });
            tx.update(roleRef(targetUid), { mustChangePassword: true, securityRevision:gateSecurityRevision, passwordResetGateOwner:{operationId:requestId,executionId,securityEpoch:epoch}, updatedAt:ts() });
            tx.create(eventRef(targetUid, requestId, "reserved"), audit(op, "reserved"));
            return { ctx: { actorUid, targetUid, requestId, executionId, securityEpoch: epoch, policeStationId: station(target.data()) } };
        });
    }

    async function advance(ctx, expectedStep, nextStep, fields = {}) {
        await db.runTransaction(async tx => {
            const { op } = await state(tx, ctx);
            requireState(op.step === expectedStep && op.phase === (expectedStep === "reserved" ? "pending" : "in_progress"), "ownership_lost");
            tx.update(opRef(ctx.requestId), { ...fields, phase: "in_progress", step: nextStep, updatedAt: ts() });
        });
    }

    async function hold(ctx, stage, errorClass) {
        await db.runTransaction(async tx => {
            const [operation, lock, event] = await Promise.all([tx.get(opRef(ctx.requestId)), tx.get(lockRef(ctx.targetUid)),
                tx.get(eventRef(ctx.targetUid, ctx.requestId, "recovery_required"))]);
            const op = operation.data(), coordination = lock.data();
            if (!validOperation(op) || op.executionId !== ctx.executionId || op.actorUid !== ctx.actorUid
                || op.targetUid !== ctx.targetUid || ["completed", "failed_safely_recovered"].includes(op.phase)) return;
            tx.update(opRef(ctx.requestId), { phase: "recovery_required", lastFailureStage: STAGES.includes(stage) ? stage : "finalization",
                lastErrorClass: ERRORS.includes(errorClass) ? errorClass : "outcome_unknown", updatedAt: ts() });
            if (matches(op, coordination, ctx)) tx.update(lockRef(ctx.targetUid), { state: "recovery_required", updatedAt: ts() });
            if (!event.exists) tx.create(eventRef(ctx.targetUid, ctx.requestId, "recovery_required"), audit(op, "recovery_required"));
        });
    }

    async function finalize(ctx) {
        await db.runTransaction(async tx => {
            const event = await tx.get(eventRef(ctx.targetUid, ctx.requestId, "completed"));
            const { op } = await state(tx, ctx);
            requireState(!event.exists, "audit_unavailable");
            requireState(op.phase === "in_progress" && op.step === "password_update_confirmed"
                && op.passwordOutcome === "confirmed" && op.revocationOutcome === "confirmed");
            tx.update(roleRef(ctx.targetUid),{securityRevision:shared.increment(op.gateSecurityRevision),updatedAt:ts()});
            tx.update(opRef(ctx.requestId), { phase: "completed", step: "finalized", completedAt: ts(), updatedAt: ts() });
            tx.update(lockRef(ctx.targetUid), { state: "idle", activeOperationId: null, executionId: null, operationKind: null, updatedAt: ts() });
            tx.create(eventRef(ctx.targetUid, ctx.requestId, "completed"), audit({ ...op, step: "finalized" }, "completed"));
        });
    }

    async function completionConfirmed(ctx) {
        const [operation, lock, event] = await Promise.all([opRef(ctx.requestId).get(), lockRef(ctx.targetUid).get(), eventRef(ctx.targetUid, ctx.requestId, "completed").get()]);
        const op = operation.data(), coordination = lock.data(), history = event.data();
        return validOperation(op) && op.phase === "completed" && op.executionId === ctx.executionId
            && op.actorUid === ctx.actorUid && op.targetUid === ctx.targetUid && op.securityEpoch === ctx.securityEpoch
            && validLock(coordination) && coordination.state === "idle" && coordination.epoch === ctx.securityEpoch
            && exact(history, AUDIT_FIELDS) && history.action === "password_reset_completed" && history.operationId === ctx.requestId
            && history.actorUid === ctx.actorUid && history.targetUid === ctx.targetUid && history.securityEpoch === ctx.securityEpoch && history.step === "finalized" && timestamp(history.occurredAt);
    }

    async function inspect(actorUid, requestId) {
        requireState(UUID.test(requestId), "invalid_operation_id", 400);
        const [actor, operation] = await Promise.all([roleRef(actorUid).get(), opRef(requestId).get()]);
        requireState(admin(actor.data()), "authorization_changed", 403);
        requireState(operation.exists, "operation_not_found", 404);
        const op = operation.data();
        requireState(validOperation(op) && op.requestId===requestId);
        const lock = await lockRef(op.targetUid).get();
        requireState(!lock.exists || validLock(lock.data()));
        return metadata(op);
    }

    async function execute(actorUid, targetUid, requestId) {
        requireState(typeof actorUid==="string" && UID.test(actorUid) && typeof targetUid==="string" && UID.test(targetUid) && UUID.test(requestId), "invalid_reset_request", 400);
        requireState(coordinatedWritersReady() === true, "coordination_cutover_required", 503);
        let ctx, stage = "reservation", password, account;
        const executionId = uuid();
        try {
            const existing = await opRef(requestId).get();
            if (existing.exists) {
                const op = existing.data();
                requireState(validOperation(op) && op.actorUid === actorUid && op.targetUid === targetUid, "operation_binding_conflict");
                return { status: 200, operation: await inspect(actorUid, requestId) };
            }
            account = await auth.getUser(targetUid);
            requireState(account.uid === targetUid && !account.disabled && typeof account.email === "string", "target_changed");
            const reservation = await reserve(actorUid, targetUid, requestId, executionId, account);
            if (reservation.replay) return { status: 200, operation: metadata(reservation.replay) };
            ctx = reservation.ctx;
            stage = "revocation";
            await advance(ctx, "reserved", "revocation_intent", { revocationOutcome: "unknown" });
            await db.runTransaction(tx => state(tx,ctx));
            await auth.revokeRefreshTokens(targetUid);
            await advance(ctx, "revocation_intent", "revocation_confirmed", { revocationOutcome: "confirmed" });
            stage = "password_update";
            const beforePassword = await auth.getUser(targetUid);
            requireState(beforePassword.uid === targetUid && !beforePassword.disabled && beforePassword.email === account.email, "target_changed");
            await advance(ctx, "revocation_confirmed", "password_update_intent", { passwordOutcome: "unknown" });
            password = passwordFactory();
            requireState(typeof password === "string" && password.length >= 12 && password.length <= 128, "state_conflict", 503);
            await db.runTransaction(tx => state(tx,ctx));
            await auth.updateUser(targetUid, { password });
            await advance(ctx, "password_update_intent", "password_update_confirmed", { passwordOutcome: "confirmed" });
            stage = "final_validation";
            const finalAccount = await auth.getUser(targetUid);
            requireState(finalAccount.uid === targetUid && !finalAccount.disabled && finalAccount.email === account.email, "target_changed");
            stage = "finalization";
            try { await finalize(ctx); }
            catch { requireState(await completionConfirmed(ctx), "outcome_unknown", 503); }
            return { status: 200, operation: { operationId: requestId, targetUid, phase: "completed", step: "finalized",
                passwordOutcome: "confirmed", revocationOutcome: "confirmed", recoveryRequired: false,
                credentialsAvailable: true, nextAction: "completed_no_credential_replay" },
                operator: { uid: targetUid, email: account.email, role: "operator", status: "active", policeStationId: ctx.policeStationId },
                temporaryPassword: password };
        } catch (error) {
            // Neither exception objects nor credential-bearing service messages are exposed/logged.
            const rejectedCodes = ["auth/invalid-password", "auth/weak-password", "auth/user-not-found", "auth/user-disabled", "auth/insufficient-permission"];
            const code = error instanceof SecurityError ? error.code : rejectedCodes.includes(error?.code) ? "service_rejected" : "outcome_unknown";
            if (!ctx) {
                try {
                    const operation = await opRef(requestId).get();
                    const op = operation.data();
                    if (validOperation(op) && op.executionId === executionId && op.actorUid === actorUid && op.targetUid === targetUid)
                        ctx = { actorUid, targetUid, requestId, executionId, securityEpoch: op.securityEpoch };
                } catch { /* Durable reservation/intent remains authoritative when readback is unavailable. */ }
            }
            if (ctx) { try { await hold(ctx, stage, code); } catch { /* Do not release or undo the gate. */ } }
            return { status: error instanceof SecurityError ? error.status : 503, code,
                ...(ctx ? { operation: { operationId: requestId, targetUid, recoveryRequired: true, credentialsAvailable: false, nextAction: "inspect_only" } } : {}) };
        } finally { password = undefined; }
    }
    async function assertAvailable(tx, targetUid) {
        const snapshot = await tx.get(lockRef(targetUid));
        requireState(!snapshot.exists || (validLock(snapshot.data()) && snapshot.data().state === "idle"), "account_security_hold");
    }

    // Prepare all reads before the caller's first transaction write. The caller
    // applies this with its authoritative role-revocation write, not afterwards.
    async function prepareSuspension(tx, targetUid) {
        const reference = lockRef(targetUid), snapshot = await tx.get(reference);
        if (!snapshot.exists) return () => { tx.set(reference,shared.idle({epoch:1},targetUid,ts)); };
        const lock = snapshot.data();
        requireState(validLock(lock) && integer(lock.epoch + 1));
        let op, event;
        if (lock.operationKind === "password_reset" && lock.activeOperationId) {
            op = (await tx.get(opRef(lock.activeOperationId))).data();
            requireState(validOperation(op) && op.targetUid === targetUid);
            event = await tx.get(eventRef(targetUid, op.requestId, "recovery_required"));
        }
        let nonReset;
        if (["self_password_change","setup_completion"].includes(lock.operationKind) && lock.activeOperationId) {
            nonReset=reference.collection("attempts").doc(lock.activeOperationId);
            requireState(shared.validAttempt((await tx.get(nonReset)).data()));
        }
        return () => {
            if(nonReset) tx.update(nonReset,{phase:"recovery_required",failureCode:"target_changed",updatedAt:ts()});
            tx.update(reference, { epoch: lock.epoch + 1, state: lock.state === "idle" ? "idle" : "recovery_required", updatedAt: ts() });
            if (op && !["completed", "failed_safely_recovered"].includes(op.phase)) {
                tx.update(opRef(op.requestId), { phase: "recovery_required", lastFailureStage: "final_validation", lastErrorClass: "target_changed", updatedAt: ts() });
                if (!event.exists) tx.create(eventRef(targetUid, op.requestId, "recovery_required"), audit(op, "recovery_required"));
            }
        };
    }
    return { execute, inspect, assertAvailable, prepareSuspension, reconcile: require("./password-reset-reconciliation.cjs").createReconciliation({db,fieldValue,validOperation}) };
}

module.exports = { createPasswordResetSecurity, validOperation, validLock, SecurityError, UUID, UID, OP_FIELDS, LOCK_FIELDS, AUDIT_FIELDS };
