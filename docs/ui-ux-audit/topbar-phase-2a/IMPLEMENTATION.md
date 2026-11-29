# CaseTrack Topbar Redesign — Phase 2A

## Scope

Phase 2A preserves approved Phase 1 topbar glass and Phase 2 search styling. It changes only the shared search placeholder markup and its search-specific CSS. The icon, control order, dimensions and search behavior remain intact; no search logic, Firestore code, unrelated topbar controls, or dependencies were changed.

## Changes

Modified application files:

- `assets/js/shared-layout.js`: placeholder is now `Search cases...`.
- `assets/css/shared.css`: the existing search wrapper/control can shrink safely in flex layout; the input uses 13px/500 typography and available width; the existing blue-green surface is slightly more transparent with a quieter border in both themes. Existing 200ms hover/focus transitions and focus ring are retained.

The existing search icon remains visible and unchanged. At 872px the placeholder measures about 83px within a 157px input, so it fits without clipping. The search remains 37px high and keeps its established position and control order.

## Verification results

Authenticated Playwright browser capture/check passed at widths 872, 1024, 1280, 1366, and 1536 in light and dark themes. Every viewport had no page-level horizontal overflow; the search stayed before the AI control with a gap and the header controls fit within the header. Hover/focus captures were saved at 872px in both themes. Search input retained its placeholder during empty state and accepted typed text.

At 872px, the pre-existing responsive header breakpoint keeps the header at 56px; this was preserved exactly as in the before capture. At 1024px and wider, it remains 60px. Search height stayed 37px at all checked widths.

- `npm run build`: passed. Vite reports its existing large-chunk advisory.
- `npm test`: 62 passed, 1 failed. The existing unrelated `test/fir-statusmap.test.mjs:47` CSS token assertion expects `#5B8DEF` but receives `undefined`; Phase 2A did not touch status-map files.
- `git diff --check`: passed.

## Evidence

- `screenshots/before/` and `screenshots/after/`: ten viewport/theme captures each.
- `screenshots/states/`: hover and focus captures at 872px in both themes.
- `before-metrics.json` and `after-metrics.json`: dimensions, placeholder fit, alignment, control bounds, and overflow data.
