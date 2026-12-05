# Integrated implementation — 4 December 2026

**OWNER APPROVED21/21; local implementation PARTIAL; release BLOCKED.** Source work is complete for participating fence paths, but full acceptance is not claimed. R6 global replay binding cannot be guaranteed by the approved per-operation audit path. Production HTTP reconciliation remains unavailable. R7 OptionB remains required and unfulfilled.

## Work packages

| WP | Status | Completed / remaining |
|---|---|---|
|01 baseline/inventory|PASS|Working tree preserved; current build/app/Phase1B baseline; writer inventory|
|02 B3|PASS|Winner-aware oracle, both deterministic winners, full emulator rerun|
|03 foundation|PARTIAL|Resetv2, parent fence, S1, revision proof; production migration not executed|
|04 writers|PARTIAL|Actual Settings/setup/provisioning/role/first-change fenced; no global remote-service atomicity; comprehensive acceptance not certified|
|05 authority/recovery|PARTIAL|Authority core and pre-intent closure tested; production designation missing; HTTP R6 gap blocks exposure|
|06 platform/read-only|BLOCKED|Direct Auth counterexample; Rules/IAM account selection unavailable|
|07 verification|PARTIAL|Units, emulator real HTTP, B3, Rules,16 visual combinations run; production/platform checks remain blocked|
|08 governance/release|PARTIAL|Retention owner, dry-run/cutover/rollback specification and gates documented; no real cutover/rollback authorization|

## Actual implementation

Reset reservations now atomically set schemaVersion2, post-gate revision and exact owner marker. Each Auth dispatch has durable intent and a fresh ownership check; successful release increments role revision. Schema1 operations remain inspect-only. Existing password-only/no-replay/unknown-hold properties remain.

Settings reauthenticates client-side, force-refreshes bearer token and uses changeOwnPassword; current password never reaches backend. Server enforces300-second auth_time, provider/role/station/gate and12–128 code-point policy. Client context generation suppresses stale results; secrets clear on completion/cancellation/auth change. UI design unchanged.

Setup registry now binds v2 issue epoch, shares parent ownership for claim, uses S1 intents/confirmations, atomically finalizes token+gate+journal+lock, and refuses consuming release. Invalid/legacy records fail closed. Expiry never frees consuming state. Used-token reset eligibility checks matching completed journal; issuance/revoke increment epochs and revisions.

Provisioning reserves parent before Auth creation; interrupted requests never acquire a new lease through elapsed time. Completed replay returns metadata and does not rotate/enable credentials. Existing-account collisions fail closed. Actual role writers check shared fences; revoke invalidates old reset/S1 ownership while preserving evidence. First mandatory change acquires first_password_change parent and checks completed reset gate provenance before clearing gate. Failures retain locked evidence; no new first-change journal schema was invented.

Authority manager is internal dependency-injected code requiring separately verified executor; no public assignment endpoint/default principal. Production reconcile stays503. Local core permits only proved reserved/no-intent closure; post-intent operations remain held indefinitely.

## Source scope

New in this integration pass (some other Phase1B files were already untracked before it):
- functions/tests/account-security-live-browser.cjs
- functions/password-policy.cjs
- functions/tests/password-policy.test.cjs
- scripts/rehearse-account-security-cutover.cjs
- functions/account-security.cjs
- functions/password-reset-reconciliation.cjs
- functions/security-authority.cjs
- functions/self-password-http.cjs
- functions/tests/account-security-integration.test.cjs
- functions/tests/account-security-http.firestore-emulator.test.cjs
- scripts/plan-account-security-migration.cjs
- scripts/verify-settings-password.mjs
- scripts/report-phase1b-integrated.cjs

Modified in this pass:
- functions/password-reset-security.cjs
- functions/password-reset-http.cjs
- functions/account-security-cutover.cjs
- functions/admin-role-management.cjs
- functions/operator-email.cjs
- functions/password-setup.cjs
- functions/index.js
- assets/js/settings.js
- pages/settings.html
- assets/js/operator-management.js
- public/sw.js
- firestore.admin-panel.rules
- package.json
- functions/tests/helpers/security-memory.cjs
- functions/tests/password-reset-security.test.cjs
- functions/tests/admin-users-pagination.test.cjs
- functions/tests/operator-email.test.cjs
- functions/tests/password-setup.test.cjs
- functions/tests/operator-email.firestore-emulator.test.cjs
- functions/tests/password-setup.firestore-emulator.test.cjs
- functions/tests/password-setup-completion.firestore-emulator.test.cjs
- functions/tests/password-reset.firestore-emulator.test.cjs
- test/password-reset.rules.test.mjs
- scripts/run-phase1b-emulator-tests.cjs
- scripts/verify-password-reset-ui.mjs
- scripts/review-phase1b-cloud-readonly.cjs

Prior sidebar/AddCase/Phase1A/credential-dialog work preserved. Protected Dashboard/chart/topbar designs not edited. Changes to operator-management handle metadata replay only; no redesign.

## Limits and new contract gap

A reconciliationId reused against another operation reaches a different approved audit path. Per-operation replay is implemented, but global immutable-ID binding cannot be enforced by that path alone. No extra registry/global mutex was invented. Minimal proposed follow-up: server-only global claim document keyed reconciliationId, atomically binding request+audit transition; exact schema/retention/access approval still required. This is a new storage-contract decision, not reapproval of21 policies.

An already-dispatched Auth enable/password call cannot be canceled by a Firestore epoch. In particular, a remote reactivation enable already in flight can race a later suspension; local pre-dispatch checks cannot prove global priority. R7 remains release-blocking. Malformed metadata fails closed; no force override. Old workers must be operationally removed before migration.

## Verification

[verification summary](integrated/verification-summary.json), [final emulator log](integrated/final-emulator-verification.log), [Phase1B log](integrated/phase1b-tests.log), [authenticated HTTP evidence](integrated/authenticated-results.json), [UI evidence](integrated/ui-results.json), [usage](integrated/performance.json). Counts overlap; they are not unique-test totals.

Captured current application baseline 99pass/1fail/100total. The baseline file is authoritative: integrated/baseline-app.log; final main app counts in verification-summary.json. Do not reuse older report totals. Existing FIR color-token failure remains unchanged. The initial broad Functions invocation outside emulators yielded132 pass/3 fail/5skip: three pre-existing emulator tests lacked host guards and attempted the synthetic demo project with a generated invalid credential. No real project/account or successful remote mutation was involved. Correct command uses loopback demo emulators and all tests execute there. No unrelated test source was changed.

No production mutation, authority assignment, migration, Rules/IAM deployment, paid activation, commit, push or Phase2A occurred.
