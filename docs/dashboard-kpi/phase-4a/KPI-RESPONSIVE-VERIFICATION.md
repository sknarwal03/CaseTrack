# KPI Responsive Verification

The exact matrix ran in Playwright against the isolated authenticated synthetic Operator and demo Firebase emulators. **20 combinations tested; 20 pass six-card/no-horizontal-document-overflow assertions; 20 fail the complete content-fit criteria.** Forty screenshots (full page + KPI crop) are indexed. They show synthetic empty data, not live production values.

| ID | Viewport | Columns | First card | Themes | Page overflow | Content result |
|---|---|---:|---:|---|---:|---|
| V01 | 320×568 | 1 | 292×100px | Light/Dark | 0px | Fail: content overflows; subtitles ellipsized |
| V02 | 360×800 | 1 | 332×100px | Light/Dark | 0px | Fail: same |
| V03 | 390×844 | 1 | 362×100px | Light/Dark | 0px | Fail: same |
| V04 | 414×896 | 1 | 386×100px | Light/Dark | 0px | Fail: same |
| V05 | 768×1024 | 2 | 363×108px | Light/Dark | 0px | Fail: same |
| V06 | 1024×768 | 3 | 237.7×108px | Light/Dark | 0px | Fail: same |
| V07 | 1280×800 | 6 | 145.5×108px | Light/Dark | 0px | Fail: same |
| V08 | 1440×900 | 6 | 172.2×108px | Light/Dark | 0px | Fail: same |
| V09 | 1536×864 | 6 | 188.2×108px | Light/Dark | 0px | Fail: same |
| V10 | 1920×1080 | 6 | 252.2×108px | Light/Dark | 0px | Fail: same |

All 120 card observations (6×20) had content taller than the client card box; all six subtitles were ellipsized in every pair. Filters/details extend below the visible row. Touch dimensions of clipped controls could not be meaningfully verified. No horizontal overflow was detected. The live browser viewport/theme were not changed; live screenshot capture remains blocked.

Evidence pairs use `audit-emulator-{theme}-{width}x{height}-{full|kpi}.png`; see [Screenshot Index](SCREENSHOT-INDEX.md). Example: [dark 320 full](screenshots/audit-emulator-dark-320x568-full.png), [dark 320 KPI](screenshots/audit-emulator-dark-320x568-kpi.png), [light 1536 full](screenshots/audit-emulator-light-1536x864-full.png), [light 1536 KPI](screenshots/audit-emulator-light-1536x864-kpi.png). All settings were isolated to Playwright; no live theme/viewport restoration was required.
