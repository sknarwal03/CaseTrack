# CaseTrack responsive Liquid Glass branding

## Implementation

- Updated the existing topbar brand slot to use the supplied dark/light horizontal WebP logos at desktop widths and the matching text-free icon WebPs at compact widths.
- Uses the existing theme preference (`caseTrackTheme`) and changes the image source immediately when the theme toggle is used. The logo link keeps its dashboard destination and accessible name, `CaseTrack`; the image remains decorative (`alt=""`).
- Asset URLs use Vite-managed `new URL(..., import.meta.url)` references. The production build now emits all four assets with hashed filenames instead of relying on source-tree paths that were unavailable in `dist`.
- Kept the logo transparent, proportional, and free of CSS filters, backgrounds, shadows, or glow. `object-fit: contain` prevents distortion.

## Files

- `assets/js/shared-layout.js` — theme-specific asset references, logo markup, and theme-toggle synchronization.
- `assets/css/shared.css` — brand slot sizing only: 32×32 px at 320–479 px, 36×36 px at 480–1023 px, 165×38 px at 1024–1199 px, and 190×44 px from 1200 px upward.
- `assets/images/branding/` — supplied source assets; no image files were edited.
- `screenshots/before/` and `screenshots/after/` — 28 captures each (14 widths × 2 themes).
- `BEFORE-VERIFICATION.json` and `AFTER-VERIFICATION.json` — measured viewport and computed layout results.

## Asset dimensions and transparency

| Asset | Natural dimensions | Aspect ratio | Alpha |
|---|---:|---:|---|
| `casetrack-logo-dark.webp` | 1850×530 | 3.491:1 | Yes |
| `casetrack-logo-light.webp` | 1635×525 | 3.114:1 | Yes |
| `casetrack-icon-dark.webp` | 520×520 | 1:1 | Yes |
| `casetrack-icon-light.webp` | 525×525 | 1:1 | Yes |

## Verification

- Viewport matrix: 320, 360, 390, 480, 560, 768, 820, 980, 1024, 1200, 1366, 1440, 1536, and 1920 px, each in light and dark themes. **28/28 branding checks passed.**
- Measured topbar height remained at its existing 56 px through 1023 px and 60 px from 1024 px upward.
- Verified the selected theme/width asset, natural image load, contain fit, expected brand-art dimensions, accessible link name and destination, no brand/search or search/control overlap, and viewport document width.
- Switched to light theme and reloaded: the light logo remained selected from the saved theme preference. Keyboard traversal reaches the logo link and its focus-visible state is active.
- The production build includes all four emitted WebPs.
- At 320 and 360 px, `document.body.scrollWidth` is 372 px because the existing right-side topbar controls exceed the narrow viewport; the baseline also had topbar overflow at those widths (469 px). The page viewport itself stays at the requested width and the brand does not overlap search. This overflow is outside the branding slot and was left unchanged to preserve the requested component scope.

## Commands

- `npm run build` — passed. Vite emitted the four branding WebPs. It retains its existing large-chunk advisory.
- `npm test` — 62 passed, 1 failed. Existing failure: `test/fir-statusmap.test.mjs` expects `#5B8DEF` but receives `undefined` in “statusmap cells, legend, counters, and popup share the approved CSS color tokens.” This dashboard status-map test is unrelated to the branding edits and was not changed.
- `git diff --check` — passed (Git printed existing LF-to-CRLF working-copy notices).

No commit, push, or deployment was performed.
