# Proposed AI Tool Registry

**Status:** PROPOSED contracts only. Nothing in this registry is implemented or authorized for production. The model never receives a Firestore client, arbitrary path, query language, Admin SDK, or unrestricted read/write tool.

## Common contract and policy

The PWA parses sensitive requests locally and invokes an app-owned typed adapter with the authenticated session. Every read runs through existing CaseTrack access context and Rules; backend authorization remains authoritative. Use finite inputs, explicit year/station bounds, result caps, pagination, and stable error codes. The user-facing renderer receives known JSON structures only. Never place record text or errors in OpenAI calls/logs.

All read tools are **device-local orchestration of approved CaseTrack reads**: data may travel to/from existing Firebase as ordinary product data, then remain on the device. They are not generic OpenAI tools. Auth is the active Firebase user; actor/role is obtained from verified session/access context, not model arguments. Each tool must re-check authorization for the specific station/FIR. Audit locally only minimal event code, actor reference and outcome if approved; do not log content.

All write tools are **human-approved, server-committed operations**. Preparation produces a draft; no model or client-side tool performs a mutation. Every commit must reauthenticate/authorize, validate again, bind approval to a canonical payload hash and expected version, and be idempotent. See [AI-WRITE-CONFIRMATION-PROTOCOL.md](AI-WRITE-CONFIRMATION-PROTOCOL.md).

### Standard privacy/error/result behavior

- **Schema:** reject unknown keys, invalid types, missing required values, overlong strings, unbounded arrays and invalid IDs. Text is treated as untrusted display data.
- **Access:** derive UID, role and station assignment from trusted Firebase Auth/server role lookup; never accept those as tool-authoritative parameters.
- **Errors:** return fixed `code`, `retryable`, `actionRequired`; never echo prompt, query, record, token, stack, path or field values.
- **Audit:** proposed records contain tool code, actor UID/reference, target opaque document ID where required, event state, payload hash, timestamp, request/idempotency ID, decision and reason code. Sensitive field values stay out of logs.
- **Limits:** paginated bounded reads; cap at 100 records per page by default (owner/security may lower); explicit date/year filter for potentially broad tools; export requires preview and record count. These are proposed defaults.
- **Testing:** synthetic data only; test station boundary, revoked session, malformed schema, injection strings, max bounds, errors without leaks and retries.

## Proposed read tools

| Tool | Purpose; input → output | Class / execution | Special validation, risk and synthetic tests |
|---|---|---|---|
| `searchFIR` | Find FIR summaries. `{queryText, year?, stationId?, pageToken?, pageSize?}` → `{items:[{firRef, firNoDisplay, year, stationLabel, status}], nextPageToken}`. `queryText` is private and stays local. | Device-local typed query; Firestore reads only in user's allowed station scope. | Normalize query locally; never send query to OpenAI; station ID must be authorized; caps/pagination. Test identifier punctuation, duplicate legacy keys, no cross-station result, prompt injection in names, empty/oversized result. |
| `getFIRDetails` | Retrieve one selected FIR. `{firRef}` → `{master, proceedings[], sourceVersion}`. | Device-local, authorized Firebase read. | Resolve `firRef` only through existing model; verify station access; limit fields to approved schema. Test unknown/legacy/master IDs, revoked access, multiple linked cases, unlinked result. |
| `getLinkedCases` | List parent FIR's linked court/UCR records. `{firRef, includeUcr?, pageToken?}` → `{proceedings[], nextPageToken}`. | Device-local. | Verify parent/child station ownership and `firMasterId`; do not infer missing link. Test mixed linked/legacy, UCR, orphaned child, cross-station. |
| `getUpcomingHearings` | List authorized future hearing rows. `{fromDate, toDate, stationId?, courtType?, pageToken?}` → `{items:[{firRef, proceedingRef, date, stage, courtLabel}], nextPageToken}`. | Device-local; authorized Firestore data and deterministic date logic. | Max window proposed 90 days; normalize date timezone explicitly; exclude disposed/committed/UI/UCR according to approved definition. Test boundary dates, bad dates, timezone, duplicate records and status filters. |
| `getRegisterDiary` | Read diary entries for one date. `{date, stationId?, courtType?}` → `{date, sessions[], items[], storageFreshness}`. | Device-local; combines authorized case reads and any existing local diary markers. | Mark local-only markers as device-specific and unsynced; do not claim cross-device completeness. Test offline/stale/cache missing, correct court grouping, date rollover and no-other-station. |
| `getPOCases` | List accused marked PO. `{status?, year?, stationId?, pageToken?}` → `{items:[{firRef, proceedingRef, accusedRefs[], poDates[], category}], nextPageToken}`. | Device-local authorized reads. | Verify accused-level association, do not flatten identities into generic model prompt. Test multiple accused, PO date missing, disposed transition and station boundary. |
| `getDisposedCases` | List proceedings with approved disposal record. `{fromDate?, toDate?, year?, stationId?, pageToken?}` → `{items:[{firRef, proceedingRef, decisionDate, disposalType, judgementLabel}], nextPageToken}`. | Device-local authorized reads. | Owner must define disposal date/source precedence and UCR vs court disposal. Test trial-stage disposed vs status disposed, judgement aliases, date conflicts. |
| `getStatusStatistics` | Aggregate authorized FIR/proceeding status. `{year, stationId?}` → `{counts:{ui,ut,ucr,cancelled,disposed,unknown}, asOf}`. | Device-local aggregation over scoped data. | Small cohort and station totals are sensitive; never egress. Use server-side aggregation only if it preserves scope and does not expose other stations. Test deduped FIRs, empty year, unknown status, stale/offline. |
| `findMissingFields` | Find absent fields on selected FIR/proceeding. `{firRef, recordRef?, fieldProfile}` → `{missing:[{fieldCode, label}], profileVersion}`. | Device-local deterministic field allowlist. | Do not infer legal sufficiency. `fieldProfile` is app-owned fixed enum; missing-field output is sensitive. Test absent/false/empty distinction, nested accuseds, legacy alias and no unsupported “required by law” claims. |
| `generateCaseReport` | Generate an export/report from explicitly chosen authorized records. `{scope:{firRefs[]}, format, fieldsProfile, dateRange?}` → `{preview:{count, columns, warnings}, localArtifactRef?}`. | Device-local report generation; no OpenAI. | Limit scope, show all chosen targets and output fields before export; escape cells, avoid external upload. Test injection/formula-leading values, empty scope, limit, unauthorized record mixed in. |

## Proposed write tools

Write proposals return `draftId`, exact target references, field-level previous/new values, validation results, expected version, risk, and expiry. They cannot save until the user reviews and approves the exact draft. Tool arguments remain private and are never sent to OpenAI.

| Tool | Purpose; proposed input → output | Classification / execution | Validation, authorization and tests |
|---|---|---|---|
| `prepareFIRCreation` | `{stationId, fields}` → FIR Master draft. | Human-approved; local preparation, server validation. | Validate complete FIR identity; duplicate/legacy match; station role; do not commit. Test same tuple, normalized duplicate, legacy match, malformed station. |
| `prepareHearingUpdate` | `{firRef, proceedingRef, operation, dateRecord}` → hearing draft. | Human-approved; local form/validation + server commit. | Validate parent-child relation, date, stage, conflicts, version; test stale date, duplicate, terminal stage, concurrent edit. |
| `prepareCaseUpdate` | `{firRef, proceedingRef, patch}` → field patch draft. | Human-approved. | Field allowlist by role and workflow; prohibit identity/station reassignment through generic patch; test unknown field, HTML/injection, unauthorized field, stale version. |
| `prepareAccusedUpdate` | `{firRef, proceedingRef, accusedRef, patch}` → accused patch draft. | Human-approved. | Bind exact accused array/member robustly; validate PO/arrest fields; test ambiguous duplicate names, reordering/version conflict, unauthorized scope. |
| `preparePOUpdate` | `{firRef, proceedingRef, accusedRef, poStatus, poDate?}` → PO lifecycle draft. | Human-approved; elevated review may be required. | Validate accused linkage, date and existing PO workflow; do not infer status from prompt; test wrong accused, retraction, missing date, concurrent update. |
| `prepareCaseDisposal` | `{firRef, proceedingRef, disposalDate, disposalType, judgement?}` → disposal draft. | Human-only proposal; elevated confirmation; no auto-commit. | Legal/workflow owner must approve required fields and terminal transition. Test future hearing conflict, existing disposal, UCR/court distinction, invalid date. |
| `commitApprovedAction` | `{draftId, approvalToken, idempotencyKey}` → `{operationId, committedVersion, status}`. The proposal payload is retrieved server-side; client cannot replace it. | Approved cloud operation through a dedicated Cloud Function / transaction. | Reauthenticate; verify actor/role/station; expiry; exact action digest; current version; atomic transaction; nonce/idempotency record; minimal audit. Test replay, altered payload, duplicate submit, two-client race, lost response, role revoked. |

## Generic OpenAI planning and prohibited tools

- **Generic OpenAI planning:** only `selectGenericHelpCard({taskCode: enum, schemaVersion: enum})` where values are fixed by app code and independent of private user input. Output is a known presentation enum, not code or tool arguments. If a free-text prompt is needed, treat it as potentially sensitive and keep it local.
- **Prohibited:** `queryFirestore`, `runFirestoreQuery`, `getCollection`, arbitrary `documentPath`, SQL/filter builders, `executeJavaScript`, `renderHTML`, unrestricted export, bulk write/delete, Admin SDK access, client-supplied actor/station claims, direct model-to-write calls, data upload/summarize, speech upload, or any tool that returns record contents to OpenAI.
- **Human-only:** mass deletion, bulk disposal, privilege/role changes, station reassignment, identity merge/repair, legal status certification, record destruction, and any irreversible or unbounded action. Initial AI scope excludes all of them.

## Status labels

- **VERIFIED:** existing model functions and fields referenced above exist in repository paths noted by `AI-ARCHITECTURE-SPEC.md`.
- **PROPOSED:** every tool, schema, bound, audit structure and policy in this document.
- **BLOCKED:** final schemas, access matrix, record versions, audit retention and product/business definitions await design/owner review.


## Finding status legend

- **VERIFIED:** directly supported by inspected repository code/configuration or cited official documentation.
- **PROPOSED:** a design recommendation, contract, control or future implementation step; not present in the app today.
- **ASSUMED:** an unverified premise used to frame a recommendation; must be confirmed before relying on it.
- **BLOCKED:** could not be verified within Phase 1's read-only, no-production-access scope; the missing prerequisite is stated in the report.
- **REQUIRES OWNER DECISION:** a product, privacy, legal, operational or policy choice that repository evidence cannot decide.
