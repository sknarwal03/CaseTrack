# Functional Test Report

## Authenticated browser regression

`e2e/playwright/sidebar-topbar-visual.spec.js` runs against the local app with Firebase Auth and Firestore emulators and a synthetic authenticated user.

Latest result: **passed (1 Playwright test)**. It captured 26 dark/light screenshots across 13 viewports and verified:

- Exactly one active nav route and role-gated Admin visibility.
- Hover state remains separate from active state.
- Theme toggle and persisted theme selection.
- Notification panel open/close.
- Profile dropdown and logout.
- Global search accepts input.
- Sidebar art loads, keeps its natural ratio, stays below nav, and does not intercept pointer events.
- Eight navigation items remain present; no sidebar scroll or document horizontal overflow.
- Sidebar/topbar heights align (60px desktop, 56px compact); mobile drawer opens/closes; desktop content scrolls independently.

This visual-only task changed no route handlers, search logic, notification logic, theme logic, profile/logout handlers, authentication, authorization, or Firestore code.

## Build

`npm run build`: **passed** after registering the cutout asset with Vite. Vite emitted its existing advisory about large shared Firebase/PDF/XLSX bundles.

The broader `npm test` suite was not rerun for this visual-only change. The existing documented result from an earlier run was 62 passing and one unrelated status-map CSS token failure.
