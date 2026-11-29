# KPI Filter and Drill-down Audit

## Live state

Authorized Chrome accessibility tree showed Total registration year **2026**, Active registration **All Years**, Disposed basis **Disposal year** and year **2026**, PO declaration year **2026**. Station chip displayed `osm`; no KPI-level station picker appeared in the card tree. Data status was “6 authorized records · cached data 7:28 AM”. Live dialogs could not be opened due the browser tool's URL verification stop.

## Isolated authenticated Playwright

- All six dialogs opened by Enter, showed measure explanations and closed with Escape; focus returned to each trigger (6/6).
- Total/Active/Disposed/PO year controls and Disposed basis changed to another available value then Reset restored defaults.
- Operator station filter was hidden as expected; Admin station filter could not be tested with this role.
- Data Quality Center expanded.
- Today/Overdue explanations state saved history lacks authoritative outcomes/closure chronology.
- Pointer click on Total details at 1920×1080 was intercepted by `.donut-wrap`; keyboard activation worked. Card content controls extend outside visible card bounds. Do not alter protected chart.

Emulator dialogs showed zero counts because fixture data was empty. Live filter reconciliation, destination navigation, Admin scope, and live reset behavior remain unverified. No live filter/settings were changed.
