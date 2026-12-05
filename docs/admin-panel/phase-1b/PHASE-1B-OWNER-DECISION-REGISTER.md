# Owner decision register — authoritative integration update, 4 December 2026

**21/21 OWNER APPROVED.** B3-A test correction and I-A local implementation authorized. Production release, designation, maintenance, migration, deployment and reset enablement NOT AUTHORIZED. Retention owner Shivkumar Narwal is not an authority UID.

| Approval | Option | Approved policy | Actual status |
|---|---|---|---|
| CT-ADMIN-P1B-A1 | B | Reset schema v2 | Implemented; schema/failure tests |
| CT-ADMIN-P1B-A2 | A | No automatic deletion/expiry | Implemented; no takeover/deletion |
| CT-ADMIN-P1B-A3 | B | Server-only access and usage | Local Rules verified; deployed/IAM blocked |
| CT-ADMIN-P1B-A4 | B | Controlled migration/cutover | Dry-run prepared; production unauthorized |
| CT-ADMIN-P1B-B1 | B | Password-only reset | Implemented; no disabled-property dispatch |
| CT-ADMIN-P1B-B2 | B | Conservative failure recovery | Implemented; PR lifecycle tests |
| CT-ADMIN-P1B-B3 | B | Fail-closed intervention | Held states enforced |
| CT-ADMIN-P1B-B4 | B | Separate reset/status/reconciliation | Reset/status implemented; reconcile HTTP unavailable |
| CT-ADMIN-P1B-C1 | B | Execution ownership | Implemented; CAS/epoch/concurrency tests |
| CT-ADMIN-P1B-C2 | B | Shared coordinator | Actual participating paths integrated; acceptance partial |
| CT-ADMIN-P1B-C3 | B | Controlled privilege | Authority core/test fixtures only; production identities absent |
| CT-ADMIN-P1B-S1 | B | Shared journal | Implemented; strict schema/path/ownership tests |
| CT-ADMIN-P1B-R1 | A | Settings backend password change | Implemented; real bearer HTTP + UI fixture |
| CT-ADMIN-P1B-R2 | A | Setup-token coordination | Implemented; B3/registry/epoch/concurrency tests |
| CT-ADMIN-P1B-R3 | B | Transactional gate proof | Implemented core; both race orderings verified |
| CT-ADMIN-P1B-R4 | A | Indefinite post-intent hold | Implemented; no retry/unlock |
| CT-ADMIN-P1B-R5 | A | Server-only authority | Core implemented/tested; production designation blocked |
| CT-ADMIN-P1B-R6 | A | Reconciliation audit | Within-operation core verified; global ID binding BLOCKED |
| CT-ADMIN-P1B-R7 | B | Global Auth prevention required | NOT ESTABLISHED; direct endpoint counterexample |
| CT-ADMIN-P1B-R8 | A | Indefinite retention/annual review | Documented; Shivkumar Narwal accountable |
| CT-ADMIN-P1B-R9 | A | Complete coordinated integration | Local integration implemented; acceptance/cutover partial |

Later final assignment supersedes earlier statements that S1/R1–R9 were unapproved. Policies are settled; global replay storage and production identities remain exact implementation/access dependencies. [verification summary](integrated/verification-summary.json), [final emulator log](integrated/final-emulator-verification.log), [Phase1B log](integrated/phase1b-tests.log), [authenticated HTTP evidence](integrated/authenticated-results.json), [UI evidence](integrated/ui-results.json), [usage](integrated/performance.json). Counts overlap; they are not unique-test totals.

---

## Historical material retained; superseded where conflicting

<!-- PHASE1B_PRE_INTEGRATION -->


# Phase 1B owner decision register

Owner policy approval: **11/11 COMPLETE**. Implementation authorization: approved within the supplied security boundaries. Deployment: **NOT AUTHORIZED**.

This register maps the latest owner request to current code/evidence. Approval of the eleven policies is not reopened. Additional algorithms/schemas explicitly reserved by the owner remain unavailable.

| Decision / approval reference | Approved requirement | Implementation mapping | Evidence and limitation |
|---|---|---|---|
| A-1 / CT-ADMIN-P1B-A1 | Enhanced exact operation/coordination/audit schemas | `functions/password-reset-security.cjs`; validators, reservation and audit transactions | Exact required fields, execution UUID, enums and epoch checks tested; reconciliation audit not implemented |
| A-2 / CT-ADMIN-P1B-A2 | No automatic deletion | No TTL, delete, expiry, cleanup or takeover in new core | Record retention remains a pre-release review item |
| A-3 / CT-ADMIN-P1B-A3 | Hardened server-only access | Existing root authorization reused by new HTTP adapters; local Rules unchanged | 15 local Rules tests pass, including new direct-access and gate tests. Deployed Rules/IAM review BLOCKED at CLI account selection; see `current/cloud-readonly-review.json` |
| A-4 / CT-ADMIN-P1B-A4 | Controlled coordinated cutover | `functions/account-security-cutover.cjs` unconditionally returns false; legacy UID-only reset receives 426 | No production migration or cutover executed; no mixed-version enablement |
| B-1 / CT-ADMIN-P1B-B1 | Password-only reset and explicit revocation | New engine, no disabled-property dispatch; `save-fir-master.js` enforces password-change gate | Core mock and real loopback Auth/Firestore test pass; production entry remains closed |
| B-2 / CT-ADMIN-P1B-B2 | Conservative automatic recovery | Durable intent, no replay, held gates, readback after uncertain finalization | No automatic gate restore, password/revocation retry, lock release or compensation |
| B-3 / CT-ADMIN-P1B-B3 | Fail-closed unresolved operation | Best-effort recovery transaction; unfinished intents independently report unresolved status | Safe post-gate proof/post-intent unlock intentionally not invented |
| B-4 / CT-ADMIN-P1B-B4 | Separate restricted endpoints | `getPasswordResetOperation`; `reconcilePasswordResetOperation` authenticates then returns unavailable for every action | No authority designation/audit contract exists, so no state-changing reconciliation is exposed |
| C-1 / CT-ADMIN-P1B-C1 | Strict dedicated execution ownership | Operation ID + execution ID + epoch + phase/step transaction checks; Auth outside transaction callbacks | Deterministic duplicate/stale-owner/retry tests pass; not an exactly-once Firebase guarantee |
| C-2 / CT-ADMIN-P1B-C2 | Shared coordination and authoritative suspension | Foundation includes availability guard and atomic suspension-invalidation adapter | **PARTIAL:** production writers not integrated. Setup policy and newly discovered Settings writer require exact decisions; production reset remains disabled |
| C-3 / CT-ADMIN-P1B-C3 | Controlled privileged intervention | Intervention runbook; no IAM or operational mutation | No intervention performed; authority enforcement remains deliberately unavailable |

Current overall implementation status: **PARTIALLY IMPLEMENTED / cutover BLOCKED**, not COMPLETE. All new security-state records created during tests were confined to in-memory adapters or disposable loopback demo emulators.

See [remaining decisions](PHASE-1B-REMAINING-SECURITY-DECISIONS.md), [implementation report](PHASE-1B-IMPLEMENTATION-REPORT.md), and [tests](PHASE-1B-TEST-RESULTS.md).
