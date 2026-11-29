# Implementation Plan and Completion Notes

## Current visual correction

1. Replaced the full-height scenic wallpaper with the supplied transparent cutout, stored as `assets/images/sidebar-police-cutout.png` and imported as a Vite URL.
2. Removed the previous sidebar scenic background declarations and overlay pseudo-layer. The sidebar uses the existing `--page-bg` theme token.
3. Anchored the decorative image after the navigation in the shared sidebar markup. It is non-interactive, uses intrinsic dimensions with max bounds, and hides only when the viewport is 440px high or less.
4. Retained existing sidebar width, shared shell, header sizes, independent main scrolling, and mobile drawer rules. Global topbar behavior and functionality remain unchanged in this correction.
5. Updated the authenticated browser regression to assert transparency asset load, natural proportions, no overlap, no pointer interception, visible navigation, fixed shell, and existing interactions.
6. Refreshed the existing verification reports and after screenshots.

## Boundaries

- Dashboard hero, KPI cards, charts, pie chart, FIR records, page components, Firestore data/rules, and business logic were not edited for this correction.
- No deployment, commit, push, or design freeze was performed. Visual approval remains with the owner.
