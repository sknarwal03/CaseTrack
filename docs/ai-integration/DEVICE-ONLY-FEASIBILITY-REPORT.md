# Device-Only Sensitive Processing Feasibility

**Verdict:** **CONDITIONALLY FEASIBLE for computation in the existing PWA; not proven for a universal local model or voice implementation.** Device-only storage is a different and currently unmet requirement.

## Meaning of “device-only”

| Property | What it means | Current CaseTrack state | Assessment |
|---|---|---|---|
| A. Device-only sensitive computation | Parse sensitive intent, select records, interpret results and compose private answers locally. No case payload to OpenAI. | No AI exists today. Case data is fetched from Firestore into browser memory and existing calculations/rendering run client-side. | **Feasible** for deterministic tools; local LLM is optional and hardware-dependent. |
| B. Device-only sensitive storage | Case records, prompts, results and voice transcripts never persist to server/cloud; local cache is protected. | Firestore is the existing records system; Register Diary also stores case-keyed state and notes/photos in localStorage/IndexedDB without app-layer encryption. | **Not current behavior.** Requires a materially different data-storage and recovery decision. |
| C. Cloud synchronization | Records are transmitted/stored in Firebase for multi-device continuity. Encryption in transit/at rest does not make processing local or end-to-end encrypted. | Firestore client and Auth are initialized; case modules use Firestore; offline persistence not configured. | **Verified existing product dependency.** Retain only if owner confirms this is allowed under the selected boundary. |
| D. Cloud authorization/metadata | Cloud validates user/station access and maintains authorized records/audit metadata without sensitive inference. | Rules and callable Functions enforce some authorization; actual deployed state not inspected. | **Feasible in principle**, with server-side controls and data minimization. Metadata can itself be sensitive. |
| E. OpenAI generic inference | OpenAI receives only allowlisted generic instructions/schema, never case data or user content that might encode it. | No OpenAI integration present. | **Feasible with a strict fixed-template allowlist**, but omitting OpenAI for private conversations is safer and simpler. |

Firestore web offline persistence is disabled by default and current code does not enable it. This reduces intentionally persistent Firestore cache, but does not prove that data are absent from browser memory, OS swap, devtools, browser internals, screenshots, exports, or other local stores. Firebase documentation also cautions that persistent cache is not automatically cleared between sessions and should be considered carefully for sensitive data. [Firebase offline access documentation](https://firebase.google.com/docs/firestore/manage-data/enable-offline)

## Feasibility matrix

| Capability | PWA feasibility | Constraints / conclusion |
|---|---|---|
| Sensitive request intent recognition | High using deterministic phrase/slot parsers | Parser is a convenience layer only. Ambiguous or low-confidence requests require clarification locally; never ask OpenAI to disambiguate a prompt containing case details. |
| FIR identifier recognition | High for typed input; medium for voice | Use local regex/tokenization plus user confirmation. IDs must not be sent to a model for “understanding”. Support local aliases only if synthetic evaluation shows reliable parsing. |
| Local entity extraction | Medium–high for dates/status/court/field labels with rules | Hindi/Hinglish ambiguity and varying date formats require evaluation. Treat notes/documents as untrusted. Use known dictionaries and explicit confirmation. |
| Authorized local tool execution | High | “Local” here means code runs in PWA while Firestore may still be queried over the network. Reuse existing model and Firestore Security Rules, enforce query limits, and never let a model create collection paths or predicates. |
| Private rendering without model access | High | Return typed data to an allowlisted UI renderer. No model summarization of private records; static/local deterministic templates can present summaries. |
| Local conversation context | High for session memory | Keep in memory only by default; clear on sign-out/lock/timeout. If persistence is requested, define encrypted storage, retention and export/delete behavior first. |
| On-device small language model | Medium on selected devices; low as universal guarantee | WebGPU/WASM can enable local inference but availability, RAM, model footprint, language quality, download integrity, battery and thermal behavior vary. Feature-detect, budget, benchmark and keep a fully functional deterministic fallback. |
| Device-local speech recognition | Low–medium across supported targets | Web Speech recognition may use a remote service by default. New on-device options are browser/version/locale dependent. Do not enable unless actual local-processing mode and language pack availability are positively verified. |
| Local text-to-speech | Medium | `speechSynthesis` availability is broad but voices, languages, offline capability and data handling depend on OS/browser. TTS must not block the typed UI. |
| Secure local caching | Medium for risk reduction, not absolute secrecy | IndexedDB/WebCrypto can encrypt data at rest, but an origin-level script/XSS can use keys while app is unlocked. Browser-managed storage may be evicted; device lock, short retention and no sensitive cache by default remain necessary. |
| Offline behavior | Limited with current app | Static shell works through SW; authenticated pages and Firestore API are network-first/not cached. Current Firebase web persistence is not enabled. Offline private AI can answer only from intentionally stored local records; no stale/missing result may masquerade as current. |
| Cross-device Firestore sync | High technically | Conflicts with a strict “data never leaves device” interpretation. Compatible with device-only *inference* if cloud sync is expressly allowed and sensitive records never go to OpenAI. |
| Device resources | Variable | Large model downloads and GPU compute impact data use, startup time, RAM, battery and heat. No target fleet specifications or measurements were available. |

## Platform assessment

| Target | Deterministic local parser/tools | On-device model | On-device speech | Release stance |
|---|---|---|---|---|
| Android Chrome browser | Suitable for parsing and UI; Firebase network access requires connectivity. | Do not assume Chrome built-in foundation-model APIs; Chrome for Android is excluded by current Chrome for Developers guidance. Custom WASM/WebGPU runtime remains device-dependent. | Web Speech API presence does not prove local recognition. Use only an affirmative capability check and synthetic device validation; otherwise type. | Support typed commands first; voice/model optional and feature-gated. |
| Installed Android PWA | Same Chromium engine capability as browser; installation improves launch experience, not model/speech guarantees. | Same constraints as Android Chrome. PWA install does not grant native model or speech engine. | Same privacy caveat. | Same as Android Chrome; no special guarantee from installation. |
| Desktop Chrome | Strong baseline for deterministic parser and PWA. | Chrome built-in APIs may be available on qualifying desktop configurations, but are not universal or interchangeable with OpenAI. Custom WebGPU/WASM remains feature/device-specific. | Do not assume remote recognition is private. | Optional local model only after capability checks; typed default. |
| Windows desktop PWA | Same web runtime constraints as desktop browser. | WebGPU is available on supported browser/GPU/driver combinations, not a guarantee for every Windows device. | Browser speech backend and locales vary. | Treat as desktop Chrome; support fallback. |
| Other supported browsers (Edge, Firefox, Safari) | Deterministic JS path is the broad compatibility target. | Avoid browser-specific built-in AI APIs; custom runtime may or may not have WebGPU, WASM-SIMD/threading or suitable memory. | Speech APIs vary; no universal private recognition contract. | Core experience must work without model or speech. |

Chrome’s built-in AI guide lists OS/device prerequisites and states that foundation-model APIs are not yet supported on Chrome for Android/iOS; therefore this cannot be the cross-platform base. [Chrome for Developers: Get started with built-in AI](https://developer.chrome.com/docs/ai/get-started)

The Web Speech API documentation describes on-device recognition as an explicit mode/capability; ordinary `SpeechRecognition` must not be assumed local. Compatibility data distinguish support for recognition from support for on-device availability options, including a current lack of `available()` support on Chrome Android. [MDN: Using the Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API) · [MDN browser compatibility data](https://github.com/mdn/browser-compat-data/blob/main/api/SpeechRecognition.json)

WebGPU is available only in secure contexts and depends on browser, OS, GPU and driver support. Treat it as an accelerator that may be missing, not as a prerequisite for core work. [MDN: WebGPU API](https://developer.mozilla.org/en-US/docs/Web/API/WebGPU_API)

## Storage and encryption assessment

- The inspected PWA service worker caches static app assets and a login shell, not authenticated app pages or Firebase API results (`public/sw.js`).
- Firestore SDK persistence is not configured in `firebase/firebase-config.js`; default web cache is memory cache unless explicitly changed. Confirm deployed bundle/config before release.
- `assets/js/register-diary.js` persists case-keyed file/date status and note text in localStorage; photos are kept in an IndexedDB store. This data is not encrypted by app code.
- Browser localStorage and IndexedDB are same-origin, script-readable stores. Do not store Firebase credentials, private prompts or long-lived AI secrets there.
- Web Crypto and IndexedDB can support at-rest encryption and non-exportable keys, but origin code must be able to invoke a key while unlocked. A compromised same-origin script/device can retrieve plaintext or misuse keys. Encryption therefore mitigates data-at-rest risks but does not provide protection against a compromised browser/session.
- Browser quotas and eviction vary. Critical unsynced drafts must not be silently lost; handle quota errors, display save state and provide a controlled export/recovery path. [MDN: storage quotas and eviction](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria) · [MDN: SubtleCrypto](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto)

## Recommended implementation posture (PROPOSED)

1. Make the AI panel usable with no local model and no speech support.
2. Parse only a bounded command grammar locally; ask the user for the FIR/station/date when needed.
3. Call existing domain code/Firestore through user-authorized typed adapters. Display source freshness and offline/stale state.
4. Keep results and chat history in volatile memory; clear on sign-out and idle timeout. Do not enable a Firestore cache for AI without an owner-approved retention decision.
5. Permit generic OpenAI use only for pre-approved static application help, or omit it. A user text field cannot be passed directly to OpenAI merely because the current UI labels it “generic”.
6. Introduce voice only behind tested local recognition. Display a visible recording indicator, edit transcript locally, require confirmation for identifiers/dates, never retain audio, and default to typed entry when location/privacy cannot be established.

## Findings status

- **VERIFIED:** app initializes Auth/Firestore; the case model fetches Firestore records; service worker exclusions; no Firestore persistence config found; current diary browser storage use.
- **PROPOSED:** deterministic-first runtime, local-only chat session, optional capability-gated model/voice, no private OpenAI inference.
- **BLOCKED:** production cache/runtime policy; actual supported device fleet; real-device performance/accuracy; approved storage meaning of device-only; model licensing/offline distributions.
- **ASSUMED:** TLS/network trust and Firebase cloud storage continue as ordinary CaseTrack functionality only if owner confirms.


## Finding status legend

- **VERIFIED:** directly supported by inspected repository code/configuration or cited official documentation.
- **PROPOSED:** a design recommendation, contract, control or future implementation step; not present in the app today.
- **ASSUMED:** an unverified premise used to frame a recommendation; must be confirmed before relying on it.
- **BLOCKED:** could not be verified within Phase 1's read-only, no-production-access scope; the missing prerequisite is stated in the report.
- **REQUIRES OWNER DECISION:** a product, privacy, legal, operational or policy choice that repository evidence cannot decide.
