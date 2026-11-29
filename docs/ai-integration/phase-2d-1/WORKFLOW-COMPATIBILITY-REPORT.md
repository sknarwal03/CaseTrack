# Workflow Compatibility Report

## Summary

**Overall compatibility: FAIL / BLOCKED.** The local Rules candidate strictly denies unsafe/uncertain operations, and the synthetic authorization suite passes. Source inspection shows several existing CaseTrack direct-write flows will fail under these rules. No security permission was broadened to hide those failures. App code was not changed in this phase.

## Compatibility matrix

| Workflow | Source evidence | Candidate outcome | Status / required follow-up |
|---|---|---|---|
| Login and own role load | `fir-case-model.js` reads `userRoles/{uid}`; shared layout uses role context | Own role get allowed; client role writes denied | **PASS** for this access shape; ensure role mutation remains in authorized Functions. |
| Station selection | Station helper and Rules use `policeStations` | Operator can get assigned station; Admin can list | **PASS** for tested role/station shape. |
| FIR Master list/detail | `fir-case-model.js` queries masters with station ID | Station-scoped reads allowed | **PASS** for station-constrained query. |
| FIR Master save | `saveFirMaster()` invokes callable `saveFirMaster` | Client Rules deny master create and general update | **PASS by intended server boundary**, but deployed callable auth/role checks need separate tests; it is a production write function and was not invoked. |
| FIR page number on canonical master | `fir-index.js` uses `saveFirMaster()` when it has a master ID | Callable is expected to save; direct master path permits pageNo only | **PARTIAL**; verify callable accepts only appropriate fields and tests. |
| FIR page number on legacy record | `fir-index.js` directly updates a legacy `cases` record | Candidate allows only station-scoped string `pageNo` | **PASS for tested station-owned fixture.** |
| Hearing date / Register Diary | `register-diary.js`, `notification-date-dialog.js` update hearingDateRecord, nextDate, trialStage, chargeDate and delete old fields | Station-scoped limited update allowed | **PASS for tested shape.** Older records without valid station ID fail closed and need controlled migration. |
| PO case hearing / register | PO records use `cases`; distinct PO collection not found | Same station-scoped `cases` read/date update policy | **PASS for synthetic case fixture only; BLOCKED for full PO workflow/schema verification.** |
| FIR Master status, file number, updatedAt direct writes | `add-case.js` direct updates master fields in delete/status refresh and legacy migration | Denied by master pageNo-only rule | **FAIL**; route through validated server function or define approved narrow function contract and tests. |
| FIR Master deletion | `add-case.js` directly deletes master | Denied | **FAIL**; owner must decide lifecycle, linked-reference safety and server-side transaction contract. |
| Legacy-to-master migration / linked proceedings | `add-case.js` batch creates/updates `linkedCases`, updates legacy `cases`, may relink/delete | Candidate denies linked create/delete/detach and case create/delete; only narrow case updates allowed | **FAIL**; requires transaction/function migration, full schema and invariants, and synthetic migration tests. |
| Proceeding removal | `add-case.js` detaches counterpart then deletes proceeding | Detach/delete denied | **FAIL**; must be redesigned server-side with atomic validation; do not enable a broad operator delete. |
| Judge directory | `all-judges.js` reads for form use; management writes | Admin/Operator read; Admin write | **PASS** for current candidate and test. |
| IO directory | `io-dialog.js` reads records; Admin-only management guard; updates linked cases | Candidate Admin-only IO access, Admin station-scoped IO snapshot update | **FAIL for Operator read/UI paths**; assess whether contact records are global or station-owned before granting access. Admin write batch path is only partially represented by tests. |
| Crime heads | Current candidate previously allowed operator create | Active users read; Admin writes | **FAIL for any operator create workflow**; confirm which roles may maintain the shared catalog. |
| Settings/preferences | `settings.js` reads/writes shared `settings/preferences` doc for notifications/autosave | All client access denied | **FAIL**; migrate to UID-scoped settings documents, then test self-only read/write and allowed fields. |
| Identity claim lookup | Function source uses Admin SDK; no approved client workflow established | Client read/write denied | **BLOCKED** until every client query is checked; if direct lookup is required, expose a minimal non-enumerable server response instead of broad claim reads. |

## Security boundary decisions

- All FIR/case documents require valid `policeStationId` and active station authorization. Broad collection reads are denied to operators.
- Role, setup token, governance, identity claim and other unmatched function state stays client-denied.
- Admin SDK Functions bypass these Rules. Their own endpoint authorization is outside the emulator Rules suite.
- Test fixture PO label is synthetic; it does not establish a production field schema.

## Before deployment

Implement server-side transactions for the blocked master/proceeding/migration/delete/status workflows, separate preferences by UID, decide operator access to IO and shared dictionaries, inspect all legacy document shapes, and add synthetic positive/negative tests for each path. Re-run app tests and workflow regression. Do not weaken station checks or restore general signed-in writes.
