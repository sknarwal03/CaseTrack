# Dashboard KPI UI/UX Specification

## Scope and protected components

Replace only the `.stats` content below the frozen dashboard hero. Do not change hero markup/styles/logic, New Case behavior, courthouse artwork, divider, or the protected case-status pie chart markup/renderer/chart-specific CSS. Other dashboard panels remain unchanged.

## KPI row and controls

Exactly six KPI cards: Total FIRs, Active Proceedings, Disposed Proceedings, Today's Hearings, Overdue Hearings, Proclaimed Offenders. A utility filter bar and expandable Data Quality Center are not KPI cards. Each card contains its approved primary/secondary measures, its own filter controls, and a state area. Only supported measures are clickable; unavailable items explain why and do not route to a fabricated filtered list. Filters are independent and resettable.

Total FIRs: registration year select (current calendar year default, all years) and authorized station select for Admin. Active Proceedings: registration year (all years default). Disposed Proceedings: basis selector (Disposal Year default, Registration Year) plus year selector (current calendar year default when Disposal Year, all years supported). Today's Hearings automatically follows today and has no year control. Overdue Hearings has no age split. PO: declaration year (all years default). Operator station is fixed/hidden as a selector.

## Interaction

- Total FIRs opens an accessible quick overview with status breakdown, View FIR Index, View Status Map, selected year and station context.
- Active Under Trial FIRs opens FIR Index; Active Proceedings opens All Cases; overview provides only supported court/year/stage groupings.
- Disposed FIRs opens FIR Index; final disposed proceedings opens Disposed Cases; overview groups only recorded disposal type/court/year. Missing-date alerts open affected authorized records.
- Today's hearing measures and Overdue Hearings are unavailable until occurrence completion/resolution is reliable; the dialog states the dependency.
- PO FIRs opens FIR Index, PO Records opens PO Cases, estimated persons opens a non-identity estimate view; overview and alerts retain declaration year/station scope.
- Data Quality Center expands/collapses and deduplicates underlying issues by stable issue key. Alert links are available only where a safe destination exists.

## State/accessibility

Shared loading skeleton, successful zero, data error with retry, unauthorized state, partial/incomplete state, and offline-unavailable state. Never show zero for a failed/incomplete read. Use buttons/links with visible focus, accessible names, status/live announcements, and tooltips for count-unit definitions. Keep numeric values readable and avoid layout shifts.

## Responsive and visual

Use CaseTrack green/blue tokens, restrained warning colors, consistent icons, equal card heights where practical, theme parity, no horizontal overflow. Aim for six columns only when comfortable; three columns intermediate, two mobile, one very narrow. Do not squeeze long labels or controls. Verify both themes and the required ten widths. Contrast should be tested for text and focus states.

## Implementation limitations

Today's completion and Overdue resolution remain unavailable because persisted hearing history lacks authoritative outcome and closure chronology. Cross-device filter persistence is deferred; existing user settings Rules allow only existing notification/autosave fields. These limits must be visible in UI and docs.
