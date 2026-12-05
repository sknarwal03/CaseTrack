# Actual writer coordination inventory — final integration

Local participating paths are fenced; full global and acceptance status remains PARTIAL. No adapter-only result is presented as production proof.

| Writer / entry | File/function | Actor/target authorization | Firestore/transaction/ownership | Auth boundary | Failure/concurrency | Evidence |
|---|---|---|---|---|---|---|
| Settings password | assets/js/settings.js submit → changeOwnPassword | Real revocation-aware self bearer; active ungated Admin/Operator+station+fresh password auth | Parent+S1 intent/confirm/completion; revision on acquisition/release | One password-only update; no explicit revoke | Unknown retained; no replay dispatch | Real HTTP, UI fixture, S1/eligibility tests |
| Reset | resetOperatorPassword / createPasswordResetSecurity.execute | Current active Admin, active enabled Operator | Operation/gate/lock/audit atomic; per-step proof | Explicit revoke then one password-only update | Unknown intent held; original response only | PR suite, real core emulator; production HTTP blocked |
| Setup issuance/revoke | createSetupCodeRegistry.register/revoke | Trusted internal caller; target purpose/role eligibility | Parent+role+token transaction; epoch/revision increments | No Auth mutation | Consuming/held/malformed denies | Registry/ST/B3/real token emulator |
| Setup claim/completion | claim/beginPassword/verifyDispatch/confirmPassword/finalizeCompletion; public setup handler | Server-persisted token purpose/hash/eligibility, enabled Auth; no client purpose substitution | Parent+token+S1 claim; final token/gate/journal/lock atomic | One password-only update outside transaction | Ambiguous consuming retained; release method alwaysfalse | Complete B3, ST, actual suspension integration |
| Provisioning | createOperatorHandler/createOperatorProvisioningStore | Current Admin/station; server-created target UID | Existing creation request+parent; role/history transaction | Create disabled account then enable original owner | No expiry takeover; unknown remains held; completed replay metadata | Actual handler unit+real HTTP |
| Role promotion/demotion | createRoleTransitionStore.commitTransition | Current Admin; self/lastAdmin/station governance preserved | Parent acquisition with role/history/governance/revision | No password mutation | Held target rejected; no takeover | Actual store races and real HTTP |
| Reactivation | role transition reactivate | Current Admin; previously revoked; idle valid parent | Role/revision+owned parent; pre-enable current state check | Enable only original owned execution | Failure retains ownership; remote already-issued enable cannot be canceled | Actual held activation denial; full remote-priority proof impossible |
| Suspension/revocation | role revoke + prepareSuspension | Current Admin/governance; priority over valid existing owner | Epoch+revision invalidation; unresolved reset/S1 evidence retained | Disable target; no reset enable | Old completion cannot release; malformed lock fails closed | Actual writer during in-flight reset/setup; CC16 |
| First mandatory change | completeOperatorFirstPasswordChange | Real bearer current active gated account; enabled Auth | Parent fence, revision; completed reset-gate provenance; final gate clear | One password-only update | Any incomplete original execution remains locked; no new journal/continuation | Real exported HTTP success; broader race acceptance partial |
| Reconciliation | createReconciliation internal core; HTTP503 | Designated current active Admin+authority config recheck | Reserved-only R3 closure with exact18-field create-only audit | ZERO Auth calls | Post-intent refuses; per-op replay/readback only | GP/RA/SA tests; global replay binding blocked |
| Authority assignment | createAuthorityManager internal only | Separately verified owner-authorized executor injection | Config+11-field history atomic | None | No self-enrollment; no inferred production UID | Bootstrap/emergency/retry/config tests |
| Read-only/status | getMyAccess/listUserRoles/getPasswordResetOperation; inspect-production-compatibility | Existing RBAC; status Admin only | Read-only; no continuation | None | No credentials/status mutation | Pagination/HTTP/Rules |
| External platform | Console, external Admin SDK, direct Auth REST/old custom clients | Firebase/IAM independent of CaseTrack fence | Does not honor Firestore coordination | Password/account mutation possible | Cannot claim global prevention; IAM unknown | Direct REST succeeds under real emulator hold |

Profile updateProfile(displayName) is an Auth metadata writer, not credential/role authority. Local preferences/picture are outside security state. Test/prototype writers are not deployed endpoints. No independent runtime session-revoke export was found outside reset and role disable behavior. [verification summary](integrated/verification-summary.json), [final emulator log](integrated/final-emulator-verification.log), [Phase1B log](integrated/phase1b-tests.log), [authenticated HTTP evidence](integrated/authenticated-results.json), [UI evidence](integrated/ui-results.json), [usage](integrated/performance.json). Counts overlap; they are not unique-test totals.

---

## Historical material retained; superseded where conflicting

<!-- PHASE1B_PRE_INTEGRATION -->


# Account-security writer and concurrency matrix

**Current production coordination status: incomplete. The new reset endpoint cannot dispatch until the controlled cutover gate is deliberately replaced after owner review.**

Repository-wide inspection covered runtime `functions`, `assets`, `components`, Firebase configuration, scripts and tests; prototype/test-only writers were distinguished from live entry points. The previously identified writer list was not treated as exhaustive.

## Runtime writer inventory

| Writer | Actual mutation | Current integration / blocker |
|---|---|---|
| `resetOperatorPassword` | Old disable/password/enable sequence removed; new password-only engine | New production route is cutover-blocked; test factory exercises approved core |
| `createRoleTransitionStore` | Role/status/station/history; revoke Auth disable; reactivate Auth enable | Existing governance preserved, not yet wired to shared target ownership. A transaction-level suspension adapter is implemented/tested independently |
| `createOperatorHandler` initial/resumed provisioning | Auth create/password/enable/disable and initial role/history | Existing code unchanged; must reserve shared ownership before any account mutation |
| Completed provisioning-request replay | Rotates password and enables existing account | Existing bypass remains outside reset; cannot enable new reset while this writer is unfenced |
| `completeOperatorFirstPasswordChange` | Auth password, then `mustChangePassword:false` | Existing code unchanged; shared claim/dispatch/finalization required |
| `completeOperatorPasswordSetup` | Auth password after one-time setup claim | Existing code unchanged; exact setup policy required |
| `createSetupCodeRegistry.register/claim/markUsed/finalizeCompletion/recordCompletionFailure` | Issuance/consumption/purpose/gate metadata | Existing consuming state blocks new core reservation. Any other existing setup record currently returns policy-required before reservation. Full integration intentionally stopped |
| **`assets/js/settings.js` direct `updatePassword`** | Client-side Firebase password update after reauthentication | **Additional writer discovered.** Server Firestore fencing cannot atomically coordinate this client SDK operation. A replacement endpoint/operation-kind contract needs owner approval |
| Firebase Console / external Admin SDK / self-service Auth APIs | Privileged or user credential/account changes outside CaseTrack endpoints | Cannot be forced into Firestore coordination by this implementation or Rules |

Test/fixture writers (`createUserWithEmailAndPassword`, synthetic Admin SDK creates/deletes) are not production endpoints. Existing fixture cleanup is confined to their demo projects. No production user/data operation was performed.

## Foundation semantics implemented

- Per-target document has exact schema, monotonic epoch, immutable active operation/execution identities and approved operation kind.
- Each reset step atomically verifies caller, target, role/station, gate, phase/step, operation/execution IDs and epoch.
- Only a new reservation owner advances to intent; duplicate calls return metadata and cannot resume an intent.
- Auth dispatch is outside retryable transaction callbacks.
- The suspension adapter is prepared during the caller's read phase and applied with the authoritative role write. It increments epoch, retains an existing hold, records reset recovery evidence and does not clear unresolved ownership.
- This adapter is tested with a synthetic role-transition adapter; **the actual existing role-transition/provisioning/setup implementations are not yet integrated**.

## Required concurrency coverage

| ID | Current result | Scope / evidence |
|---|---|---|
| CC-01 | PASS, mocks | Simultaneous different reset IDs, same target; one dispatch |
| CC-02 | PASS, mocks + emulator | Same ID concurrent requests; one credential-bearing original result |
| CC-03 | PASS, mocks | Different target completes while another Auth call is blocked |
| CC-04 | BLOCKED | Actual promotion integration pending |
| CC-05 | BLOCKED | Actual demotion integration pending |
| CC-06 | BLOCKED | Actual activation integration pending |
| CC-07 | PARTIAL / integration BLOCKED | Suspension foundation adapter verified; actual writer not wired |
| CC-08 | PARTIAL / integration BLOCKED | Epoch invalidation behavior verified; actual revoke endpoint not wired |
| CC-09 | BLOCKED | Provisioning replay remains unfenced |
| CC-10 | BLOCKED | First-password-change integration pending |
| CC-11 | BLOCKED | Setup-completion integration pending exact policy |
| CC-12 | BLOCKED | Consuming block verified; issuance/claim integration unresolved |
| CC-13 | PASS, mocks | Stale execution/epoch cannot finalize or release changed owner |
| CC-14 | PASS for adapter, not production integration | In-flight password mutation may finish; account remains externally disabled; no successful credential response or lock release |
| CC-15 | PASS, mocks | Caller revoked before next step; no password dispatch |
| CC-16 | BLOCKED for new coordination regression | Existing last-Admin implementation unchanged; not certified by a new integrated test |
| CC-17 | PARTIAL / cutover BLOCKED | Legacy reset rejected and production readiness false; no real mixed-version cutover executed |
| CC-18 | PASS at core layer | Retried transaction callback causes no duplicate Auth dispatch; real same-ID Firestore contention also tested |
| CC-19 | PASS at core layer | Durable reservation/intent holds survive simulated interruption; no takeover |
| CC-20 | BLOCKED for actual reactivation | Foundation rejects held target; actual reactivation still needs integration |

These statuses are not converted into blanket concurrency PASS. Full C-2 acceptance remains blocked, which is why production readiness is hard-closed.
