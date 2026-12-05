# Current B3 result

The authorized correction and full rerun now PASS. See [correction evidence](PHASE-1B-B3-CORRECTION-AND-TEST-EVIDENCE.md). Earlier failure evidence and absence of historical execution baseline remain below.

---

## Historical material retained; superseded where conflicting

<!-- PHASE1B_PRE_INTEGRATION -->


# Phase 1B B3 emulator failure assessment

Date: 3 December2026. Investigation only; failing test and implementation untouched. **B3 acceptance FAIL; production release BLOCKED.** Earlier reports placed this failure under an unrelated-failures heading before proving attribution. This assessment supersedes that classification: the failing oracle predates Phase1B and the isolated path does not load Phase1B, but full B3 correctness remains unverified.

## Exact test and failure

- Name: `Password Setup completion is one-time and fail-closed with Auth/Firestore emulators`.
- Test declaration: `functions/tests/password-setup-completion.firestore-emulator.test.cjs:50`.
- Failure: line187, asserting successful sign-in using the password submitted by the first element of Promise.all.
- Expected HTTP200; actual HTTP400 from Auth Emulator signInWithPassword.
- Immediately preceding assertions passed: response statuses sorted `[200,400]`, concurrentUpdates exactly1, token status used.
- Sanitized error: `AssertionError [ERR_ASSERTION]: Expected values to be strictly equal: 400 !== 200; at TestContext.<anonymous> (...password-setup-completion.firestore-emulator.test.cjs:187:16)`.
- Test exits before later ambiguous/finalization/rate-limit cases; those cases were not verified by this execution.

## Command and reproduction

From repository root, with existing Node/Firebase CLI/Java/dependencies and free loopback8080/9099:

```powershell
firebase emulators:exec --only firestore,auth --project demo-casetrack-password-b3 --config firebase.json "node scripts/run-phase1b-emulator-tests.cjs"
```

The wrapper rejects non-demo projects/non-loopback hosts and runs:

```text
node --test --test-concurrency=1 functions/tests/password-setup-completion.firestore-emulator.test.cjs
```

Both the earlier isolated run and this review run reproduced line187, exit1. Review evidence: current/b3-review-reproduction.log (sanitized summary; environment/debug payloads omitted). Earlier evidence current/legacy-b3-emulator-tests.log. Only disposable demo emulator fixtures were created; no production account/data API used. Emulators stopped after execution. No failing test or implementation edited.

Within test: create enabled synthetic Operator+role, issue setup token, submit two different passwords concurrently to same token, assert one response200/one400 and one update, then sign in with first submitted password regardless of which request returned200. Promise.all preserves input ordering, not Firestore claim winner ordering. There is no barrier giving request0 priority. Repeated runs may pass if request0 wins; repetition cannot make this assertion valid.

## Root cause and limits

**Established test defect:** line187 uses a particular contender's password without checking that contender won. Its required ordering is absent. At failure, single-claim/single-update/used-token assertions pass; this is consistent with request1 winning and request0's password correctly rejected. The existing evidence does not capture request-index winner or the second password sign-in, so the exact winning credential in this run is inferred, not positively observed. We did not instrument or modify the test during review. The defect is established by source; actual winner verification awaits the corrected test. Do not infer a production race or complete implementation correctness from this result.

**Separate initial failure:** original combined run launched default project demo-casetrack-p1b, but this test initializes Admin SDK with demo-casetrack-password-b3 and uses a fake-key REST sign-in against default Auth Emulator context. It failed its first sign-in at108. Isolated correct-project execution passes that section and reaches187. This supports a project-context mismatch for the initial failure; do not combine108 and187 as one cause. Preserve both logs.

## Pre-Phase1B evidence and contribution analysis

Current HEAD before Phase1B source edits: c1489f2 (`Refresh installed PWA icons`). Git blob hashes match working tree exactly:

| File | HEAD and current blob SHA1 |
|---|---|
| functions/password-setup.cjs | 0d7643a738057a9fd3f939242e11f795e946f785 |
| functions/operator-email.cjs | aaf2f7b9bde07129bc3e6fe64991544d6eef5639 |
| functions/tests/password-setup-completion.firestore-emulator.test.cjs | f76bafc2be930be3ea5ee1e96d5b46e5d396c72c |

Verified with git hash-object and git rev-parse HEAD:<path>; no diff for these files. Test loads those two implementation modules directly, Firebase SDK and Node built-ins; their local require graph does not load admin-role-management.cjs, save-fir-master.js, password-reset-security.cjs or the new endpoint/cutover/UI. Firebase config/Rules and dependencies were not altered by Phase1B. The wrapper adds only project/loopback guards and selection/sequential execution, not handler behavior.

Therefore the ordering-dependent assertion and isolated executable implementation predate Phase1B, and no Phase1B application change participates in the failing path. **No historical pre-Phase1B B3 execution log was captured:** earlier32/32 baseline did not include this emulator test. This proves source pre-existence and dependency isolation, not a historical failing-run date or blanket unrelated security acceptance. Shared environment/emulator scheduling can influence which contender wins; that is exactly why the oracle is invalid.

## Recommended correction (not applied)

In a separately authorized test-only change, retain both submitted synthetic passwords in memory, identify winnerIndex from the unsorted response array's single200, and assert that winning password authenticates. Keep exactly-one-update/token-used assertions and assert rejected contender's password fails. Prefer barriers for separately deterministic first/second winner cases, plus a contention case where either may win. Never log/screenshot/persist either password. Maintain project-consistent emulator context. Do not weaken claim atomicity, remove the sign-in assertion, or change implementation to force submission order merely to satisfy this oracle.

Then rerun whole B3 suite to reach remaining ambiguous-outcome/finalization/rate-limit assertions. Investigate any further failure on its own evidence; a fixed oracle does not automatically certify those cases. Add actual shared-coordinator setup races after R-2 implementation. No B4 behavior changes proposed.

## Release consequence

Current B3 suite is FAIL and remains an open verification gate. The invalid oracle warrants test correction, not a security waiver or automatic deployment. Actual setup coordination, authenticated Admin route, deployed Rules/IAM review and other release gates remain independently BLOCKED. Owner must authorize subsequent correction/integration work; this review does not do so. No source/test modification, production mutation, Rules/IAM deployment, enablement, commit or push occurred.
