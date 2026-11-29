# Deployment Readiness

## Decision: NOT READY

| Gate | Result | Evidence |
|---|---|---|
| SEC-OD-01 domain calculation | PASS locally with limits | Shared `deriveFirStatus` and synthetic unit cases implement BR-01–05 and explicit unresolved states. |
| SEC-OD-01 trusted recompute and freshness | PARTIAL | Local handler checks role/station, computes in transaction and writes source hash; no production export/call/trigger or reconciliation. |
| Client aggregate override denial | PASS in candidate scope | Rules permit only pageNo on a Master; save Master handler strips aggregate and alias fields; emulator denies direct override. |
| SEC-OD-02 Admin migration | PARTIALLY IMPLEMENTED | Local unexported handler provides dry-run/confirm/atomic audit contract; 3/3 handler emulator tests pass. App flow and production endpoint stay disabled. |
| SEC-OD-03 archive lifecycle | BLOCKED | Owner has not defined archived-record effect on aggregate or restore permissions. Hard delete remains denied and UI controls disabled. |
| SEC-OD-04 station isolation | PASS in synthetic Rules tests | 13/13 Rules groups include own-station IO access and cross-station/unconstrained query denial. |
| SEC-OD-04 field minimization | BLOCKED for deployment | Existing production IO document fields were not inspected; Rules cannot redact list result fields. |
| AI and external egress isolation | PASS (unchanged/no integration) | No AI tool, OpenAI request, telemetry or external data flow was added. |
| Production Rules/Functions/IAM parity | BLOCKED | No authenticated inspection or deployment; Phase 2B findings remain material. |
| Credential containment | PASS by prior owner attestation; unverified | No tokens printed/recovered or authenticated CLI operations performed; treat prior material as exposed. |
| Full application regression/build | FAIL with known regression | Build passes. `npm test`: 62/63; the unchanged status-map color-token test fails. Browser/E2E workflow checks were not run. |
| Owner deployment approval | BLOCKED | This phase authorizes local work only. |

## Local implementation readiness

Rules and domain changes are ready for continued local review. Aggregate/migration backend handlers have no production exports. Migration handler contract tests pass, but the browser integration remains disabled. Archive behavior is deliberately disabled. IO deployment needs schema inventory and minimization approval.

## Production deployment readiness

**NOT READY.** Required before any production action: resolve or formally accept the existing unit test failure; end-to-end synthetic app workflows; full archive policy; aggregate trigger/call orchestration and reconciliation; reviewed IO data schema/migration; deployed Rules/Functions/IAM verification through a credential-safe authorized process; effective IAM remediation; rollback rehearsal; and explicit owner approval for the exact artifacts and window.

## Recommended next phase

Complete Phase 2D-3 local test reruns and UI workflow checks, then separately approve a Phase 2E integration design for aggregate orchestration, callable exposure, IO data cleanup and archive policy. Do not export/deploy these handlers until that approval package passes.
