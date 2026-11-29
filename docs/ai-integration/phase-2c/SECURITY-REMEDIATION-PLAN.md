# Phase 2C Security Remediation Plan

**Assessment date:** 2026-11-24  
**Scope:** Planning and documentation only. No production resource was changed, no Firestore data was read or written in this phase, and no deployment or credential revocation was performed.

## Executive assessment

**Overall status: NOT READY.** Phase 2B evidence records a deployed default Firestore rule that grants every authenticated user read and write access to every document. The checked-in `firestore.admin-panel.rules` is materially narrower, but its compatibility and complete collection coverage are not yet established. Project-level Editor privilege on the Functions runtime identity and an exposed Firebase CLI OAuth session also require owner-led remediation. App Check is not configured in the inspected application/deployment metadata. Real AI tools must remain disabled.

| Priority | Finding | Status | Next safe action |
|---|---|---|---|
| P0 Credentials | `firebase login:list --json` output in the prior assessment tool transcript contained Firebase CLI OAuth credential material. No values are repeated here. | FAIL | Owner revoke the Firebase CLI grant/session, then reauthenticate interactively. Review and restrict retained transcripts/logs. |
| P1 Firestore | Deployed default database rule is authenticated-user-wide read/write. | FAIL | Capture reviewed rule snapshot securely, complete collection/workflow matrix, emulator authorization tests, then stage a deny-by-default ruleset. |
| P2 IAM | Functions share the default Compute service account with project-level Editor. | FAIL | Inventory effective permissions/dependencies and migrate by canary to dedicated least-privilege runtime identities. |
| P3 App Check | No App Check initialization/enforcement evidence was found in inspected app and project service metadata. | BLOCKED | Select compatible web provider and instrument/monitor before any enforcement decision. |
| P4 AI | Phase 2A owner gate is frontend email configuration; no server-side owner authorization exists for future AI tools. | FAIL | Define UID-based server authorization and egress tests before implementation. Keep real tools disabled. |

## Evidence basis and limits

This report uses the Phase 2B reports under `docs/ai-integration/phase-2b/`, repository `firestore.admin-panel.rules`, `firebase.json`, Functions source, and Phase 2B read-only deployed metadata. The existing `firebase.json` selects `firestore.admin-panel.rules` and includes project assertion predeploy scripts. That is not evidence that the deployed rules match it. Phase 2B records the deployed default database release as `allow read, write: if request.auth != null`; a separate `restore-check-20261020` database was deny-all and does not protect the default database.

The Phase 2B inspection did not verify inherited organization/folder IAM, all effective IAM conditions, service-account keys, complete Auth user claims, every client workflow, or every external logging destination. These remain explicit blockers. See the companion reports for per-area plans and test matrices.

## Ordered remediation sequence

1. **Contain the exposed OAuth session.** Owner performs the steps in `CREDENTIAL-EXPOSURE-RESPONSE.md`. Do not copy or paste token values into tickets, reports, or chat.
2. **Secure the rules change candidate.** Preserve the deployed snapshot in an access-controlled owner location, without placing credential material or real case records in the repository. Reconcile all collections and app operations in `FIRESTORE-AUTHORIZATION-MATRIX.md`.
3. **Prove authorization in the emulator.** Use synthetic records and Auth identities only. Run positive and negative role/station tests, query-shape tests, and workflow regression tests per `FIRESTORE-RULES-TEST-PLAN.md`.
4. **Review Functions and IAM.** Inventory each deployed function's runtime identity and all permissions before creating narrower service accounts. Migrate one low-risk canary at a time as described in `IAM-LEAST-PRIVILEGE-PLAN.md`.
5. **Instrument App Check without enforcement.** Confirm PWA/browser compatibility, provider configuration and metrics. Keep enforcement off until the acceptance threshold is met.
6. **Reassess AI authorization and privacy.** Require stable owner UID authorization at a trusted server boundary for any future server-mediated tool. Do not permit private conversation text, case fields, tool output, or identifiers to reach OpenAI or third-party telemetry.
7. **Controlled release only after owner approval.** Follow `SAFE-DEPLOYMENT-AND-ROLLBACK.md` and the gates in `SECURITY-READINESS-GATE.md`.

## Guardrails

- No client UI check is an authorization boundary. Firestore Rules and server-side function checks must enforce access.
- Admin SDK calls bypass Firestore Rules; each callable/HTTP handler must independently authenticate, authorize, validate inputs, and constrain returned fields.
- Firestore IAM is not a substitute for document-level station checks. Use Rules for client access and explicit server-side station predicates for Admin SDK paths.
- No AI function, real-data tool, write operation, or external AI egress is approved by this assessment.
- This plan is not a deployable ruleset and does not certify any production configuration as safe.

## Companion documents

- `FIRESTORE-AUTHORIZATION-MATRIX.md`
- `FIRESTORE-RULES-TEST-PLAN.md`
- `IAM-LEAST-PRIVILEGE-PLAN.md`
- `APP-CHECK-ROLLOUT-PLAN.md`
- `CREDENTIAL-EXPOSURE-RESPONSE.md`
- `SAFE-DEPLOYMENT-AND-ROLLBACK.md`
- `SECURITY-READINESS-GATE.md`
