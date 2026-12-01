# Source and architecture audit

Audit date: 2026-12-01 (Asia/Kolkata). Status: **NOT READY**. Evidence: [measurements](evidence/measurements.json) ? [issue register](TOPBAR-QA-ISSUE-REGISTER.md). Synthetic browser tests use local demo Auth/Firestore emulators, not production records.

- Shared injected markup, branding, theme, notification, avatar and search: [shared-layout.js](../../../assets/js/shared-layout.js); boot and listeners near lines 148, 241, 525, 633 and 788.
- Shared stylesheet, responsive breakpoints and layered overrides: [shared.css](../../../assets/css/shared.css), particularly search from 2911 onward. Page CSS loads after shared CSS; [dashboard.css](../../../assets/css/dashboard.css) supplies general form and profile rules. [dashboard-reference.css](../../../assets/css/dashboard-reference.css) exists but its inclusion was not established.
- Search and notifications both call loadCaseRecords, with independent caching in search; data authorization relies on [fir-case-model.js](../../../assets/js/fir-case-model.js) and server rules. Read amplification was not measured.
- Profile menu behavior uses [shared-utils.js](../../../assets/js/shared-utils.js); AI link targets [AI prototype](../../../pages/ai-assistant-prototype.html), not the shared topbar dialog.
- Theme selection: localStorage caseTrackTheme; page early theme class and JS initialize. Global listeners attach during boot; repeated boot/cleanup not exercised.
- Assets: dark/light horizontal WebP 564,312 / 487,042 bytes; dark/light icon WebP 312,774 / 278,666 bytes. No network or decode timing measured.
- CSS debt: multiple repeated search, theme and notification selectors and specificity interactions; screen widths 380, 480, 768, 780, 1024 and others. Unused selector analysis is NOT TESTED; no claim of safe deletion. No implementation changed.
