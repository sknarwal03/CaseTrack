# KPI Computed-Style Audit

## Provenance

Styles were collected through the existing Playwright E2E configuration, a fresh synthetic Operator, and `demo-casetrack-date-regression` Auth/Firestore emulators. No live account/data were used. Live native Chrome screenshot/DOM inspection was stopped by the browser URL verification safety error. Complete measurements for all cards at all 20 theme/viewport pairs are in [phase-4a-emulator-measurements.json](screenshots/phase-4a-emulator-measurements.json).

## Representative 1536×864 values (dark and light geometry identical)

| Property | Measurement |
|---|---|
| Grid | (304,301), 1198.98×108px; six columns ~188.16px; 14px gaps |
| Card | 188.16×108px; 12px padding; 22px radius; client height 106px; scrollHeight 204px |
| Background | Transparent base; radial highlights and layered teal gradient |
| Backdrop | `blur(8px) saturate(1.18)` |
| Border/shadow | 1px translucent border; layered outer/inset shadows |
| Icon | 50×50px circle |
| Value | 26.112px, weight 700, line-height 30.03px |
| Title | 12px, weight 650, line-height 14.16px |
| Subtitle | 10px, weight 400, line-height 12.5px; hidden overflow/ellipsis |

At 320×568, one column; card 292×100px. At 768 two columns, 1024 three, and 1280+ six. Card widths at 1280/1440/1536/1920 are ~145.5/172.2/188.2/252.2px. At all 20 combinations, all six cards overflow their client heights and their subtitles ellipsize. Document horizontal overflow remains zero. See the [1536 dark KPI crop](screenshots/audit-emulator-dark-1536x864-kpi.png).

These measurements describe the isolated current-source implementation, not the live user's browser session. Reference is a raster; exact CSS cannot be inferred. Live computed style remains blocked because screenshot access stopped with “could not determine the current browser URL”.
