# Phase 2B Readiness Gate

**Decision: NOT READY.** No real FIR integration is authorized by this assessment. All gates below are assessed for enabling real read-only tools, not merely viewing the synthetic prototype.

| Required gate | Status | Evidence and objective exit criteria |
|---|---|---|
| Verified authorization | **FAIL** | Active default Firestore Rules allow all reads/writes to every authenticated user. Phase 2A owner email gate is client-side only. Exit: deployed Rules and each data endpoint enforce valid owner UID, active role, and station scope; no unauthenticated, non-owner, revoked, password-change-required, or cross-station access in emulator and approved read-only verification. |
| Approved data-access boundaries | **FAIL** | Active Rules differ from checked-in station-scoped file; broad `roles/editor` is assigned to default Functions Compute service account. Exit: owner-approved collection/field allowlist, bounded query plan, station scoping, authoritative Rules, dedicated least-privilege runtime identity, deployed-source/config parity documented. |
| No external sensitive-data transmission | **BLOCKED for real tools** | Phase 2A synthetic flows had zero non-local requests; no Firebase Auth owner branch, Firestore tool, or real tool payload exists to test. Exit: synthetic request-body canaries prove no prompt/case IDs/records/results/errors reach OpenAI, telemetry, third-party scripts, or unapproved destination across success/errors/retries/offline/sign-out. |
| Existing status logic preserved | **PASS for Phase 2A scope; BLOCKED for integration truth table** | Phase 2A did not change `fir-status.mjs`, status model, or StatusMap. Existing color-token regression mismatch is separately unresolved. Exit: tools call the existing status derivation, with owner-approved BR-01..05 test truth table and no duplicate AI-specific status rules. |
| Synthetic test coverage | **BLOCKED for the eight tools** | Phase 2A has 5 parser/privacy unit tests and 3 browser tests; none exercise Firestore tool contracts. Exit: emulator fixtures cover auth, role, station, data-boundary, date/status, legacy-link, pagination, error and egress cases for every proposed tool. |
| Regression assessment complete | **PASS** | The color test is pre-existing and unresolved; expected `#5B8DEF` conflicts with tracked shared token `#55d1aa`. It is not attributable to Phase 2A. Exit to release should still include a clean regression suite or an approved disposition for the existing failure. |
| Owner approval | **BLOCKED** | The request explicitly says stop and wait for owner approval. No approval to build/connect real tools is included. Exit: owner signs off after all technical gates pass and BR-01..05 are mapped precisely; BR-06+ remain excluded until separately resolved. |
| Deployed security state reviewed | **PASS for Rules/IAM/Functions listing; BLOCKED for remaining controls** | Read-only API verified active Rules, project IAM, Auth project config, App Check service list, Functions inventory. Per-user custom claims, inherited IAM, Hosting headers/CSP, Cloud Logging policies, API key restrictions and deployed source archives remain unreviewed. Exit: access/evidence for these controls and deployment parity review. |

## Minimum sequence before any real tool integration

1. Address and verify deployed Firestore Rules; do not use UI checks as authorization.
2. Replace broad runtime `Editor` grants with dedicated least-privilege roles and review effective IAM.
3. Confirm the owner’s Firebase Auth UID and role/station policy; email allowlisting alone is inadequate.
4. Approve exact fields, queries, caps, retention, error handling and the BR-01..05 mapping; keep BR-06+ out.
5. Implement one read-only tool at a time, using existing domain model functions and scoped queries.
6. Pass synthetic emulator, egress, storage/logging, security, regression and accessibility checks.
7. Obtain owner approval before connecting tools to the live app or data.

No deployed resource or app code was changed. Work stops at this assessment pending owner approval.
