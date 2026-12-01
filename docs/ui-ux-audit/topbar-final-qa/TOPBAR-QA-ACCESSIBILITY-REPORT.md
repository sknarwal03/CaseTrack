# Accessibility report

Audit date: 2026-12-01 (Asia/Kolkata). Status: **NOT READY**. Evidence: [measurements](evidence/measurements.json) ? [issue register](TOPBAR-QA-ISSUE-REGISTER.md). Synthetic browser tests use local demo Auth/Firestore emulators, not production records.

Axe-core scoped to #appTopbar in Chromium at 1366?768: two serious rule violations in each theme: aria-prohibited-attr on .pd-avatar and label-content-name-mismatch on .ai-topbar-button. See [raw findings](evidence/measurements.json) and [issues](TOPBAR-QA-ISSUE-REGISTER.md). Automated severity is tool impact; manual WCAG conformance was not established. Notification Escape failed in synthetic interaction. Search icon at 320px leaves no readable placeholder in captured view.

Tab order, screen reader behavior, contrast ratios, keyboard-only focus, focus restoration, touch targets and WCAG 2.2 AA conformance NOT TESTED. No blanket accessibility pass.
