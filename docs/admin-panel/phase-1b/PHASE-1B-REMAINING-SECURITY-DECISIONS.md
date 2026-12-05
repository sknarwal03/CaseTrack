# Final approval update — 21/21 OWNER APPROVED

The final assignment approved S1 and R1–R9; the earlier options below are retained only as exact contract history. They are not pending reapproval. Remaining genuine items are global reconciliation-ID storage binding, verified R7 enforcement architecture/access, actual production authority identities and separate production authorizations. See final release report.

---

## Historical material retained; superseded where conflicting

<!-- PHASE1B_PRE_INTEGRATION -->


# Phase 1B remaining security decision review

Review: 3 December 2026. **11/11 previously approved policies remain unchanged. Phase 1B PARTIALLY IMPLEMENTED; production release/reset BLOCKED.** Proposals below are UNAPPROVED and NOT IMPLEMENTED. No B4 workflow is included. R-1–R-6 numbering follows the latest owner request, replacing the earlier numbering.

Reviewed current implementation/test reports, owner register, coordination matrix, cutover plan, reset engine/HTTP/readiness code, Settings, role management, setup registry/handler, Rules and B3 test. Historical verification is not upgraded to authenticated production verification.

## Contract conventions

UUID = canonical lowercase UUIDv4. UID = current server UID validation. Integer = nonnegative safe integer. Timestamp = Firestore server timestamp. Exact objects reject extra fields. No password/hash, setup token, ID token, raw exception or request payload enters journals/audits. New server documents deny all client reads/writes, including ordinary Admin clients; Admin SDK access requires IAM controls. No new scheduler, TTL, composite index or background service is proposed. Existing policies (durability, password-only reset, no automatic deletion/takeover, strict ownership, authoritative suspension) are already approved; the exact additions below are new decisions.

## Shared journal proposal S-1 (R-1/R-2 dependency)

New path: `accountSecurityOperations/{uid}/attempts/{operationId}`. Required exact fields:

| Field | Type / allowed values |
|---|---|
| schemaVersion | integer literal 1 |
| operationId, executionId | UUID strings |
| actorUid, targetUid | UID strings; target matches path |
| securityEpoch | integer |
| operationKind | self_password_change or setup_completion |
| phase | reserved, password_update_intent, password_update_confirmed, completed, recovery_required |
| passwordOutcome | not_attempted, confirmed, unknown |
| createdAt, updatedAt | Timestamp |
| completedAt | Timestamp only for completed, otherwise null |
| failureCode | null, authorization_changed, ownership_lost, target_changed, service_outcome_unknown, finalization_failed |

No optional fields. IDs/kind/target/epoch immutable. Reserve journal+parent lock atomically. Intent commits before one original-execution Auth dispatch outside transaction callbacks; replay returns metadata only. Confirmed write precedes transactional journal completion+parent release. Ambiguous Auth/error never automatically releases/retries. This is new schema, not an existing reset schema.

## R-1 — Settings security coordination

**Existing and problem.** `assets/js/settings.js` password-form submit at225–265 reauthenticates at243 then invokes client `updatePassword` at244, bypassing server ownership and racing reset/setup/suspension. Profile submit at148–194 invokes `updateProfile({displayName})` at177: Auth profile metadata, not credential/role/status/gate mutation. Local picture/gender/preferences are not credential writers. No Settings email/delete/role/status/revocation writer was found. Reauthentication itself is not a password mutation.

**Options / tradeoffs.** A: coordinated backend password change (recommended); coherent CaseTrack fencing, extra endpoint/journal/fresh-auth policy. B: remove Settings password change; smaller surface, feature loss, still cannot stop direct Auth API. C: retain SDK writer and withhold reset; compatibility preserved, coordination acceptance fails. D: custom platform enforcement design, separately reviewed.

**Exact A proposal.** POST `changeOwnPassword`, exact body `{requestId:UUID,newPassword:string}`, matching Idempotency-Key=requestId, bearer ID token verified with revocation checking. Derive actor/target solely from token; no target UID accepted. Require enabled Auth account, current active stationless Admin or active Operator with valid station, and mustChangePassword!==true. Gated users retain dedicated first-change flow. Preserve client password reauthentication, then force-refresh token. Proposed server bound: integer auth_time with `0 <= serverNowSeconds-auth_time <= 300`; missing/future/stale fails. iat/token refresh is not fresh-auth proof. Require password sign-in provider for this existing email/password flow. New password12–128 characters, no trimming/normalization, plus deployed Auth policy; current password never sent to backend. These are explicit new eligibility/password-policy choices.

Read caller/role/target/lock/setup in reservation transaction; block active setup/hold/owner; increment epoch, reserve kind self_password_change and S-1 journal. Commit intent before password-only update; CAS IDs/epoch/role before dispatch and finalize. Never set disabled or clear gate. Success `{operationId,completed:true}`; replay metadata-only;400 invalid,401 invalid/stale authentication,403 ineligible,409 held/conflict,422 password validation,503 unavailable/unknown. All responses/fetches no-store. Unknown outcome held. No extra explicit session-revocation call silently added; preserve and verify Firebase password-change session behavior.

**Changes/dependencies.** Settings handler, new exported Function, S-1, new self_password_change lock-kind enum, setup/role integration and client-deny coverage. No IAM expansion or infrastructure service. UI replacement cannot block direct Firebase Auth mutation (R-7).

**Exact owner approval.** A plus endpoint/body,300-second auth_time, provider/role eligibility,12–128 policy, new enum and S-1 schema. Resolve R-7 acceptance scope. Existing11 policies are not reopened.

**Mandatory verification.** Missing/future/stale auth_time; revoked/disabled/inactive/gated/wrong-user callers; Admin/Operator station eligibility; UID injection; idempotency mismatch/replay; reset/setup/suspension races; transaction retries; stale owner; ambiguous Auth; no password persistence/log/cache; legacy Settings and direct API limitation.

## R-2 — Setup-token coordination

**Existing lifecycle.** `functions/operator-email.cjs`, `operatorSetupActionCodes/{uid}`: register stores SHA256 tokenHash of43-character token, purpose initial_setup/password_recovery, status issued, issuedAt/expiresAt millisecond numbers (24h), updatedAt Timestamp. register rejects consuming but otherwise replaces record. getCurrentPurpose/isCurrentActiveToken require issued/unexpired/hash/purpose; latter checks enabled Auth/current active Operator. initial_setup requires mustChangePassword true; password_recovery false. claim transaction reads token+role and writes consuming/attemptId/consumingAt. No shared lock. `functions/password-setup.cjs` completion prechecks, claims, rechecks enabled Auth, updates password, then finalizeCompletion atomically marks used/removes hash and clears initial_setup gate; recovery preserves false. Errors retain consuming with bounded failure stage, no handler retry. Registry markUsed/revoke(issued only)/releaseAfterRejectedPassword(consuming→issued) are additional mutation methods that must be fenced or rejected; completion does not call release. This review does not introduce B4 purposes/issuance.

**Options.** A: block reset for unexpired issued and all consuming tokens (recommended); noninterference, availability delay. B: revoke issued token atomically during reset; quicker resets, changes link semantics and needs invalidation audit. C: block every token document; current safe fallback, even terminal records block. D: purpose-specific custom policy.

**Exact A reset eligibility.** Read token+role+lock+operation in same reservation transaction. Missing permits. Valid used/revoked permits only with no consuming attempt/active lock. Valid issued with trusted server now: finite times, expiresAt>issuedAt and lifetime<=24h; unexpired blocks, expiresAt<=now permits without modifying token. Malformed/unknown-purpose/legacy blocks for migration. Consuming blocks regardless of expiry/age. Time never releases a claim.

**Exact version proposal.** New issuance adds required schemaVersion2 and issuedSecurityEpoch integer. Claim requires exact current parent epoch, idle owner and purpose/current gate eligibility; increments epoch, reserves setup_completion parent, creates S-1 and writes consuming plus securityOperationId UUID, securityExecutionId UUID, securityEpoch integer; attemptId equals securityOperationId. Issue/reissue/revoke transact with same role+parent, increment epoch while leaving parent idle; no issuance under hold. Epoch mismatch invalidates old issued token even if gate later returns to true. Legacy issued tokens are not auto-upgraded; reviewed reissue/migration required. Legacy terminal records require explicit shape validation. No new token purpose.

All reads precede writes. Before Auth, commit journal intent with exact token/role/owner/epoch. After acknowledged password update, finalization checks journal confirmed, token claim, owner/epoch and role/purpose, then atomically used+hash removal+initial_setup-only gate clear+completed journal+idle parent. Never clear reset-owned gate. Suspension invalidates ownership and leaves consuming held. releaseAfterRejectedPassword/markUsed must not bypass journal proof; coordinated completion never invokes consuming release. Auth calls outside retryable transactions. Role/gate changes re-evaluate issuance/claim/finalization; prior issued token cannot clear a newer gate.

**Approval/changes/dependencies.** Approve A, exact expiration/terminal/legacy definitions, v2 fields/epoch rules, S-1 and transaction boundaries, no consuming-release path. Integrate registry, provisioning, first-change and role writers; migration/cutover R-9. No endpoint/index/TTL/service additions for this decision.

**Tests.** Missing/issued/expired exact boundary/used/revoked/legacy/malformed; both existing purposes; gate flips; issue/reset, claim/reset, revoke/claim, finalize/suspension; expired consuming stays held; old epoch never regains eligibility; transaction retry one dispatch; ambiguous update/finalization; no secrets; actual provisioning replay/last-Admin regressions.

## R-3 — Post-gate ownership proof and safe pre-Auth closure

**Existing/problem.** originalRoleUpdateTime predates gate write and cannot prove current ownership. A later readback timestamp may belong to another writer. Current code has no safe closure.

**Options.** A: keep every committed reservation held; minimal complexity, availability loss. B: transactional revision+gate marker, reserved-only closure (recommended subject to tests); explicit proof, schema/all-writer changes. C: exact committed updateTime/CAS protocol; fewer fields, difficult capture/race proof. D: custom reviewed algorithm.

**Exact B metadata.** Add userRoles/{uid}.securityRevision integer and passwordResetGateOwner null or exact `{operationId:UUID,executionId:UUID,securityEpoch:integer}`. Reset operation schemaVersion2 adds required gateSecurityRevision integer; retain existing fields/enums. Every role/status/station/gate/ownership writer increments revision atomically. Reservation reads r, writes r+1+gate true+matching marker, operation gateSecurityRevision=r+1 in same transaction. No post-commit readback establishes ownership. Missing/corrupt/overflow denies; lazy initialization only after approved quiescent migration. Schema1 operations inspect-only/held; no synthesized proof.

**Closure conditions/transaction.** Current designated active Admin R-5; exact IDs/request epoch; phase pending or recovery_required; step reserved; both outcomes not_attempted; no intent ever committed; matching lock IDs/epoch; role active Operator with original role/status/station, gate true, exact marker and revision==gateSecurityRevision; no conflicting setup/attempt. Read authority+caller+operation+lock+role+setup+audit before writes. Restore only originalMustChangePassword (true stays true), marker null, revision+1, lock epoch+1/idle, operation failed_safely_recovered (reserved step, completedAt null under current enum), updatedAt and R-6 audit in same transaction. Never change disabled/password/role/station.

Dispatch must first commit reserved→revocation_intent with same proof. Intent wins first: closure denied. Closure wins first: stale intent CAS fails. Worker paused after intent is R-4, not cancellable. Newer suspension/role action invalidates revision/epoch; no override.

**Approval/dependencies.** Approve B exact role fields/resetv2, migration and reserved-only transition; R-5/R-6 and every writer mandatory. Existing own-role read exposes own nonsecret marker; owner acceptance required. No client-access relaxation.

**Tests.** Both closure-vs-intent commit orders/retries, stale resumed worker, newer security writes/suspension, original gate true/false, schema1 refusal, corrupt marker/revision, duplicate audit, uncertain commit readback, audit collision rollback.

## R-4 — Post-intent unresolved recovery

**Existing/problem.** Durable revocation/password intent and conservative hold; a timeout/exception does not prove Auth nonapplication or quiescence. Epoch cannot cancel dispatched Auth. Password metadata or successful sign-in cannot attribute every service effect.

**Options.** A: indefinite holds for unresolved post-intent operations, no ordinary/manual unlock (recommended now); safe uncertainty handling, availability cost. B: later narrowly scoped reconciliation after independently reviewed outcome+quiescence evidence and exact transition; useful but proof often unavailable. C: separately approved incident containment/account replacement outside ordinary Phase1B/B4; does not declare old operation successful. D: custom evidence protocol. Timeout-only unlock/new password/reenable is not safe.

| State/evidence | Exact allowed treatment under A |
|---|---|
| Reserved/no intent | R-3 only |
| Revocation intent unknown | Hold; no password dispatch/retry |
| Revocation confirmed, no password intent, interrupted | Hold; no new worker continuation/closure |
| Password intent unknown or exception | Hold even if metadata changes/password signs in |
| Final commit uncertain | Original worker may acknowledge only positively read-back matching completed operation+audit+idle same epoch; no credential replay |
| Confirmed password but missing/conflicting finalization | Hold |
| Suspension/newer epoch | Preserve authoritative suspension/hold; never enable |
| Failure journaling also fails | Durable intent remains hold evidence |

Future B would require immutable intent/owner/epoch, service outcome tied to execution, exhaustive call inventory, independently reviewed service evidence, proof no queued/retrying/paused/old/external writer can later dispatch, current Auth/role/lock/setup state, authority approval and approved immutable intervention event. Stopping process/waiting timeout alone does not prove remote quiescence. APIs used here lack password CAS/application idempotency key; if outcome/quiescence cannot be proved, hold indefinitely. No invented recovery SLA.

**Approval/dependencies/tests.** Approve A boundary, not a force flag. B/C require new exact contract; no new endpoint/schema/service under A. Depends on runbook and R-7 limits. Test interruption at every boundary, commit-before-error, late Auth after suspension/timeout, replay never dispatches, no time-based release or metadata-based proof.

## R-5 — Security-authority designation

**Existing/problem.** Reconcile checks active Admin then denies all state changes. Admin alone is not designated owner authority.

**Options.** A: server-only auditable authority document (recommended); immediate transactional revocation, schema/governance overhead. B: deployment UID allowlist; fewer documents, rollout-dependent changes. C: keep reconciliation unavailable; minimal privilege, no R-3 closure. D: owner-controlled custom mechanism. Never Admin self-enrollment.

**Exact A config.** systemControl/passwordResetAuthorities, required exact: schemaVersion1, enabled boolean, authorizedAdminUids unique UID array max20 (empty denies all), revision integer>=1, updatedBy UID, updatedAt Timestamp, approvalReference string matching `[A-Za-z0-9][A-Za-z0-9._:/-]{0,99}` (1–100 ASCII). Owner supplies exact initial UID list, approval provenance and authorized membership approver/executor; do not infer from email/repository. Require revocation-aware authentication/current active stationless ungated Admin AND enabled membership, rechecked inside reconciliation transaction. Missing/malformed denies.

No application enrollment endpoint. Separately owner-authorized controlled executor changes config revision and creates systemControl/passwordResetAuthorities/history/{changeId} in one transaction. Required exact audit: schemaVersion1, changeId UUID, actorUid UID (independently verified executor, not request input), previousRevision integer, newRevision integer=previous+1, previousEnabled/newEnabled booleans, previousAuthorizedAdminUids/newAuthorizedAdminUids unique UID arrays max20, approvalReference same pattern, occurredAt Timestamp. Bootstrap previousRevision0/enabledfalse/UIDs[]. Emergency disable audited identically. Racing authority revocation invalidates reconciliation transaction; already committed transition cannot be undone. No management tool/principal is provisioned now.

**Approval/changes.** Approve A exact config/history (revision is additional to earlier proposal), initial identities, assignment approver and separately authorized executor process, max20. Client deny rules coverage; no public endpoint/index/IAM expansion proposed. Existing privileged IAM can bypass document semantics: R-7/IAM review required.

**Tests/dependencies.** Nonmember/inactive/revoked/gated Admin, malformed/missing/disabled config, self-grant denied, zero members, bootstrap provenance, revision/revocation race, create collision/atomic history, client read/write denial. Depends R-6 and deployed IAM/Rules review.

## R-6 — Reconciliation audit contract

**Existing/problem.** Approved reset reserved/completed/recovery_required audits are not a reconciliation contract. Current endpoint correctly denies changes.

**Options.** A: one pre-Auth closure action with controlled reasons (recommended); least authority/secret exposure, limited inline context. B: free text1–500 NFC characters; useful context, secrets cannot reliably be excluded. C: no reconciliation; no new schema, holds persist. D: custom reviewed workflow.

**Exact request.** POST reconcilePasswordResetOperation exact `{operationId:UUID,expectedSecurityEpoch:integer,action:'close_pre_auth_hold',reason:'pre_auth_stalled'|'pre_auth_failure',reconciliationId:UUID}` and Idempotency-Key=reconciliationId. Both reason codes exactly16 ASCII characters; no whitespace/normalization/extra text. No client actor/target/execution; derive from verified identity/operation. ownership_conflict/service_outcome_unknown/audit failure are refusals, not closure reasons (narrows earlier unapproved proposal). No post-intent action.

**Exact audit path.** userRoles/{targetUid}/history/{operationId}-reconciled-{reconciliationId}.

| Required field | Type / allowed values |
|---|---|
| schemaVersion | 1 |
| action | password_reset_reconciled |
| reconciliationAction | close_pre_auth_hold |
| operationId, reconciliationId, executionId | UUID |
| actorUid, targetUid | UID |
| expectedSecurityEpoch, observedSecurityEpoch | integer, equal |
| resultingSecurityEpoch | expected+1 |
| authorityRevision | integer>=1 |
| gateSecurityRevision | integer |
| resultingSecurityRevision | gateSecurityRevision+1 |
| previousPhase | pending or recovery_required |
| newPhase | failed_safely_recovered |
| reason | exact two-code request enum |
| occurredAt | Timestamp |

No optional/extra fields. Path IDs/payload bind identity. Create-only in same transaction as gate/revision/operation/lock changes, no Auth calls. Reauthorize replay; exact existing event bound to same actor/op/reconciliation/action/reason/expected epoch returns original metadata without new transition despite advanced lock epoch. Changed binding409; malformed/conflicting event denies. Uncertain commit requires matching audit/operation/role/lock readback; no success without proof. No overwrite/delete/TTL/index. Retention R-8. Denied-request telemetry is not silently added to state-transition audit.

**Approval/dependencies/tests.** Approve A exact body, two reasons, event/path/replay and R-3/R-5 dependencies. Tests oversized/secret/extra reason, changed idempotency binding, duplicate/transaction retry, audit collision rollback, authority/role race, commit-before-error, direct client denial, no secret/cache, all post-intent actions rejected.

## R-7 — Additional decision: direct Auth / privileged writer boundary

**Existing/problem.** Removing UI updatePassword does not disable Firebase Auth authenticated password update/reset APIs. Old/custom clients, Console and external Admin SDK do not acquire Firestore locks. Current design serializes participating CaseTrack writers, not all Auth mutations. Firestore Rules cannot enforce Auth API dispatch fences; IAM controls privileged principals, not all user APIs.

**Options.** A: explicitly accept application-only coordination with privileged-writer restriction/inventory and held inconsistencies; deployable bounded scope, residual user-direct mutation risk. B: require global prevention and separately investigate/prove a platform design before release (recommended until A explicitly accepted); stronger acceptance, potentially significant auth/infrastructure changes. C: indefinitely withhold reset; availability loss. D: custom provider/control design.

**Approval.** State acceptance scope: A with exact residual-risk acceptance or B. No exactly-once/cancelable Auth guarantee. New provider/blocking controls/IAM/monitoring require separate concrete approval; no infrastructure is changed here. Dependencies: deployed IAM/Auth configuration inventory. Tests direct user Auth change during held reset, old clients, Console/external mutation, no automatic enable or stale gate clear; detection cannot be represented as prevention.

## R-8 — Additional decision: retention review

**Existing.** Approved no automatic deletion remains. Operations/locks/audits/new journals retain indefinitely; no credentials belong in them.

**Options.** A: accept indefinite metadata retention for initial release with named accountable owner and annual review (recommended interim); preserves evidence, UID privacy/cost burden. B: separately reviewed archive keeping dedup/tombstones/epochs/held evidence; storage benefit, extra design. C: defer release until retention review settled. D: custom organizational policy. No fixed-day purge/TTL is authorized; never age out holds or reuse request IDs.

**Approval.** A, exact retention-review owner supplied by owner, first review within12months of future enablement and coverage of UID/authority metadata, or C. This is governance approval, not change to11 settled policies. No schema/infrastructure change under A. Dependencies organizational/jurisdiction policy and volume/cost estimates. Tests no TTL/delete path, old idempotency remains non-replayable; archive tests only if separately designed.

## R-9 — Additional decision: integration/cutover and B3 correction scope

**Existing.** Readiness unconditionallyfalse. Actual role/provisioning/replay/first-change/setup writers unfenced; suspension adapter alone tested. No deployment authorized.

**Options.** A: keep closed, approve later integration after exact contracts, then separate release review (recommended); safe staging, delay. B: explicitly disable unfenced feature paths in future reviewed change; feature loss and R-7 still applies. C: leave partial indefinitely. D: owner maintenance plan. Never partially enable while unfenced writers remain.

**Approval/dependencies.** Select future integration scope; separately authorize implementation of approved R contracts and actual writers; separately authorize B3 test-only correction if desired. Require owner-reviewed maintenance/drain/quiescence evidence (not time alone), old-client/backend rejection, synthetic acceptance, rollback preserving holds/epochs and never restoring old disable/reset/enable. No deployment/enablement authorization from this document.

**Tests.** Actual CC04–12,14,16,17,20; promotion/demotion/status/station/last-Admin, provisioning replay, first-change, setup and Settings; deterministic barriers and real emulator/authenticated Admin route, old worker/client cutover, rollback. Resolve/disposition B3 with evidence, never blanket unrelated. Existing FIR failure has before/after baseline and separate tracking.

## Exact release-blocker register

| Check | Actual blocker | Access/approval/work/evidence required |
|---|---|---|
| Authenticated Admin verification | Browser mocks auth/fetch; direct core emulator is not HTTP; readinessfalse and no integrated synthetic Admin run | Approved contracts/integrated writers, isolated demo Functions+Auth+Firestore fixture, real bearer Admin/Operator sessions, auth/CORS/revocation/idempotency/browser tests; production accounts unnecessary |
| Deployed Rules | Read-only attempt stopped select-existing-cli-account, accountAvailablefalse; no deployed ruleset retrieved | Usable project-scoped read-only Rules credentials/session or provenance-bearing release/ruleset export; compare version/content to candidate; no deployment |
| Deployed IAM | Same no-account selection; no getIamPolicy result; gcloud unavailable | Read-only project/inherited/service-account policy access or authenticated export, group/custom-role/effective principal and outside-writer inventory |
| Cutover | Unfenced actual writers, unsettled contracts, no old-worker quiescence | Contract approvals, integration/tests, owner-authorized maintenance/deploy/rollback plan and quiescence evidence |
| Reset enablement | account-security-cutover.cjs alwaysfalse, no runtime override | All release gates and separate explicit owner enablement/deployment approval |
| Retention | Accountability/period/privacy-cost acceptance not recorded | R-8 and named review owner; no deletion implied |
| Incomplete tests | CC04–12,16,20 actual integration absent;14 adapter-only;17 no real cutover; production revocation timing uncertified | Integrated actual writers, deterministic races, emulator/authenticated route acceptance; no mock equivalence claim |
| B3 | Winner-assumption failure line187; reproduced unchanged | Reviewed winner-aware oracle correction, complete B3 rerun; see assessment; untouched in review |
| Post-intent recovery | No general outcome/quiescence proof | R-4 conservative indefinite hold; exceptional evidence/transition separately reviewed |

## Firebase primary references

[Manage users/recent sign-in](https://firebase.google.com/docs/auth/web/manage-users); [Decoded token auth_time](https://firebase.google.com/docs/reference/admin/node/firebase-admin.auth.decodedidtoken); [ID token verification/revocation](https://firebase.google.com/docs/auth/admin/verify-id-tokens); [Firestore server bypass/IAM](https://firebase.google.com/docs/firestore/security/rules-conditions). The300-second policy is a new proposal, not a Firebase default requirement.

Only review documentation and disposable loopback emulator evidence changed during this review. No source/test repair, Rules/IAM mutation, production data, deployment, commit, push or Phase2A. See PHASE-1B-B3-EMULATOR-FAILURE-ASSESSMENT.md.
