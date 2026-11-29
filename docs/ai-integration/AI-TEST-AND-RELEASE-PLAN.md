# AI Test and Release Plan

**Status:** PROPOSED. No tests were executed in Phase 1. Existing test definitions were inspected only. All AI integration tests must use synthetic records until separate authorization and safeguards exist.

## Existing verification assets (VERIFIED)

- Root `package.json` defines Node unit tests for FIR status, hearing dates, proceeding fields, Firebase project policy, status map, exports and report proceedings.
- `test/fir-master-integrity.integration.test.mjs` covers FIR Master integrity; `test/fixtures/` contains test-only data.
- `functions/package.json` runs `node --test tests/*.test.cjs`; function tests include isolated handler tests and optional Auth/Firestore emulator tests that skip unless local emulator hosts are configured.
- `firebase.e2e.config.json` and `e2e/` define isolated local emulator/Playwright flows. `playwright.config.js` and scripts use browser testing. This report did not run them or assert they currently pass.
- The repository contains production-looking Firebase config, so future verification must use `demo-*` projects and local emulator hosts. Do not use the default `.firebaserc` target for tests.

## Test matrix

| Area | Synthetic cases and assertions | Release gate |
|---|---|---|
| Privacy egress | Seed unique canaries in FIR IDs, names, notes, accused/witness, station, dates, audio transcript, tool output, errors and approval fields. Exercise intent parse, search, result render, retries, crash and sign-out; intercept fetch/XHR/beacon/WebSocket/worker. Assert no canary in OpenAI payload, URL, headers, telemetry, logs, model feedback or exceptions. | Zero restricted canary egress; fail closed if transport cannot be inspected. |
| Generic OpenAI allowlist | Unknown task codes, extra keys, free text, user-authored content, history, case result and model-crafted tool args are rejected before network. Valid enum request includes only fixed static payload. | Schema/property tests and captured payload review. |
| Prompt injection | Put malicious instructions, HTML, script tags and “ignore rules” strings in synthetic case notes/names/documents. Assert data is displayed as text and cannot add tools, alter station scope or reach OpenAI. | Zero execution, zero private egress. |
| Authorization | Unauthenticated; expired/revoked session; disabled/missing role; password-change-required; operator queries own station vs another; admin station scope; linked child with mismatched station; attempt to list without required filters. | Rules emulator and backend unit/emulator tests pass for all collections and endpoints; verify deployed Rules before release. |
| Business logic | FIR identity normalization and duplicate collisions; legacy match/link; multiple linked court proceedings; orphan child; UCR/untrace/cancel; committed + disposed mix; missing/unknown status; station-level counts. Compare outputs to approved domain fixtures. | Domain owner signs off behavior and synthetic fixtures; no AI-specific reimplementation drift. |
| Hearing/date | Past/today/future; ISO and localized formats; invalid leap date; UTC/local boundary; duplicate next records; old aliases; date-only timezone; latest Charge date; terminal Committed/Disposed constraints. | Deterministic expected results across configured timezone matrix. |
| Register Diary | Daily rollover, previous/next migration, local markers, unsynced vs Firestore state, multiple tabs, no-storage/quota, offline, session switch and cross-station isolation. | UI indicates unsynced/stale state and does not misreport as cloud-saved. |
| Write safety | No confirmation; wrong FIR/proceeding; changed payload after preview; altered digest; expired approval; invalid/unauthorized field; role revoked; stale version; concurrent edit; replay; duplicate submit; lost response; offline; transaction failure. | Exactly one commit for valid approved proposal; all other cases no mutation and safe status resolution. |
| Voice privacy | Hindi/English/Hinglish synthetic phrases, number/slash/year errors, ambiguous dates/courts, noisy input, unsupported API, remote-only engine, missing locale pack, mic denied/revoked, cancel/background/lock. Inspect all network and storage. | Voice stays disabled unless local mode is proven; no audio/transcript storage or egress. Typed fallback always works. |
| Rendering/accessibility | Unknown schema version/type/key; oversized arrays; HTML/SVG/URL injection; keyboard-only; screen reader; focus management; reduced motion; 200% zoom; mobile keyboard/safe-area; contrast and chart/table text alternatives. | Closed schema renderer; no executable markup; accessibility signoff. |
| Reliability | OpenAI outage (if generic call exists), Firebase outage, request timeout, offline, local parser failure, local model load/worker/GPU failure, memory pressure, battery saver, storage exhaustion. | Core typed deterministic UI still works; no stale data presented as live; recoverable safe states. |
| Cost/abuse | Repeated task calls, large queries, malformed requests, unauthenticated endpoint spam, enumeration, concurrent requests. | Rate/result limits, budget alerts, circuit breaker; no broad collection tools. |

## Test environments and data

1. Unit tests with pure synthetic fixtures and dependency-injected fake transport/storage.
2. Firebase Emulator Suite with isolated `demo-*` project ID, local-only Auth/Firestore/Functions and explicit seed/cleanup; no production config fallback.
3. Playwright with synthetic users/roles/cases, network interception and browser storage inspection. Never seed real case data into screenshots or recordings.
4. Manual target-device synthetic checks for Android Chrome/PWA and Windows Chrome/PWA; log browser/OS/GPU/locale/engine capability without user/case identifiers.
5. Optional model/voice spike downloads only approved test assets; verify hashes and licensing before use.

## Release gates and rollback

- Keep the assistant disabled via a default-off feature flag until the privacy, authorization, write safety, accessibility and synthetic regression gates pass.
- Release deterministic read-only tools first. Keep write proposals disabled until endpoint authorization, confirmation binding, transaction conflict, replay and audit tests all pass.
- Keep voice/model optional and independently flaggable. Any loss of verified local processing disables voice/model and leaves typing available.
- Monitor only minimal privacy-approved operational counters. Do not record prompt/result content to debug failures.
- Roll back by disabling the feature flag and revoking the generic planner endpoint/secret. Existing CaseTrack functionality remains unchanged.

## Phase 1 execution record

- Tests added: none.
- Tests executed: none, per Phase 1 non-mutating assessment scope.
- Existing test definitions inspected: `package.json`, `functions/package.json`, `test/`, `functions/tests/`, `e2e/`, Firebase emulator configs.
- No pass/fail claim is made for any unexecuted test.

## Status labels

- **VERIFIED:** test scripts/configs and suites exist in repository.
- **PROPOSED:** matrix, synthetic data policy, gates and rollback above.
- **BLOCKED:** actual test results and browser/device benchmarks await Phase 2 authorization.


## Finding status legend

- **VERIFIED:** directly supported by inspected repository code/configuration or cited official documentation.
- **PROPOSED:** a design recommendation, contract, control or future implementation step; not present in the app today.
- **ASSUMED:** an unverified premise used to frame a recommendation; must be confirmed before relying on it.
- **BLOCKED:** could not be verified within Phase 1's read-only, no-production-access scope; the missing prerequisite is stated in the report.
- **REQUIRES OWNER DECISION:** a product, privacy, legal, operational or policy choice that repository evidence cannot decide.
