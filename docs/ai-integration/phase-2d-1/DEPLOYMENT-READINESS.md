# Deployment Readiness

## Decision: NOT READY

The local Rules candidate is **not ready for separately approved controlled deployment**. This phase made no production change and did not verify a newly deployed Rules snapshot.

| Security gate | Status | Evidence |
|---|---|---|
| OAuth credential containment | **BLOCKED** | The user required independent revocation check. No accessible trusted Google account confirmation was available; no auth CLI command was run. |
| Local deny-by-default Rules | **PASS** | Explicit collection rules plus catch-all deny; local emulator suite passes 10/10. |
| Station isolation | **PASS (candidate tests)** | Synthetic same-station access allowed; cross-station access and unconstrained queries denied. |
| Role-based authorization | **PASS (candidate tests)** | Active Admin/Operator behavior, inactive/pending/unsupported role denial and role write protection tested. |
| Sensitive administrative fields | **PASS (candidate scope)** | Role records, claims, settings and unmatched admin state are not client-writable; strict case field updates. |
| Existing workflow compatibility | **FAIL** | FIR migration/delete/status writes, proceeding create/delete/detach, settings, IO operator reads and some catalog writes would fail. |
| Synthetic authorization test coverage | **PASS (candidate tests)** | 10 test groups, 10 pass; coverage and limits in `AUTHORIZATION-TEST-RESULTS.md`. |
| Full regression suite | **FAIL** | 59/60 pass; the pre-existing status-map color-token test fails. |
| Build | **PASS WITH WARNING** | Vite build succeeded; existing bundle-size warning remains. |
| IAM least privilege | **BLOCKED** | Phase 2B found project Editor on runtime Compute identity; exact dependencies/effective inherited policy are not established and no IAM change was made. |
| App Check | **BLOCKED** | No rollout or enforcement work in this phase; Phase 2B readiness remains unresolved. |
| AI real-data tools / external AI | **PASS (not enabled)** | No real-data AI integration or OpenAI request was made. |
| Owner deployment approval | **BLOCKED** | No approval for controlled production Rules/IAM/App Check deployment was provided. |

## Required next work

1. Owner independently confirms OAuth grant/session revocation and clean reauthentication.
2. Resolve all compatibility failures by moving privileged write workflows to validated server-side transactions or approve narrowly bounded, schema-verified rules. Keep station checks.
3. Review settings schema and decide IO/catalog visibility and role operations.
4. Add and pass synthetic tests for migration, status refresh, delete/detach, IO update batches and legacy record variants.
5. Complete separate Admin SDK authorization tests, live Rules diff, IAM effective-policy inventory and rollback rehearsal.
6. Resolve or formally accept the unrelated status-map regression; do not alter unrelated expectations to force a green result.
7. Obtain explicit approval for the exact candidate artifact, project, database, time window and rollback plan.

Until those conditions pass, retain the candidate locally and do not deploy it. Real FIR AI tools remain disabled.
