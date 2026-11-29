# Screenshot Index and Visual Comparison

Captured from the running local app in Chromium at 100% zoom with a synthetic authenticated user. `screenshots/before/dark-1366x768.png` is the scenic-wallpaper implementation; `screenshots/after/dark-1366x768.png` is the transparent cutout implementation at the same viewport.

| Approved reference | Before: scenic wallpaper | After: bottom cutout |
|---|---|---|
| ![Approved reference](screenshots/reference.png) | ![Before dark 1366×768](screenshots/before/dark-1366x768.png) | ![After dark 1366×768](screenshots/after/dark-1366x768.png) |

## Light theme comparison

| Before: light | After: light |
|---|---|
| ![Before light 1366×768](screenshots/before/light-1366x768.png) | ![After light 1366×768](screenshots/after/light-1366x768.png) |

## Responsive cutout

![After, mobile drawer open at 390×844](screenshots/after/dark-390x844.png)

The Playwright run refreshed `screenshots/after/` with dark and light screenshots for 320×400, 320×568, 360×640, 390×844, 768×1024, 1024×400, 1024×480, 1024×768, 1280×720, 1366×768, 1440×900, 1920×1080, and 1848×851. The before set remains available in `screenshots/before/`.

The 244px desktop rail and 60px desktop / 56px compact headers follow the existing shared-shell layout. The approved reference has a wider rail and taller header. The current dashboard hero, KPIs, charts, and page data differ from the reference and remain unchanged as requested.
