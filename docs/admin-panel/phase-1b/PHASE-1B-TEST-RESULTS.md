# Authoritative integrated results

See [release readiness](PHASE-1B-FINAL-RELEASE-READINESS-REPORT.md), [current summary](integrated/verification-summary.json) and [coverage register](PHASE-1B-COMPLETE-CONCURRENCY-TEST-RESULTS.md). Earlier counts/statuses below are historical.

---

## Historical material retained; superseded where conflicting

<!-- PHASE1B_PRE_INTEGRATION -->


# Phase 1B — Current verification results

**Not a full release PASS. Core, Rules and fixture checks below ran; cross-writer/authenticated route acceptance remains blocked.** Historical earlier counts/results are preserved below and not reused as current execution.

| Check | Actual current outcome | Evidence |
|---|---|---|
| Pre-change application baseline | 92 pass / 1 fail / 93 total | current/baseline-app-tests.log |
| Pre-change relevant Functions baseline | 32/32 pass | current/baseline-functions-tests.log |
| Production Vite build | PASS | current/build.log |
| Main application suite | 99 pass / 1 fail / 100 total | current/app-tests.log |
| Relevant Functions units/mocks | 75/75 pass | current/functions-tests.log |
| npm run test:phase1b | 49/49 pass | current/phase1b-tests.log |
| Phase 1A pagination | 30/30 pass | current/pagination-tests.log |
| Local Firestore authorization/Rules | 15/15 pass | current/emulator-tests.log |
| Real loopback Auth/Firestore reset core | 1/1 pass | current/emulator-tests.log |
| Existing token/validation emulator suites | 2/2 pass | current/emulator-tests.log |
| Existing B3 completion emulator regression | FAIL, separate demo-project rerun at line 187 | current/legacy-b3-emulator-tests.log; original first run retained in emulator-tests-initial.log |
| Browser fixture | 16 combinations, 80 sanitized screenshots, PASS | current/ui-results.json; current/ui-tests.log |
| Authenticated Admin application/Functions route | BLOCKED; core direct SDK/emulator is not a full authenticated route | Incomplete coordination/cutover; no authorized integrated Admin fixture run |
| Deployed Rules / IAM read-only review | BLOCKED; no usable CLI workspace/default account selected | current/cloud-readonly-review.json |
| Syntax and git diff checks | See current/syntax-and-diff.log | No Rules or IAM change/deploy |

## Separate unrelated failures

The main suite still fails the pre-existing FIR Status Map CSS token test at test/fir-statusmap.test.mjs:47/60 (expected #5B8DEF, actual undefined). No FIR Status Map/CSS repair was made.

The initial combined emulator run used the Phase 1B default project while the existing B3 test hardcodes a different project and signs in through a default-project REST key; its first sign-in failed at line 108. A separate run using its own demo project progressed further but still failed line 187: it asserts that a particular one of two concurrent password submissions won. That assumption is a possible explanation, not a proven diagnosis. The existing B3 implementation/test is untouched and its suite is **not marked passed**. No additional repair was made to force a green result.

## Fixture and service boundaries

New lifecycle/concurrency tests use deterministic barriers and in-memory transaction adapters, including commit-before/after failure, callback retry and unknown Auth outcome. The real emulator test uses disposable demo Auth accounts and real Firestore transactions; it verifies reset dispatch/replay/disabled-target behavior but does not certify production token-revocation timing. No data was exported from the emulator and no existing production record was touched.

Browser uses actual Admin HTML/CSS and reset/credential code with synthetic auth/fetch and all external requests blocked. It verifies focus/Tab containment/Escape, loading, per-target duplicates, recovery/status messages, pagination append/exhaustion and changed-auth stale-response discard. The recovery-held target is never unlocked: a different synthetic target exercises original successful credential delivery. Password fields are emptied before every screenshot; no credential bytes appear in PNG evidence. Shared-layout/runtime and authenticated page integration are not claimed.

## Screenshot evidence

| Width | Dark redacted dialog | Light redacted dialog |
|---:|---|---|
| 320 | [PNG](current/screenshots/dark-320-completed-redacted-dialog.png) | [PNG](current/screenshots/light-320-completed-redacted-dialog.png) |
| 360 | [PNG](current/screenshots/dark-360-completed-redacted-dialog.png) | [PNG](current/screenshots/light-360-completed-redacted-dialog.png) |
| 390 | [PNG](current/screenshots/dark-390-completed-redacted-dialog.png) | [PNG](current/screenshots/light-390-completed-redacted-dialog.png) |
| 768 | [PNG](current/screenshots/dark-768-completed-redacted-dialog.png) | [PNG](current/screenshots/light-768-completed-redacted-dialog.png) |
| 1024 | [PNG](current/screenshots/dark-1024-completed-redacted-dialog.png) | [PNG](current/screenshots/light-1024-completed-redacted-dialog.png) |
| 1366 | [PNG](current/screenshots/dark-1366-completed-redacted-dialog.png) | [PNG](current/screenshots/light-1366-completed-redacted-dialog.png) |
| 1536 | [PNG](current/screenshots/dark-1536-completed-redacted-dialog.png) | [PNG](current/screenshots/light-1536-completed-redacted-dialog.png) |
| 1920 | [PNG](current/screenshots/dark-1920-completed-redacted-dialog.png) | [PNG](current/screenshots/light-1920-completed-redacted-dialog.png) |


Each width/theme also has available, loading, recovery-required and status screenshots; exact paths/geometry are listed in [current/ui-results.json](current/ui-results.json). Total 80 screenshots. Initial source/Rules candidate is used; no protected dashboard/sidebar/topbar asset was modified for Phase 1B.

## Acceptance

Approved reset foundation and tested core are implemented. Overall Phase 1B remains PARTIALLY IMPLEMENTED because actual account-management writers cannot yet be integrated without the reserved setup and additional Settings contracts. Unsafe reconciliation remains unavailable. Production cutover/release/deployment remain unauthorized/blocked, not silently enabled. No Phase 2A work was started.

---

## Historical investigation report — preserved, predating final authorization

<!-- PHASE1B_HISTORICAL_REPORT -->
# Phase 1B test results

Date: 3 December 2026 (Asia/Calcutta)

**Scope: current-source investigation and regression only. Corrected reset implementation/security acceptance is BLOCKED pending owner approval.**

## Executed checks

| Command | Actual result | Evidence / interpretation |
|---|---|---|
| `node scripts/investigate-password-reset.mjs` | Exit 0: all executed assertions reproduced current-source observations; 25 requested scenario IDs recorded | [diagnostic log](baseline-diagnostics.log), [JSON](baseline-failure-results.json), [full matrix](PASSWORD-RESET-FAILURE-MATRIX.md). This is NOT a passing security acceptance suite: known broken behavior is intentionally recorded, not accepted. |
| `npm run build` | PASS | [build log](build.log); existing large-chunk advisory only |
| `npm test` | FAIL: 92 passed, 1 failed, 93 total | [test log](npm-test.log); same unrelated FIR Status Map color-token assertion at `test/fir-statusmap.test.mjs:47/60` as Phase 1A |
| `node --test functions/tests/admin-users-pagination.test.cjs functions/tests/operator-email.test.cjs functions/tests/password-setup.test.cjs` | PASS: 32/32 | [Functions log](functions-tests.log); root production handler mocks and relevant existing password/setup units |
| `node --test test/admin-users-pagination.test.mjs` | PASS: 30/30 | [Phase 1A log](phase-1a-pagination-tests.log); pagination behavior/source preserved |
| `node --check scripts/investigate-password-reset.mjs` | PASS | Diagnostic syntax check; no production file changed |
| `git diff --check` | PASS | No whitespace errors; informational LF/CRLF advisories for previously modified files remain |

## Failure-injection evidence boundaries

The diagnostic VM executes the actual root `functions/admin-role-management.cjs` with injected Auth/Firestore/Function adapters; it also executes the current Admin Panel script with synthetic UI/auth/fetch adapters. Firebase SDK initialization is stubbed, dependencies other than allowed Node crypto are rejected, and no project configuration or network is loaded.

The secret is generated only in process memory and never emitted. Output records only state, mutation counts, generic stage/event names, HTTP result, and whether the approved credentials-display function was called. Stored mock role data and captured logs are scanned for the in-memory secret before evidence is written; the serialized report is checked again. No credentials screenshot is produced. This is a limited leakage check, not a replacement-workflow confidentiality certification.

The 25 baseline records contain **6 PASS, 11 FAIL and 8 BLOCKED** limited-baseline assessments. All corrected-workflow acceptance fields are BLOCKED. Baseline PASS means only the narrowly exercised existing guard or known-failure outcome met its stated expectation. PR-01, PR-22 and PR-24 are BLOCKED for full requirements even though the ordinary success path, same-button duplicate prevention and limited secret scan were observed respectively.

PR-08/09/10/16/21 cannot exercise the proposed compensation, reset audit, explicit revocation or durable recovery endpoints because those features do not exist. Their matrix rows state exactly what was not executed and why. No NOT APPLICABLE classification is used to bypass requested scenarios. Actual automatic Firebase session effects are not emulated or claimed passed. The interrupted-process probe captures state after a never-resolving transaction call; it is not a real deployed Function crash experiment.

## Authenticated and emulator verification

**BLOCKED, not PASSED.** No running local Admin Auth/Firestore/Functions stack or authenticated Admin fixture was present. The standard existing Playwright fixture creates an Operator and its network guard denies `listUserRoles`; it cannot validate the successful Admin route unchanged. No production account reset, enable/disable, password lookup, Firestore write or production sign-in was attempted. The separate emulator suites were not executed; no emulator/network control or security rules were weakened to bypass that blocker.

Real integration must later verify Auth disabled handling, password update acknowledgement/timeout behavior, actual refresh-token revocation and already-issued ID-token handling, Firestore journal atomicity, multi-instance contention, process interruption, suspend races, status/reconciliation authorization and the approved credential dialog. These remain release gates after approval and implementation.

## Unrelated failure and Phase 1A preservation

`npm test` still fails the existing FIR Status Map palette-token test: its uppercase-hex regex returns `undefined` for the expected `--fir-status-ui` value `#5B8DEF`. Phase 1A already compared this against HEAD and recorded the same baseline issue in [unrelated-baseline.json](../phase-1a/unrelated-baseline.json). Phase 1B changed neither that CSS/test nor any pagination production code. No unrelated repair was made to obtain a green suite.

## Final status

Investigation/baseline diagnostics and requested reports are ready for owner review. The vulnerable endpoint remains unchanged; the replacement is not implemented. Phase 1B completion and release readiness are **BLOCKED** on the explicit schema/lifecycle/concurrency approvals in [the implementation report](PHASE-1B-IMPLEMENTATION-REPORT.md), subsequent implementation, corrected failure-injection acceptance, and authenticated verification. No commit/push/deployment or subsequent phase was performed.
