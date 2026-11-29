# Master KPI Issue Register

Reassessed with Phase 4A.1 evidence. Existing IDs were retained; no VIS-012 change. CONFIRMED may describe a design enhancement or data limitation as well as a defect.

| ID | Title | Category | Severity | Status | Affected / evidence / expected vs actual / recommendation |
|---|---|---|---|---|---|
| KPI-FN-01 | Hearing outcome metrics unavailable | Functionality | Medium | CONFIRMED | Today/Overdue; live em dashes and explanation. Correctly unavailable because no authoritative per-hearing outcomes/closure chronology. Owner decision then 4E; don't infer. |
| KPI-DQ-01 | Disposal date basis is not uniform | Data quality | Medium | CONFIRMED | Disposed; multiple candidate date fields/diary-stage source. Confirm authoritative date and test in 4B/4E. |
| KPI-AX-01 | Live contrast and screen-reader announcements unverified | Accessibility | Low | POTENTIAL | Both themes; Axe emulator 0 violations/13 pass/1 incomplete, no live contrast or assistive technology test. Recheck in 4G. |
| KPI-RS-01 | KPI content/subtitles overflow short card boxes | Responsive | Medium | CONFIRMED | All viewports/themes in emulator: all 120 card observations taller than client box; subtitles ellipsize; filters/details below visible row. Correct layout after 4B, preserve six cards. |
| KPI-UI-01 | Reference hierarchy and decoration differ | Visual | Low | CONFIRMED | Reference vs emulator: smaller text/icons, shared teal card surfaces, no visible bottom wave vs distinct reference accents/waves. Enhancement, not functional defect; 4C after approval. |
| KPI-DQ-02 | Freshness of cached live snapshot not established | Data quality | Medium | BLOCKED | Live quality center says “6 authorized records · cached data 7:28 AM”; exact freshness threshold/sync could not be checked. Resolve browser capture/freshness contract. |
| KPI-DQ-03 | Current card filters show mixed measurement periods | Data quality | Enhancement | CONFIRMED | Live: Total registration 2026, Active All Years, Disposed disposal 2026, PO declaration 2026. Independent filters are approved, but no shared comparison basis; clarify effective scope/owner preference in 4B/4F. |
| KPI-FN-02 | KPI detail pointer target obstructed at wide viewport | Functionality | Medium | CONFIRMED | Emulator 1920×1080: pointer click intercepted by `.donut-wrap`; Enter worked. KPI controls overflow card bounds; exact stacking cascade needs isolation. KPI-only resolution; chart remains protected. |
| KPI-PF-01 | Production read/render cost unmeasured | Performance | Low | POTENTIAL | No representative production scale profile. Measure synthetic authorized load only in 4G. |

## Totals

Critical 0; High 0; Medium 5; Low 3; Enhancement 1. Status: CONFIRMED 6, POTENTIAL 2, BLOCKED 1, NOT REPRODUCED 0, PASSED 0. Mixed-scope and visual differences are confirmed communication/enhancement findings, not calculation errors.
