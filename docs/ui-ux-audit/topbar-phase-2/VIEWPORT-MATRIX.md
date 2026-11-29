# Responsive Viewport Matrix

Measured in Chromium using the local authenticated E2E fixture. Height was 768px for the 19 requested widths; both themes were loaded from the saved `caseTrackTheme` preference. Each row represents a light and a dark check (38 combinations total). Detailed per-theme DOM rectangles and computed styles are in [AFTER-COMPUTED-STYLES.json](AFTER-COMPUTED-STYLES.json).

| Width | Topbar | Branding | Brand-to-search clearance | Document width | Light / Dark result |
|---:|---:|---|---:|---:|---|
| 320 | 320 × 56 | Icon, 32px | 4px | 372px | Glass/layout pass; existing narrow overflow |
| 360 | 360 × 56 | Icon, 32px | 4px | 372px | Glass/layout pass; existing narrow overflow |
| 390 | 390 × 56 | Icon, 32px | 7px | 390px | Pass |
| 414 | 414 × 56 | Icon, 32px | 7px | 414px | Pass |
| 480 | 480 × 56 | Icon, 36px | 7px | 480px | Pass |
| 560 | 560 × 56 | Icon, 36px | 7px | 560px | Pass |
| 767 | 767 × 56 | Icon, 36px | 7px | 767px | Pass |
| 768 | 768 × 56 | Horizontal, 142 × 32px | 7px | 768px | Pass; breakpoint verified |
| 769 | 769 × 56 | Horizontal, 142 × 32px | 7px | 769px | Pass |
| 820 | 820 × 56 | Horizontal, 142 × 32px | 10px | 820px | Pass |
| 980 | 980 × 56 | Horizontal, 142 × 32px | 10px | 980px | Pass |
| 1023 | 1023 × 56 | Horizontal, 142 × 32px | 10px | 1023px | Pass |
| 1024 | 1024 × 60 | Horizontal, 165 × 38px | 20px | 1024px | Pass |
| 1200 | 1200 × 60 | Horizontal, 190 × 44px | 20px | 1200px | Pass |
| 1280 | 1280 × 60 | Horizontal, 190 × 44px | 20px | 1280px | Pass |
| 1366 | 1366 × 60 | Horizontal, 190 × 44px | 20px | 1366px | Pass |
| 1440 | 1440 × 60 | Horizontal, 190 × 44px | 20px | 1440px | Pass |
| 1536 | 1536 × 60 | Horizontal, 190 × 44px | 20px | 1536px | Pass |
| 1920 | 1920 × 60 | Horizontal, 190 × 44px | 20px | 1920px | Pass |

## Existing 320–360px overflow

At both 320px and 360px, `document.body.scrollWidth` measured 372px. The profile control extends to x=372.1px, and the search area is only 21px wide. This narrow-header overflow is outside this surface-only phase and was not changed. From 390px onward all 36 theme/viewport checks measured document width equal to viewport width, with no horizontal overflow.

## Breakpoint and parity

The icon-only source remains active through 767px; the horizontal image source is active from 768px upward. Theme changes swap only the corresponding light/dark source. Measured CSS image dimensions were identical between themes at all widths. The existing 2.07% horizontal artwork-width difference between normalized light/dark source files remains accepted under Phase 1A; the topbar sizing CSS is shared.

Topbar height, width, border-box sizing, lower radius, 1px bottom edge, position, and z-index assertions passed in all 38 combinations. The topbar surface did not cause clipping or new overflow. The profile and notification dropdowns opened, theme switching persisted after reload, and the search input remained focusable.
