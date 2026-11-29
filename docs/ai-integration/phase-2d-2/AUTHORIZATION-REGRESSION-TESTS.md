# Authorization Regression Tests

## Synthetic Firestore Emulator

Command: `npm run test:firestore-rules` (demo project emulator; synthetic fixtures only; unauthenticated CLI mode). Result: **13 test groups, 13 passed, 0 failed**.

Coverage includes unauthenticated access, own-station access, cross-station denial, station-constrained queries, role record privacy and escalation, inactive/password-pending/read-only roles, admin-scoped operations, FIR master page number, hearings/Register Diary, linked-case deletion/detachment denial, valid same-station proceeding create/edit, protected field and arbitrary-field denial, atomic same-station session linkage and cross-station link denial, per-UID preferences, and scoped registry behavior. No production data or credentials used.

## Existing unit suite

`npm test`: **60 total; 59 passed; 1 failed**. Failure: `statusmap cells, legend, counters, and popup share the approved CSS color tokens` (`test/fir-statusmap.test.mjs:47`), actual `undefined`, expected `#5B8DEF` (`:60`). The test and protected chart/status-map files were not modified in this phase. Cause remains unresolved; evidence suggests unrelated to this remediation, but baseline before these changes was not rerun in this phase.

## Build and diff checks

- `npm run build`: **PASS**, Vite build completed; existing large-chunk advisory emitted.
- `git diff --check`: **PASS** after removing an extra end-of-file blank line.

Tests exercise candidate rules in the local emulator only; they do not prove deployed configuration, deployed data compatibility, operational monitoring, or backend authorization.
