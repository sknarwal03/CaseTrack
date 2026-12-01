# Functional testing

Audit date: 2026-12-01 (Asia/Kolkata). Status: **NOT READY**. Evidence: [measurements](evidence/measurements.json) ? [issue register](TOPBAR-QA-ISSUE-REGISTER.md). Synthetic browser tests use local demo Auth/Firestore emulators, not production records.

Synthetic Chromium: notification opens PASS, Escape close FAIL; profile menu opens and Escape closes PASS; search no-results and Escape PASS. Data-count/visibility checked for 0,1,3,9,10,99,100, but badge legibility/accuracy and read state NOT TESTED. Search scope, result navigation, network errors, loading, race conditions and role isolation BLOCKED/NOT TESTED.

AI link points to a separate local prototype; the prototype page explicitly says no external AI calls and synthetic examples only. Live functionality, dialog/focus and permission gate NOT TESTED. Sun icon policy in shared-layout.js is always sun, consistent with the owner's latest instruction. Theme persistence across pages/restart and rapid toggles NOT TESTED. Profile fallback/logout and menu actions NOT TESTED.

Uncached synthetic notification case lookup FAIL: [ReferenceError evidence](evidence/notification-fallback.txt). Real-world frequency not established.
