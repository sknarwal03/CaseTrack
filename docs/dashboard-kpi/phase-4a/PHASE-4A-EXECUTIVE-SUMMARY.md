# Phase 4A — KPI Detailed Audit & Baseline Verification

**Status: PARTIALLY COMPLETE.** Phase 4A.1 recovered live KPI text from authorized Chrome and completed an isolated authenticated Playwright matrix. Live screenshot/computed-style capture, live dialogs and freshness confirmation remain blocked. No app source, rules or live data changed.

## Live Dashboard values

URL: `http://localhost:5173/CaseTrack/pages/dashboard.html`. The current theme was dark. Data Quality Center displayed **6 authorized records · cached data 7:28 AM**. This is a cached snapshot; whether it meets an acceptable freshness threshold is unknown. The Dashboard station chip read `osm`; no card station filter appeared in the accessibility snapshot. Browser version, exact viewport, console and live screenshot were unavailable.

| KPI | Displayed value | Unit and classification | Subtitle / filter |
|---|---:|---|---|
| Total FIRs | **5** | Exact unique FIR records in displayed cached snapshot | Unique FIR records; Registration year 2026 |
| Active Proceedings | **4** | Exact Under Trial proceedings; secondary **3 Under Trial FIRs** | Registration year All Years |
| Disposed Proceedings | **1** | Exact final Disposed proceedings; secondary **1 Fully Disposed FIR** | Disposal year; 2026 |
| Today’s Hearings | **—** | Unavailable | Completion cannot be verified from saved hearing history |
| Overdue Hearings | **—** | Unavailable | Past hearing outcomes are not reliably recorded |
| Proclaimed Offenders | **3** | Exact implemented PO record count; **3 FIRs**; **estimated 3 people** | Declaration year 2026 |

Live detail dialogs were not opened. Isolated emulator dialogs and interactions are reported separately.

## Reference and responsive evidence

The attached 1536×864 reference is retained at [approved-kpi-reference.webp](screenshots/approved-kpi-reference.webp); illustrative values were not used as app data. Isolated Playwright evidence contains **40 images** (full Dashboard + KPI crop for all 10 viewports × both themes). All 20 combinations had six cards and 0px document horizontal overflow, but all show card content overflow and ellipsized subtitles; none passed all content-fit criteria. They show synthetic empty data and are not live screenshots.

At 1536×864 the emulator measured a six-column row at (304,301), 1199×108px; cards 188×108px with 14px gap, 12px padding, 22px radius, `blur(8px) saturate(1.18)`, 1px border, 50px icons, 26.1px/700 values, 12px/650 titles and 10px subtitles. Reference visually has five wider cards, larger icons/type, more distinct accent colors and lower waves. See [reference](KPI-VISUAL-REFERENCE-COMPARISON.md) and [computed styles](KPI-COMPUTED-STYLE-AUDIT.md).

## Interaction and accessibility

Isolated authenticated Playwright: 6/6 dialogs opened with Enter, closed with Escape and restored trigger focus; five year/basis selectors changed and reset; Operator station picker hidden; quality toggle expanded. Axe: 0 violations, 13 passes, 1 incomplete. A pointer click on Total details at 1920×1080 was intercepted by protected chart `.donut-wrap`; keyboard activation worked. No screen reader session was performed.

## Issue totals and next step

Register: **Critical 0, High 0, Medium 5, Low 3, Enhancement 1**; status **CONFIRMED 6, POTENTIAL 2, BLOCKED 1**. Confirmed findings include hearing-data unavailability (a data limitation), card content clipping, visual reference differences, pointer obstruction, disposal-date mapping and mixed measurement scopes. Freshness is the remaining blocked item. See [master register](KPI-MASTER-ISSUE-REGISTER.md). VIS-012 remains deferred.

Do not start Phase 4B until the owner reviews the remaining decisions and a fresh live sync/screenshot can be inspected. No redesign or fix was implemented.

## Reports

[Inventory](KPI-CURRENT-IMPLEMENTATION-INVENTORY.md) · [Reference comparison](KPI-VISUAL-REFERENCE-COMPARISON.md) · [Computed styles](KPI-COMPUTED-STYLE-AUDIT.md) · [Responsive verification](KPI-RESPONSIVE-VERIFICATION.md) · [Business logic](KPI-BUSINESS-LOGIC-AUDIT.md) · [Filters/drill-down](KPI-FILTER-AND-DRILLDOWN-AUDIT.md) · [Data quality](KPI-DATA-QUALITY-AUDIT.md) · [Accessibility](KPI-ACCESSIBILITY-AUDIT.md) · [Performance](KPI-PERFORMANCE-AUDIT.md) · [Issue register](KPI-MASTER-ISSUE-REGISTER.md) · [Owner decisions](KPI-OWNER-DECISION-REGISTER.md) · [Roadmap](KPI-IMPLEMENTATION-ROADMAP.md) · [Screenshots](SCREENSHOT-INDEX.md) · [Final verification](PHASE-4A-FINAL-VERIFICATION.md)

**Source, Firestore rules and live records remain unchanged. No deploy occurred.**
