# KPI Accessibility Audit

Live Chrome accessibility tree exposed six KPI cards, headings, selects, buttons, current filter values and the dark-theme toggle state. Live screenshot and color contrast remain unavailable because browser screenshot inspection was blocked at URL validation.

Isolated authenticated Playwright results on the KPI region: **0 Axe violations, 13 passes, 1 incomplete check**. All six dialogs opened with Enter, Escape closed each, and focus returned to the initiating button in 6/6. Filter/reset controls worked; Operator station control remained hidden. No screen-reader session was performed.

Confirmed concerns: all six subtitles ellipsized at every viewport/theme; detail/filter controls extended below the visible card boxes; pointer activation was intercepted by the pie-chart `.donut-wrap` at 1920×1080. Keyboard activation worked. The chart was not touched. Focus styling exists in KPI CSS, but live visual focus contrast and clipped control target sizes remain unverified. Axe's incomplete check is not a pass.
