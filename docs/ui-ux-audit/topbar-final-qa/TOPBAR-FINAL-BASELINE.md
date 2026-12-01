# Topbar final baseline

Status: **UI freeze pending** — the requested visual verification is incomplete. Overall release readiness remains **NOT READY**, separately from the UI status.

The owner-approved frozen baseline is the existing liquid-glass topbar in both themes, including its background, branding, search, AI button, theme and notification controls, profile image, responsive layouts and interaction states. Preserve the current design, CSS, assets, dimensions and interaction styles. Future Topbar design changes require explicit owner approval. Existing specific protection for the theme and notification controls in AGENTS.md remains in force.

Retained implementation: `assets/js/shared-layout.js`, `assets/css/shared.css`, referenced branding and profile assets, and shared responsive and interaction-state styles. No changes were made to the dashboard pie chart.

CSS cleanup: removed three rules in `assets/css/shared.css` that were immediately overridden by later rules with the same selectors: the obsolete AI wave clip-path, duplicate search border reset, and superseded light search-focus shadow. Active declarations were retained.

Verification: live signed-in Chrome dashboard visually compared before and after at desktop (1366px window) and a narrow window (about 596px), in both themes; no obvious topbar visual change observed. Theme switching was exercised. Tablet and phone-sized viewports, full hover/pressed-state checks and exact overflow measurements were not verified in this pass, so visual equivalence at those sizes is not established. `npm run build` passed with chunk-size warnings; `git diff --check` passed. No screenshots of live user data were saved.

Known UI issue: prior isolated audit CT-TB-QA-004 observed the search placeholder disappearing at 320px. It was not rechecked or changed in this pass. The issue remains open for owner review; no fix has been approved in this freeze.

Follow-up verification: The live signed-in dashboard was reachable, but Chrome responsive emulation did not expose usable 320px or tablet viewport controls through the available computer-use connection. Those viewport checks and a full basic hover/pressed visual check remain pending. The earlier isolated 320px placeholder finding has not been freshly verified. No design or application files were changed during this follow-up. The design is frozen by owner approval; pending checks are not marked as passed and release status remains separate.
