# Viewport verification matrix

**Evidence note:** the live authenticated browser could not be controlled in this session. Rows marked “prior E2E” use actual browser measurements and screenshots from the previous authenticated local E2E audit at 768 px height; they are historical, not fresh live checks. The requested 414 px and 1280 px widths were not captured previously. A fresh authenticated matrix therefore remains incomplete.

For measured rows, `slot` is the actual `<picture>` CSS box; `visible art/icon/wordmark` is the source alpha>16 bound scaled with the image's `object-fit: contain` geometry. Gaps are actual measured distances in the prior browser between brand slot and search, and search and right controls. `bodyScrollWidth` is included to expose the narrow-width overflow.

| Viewport | Theme | Asset / mode | Slot (px) | Visible art (px) | Icon (px) | Wordmark (px) | Brand container x..right / width | Brand-to-search / search-to-controls (px) | Body scroll width | Evidence/status |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|---|
| 320x768 | light | `casetrack-icon-light.webp` / icon only | 32x32 | 26.7x25.7 | 26.7x25.7 | n/a | 52..88 / 36 | 4 / 4 | 372 (+52) | Historical authenticated local E2E; not fresh live |
| 320x768 | dark | `casetrack-icon-dark.webp` / icon only | 32x32 | 30.2x29 | 30.2x29 | n/a | 52..88 / 36 | 4 / 4 | 372 (+52) | Historical authenticated local E2E; not fresh live |
| 360x768 | light | `casetrack-icon-light.webp` / icon only | 32x32 | 26.7x25.7 | 26.7x25.7 | n/a | 52..88 / 36 | 4 / 4 | 372 (+12) | Historical authenticated local E2E; not fresh live |
| 360x768 | dark | `casetrack-icon-dark.webp` / icon only | 32x32 | 30.2x29 | 30.2x29 | n/a | 52..88 / 36 | 4 / 4 | 372 (+12) | Historical authenticated local E2E; not fresh live |
| 390x768 | light | `casetrack-icon-light.webp` / icon only | 32x32 | 26.7x25.7 | 26.7x25.7 | n/a | 63..99 / 36 | 7 / 7 | 390 | Historical authenticated local E2E; not fresh live |
| 390x768 | dark | `casetrack-icon-dark.webp` / icon only | 32x32 | 30.2x29 | 30.2x29 | n/a | 63..99 / 36 | 7 / 7 | 390 | Historical authenticated local E2E; not fresh live |
| 414x height unverified | light | `casetrack-icon-light.webp` / icon only | 32x32 | 26.7x25.7 | 26.7x25.7 | n/a | ? | n/a | ? | BLOCKED: no capture (not available) |
| 414x height unverified | dark | `casetrack-icon-dark.webp` / icon only | 32x32 | 30.2x29 | 30.2x29 | n/a | ? | n/a | ? | BLOCKED: no capture (not available) |
| 480x768 | light | `casetrack-icon-light.webp` / icon only | 36x36 | 30x28.9 | 30x28.9 | n/a | 63..103 / 40 | 7 / 7 | 480 | Historical authenticated local E2E; not fresh live |
| 480x768 | dark | `casetrack-icon-dark.webp` / icon only | 36x36 | 33.9x32.7 | 33.9x32.7 | n/a | 63..103 / 40 | 7 / 7 | 480 | Historical authenticated local E2E; not fresh live |
| 560x768 | light | `casetrack-icon-light.webp` / icon only | 36x36 | 30x28.9 | 30x28.9 | n/a | 63..103 / 40 | 7 / 7 | 560 | Historical authenticated local E2E; not fresh live |
| 560x768 | dark | `casetrack-icon-dark.webp` / icon only | 36x36 | 33.9x32.7 | 33.9x32.7 | n/a | 63..103 / 40 | 7 / 7 | 560 | Historical authenticated local E2E; not fresh live |
| 768x768 | light | `casetrack-icon-light.webp` / icon only | 36x36 | 30x28.9 | 30x28.9 | n/a | 63..103 / 40 | 7 / 7 | 768 | Historical authenticated local E2E; not fresh live |
| 768x768 | dark | `casetrack-icon-dark.webp` / icon only | 36x36 | 33.9x32.7 | 33.9x32.7 | n/a | 63..103 / 40 | 7 / 7 | 768 | Historical authenticated local E2E; not fresh live |
| 980x768 | light | `casetrack-icon-light.webp` / icon only | 36x36 | 30x28.9 | 30x28.9 | n/a | -6..238 / 244 | 10 / 10 | 980 | Historical authenticated local E2E; not fresh live |
| 980x768 | dark | `casetrack-icon-dark.webp` / icon only | 36x36 | 33.9x32.7 | 33.9x32.7 | n/a | -6..238 / 244 | 10 / 10 | 980 | Historical authenticated local E2E; not fresh live |
| 1024x768 | light | `casetrack-logo-light.webp` / icon + text | 165x38 | 113.3x30.5 | 31x30.5 | 82.3x18.8 | 0..244 / 244 | 20 / 20 | 1024 | Historical authenticated local E2E; not fresh live |
| 1024x768 | dark | `casetrack-logo-dark.webp` / icon + text | 165x38 | 128.5x33.8 | 35.1x33.8 | 89.8x19.9 | 0..244 / 244 | 20 / 20 | 1024 | Historical authenticated local E2E; not fresh live |
| 1200x768 | light | `casetrack-logo-light.webp` / icon + text | 190x44 | 131.2x35.3 | 35.9x35.3 | 95.3x21.8 | 0..244 / 244 | 20 / 20 | 1200 | Historical authenticated local E2E; not fresh live |
| 1200x768 | dark | `casetrack-logo-dark.webp` / icon + text | 190x44 | 148.8x39.2 | 40.7x39.2 | 103.9x23.1 | 0..244 / 244 | 20 / 20 | 1200 | Historical authenticated local E2E; not fresh live |
| 1280x height unverified | light | `casetrack-logo-light.webp` / icon + text | 190x44 | 131.2x35.3 | 35.9x35.3 | 95.3x21.8 | n/a | ? | n/a | BLOCKED: no capture (not available) |
| 1280x height unverified | dark | `casetrack-logo-dark.webp` / icon + text | 190x44 | 148.8x39.2 | 40.7x39.2 | 103.9x23.1 | n/a | ? | n/a | BLOCKED: no capture (not available) |
| 1366x768 | light | `casetrack-logo-light.webp` / icon + text | 190x44 | 131.2x35.3 | 35.9x35.3 | 95.3x21.8 | 0..244 / 244 | 20 / 20 | 1366 | Historical authenticated local E2E; not fresh live |
| 1366x768 | dark | `casetrack-logo-dark.webp` / icon + text | 190x44 | 148.8x39.2 | 40.7x39.2 | 103.9x23.1 | 0..244 / 244 | 20 / 20 | 1366 | Historical authenticated local E2E; not fresh live |
| 1440x768 | light | `casetrack-logo-light.webp` / icon + text | 190x44 | 131.2x35.3 | 35.9x35.3 | 95.3x21.8 | 0..244 / 244 | 20 / 20 | 1440 | Historical authenticated local E2E; not fresh live |
| 1440x768 | dark | `casetrack-logo-dark.webp` / icon + text | 190x44 | 148.8x39.2 | 40.7x39.2 | 103.9x23.1 | 0..244 / 244 | 20 / 20 | 1440 | Historical authenticated local E2E; not fresh live |
| 1920x768 | light | `casetrack-logo-light.webp` / icon + text | 190x44 | 131.2x35.3 | 35.9x35.3 | 95.3x21.8 | 0..244 / 244 | 20 / 20 | 1920 | Historical authenticated local E2E; not fresh live |
| 1920x768 | dark | `casetrack-logo-dark.webp` / icon + text | 190x44 | 148.8x39.2 | 40.7x39.2 | 103.9x23.1 | 0..244 / 244 | 20 / 20 | 1920 | Historical authenticated local E2E; not fresh live |

## Interpretation

- The light and dark assets use the same CSS slot for each width/theme pair, but the alpha-visible artwork differs (see [asset comparison](ASSET-DIMENSIONS-COMPARISON.md)).
- At 320 and 360 px, prior browser data measured `bodyScrollWidth=372 px`; the topbar?s right controls extend past the viewport. Brand/search and search/control rectangles did not intersect in those captures.
- At 980 px, the topbar brand container begins at x=?6 px because of its existing shell positioning; the compact icon itself remained within the visible slot in the prior screenshot.
- `documentWidth` matched the viewport width in all historical rows. That does not remove the body-level scroll-width overrun at 320 and 360 px.
- Widths 414 and 1280 are only projected from existing CSS rules in the table; no browser measurement or screenshot exists for them.
