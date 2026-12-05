# Password reset — current security verification

**Local core/security checks PASS in their stated scopes. Overall account-management integration and production release remain BLOCKED.**

| Control | Current evidence / status |
|---|---|
| Caller authentication | Actual root handler with injected revoked-aware token verifier tested: unauthenticated/revoked 401, non-Admin/inactive/password-pending Admin 403; production Firebase token/Functions route integration not executed |
| Protected target / binding | Active Operator only; initially disabled rejection; canonical UUID/header equality; actor/target/action binding and strict required schema tested |
| Ownership / idempotency | Dedicated execution UUID, epoch, phase/step CAS; no Auth inside retryable transaction; same/different-ID contention tests; no takeover |
| Failure safety | No disabled mutation, password rollback/retry, automatic gate restore, lock expiry, deletion or generic unlock. Explicit intents survive unavailable failure journaling |
| Session controls | Explicit revocation before password dispatch; real Auth emulator call exercised. Already-issued production token behavior and per-resource propagation not certified |
| Password gate | Local Rules deny password-pending station access. Existing login/shared-layout/initial-change/case-access guards inspected. A missing saveFirMaster server gate was fixed with a targeted regression; aggregate/migration guards already checked the gate |
| Credential confidentiality | No secret in durable-state evidence, audit, UI storage/logs or screenshots. Original-only in-memory response; status/replay omit credentials/execution internals. Context changes clear dialog values. Screenshot capture asserts empty password field |
| Direct client access | New Rules tests deny get/list/create/update/delete for Admin, Operator and anonymous clients on operation/lock/history and alternate paths; local Rules unchanged |
| Audit | Create-only reservation/completion, atomic with metadata changes; collision/failure tests pass. No reconciliation audit invented |
| Reconciliation | Active Admin guard followed by unavailable response for every action; no authority assumed from Admin status |
| Cross-writer privilege/consistency | PARTIAL/BLOCKED: actual provisioning/role/setup/first-change/Settings writers not fully coordinated. Reset is hard-disabled until this is resolved |
| Deployed Rules / IAM | BLOCKED at existing CLI account selection; no usable default/workspace account. No cloud Rules/IAM content retrieved or modified |

Firestore/Admin SDK coordination is not an Auth-native fencing token. Already-dispatched Auth calls can finish after invalidation. Console/Admin SDK and direct client APIs can bypass application coordination. No blanket claim of eliminated races, immediate universal ID-token invalidation or exactly-once Firebase execution is made.

All eleven policies are recorded in the owner decision register. Remaining reserved proof, authority/audit, setup and newly found Settings requirements are in the remaining-decisions report. No B4, new IAM, scheduled recovery worker, new infrastructure or automatic retention/cleanup was introduced. No production credential/account/data operation was executed.

---

## Historical investigation report — preserved, predating final authorization

<!-- PHASE1B_HISTORICAL_REPORT -->
# Phase 1B security verification

**Overall: NOT ACCEPTED / implementation approval blocked.** Current endpoint remains unchanged. Baseline mocks expose vulnerabilities; they do not certify a corrected workflow.

| Security property | Current evidence | Status / required action |
|---|---|---|
| Backend authorization | Actual source checks revocation-aware ID token and active Admin role; mocked missing/revoked token gives 401, Operator caller 403 before mutation | PASS for exercised baseline guards; real Firebase token/session integration BLOCKED |
| Protected account policies | Active Operator/email required; Admin and revoked targets rejected. Last-Admin protection remains in role-change path and Admin targets cannot enter reset | PASS for exercised target-role guards; initially Auth-disabled target rejection **FAILS** |
| Role/station integrity | Reset changes only password-change flag/time, but station is checked before password, not in final read; no shared lock | No direct role escalation observed; concurrent consistency **FAILS** / coordination approval needed |
| Idempotency | Request body is only UID; no operation ID or durable replay record | **FAIL** — repeat request changes password again |
| Concurrency | No target reset lock; role journal has different reservations; provisioning replay also rotates passwords | **FAIL** — two resets issue two changes; suspension can be overwritten |
| Recovery safety | No original-disabled check, no durable intent/step state, generic 503 on intermediate failures | **FAIL** — previously disabled target enabled; failures strand/ambiguously change account |
| Stale UI responses | Button-only lock; no captured session generation/actor check in reset path | **FAIL** — delayed success after synthetic sign-out invokes credentials display |
| Credential confidentiality | Current baseline diagnostic inspected mocked Firestore writes/logs and serialised evidence; no synthetic password escaped those paths. Successful response deliberately uses existing credential mechanism | Limited observed check PASS; full corrected UI/storage/leakage and authenticated verification BLOCKED. No screenshot with credential values was taken |
| Audit integrity | No reset history/journal write exists, although provisioning/role history exists | **FAIL / missing control** — no meaningful audit-failure injection until approved reset audit schema exists |
| Session security | Current reset does not explicitly call `revokeRefreshTokens`; password/disable may invalidate Firebase sessions automatically | Automatic behavior must not be misreported as absent or proven by mock. Explicit proposed step and real token/ID-token verification BLOCKED |
| Privilege escalation | Reset eligibility excludes Admin target and unauthorized caller; it never promotes roles | No escalation in exercised baseline cases, but disabling/reenabling bypasses a security suspension and is unacceptable |

## Firebase service constraints and primary references

Firebase documents password changes and disabling as events that invalidate refresh sessions; it also exposes explicit refresh-token revocation and revocation-aware ID-token verification. Existing ID tokens and each protected resource's checking behavior must be considered separately; changing a password is not proof that every issued ID token immediately stops working everywhere. [Firebase: Manage User Sessions](https://firebase.google.com/docs/auth/admin/manage-sessions).

The Admin SDK update contract accepts password and disabled properties, but does not expose a Firestore operation epoch or conditional update token. A Firestore transaction cannot make an Auth update atomic with its own metadata. The proposed app-level fence cannot compel a Console/IAM writer to participate. This is a design inference from the API surface, not a claim that a distributed transaction exists. [Firebase Admin: UpdateRequest](https://firebase.google.com/docs/reference/admin/node/firebase-admin.auth.updaterequest).

The repository's password-setup completion already treats Auth errors as potentially ambiguous: it retains the consuming claim, records a failure stage where possible, and does not automatically replay password updates. That convention informed the proposal; neither B3 nor the separate B4 workflow was modified.

## Approval-sensitive decisions

1. New durable operation and per-target security-fence schemas plus reset history event types. Existing schemas cannot honestly be reused without changing their contracts.
2. Password-only reset with no disabled writes; explicit revocation; unresolved post-intent outcomes held instead of auto-retrying or re-enabling; completed replay does not rotate/reveal a password.
3. Cross-writer conflict checks and authoritative revoke/suspend invalidation. Narrow related credential-writer guards may be needed; no B4 feature implementation is authorized here.
4. Safe metadata-only reconciliation and status contract, with active Admin authorization on every call. No automatic lease expiration/takeover or scheduled worker is proposed.
5. Operational acknowledgement of out-of-band Auth writers, lost credential delivery, retained metadata/audit records and blocked availability during unresolved recovery. Retention/deletion policy must be decided before production release; no automatic TTL is proposed.

See [the exact proposal](PHASE-1B-IMPLEMENTATION-REPORT.md). No new MFA/reauthentication/attestation policy, Rules change, IAM permission, scheduled Function, production record or live reset was introduced. B4 proposals remain separate and unimplemented.

## Release/security acceptance

All corrected PR-01–PR-25 acceptance checks remain BLOCKED pending approval and actual implementation. Emulator/live Admin integration and automatic session-security behavior have not been executed. No security claim for a replacement workflow is marked PASSED. The original vulnerability remains open as UX-019.
