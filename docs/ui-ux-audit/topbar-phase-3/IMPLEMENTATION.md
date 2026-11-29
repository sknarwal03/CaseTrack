# CaseTrack Topbar Redesign — Phase 3

## Scope and modified application files

Phase 3 changes only the existing AI Assistant link styling and its visible label. The approved Phase 1 topbar glass, Phase 2 search treatment, Phase 2A placeholder/responsive search rules, and the remaining topbar controls were preserved.

- `assets/js/shared-layout.js`: visible link label changed to `CaseTrack AI`. Existing href, title, aria-label, sparkle SVG and navigation behavior remain unchanged.
- `assets/css/shared.css`: Phase 3 rules appended for `.topbar .ai-topbar-button` and its existing SVG. No earlier phase selectors were edited.

No dialog logic, API setup, Firestore, permissions, or dependencies changed.

## Implementation details

- Replaced the purple gradient with a restrained translucent teal/deep-blue gradient, a thin translucent border, a soft inset upper highlight, and a low cyan-blue ambient shadow.
- Label uses 13px, weight 600, and stays on one line. The existing sparkle icon is retained with a subtle cyan-white color and the existing spacing.
- Existing 38px height and 999px pill radius are preserved. Width grows only to fit the new label; the search flexes to accommodate it.
- Hover brightens the surface and border. Active uses a restrained pressed fill and inset shadow. Keyboard focus-visible receives a clear cyan outline.
- State transitions use 200ms. Reduced-motion preference disables transitions.
- Both light and dark themes use deep blue-green glass with slightly different tints for the topbar surface.

## Verification

- Captured before/after Dashboard screenshots in both themes at 872×768, 1024×768, 1280×768, 1366×768, and 1536×864.
- Captured default, hover, active, and keyboard focus-visible states at 872×768 in both themes.
- Authenticated Playwright matrix passed: label and typography, button height/radius, icon and text bounds, neighboring-control gap, header alignment, no horizontal overflow, and unchanged computed styles for the approved topbar, search bar, logo, theme toggle, notifications, and avatar. The 872px responsive header remains at its existing 56px; wider tested headers remain 60px.
- AI prototype browser test passed: the existing dialog opens, accepts a generic command, and closes with Escape.
- Text and icon remain clearly legible against the deep teal/blue surface in both themes; focus ring is visible in the keyboard screenshot.
- `npm run build`: passed; Vite printed its existing large-chunk advisory.
- `npm test`: 62 passed, 1 pre-existing failure in `test/fir-statusmap.test.mjs:47`: it expects the `#5B8DEF` status-map CSS token but receives `undefined`. Phase 3 did not change status-map code.
- `git diff --check`: passed.

## Evidence files

- `before-styles.json` and `after-styles.json` contain computed styles and layout measurements at all requested sizes/themes.
- `screenshots/before/` and `screenshots/after/` contain the ten requested screenshot pairs.
- `screenshots/states/` contains default, hover, active, and focus-visible screenshots for both themes.
