# Password reset — current failure-injection matrix

**Approved core tests only. Overall integration remains PARTIAL/BLOCKED. Historical original matrix is preserved below.**

| Revised ID | Current result | Evidence / actual outcome |
|---|---|---|
| PR-01 | PASS, core mocks + emulator | current/lifecycle-results.json; emulator-tests.log |
| PR-02 | PASS, core mocks + emulator | Initially disabled target rejected; zero reset disabled writes |
| PR-03 | PASS, mocks | Read failure before reservation; no mutation |
| PR-04 | PASS, mocks | Reservation before-commit failure leaves no reservation/Auth mutation |
| PR-05 | PASS, mocks | Committed reservation read back and held; no gate restore |
| PR-06 | PASS, mocks | Revocation error never dispatches password |
| PR-07 | PASS, mocks | Unconfirmed revocation stays unknown/held; no replay |
| PR-08 | PASS, mocks | Known rejection recorded service_rejected; no retry |
| PR-09 | PASS, mocks | Applied-password timeout remains unknown/held |
| PR-10 | PASS, mocks | Password acknowledgement failure cannot dispatch again |
| PR-11 | PASS, mocks | Caller loses active Admin; no credential success |
| PR-12 | PASS, mocks | Finalization failure retains hold |
| PR-13 | PASS, mocks | Completion audit/transaction failure cannot report success |
| PR-14 | PASS, mocks | Failed failure-record write leaves durable intent and lock |
| PR-15 | PASS, mocks + emulator | Same-ID replay is metadata-only |
| PR-16 | PASS, mocks | New ID cannot bypass hold |
| PR-17 | PASS, interruption model | Worker paused after reservation; no takeover or auto gate restore |
| PR-18 | PASS, interruption model | Paused revocation intent cannot be resumed |
| PR-19 | PASS, interruption model | Paused password intent cannot be resumed |
| PR-20 | PASS, root HTTP mocks | Missing/revoked token, Operator, inactive/password-pending Admin denied |
| PR-21 | PASS, mocks | Protected Admin/invalid IDs and immutable binding conflicts denied |
| PR-22 | PASS for denial; closure BLOCKED | Every reconciliation action unavailable; authority/audit/algorithm not invented |
| PR-23 | PASS, mocks + emulator | Lost completion result replay has no password or generation |
| PR-24 | PASS, exercised scope | Durable-state/log/storage scans and redacted screenshots; no real credential used |
| PR-25 | PARTIAL / integrated regression BLOCKED | Successful reset/gate/pagination preserved; actual cross-writer coordination incomplete |

For every recorded lifecycle case, [current/lifecycle-results.json](current/lifecycle-results.json) provides initial Auth/Firestore snapshots, injected failure, actual response, final role/account, phase/step, coordination state/epoch, audit documents, credential-delivery boolean, Auth dispatch counts and measured operations. No password bytes are written. HTTP/UI cases are in current/functions-tests.log and current/phase1b-tests.log. Expected invariants are asserted in the named source tests. Interruption is deterministic adapter pausing, not a deployed process kill. Concurrency is reported separately in the writer matrix.

## Original-to-revised scenario preservation

| Original IDs | Current mapping / disposition |
|---|---|
| 01–03 | Revised PR-01–03 |
| 04 (disable failure) | NOT APPLICABLE as a dispatch: reset has no disabled write. Zero disabled-property dispatch asserted in all lifecycle records |
| 05–07 | PR-05, PR-08–13 |
| 08 (restoration fails) | Automatic restoration prohibited; PR-05/14 and held-gate assertions replace the removed step |
| 09–12 | PR-06–10, PR-13 |
| 13–14 | PR-15 and CC-01/02 |
| 15 | CC-14 suspension adapter PASS; actual production role integration BLOCKED |
| 16–17 | CC-13, PR-17–19; reconciliation actions unavailable |
| 18–20 | PR-20/21; integrated last-Admin coordination regression BLOCKED |
| 21 | PR-22 denial plus PR-14 journal failure; unapproved recovery actions intentionally not executed |
| 22–23 | UI per-UID duplicate/context tests and browser fixtures |
| 24–25 | PR-24/25; integrated account-management regression remains BLOCKED |

No scenario was discarded because its vulnerable disable/restore step was removed. The original 25 baseline observations remain below unchanged.

---

## Historical investigation report — preserved, predating final authorization

<!-- PHASE1B_HISTORICAL_REPORT -->
# Password reset failure matrix

**Current-source baseline only. Corrected-workflow acceptance is BLOCKED for all PR-01–PR-25 until the owner-approved implementation exists.**

These are isolated VM mocks of the actual production handler/UI source. No Firebase SDK/project, account or external network was used. PASS below means only the stated current-source observation met that scenario’s limited baseline expectation; it is not release acceptance. FAIL records a reproduced defect. BLOCKED identifies absent functionality or unverified session/end-to-end requirements. No case is silently marked NOT APPLICABLE.

The automatic Firebase token effects are deliberately not simulated. Explicit revocation calls are counted, and corrected session behavior needs emulator/service verification. Password-change counts indicate mutations without storing password bytes. The emitted temporary credential is retained only in process memory for leakage checks and is never included in this report, JSON, logs, browser storage or screenshots.

Audit and operation records are absent in the current reset endpoint. Blocked restoration/audit/recovery cases cannot be failure-injected into a nonexistent implementation; each technical blocker is recorded. Baseline interruption leaves a pending promise after disable, modelling the state left when a process disappears rather than claiming to terminate a real Function process.

Machine evidence: [baseline-failure-results.json](baseline-failure-results.json). Exact original and proposed steps: [state transitions](PASSWORD-RESET-STATE-TRANSITIONS.md).

## PR-01 — Enabled account success

| Field | Observation |
|---|---|
| Initial account state | {"auth":{"disabled":false,"passwordChanges":0},"role":{"role":"operator","status":"active","policeStationId":"synthetic-station","mustChangePassword":false}} |
| Injected failure / action | {} |
| Expected hardened outcome | Complete once; audited and session-secure |
| Actual current behavior | {"httpStatus":200,"credentialsReturned":true,"events":["auth-disabled","transaction-enter","role-flag-committed","password-update-attempt","auth-enabled-with-password"]} |
| Final Firebase Authentication state | {"disabled":false,"passwordChanges":1} |
| Final Firestore state | {"role":{"role":"operator","status":"active","policeStationId":"synthetic-station","mustChangePassword":true,"updatedAt":"synthetic-server-time"},"operation":"absent"} |
| Audit-history result | No reset audit write exists |
| Session-security result | {"explicitRevocationCalls":0,"automaticFirebaseRevocation":"NOT MODELLED; real SDK/backend verification BLOCKED"} |
| Baseline result | BLOCKED |
| Corrected implementation acceptance | BLOCKED — schema/security decisions require owner approval |
| Technical blocker / additional checks | See scenario evidence and proposed approval contract |

## PR-02 — Previously disabled target

| Field | Observation |
|---|---|
| Initial account state | {"auth":{"disabled":true,"passwordChanges":0},"role":{"role":"operator","status":"active","policeStationId":"synthetic-station","mustChangePassword":false}} |
| Injected failure / action | {"disabled":true} |
| Expected hardened outcome | Reject without enabling or changing password |
| Actual current behavior | {"httpStatus":200,"credentialsReturned":true,"events":["auth-disabled","transaction-enter","role-flag-committed","password-update-attempt","auth-enabled-with-password"]} |
| Final Firebase Authentication state | {"disabled":false,"passwordChanges":1} |
| Final Firestore state | {"role":{"role":"operator","status":"active","policeStationId":"synthetic-station","mustChangePassword":true,"updatedAt":"synthetic-server-time"},"operation":"absent"} |
| Audit-history result | No reset audit write exists |
| Session-security result | {"explicitRevocationCalls":0,"automaticFirebaseRevocation":"NOT MODELLED; real SDK/backend verification BLOCKED"} |
| Baseline result | FAIL |
| Corrected implementation acceptance | BLOCKED — schema/security decisions require owner approval |
| Technical blocker / additional checks | See scenario evidence and proposed approval contract |

## PR-03 — Read fails before disable

| Field | Observation |
|---|---|
| Initial account state | {"auth":{"disabled":false,"passwordChanges":0},"role":{"role":"operator","status":"active","policeStationId":"synthetic-station","mustChangePassword":false}} |
| Injected failure / action | {"beforeDisable":true} |
| Expected hardened outcome | Fail without mutation |
| Actual current behavior | {"httpStatus":503,"credentialsReturned":false,"events":[]} |
| Final Firebase Authentication state | {"disabled":false,"passwordChanges":0} |
| Final Firestore state | {"role":{"role":"operator","status":"active","policeStationId":"synthetic-station","mustChangePassword":false},"operation":"absent"} |
| Audit-history result | No reset audit write exists |
| Session-security result | {"explicitRevocationCalls":0,"automaticFirebaseRevocation":"NOT MODELLED; real SDK/backend verification BLOCKED"} |
| Baseline result | PASS |
| Corrected implementation acceptance | BLOCKED — schema/security decisions require owner approval |
| Technical blocker / additional checks | See scenario evidence and proposed approval contract |

## PR-04 — Disable rejected before applying

| Field | Observation |
|---|---|
| Initial account state | {"auth":{"disabled":false,"passwordChanges":0},"role":{"role":"operator","status":"active","policeStationId":"synthetic-station","mustChangePassword":false}} |
| Injected failure / action | {"disableFails":true} |
| Expected hardened outcome | Fail without mutation; ambiguous disable handled separately |
| Actual current behavior | {"httpStatus":503,"credentialsReturned":false,"events":[]} |
| Final Firebase Authentication state | {"disabled":false,"passwordChanges":0} |
| Final Firestore state | {"role":{"role":"operator","status":"active","policeStationId":"synthetic-station","mustChangePassword":false},"operation":"absent"} |
| Audit-history result | No reset audit write exists |
| Session-security result | {"explicitRevocationCalls":0,"automaticFirebaseRevocation":"NOT MODELLED; real SDK/backend verification BLOCKED"} |
| Baseline result | PASS |
| Corrected implementation acceptance | BLOCKED — schema/security decisions require owner approval |
| Technical blocker / additional checks | See scenario evidence and proposed approval contract |

## PR-05 — Transaction fails after disable

| Field | Observation |
|---|---|
| Initial account state | {"auth":{"disabled":false,"passwordChanges":0},"role":{"role":"operator","status":"active","policeStationId":"synthetic-station","mustChangePassword":false}} |
| Injected failure / action | {"transactionFails":true} |
| Expected hardened outcome | Recover safely or record explicit unresolved state |
| Actual current behavior | {"httpStatus":503,"credentialsReturned":false,"events":["auth-disabled","transaction-enter"]} |
| Final Firebase Authentication state | {"disabled":true,"passwordChanges":0} |
| Final Firestore state | {"role":{"role":"operator","status":"active","policeStationId":"synthetic-station","mustChangePassword":false},"operation":"absent"} |
| Audit-history result | No reset audit write exists |
| Session-security result | {"explicitRevocationCalls":0,"automaticFirebaseRevocation":"NOT MODELLED; real SDK/backend verification BLOCKED"} |
| Baseline result | FAIL |
| Corrected implementation acceptance | BLOCKED — schema/security decisions require owner approval |
| Technical blocker / additional checks | See scenario evidence and proposed approval contract |

## PR-06 — Password update rejected after disable

| Field | Observation |
|---|---|
| Initial account state | {"auth":{"disabled":false,"passwordChanges":0},"role":{"role":"operator","status":"active","policeStationId":"synthetic-station","mustChangePassword":false}} |
| Injected failure / action | {"passwordFails":true} |
| Expected hardened outcome | Distinguish known failure and recover or reconcile safely |
| Actual current behavior | {"httpStatus":503,"credentialsReturned":false,"events":["auth-disabled","transaction-enter","role-flag-committed","password-update-attempt"]} |
| Final Firebase Authentication state | {"disabled":true,"passwordChanges":0} |
| Final Firestore state | {"role":{"role":"operator","status":"active","policeStationId":"synthetic-station","mustChangePassword":true,"updatedAt":"synthetic-server-time"},"operation":"absent"} |
| Audit-history result | No reset audit write exists |
| Session-security result | {"explicitRevocationCalls":0,"automaticFirebaseRevocation":"NOT MODELLED; real SDK/backend verification BLOCKED"} |
| Baseline result | FAIL |
| Corrected implementation acceptance | BLOCKED — schema/security decisions require owner approval |
| Technical blocker / additional checks | See scenario evidence and proposed approval contract |

## PR-07 — Password succeeds; final role read fails

| Field | Observation |
|---|---|
| Initial account state | {"auth":{"disabled":false,"passwordChanges":0},"role":{"role":"operator","status":"active","policeStationId":"synthetic-station","mustChangePassword":false}} |
| Injected failure / action | {"afterPasswordRead":true} |
| Expected hardened outcome | No credential replay/re-rotation; record post-password unresolved state |
| Actual current behavior | {"httpStatus":503,"credentialsReturned":false,"events":["auth-disabled","transaction-enter","role-flag-committed","password-update-attempt","auth-enabled-with-password"]} |
| Final Firebase Authentication state | {"disabled":false,"passwordChanges":1} |
| Final Firestore state | {"role":{"role":"operator","status":"active","policeStationId":"synthetic-station","mustChangePassword":true,"updatedAt":"synthetic-server-time"},"operation":"absent"} |
| Audit-history result | No reset audit write exists |
| Session-security result | {"explicitRevocationCalls":0,"automaticFirebaseRevocation":"NOT MODELLED; real SDK/backend verification BLOCKED"} |
| Baseline result | FAIL |
| Corrected implementation acceptance | BLOCKED — schema/security decisions require owner approval |
| Technical blocker / additional checks | See scenario evidence and proposed approval contract |

## PR-08 — State restoration fails

| Field | Observation |
|---|---|
| Initial account state | Scenario cannot be instantiated in absent workflow |
| Injected failure / action | NOT EXECUTED |
| Expected hardened outcome | Fail closed and retain operation/security fence for intervention |
| Actual current behavior | {"httpStatus":"not executed","credentialsReturned":"not executed","events":[]} |
| Final Firebase Authentication state | NOT EXECUTED |
| Final Firestore state | NOT EXECUTED |
| Audit-history result | NOT EXECUTED |
| Session-security result | NOT EXECUTED |
| Baseline result | BLOCKED |
| Corrected implementation acceptance | BLOCKED |
| Technical blocker / additional checks | No separate restoration/compensation operation exists; the combined password+enable call failure is covered by PR-06. Corrected recovery injection awaits an approved design. |

## PR-09 — Audit-history write fails

| Field | Observation |
|---|---|
| Initial account state | Scenario cannot be instantiated in absent workflow |
| Injected failure / action | NOT EXECUTED |
| Expected hardened outcome | Fail closed and retain operation/security fence for intervention |
| Actual current behavior | {"httpStatus":"not executed","credentialsReturned":"not executed","events":[]} |
| Final Firebase Authentication state | NOT EXECUTED |
| Final Firestore state | NOT EXECUTED |
| Audit-history result | NOT EXECUTED |
| Session-security result | NOT EXECUTED |
| Baseline result | BLOCKED |
| Corrected implementation acceptance | BLOCKED |
| Technical blocker / additional checks | Current reset has no audit-history write to inject; corrected audit implementation requires approved schema. |

## PR-10 — Session revocation fails

| Field | Observation |
|---|---|
| Initial account state | Scenario cannot be instantiated in absent workflow |
| Injected failure / action | NOT EXECUTED |
| Expected hardened outcome | Fail closed and retain operation/security fence for intervention |
| Actual current behavior | {"httpStatus":"not executed","credentialsReturned":"not executed","events":[]} |
| Final Firebase Authentication state | NOT EXECUTED |
| Final Firestore state | NOT EXECUTED |
| Audit-history result | NOT EXECUTED |
| Session-security result | NOT EXECUTED |
| Baseline result | BLOCKED |
| Corrected implementation acceptance | BLOCKED |
| Technical blocker / additional checks | No explicit revokeRefreshTokens call exists. Automatic Firebase effects are not proven by these mocks; proposed explicit step awaits owner approval. |

## PR-11 — Timeout before password update

| Field | Observation |
|---|---|
| Initial account state | {"auth":{"disabled":false,"passwordChanges":0},"role":{"role":"operator","status":"active","policeStationId":"synthetic-station","mustChangePassword":false}} |
| Injected failure / action | {"transactionFails":true} |
| Expected hardened outcome | Preserve unknown step and expose recovery-required state |
| Actual current behavior | {"httpStatus":503,"credentialsReturned":false,"events":["auth-disabled","transaction-enter"]} |
| Final Firebase Authentication state | {"disabled":true,"passwordChanges":0} |
| Final Firestore state | {"role":{"role":"operator","status":"active","policeStationId":"synthetic-station","mustChangePassword":false},"operation":"absent"} |
| Audit-history result | No reset audit write exists |
| Session-security result | {"explicitRevocationCalls":0,"automaticFirebaseRevocation":"NOT MODELLED; real SDK/backend verification BLOCKED"} |
| Baseline result | FAIL |
| Corrected implementation acceptance | BLOCKED — schema/security decisions require owner approval |
| Technical blocker / additional checks | See scenario evidence and proposed approval contract |

## PR-12 — Timeout after password update applies

| Field | Observation |
|---|---|
| Initial account state | {"auth":{"disabled":false,"passwordChanges":0},"role":{"role":"operator","status":"active","policeStationId":"synthetic-station","mustChangePassword":false}} |
| Injected failure / action | {"passwordTimeout":true} |
| Expected hardened outcome | Do not blindly retry a possibly applied password mutation |
| Actual current behavior | {"httpStatus":503,"credentialsReturned":false,"events":["auth-disabled","transaction-enter","role-flag-committed","password-update-attempt","auth-enabled-with-password"]} |
| Final Firebase Authentication state | {"disabled":false,"passwordChanges":1} |
| Final Firestore state | {"role":{"role":"operator","status":"active","policeStationId":"synthetic-station","mustChangePassword":true,"updatedAt":"synthetic-server-time"},"operation":"absent"} |
| Audit-history result | No reset audit write exists |
| Session-security result | {"explicitRevocationCalls":0,"automaticFirebaseRevocation":"NOT MODELLED; real SDK/backend verification BLOCKED"} |
| Baseline result | FAIL |
| Corrected implementation acceptance | BLOCKED — schema/security decisions require owner approval |
| Technical blocker / additional checks | See scenario evidence and proposed approval contract |

## PR-13 — Same reset request replayed

| Field | Observation |
|---|---|
| Initial account state | {"auth":{"disabled":false,"passwordChanges":0},"role":{"role":"operator","status":"active","policeStationId":"synthetic-station","mustChangePassword":false}} |
| Injected failure / action | {} |
| Expected hardened outcome | One password change for one operation ID |
| Actual current behavior | {"httpStatus":200,"credentialsReturned":true,"events":["auth-disabled","transaction-enter","role-flag-committed","password-update-attempt","auth-enabled-with-password","auth-disabled","transaction-enter","role-flag-committed","password-update-attempt","auth-enabled-with-password"]} |
| Final Firebase Authentication state | {"disabled":false,"passwordChanges":2} |
| Final Firestore state | {"role":{"role":"operator","status":"active","policeStationId":"synthetic-station","mustChangePassword":true,"updatedAt":"synthetic-server-time"},"operation":"absent"} |
| Audit-history result | No reset audit write exists |
| Session-security result | {"explicitRevocationCalls":0,"automaticFirebaseRevocation":"NOT MODELLED; real SDK/backend verification BLOCKED"} |
| Baseline result | FAIL |
| Corrected implementation acceptance | BLOCKED — schema/security decisions require owner approval |
| Technical blocker / additional checks | See scenario evidence and proposed approval contract |

## PR-14 — Two concurrent resets

| Field | Observation |
|---|---|
| Initial account state | {"auth":{"disabled":false,"passwordChanges":0},"role":{"role":"operator","status":"active","policeStationId":"synthetic-station","mustChangePassword":false}} |
| Injected failure / action | {} |
| Expected hardened outcome | One target-level reservation; reject competing reset |
| Actual current behavior | {"httpStatus":200,"credentialsReturned":true,"events":["auth-disabled","auth-disabled","transaction-enter","transaction-enter","role-flag-committed","role-flag-committed","password-update-attempt","auth-enabled-with-password","password-update-attempt","auth-enabled-with-password"]} |
| Final Firebase Authentication state | {"disabled":false,"passwordChanges":2} |
| Final Firestore state | {"role":{"role":"operator","status":"active","policeStationId":"synthetic-station","mustChangePassword":true,"updatedAt":"synthetic-server-time"},"operation":"absent"} |
| Audit-history result | No reset audit write exists |
| Session-security result | {"explicitRevocationCalls":0,"automaticFirebaseRevocation":"NOT MODELLED; real SDK/backend verification BLOCKED"} |
| Baseline result | FAIL |
| Corrected implementation acceptance | BLOCKED — schema/security decisions require owner approval |
| Technical blocker / additional checks | See scenario evidence and proposed approval contract |

## PR-15 — Concurrent suspension

| Field | Observation |
|---|---|
| Initial account state | {"auth":{"disabled":false,"passwordChanges":0},"role":{"role":"operator","status":"active","policeStationId":"synthetic-station","mustChangePassword":false}} |
| Injected failure / action | {"authOnlySuspension":true} |
| Expected hardened outcome | Suspension must not be overwritten by reset |
| Actual current behavior | {"httpStatus":200,"credentialsReturned":true,"events":["auth-disabled","transaction-enter","role-flag-committed","password-update-attempt","intentional-auth-suspension","auth-enabled-with-password"]} |
| Final Firebase Authentication state | {"disabled":false,"passwordChanges":1} |
| Final Firestore state | {"role":{"role":"operator","status":"active","policeStationId":"synthetic-station","mustChangePassword":true,"updatedAt":"synthetic-server-time"},"operation":"absent"} |
| Audit-history result | No reset audit write exists |
| Session-security result | {"explicitRevocationCalls":0,"automaticFirebaseRevocation":"NOT MODELLED; real SDK/backend verification BLOCKED"} |
| Baseline result | FAIL |
| Corrected implementation acceptance | BLOCKED — schema/security decisions require owner approval |
| Technical blocker / additional checks | See scenario evidence and proposed approval contract |
| Additional role-revocation race | {"initial":{"auth":{"disabled":false,"passwordChanges":0},"role":{"role":"operator","status":"active","policeStationId":"synthetic-station","mustChangePassword":false}},"finalAuth":{"disabled":true,"passwordChanges":1},"finalFirestore":{"role":{"role":"operator","status":"revoked","policeStationId":"synthetic-station","mustChangePassword":true,"updatedAt":"synthetic-server-time"},"operation":"absent"},"auditHistory":"No reset audit write exists","sessionSecurity":{"explicitRevocationCalls":0,"automaticFirebaseRevocation":"NOT MODELLED; real SDK/backend verification BLOCKED"},"httpStatus":409,"credentialsReturned":false,"events":["auth-disabled","transaction-enter","role-flag-committed","password-update-attempt","intentional-role-suspension","auth-enabled-with-password","auth-disabled"],"credentialLeakDetected":false} |

## PR-16 — Stale recovery operation

| Field | Observation |
|---|---|
| Initial account state | Scenario cannot be instantiated in absent workflow |
| Injected failure / action | NOT EXECUTED |
| Expected hardened outcome | Fail closed and retain operation/security fence for intervention |
| Actual current behavior | {"httpStatus":"not executed","credentialsReturned":"not executed","events":[]} |
| Final Firebase Authentication state | NOT EXECUTED |
| Final Firestore state | NOT EXECUTED |
| Audit-history result | NOT EXECUTED |
| Session-security result | NOT EXECUTED |
| Baseline result | BLOCKED |
| Corrected implementation acceptance | BLOCKED |
| Technical blocker / additional checks | No recovery operation, durable fence, or recovery endpoint exists. |

## PR-17 — Interruption after disable

| Field | Observation |
|---|---|
| Initial account state | {"auth":{"disabled":false,"passwordChanges":0},"role":{"role":"operator","status":"active","policeStationId":"synthetic-station","mustChangePassword":false}} |
| Injected failure / action | {"interrupted":true} |
| Expected hardened outcome | Durable operation enables controlled reconciliation |
| Actual current behavior | {"httpStatus":"not executed","credentialsReturned":false,"events":["auth-disabled","transaction-enter"]} |
| Final Firebase Authentication state | {"disabled":true,"passwordChanges":0} |
| Final Firestore state | {"role":{"role":"operator","status":"active","policeStationId":"synthetic-station","mustChangePassword":false},"operation":"absent"} |
| Audit-history result | No reset audit write exists |
| Session-security result | {"explicitRevocationCalls":0,"automaticFirebaseRevocation":"NOT MODELLED; real SDK/backend verification BLOCKED"} |
| Baseline result | FAIL |
| Corrected implementation acceptance | BLOCKED — schema/security decisions require owner approval |
| Technical blocker / additional checks | See scenario evidence and proposed approval contract |

## PR-18 — Operator caller

| Field | Observation |
|---|---|
| Initial account state | {"auth":{"disabled":false,"passwordChanges":0},"role":{"role":"operator","status":"active","policeStationId":"synthetic-station","mustChangePassword":false}} |
| Injected failure / action | {"callerRole":{"role":"operator","status":"active","policeStationId":"synthetic-station","mustChangePassword":false}} |
| Expected hardened outcome | Deny before mutation |
| Actual current behavior | {"httpStatus":403,"credentialsReturned":false,"events":[]} |
| Final Firebase Authentication state | {"disabled":false,"passwordChanges":0} |
| Final Firestore state | {"role":{"role":"operator","status":"active","policeStationId":"synthetic-station","mustChangePassword":false},"operation":"absent"} |
| Audit-history result | No reset audit write exists |
| Session-security result | {"explicitRevocationCalls":0,"automaticFirebaseRevocation":"NOT MODELLED; real SDK/backend verification BLOCKED"} |
| Baseline result | PASS |
| Corrected implementation acceptance | BLOCKED — schema/security decisions require owner approval |
| Technical blocker / additional checks | ["Missing bearer token: 401, no mutation","Revoked ID token: 401, no mutation"] |

## PR-19 — Nonexistent target

| Field | Observation |
|---|---|
| Initial account state | {"auth":{"disabled":false,"passwordChanges":0},"role":{"role":"operator","status":"active","policeStationId":"synthetic-station","mustChangePassword":false}} |
| Injected failure / action | {"missing":true} |
| Expected hardened outcome | Controlled rejection without mutation |
| Actual current behavior | {"httpStatus":503,"credentialsReturned":false,"events":[]} |
| Final Firebase Authentication state | {"disabled":false,"passwordChanges":0} |
| Final Firestore state | {"role":{"role":"operator","status":"active","policeStationId":"synthetic-station","mustChangePassword":false},"operation":"absent"} |
| Audit-history result | No reset audit write exists |
| Session-security result | {"explicitRevocationCalls":0,"automaticFirebaseRevocation":"NOT MODELLED; real SDK/backend verification BLOCKED"} |
| Baseline result | PASS |
| Corrected implementation acceptance | BLOCKED — schema/security decisions require owner approval |
| Technical blocker / additional checks | ["Invalid UID: 400, no mutation; missing Auth target currently returns generic 503"] |

## PR-20 — Admin target protected

| Field | Observation |
|---|---|
| Initial account state | {"auth":{"disabled":false,"passwordChanges":0},"role":{"role":"admin","status":"active","policeStationId":"synthetic-station","mustChangePassword":false}} |
| Injected failure / action | {"role":{"role":"admin"}} |
| Expected hardened outcome | Reject protected target without mutation |
| Actual current behavior | {"httpStatus":404,"credentialsReturned":false,"events":[]} |
| Final Firebase Authentication state | {"disabled":false,"passwordChanges":0} |
| Final Firestore state | {"role":{"role":"admin","status":"active","policeStationId":"synthetic-station","mustChangePassword":false},"operation":"absent"} |
| Audit-history result | No reset audit write exists |
| Session-security result | {"explicitRevocationCalls":0,"automaticFirebaseRevocation":"NOT MODELLED; real SDK/backend verification BLOCKED"} |
| Baseline result | PASS |
| Corrected implementation acceptance | BLOCKED — schema/security decisions require owner approval |
| Technical blocker / additional checks | ["Revoked target rejected: 404; last-Admin target is excluded by Operator-only eligibility"] |

## PR-21 — Recovery operation fails

| Field | Observation |
|---|---|
| Initial account state | Scenario cannot be instantiated in absent workflow |
| Injected failure / action | NOT EXECUTED |
| Expected hardened outcome | Fail closed and retain operation/security fence for intervention |
| Actual current behavior | {"httpStatus":"not executed","credentialsReturned":"not executed","events":[]} |
| Final Firebase Authentication state | NOT EXECUTED |
| Final Firestore state | NOT EXECUTED |
| Audit-history result | NOT EXECUTED |
| Session-security result | NOT EXECUTED |
| Baseline result | BLOCKED |
| Corrected implementation acceptance | BLOCKED |
| Technical blocker / additional checks | No recovery operation exists; implementation and failure injection await schema/security approval. |

## PR-22 — UI double-click on same button

| Field | Observation |
|---|---|
| Initial account state | Synthetic active Admin, enabled target |
| Injected failure / action | Rapid same-button duplicate call |
| Expected hardened outcome | One target reset operation across buttons/refreshes |
| Actual current behavior | {"fetchCount":1,"credentialDialogDisplays":1,"buttonDisabledAfter":false,"authChangedBeforeResponse":false,"secretPersistedByFixture":false} |
| Final Firebase Authentication state | Not mutated; UI-only mock |
| Final Firestore state | Not mutated; UI-only mock |
| Audit-history result | Not exercised |
| Session-security result | Synthetic UI session only |
| Baseline result | BLOCKED |
| Corrected implementation acceptance | BLOCKED — owner approval required |
| Technical blocker / additional checks | See scenario evidence and proposed approval contract |

## PR-23 — UI delayed response after sign-out

| Field | Observation |
|---|---|
| Initial account state | Synthetic active Admin, enabled target |
| Injected failure / action | Sign-out before response resolves |
| Expected hardened outcome | Ignore stale result; never display credentials in a changed session |
| Actual current behavior | {"fetchCount":1,"credentialDialogDisplays":1,"buttonDisabledAfter":false,"authChangedBeforeResponse":true,"secretPersistedByFixture":false} |
| Final Firebase Authentication state | Not mutated; UI-only mock |
| Final Firestore state | Not mutated; UI-only mock |
| Audit-history result | Not exercised |
| Session-security result | Synthetic UI session only |
| Baseline result | FAIL |
| Corrected implementation acceptance | BLOCKED — owner approval required |
| Technical blocker / additional checks | See scenario evidence and proposed approval contract |

## PR-24 — Synthetic secret containment

| Field | Observation |
|---|---|
| Initial account state | {"auth":{"disabled":false,"passwordChanges":0},"role":{"role":"operator","status":"active","policeStationId":"synthetic-station","mustChangePassword":false}} |
| Injected failure / action | {} |
| Expected hardened outcome | No secret in Firestore, logs or diagnostics; response only through approved UI mechanism |
| Actual current behavior | {"httpStatus":200,"credentialsReturned":true,"events":["auth-disabled","transaction-enter","role-flag-committed","password-update-attempt","auth-enabled-with-password"]} |
| Final Firebase Authentication state | {"disabled":false,"passwordChanges":1} |
| Final Firestore state | {"role":{"role":"operator","status":"active","policeStationId":"synthetic-station","mustChangePassword":true,"updatedAt":"synthetic-server-time"},"operation":"absent"} |
| Audit-history result | No reset audit write exists |
| Session-security result | {"explicitRevocationCalls":0,"automaticFirebaseRevocation":"NOT MODELLED; real SDK/backend verification BLOCKED"} |
| Baseline result | BLOCKED |
| Corrected implementation acceptance | BLOCKED — schema/security decisions require owner approval |
| Technical blocker / additional checks | See scenario evidence and proposed approval contract |

## PR-25 — Existing successful reset behavior

| Field | Observation |
|---|---|
| Initial account state | {"auth":{"disabled":false,"passwordChanges":0},"role":{"role":"operator","status":"active","policeStationId":"synthetic-station","mustChangePassword":false}} |
| Injected failure / action | {} |
| Expected hardened outcome | Enabled active Operator remains same role/station and must change password |
| Actual current behavior | {"httpStatus":200,"credentialsReturned":true,"events":["auth-disabled","transaction-enter","role-flag-committed","password-update-attempt","auth-enabled-with-password"]} |
| Final Firebase Authentication state | {"disabled":false,"passwordChanges":1} |
| Final Firestore state | {"role":{"role":"operator","status":"active","policeStationId":"synthetic-station","mustChangePassword":true,"updatedAt":"synthetic-server-time"},"operation":"absent"} |
| Audit-history result | No reset audit write exists |
| Session-security result | {"explicitRevocationCalls":0,"automaticFirebaseRevocation":"NOT MODELLED; real SDK/backend verification BLOCKED"} |
| Baseline result | PASS |
| Corrected implementation acceptance | BLOCKED — schema/security decisions require owner approval |
| Technical blocker / additional checks | See scenario evidence and proposed approval contract |
