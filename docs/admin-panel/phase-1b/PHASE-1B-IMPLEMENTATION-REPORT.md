# Authoritative final integration update

See [integrated implementation](PHASE-1B-INTEGRATED-IMPLEMENTATION-REPORT.md) and [release readiness](PHASE-1B-FINAL-RELEASE-READINESS-REPORT.md). Policies21/21 approved; source/verification expanded; release remains blocked. Earlier counts and unapproved-policy statements below are historical.

---

## Historical material retained; superseded where conflicting

<!-- PHASE1B_PRE_INTEGRATION -->


# Phase 1B — Current approved implementation and owner review

**Policy: 11/11 APPROVED. Overall implementation: PARTIALLY IMPLEMENTED. Production cutover/release: BLOCKED. Deployment: NOT AUTHORIZED.**

## Executive result

The vulnerable reset handler's disable/reset/enable sequence is removed. Approved durable password-only execution, execution ownership, replay protection, metadata status and denial of unapproved reconciliation are implemented and tested. The production reset entry is intentionally fail-closed: the account-security cutover readiness function unconditionally returns false. No production password, user, Firestore record, Rules, IAM or infrastructure was changed.

Full cross-writer coordination is not complete. The exhaustive inventory discovered a direct Firebase client password writer in Settings; its coordinated replacement needs an additional exact contract/operation kind. Setup-token issuance/claim/gate interactions also require the owner-reserved policy. Rather than enable an incomplete coordinator, the remaining integrations are stopped and all production reset dispatch is unavailable. This is not reported as full Phase 1B completion.

## Scope and working tree

The pre-change tree was recorded in [current/working-tree-before.txt](current/working-tree-before.txt). Earlier sidebar CSS, Add Case layering, Phase 1A work and untracked greeting preview were preserved. All five historical investigation reports and baseline evidence remain below/currently linked; no historical failure was overwritten to claim a fix.

## Changed source/test files

| Path | Change |
|---|---|
| functions/password-reset-security.cjs | Pure dependency-injected engine, exact schema validators, transactional ownership/intent/audit, held failures, metadata inspection, shared availability/suspension foundation |
| functions/password-reset-http.cjs | Authorized reset/status/reconciliation adapters, legacy 426, exact idempotency contract, no-store responses |
| functions/account-security-cutover.cjs | Unconditionally closed production gate with concrete writer/cutover blockers |
| functions/admin-role-management.cjs; functions/index.js | Replace old reset and export separate approved endpoints; preserve existing role/provisioning/setup handlers |
| functions/save-fir-master.js | One authorization condition closes a discovered password-change-gate bypass in the server-side FIR save route; no FIR data/logic redesign |
| assets/js/admin-panel.js | Reset-only per-target lock, actor-bound request ID metadata, status action, safe messages, no-store fetch and session/navigation guards; Phase 1A pagination behavior preserved |
| assets/js/operator-credentials.js | Clear credentials on close/context change and contain keyboard Tab focus in existing dialog |
| assets/css/operator-management.css | Two credential-dialog background declarations use a themed surface fallback for the missing panel token; fixes directly related transparent credential presentation without redesign |
| public/sw.js | Explicitly exclude security endpoints from interception/caching |
| package.json | Add UI tests to main test command and repeatable Phase 1B test/browser commands |
| functions/tests/password-reset-*.test.cjs; functions/tests/password-reset.firestore-emulator.test.cjs; functions/tests/helpers/security-memory.cjs; functions/tests/password-change-gate.test.cjs | New lifecycle/HTTP/concurrency/gate/emulator tests and deterministic adapters |
| functions/tests/admin-users-pagination.test.cjs | VM loader recognizes the new pure local modules; pagination assertions unchanged |
| test/password-reset-ui.test.mjs; test/password-reset.rules.test.mjs | UI/privacy/PWA and direct-access/gate Rules regressions |
| scripts/verify-password-reset-ui.mjs; scripts/run-phase1b-emulator-tests.cjs; scripts/review-phase1b-cloud-readonly.cjs; scripts/report-phase1b-current.mjs | Repeatable evidence tooling; no deployment or account-management command |

## Contract and execution

POST resetOperatorPassword requires exact body {uid, requestId}, canonical UUID v4 and matching Idempotency-Key. UID-only legacy requests receive 426. GET getPasswordResetOperation?operationId=... returns sanitized metadata to current active Admins only. POST reconcilePasswordResetOperation verifies active Admin then returns reconciliation_unavailable for every action: designation, audit and closure algorithms are not invented.

The approved operation/lock/audit fields, enums and immutable identity are implemented without extra production schema. Reservation creates gate, operation, coordination and create-only reserved event atomically. Intent precedes explicit refresh-token revocation and password-only Auth update. Phase/step/epoch/execution guards run before each transition; Auth calls never occur inside retryable transactions. Completion releases the matching lock and creates completion audit atomically. Uncertain finalization is read back; no credential is returned without positive completion evidence. Only the original execution holds/returns the temporary password. Replays never generate or return credentials.

Failure handling never restores gates, retries Auth mutations, enables/disables accounts, expires ownership or deletes evidence. It best-effort records recovery_required; a durable intent is still unresolved when that write also fails. Failed_safely_recovered is schema-compatible but deliberately never emitted without an approved safe algorithm.

## Work packages

| Package | Status |
|---|---|
| I1 baseline/contracts/inventory | COMPLETE for source/local baseline; deployed review blocked |
| I2 durable foundation | Implemented and mock/emulator tested |
| I3 password reset core | Implemented and mock/emulator tested; production dispatch disabled |
| I4 cross-function coordination | BLOCKED/PARTIAL: foundation adapters present, actual writers not integrated pending exact Settings/setup contracts |
| I5 status/UI/restricted recovery | Status and UI implemented; all state-changing reconciliation unavailable by design |
| I6 verification | Local core/Rules/UI tests pass; integrated writers/authenticated Admin route and other release checks blocked; unrelated suite failures recorded |
| I7 owner-review documentation | Current reports, register, matrices and runbooks supplied |

## Operation overhead

Measured successful engine adapter calls: **28 reads, 11 writes, 6 transactions, 0 retries**. Root authorization adds one role read: approximately 29 reads/11 writes in the uncomplicated HTTP path. Status engine uses 3 document reads plus root authorization: 4 reads/no writes. These are instrumented logical calls, not measured production billing. Transaction retries, failure journaling and uncertain-finalization readback add overhead. The normal core makes 3 target Auth reads, one explicit revocation and one password-only update, plus caller token verification. No new indexes, TTL or services.

## Verification and limitations

75/75 relevant Functions tests and 49/49 Phase 1B tests pass. Phase 1A 30/30 passes. Build passes. Main application suite has 99 passed/1 failed/100 total: the known unrelated FIR palette token assertion remains. Local Rules suites pass 15/15; real loopback Auth/Firestore core integration 1/1; two existing setup/token emulator tests pass. The separate existing B3 completion emulator test still fails its concurrent winner password sign-in assertion at line 187; neither its implementation nor test was changed. Initial wrong-default-project run also failed earlier at line 108; both logs retained.

Browser fixture passes 16 theme/viewport combinations and records 80 sanitized screenshots. It loads actual HTML/CSS/reset/credentials JS with synthetic fetch/auth, not a logged-in full application route. Screenshot checks require empty password values before capture; dialog placeholder redaction is fixture-only. Sign-out/navigation/account changes are covered by unit guards. Real emulator core integration is distinct from authenticated Admin HTTP/browser integration, which remains BLOCKED while production readiness is false and the full coordinator is incomplete.

Read-only cloud review was attempted using the existing CLI adapter; no usable workspace/default account was selected, so deployed Rules/IAM were not retrieved. Local Rules must not be asserted equal to deployed Rules. No credentials or principal identities were emitted. See current/cloud-readonly-review.json.

## Owner-review links

- [Owner decision register](PHASE-1B-OWNER-DECISION-REGISTER.md)
- [Writer/concurrency matrix](ACCOUNT-SECURITY-COORDINATION-MATRIX.md)
- [Remaining exact decisions](PHASE-1B-REMAINING-SECURITY-DECISIONS.md)
- [Cutover/rollback plan](PHASE-1B-CUTOVER-AND-ROLLBACK-PLAN.md)
- [Intervention runbook](PASSWORD-RESET-RECOVERY-AND-INTERVENTION-RUNBOOK.md)

Final status: approved core implemented/tested, overall Phase 1B PARTIALLY IMPLEMENTED; C-2 integration, reserved algorithms/authority, retention review, deployed review, cutover and authenticated verification remain release blockers. No commit, push, deploy, production cutover or Phase 2A.

---

## Historical investigation report — preserved, predating final authorization

<!-- PHASE1B_HISTORICAL_REPORT -->
# Phase 1B — Password reset investigation and implementation gate

Date: 3 December 2026 (Asia/Calcutta)

**Status: investigation and baseline diagnostics complete; production implementation BLOCKED pending explicit owner decisions. Phase 1B is NOT implementation complete and NOT release ready.**

## Why implementation stopped

The Phase 1B request explicitly requires: “If durable recovery requires new infrastructure, production schema changes, scheduled Functions, or new owner-approved security policies, document the dependency and obtain owner approval before introducing it.” It also requires stopping affected implementation for material security-policy decisions.

No reset-operation journal, per-target security-operation reservation, or reset audit schema currently exists. An in-memory mutex would not survive multiple Function instances, crashes, browser refreshes or duplicate HTTP requests. Adding fields to an existing provisioning/role journal is also a schema change; it is not an approval-free workaround. Durable reset state and coordination across account-mutating writers need owner approval before production code is introduced.

The package below is concrete enough to review. No new production schema, handler, UI contract, account mutation or security policy was silently introduced. This is an approval checkpoint, not a claim that the vulnerability is fixed.

## Confirmed defects

`functions/admin-role-management.cjs` exports an HTTP `onRequest` POST `resetOperatorPassword` handler (not a callable Function). It disables the Auth account, then runs a Firestore transaction, then combines password update and account enablement in another Auth request. The catch path returns 503 without compensating or recording durable reset state.

Baseline execution of the actual source with isolated Firebase adapters reproduced:

- An initially disabled active Operator is enabled and receives a new password.
- Transaction/password failure after disable can leave Auth disabled, with no reset operation/history record.
- Password update may succeed but a later role read fails; the response is 503 and no credential is returned, although the password changed.
- A timeout after an applied password update is indistinguishable to the current handler from an unapplied mutation.
- Replayed and concurrent requests change the password multiple times.
- A concurrent Auth-only suspension is overwritten by `disabled:false`. A role revocation can cause a temporary re-enable before the final role check disables again.
- A reset response arriving after UI sign-out still invokes the credentials display function; the reset handler does not capture/check session generation.

Full observed sequences and reversibility are in [state transitions](PASSWORD-RESET-STATE-TRANSITIONS.md). All 25 requested IDs are accounted for in the [failure matrix](PASSWORD-RESET-FAILURE-MATRIX.md) and [machine-readable baseline evidence](baseline-failure-results.json).

## Owner approval package — proposed, NOT implemented

### Decision A — durable metadata and audit schema

Approve two server-only document types, using existing `phase`, server timestamps and transaction conventions:

| Proposed path | Exact proposed fields / contract |
|---|---|
| `passwordResetOperations/{requestId}` | `schemaVersion:1`; `action:'temporary_password_reset'`; `requestId` UUID; authenticated `actorUid`; `targetUid`; `securityEpoch` integer; `phase` enum `pending`, `in_progress`, `completed`, `failed_safely_recovered`, `recovery_required`; `step` enum `reserved`, `revocation_intent`, `revocation_confirmed`, `password_update_intent`, `password_update_confirmed`, `finalized`; original snapshots `originalDisabled`, `originalMustChangePassword`, `originalRole`, `originalStatus`, `originalPoliceStationId`; original Firestore `originalRoleUpdateTime`; `passwordOutcome` and `revocationOutcome` enums `not_attempted`, `confirmed`, `unknown`; enum-only `lastFailureStage` and `lastErrorClass` (no raw exception/body); `createdAt`, `updatedAt`, nullable `completedAt`; `credentialReplayable:false`. |
| `accountSecurityOperations/{targetUid}` | `schemaVersion:1`; monotonic integer `epoch`; nullable `activeOperationId`; `actorUid`; state enum `idle`, `locked`, `recovery_required`; `updatedAt`. No automatic lock expiry/takeover. |
| Existing `userRoles/{uid}/history/{requestId}-{event}` | Extend approved history event types with reset-specific `action` enum `password_reset_reserved`, `password_reset_completed`, `password_reset_failed_safely_recovered`, `password_reset_recovery_required`; `operationId`, `actorUid`, `targetUid`, `securityEpoch`, enum-only `step`, `occurredAt`. Create-only deterministic event IDs; no credential or arbitrary error text. Reservation/finalization audit writes share the corresponding Firestore transaction. |

These are new schema contracts, even though current catch-all Rules already deny unmatched client access. No Rules/IAM/index/scheduler change is proposed. Existing history fields and events are preserved. No deletion/TTL is introduced; lifecycle/retention administration remains a separate owner decision before production release. No B4 collection, attestation, setup token, recovery link or issuance policy is added/reused.

### Decision B — failure and credential-delivery policy

Approve the following narrowly scoped policy:

1. Reject an initially disabled target without mutation. **The reset workflow never writes `disabled` at all**, including its catch/recovery paths. This removes temporary-disable stranding and prevents it from undoing external suspensions. Disabled-account restoration is not part of reset recovery.
2. Preserve active Admin authorization and active Operator eligibility, role, station and required first-password-change semantics. Do not silently restrict all resets to `mustChangePassword:true` or introduce B4 attestation/MFA/reauthentication policies.
3. Set the existing `mustChangePassword` gate only within the reserved role/operation transaction. Coordinate other credential writers so an old credential cannot race the reset via first-password-change/setup completion. No general data access is granted by the gate.
4. Explicitly revoke refresh tokens before issuing the new password, with intent and confirmed-step metadata. Do not issue a password when revocation is unconfirmed. Firebase password changes also invalidate refresh sessions, but the explicit step must not be silently skipped or considered reversible.
5. Persist password-update intent before the Auth call. Do not automatically repeat a password mutation after an ambiguous timeout, crash, or missing acknowledgement. Do not recover/reset an old password. Mark/derive `recovery_required`; retain the security-operation fence.
6. Mark success only after positive Auth acknowledgement, role/account/epoch checks, and transactional operation/audit finalization. Return the temporary credential once through the existing approved dialog. A replay of `completed` returns metadata only, **never another password change or stored credential**.
7. If a successful response/credential is lost, require a separately authorized new reset operation after explicit status review; do not pretend the old credential can be retrieved. An unresolved older operation must first be reconciled, not bypassed with a new UUID.
8. Automatic safe compensation is limited to a proven pre-Auth-attempt metadata reservation: transactionally restore only the original gate value when the exact operation/epoch and unchanged role state still match. If any external mutation was attempted, or ownership/state is uncertain, do not auto-restore; retain `recovery_required`. Revocation and password changes cannot be rolled back. No unconditional `disabled:false` operation is permitted.

This policy changes retry/reconciliation behavior and may leave application access gated after ambiguous failures; that availability/security tradeoff needs owner approval.

### Decision C — concurrency coordination and bounded scope

Approve narrow use of the target security-operation fence by reset, role transitions and existing credential-mutating paths. Relevant source includes `createRoleTransitionStore`, provisioning replay in `createOperatorHandler`, `completeOperatorFirstPasswordChange`, and current password-setup completion/registry paths. These may need only reservation/conflict checks, but omission would leave bypassing writers. This does not authorize implementing B4 or redesigning those workflows.

- Competing resets, password changes, promotion/demotion/reactivation or provisioning replay cannot acquire an active/unresolved reset's target fence.
- Revoke/suspend remains authoritative: it advances the epoch and invalidates the reset in its role transaction; reset detects the mismatch and cannot clear its gate, complete or display a credential.
- Every external step rechecks caller authority, role/station and epoch. Firestore transactions fence application writers; Firebase Auth has no cross-service transaction or `updateUser` compare-and-swap fence.
- Auth-only Console/IAM writers cannot participate in a Firestore lock automatically. The proposed reset never enables an account, so it cannot undo such suspension; it cannot guarantee preventing an in-flight password write against a concurrently disabled/deleted externally managed account. Require an operational coordination rule for other credential writers and document this residual service limitation. No IAM change is proposed.
- Stale/crashed operations have no automatic lease takeover. An authenticated Admin-only metadata status/reconciliation action may inspect and safely close a proven pre-Auth attempt; all post-intent ambiguities remain held for authorized intervention. No scheduled worker or automatic credential reissue is proposed.

### Proposed API and UI contract

Preserve endpoint authorization; extend reset POST to `{uid, requestId}` plus matching `Idempotency-Key`. The server derives actor UID, verifies UUID, binds operation permanently to actor/target/action, and rejects mismatched replays or target conflicts before an Auth mutation. No password is accepted from the reset client.

Proposed authorized status/reconciliation actions accept only `operationId`, verify current active Admin and immutable target ownership, and return UID, operation phase/step, and safe next-action codes. They do not return credential material, enable an account, reattempt an ambiguous password change, or implement B4 recovery. Endpoint/action naming and payload additions are part of this approval.

UI changes after approval would be reset-only: per-UID in-flight map plus actor-bound operation ID metadata, processing text, explicit failed/recovered/unresolved status, safe operation reference and status-check affordance, and captured auth/session generation checked after every await. Temporary credentials use the existing display mechanism only; raw backend error strings and exception objects are not printed. Operation identifiers may be persisted in session storage as metadata, but passwords/tokens may not. No pagination/visual redesign is proposed.

## Files changed in this investigation

- `scripts/investigate-password-reset.mjs`: VM-based current-source diagnostics, with no live Firebase initialization.
- Five reports and evidence files under `docs/admin-panel/phase-1b/`.
- Existing master issue register: one UX-019 entry, explicitly Open / implementation blocked.

No production application/Functions source was changed for Phase 1B. Existing Phase 1A and earlier working-tree changes are preserved.

## Verification and next gate

[Test results](PHASE-1B-TEST-RESULTS.md) distinguish baseline observations from unexecuted corrected-workflow acceptance. Current behavior is not accepted just because the diagnostic assertions reproduce it. The requested PR-01–PR-25 corrected acceptance matrix remains BLOCKED until the approved implementation exists. [Security verification](PASSWORD-RESET-SECURITY-VERIFICATION.md) records the known gaps and service limits.

**Authenticated verification BLOCKED:** no running local Admin Auth/Firestore/Functions stack or authenticated Admin fixture; the standard existing E2E harness seeds an Operator and denies `listUserRoles`. No production sign-in/reset was attempted. Mocks do not establish actual Firebase session revocation or multi-service behavior.

Owner action required: approve or revise Decisions A–C and the API/UI metadata contract above. After approval, implement the agreed workflow, execute all corrected failure-injection/security tests, preserve Phase 1A, and update these reports. Until then the original endpoint remains vulnerable and Phase 1B is not complete. No release/production use is approved by these documents.
