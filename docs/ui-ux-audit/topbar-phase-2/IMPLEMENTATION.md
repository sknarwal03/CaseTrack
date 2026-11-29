# CaseTrack Topbar Redesign — Phase 2

## Scope and implementation

Phase 2 refines only the existing global search control in `assets/css/shared.css` (the Phase 2 rules begin around line 1585). It preserves the approved Phase 1 topbar surface and does not change markup, JavaScript, control dimensions, or placement.

CSS properties applied to `.topbar .search` and its existing descendants:

- `background`: subtle translucent blue-green fill with lighter opacity in light theme; slightly stronger fill on hover and focus.
- `border` / `border-color`: thin teal glass outline, strengthened on hover and focus.
- `border-radius`: 15px.
- `box-shadow`: restrained inset white upper highlight and cyan lower refraction; focus adds a soft 3px teal ring.
- `transition`: color, background color, border color, and shadow at 200ms ease.
- `color`: teal search-control foreground; icon uses `#07535b`, with SVG `stroke-width: 2.1`.
- `input color` and `::placeholder color`: both use high-contrast dark blue-gray (`#233f48` and `#243a40`); placeholder opacity is 1.

## Verification

- Captured actual Dashboard before/after screenshots at 1366×768 and 1536×864 in light and dark themes. Hover and focus state screenshots are included at 1366×768 for each theme.
- Browser checks confirmed default, hover, and focus styles and unchanged search geometry. The topbar remains 60px high; search remains at y=11 with 37px height and unchanged x/width at both requested desktop widths.
- Placeholder contrast measured 4.62:1 in dark theme and 9.29:1 in light theme.
- Authenticated Playwright browser verification: passed (1 test).
- `git diff --check`: passed.
- `npm run build`: passed (Vite emitted the existing large-chunk advisory).
- `npm test`: 62 passed, 1 failed. The unrelated `test/fir-statusmap.test.mjs:47` assertion expects `#5B8DEF` but receives `undefined`; no FIR status-map files were changed for Phase 2.

## Evidence files

- `computed-styles.json` — responsive computed style and dimensions snapshots.
- `states-verification.json` — default/hover/focus styles and contrast measurements.
- `screenshots/before/` and `screenshots/after/` — requested four viewport/theme pairs.
- `screenshots/states/` — light/dark hover and focus captures.

