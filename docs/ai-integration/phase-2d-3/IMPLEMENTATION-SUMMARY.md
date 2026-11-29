# Phase 2D-3 Implementation Summary

**Scope:** Local repository implementation with synthetic Firestore Emulator data. No authenticated Firebase CLI operations, production reads/writes, deployments, IAM changes, OpenAI requests, or AI case-data integration were performed.

## Result

The local candidate now denies client aggregate status updates, derives visible status from linked records with an explicit `Unresolved` result for unsupported combinations, and includes an unexported trusted aggregate handler. Existing caller-supplied status aliases are stripped by `functions/save-fir-master.js`. Saved proceeding/master deletion and legacy migration entry points in the browser UI are disabled. A separate unexported Admin-only legacy-link migration handler supports dry-run, explicit confirmation, preview freshness, transaction/idempotency checks, and append-only audit events. IO directory UI reads are station constrained and candidate rules enforce the assigned station for operators.

Neither privileged handler is exported by `functions/index.js` or connected to production endpoints. This preserves the no-deployment restriction and means aggregate refresh orchestration and migration UI invocation remain incomplete.

## Policy results

| Policy | Result | Evidence |
|---|---|---|
| SEC-OD-01 Derived aggregate FIR status | **PARTIALLY IMPLEMENTED** | `assets/js/fir-status.mjs`, `functions/fir-status-aggregate.cjs`, `functions/save-fir-master.js`, and candidate Rules. Synthetic tests cover status cases, role/station checks, hash changes, unresolved state and rejected client overrides. Recompute is not wired to every proceeding write and the handler is not exported. |
| SEC-OD-02 Admin-only FIR migration | **PARTIALLY IMPLEMENTED** | `functions/fir-migration.cjs` and synthetic emulator tests. Admin authorization, exact schema, complete-group verification, dry-run preview, explicit confirmation, stale-preview rejection, atomic updates, retry-safe request IDs, and restricted audit are implemented locally. The browser flow is disabled and no callable is exported. |
| SEC-OD-03 Soft-delete/archive with audit | **BLOCKED** | Rules deny hard deletion; saved proceeding and master delete UI actions are disabled. Archive status semantics and its effect on BR-01–05 remain unresolved, so no archive field, restore operation, or archive audit writer is enabled. |
| SEC-OD-04 Same-station operator IO access | **PARTIALLY IMPLEMENTED** | Rules require operator station match; `components/add-case/add-case.js` uses a station-equality query; `assets/js/manage-io.js` scopes operator lists and keeps management Admin-only. Existing unscoped IO documents and field-minimization limits require data/schema review. |

## Local verification

`npm run test:firestore-rules`: **13/13 groups passed**. `npm run test:phase-2d-3:emulator`: **3/3 tests passed**. `npm test`: **62/63 passed**, with the pre-existing status-map CSS color-token assertion failing. `npm run build`: **PASS**, with an existing large-bundle advisory. `git diff --check`: **PASS**. Production deployment readiness remains **NOT READY**.
