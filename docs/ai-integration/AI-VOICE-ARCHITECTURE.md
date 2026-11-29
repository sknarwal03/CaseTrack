# Privacy-Preserving Voice Architecture

**Status:** PROPOSED. No microphone, speech recognition, speech synthesis or AI voice feature exists in the inspected CaseTrack app.

## Verdict

Voice is a **conditional optional input method**, not a Phase 2 dependency. Browser speech APIs do not guarantee that recognition occurs on-device; browser recognition can use a remote service. Enable speech only when the current browser affirmatively supports an on-device mode for the selected locale and that mode is successfully activated. If the guarantee cannot be established, voice controls must be unavailable and typed input remains fully supported. No audio/transcript may be sent to OpenAI.

MDN documents on-device speech recognition as a distinct capability. Current compatibility data show some support differences between `SpeechRecognition` itself and newer availability/on-device options; Chrome Android does not expose every on-device availability method. Therefore API presence alone is not proof of privacy. [MDN Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API) · [SpeechRecognition compatibility data](https://github.com/mdn/browser-compat-data/blob/main/api/SpeechRecognition.json)

## Proposed pipeline

1. User taps and holds **Push to Talk**. A persistent live indicator shows microphone active; releasing stops capture.
2. PWA checks secure context, permission, API support, local processing mode, locale pack availability and capability status. If any check fails, explain the limitation and keep typed input enabled.
3. Recognition runs locally only. Audio remains in device memory and is discarded immediately after recognition/cancel. No upload, recording archive, transcript analytics or background listening.
4. Transcript appears in an editable local text field. FIR numbers, dates, court labels and command are highlighted for review. Confidence and ambiguity indicators are shown without hiding uncertainty.
5. User edits the transcript and confirms the selected FIR/date/court before a private read or any write draft. Voice never confirms/commits a mutation by itself.
6. Local deterministic parser extracts intent/slots; low-confidence or multiple-match cases ask typed/local clarification. No OpenAI call is used to interpret sensitive speech.
7. Optional local TTS reads a result only after the user requests it; it reads the same private UI result and has a stop control. Core output remains visible text.

## Language and domain assessment

| Input challenge | Risk | Required design/test |
|---|---|---|
| Hindi speech | Locale-specific models and offline packs vary across browser/OS. | Detect the actual Hindi locale capability; synthetic Hindi commands across devices; show editable transcript; typed fallback. |
| English speech | Common words can be misheard in noisy rooms; proper names remain uncertain. | Editable transcript and confirmation of command and selected FIR. |
| Hinglish | Code-switching, transliterated names/numbers and mixed grammar may be poorly recognized. | Do not promise support without measured synthetic corpus; prefer typed correction; clarify locally. |
| FIR number | Digits, slash, year and station may be confused. | Parse digits locally, render normalized candidate; ask user to select/confirm full display identity before query. Never execute a low-confidence match. |
| Date | Relative phrases (“next Monday”), numeric locale ambiguity and local timezone can change meaning. | Convert locally using explicit app timezone and show exact calendar date for confirmation. Avoid relative-date commit without confirmation. |
| Court/judge | Similar names/designations; names may be restricted case data. | Match against authorized local choices only; show full choice list in UI; require explicit selection. |
| Background noise / multiple speakers | Incorrect or unintended query, potential privacy exposure. | Push-to-talk, immediate cancel, transcript review, visible listening state and no automatic execution. |

## Compatibility and alternatives

- **Web Speech recognition:** potentially remote unless on-device processing is explicitly requested and available. Do not treat `SpeechRecognition` feature detection as a privacy proof.
- **Device speech engine/native OS:** may offer local recognition, but language packs, offline behavior and the exact app/browser integration vary. A native Android companion could use native speech APIs, but that is a separate platform decision and does not cover desktop.
- **Custom local ASR model:** WebAssembly/WebGPU inference is technically possible but has model size, download integrity, RAM, battery, thermal and Hindi/Hinglish quality costs. No target device list or model benchmark exists; feasibility is BLOCKED pending a synthetic prototype.
- **Speech synthesis:** browser `speechSynthesis` availability does not guarantee a local voice or consistent pronunciation. Use only local OS voices with no cloud dependency when that can be verified; otherwise omit TTS.
- **Fallback:** typed command is the reliable privacy-preserving baseline on Android Chrome, installed Android PWA, desktop Chrome and Windows PWA.

Chrome's current built-in AI guidance excludes Android foundation-model APIs, so a Chrome built-in model cannot be assumed for Hindi/Hinglish speech understanding on mobile. [Chrome for Developers](https://developer.chrome.com/docs/ai/get-started)

## Permission and retention requirements

- Request microphone permission only after an explicit tap; never request it at app boot.
- Display active recording state, locale, local-engine state, elapsed time and stop/cancel control.
- Keep raw audio only in volatile memory; do not persist blobs, recording files or raw transcripts. Keep an edited transcript only for the active task unless retention is separately approved.
- Clear transcript and recognized entities on sign-out, idle timeout, cancel and app backgrounding/lock.
- If a platform cannot provide verified local recognition, do not silently use a cloud recognizer. Document the blocked capability and switch to typing.

## Synthetic test matrix

Hindi, English and Hinglish; numeric/slash FIR formats; wrong digit, wrong year and correction; ambiguous date; overlapping courts; local pack absent; offline; mic denied; browser unsupported; speech engine remote-only; permission revoked mid-session; noise; interruption/backgrounding; app lock; user cancel; battery saver; transcript redaction canary; assert zero network egress and zero persisted audio/transcript.

## Status labels

- **VERIFIED:** no voice path exists in repository; target platforms are browser/PWA.
- **PROPOSED:** push-to-talk, confirmed local recognition only, editable transcript, no audio retention and typed fallback.
- **BLOCKED:** actual browser/device/locale local-ASR availability and Hindi/Hinglish accuracy are not known without on-device synthetic testing.


## Finding status legend

- **VERIFIED:** directly supported by inspected repository code/configuration or cited official documentation.
- **PROPOSED:** a design recommendation, contract, control or future implementation step; not present in the app today.
- **ASSUMED:** an unverified premise used to frame a recommendation; must be confirmed before relying on it.
- **BLOCKED:** could not be verified within Phase 1's read-only, no-production-access scope; the missing prerequisite is stated in the report.
- **REQUIRES OWNER DECISION:** a product, privacy, legal, operational or policy choice that repository evidence cannot decide.
