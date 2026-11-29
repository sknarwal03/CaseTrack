# CaseTrack AI Integration — Phase 1 Executive Assessment

**Assessment date:** 2026-11-23  
**Scope:** Read-only architecture, privacy, security, feasibility, and documentation assessment.  
**Recommendation:** **NOT READY** for Phase 2.

## Executive summary

The repository is a Vite multi-page web application/PWA using browser JavaScript modules, Firebase Authentication, Cloud Firestore, and Firebase Cloud Functions (Node.js 22). The app already has distinct FIR Master and linked-proceeding concepts, station-scoped read rules, and server-side transactional FIR identity claims. Case views load authorized records into browser memory for local rendering and calculations. The service worker deliberately avoids caching authenticated pages and Firebase data requests; it caches the application shell and static assets.

There is no AI integration, OpenAI SDK, AI endpoint, local model runtime, speech pipeline, or AI tool authorization layer in the inspected repository. No real case records were read as part of this review. The source exposes a normal Firebase client configuration; this is not an OpenAI secret. No OpenAI credentials or network requests were created or used.

The fixed privacy boundary is technically compatible with a **local-first deterministic assistant**: recognize intent and entities on the device, run bounded existing-domain reads/calculations in the PWA, render private results locally, and never send their prompts, transcripts, results, errors, or metadata to OpenAI. OpenAI can be limited to explicitly allowlisted generic help/planning that contains no user-controlled or case-derived text. A generative local model is optional and cannot be assumed to run reliably on all target browsers.

“Device-only processing” does not make current Firestore records device-only: the existing product stores/synchronizes case records in Firebase. The code also stores register-diary status and freeform note/photo data in browser storage. The owner has not specified whether those existing cloud records may continue as plaintext cloud records, or whether AI conversation drafts and derived private results may persist locally. That distinction must be decided before implementation. Browser encryption can reduce at-rest exposure but cannot protect secrets from same-origin script execution, an unlocked/compromised device, or a compromised browser.

Private voice support is not reliable enough to be a required cross-platform feature today. Browser speech recognition can be remote by default; on-device recognition is a separate capability and not uniformly available. Chrome’s built-in foundation-model APIs are not supported on Android according to Chrome’s current platform guidance. Push-to-talk must therefore have a typed-command fallback, and recognition must be disabled unless the app can affirmatively establish local processing for that session.

## Verified current architecture

- **Frontend:** `vite.config.js` declares multiple HTML entry points. Main pages include login, dashboard, All Cases, FIR Register, FIR Index, FIR Status Map, PO Cases, Disposed Cases, Register Diary, Reports, Settings, administration, judge, and IO pages. `assets/js/shared-layout.js` injects shared navigation; page modules import domain logic.
- **PWA:** `public/manifest.webmanifest` sets standalone display and `/CaseTrack/` scope. `assets/js/pwa.js` registers `public/sw.js`. The worker caches the shell/static assets, does not cache authenticated page navigation, and explicitly skips Firebase API paths. It does not configure Firestore offline persistence.
- **Firebase:** `firebase/firebase-config.js` initializes Firebase Auth and Firestore. `firebase.json` selects `firestore.admin-panel.rules`, Functions source `functions`, Node.js 22, and local Auth/Firestore/Functions emulator ports. `.firebaserc` selects a default Firebase project. `scripts/assert-firebase-project.cjs` is a deploy guard. This review inspected repository configuration only; it did not query Firebase Console or verify deployed rules, identities, indexes, retention, logs, or resources.
- **Domain model:** `assets/js/fir-case-model.js` uses `firMasters`, `linkedCases`, legacy `cases`, and `firIdentityClaims`. An FIR Master can represent the parent identity; court records are separate top-level linked/legacy documents, not Firestore subcollections in the inspected model. See the detail in [AI-ARCHITECTURE-SPEC.md](AI-ARCHITECTURE-SPEC.md).
- **Authorization:** `firestore.admin-panel.rules` checks active user-role records and station ownership for `firMasters`, `linkedCases`, and `cases`; Master writes are denied to clients and are handled by the `saveFirMaster` callable. The rules do not establish that the deployed production rules equal this checked-in file. Privileged Admin SDK functions bypass Firestore Rules and need their own independent authorization review.
- **Local state:** Register Diary uses `localStorage` for case-keyed file statuses/date records and note text; it uses IndexedDB for note photos. Hearing date records are also transactionally persisted to Firestore. These stores are not encrypted by the application.

## Device-only feasibility verdict

**Feasible with conditions for sensitive computation; not established for every local model or speech feature.** A deterministic parser plus existing in-app Firestore/domain operations is the recommended Phase 2 baseline. Keep prompt text, transcripts, FIR identifiers, fetched records, summaries, error strings, and telemetry on the device. Do not send redacted or pseudonymous case content to OpenAI. OpenAI generic calls should be generated from fixed allowlisted templates and approved static schemas; any ambiguity or possible case-derived content must fail closed to local handling.

Cloud Firestore can remain the existing case system of record and synchronization service if that is the owner's accepted data posture. Firestore reads/writes still leave the device for normal app operation; that is distinct from AI inference and does not meet a strict “no sensitive data ever leaves this device” storage/transport requirement. See [DEVICE-ONLY-FEASIBILITY-REPORT.md](DEVICE-ONLY-FEASIBILITY-REPORT.md) and [AI-DATA-FLOW-AND-PRIVACY-BOUNDARIES.md](AI-DATA-FLOW-AND-PRIVACY-BOUNDARIES.md).

## Critical blockers before Phase 2

1. Decide whether “device-only” means AI computation only, or also local-only case storage with no Firestore sync. Current CaseTrack depends on Firebase for records and cross-device continuity.
2. Define an allowlist protocol for OpenAI. No raw user prompt, transcript, case-derived text, model-proposed arbitrary tool arguments, private result, or request-correlated identifier may reach that service.
3. Independently verify deployed Firestore Rules, production Cloud Functions authorization, role lifecycle, station isolation, App Check posture, allowed origins, logging/retention, and backend IAM. Repository files alone cannot prove deployed state.
4. Agree on the initial read-only scope and precisely define “upcoming hearing”, “missing field”, disposal/UCR behavior, date zone, and which user roles may use each tool.
5. Decide whether voice is excluded from Phase 2 or limited to opt-in, capability-checked local recognition plus typed fallback. Hindi/Hinglish/FIR-number accuracy has not been measured on synthetic data.
6. Adopt an auditable confirmation protocol and server-side commit endpoint for AI-assisted writes. Existing writes have multiple client and callable pathways; the proposed AI approval must not be a client-only guard.
7. Select supported minimum browser/device baselines and define performance, privacy, and security release gates.

## Acceptance criteria

| ID | Status | Evidence / document | Remaining issue and next action |
|---|---|---|---|
| AC-01 | PASS | Repository structure and page/domain modules inspected; [architecture spec](AI-ARCHITECTURE-SPEC.md) | None for repo-level map. |
| AC-02 | BLOCKED | Client Auth/Firestore config, `firebase.json`, and checked-in rules reviewed; [security model](AI-SECURITY-THREAT-MODEL.md) | Deployed rules, Firebase Console configuration, IAM, App Check, indexes and production logs were intentionally not accessed. Obtain authorized read-only production configuration review before Phase 2. |
| AC-03 | PASS | Proposed components, trust boundaries, and diagrams in [architecture spec](AI-ARCHITECTURE-SPEC.md) | Implement and validate in an isolated synthetic environment in Phase 2. |
| AC-04 | PASS | Browser/runtime/storage assessment in [device-only report](DEVICE-ONLY-FEASIBILITY-REPORT.md) | Choose the owner’s intended meaning of device-only storage/sync before build. |
| AC-05 | PASS | Explicit egress rules and data-flow diagram in [privacy boundaries](AI-DATA-FLOW-AND-PRIVACY-BOUNDARIES.md) | Add automated egress tests before any AI release. |
| AC-06 | PASS | Speech API privacy and platform limitations assessed in [voice report](AI-VOICE-ARCHITECTURE.md) | Real-device synthetic accuracy and offline checks remain future work. |
| AC-07 | PASS | Tool execution and authorization rules in [tool registry](AI-TOOL-REGISTRY.md) | Role-to-tool mapping requires owner/security approval. |
| AC-08 | PASS | Threat scenarios, controls, residual risks, verification and release gates in [threat model](AI-SECURITY-THREAT-MODEL.md) | Validate production controls before release. |
| AC-09 | PASS | Proposed read/write contract set in [tool registry](AI-TOOL-REGISTRY.md) | Schemas are proposals, not implementation authorization. |
| AC-10 | BLOCKED | Verified rules and uncertain business logic recorded in [decision/risk register](AI-DECISION-AND-RISK-REGISTER.md) | Disposal, status precedence, lower-court/session/JJB and legacy migration edge cases need domain-owner signoff plus synthetic fixtures. |
| AC-11 | PASS | Approval state machine and concurrency/replay protocol in [write protocol](AI-WRITE-CONFIRMATION-PROTOCOL.md) | Backend endpoint and persistence semantics require design review in Phase 2. |
| AC-12 | PASS | Prohibited/human-only action catalogue in [tool registry](AI-TOOL-REGISTRY.md) | Reconfirm role-specific exception policy before enabling any write proposal. |
| AC-13 | PASS | Desktop/mobile, generative UI and accessibility requirements in [UI/UX spec](AI-UI-UX-SPECIFICATION.md) | Validate with users and accessibility checks during Phase 2. |
| AC-14 | PASS | Voice paths and fallbacks in [voice report](AI-VOICE-ARCHITECTURE.md) | Language accuracy not yet measured; voice remains non-blocking. |
| AC-15 | PASS | Synthetic-only test matrix and release gates in [test plan](AI-TEST-AND-RELEASE-PLAN.md) | Execute only after Phase 2 is authorized. |
| AC-16 | PASS | Blockers, decisions, and dependencies in [risk register](AI-DECISION-AND-RISK-REGISTER.md) | Owner must resolve the listed storage/privacy decisions. |

## Required documents

1. [Executive assessment](PHASE-1-EXECUTIVE-ASSESSMENT.md)
2. [Architecture specification](AI-ARCHITECTURE-SPEC.md)
3. [Device-only feasibility report](DEVICE-ONLY-FEASIBILITY-REPORT.md)
4. [Data flow and privacy boundaries](AI-DATA-FLOW-AND-PRIVACY-BOUNDARIES.md)
5. [AI tool registry](AI-TOOL-REGISTRY.md)
6. [Write confirmation protocol](AI-WRITE-CONFIRMATION-PROTOCOL.md)
7. [Voice architecture](AI-VOICE-ARCHITECTURE.md)
8. [UI/UX specification](AI-UI-UX-SPECIFICATION.md)
9. [Security threat model](AI-SECURITY-THREAT-MODEL.md)
10. [Test and release plan](AI-TEST-AND-RELEASE-PLAN.md)
11. [Implementation roadmap](AI-IMPLEMENTATION-ROADMAP.md)
12. [Decision and risk register](AI-DECISION-AND-RISK-REGISTER.md)

## Phase 2 readiness

**NOT READY.** Assessment and design work are complete, but production security posture is unverified, owner decisions about device-only storage/sync and generic OpenAI egress remain open, and business-rule ambiguities need resolution. Phase 2 has not started and requires separate explicit authorization.

## Scope and change record

- **Application source code changed for this assessment:** No. At assessment start, the working tree already showed modifications in `assets/css/fir-register.css` and `assets/js/fir-register.js`; those existing edits were not changed as part of this documentation task.
- **Firebase data/documents changed:** No; no real case data or remote Firebase state was accessed.
- **Firebase rules/configuration changed:** No.
- **Dependencies installed/upgraded:** No.
- **Tests run:** No. Existing test definitions were read only; unexecuted tests are not claimed to pass.
- **Deployment/production resources:** None created or deployed.
- **OpenAI/other external AI requests with real case data:** None.
- **Commit/push:** None.
- **Phase 2:** Not started.


## Finding status legend

- **VERIFIED:** directly supported by inspected repository code/configuration or cited official documentation.
- **PROPOSED:** a design recommendation, contract, control or future implementation step; not present in the app today.
- **ASSUMED:** an unverified premise used to frame a recommendation; must be confirmed before relying on it.
- **BLOCKED:** could not be verified within Phase 1's read-only, no-production-access scope; the missing prerequisite is stated in the report.
- **REQUIRES OWNER DECISION:** a product, privacy, legal, operational or policy choice that repository evidence cannot decide.
