# AI Implementation Roadmap (Planning Only)

**Status:** PROPOSED planning sequence, not authorization to implement. **Phase 2 has not started.** Owner must separately authorize it after reviewing this assessment.

## Phase 0 — Resolve decisions and verify production posture

**Dependencies:** Owner, CaseTrack domain lead, Firebase/security administrator, privacy/legal authority.

- Decide whether “device-only” governs computation only or also storage/transit; confirm whether current Firestore cloud records and sync continue.
- Approve OpenAI generic egress allowlist or decide to omit OpenAI for all assistant interactions.
- Define roles/stations, eligible users, data retention and local conversation lifetime.
- Approve business rules and edge-case fixture truth table for FIR identity, UCR/UT, committed/disposal, lower courts/Sessions/JJB, date zone, judgement and Register Diary.
- Obtain an authorized read-only review of deployed Firestore Rules, Functions, IAM, App Check, secrets, logs, origins, indexes and retention. Do not infer deployed posture from repo alone.
- Select target browsers/devices and whether local model or voice is out of initial scope.

**Exit:** written decisions; no unresolved critical blocker; separately approved Phase 2 brief.

## Phase 1 — Deterministic read-only assistant in synthetic/local development

- Create a bounded local intent parser and private tool adapter over existing domain logic.
- Start with `searchFIR`, `getFIRDetails`, `getLinkedCases`, `getUpcomingHearings`, `getStatusStatistics` and `findMissingFields` only after their semantics are approved.
- Enforce scope, pagination and fixed schemas; render text/allowlisted components only.
- Keep conversation in memory; clear on sign-out/idle; do not send user prompts/results to OpenAI.
- Run synthetic emulator and egress tests in an isolated project. Do not enable production writes.

**Exit:** AC privacy, auth, business rule, accessibility and error-state tests pass in synthetic test environment; user review accepts UX.

## Phase 2 — Generic planner, only if explicitly retained

- Implement a fixed enum/template endpoint with no user text/history/records and no model-supplied tool arguments.
- Keep API credential server-side; add rate limits, output enum validation, no-content logging, monitoring, canary egress tests and cost limits.
- If any data classification is uncertain, block the call and use local help.

**Exit:** independent privacy/security review and payload capture confirm the allowlist; otherwise omit this phase.

## Phase 3 — Write proposal and commit protocol

- Add server-held immutable drafts, canonical digest, version checks, short expiry, one-use nonce, idempotency and minimal audit.
- Implement only one low-risk field update as a synthetic pilot. Add recent reauthentication, transaction conflict and revoked-role checks.
- Keep `commitApprovedAction` unavailable to any model. User confirms exact target and diff in CaseTrack UI.
- Roll out behind default-off feature flag; small authorized cohort only after approval.

**Exit:** full approval/replay/concurrency test matrix passes; owner and security lead sign off.

## Phase 4 — Additional read/write tools

- Add PO, disposal, report, diary and additional update tools one at a time after domain owner signs their schemas and scope.
- Exclude deletion, bulk disposal, privilege change, station transfer and unrestricted administration from AI scope.
- Add per-tool usage/risk monitoring without record content.

## Phase 5 — Optional local model and voice spike

- Evaluate custom WebGPU/WASM small-model runtime and genuinely on-device speech on synthetic data only.
- Benchmark Android Chrome/PWA and Windows desktop PWA with supported/low-end devices: cold start, model size, peak memory, latency, battery/thermal, offline, Hindi/English/Hinglish/FIR/date accuracy.
- Verify speech remains local on each browser version and locale; no remote fallback.
- Keep deterministic typed parser as full fallback. If local guarantees fail, drop feature or evaluate native app only with owner approval.

**Exit:** privacy proof, device compatibility targets and support burden accepted by owner; separate release decision.

## Deployment and operations rules

- Use dev/emulator and staging projects distinct from production. Use synthetic data only before separately approved staging authorization.
- Protect secrets through managed secret storage and least privilege. Deploy only after standard review, backup/rollback and change approvals.
- Release behind a remotely controllable kill switch; require a safe fallback and a documented incident response process.
- Maintain model/runtime licenses, checksums, versions and browser support policy if using downloadable local assets.

## Status labels

- **VERIFIED:** existing Firebase Emulator, unit, Functions and Playwright infrastructure provides candidate test paths.
- **PROPOSED:** sequence and gates above.
- **BLOCKED:** owner approval, production security verification, business rules, device baselines and implementation authorization.


## Finding status legend

- **VERIFIED:** directly supported by inspected repository code/configuration or cited official documentation.
- **PROPOSED:** a design recommendation, contract, control or future implementation step; not present in the app today.
- **ASSUMED:** an unverified premise used to frame a recommendation; must be confirmed before relying on it.
- **BLOCKED:** could not be verified within Phase 1's read-only, no-production-access scope; the missing prerequisite is stated in the report.
- **REQUIRES OWNER DECISION:** a product, privacy, legal, operational or policy choice that repository evidence cannot decide.
