# CaseTrack responsive Liquid Glass branding
Dark brand is the approved design; light brand is a matching generated variant.
All runtime artwork is under assets/images/branding/; PNG and lossless WebP have alpha transparency. The icon variants contain no wordmark.

## Install
Extract ZIP outside the project first. Copy the complete branding folder into the CaseTrack project's existing assets/images/ directory (create branding if needed).
Suggested Windows location:
E:\Projects\Case Management Codex\assets\images\branding\
If the actual Vite root differs, use its existing assets/images directory; do not create a duplicate CaseTrack folder. Keep README outside the runtime asset folder.

## Runtime selection
Use the existing app theme state (not OS preference alone). Use the matching dark or light horizontal WebP on wide layouts and matching icon WebP on compact layouts. PNG files are fallbacks; sized PNG icons are optional.
Suggested initial responsive sizes (CSS pixels; verify against actual layout):
- >= 1200: horizontal logo, height 40–44, width auto, max-width 190.
- 1024–1199: horizontal logo, height 38, max-width 165, or icon 36 if space is constrained.
- 768–1023: icon only, 36.
- 480–767: icon only, 32–36.
- 320–479: icon only, 32.
Respect available space and existing sidebar/topbar collapse rules. At any width where branding competes with search/actions, switch to the icon. Preserve the logo aspect ratio with object-fit: contain. Use accessible link name CaseTrack; avoid redundant alt text if link is labeled.

## Codex implementation task
Inspect shared layout and existing theme selectors, asset URL resolution (Vite base path), and responsive breakpoints. Integrate the matching theme assets in the existing topbar brand slot only; do not change topbar/sidebar dimensions, background, search, AI, interactions or other components. Use the no-text variant when the available brand space is insufficient. Do not apply CSS recoloring, stretch, extra glow/shadow or bake background into assets. Use existing theme switching logic; verify reload preference and no broken paths or flicker.
Check 320, 360, 390, 480, 560, 768, 820, 980, 1024, 1200, 1366, 1440, 1536, 1920 in both themes and report actual observed outcomes. Capture before/after and test no clipping/overlap/horizontal overflow, icon-only accessible naming and brand link behavior. Run build/tests and report failures separately. Do not change PWA manifest, Firebase or business logic, commit, push or deploy. Sized PNGs are for future optional favicon/PWA work only.
