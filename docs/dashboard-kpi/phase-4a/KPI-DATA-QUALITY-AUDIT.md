# KPI Data Quality and State Audit

Source review covers dedupe, date parsing, missing status/date alert paths and unavailable states. Prior test report documents synthetic model coverage; Phase 4A.1 used a fresh empty emulator fixture and did not change live records.

| Area | Evidence / result |
|---|---|
| Duplicate FIRs | Shared grouping/master identity and explicit legacy links dedupe; live duplicate prevalence not assessed. |
| Orphan/invalid records | Alert pathways exist in model; no live record audit. |
| Registration/disposal dates | Year behavior documented; disposal date precedence remains unresolved. |
| Hearings | Missing outcomes make Today/Overdue unavailable; confirmed by live labels and dialogs in emulator. |
| PO | `poStatus`, `poDate`, exact name/father estimate; estimated people is not legal identity. |
| Zero/unavailable | Empty emulator displayed 0 for calculable measures and em dash for unsupported hearings; zero and unavailable remain distinct. |
| Stale/cache | Live Data Quality Center says “6 authorized records · cached data 7:28 AM”; freshness threshold/current sync could not be established. |
| Partial failure/large data/restricted scope | Not live-tested; production Rules/scale remain unverified. |

Live card figures are as recorded in the executive report. Data scope differs by independent card filters. Don't compare them as if they were a common period or unit. No production dataset was changed.
