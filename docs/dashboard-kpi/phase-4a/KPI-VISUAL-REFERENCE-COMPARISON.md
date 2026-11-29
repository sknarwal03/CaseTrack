# KPI Visual Reference Comparison

Approved owner image: [approved-kpi-reference.webp](screenshots/approved-kpi-reference.webp), 1536×864. Reference measurements below are visual estimates from the raster, not recovered CSS. The image contains five illustrative cards; current six-card structure is preserved and reference numbers were not used as data.

## Reference appearance

Approximate KPI row bounds x=303–1503, y=300–409. Five cards appear about 228×109px with ~16px gaps. Distinct blue/cyan/green/amber/violet accents, 60–64px circular icon containers, ~30px values, ~16px titles, translucent glass, blur, luminous edges/shadow, and colored bottom waves. Exact radii, gradients, opacity and blur cannot be recovered from pixels.

## Current source in isolated E2E emulator

At 1536×864: six equal columns in ~1199×108px KPI row at (304,301), each ~188×108px, 14px gaps; 12px padding; 22px radius; layered teal gradients; `blur(8px) saturate(1.18)`; 1px translucent border; layered shadows; 50px icons; values 26.1px/700; titles 12px/650; subtitles 10px/400. A visible lower wave is absent. The card surface is shared teal with accent mostly in the icon. At 1280px cards are ~145.5px wide; 1440 ~172.2; 1920 ~252.2.

| Attribute | Reference | Current emulator | Assessment |
|---|---|---|---|
| Count/layout | Five in one row | Six in one row at 1536 | Required six-card preservation; less width per card |
| Spacing | ~16px estimate | 14px measured | Small difference |
| Glass | Strong translucent glow/edge | Translucent teal, 8px blur and layered shadow | Glass exists; reference reads more luminous/color differentiated |
| Icon/type | ~60–64px icons, ~30px value, ~16px label | 50px, 26.1px, 12px | Confirmed hierarchy opportunity |
| Accent/wave | Distinct color per card; bottom waves | Mostly common teal surface; no wave | Confirmed visual enhancement, not functional defect |
| Content fit | Minimal reference card copy | Current subtitles ellipsize; filters/details extend below box | Confirmed usability issue; see responsive report |

Current computed metrics are not live-account measurements. Reference numbers remain illustrative only. No fix was made.
