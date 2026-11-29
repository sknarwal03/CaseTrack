# Phase 2 Verification Report

## Browser verification

- Chromium E2E passed across all 19 required viewport widths in both themes: **38/38 surface and geometry combinations**.
- Captured **38 before and 38 after full viewport screenshots**, plus **8 before and 8 after topbar-only closeups** at 768, 1024, 1366, and 1536px.
- Topbar measured 56px high through 1023px and 60px from 1024px; width matched the viewport in every case. Lower radius stayed 15px, bottom border stayed 1px, z-index stayed 30, and existing responsive positioning remained intact.
- Backdrop filter computed as `blur(22px) saturate(1.55)` in both themes. Surface background color remains transparent in supported browsers; the existing wallpaper therefore remains visible through the layered fill.
- All **36 widths above 360px** had no horizontal document overflow. At 320px and 360px, the existing 372px document width remains; details are documented in [VIEWPORT-MATRIX.md](VIEWPORT-MATRIX.md). This separate pre-existing narrow-header issue was not changed.
- Notification panel opened and closed; profile menu opened and closed with Escape; theme toggle changed theme and persisted after reload; search remained focusable.
- Light/dark CSS logo dimensions and control layout were the same. The previously accepted 2.07% source-art width difference remains unchanged.
- Actual authenticated laptop browser access was unavailable. The browser matrix ran in an authenticated local E2E session against Auth/Firestore emulators and a synthetic account only.

## Build and tests

| Command | Result |
|---|---|
| `npm run build` | Pass. Vite completed; it emitted the existing warning about chunks above 500 kB. |
| `npm test` | 62 passed, 1 failed, out of 63. The unrelated FIR Status Map token test still expects `#5B8DEF` and receives `undefined` at `test/fir-statusmap.test.mjs:60`. This remains outside the topbar scope. |
| `git diff --check` | Pass. Git printed line-ending conversion notices for existing working-tree files; no whitespace errors. |

## Counts and limitations

- Viewport/theme material and geometry checks: **38 passed, 0 failed**.
- Horizontal overflow checks above the declared narrow-width exception: **36 passed, 0 failed**.
- Existing 320–360px overflow observations: **2 documented, unchanged, out of scope**.
- Cropped theme/viewport screenshots: **16 captured** (8 before + 8 after).
- Blocked: **1 actual-laptop visual check**, because no authenticated desktop browser session was connected.

The existing pie chart, sidebar, other dashboard sections, controls, JavaScript behavior, Firebase configuration, and business logic were not modified. No commit, push, or deployment was performed.
