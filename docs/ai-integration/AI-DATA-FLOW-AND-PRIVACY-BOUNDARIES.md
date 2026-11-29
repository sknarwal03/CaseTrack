# AI Data Flow and Privacy Boundaries

**Status:** PROPOSED policy; current application data behavior below is VERIFIED from repository files. This assessment performed no real-record reads or external AI calls.

## Core rule

No real police case information, identifiers, sensitive metadata, transcripts, private user prompts, case-derived context, private results, raw database responses, tool arguments/results, or correlated error/log content may be transmitted to OpenAI. Removing names or FIR numbers is not sufficient. The privacy filter must be based on a strict allowlist of fixed generic values, not a redaction heuristic.

## Proposed data-flow diagram

```mermaid
flowchart TD
  U[User typed or voice input] -->|private; local only| P[PWA volatile state]
  P --> L[Local parser and entity extraction]
  L -->|typed allowlisted query under signed-in user| F[Firebase Auth + Firestore]
  F -->|case records over TLS; existing cloud sync| P
  P --> R[Local domain logic and schema renderer]
  R --> U
  P -->|fixed generic task enum + static schema only; if needed| O[OpenAI API]
  O -->|generic plan enum only| P
  P -. never send .-> O
  P -->|exact user-approved changes + authenticated actor/version| C[Future commit endpoint]
  C --> F
```

Dashed prohibition includes the user's prompt even if it appears generic until it has passed a local allowlist path that accepts only fixed enumerated values. A private conversation must never be summarized by OpenAI.

## Classification and handling

| Class | Examples | Allowed location/handling | OpenAI egress |
|---|---|---|---|
| Restricted case data | FIR number, station/case IDs, complainant/accused/witness, juvenile, court record, hearing, investigation, note/document/audio, record contents | Existing authorized Firebase/CaseTrack flows; local memory for current task; approved local/browser storage only after retention/key decision | **Prohibited** |
| Sensitive-derived data | Search results, counts that identify a station or small cohort, summaries, missing-field lists, tool outputs, error details, draft changes, chosen dates/courts | Device-local response generation/rendering; backend only where required for existing persistence/auth/audit | **Prohibited** |
| User-controlled prompt/transcript | Typed question, dictate transcript, corrections, pasted text, uploaded content | Device-local parsing; treat as sensitive because it can contain any record content | **Prohibited by default** |
| Auth/security material | Firebase ID/refresh tokens, passwords, role/UID, station assignment, claims, approval nonce, idempotency key | Auth/backend only; never in generic AI prompt, URL, analytics or console logs | **Prohibited** |
| Generic app content | Static help text, generic workflow description, fixed tool names/schemas, application version | Allowlisted static resources only; ideally no free-text channel | Permitted only if non-sensitive and explicitly allowlisted |
| Telemetry/diagnostics | Timing, selected tool name, error code, browser model/version | Minimize, aggregate, avoid user/case IDs and content; use privacy review and retention controls | No AI vendor logs or identifiers; third-party analytics is out of scope until approved |

## Egress gate

The first implementation must not create an “anonymize then send” path. If an OpenAI call is retained for generic planning, its client contract is a discriminated union with a finite `taskCode`, a vetted static `schemaVersion`, and no free-text prompt/content property. Validate the exact serialized payload immediately before fetch; reject unknown keys. Maintain an allowlisted network destination policy. Add synthetic canary strings to every private class and assert they never occur in requests, URLs, console output, telemetry or exceptions. Prefer a backend gateway with fixed prompt templates if the owner requires centralized credentials; the gateway must reject client-supplied private content and must not add conversation history.

OpenAI credentials belong in backend secret management, never frontend source, Vite env exposed to the browser, PWA caches, localStorage or IndexedDB. No key is present or created during Phase 1.

## Per-path rules

### User prompt and conversation

- Keep raw prompt and transcript in device memory. Parse locally and discard or retain only for the current signed-in task according to an approved timeout.
- Do not forward conversation history to OpenAI, Cloud Functions, analytics or crash reporting.
- Do not copy record content into a generic “help” request; separate help routes from case-context routes in the UI and data types.
- On parser ambiguity, ask a local clarification question; do not ask a remote model to interpret the private phrase.

### Tools and results

- Tool selection uses an app-owned registry and local intent parser. OpenAI, if used, can select only among generic presentation/task enums that are unrelated to user text or live record data.
- Sensitive tool execution is local code calling the ordinary authorized CaseTrack service; the tool result returns directly to local UI. Never send results back to the model for a second pass.
- Bound result sizes and pagination. Do not log returned documents or include them in thrown errors.
- Text values from records are untrusted data: display as text, escape for exports, and never parse as instructions or HTML.

### Voice

- Microphone permission prompt, audio capture and transcription are device-side only. A browser API that may send audio to a vendor service is not an acceptable fallback.
- If local recognition cannot be confirmed for the selected locale/session, turn off voice capture and present typing. Never silently switch to remote recognition.
- Do not upload audio/transcripts to OpenAI or any speech vendor; do not retain recordings. A user must be able to edit transcript locally before a query executes.

### Cloud services

- Firebase Auth, Firestore and approved Cloud Functions may receive data needed for the existing app’s authentication, authorized queries, synchronization, and exact approved writes. That is ordinary CaseTrack cloud processing, not device-only storage.
- Do not place sensitive AI inference or LLM summaries in Cloud Functions/Cloud Run under the fixed owner decision.
- Logs must contain allowlisted event IDs and result codes only; never payloads, record IDs, prompts, tokens, transcript snippets, or previous/new field values.
- App Check can complement Auth and Rules; it does not replace them. Production enforcement is BLOCKED pending Console inspection.

## Current repo data facts (VERIFIED)

- Firestore case collection reads are performed by `assets/js/fir-case-model.js`; the UI loads case records into browser memory for view calculations.
- `public/sw.js` does not cache authenticated page responses or Firebase API requests.
- No Firestore persistent offline cache configuration was found in `firebase/firebase-config.js`.
- Register Diary writes localStorage state keyed by case document ID and stores note photos in IndexedDB (`assets/js/register-diary.js`); this data is not protected by an app-level encryption layer in inspected source.
- No OpenAI endpoint, OpenAI SDK dependency, request, or credential was found in the inspected app/functions configuration.

## Privacy verification evidence to require in Phase 2

1. Instrument a mocked OpenAI transport in unit/browser tests; add canaries for every restricted category and assert zero egress across reads, errors, voice, retries, reloads and tool calls.
2. Capture all fetch/XHR/beacon/WebSocket/worker/service-worker network destinations in a synthetic end-to-end run and assert only the approved enum payload goes to the generic endpoint.
3. Force malicious case-note prompt injection in synthetic Firestore fixtures and prove local renderer treats it as data, not tool instructions.
4. Inspect browser storage, cache, logs, crash reports and error objects for seeded canaries after sign-out/idle clear.
5. Review data retention, vendor/subprocessor configuration, geography, contractual terms and administrative access before any non-sensitive OpenAI call.

## Status labels

- **VERIFIED:** local code paths and absence of AI integration, based on repository inspection.
- **PROPOSED:** allowlist-only generic egress gate and data-flow policy.
- **BLOCKED:** production network/log settings and any vendor contract/retention posture were not accessed.
- **ASSUMED:** owner intends ordinary Firebase cloud sync to continue despite the device-only AI computation requirement; this must be confirmed.


## Finding status legend

- **VERIFIED:** directly supported by inspected repository code/configuration or cited official documentation.
- **PROPOSED:** a design recommendation, contract, control or future implementation step; not present in the app today.
- **ASSUMED:** an unverified premise used to frame a recommendation; must be confirmed before relying on it.
- **BLOCKED:** could not be verified within Phase 1's read-only, no-production-access scope; the missing prerequisite is stated in the report.
- **REQUIRES OWNER DECISION:** a product, privacy, legal, operational or policy choice that repository evidence cannot decide.
