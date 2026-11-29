# Workflow Regression Report

## Source changes and compatibility

| Workflow | Change | Result / limitation |
|---|---|---|
| FIR status display | Reuses `deriveFirStatus`; unknown/committed-only court combinations render as `Unresolved`. | Domain tests cover active UT, multi-court links, mixed outcomes, pending UCR with completed court proceedings, and unresolved values. Existing status-map color-token assertion still fails for an unrelated expected CSS token. |
| Aggregate persistence | `save-fir-master.js` strips client `firStatus`, legacy status aliases and provenance; new Masters receive server-derived initial UI status. Client status-refresh writes in Add Case were removed. | Trusted aggregate handler works in emulator; it is not yet invoked after all client proceeding writes. Cached status can be stale until orchestration is implemented. |
| FIR migration | Browser legacy migration function no longer writes records; it shows disabled-state copy. | Local Admin migration backend exists and passes 3/3 handler emulator tests; integration endpoint/UI remains disabled pending a separate integration phase. |
| Proceeding/master removal | Saved delete controls are hidden and saved proceeding removal returns a blocked-state message. | Firestore client hard deletes stay denied. Archive workflow remains blocked pending owner-defined semantics. |
| IO directory | Operator queries constrain by assigned station; Manage IO is read-only for Operators. Admin selects a station when assigning/updating records; propagation only targets matching-station proceedings. | Emulator tests verify station access. Existing global IO documents are uninspected and may need assignment/schema cleanup before deployment. |
| Preferences and AI prototype | UID preference changes and Phase 2A isolation are preserved. | No AI case integration or OpenAI calls were added. |

## Regression checks

Final `npm run build`: **PASS**; Vite completed, with the existing large-bundle advisory. Final `npm test`: **62 passed, 1 failed out of 63**. The failure is `test/fir-statusmap.test.mjs` color-token expectation (`undefined` vs `#5B8DEF`), unchanged from earlier phases. The failing test does not touch the domain changes in this phase and remains unresolved. `git diff --check`: **PASS**.

No browser/E2E workflow or responsive UI automation was run in this phase; Add Case and Manage IO UI changes are source-reviewed and build-checked only.

No dashboard pie chart markup, logic, or CSS was changed.
