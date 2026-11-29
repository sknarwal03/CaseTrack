# KPI Business Logic Audit

Source and approved-rule review; live metric values are a cached authorized snapshot and do not prove production record correctness. See [Business Rules](../DASHBOARD-KPI-BUSINESS-RULES.md) and [Decision Register](../DASHBOARD-KPI-DECISION-REGISTER.md).

| KPI | Finding |
|---|---|
| Total FIRs | Unique FIR summaries from masters/proceedings, including standalone masters; registration year uses `firYear`; explicit path/legacy-link dedupe. Live value 5 under 2026 filter. Legacy incomplete identity/archive semantics remain partial. |
| Active Proceedings | Distinct qualifying Under Trial court proceedings; separately 3 Under Trial FIRs. Live value 4 with Active filter All Years. These units are not interchangeable. |
| Disposed Proceedings | Distinct final Disposed proceedings vs fully disposed FIRs are separate measures. Live values 1 and 1, Disposal year 2026. Disposal date precedence remains unresolved across candidate fields. |
| Today’s Hearings | Unavailable, live UI shows em dash. Persisted dates/stages lack authoritative outcome/closure chronology. Do not infer completed/pending. |
| Overdue Hearings | Unavailable, live UI shows em dash. Past date alone does not prove unresolved outcome. |
| Proclaimed Offenders | Current `poStatus===true` record count, PO FIR count, and exact-normalized name/father estimated people; `poDate` declaration year. Live 3 records, 3 FIRs, estimated 3 people, year 2026. Person identity is not verified. |

Live filters are independent and mixed: Total registration 2026; Active All Years; Disposed disposal 2026; PO declaration 2026. These do not share a comparison period. The differing basis is confirmed in UI but owner should review whether effective scope needs clearer summary. Station authorization comes from the existing loader; deployed Rules/role scope were not independently verified. Archive/soft-delete and date/timezone policy remain deferred.
