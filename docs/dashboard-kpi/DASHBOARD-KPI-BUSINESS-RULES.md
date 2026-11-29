# Dashboard KPI Business Rules

This document records the owner-approved Phase 2B.41 requirements and the safe local interpretation supported by current fields. It does not invent a rule for missing evidence. See the decision register for decision status.

## Shared rules

- Calculate only from the existing authorized, station-scoped case dataset. Admin selection may narrow the authorized station set; it never expands it. Operators have no cross-station selector.
- Use the existing FIR grouping/aggregate logic and loader deduplication. A Firestore document path is one record; a linked record that explicitly references a legacy document is not counted twice. Do not fuzzy-merge distinct document IDs.
- Never infer active/terminal state from an unknown status, timestamp recency, missing date, or a PO flag. Display unavailable/incomplete where a required distinction is not represented.
- An empty eligible result is `0` only after a successful complete load and calculation. Loading uses a skeleton; failed/partial data uses unavailable/incomplete state and retry.
- KPI preference filters may be kept per authenticated UID on the current device only. Cross-device persistence is deferred because existing `settings/{uid}` Rules allow only `notifications`, `autoSave`, and `updatedAt`.
- Date parsing uses the existing application date helpers and local calendar semantics. Phase 2B.43 timezone/calendar refinements are deferred; no UTC conversion is invented.

## KPI definitions

### Total FIRs

Unique FIR summaries after existing source merge/deduplication, including standalone valid FIR Masters. Year filter uses `firYear` (registration year), with dynamic Current Calendar Year default and All Years option. Invalid/missing year records appear only in All Years; a data-quality alert reports them. Status breakdown uses `getFirSummaries()` / `deriveFirStatus()`; unknown aggregate values are grouped as Other/Unresolved and are not silently reassigned. The current shared aggregate implementation remains the status authority.

### Active Proceedings

- **Under Trial FIRs:** unique FIR summaries whose aggregate status is exactly approved canonical `UT` (including the existing `Under Trial` alias), after registration-year filter.
- **Active Proceedings:** individual distinct court proceeding records with recognized trial status `UT` / `Under Trial`; exclude UI/investigation-only, UCR/untraced/cancellation, committed, final disposed and unknown/blank statuses. Registration year is taken from linked FIR identity (`firYear`) with master values filled by existing merge logic.
- Unknown/blank statuses are counted only in a non-KPI data-quality alert when safely identifiable; not included as active.

### Disposed Proceedings

- **Fully Disposed FIRs:** unique FIR summaries whose aggregate status is canonical `Disposed`, counted by the chosen basis and period. For Disposal Year, a summary requires a reliable final disposal date derived as the latest applicable final trial disposal date only when all linked trial proceedings meet the current aggregate's fully disposed criteria.
- **Final Disposed Proceedings:** distinct court proceeding records with final normalized stage/status `Disposed`, excluding committed and UCR/cancellation records. The source stage/status fields remain on the record.
- Registration Year filters by FIR `firYear`; Disposal Year filters by an explicit valid record disposal date (`decisionDate`, `disposedDate`, or `disposalDate` only where current source mapping confirms the field). Missing dates are included in All Years and Registration Year but excluded for a selected Disposal Year, with a clickable alert. No FIR date substitution.
- Final outcome breakdowns use recorded `disposalType` / `judgement` / `judgment`; absent values are “Not recorded”, not inferred.

### Today's Hearings

The required source event is one distinct scheduled hearing in persisted `hearingDateRecord` (or the supported legacy date-record arrays) for today's local date. Current records preserve dates and trial-stage labels, but do not persist a complete per-hearing outcome/completion state; Register Diary file markers are browser-local and are physical-file state, not court outcome. Current case status alone cannot distinguish a case closed before today's hearing from one resolved today. Therefore totals/completed/pending/progress are unavailable until an outcome and closure chronology can be reliably read. Do not substitute `nextDate` count as total/completed/pending. UCR/cancellation hearing eligibility also requires reliable record classification.

### Overdue Hearings

An overdue occurrence must be a distinct past scheduled hearing with an unresolved outcome or required next-date update. The persisted date history records prior/next dates but not authoritative outcomes for each occurrence. Local file indicators do not establish an unresolved hearing. Therefore the count and overview are unavailable; historical hearing dates are not all considered overdue. Missing/invalid dates may be separately alerted only where a reliable active record can be identified.

### Proclaimed Offenders

- **PO FIRs:** distinct FIRs with at least one active accused PO record.
- **PO Records:** distinct FIR-wise accused records with `poStatus === true`. The model does not expose a stable accused-record identifier; exact normalized name + father-name dedupe is used only within the same FIR where both are present. If either is missing, the source PO record counts separately and triggers an alert. Existing linked/legacy record references are deduped by the shared loader.
- **Estimated PO Persons:** group across the currently authorized scope by Unicode normalization, trimmed/repeated whitespace collapsed, case-insensitive exact normalized name + father name. Missing name or father makes each distinct PO record a separate estimated person and creates an alert. No fuzzy/transliteration match or source modification. Label the value as an estimate; never use for legal identity or arrest decisions.
- Current source PO page includes `poStatus === true`, including when the associated FIR is disposed. Do not auto-resolve based on FIR status.
- Year filter is PO declaration year from `poDate`; no FIR date fallback. All Years includes missing dates; a selected year excludes them and reports a clickable missing-date alert.

## Deferred calendar and lifecycle rules

Archive/soft-delete/inactive inclusion is not approved. Phase 2B.43 date/timezone rules are deferred. The dashboard does not reinterpret these records; see unresolved backlog.
