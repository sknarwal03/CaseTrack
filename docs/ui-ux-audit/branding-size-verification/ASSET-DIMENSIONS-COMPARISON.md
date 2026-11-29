# Branding asset dimensions and visual bounds

Measurements were read from the original WebP files in `assets/images/branding/`. A browser decoded each image into a canvas and measured alpha bounds. “Visible bounds” use alpha **greater than 16/255** to exclude faint compression/edge halos. “Strict transparent edge” records the number of fully transparent pixels between the image edge and the first/last pixel with alpha greater than zero. The assets themselves were not edited.

## Source pixel measurements

| Asset | Natural size | Aspect ratio | Strict transparent edges L/T/R/B | Visible bounds at alpha >16 (x,y,w,h) | Visible margins at alpha >16 L/T/R/B |
|---|---:|---:|---:|---:|---:|
| `casetrack-logo-dark.webp` | 1850×530 | 3.4906:1 | 1 / 1 / 24 / 0 px | 30,32,1792,472 | 30 / 32 / 28 / 26 px |
| `casetrack-logo-light.webp` | 1635×525 | 3.1143:1 | 4 / 0 / 4 / 0 px | 46,52,1565,421 | 46 / 52 / 24 / 52 px |
| `casetrack-icon-dark.webp` | 520×520 | 1:1 | 6 / 6 / 0 / 17 px | 15,22,490,472 | 15 / 22 / 15 / 26 px |
| `casetrack-icon-light.webp` | 525×525 | 1:1 | 4 / 0 / 0 / 0 px | 46,52,438,421 | 46 / 52 / 41 / 52 px |

Alpha >0 includes extremely faint pixels, so those strict edge values are not the same as perceptual padding. The >16 bounds show the visible-area difference more clearly.

## Horizontal-logo components at alpha >16

The logo artwork was split at 29% of the source width to isolate the shield from the wordmark/subtitle group.

| Asset | Visible shield/icon bounds | Visible wordmark bounds |
|---|---:|---:|
| Dark horizontal logo | 490×472 px | 1252×278 px |
| Light horizontal logo | 428×421 px | 1137×260 px |

## Rendered dimensions in the existing CSS slots

CSS uses `object-fit: contain` and left/center alignment. The CSS `<img>`/picture slot itself has the same dimensions in either theme. The painted source image and visible alpha bounds are smaller inside that slot because the source logos have different aspect ratios and transparent margins.

| Slot | Theme | Painted image area from `contain` | Visible complete art | Visible shield/icon | Visible wordmark |
|---:|---|---:|---:|---:|---:|
| 190×44 | Dark | 153.6×44 px | 148.8×39.1 px | 40.7×39.2 px | 103.9×23.1 px |
| 190×44 | Light | 137.0×44 px | 131.2×35.3 px | 35.9×35.3 px | 95.3×21.8 px |
| 165×38 | Dark | 132.6×38 px | 128.5×33.8 px | 35.1×33.8 px | 89.8×19.9 px |
| 165×38 | Light | 118.3×38 px | 113.2×30.5 px | 30.9×30.5 px | 82.4×18.8 px |

| Icon slot | Theme | Visible artwork at alpha >16 |
|---:|---|---:|
| 36×36 | Dark | 33.9×32.7 px |
| 36×36 | Light | 30.0×28.9 px |
| 32×32 | Dark | 30.2×29.0 px |
| 32×32 | Light | 26.7×25.7 px |

These visible dimensions are calculated from source alpha bounds and the existing CSS `contain` scale. They are not a fresh live-Dashboard `getBoundingClientRect()` capture. The prior browser audit measured the CSS slot; a fresh authenticated browser session is required to verify current computed styles.

## Optical alignment

The image content uses `object-position: left center`. At alpha >16, the dark horizontal artwork’s vertical centroid is about 0.25 CSS px below the source center in a 44 px-high slot; the light horizontal artwork is centered. In a 36 px icon slot, the dark artwork is about 0.14 px above center and the light artwork is centered. These centering offsets are negligible compared with the 3.8–4.8 px icon-size differences.

## Comparison screenshots

- [Horizontal logos in identical 190×44 CSS slots](screenshots/assets/horizontal-logo-190x44-side-by-side.png)
- [Icons in identical 36×36 CSS slots](screenshots/assets/compact-icon-36x36-side-by-side.png)
- [1366 px topbar crop from prior authenticated local E2E captures](screenshots/assets/brand-crop-1366x60-dark-light-prior-e2e.png)
