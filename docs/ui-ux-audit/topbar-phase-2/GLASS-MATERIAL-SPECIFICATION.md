# Glass Material Specification

## Shared material behavior

| Property | Value |
|---|---|
| Backdrop | `blur(22px) saturate(155%)` (WebKit prefixed and standard declarations) |
| Radius | `0 0 15px 15px` |
| Perimeter | Existing 1px bottom edge; no added layout border |
| Reflection | 116-degree upper-left specular gradient, fading before the far edge |
| Top edge | Narrow white/cool highlight fading over 34–38px |
| Color reflections | Radial blue upper-left and mint lower-right layers |
| Lower refraction | Mint radial layer centered at 89% / 108%, softly clipped by gradient falloff |
| Shadow | 7px directional shadow, 1px contact shadow, inset perimeter, top highlight, and lower mint edge |
| Motion | None; no repainting animation |
| Unsupported backdrop filter | `background-image: none` with theme-specific opaque fallback surface |

## Light theme tokens

- Fill stops: `rgba(222,238,246,.62)`, `rgba(228,239,247,.52)`, `rgba(217,240,237,.61)`.
- Fallback: `rgba(224,239,246,.96)`.
- Specular: white at `.34` fading to `.12`, then transparent.
- Blue reflection: `rgba(115,177,213,.17)`.
- Mint refraction: `rgba(46,183,184,.16)`.
- Edge: `rgba(249,255,255,.72)`.
- Shadow: `0 7px 18px rgba(47,76,104,.10)`, `0 1px 2px rgba(52,92,115,.07)`, plus restrained white/mint inset highlights.

## Dark theme tokens

- Fill stops: `rgba(16,39,57,.67)`, `rgba(15,49,64,.59)`, `rgba(13,49,54,.67)`.
- Fallback: `rgba(17,43,59,.94)`.
- Specular: cool white at `.18` fading to `.065`, then transparent.
- Blue reflection: `rgba(45,153,190,.17)`.
- Mint refraction: `rgba(26,173,160,.17)`.
- Edge: `rgba(111,208,214,.32)`.
- Shadow: `0 7px 18px rgba(0,14,31,.13)`, `0 1px 2px rgba(0,14,31,.10)`, plus restrained blue-white/mint inset highlights.

These are gradient stop alphas, not a single composite-opacity measurement: the layers overlap to produce the glass effect while preserving the established pearl/icy-blue/mint and navy/emerald palettes.
