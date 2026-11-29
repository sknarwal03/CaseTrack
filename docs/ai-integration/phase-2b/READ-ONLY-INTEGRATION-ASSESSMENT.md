# Phase 2B Read-Only Integration Assessment

**Assessment date:** 2026-11-24  
**Scope:** Read-only repository review and Firebase configuration/security metadata. No document data was queried, and no deployed resource was changed.

## Executive result

**NOT READY** to enable real FIR tools. The default deployed Firestore database currently has an active Rules release allowing any authenticated user to read and write any document. This contradicts the stricter station/role checks in the checked-in Rules file. The Phase 2A email gate is only a browser visibility check, not data authorization. The deployed project IAM also gives the default Compute Engine service account `roles/editor`. These are blocking findings.

The isolated Phase 2A prototype itself is small and local-only in the synthetic test path. Its parser/controller make no Firebase or AI calls; the OpenAI adapter is disabled. However, egress testing used only the development synthetic bypass, not the Firebase Auth owner-gate branch. The source imports Firebase configuration only for that branch, and live Auth is configured for email sign-in. No real case tool exists.

## Phase 2A source verification

| Area | Result | Source evidence and differences from Phase 2A reports |
|---|---|---|
| UI isolation | PASS | `pages/ai-assistant-prototype.html` loads local CSS and only `components/ai-assistant-prototype/bootstrap.js`; no CaseTrack page controllers or case modules are imported. Vite adds a separate page entry. |
| Conversation controller | PASS | `conversation-controller.js` is in-memory and has no network/storage dependency. It retains raw `userText` and responses in a JS array until clear/reload. “Clear” removes references/UI but is not a secure memory wipe. |
| Intent parser | PASS | `intent-parser.js` accepts fixed generic phrases. Every other phrase returns a constant unsupported intent without putting the input in the parsed intent. The original text is still kept in the local turn and displayed in the page. |
| Tool registry | PARTIAL | Four generic synthetic entries, no case tools or writes. It is a frozen JavaScript object with a JSDoc typedef, not a compile-time TypeScript or runtime schema-validated registry. |
| OpenAI adapter | PASS | `generic-openai-adapter.js` is `enabled: false`, always rejects `request`, has no SDK/key/URL/fetch. The static payload validator is not called by the conversation flow. |
| Owner gate | FAIL for security authorization | `owner-access.js` compares Firebase Auth email to a build-time `VITE_CASETRACK_AI_PROTOTYPE_OWNER_EMAIL`. This is client-side only; the email is bundled, the check can be bypassed by changing client code, and it uses email rather than a stable Firebase UID. Suitable only for a no-data prototype. |
| Dev bypass | PASS for synthetic-only test use; not an access control | `?syntheticDemo=1` bypasses auth when `import.meta.env.DEV`. The browser tests use this branch; production builds do not use the bypass. |
| Egress guard | PARTIAL | Playwright blocks every non-local origin before navigation, and the tested generic/unknown prompt flows observed none. Both UI tests use `syntheticDemo=1`, so they bypass Firebase Auth. This does not verify owner-auth initialization, Firebase network requests, a future Firestore tool, error paths, or cold-offline boot. |
| Offline | PARTIAL | A browser test toggles offline after page load and verifies the banner plus local generic interaction. It does not test reopening/reloading the route offline or the owner-auth branch offline. |
| Error state | PARTIAL | Source has a generic error banner and catch path. No test intentionally triggers the error state. |

## Firebase evidence summary

Read-only Firebase CLI/API inspection was possible for project metadata, deployed Firestore Rules releases, project IAM policy, Auth project configuration, App Check service configuration, and Functions inventory. The results and evidence limits are recorded in [Firebase Security Verification](FIREBASE-SECURITY-VERIFICATION.md).

The deployed default Rules release (`projects/casetrack-97a4e/releases/cloud.firestore`, created 2026-09-13) says `allow read, write: if request.auth != null` for `/{document=**}`. The separate `restore-check-20261020` database has deny-all Rules. The checked-in `firebase.json` selects `firestore.admin-panel.rules`, which contains role and station checks; that source is not the active default database Rules release.

Live Functions inventory returned eight active functions; checked-in `functions/index.js` and its exports define ten. The inventory mismatch is evidence that local and deployed Functions do not fully match; no deployed source archive was downloaded. No AI read endpoint is present in the live inventory.

## Readiness outcome

The current state is **NOT READY**. See [Phase 2B Readiness Gate](PHASE-2B-READINESS-GATE.md) for PASS/FAIL/BLOCKED evidence and [Read-Only Tool Contracts](READ-ONLY-TOOL-CONTRACTS.md) for proposed interfaces only. No tool is connected to Firestore.

## Security handling note

A read-only Firebase CLI `login:list --json` invocation unexpectedly printed OAuth credential material in its tool output. No credential value is reproduced in these documents. Treat that CLI session as exposed: revoke the Firebase CLI authorization and reauthenticate before further CLI work. The session was not revoked in this assessment.
