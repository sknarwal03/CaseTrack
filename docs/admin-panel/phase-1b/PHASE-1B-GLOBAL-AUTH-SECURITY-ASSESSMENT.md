# R7 global Firebase Auth security assessment

**Focused blocker review 01 — 4 December 2026 (Asia/Calcutta). Assessment only.**

**Decision:** R7 Option B remains approved and **NOT ESTABLISHED**; G11 remains FAIL and Phase 1B production release BLOCKED. The confirmed defect is a credential-coordination bypass for the authenticated account, not demonstrated cross-user takeover or RBAC escalation. No documented minimal configuration reviewed establishes universal password-mutation fencing. Recommend retaining the current architecture and keeping Admin reset disabled while obtaining bounded platform clarification and separately authorizing independent local work. No authentication redesign is authorized or recommended for implementation now.

This update supersedes the earlier assessment's broad impact wording. All 21 approved policies remain unchanged. Withholding reset does not satisfy R7; it avoids enabling the feature before acceptance. B4 admin-assisted recovery and the reconciliation schema are separate and unchanged.

## 1. Evidence reused and limits

- [Owner decision register](PHASE-1B-OWNER-DECISION-REGISTER.md): CT-ADMIN-P1B-R7 = B, global prevention required; no implicit substitution with application-only coordination.
- [Final release readiness](PHASE-1B-FINAL-RELEASE-READINESS-REPORT.md), [writer inventory](ACCOUNT-SECURITY-COORDINATION-MATRIX.md), and [authenticated verification](PHASE-1B-AUTHENTICATED-ADMIN-VERIFICATION.md).
- [Existing HTTP evidence](integrated/authenticated-results.json), [final Functions log](integrated/functions-final.log), and [existing reproduction source](../../../functions/tests/account-security-http.firestore-emulator.test.cjs). The relevant source is the “R7 counterexample” block.
- [Read-only access blocker](integrated/cloud-readonly-review.json): project casetrack-97a4e; account selection failed before authenticated Rules/IAM retrieval, accountAvailable=false. This does not prove a particular missing permission.
- Existing baseline, not rerun here: Functions194/194, Phase1B160/160, Rules15/15, pagination30/30, actual authenticated browser16/16 combinations. App99/100, existing unrelated FIR StatusMap failure. Overlapping suites are not additive unique counts.

The reproduction signs in a synthetic Operator, creates a valid password_reset/recovery_required parent hold, sends that same user's ID token and a new password to the loopback Auth Emulator accounts:update endpoint, receives200, authenticates with the new password, and verifies that the Firestore hold remains recovery_required. The test does **not** exercise a concurrent live Admin reset, a gated target at that step, suspension bypass, another user's UID, OOB reset, or production Auth enforcement. Other HTTP tests separately establish held first-change denial and revoked-bearer denial.

No repeated emulator investigation or production probe was necessary. This assessment reviewed existing source/evidence and current primary documentation. No new test result is claimed.

### Existing configuration: what is actually known

Local CaseTrack uses Firebase email/password, client Firebase sessions/direct Firestore access, server role checks, and a backend Settings password endpoint. The local reset export is closed with503; legacy reset is rejected; no readiness override was added. Settings checks auth_time within300 seconds and reads the authenticated project's password policy per request. That application policy is not Firebase's universal recent-login threshold.

**Current deployed** provider flags, Identity Platform subtype, password policy, App Check enforcement, blocking triggers, API-key restrictions, Rules release and effective/inherited IAM remain unverified. Do not infer deployed settings from emulator defaults. A future read-only review should obtain only non-secret configuration and effective principal/permission provenance, never tokens, password hashes or config secrets.

Earlier [AI integration read-only assessment](../../ai-integration/phase-2b/READ-ONLY-INTEGRATION-ASSESSMENT.md) dated24 November2026 reported permissive deployed Rules and default-runtime Editor; [its security gate](../../ai-integration/phase-2c/SECURITY-READINESS-GATE.md) documents those independent risks. These are historical findings requiring current verification, not superseded by local15/15 Rules results. They are not consequences demonstrated by the self-password bypass.

## 2. Exact API and permission boundary

| Path outside CaseTrack coordinator | Required authority | Scope / evidence |
|---|---|---|
| POST v1/accounts:update with idToken,password; SDK updatePassword is the client equivalent | Valid project user ID token; Firebase enforces its security-sensitive recent-sign-in requirements. API key identifies the project, not Admin authority; App Check may additionally apply | Own token's account. Confirmed emulator hold bypass; documented service capability. A supplied arbitrary localId is not an ordinary-user cross-account grant |
| POST v1/accounts:resetPassword with newPassword and valid PASSWORD_RESET oobCode | Possession of applicable reset code, normally delivered through the account's email/recovery channel; no existing signed-in session necessary for that flow | Account bound to the code. Documented independent mutation path; not reproduced under a CaseTrack hold |
| Same resetPassword method with email,oldPassword,newPassword | Knowledge of that account's current password, under service checks | Documented alternative without OOB code; production/project applicability not tested. This prevents relying solely on revoking an existing ID token |
| accounts:sendOobCode / sendPasswordResetEmail | Project/request checks and email destination; receiving/possessing the code is needed for completion | Requests a code; does not itself change a password. Already-issued codes must be included in any prevention proof |
| Admin SDK updateUser(uid,{password}), Console privileged user management, administrator REST account-update variants | Authorized administrator/service principal; relevant update API permission is firebaseauth.users.update, not ordinary Operator RBAC | Can affect permitted target accounts without CaseTrack locks. Documented privileged capability; effective deployed principals not inventoried |
| Tenant-specific administrator account-update variant | Correct tenant/project scope and authorized principal | Documented platform surface; no evidence CaseTrack currently uses tenants. CaseTrack's own endpoints reject tenant-scoped tokens |

The update API distinguishes end-user ID tokens from privileged UID targeting: [accounts.update](https://docs.cloud.google.com/identity-platform/docs/reference/rest/v1/accounts/update). Independent recovery prerequisites: [accounts.resetPassword](https://docs.cloud.google.com/identity-platform/docs/reference/rest/v1/accounts/resetPassword), [sendOobCode](https://docs.cloud.google.com/identity-platform/docs/reference/rest/v1/accounts/sendOobCode). Privileged management: [Admin user management](https://firebase.google.com/docs/auth/admin/manage-users), [IAM access control](https://docs.cloud.google.com/identity-platform/docs/access-control), [tenant update](https://docs.cloud.google.com/identity-platform/docs/reference/rest/v1/projects.tenants.accounts/update). [Firebase API keys](https://firebase.google.com/docs/projects/api-keys) are public identifiers; hiding a key or URL is not authorization.

## 3. Actual consequences, without overstating them

| Question | Finding / confidence |
|---|---|
| Can an Operator change another user's password? | Not with only their own ordinary ID token. Cross-user mutation needs the other account's credential/recovery capability or privileged authority. No cross-user exploit demonstrated |
| Role, station or case-data permissions? | Password-only mutation does not write userRoles, station assignment, coordinator or Rules. Local RBAC remains a separate boundary. No escalation/data disclosure demonstrated. Do not certify live data confidentiality while deployed Rules are unverified and older permissive-Rules findings remain open |
| Mandatory password-change gate? | Direct Auth mutation does not clear mustChangePassword or its gate owner/revision. Local Rules and save-FIR authorization check the role gate; shared-layout redirects gated users. Thus changing the Auth password is not proof of gate completion. The exact direct-mutation-while-gated combination was not reproduced; source separation and separate held-first-change tests support this conclusion |
| Active Admin reset interference? | Credible integrity/availability risk: an otherwise eligible self change or OOB completion can race the Admin write; the last accepted password write determines the credential. A delivered temporary password may no longer work; metadata cannot establish which password is current. Confirmed mutation under a held operation, but actual simultaneous remote ordering was not tested. No claim of takeover or certain timing |
| Security hold/application access? | Existing hold blocks participating account operations. It is **not** a universal application-session quarantine: local data Rules primarily check role/status/mustChangePassword, not every parent hold. Reset normally installs a mandatory-change gate. Do not claim every hold by itself denies all case reads |
| Suspended account enabled? | No demonstrated or documented ordinary self-password capability to re-enable an account or change Firestore revoked status. Password-only writes do not set disabled=false. Privileged writers can enable accounts; an already-dispatched privileged activation racing suspension is a distinct issue. Disabled-account propagation and previously issued tokens still require proper access checks |
| Another user's credentials exposed? | No. This write flow supplies a new password; it does not retrieve another user's plaintext password. Existing metadata/status responses omit credentials. Compromised target tokens/mailboxes are separate prerequisite compromises, not evidence created by this test |
| Is normal self-password change inherently a vulnerability? | No. It is intended Firebase behavior. It becomes a CaseTrack defect against approved R7 when it bypasses operation serialization or held recovery. A stolen sufficiently recent target session can be abused within service checks; no token theft was demonstrated |

Risk classification: **release-blocking coordination/credential reliability gap under approved R7**, with possible account-recovery disruption. Evidence does not support calling this alone an unauthenticated takeover, cross-station access, suspension bypass or credential disclosure. Account compromise cannot be ruled out in every broader scenario, but must not be asserted from this counterexample.

## 4. Controls: prevention versus mitigation

| Control | Actual effect and classification | What it cannot establish |
|---|---|---|
| Recent authentication | Partial prevention of stale-session sensitive updates; useful session-theft mitigation | Legitimate fresh sign-in/reauthentication still permits self changes. CaseTrack300-second endpoint rule cannot govern direct service calls |
| Refresh-token revocation and revoke-aware bearer checks | Session containment; tested local revoked-bearer rejection. Password changes themselves affect session validity | No atomic hold-to-Auth fence, remote cancellation, or permanent ban on new sign-in/recovery. Existing ID-token validity depends on resource-side revocation enforcement; do not promise instantaneous universal logout |
| Native password policy | Prevents passwords violating configured enforced criteria, subject to service semantics | No lock ownership/epoch predicate. A compliant new password can still conflict |
| App Check Authentication enforcement | Actual rejection of requests without accepted attestation; **partial** abuse prevention | SetAccountInfo and ResetPassword are covered, but accepted app attestations are not CaseTrack operation authorization. An attested client can still issue an otherwise authorized conflicting mutation |
| Identity Platform blocking functions | Actual denial at supported create/sign-in/email/SMS boundaries; before-email can limit new reset emails | No documented general before-password-update trigger. Existing sessions, old OOB codes, old-password mutation and privileged writes are not proven fenced by these hooks. Upgrade alone is not a fix |
| Client creation/deletion restrictions | Actual prevention for the named user signup/deletion actions | Published config permissions expose disabledUserSignup/disabledUserDeletion, not a demonstrated disabledUserPasswordUpdate switch |
| Disabling email/password provider | Operational feature restriction; interrupts current sign-in/recovery architecture | Not a demonstrated per-account lock-aware update prohibition. Do not assume existing tokens/linking/action codes become safe or preserve current users' login |
| IAM least privilege; restrict Console, keys and external writers | Actual prevention for unauthorized privileged principals; operational restriction for allowed writers | User-ID-token APIs remain separate. Inherited/group/custom roles, impersonation, deploy/config privileges and break-glass must be reviewed. Application code cannot restrain an arbitrary owner able to alter its enforcement |
| Backend Settings proxy/coordinator | Actual prevention for participating paths; validates ownership and preserves evidence on unknown outcomes | UI replacement does not remove independent Auth endpoints |
| Application role/status/gate enforcement and client-deny Rules | Actual prevention of unauthorized protected application access within verified policy; security-metadata integrity | Firestore Rules do not intercept Auth password mutation or constrain Admin SDK access. Not proof of global Auth serialization |
| Logs/alerts or passwordUpdatedAt comparison | Detection/operational response, if available and separately configured | Metadata/timestamps cannot recover the effective password or safely authorize replay/unlock; post-event detection is not prevention |
| API-key/CORS restrictions, hidden buttons, endpoint obscurity | Quota/origin hygiene or UI behavior | No complete security boundary against a valid authenticated client; no per-method hold CAS |

Sources: [recent login](https://firebase.google.com/docs/auth/web/manage-users), [session semantics](https://firebase.google.com/docs/auth/admin/manage-sessions), [password policy](https://docs.cloud.google.com/identity-platform/docs/password-policy), [Auth App Check operation coverage](https://docs.cloud.google.com/identity-platform/docs/admin/app-check-integration), [enforcement](https://firebase.google.com/docs/app-check/enable-enforcement), [blocking-function events and limitations](https://firebase.google.com/docs/auth/extend-with-blocking-functions), [published config permissions](https://docs.cloud.google.com/identity-platform/docs/reference/rest/v2/Config), [Rules/server boundary](https://firebase.google.com/docs/firestore/security/rules-conditions).

App Check's Identity Platform integration is documented as Pre-GA at review time; provider/SDK/PWA compatibility, rollout and pricing must be verified before any future proposal. No paid upgrade/enforcement was activated. No amount of combining the above partial controls supplies evidence of an undocumented universal hook.

## 5. Practical options, increasing architectural complexity

| Option | Effectiveness / remaining paths | Complexity, user impact, migration | Recurring cost / maintenance | Approval / roadmap effect |
|---|---|---|---|---|
| A. Keep Firebase architecture; verify configuration, revoke checks, role/gate Rules and narrow privileged writers | Stronger bounded application security; direct authorized self update/recovery still bypasses coordinator. **Does not satisfy R7B** | Low–medium targeted verification/hardening; possible reauthentication/attestation compatibility impact. No identity/data migration | Existing Auth/Functions/Firestore usage; extra audit/logging/read costs only if chosen. Low–medium maintenance | Read-only access now; each later change separately scoped. Enabling reset with this residual risk would require an **explicit replacement R7 decision**, not claimed here. Independent roadmap work need not wait |
| B. Minimal supported platform configuration, if Google demonstrates a sufficient control | No sufficient documented switch established. App Check/Identity Platform/IAM improve subsets, not all paths | Low–medium only if a concrete supported control is identified. Require rejection of direct update, recovery/old codes, old tokens, privileged bypass and in-flight races while preserving authorized writes | Depends on service/attestation/Functions/MAUs. No project-specific amount justified | Owner may authorize a bounded Google support clarification/read-only review. No blind upgrade. Stop if unsupported rather than expand automatically |
| C1. Backend-only Firebase credentials/tokens and application sessions, if R7 truly demands it | Technically plausible control of browser capability only if clients no longer receive usable Firebase mutation credentials and all native sign-in/recovery/old-token paths and privileged writers are demonstrably closed. Not validated here | **High**: changes login/session/CSRF/recovery and current direct Firestore SDK access; likely backend mediation. UID/case ownership preserved; token retirement/cutover needed | Hosting, security operations, session availability and monitoring; high continuing ownership | Separate design/security review, migration/cost approval. Could delay Admin roadmap substantially; not recommended as immediate task |
| C2. External managed credential authority/federation | Can move password policy to a controllable authority; still must prove native Firebase password linking/reset/update cannot recreate a usable bypass | **High**: provider login/recovery, UID mapping and legacy credentials/tokens need cutover. Federation/custom tokens alone do not prove prevention | Provider MAUs/licensing, integration and possible messaging; medium–high maintenance | Separate feasibility/design/provider approval; do not build a bespoke password store. Only consider if B fails and owner insists on enabling reset under unchanged R7 |
| D. Keep Admin reset disabled; continue approved independent local improvements | Removes exposure to the new Admin-reset workflow; **does not eliminate native self changes or fulfill R7**. Other account-operation/global-platform risks still need their own review | Minimal incremental implementation, no migration or login impact; users lack this Admin reset feature. Do not silently replace it with Console resets or B4 | No new service cost; low incremental gate/regression maintenance | **Recommended now.** Owner approves future independent scope; release/reset gate stays closed. No next-phase work started |

[Custom-token documentation](https://firebase.google.com/docs/auth/admin/create-custom-tokens) supports custom identity exchange, not a blanket password-mutation prohibition. A proxy that still returns ordinary Firebase user tokens is not C1. C options are architecture candidates, not verified prevention implementations. Do not promise “global” control over principals who can change IAM/config/deployed code; the owner must specify the trusted privileged boundary before any acceptance proof.

[Identity Platform pricing](https://cloud.google.com/identity-platform/pricing) depends on sign-in method/MAUs and messaging. App Check attestation, Functions, database, logging or external IdP charges may be additional. No usage data or provider design supports an honest rupee/month quote or fixed engineering deadline. Relative complexity above is an estimate, not a delivery commitment.

### Minimum evidence before accepting any proposed prevention

A named supported mechanism must enforce the hold at the actual password authority, retain authorized coordinator writes, cover direct update and both recovery prerequisites, account for existing clients/tokens/codes and all allowed privileged writers, and define already-dispatched-write behavior. Validate using isolated fixtures, then separately approved non-destructive platform verification. A sign-in denial, eventual revocation, warning log or timestamp mismatch does not pass this criterion.

## 6. Can Admin Panel Phase 2A–2D proceed independently?

**Yes for independent, separately authorized local work; no blanket phase acceptance or production release.** R7 is a password-authority boundary, not an inherent dependency of pagination, accessible tables, read-only station/user views or error-state improvements.

There is a documentation limitation: the inspected Admin Panel reports, docs19–21 and UI/UX plans do not define a unique Admin Panel Phase2A/2B/2C/2D scope mapping. Repository docs under ai-integration and UI/UX reuse these labels for different projects, some already implemented. They must not be substituted for the user's intended Admin phases.

| Intended Admin phase | Local feasibility now | Actual dependency / conflict |
|---|---|---|
| 2A | Conditionally feasible; exact scope mapping unverified | Pure read/UI work has no reset dependency. Account mutation work shares coordinator/role revisions and needs explicit review |
| 2B | Conditionally feasible; exact scope mapping unverified | New search/filter/list work, if later authorized, must preserve server RBAC/station isolation; no need to enable reset. Account recovery work is dependent |
| 2C | Conditionally feasible; exact scope mapping unverified | Read-only audit/status views can use synthetic fixtures; reconciliation/authority writers cannot bypass pending contracts/designations |
| 2D | Conditionally feasible; exact scope mapping unverified | Independent reliability/accessibility tests are local-safe. Migration, global sessions/credentials, Rules deployment and cutover remain separate gates |

These are dependency categories, **not invented phase definitions**. Exact phase-level acceptance is BLOCKED on locating/supplying the intended scopes. Authorization for this assessment does not authorize implementing any category.

Shared conflicts regardless of label: admin-role-management/index/Settings/setup writers, role/gate/epoch schemas, shared auth and service worker, broad style changes affecting protected icons/chart, and shared security tests. Future work must preserve held records, fail-closed endpoint readiness and authorization; use synthetic accounts; test relevant regressions. Do not deploy the entire dirty worktree merely because an independent feature is locally ready. Independent production releases require their own authorization and deployed Rules/IAM acceptance; historical deployed security findings remain material.

## 7. Exact owner decisions and release disposition

**Already approved:** all21 policies, including R7B. No reapproval requested and no automatic downgrade.

**Recommended owner choices:**

1. Endorse D as the interim product direction: keep Admin reset disabled and retain R7B as an unmet release gate. This is feature deferral, not residual-risk acceptance.
2. Supply a usable **read-only** authorized session or provenance-preserving redacted exports of deployed Auth/App Check/Rules configuration and effective IAM (including inherited bindings/impersonation). No IAM grant or secret output is requested as part of this task.
3. Decide whether to authorize a bounded Google support clarification about a supported password-update/recovery fence. No paid activation or migration; a paid support purchase, if needed, is a separate decision.
4. Identify exact Admin Panel Phase2A–2D scope documents and separately authorize the first independent local scope if desired.
5. Only if enabling reset under unchanged R7 remains essential after that review: separately approve a concrete C feasibility/design brief and trusted privileged-writer boundary. No migration/implementation approval is implied. Alternatively, any future relaxation to application-only scope requires an explicit new owner policy decision and residual-risk statement; it is not recommended or adopted here.

Other Phase1B blockers (global reconciliation-ID contract, authority UIDs/executor, deployed verification, migration/quiescence and separate release authorization) remain as recorded in the final report, outside this focused resolution.

**Current status: assessment complete for owner review; global prevention NOT ESTABLISHED; production release BLOCKED; reset disabled.** Only this existing assessment report was updated. No application/test/Rules/IAM/source-generator change, production read/write, new reproduction, migration, paid activation, deployment, commit, push, reconciliation implementation or next-phase implementation occurred. Documentation links and git diff whitespace were checked; previous suite results were reused.
