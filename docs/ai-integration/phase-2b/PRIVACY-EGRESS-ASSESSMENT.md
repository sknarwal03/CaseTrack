# Privacy and Egress Assessment

## Phase 2A prototype

### External services and third-party code

`pages/ai-assistant-prototype.html` links local `shared.css` and `ai-assistant-prototype.css` and imports only its local bootstrap module. It does not load the shared CaseTrack layout/controller, an analytics tag, a third-party script, OpenAI SDK, Sentry, or an error-reporting SDK. Source search found no telemetry calls, `sendBeacon`, browser storage, or external URL in the prototype component/CSS files.

The local unit test stubs `globalThis.fetch`, calls the disabled adapter, and observes zero calls. The browser test installs an external-origin blocking route before page navigation and observes zero non-local requests in two flows. These tests use `?syntheticDemo=1`; they do not exercise Firebase Auth owner-check networking. The owner gate dynamically imports `owner-access.js`, which imports `firebase/firebase-config.js`; this initializes Firebase Auth and a Firestore client but contains no Firestore read in the owner gate. Live Firebase Auth traffic is therefore outside the browser egress test. Firebase Auth/Firestore are approved existing service destinations only for their declared product uses; an AI prompt/case record must not be placed in those requests unless that is a separate approved case-data operation.

The default Vite dev config includes a proxy route to deployed CaseTrack Cloud Functions under `/__production-functions`. Prototype source does not call that route, and the browser test found no external call. Treat this existing proxy as a potential destination: future assistant code must not route prompts or tool data through it.

### Sensitive data boundaries

- The parser turns unsupported input into a constant `local-private` classification, but the controller still stores and renders the raw typed message in tab memory. It is local in this prototype; it is not redacted before display.
- The OpenAI adapter is permanently disabled and rejects all requests. The static planner validator allows only exact `taskCode` and `schemaVersion` keys, but is not connected to user conversation. No prompt, transcript, FIR ID, record, or tool result is sent to OpenAI.
- No localStorage/sessionStorage/IndexedDB is used by the prototype. It clears the JS array and message DOM on clear; page reload clears memory. Secure memory zeroization is not guaranteed.
- The `.env.local` owner email is a build-time `VITE_` variable and is visible in client bundle output. It is an identifier, not a secret; its presence cannot enforce owner-only authorization.

## Existing CaseTrack privacy risks relevant to future tools

- `assets/js/register-diary.js` stores diary markers/statuses in localStorage (`register-diary-file-statuses`) and note/photo material in IndexedDB (`caseTrackDiaryNotes`). `disposed-cases.js` can read localStorage as a fallback. These browser stores are not encrypted by application code and may persist after sign-out or on shared devices. The assistant must not silently read or duplicate them.
- Existing app pages use `console.error` for some load failures; current Phase 2A assistant catches local errors and shows generic text. Existing Functions log generic error codes/stages in several handlers; Cloud Logging access/retention is unverified. Do not log private payloads or attach record objects to error reports.
- No global `localStorage`/IndexedDB persistence setting for Firestore was identified in Firebase client setup; broader browser/service-worker behavior was not exhaustively audited here. Future code must test Firestore cache policy and sign-out behavior.

## Egress findings by destination

| Destination | Phase 2A evidence | Readiness status |
|---|---|---|
| OpenAI | No SDK/key/URL/fetch. Adapter disabled and unit-tested. | PASS for current prototype; any future generic call needs separate allowlist and egress tests. |
| Generic assistant adapter | Not reachable from conversation; rejects any request. Validator rejects extra text fields. | PASS for current prototype. |
| External telemetry/error reporting | No prototype calls or libraries found; no errors forwarded. | PASS for prototype source; full hosting and Cloud Logging configuration not inspected. |
| Third-party scripts/assets | Prototype HTML points to local CSS/module only. | PASS for page source; hosting CSP/headers blocked from review. |
| Firebase Auth | Used on normal configured owner-gate path; unit tests do not execute it. | BLOCKED for observed network behavior; expected destination is Firebase Auth only. |
| Firestore/Functions | No prototype tool call exists. Existing app uses these services for records. Vite has a production Functions proxy route, unused by prototype. | PASS for no calls in synthetic demo; BLOCKED for future actual tools and broader route egress. |
| Other network destinations | Playwright guard blocked all external destinations during tested synthetic flows. | PASS for those flows only, not an exhaustive production network audit. |

## Required privacy controls before integration

1. Replace email-only UI gating with server-enforced stable UID + active role/station authorization; keep Firestore Rules authoritative.
2. Explicitly define outbound allowlist: Firebase/Auth/Firestore for product data only; no case content to generic AI, telemetry, error service, URL, or logs.
3. Add request-body canaries and deny-by-default egress tests for prompts, identifiers, records, results, exceptions, retries and offline paths. Exercise the non-demo owner gate with synthetic credentials/emulator.
4. Keep private conversation and results volatile; clear on sign-out/close/idle per owner-approved retention rule. Never persist AI history by default.
5. Audit hosting CSP, remote scripts, service worker caches, browser storage, Cloud Logging IAM/retention, API key restrictions and any extensions/plugins before release.

The evidence supports a safe synthetic Phase 2A demo, not a guarantee that production users/data cannot egress through future or unrelated app code.
