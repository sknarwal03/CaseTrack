# Security Readiness Gate

## Current decision: NOT READY

No production remediation is authorized by this report. Real FIR tools and AI integrations remain disabled. The Phase 2B findings below are evidence from that read-only assessment; Phase 2C created documentation only.

| Gate | Status | Evidence / exit condition |
|---|---|---|
| Credential exposure contained | **FAIL** | Phase 2B `firebase login:list --json` tool output contained OAuth credential material. Owner revocation and clean reauthentication are not confirmed. Complete `CREDENTIAL-EXPOSURE-RESPONSE.md`. |
| Deployed Firestore authorization safe | **FAIL** | Phase 2B records default deployed rule `allow read, write: if request.auth != null`, exposing all documents to any authenticated user. Replace only after reviewed rules and test gates. |
| Repository/deployed rule difference reconciled | **BLOCKED** | Checked-in `firestore.admin-panel.rules` is narrower, but complete live snapshot comparison and all workflow compatibility are not approved. |
| Collection/role/station operation inventory complete | **BLOCKED** | Matrix identifies known client and function paths; settings/IO station scope, dynamic paths, legacy records and all workflows need confirmation. |
| Emulator authorization coverage | **BLOCKED** | This phase did not run tests or change rules. All positive/negative, station isolation, query, field integrity and workflow cases must pass on synthetic data. |
| Existing business logic preserved | **BLOCKED** | Compatibility is unproven until full app workflows pass against candidate rules; do not use broad grants to mask failures. |
| IAM least privilege | **FAIL** | Phase 2B found project-level Editor on the default Compute runtime service account. Effective inherited IAM and dependencies are incomplete. |
| App Check rollout readiness | **BLOCKED** | No App Check initialization/configuration was evidenced; client matrix, provider, monitoring and valid-token baseline are absent. Enforcement must remain off. |
| AI server authorization | **FAIL** | Phase 2A gate is frontend email configuration; there is no verified server-enforced owner UID boundary for future real tools. |
| Sensitive-data egress controls | **BLOCKED** | Phase 2B source review found no enabled OpenAI adapter/real tool, but authenticated-path privacy tests, complete telemetry/script inventory and future server egress allowlist are not complete. |
| Regression assessment | **PASS WITH LIMITATION** | Phase 2B reproduced the status-map token test mismatch: 16 passed, 1 failed; the test was untouched by Phase 2A and expects an uppercase blue token while shared style uses a lowercase green token. Root expectation remains unresolved; lint configuration is absent. This is documented, not repaired here. |
| Rollback and change control | **BLOCKED** | Procedure is drafted; no rehearsal, owner sign-off, target-specific snapshot verification, or release operator confirmation exists. |
| Owner approval | **BLOCKED** | No approval for production changes, credentials revocation, real FIR tools, or deployment was provided in this phase. |

## Required approval package before any implementation

1. Owner confirms OAuth grant/session revocation and clean reauthentication.
2. Security owner approves the complete collection/role/station matrix and exception decisions.
3. Candidate deny-by-default rules pass synthetic emulator tests and existing workflow regressions.
4. Effective IAM inventory is complete; least-privilege canary plan and rollback are rehearsed.
5. App Check remains monitor-only until compatibility/metrics gates pass and separate enforcement approval is granted.
6. Privacy tests prove authenticated sensitive conversation paths cannot reach OpenAI, telemetry, error reporting, third-party scripts or unapproved destinations.
7. Exact target project/database, reviewed artifact hashes, staged release steps, monitors and rollback operator are confirmed.
8. Owner gives explicit approval for the specific next phase. Real AI tools remain separately gated and disabled.

**Conclusion: NOT READY.** Work stops at this documentation package pending owner review and approval.
