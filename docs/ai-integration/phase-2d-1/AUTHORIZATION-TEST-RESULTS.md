# Authorization Test Results

## Environment and safety

- Command: `npm run test:firestore-rules`
- Emulator project: `demo-casetrack-rules` (demo project ID)
- Rules file: local `firestore.admin-panel.rules`
- Fixture data: synthetic stations, users, FIR masters, linked proceedings, cases, PO-labelled case, hearing records, dictionaries, preferences and identity claims.
- No credentials, production Firestore, deployed Firebase service or real case data used.

## Result

**PASS — 10 tests, 10 passed, 0 failed.**

| Test group | Result | Coverage |
|---|---|---|
| Unauthenticated access | PASS | Denies reads, collection queries, and writes. |
| Active station operator | PASS | Allows own-station case/master/linked reads; denies cross-station reads. |
| Query constraints | PASS | Station-equality queries allowed; unconstrained and other-station queries denied. |
| Role protection | PASS | Self role get only; denies another role, role listing/escalation, governance, setup codes and identity claims. |
| Invalid role states | PASS | Inactive, first-password-change-pending and unsupported read-only role denied. |
| Admin operations | PASS | Admin station list, all-station case read, judge/crime-head writes allowed; station client write and settings read denied. |
| FIR Master/page number | PASS | Own station page number update allowed; other fields, station reassignment and create denied. |
| Hearings/Register Diary/PO fixture | PASS | Allowed date/register updates in own station's `cases` and `linkedCases`; denies cross-station, unrelated fields and malformed hearing data. |
| Linked proceedings | PASS | Denies client create/delete and cross-master detach. |
| Registries/preferences | PASS | Operator judge read allowed; IO read, judge write, preferences access and crime-head write denied. |

The emulator initially rejected a station-constrained linked-case query because the list predicate required proving a dynamic reference to another collection. The rule was changed to station-only for reads; the linked-master invariant remains on writes. The final rerun passed.

## Existing application suite

**FAIL — 60 tests, 59 passed, 1 failed.** `test/fir-statusmap.test.mjs` expects `#5B8DEF` and received `undefined` at the existing color-token assertion. Phase 2D-1 did not modify that test or status-map implementation. Phase 2B had already recorded the same mismatch (16 passed, 1 failed in that earlier subset), making it a pre-existing regression rather than a Rules failure.

## Build

`npm run build`: **PASS**. Vite transformed 116 modules and completed. It emitted a large-chunk warning for existing bundles; no build error occurred.

## Limits

These tests verify the candidate Rules with synthetic fixtures. They do not establish deployed Rules state, all real legacy record compatibility, all application workflows, Admin SDK function authorization, IAM, or credential containment.
