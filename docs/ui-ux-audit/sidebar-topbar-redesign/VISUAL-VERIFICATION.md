# Visual Verification

Authenticated Chromium screenshots were captured from the running local app at 100% browser zoom. The same 11 viewport sizes were checked in dark and light themes; at narrow viewports the existing drawer was opened for screenshots so the sidebar art and navigation are visible.

## Measured shell geometry

| Viewport | Sidebar | Brand / topbar | Art box | Sidebar scroll | Art position |
|---|---:|---:|---:|---|---|
| 1366×768 desktop | 244×768 at (0,0) | 60px / 60px | 244px wide, 214.3px high | none | below nav, flush to rail bottom |
| 1024×480 short desktop | 244×480 at (0,0) | 60px / 60px | 244px wide, 214.3px high | none | below compact nav, flush to rail bottom |
| 320×568 mobile drawer | 264×568 at (0,0) while open | 56px / 56px | 264px wide, 232.0px high | none | below nav, flush to rail bottom |
| 1024×400 short desktop | 244×400 at (0,0) | 60px / 60px | hidden | none | all nav items remain visible |
| 320×400 mobile drawer | 264×400 at (0,0) while open | 56px / 56px | hidden | none | all nav items remain visible |

The natural source ratio is 1338/1175 = 1.138723. At the representative sizes the rendered ratio matches within 0.0001. The CSS background image is `none`; the art image has `pointer-events:none` and is below navigation in layout order. At 440px viewport height and below the decorative image is hidden to protect nav visibility.

The run also checked 360×640, 390×844, 768×1024, 1024×768, 1280×720, 1440×900, 1920×1080, and 1848×851 in both themes. The topbar stays at viewport top on mobile and the main content remains independently scrollable on desktop. Dashboard content was left unchanged.
