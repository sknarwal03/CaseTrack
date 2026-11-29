# Responsive branding breakpoint

## Existing rule

- The topbar `<picture>` source in `assets/js/shared-layout.js` selects the standalone icon for `(max-width: 1023px)`.
- At 1024 px and above, the `<img>` fallback selects the horizontal logo.
- No container-query rule is used for branding.
- Current CSS sizes the compact art at 32×32 px through 479 px and 36×36 px from 480 through 1023 px. Horizontal slots are 165×38 px at 1024–1199 px and 190×44 px from 1200 px upward.

Therefore, **B = 1024 px** as the first icon + text width. The source rule predicts:

| Width | Expected mode | Theme asset | Prior browser evidence |
|---:|---|---|---|
| B−1 = 1023 | Icon only | Light/dark icon | Not captured |
| B = 1024 | Icon + text | Light/dark horizontal logo | Captured in prior authenticated local E2E matrix |
| B+1 = 1025 | Icon + text | Light/dark horizontal logo | Not captured |

These are source-predicted edge outcomes, not fresh live verifications. The requested six edge/theme combinations remain blocked until an authenticated browser can be controlled.

