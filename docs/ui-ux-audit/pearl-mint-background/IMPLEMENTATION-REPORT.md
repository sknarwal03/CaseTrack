# Pearl Blue–Mint Light Theme Background — Implementation Report

**Status:** Implemented and verified; stopped for owner visual approval.  
**Theme scope:** Authenticated light theme only. Existing Navy–Emerald dark theme is preserved.  
**Browser:** Chromium via Playwright against the isolated Vite E2E server and production preview.  
**Date:** 2026-11-29.

## Implementation

Integrated the six owner-approved sRGB WebP assets into the existing shared authenticated-page canvas. The light background uses a pearl fallback (`#e8f4fa`), centered `cover`, no-repeat, and breakpoint-specific sources. At widths up to 780px, the background is fixed to the viewport so long portrait pages do not enlarge the artwork against their full document height; normal page scrolling remains enabled.

A persisted-light reload initially painted one dark frame because the existing theme preference was applied by a deferred module. To satisfy the no-flash requirement, authenticated HTML pages now set a root `theme-light` marker synchronously before the shared stylesheet loads. Shared theme switching keeps that marker synchronized with the existing body class and localStorage preference. This changes only background theme selection timing; it does not change authentication, storage format, or theme controls. Login and password pages were left out of this bootstrap and do not receive the artwork.

### Responsive asset mapping

| Condition | Asset | Native dimensions | File size |
|---|---|---:|---:|
| Portrait, up to 599px | `background-light-mobile.webp` | 1080 × 1920 | 51.2 KiB |
| Portrait, 600–1280px | `background-light-tablet-portrait.webp` | 800 × 1280 | 31.0 KiB |
| Landscape, up to 1280px | `background-light-tablet-landscape.webp` | 1280 × 800 | 29.3 KiB |
| 1281–1599px | `background-light-laptop.webp` | 1366 × 768 | 29.9 KiB |
| 1600px+ | `background-light-desktop.webp` | 1920 × 1080 | 48.7 KiB |
| 2560px+, or 1600px+ at DPR 2+ | `background-light-4k.webp` | 3840 × 2160 | 149.3 KiB |

All approved files remain unchanged. The app requests only the currently selected WebP at a given viewport; PNG masters are not used at runtime. Asset measurements and computed cover crop per side are in [VISUAL-VERIFICATION.json](VISUAL-VERIFICATION.json).

## Responsive visual verification

Before and after viewport screenshots are saved under [screenshots/before](screenshots/before/) and [screenshots/after](screenshots/after/). There are 23 before and 23 after captures: the 21 requested sizes plus the owner laptop (1366 × 577) and reduced ChatGPT-panel viewport (872 × 577). Screenshot dimensions match the requested CSS viewport dimensions.

All 23 after captures were visually inspected. Both edge curves remain visible, the center remains clear, and the translucent content surfaces retain legibility. The CSS scales uniformly with `cover`; it crops center-aligned edges where aspect ratios differ and does not distort the artwork. At 779px and 780px the tablet-landscape artwork is fixed to the viewport; at 781px it returns to normal page-canvas attachment. The background stays in place during a 700px mobile page scroll, while document scrolling continues normally.

The document root has no horizontal overflow at any tested viewport. The body’s scroll width is larger than the viewport at some narrow sizes because existing dashboard controls/content extend beyond it, while the document’s horizontal overflow is clipped by existing layout CSS. The clearest instance is topbar control clipping/overlap in narrow mobile screenshots. That is an existing component issue outside this background-only request and was not altered.

Detailed dimensions, selected assets, rendering layer, computed styles, crop measurements, scrolling, both-curve visibility, readability, and per-viewport result are in [RESPONSIVE-VERIFICATION.json](RESPONSIVE-VERIFICATION.json) and [VISUAL-VERIFICATION.json](VISUAL-VERIFICATION.json).

## Theme, coverage, and PWA checks

- Light preference persisted through reload and navigation; only the selected light asset was requested on first paint.
- Dark preference persisted through toggle, reload, and navigation; only the existing dark asset was requested.
- No wrong-theme background was sampled in the first animation frames after reload.
- High-DPR checks passed at 1366 × 768, 1536 × 864, 1600 × 900, and 1920 × 1080 at DPR 2. The 4K asset is selected from 1600px width at DPR 2; 1536px remains on the laptop asset.
- Operator and admin coverage is recorded in [PAGE-COVERAGE.json](PAGE-COVERAGE.json). Login, admin-login, password-setup, and password-change pages remain outside the background selector.
- Production preview resolved the hashed WebP asset (HTTP 200, `image/webp`, 30,670 bytes). Existing service worker registered at `/CaseTrack/`, cached it in `casetrack-shell-v6`, and returned it successfully while offline. No service-worker code or PWA policy was changed. Full results are in [THEME-AND-PWA-VERIFICATION.json](THEME-AND-PWA-VERIFICATION.json).

Dark-theme comparison captures at 390 × 844, 780 × 577, 781 × 577, 1366 × 768, and 3840 × 2160 are in [screenshots/after/dark-regression](screenshots/after/dark-regression/).

## Validation

| Check | Result |
|---|---|
| `npm run build` | PASS. Vite production build completed. Existing large-chunk advisory remains. |
| `npm test` | 62/63 passed. The sole failure is the documented unrelated FIR Status Map token assertion: expected `#5B8DEF`, actual `undefined`. Not changed. |
| `git diff --check` | PASS; no whitespace errors. Git printed existing LF-to-CRLF working-copy notices. |
| Responsive browser screenshots | PASS, 23/23 after captures; all visually inspected. |
| Theme persistence / no-flash | PASS after adding pre-stylesheet marker. |
| PWA asset path and caching | PASS in production preview. |
| Pie chart protection | Preserved; no chart markup, logic, or chart-specific CSS touched. |

## Files changed for this task

- `assets/css/shared.css` — light-only responsive background rules and ≤780px viewport-fixed behavior.
- `assets/js/shared-layout.js` — synchronizes the root marker when existing theme changes.
- 13 authenticated page HTML files: `admin-panel.html`, `all-judges.html`, `cases.html`, `dashboard.html`, `disposed-cases.html`, `fir-index.html`, `fir-register.html`, `fir-statusmap.html`, `manage-io.html`, `po-cases.html`, `register-diary.html`, `report.html`, and `settings.html` — synchronous marker before shared CSS.
- `docs/ui-ux-audit/pearl-mint-background/` — responsive matrices, page coverage, report, and before/after screenshots.

No image assets, dark-theme styles, pie chart files, data, authentication rules, dependencies, or PWA implementation files were changed. No commit, push, or deployment was performed.

## Owner review

Implementation and verification are complete. Awaiting visual approval before any follow-up changes.