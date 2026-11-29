# Dashboard KPI Data Mapping

## Source and authorization

Primary source is `loadDashboardCaseData(db)` in `assets/js/fir-case-model.js`. Under station-scoped project policy, it obtains `getCaseAccessContext()` (active role and authorized station IDs), queries `firMasters`, `linkedCases`, and legacy `cases` within those stations, deduplicates Firestore paths, and suppresses linked legacy copies referenced by `legacyCaseId`. Admin station authorization currently comes from the existing `policeStations` endpoint; Operators use their assigned station. The browser applies a selected-station filter only to this already-authorized snapshot. Production Functions, Rules and claims remain unverified.

`firMasters` is canonical FIR identity/status metadata where present. `linkedCases` is the newer proceeding collection; `cases` is the legacy proceeding/UCR path. Shared merging fills linked proceeding identity and approved master fields. Do not issue new unrestricted queries or persist KPI totals.

## Field map

| Meaning | Current source field(s) | Use / limitation |
|---|---|---|
| FIR identity | Master `id`; proceeding `firMasterId` / `firId`; legacy `firNo`, `firYear`, police station identity | Use shared `getFirSummaries()` grouping. Incomplete legacy identity falls back to record ID and may not merge real duplicates. |
| Station | `policeStationId`; display `policeStation` | Use authorized station ID for filter identity; display name from authorized station directory. |
| FIR registration year | `firYear` | Total FIRs, Active and Disposed registration-year filter. No calendar date is substituted. |
| Aggregate FIR status | Derived by `deriveFirStatus(master, proceedings)` | Uses existing shared approved status logic. Cached `firMasters.firStatus` is not authoritative per aggregate design. Committed-only may be `Unresolved`. |
| Proceeding eligibility/status | `recordType`, `_collectionName`, `ucrNumber`, `status` / normalized `caseStatus`, `caseStage` / `trialStage`, `successorCaseId` | `isCourtProceeding()` excludes explicit master/UCR/cancellation classes. Active count further requires recognized UT status and excludes committed/disposed/unknown. |
| Final disposal | `status`, `caseStage`/`trialStage`, `disposalType`, `judgement`/`judgment`, date candidates `decisionDate`, `disposedDate`, `disposalDate` | Use only existing explicit values. Which date is authoritative is not uniform across all records; records missing dates remain in non-disposal-year views and trigger a data-quality alert. |
| Hearing occurrence | `hearingDateRecord[]` objects with `id`, `kind`, `date`, `trialStage`; legacy `registerDiaryDaterecords` / `registerDiaryDateRecords` | Distinct date entries can be counted only where `id` or stable date/event key identifies a saved occurrence. No persisted hearing outcome/completion field confirmed. |
| Next hearing | `nextDate`, `trialStage` | Current denormalized next date is not a reliable historical completion source; do not use it as completed/pending history. |
| Local file state | localStorage `register-diary-file-statuses` with `dateStates`, X/dot/returned markers | Browser-local physical file state. Not an authoritative hearing outcome and not suitable for cross-device completion metrics. |
| PO status/identity | `accused[]`: `poStatus`, `poDate`, `name`, `fatherName` | Source PO page includes boolean true. No stable accused ID / lifecycle status enum verified. Exact normalization rules only; estimated identity. |
| User settings | `settings/{uid}`: notifications, autoSave, updatedAt | Existing Settings page and Rules accept only these fields. KPI filters cannot be written here without approved Rules/schema work; use UID-scoped local preferences and defer cross-device persistence. |

## Deduplication and conflict policy

The existing loader deduplicates identical Firestore document paths and a legacy record explicitly referenced by `legacyCaseId`. FIR grouping uses master references where present and normalized FIR number/year/station for legacy fallback. Distinct document IDs remain distinct proceedings unless a verified relation links them. PO accused matching is exact and is never a source-record merge. The KPI engine surfaces incomplete records rather than taking the latest timestamp as canonical.

## Unverified mappings

Production station list and project-policy selection, archived/soft-deleted flags, final disposal date precedence, full hearing occurrence/outcome coverage, PO declaration/resolution fields, and Admin multi-station query scalability are not proven from this local source review. See the unresolved backlog.
