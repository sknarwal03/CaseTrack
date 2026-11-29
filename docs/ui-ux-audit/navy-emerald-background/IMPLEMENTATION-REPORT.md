# Navy–Emerald Dark Theme Background

## Result

Integrated the owner-approved responsive background assets as the canvas for authenticated app pages in dark theme. The rule is centralized in `assets/css/shared.css`; it applies only to `body[data-page]` when `.light-theme` is absent. Login and password setup pages do not carry `data-page` and remain outside the rule. The light theme keeps its existing background unchanged.

The CSS changes only background properties: fallback color `#061928`, selected image, centered position, `no-repeat`, `cover`, and attachment mode. Attachment is `scroll` at widths above 780px and `fixed` at widths up to 780px, where the app switches to a long, document-scrolling layout. This keeps the background sized to the visible viewport on narrow screens instead of scaling it to the full page height. No overlay, pseudo-element, layout sizing, transition, or event behavior was added. Component markup, component styles, JavaScript, Firestore, service worker configuration, and the protected dashboard pie chart were not changed for this integration.

## Responsive asset selection

| Viewport | Selected asset |
| --- | --- |
| 360×800, 390×844, 430×932 | `background-mobile.webp` |
| 768×1024, 800×1280 | `background-tablet-portrait.webp` |
| 1024×768, 1280×800 | `background-tablet-landscape.webp` |
| 1366×768, 1440×900, 1536×864 | `background-laptop.webp` |
| 1920×1080 | `background-desktop.webp` |
| 2560×1440, 3840×2160 | `background-4k.webp` |

All 13 browser viewport checks selected the expected asset. The selected CSS computed to `background-size: cover`, `background-position: 50% 50%`, and `background-repeat: no-repeat`. Background attachment is `fixed` for the <=780px document-scrolling layout and `scroll` for wider fixed-shell layouts. The responsive audit observed six distinct asset requests across the viewport sweep; the CSS does not preload all variants.

## Authenticated page and theme checks

Using synthetic Firebase Auth and Firestore emulator accounts, browser checks passed for 10 operator pages (`dashboard`, FIR register, cases, FIR status map, register diary, PO cases, disposed cases, report, settings, FIR index) and 3 admin pages (admin panel, all judges, manage IO). Each page computed a dark background image and lost that image after switching to light theme.

Theme switching and persistence passed in the browser: dark → light, reload with light persisted, light → dark, and reload with dark persisted. The light theme retained its pre-existing radial background at DOMContentLoaded and after settling. The app's document-level horizontal scroll width matched the viewport in the 13 viewport checks.

At 390px on the FIR Index page, the page body has an existing `scrollWidth` of 486px while the document is clipped to 390px. Disabling the background produced the same body/document widths, so the background does not cause the overflow. The overflowing element is the existing FIR Index table. No table or other component was changed because the request limits this work to the background layer.

## Assets

The six supplied WebP assets were dimension-checked and included in the production build:

| Asset | Dimensions | File size |
| --- | ---: | ---: |
| `background-4k.webp` | 3840×2160 | 201,698 bytes |
| `background-desktop.webp` | 1920×1080 | 71,154 bytes |
| `background-laptop.webp` | 1366×768 | 43,656 bytes |
| `background-tablet-landscape.webp` | 1280×800 | 42,738 bytes |
| `background-tablet-portrait.webp` | 800×1280 | 44,642 bytes |
| `background-mobile.webp` | 1080×1920 | 71,412 bytes |

Vite emitted all six assets and rewrote the CSS references to their hashed production URLs.

## Screenshots

Captured with the synthetic emulator-backed account, DPR 1. Before and after folders contain matching dark screenshots at the main design viewport, desktop, tablet portrait, tablet landscape, and mobile portrait sizes, plus a light-theme regression screenshot at the main design viewport.

- [Before screenshots](screenshots/before/)
- [After screenshots](screenshots/after/)
- [Narrow viewport crop-fix before/after screenshots and scroll verification](screenshots/crop-fix/)
- [Responsive viewport and theme results](RESPONSIVE-VERIFICATION.json)
- [Authenticated page coverage and overflow probe](PAGE-COVERAGE.json)

Main 1366×768 comparison:

| Before | After |
| --- | --- |
| ![Before: dark theme at 1366×768](screenshots/before/full-width-laptop-dark-1366x768.png) | ![After: dark theme at 1366×768](screenshots/after/full-width-laptop-dark-1366x768.png) |

Light regression comparison:

| Before | After |
| --- | --- |
| ![Before: light theme at 1366×768](screenshots/before/full-width-laptop-light-regression-1366x768.png) | ![After: light theme at 1366×768](screenshots/after/full-width-laptop-light-regression-1366x768.png) |

## Validation

- `npm run build` — passed. Vite emitted all responsive WebP variants. The build reports the repository's existing large-chunk warning for `pdfmake` and `exceljs`.
- `npm test` — 62 passed, 1 failed. The failing `test/fir-statusmap.test.mjs` check expects `#5B8DEF` but receives `undefined` for an approved CSS token. This status-map token failure is unrelated to this background-only CSS change; the protected chart and status-map styles were not modified.
- `git diff --check` — passed (Git printed line-ending conversion warnings for pre-existing dirty files).
- Browser — responsive mapping, dark/light isolation, theme persistence, and 13 operator/admin page checks passed.

## Narrow viewport crop correction

Live browser review identified that at 360–780px the app body grows to roughly 2,300–2,560px while the user scrolls the page. With the prior `scroll` attachment, `cover` scaled the portrait art to that full document height, cropping most of its width. The new max-width 780px rule anchors only the background to the viewport. The image asset and all dashboard components remain unchanged.

Before/after screenshots were captured at 360×800, 390×844, 430×932, 600×900, 720×900, 768×1024, 779×900, and 780×900. Browser computed-style checks confirmed `scroll` before and `fixed` after at each width. A 390×844 screenshot at `scrollY=900` also confirmed that the art stays viewport-aligned while the document scrolls. Above 780px the original `scroll` attachment remains active; the 13-viewport responsive matrix passed with the expected image asset at every size. See [crop-fix verification data](screenshots/crop-fix/VERIFICATION.json).

No commit, push, or deployment was made. Work is stopped here for owner visual approval.
