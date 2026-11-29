# Firestore Rules and Backend Tests

## Firestore Rules Emulator

Command: `npm run test:firestore-rules` using demo project `demo-casetrack-rules` and synthetic fixtures only.

**Final run: 13 test groups, 13 passed, 0 failed.** Coverage includes unauthenticated denial; same/cross-station reads and queries; role escalation; active/pending states; Admin operations; direct Master aggregate override denial; status and archive field denial; station-bound hearing/register updates; same-station proceeding create/edit and linked-session integrity; per-UID preferences; same-station IO get/list; cross-station get/list denial; malformed create schema denial; Admin IO management; and scoped registries. Firestore Rules cannot be applied to Admin SDK; privileged handler tests are separate.

## Trusted handler Firestore Emulator

Command: `npm run test:phase-2d-3:emulator` with demo project `demo-casetrack-phase-2d-3`, Admin SDK pointed at the emulator, and synthetic documents. No Firebase credentials or production project access were used.

**Final run: 3 passed, 0 failed out of 3 top-level tests.** Aggregate recomputation/station checks, Admin-only migration preview/confirmation and saveFirMaster override protection all passed. The first attempt had a fixture variable typo; it was corrected and the final full run passed.

Migration assertions cover Admin-only access, dry-run without writes, incomplete group rejection, explicit confirmation, atomic linking, audit content minimization, replay idempotency, and stale-preview rejection. Migration verification is **PASS for the local handler contract**.

## Local-only constraints

Both handlers are factories under `functions/`, not exports from `functions/index.js`. Their emulator tests manually supply a synthetic callable auth context; the emulator uses a newly generated ephemeral test key only, not any Firebase account credential. This validates handler authorization decisions but does not test Firebase callable token verification, deployed IAM, endpoint reachability, trigger delivery, or Functions deployment behavior.

## Consolidated executed test counts

- **Passed:** 78 test cases/groups (13 Rules groups + 3 handler tests + 62 existing/domain unit tests).
- **Failed:** 1 existing unit test (`statusmap cells, legend, counters, and popup share the approved CSS color tokens`).
- **Blocked among executed tests:** 0.
- Responsive/browser E2E checks were **not run** and are not included in these totals.
