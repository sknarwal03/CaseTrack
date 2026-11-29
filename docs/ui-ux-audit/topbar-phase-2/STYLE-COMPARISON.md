# Before / After Style Comparison

Computed baseline values were captured before the CSS edit in [BASELINE-COMPUTED-STYLES.json](BASELINE-COMPUTED-STYLES.json). The after matrix is in [AFTER-COMPUTED-STYLES.json](AFTER-COMPUTED-STYLES.json). Captures at 768, 1024, 1366, and 1536px are indexed in [SCREENSHOT-INDEX.md](SCREENSHOT-INDEX.md).

| Surface property | Before | After |
|---|---|---|
| Backdrop filter | `blur(18px) saturate(148%)` | `blur(22px) saturate(155%)` |
| Background layers | 4 layers: top sheen, blue radial, mint radial, theme fill | 5 layers: directional upper-left specular, upper edge, blue reflection, mint lower-edge refraction, theme fill |
| Light base fill alphas | `.74 / .62 / .72` | `.62 / .52 / .61` |
| Dark base fill alphas | `.76 / .69 / .76` | `.67 / .59 / .67` |
| Lower radius | 15px | 15px |
| Bottom edge | 1px | 1px |
| Shadow | One 6px ambient shadow and three inset highlights | 7px soft directional shadow, 1px contact shadow and three inset edge/reflection layers |
| Topbar height / width | 56px through 1023px, then 60px; viewport width | Preserved; verified across all requested widths |
| Position / stack | Existing responsive position, z-index 30 | Preserved |

Only the topbar's material declarations changed. Child controls retain their existing CSS; no selectors for the logo, search, AI, theme, notification, or profile controls were edited.
