# Test case matrix

Audit date: 2026-12-01 (Asia/Kolkata). Status: **NOT READY**. Evidence: [measurements](evidence/measurements.json) ? [issue register](TOPBAR-QA-ISSUE-REGISTER.md). Synthetic browser tests use local demo Auth/Firestore emulators, not production records.

Total 102: PASS 76 ? FAIL 5 ? BLOCKED 3 ? NOT TESTED 18 ? NOT APPLICABLE 0. Geometry checks cover bounding-box overlap and document width only; they do not verify all interaction, clipping, font, zoom or accessibility requirements. Badge cases check count and hidden/visible state, not legibility.

| ID | Scope | Status | Evidence / limit |
|---|---|---|---|
| G-dark-320x568 | Topbar rectangles: viewport overflow + pairwise overlap | PASS | [evidence](evidence/measurements.json) |
| G-dark-360x640 | Topbar rectangles: viewport overflow + pairwise overlap | PASS | [evidence](evidence/measurements.json) |
| G-dark-375x667 | Topbar rectangles: viewport overflow + pairwise overlap | PASS | [evidence](evidence/measurements.json) |
| G-dark-390x844 | Topbar rectangles: viewport overflow + pairwise overlap | PASS | [evidence](evidence/measurements.json) |
| G-dark-414x896 | Topbar rectangles: viewport overflow + pairwise overlap | PASS | [evidence](evidence/measurements.json) |
| G-dark-430x932 | Topbar rectangles: viewport overflow + pairwise overlap | PASS | [evidence](evidence/measurements.json) |
| G-dark-600x800 | Topbar rectangles: viewport overflow + pairwise overlap | PASS | [evidence](evidence/measurements.json) |
| G-dark-768x1024 | Topbar rectangles: viewport overflow + pairwise overlap | PASS | [evidence](evidence/measurements.json) |
| G-dark-820x1180 | Topbar rectangles: viewport overflow + pairwise overlap | PASS | [evidence](evidence/measurements.json) |
| G-dark-1024x768 | Topbar rectangles: viewport overflow + pairwise overlap | PASS | [evidence](evidence/measurements.json) |
| G-dark-872x768 | Topbar rectangles: viewport overflow + pairwise overlap | PASS | [evidence](evidence/measurements.json) |
| G-dark-980x633 | Topbar rectangles: viewport overflow + pairwise overlap | PASS | [evidence](evidence/measurements.json) |
| G-dark-1024x600 | Topbar rectangles: viewport overflow + pairwise overlap | PASS | [evidence](evidence/measurements.json) |
| G-dark-1280x720 | Topbar rectangles: viewport overflow + pairwise overlap | PASS | [evidence](evidence/measurements.json) |
| G-dark-1366x768 | Topbar rectangles: viewport overflow + pairwise overlap | PASS | [evidence](evidence/measurements.json) |
| G-dark-1440x900 | Topbar rectangles: viewport overflow + pairwise overlap | PASS | [evidence](evidence/measurements.json) |
| G-dark-1536x864 | Topbar rectangles: viewport overflow + pairwise overlap | PASS | [evidence](evidence/measurements.json) |
| G-dark-1920x1080 | Topbar rectangles: viewport overflow + pairwise overlap | PASS | [evidence](evidence/measurements.json) |
| G-dark-2560x1440 | Topbar rectangles: viewport overflow + pairwise overlap | PASS | [evidence](evidence/measurements.json) |
| G-dark-3840x2160 | Topbar rectangles: viewport overflow + pairwise overlap | PASS | [evidence](evidence/measurements.json) |
| G-dark-767x768 | Topbar rectangles: viewport overflow + pairwise overlap | PASS | [evidence](evidence/measurements.json) |
| G-dark-769x768 | Topbar rectangles: viewport overflow + pairwise overlap | PASS | [evidence](evidence/measurements.json) |
| G-dark-779x768 | Topbar rectangles: viewport overflow + pairwise overlap | PASS | [evidence](evidence/measurements.json) |
| G-dark-780x768 | Topbar rectangles: viewport overflow + pairwise overlap | PASS | [evidence](evidence/measurements.json) |
| G-dark-781x768 | Topbar rectangles: viewport overflow + pairwise overlap | PASS | [evidence](evidence/measurements.json) |
| G-light-320x568 | Topbar rectangles: viewport overflow + pairwise overlap | PASS | [evidence](evidence/measurements.json) |
| G-light-360x640 | Topbar rectangles: viewport overflow + pairwise overlap | PASS | [evidence](evidence/measurements.json) |
| G-light-375x667 | Topbar rectangles: viewport overflow + pairwise overlap | PASS | [evidence](evidence/measurements.json) |
| G-light-390x844 | Topbar rectangles: viewport overflow + pairwise overlap | PASS | [evidence](evidence/measurements.json) |
| G-light-414x896 | Topbar rectangles: viewport overflow + pairwise overlap | PASS | [evidence](evidence/measurements.json) |
| G-light-430x932 | Topbar rectangles: viewport overflow + pairwise overlap | PASS | [evidence](evidence/measurements.json) |
| G-light-600x800 | Topbar rectangles: viewport overflow + pairwise overlap | PASS | [evidence](evidence/measurements.json) |
| G-light-768x1024 | Topbar rectangles: viewport overflow + pairwise overlap | PASS | [evidence](evidence/measurements.json) |
| G-light-820x1180 | Topbar rectangles: viewport overflow + pairwise overlap | PASS | [evidence](evidence/measurements.json) |
| G-light-1024x768 | Topbar rectangles: viewport overflow + pairwise overlap | PASS | [evidence](evidence/measurements.json) |
| G-light-872x768 | Topbar rectangles: viewport overflow + pairwise overlap | PASS | [evidence](evidence/measurements.json) |
| G-light-980x633 | Topbar rectangles: viewport overflow + pairwise overlap | PASS | [evidence](evidence/measurements.json) |
| G-light-1024x600 | Topbar rectangles: viewport overflow + pairwise overlap | PASS | [evidence](evidence/measurements.json) |
| G-light-1280x720 | Topbar rectangles: viewport overflow + pairwise overlap | PASS | [evidence](evidence/measurements.json) |
| G-light-1366x768 | Topbar rectangles: viewport overflow + pairwise overlap | PASS | [evidence](evidence/measurements.json) |
| G-light-1440x900 | Topbar rectangles: viewport overflow + pairwise overlap | PASS | [evidence](evidence/measurements.json) |
| G-light-1536x864 | Topbar rectangles: viewport overflow + pairwise overlap | PASS | [evidence](evidence/measurements.json) |
| G-light-1920x1080 | Topbar rectangles: viewport overflow + pairwise overlap | PASS | [evidence](evidence/measurements.json) |
| G-light-2560x1440 | Topbar rectangles: viewport overflow + pairwise overlap | PASS | [evidence](evidence/measurements.json) |
| G-light-3840x2160 | Topbar rectangles: viewport overflow + pairwise overlap | PASS | [evidence](evidence/measurements.json) |
| G-light-767x768 | Topbar rectangles: viewport overflow + pairwise overlap | PASS | [evidence](evidence/measurements.json) |
| G-light-769x768 | Topbar rectangles: viewport overflow + pairwise overlap | PASS | [evidence](evidence/measurements.json) |
| G-light-779x768 | Topbar rectangles: viewport overflow + pairwise overlap | PASS | [evidence](evidence/measurements.json) |
| G-light-780x768 | Topbar rectangles: viewport overflow + pairwise overlap | PASS | [evidence](evidence/measurements.json) |
| G-light-781x768 | Topbar rectangles: viewport overflow + pairwise overlap | PASS | [evidence](evidence/measurements.json) |
| P-dashboard | Topbar and search element presence; operator fixture | PASS | [evidence](evidence/measurements.json) |
| P-cases | Topbar and search element presence; operator fixture | PASS | [evidence](evidence/measurements.json) |
| P-fir-register | Topbar and search element presence; operator fixture | PASS | [evidence](evidence/measurements.json) |
| P-fir-index | Topbar and search element presence; operator fixture | PASS | [evidence](evidence/measurements.json) |
| P-fir-statusmap | Topbar and search element presence; operator fixture | PASS | [evidence](evidence/measurements.json) |
| P-register-diary | Topbar and search element presence; operator fixture | PASS | [evidence](evidence/measurements.json) |
| P-po-cases | Topbar and search element presence; operator fixture | PASS | [evidence](evidence/measurements.json) |
| P-disposed-cases | Topbar and search element presence; operator fixture | PASS | [evidence](evidence/measurements.json) |
| P-report | Topbar and search element presence; operator fixture | PASS | [evidence](evidence/measurements.json) |
| P-settings | Topbar and search element presence; operator fixture | PASS | [evidence](evidence/measurements.json) |
| P-all-judges | Topbar and search element presence; operator fixture | PASS | [evidence](evidence/measurements.json) |
| P-manage-io | Topbar and search element presence; operator fixture | PASS | [evidence](evidence/measurements.json) |
| P-admin-panel | Topbar and search element presence; operator fixture | PASS | [evidence](evidence/measurements.json) |
| AXE-dark | axe scan scoped to #appTopbar | FAIL | [evidence](evidence/measurements.json) |
| AXE-light | axe scan scoped to #appTopbar | FAIL | [evidence](evidence/measurements.json) |
| F-notificationOpen | Notification opens | PASS | [evidence](evidence/measurements.json) |
| F-notificationClosedOnEscape | Notification Escape closes | FAIL | [evidence](evidence/measurements.json) |
| F-profileOpen | Profile opens | PASS | [evidence](evidence/measurements.json) |
| F-profileClosedOnEscape | Profile Escape closes | PASS | [evidence](evidence/measurements.json) |
| F-searchNoResults | Search no-results message | PASS | [evidence](evidence/measurements.json) |
| F-searchEscape | Search Escape closes | PASS | [evidence](evidence/measurements.json) |
| B-0 | Synthetic badge data-count and visibility only | PASS | [evidence](evidence/measurements.json) |
| B-1 | Synthetic badge data-count and visibility only | PASS | [evidence](evidence/measurements.json) |
| B-3 | Synthetic badge data-count and visibility only | PASS | [evidence](evidence/measurements.json) |
| B-9 | Synthetic badge data-count and visibility only | PASS | [evidence](evidence/measurements.json) |
| B-10 | Synthetic badge data-count and visibility only | PASS | [evidence](evidence/measurements.json) |
| B-99 | Synthetic badge data-count and visibility only | PASS | [evidence](evidence/measurements.json) |
| B-100 | Synthetic badge data-count and visibility only | PASS | [evidence](evidence/measurements.json) |
| VIS-320 | 320px search placeholder visible | FAIL | [evidence](evidence/topbar-dark-320x568.png) |
| SEC-1 | Station-level cross-user search authorization | BLOCKED | Need separate synthetic admin and station fixtures plus authorization assertions. |
| SEC-2 | Notification isolation across roles and stations | BLOCKED | Need separate synthetic admin and station fixtures plus authorization assertions. |
| SEC-3 | Administrator authenticated topbar and RBAC | BLOCKED | Need separate synthetic admin and station fixtures plus authorization assertions. |
| N-1 | All requested interaction states at every viewport/theme | NOT TESTED | Not exercised; no inferred pass. |
| N-2 | Actual laptop viewport and physical resolution | NOT TESTED | Not exercised; no inferred pass. |
| N-3 | All breakpoints -1/exact/+1 | NOT TESTED | Not exercised; no inferred pass. |
| N-4 | Zoom 80/100/125/150/200 and DPR 1/1.25/2 | NOT TESTED | Not exercised; no inferred pass. |
| N-5 | Mobile landscape and smallest-width touch interactions | NOT TESTED | Not exercised; no inferred pass. |
| N-6 | Firefox, WebKit/Safari and remaining Edge states | NOT TESTED | No inferred pass; further browser testing waived by user. |
| N-7 | Screen reader, manual contrast and full keyboard audit | NOT TESTED | Not exercised; no inferred pass. |
| N-8 | PWA standalone and theme across app restart | NOT TESTED | Not exercised; no inferred pass. |
| N-9 | Slow/offline/reconnect, expired auth and request races | NOT TESTED | Not exercised; no inferred pass. |
| N-10 | Profile missing/broken/slow image and long names | NOT TESTED | Not exercised; no inferred pass. |
| N-11 | Search result navigation, malformed input and all result states | NOT TESTED | Not exercised; no inferred pass. |
| N-12 | Notification content, badge legibility at large counts and timing | NOT TESTED | Not exercised; no inferred pass. |
| N-13 | AI prototype access and full dialog interaction | NOT TESTED | Not exercised; no inferred pass. |
| N-14 | Measured CPU, memory, layer count and network throttling | NOT TESTED | Not exercised; no inferred pass. |
| N-15 | Injection/XSS, logout/session and adverse security probes | NOT TESTED | Not exercised; no inferred pass. |
| N-16 | Authenticated admin pages and all-page interaction parity | NOT TESTED | Not exercised; no inferred pass. |
| N-17 | Complete live theme and per-state visual review | NOT TESTED | Not exercised; no inferred pass. |
| N-18 | Long-running leak and repeated navigation tests | NOT TESTED | Not exercised; no inferred pass. |
| F-notificationFallback | Uncached synthetic notification lookup | FAIL | [evidence](evidence/notification-fallback.txt) |
| BROWSER-EDGE | Edge synthetic dashboard presence and overflow | PASS | [evidence](evidence/edge.json); other states NOT TESTED |
