# Complete coverage register — NOT blanket completion

The filename denotes the required coverage register, not that every required case passed. PARTIAL means some aspects ran while other stated aspects did not. BLOCKED means contract/platform/access dependency. PASS scopes are actual named local tests; never a production guarantee.

| CC | Status | Actual scope |
|---|---|---|
| CC-01 | PASS | Different reset IDs/same target |
| CC-02 | PASS | Same-ID contention including real emulator |
| CC-03 | PASS | Different targets independent |
| CC-04 | PASS | Actual promote blocked by hold |
| CC-05 | PASS | Actual demote blocked by hold |
| CC-06 | PASS | Actual activate blocked by hold |
| CC-07 | PASS | Actual suspension writer invalidates owner |
| CC-08 | PARTIAL | Actual revoke covered; remote universal session effects not certified |
| CC-09 | PASS | Actual provisioning replay metadata-only |
| CC-10 | PASS | Real first-change success and held-account denial |
| CC-11 | PASS | Registry finalization vs actual suspension |
| CC-12 | PASS | Actual issue/reset, claim/reset and both revoke/claim orderings |
| CC-13 | PASS | Stale epoch/execution refuses finalize |
| CC-14 | PASS | Actual suspension during in-flight reset, model remote call |
| CC-15 | PASS | Actor role loss refuses next step |
| CC-16 | PASS | Actual last-Admin governance |
| CC-17 | PARTIAL | Closed-dispatch/legacy/retained-state rehearsal; no production cutover |
| CC-18 | PASS | Callback retry and real contention one dispatch |
| CC-19 | PASS | Interruption leaves durable hold |
| CC-20 | PASS | Actual activation refuses held account |

## ST required cases

| ID | Required check | Result |
|---|---|---|
| ST-01 | Missing token | PASS |
| ST-02 | Unexpired issued blocks reset | PASS |
| ST-03 | Expired issued eligibility | PASS |
| ST-04 | Used token plus completed journal binding | PASS |
| ST-05 | Revoked eligibility | PASS |
| ST-06 | Expired consuming held | PASS |
| ST-07 | Malformed/legacy refusal | PASS |
| ST-08 | Unknown purpose | PASS |
| ST-09 | Initial setup completion | PASS |
| ST-10 | Recovery purpose completion | PASS |
| ST-11 | Gate flip eligibility | PASS |
| ST-12 | Issue/reset concurrency | PASS |
| ST-13 | Claim/reset concurrency | PASS |
| ST-14 | Revoke/claim concurrent orderings | PASS |
| ST-15 | Finalize/actual suspension | PASS |
| ST-16 | Stale issued epoch rejection | PASS |
| ST-17 | Transaction contention one Auth write | PASS |
| ST-18 | Ambiguous Auth retains consuming | PASS |
| ST-19 | Provisioning replay no rotation | PASS |
| ST-20 | Hash removal/no credential logging | PASS |

## GP required cases

| ID | Required check | Result |
|---|---|---|
| GP-01 | Original false gate | PASS |
| GP-02 | Original true gate | PASS |
| GP-03 | Closure wins | PASS |
| GP-04 | Intent wins | PASS |
| GP-05 | Paused worker fencing | PASS |
| GP-06 | New suspension | PASS |
| GP-07 | New role | PASS |
| GP-08 | New station | PASS |
| GP-09 | New gate | PASS |
| GP-10 | Owner marker mismatch | PASS |
| GP-11 | Revision mismatch | PASS |
| GP-12 | Execution mismatch | PASS |
| GP-13 | Epoch mismatch | PASS |
| GP-14 | Schema1 closure refusal | PASS |
| GP-15 | Malformed proof | PASS |
| GP-16 | Unauthorized caller | PASS |
| GP-17 | Conflicting setup on closure | PASS |
| GP-18 | Audit collision | PASS |
| GP-19 | Uncertain commit readback | PASS |
| GP-20 | Overflow | PASS |

## PI required cases

| ID | Required check | Result |
|---|---|---|
| PI-01 | Reservation interruption | PASS |
| PI-02 | Revocation intent interruption | PASS |
| PI-03 | Unknown revocation | PASS |
| PI-04 | Confirmed revocation interruption | PASS |
| PI-05 | Password intent interruption | PASS |
| PI-06 | Password timeout | PASS |
| PI-07 | Late applied password model | PASS |
| PI-08 | Acknowledgement failure | PASS |
| PI-09 | Uncertain completion | PASS |
| PI-10 | Positive completion readback | PASS |
| PI-11 | Conflicting completion audit | PASS |
| PI-12 | Failure-journal failure | PASS |
| PI-13 | Actual suspension during call | PASS |
| PI-14 | Stale redispatch blocked | PASS |
| PI-15 | New-ID hold bypass blocked | PASS |
| PI-16 | Unauthorized unlock | PASS |
| PI-17 | No elapsed-time unlock | PASS |
| PI-18 | No automatic retry | PASS |
| PI-19 | Service quiescence in production | BLOCKED |
| PI-20 | No new-worker continuation | PASS |

## SA required cases

| ID | Required check | Result |
|---|---|---|
| SA-01 | Designated local Admin | PASS |
| SA-02 | Ordinary nonmember Admin | PASS |
| SA-03 | Operator denied | PASS |
| SA-04 | Inactive Admin | PASS |
| SA-05 | Revoked bearer on reconciliation HTTP | PASS |
| SA-06 | Station-assigned Admin | PASS |
| SA-07 | Gated Admin | PASS |
| SA-08 | Missing config | PASS |
| SA-09 | Malformed config | PASS |
| SA-10 | Empty membership | PASS |
| SA-11 | Duplicate UIDs | PASS |
| SA-12 | Maximum20 | PASS |
| SA-13 | Client self-grant denied | PASS |
| SA-14 | Unauthorized executor | PASS |
| SA-15 | Bootstrap provenance | PASS |
| SA-16 | Revocation during retry | PASS |
| SA-17 | Emergency disable | PASS |
| SA-18 | Atomic authority-audit failure | PASS |
| SA-19 | Client deny Rules | PASS |
| SA-20 | Post-intent refusal | PASS |

## RA required cases

| ID | Required check | Result |
|---|---|---|
| RA-01 | Reason pre_auth_stalled | PASS |
| RA-02 | Reason pre_auth_failure | PASS |
| RA-03 | Arbitrary reason | PASS |
| RA-04 | Whitespace reason | PASS |
| RA-05 | Secret-bearing reason | PASS |
| RA-06 | Extra fields | PASS |
| RA-07 | Invalid UUID | PASS |
| RA-08 | HTTP header mismatch | BLOCKED |
| RA-09 | Exact18-field audit | PASS |
| RA-10 | Atomic transition | PASS |
| RA-11 | Audit write failure/collision | PASS |
| RA-12 | No overwrite | PASS |
| RA-13 | Exact within-operation replay | PASS |
| RA-14 | Global cross-operation ID binding | BLOCKED |
| RA-15 | Different designated actor replay | PASS |
| RA-16 | Revoked authority recheck | PASS |
| RA-17 | Uncertain commit | PASS |
| RA-18 | Post-intent refusal | PASS |
| RA-19 | Direct client denial | PASS |
| RA-20 | Zero Auth mutation in closure | PASS |

## AB required cases

| ID | Required check | Result |
|---|---|---|
| AB-01 | Coordinated hold | PASS |
| AB-02 | Legacy reset contract denied | PASS |
| AB-03 | Direct Auth mutation prevention | FAIL |
| AB-04 | Expired emulator-token fixture | PASS |
| AB-05 | Revoked bearer real HTTP | PASS |
| AB-06 | Effective external privileged IAM prevention | BLOCKED |
| AB-07 | Actual suspension invalidation | PASS |
| AB-08 | Out-of-band deletion prevention | BLOCKED |
| AB-09 | Direct mutation ignores parent | FAIL |
| AB-10 | Stale local execution | PASS |
| AB-11 | Remote in-flight cancellation | BLOCKED |
| AB-12 | Firestore Rules boundary | PASS |
| AB-13 | Inherited IAM verification | BLOCKED |
| AB-14 | AppCheck hold-aware enforcement | BLOCKED |
| AB-15 | Blocking-function password hook | BLOCKED |
| AB-16 | Old PWA compatibility local model | PARTIAL |
| AB-17 | Cost/migration architecture review | PASS |
| AB-18 | Global prevention independently verified | FAIL |

Evidence binding: GP/SA/RA/S1/ST use functions/tests/account-security-integration.test.cjs; PI/PR use password-reset-security.test.cjs and password-reset-concurrency.test.cjs; ST adds actual registry and corrected B3 emulator; AB uses authenticated-results.json, actual HTTP emulator and primary-source platform assessment. Header mismatch/global replay HTTP tests remain blocked because route is deliberately unavailable. Missing direct cases are not marked passed by validator inspection.

[verification summary](integrated/verification-summary.json), [final emulator log](integrated/final-emulator-verification.log), [Phase1B log](integrated/phase1b-tests.log), [authenticated HTTP evidence](integrated/authenticated-results.json), [UI evidence](integrated/ui-results.json), [usage](integrated/performance.json). Counts overlap; they are not unique-test totals.

Original PR01–25 matrix/historical evidence retained in PASSWORD-RESET-FAILURE-MATRIX.md. Original lifecycle tests reran; PR22 now has additional internal closure proof, while exposed endpoint remains unavailable. PR25 remains PARTIAL for full integrated acceptance. GP/ST/SA follow-up cases now directly test the previous missing local cases. Remaining partial/blocked rows concern route contract, real platform effects and complete acceptance. Counts overlap heavily across suites/matrix rows.
