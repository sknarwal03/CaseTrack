# CaseTrack desktop sidebar rail refinement

**Status:** Implemented and verified. This report covers only the existing desktop icon rail and its hover/focus expansion. No commit, push, or deployment was made.

## Resolved issues

| ID | Result | Verification |
|---|---|---|
| SR-01 Active navigation tile | Dark and light themes now use a restrained teal/blue glass active tile; the former white Dashboard-only treatment is removed. Hovering another item leaves the active tile unchanged. | Browser interaction audit at all 12 desktop theme/viewport combinations. |
| SR-02 Icon alignment | Rail icons use a consistent 22 × 22 px box and share the rail center axis. Expanding a label keeps its icon on the same horizontal axis. | Maximum collapsed icon-axis error: 0 px in measurements; expanded-icon shift: 0 px in interaction checks. |
| SR-03 Hover/focus expansion | The label and icon expand together in one content-sized glass surface. The separate tooltip pseudo-element is hidden on desktop. The surface uses `backdrop-filter: blur(22px) saturate(138%)`, with a 280 px / viewport-width cap. | Hovered each visible nav item in both themes; labels remained visible, surfaces fit the viewport, and no overlap or document horizontal overflow was measured. Keyboard focus-visible also passed. |
| SR-04 Secondary navigation divider | A centered, low-opacity 34 px divider sits above Settings; the group gap is reduced and adapts to short desktop viewports. | Computed divider width: 34 px. No rail-internal vertical scrolling at tested viewport heights. |
| SR-05 Rail glass finish | Preserved the rail's existing glass surface and refined the thin theme-aware edge treatment; hover/focus cards use restrained inner highlights and shadows. | Computed rail backdrop: `blur(18px) saturate(1.38)`. Inspected light and dark screenshots. |
| SR-06 Icon sizing | Desktop rail SVG and image icons use consistent 22 × 22 px sizing while preserving their existing icon shapes and destinations. | DOM measurements and screenshots across six desktop sizes. |
| SR-07 Contrast/accessibility | Theme-specific active, hover, and focus colors remain distinct; labels and icon controls retain accessible names and keyboard focus indication. | axe-core scan scoped to `#appSidebar`: 10 passes, 0 violations, 0 incomplete checks. Keyboard focus and pressed states verified. |

## Implementation notes

Only the desktop sidebar rail selectors in `assets/css/shared.css` were used for this refinement. Desktop-only rules standardize icon geometry, keep the icon fixed while the label surface expands, apply the same active-state treatment across navigation items, hide the redundant desktop tooltip, and add the settings divider. Short-height desktop screens use tighter rail spacing. Reduced-motion preferences disable rail transitions.

No HTML, JavaScript, route, business logic, topbar, hero, KPI, chart, mobile/tablet, or authentication changes were made for this refinement. The protected dashboard pie chart was not edited; it appears only incidentally in dashboard screenshots.

### Relevant computed styles and measurements

- Rail backdrop: `blur(18px) saturate(1.38)`.
- Expanded item backdrop: `blur(22px) saturate(1.38)`.
- Icon box: `22 × 22 px`; collapsed rail icon center-axis error: `0 px`.
- Hover expansion: content-sized, maximum width `min(280px, calc(100vw - 100px))`.
- Transition: `200ms`; disabled under `prefers-reduced-motion: reduce`.
- Settings divider: `34px × 1px`.
- Document horizontal overflow: none in all 12 desktop runs.
- Rail content scrolling: none in all 12 desktop runs.

## Screenshots

The owner's primary display was identified as **1366 × 768**. Before and after screenshots were captured in light and dark themes at that size and at 1366 × 577, 1440 × 900, 1536 × 864, 1920 × 1080, and 872 × 577.

- Full before/after set: `screenshots/before/` and `screenshots/after/` (12 PNGs in each folder).
- Primary dark after: `screenshots/after/dark-1366x768.png`.
- Primary light after: `screenshots/after/light-1366x768.png`.
- Primary interaction states (default, active-hover, other-item hover, keyboard focus): `screenshots/after/states/`.
- Machine-readable browser measurements: `VERIFICATION.json`.

All browser checks used the isolated synthetic Firebase E2E operator fixture; no production account or case data was used. The 780 px drawer regression check confirmed the existing fixed-position drawer still opens to `left: 0`.

## Verification results

- `npm run build` — passed. Vite emitted its existing large-chunk advisory (>500 kB).
- `git diff --check` — passed (exit code 0); Git printed line-ending conversion notices for other existing working-copy files.
- `npm test` — **62 passed, 1 failed**. The failure is `test/fir-statusmap.test.mjs` (“statusmap cells, legend, counters, and popup share the approved CSS color tokens”): expected `#5B8DEF`, received `undefined`. This refinement changed only sidebar CSS selectors, so that FIR Status Map token assertion is outside the modified component; the test suite is therefore reported as not fully passing.
- Browser audit — passed 12/12 desktop theme/viewport runs at 1366 × 768, 1366 × 577, 1440 × 900, 1536 × 864, 1920 × 1080, and 872 × 577. It checked each visible item’s hover surface, label visibility, fit, active-state persistence, alignment, keyboard focus, and pressed state.
- axe-core `#appSidebar` scan — 10 passes, 0 violations, 0 incomplete checks.
- Mobile drawer regression at 780 px — passed; the fixed drawer opens fully and remains in its existing layout mode.

No Phase or other dashboard work was started.
