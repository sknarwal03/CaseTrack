# Asset Dimensions and Theme Comparison — Phase 1A

Measurements use the visible artwork bounding box at alpha > 16. Original measurements are from the four supplied PNG files; each WebP counterpart had the same original canvas dimensions. Normalized visual bounds were measured from the rendered WebP files in Chromium. PNG and WebP outputs now share the same respective canvas dimensions.

| Asset pair | Original Light canvas | Original Dark canvas | Original Light visible bounds | Original Dark visible bounds | Normalized Light canvas / visible bounds | Normalized Dark canvas / visible bounds | Visible dimension difference after |
|---|---:|---:|---:|---:|---:|---:|---:|
| Horizontal logo | 1635 × 525 | 1850 × 530 | 1565 × 421 | 1792 × 472 | 1850 × 530 / 1755 × 472 | 1850 × 530 / 1792 × 472 | width 2.07%; height 0% |
| Standalone icon | 525 × 525 | 520 × 520 | 438 × 421 | 490 × 472 | 520 × 520 / 490 × 472 | 520 × 520 / 490 × 472 | width 0%; height 0% |

## What changed

- Light artwork was uniformly enlarged to match the dark artwork's visible height. The artwork was not stretched; aspect ratios remain those of the source variants.
- Light and dark image canvases now match within each pair. The output PNGs are lossless; WebPs were re-encoded at maximum browser canvas quality with alpha retained.
- The icon pair now has identical measured visible bounds.
- The horizontal source variants have slightly different artwork aspect ratios (dark 3.797, light 3.718). Preserving each ratio leaves a 2.07% width difference after the height normalization. Eliminating that residual would require nonuniform scaling or clipping source artwork, so neither was applied. This means the requested <=1% acceptance threshold is not met for horizontal artwork width.

Files normalized: `casetrack-logo-{light,dark}.{png,webp}` and `casetrack-icon-{light,dark}.{png,webp}`. Sized favicon PNG variants were not changed.
