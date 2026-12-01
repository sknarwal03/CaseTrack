# Responsive testing

Audit date: 2026-12-01 (Asia/Kolkata). Status: **NOT READY**. Evidence: [measurements](evidence/measurements.json) ? [issue register](TOPBAR-QA-ISSUE-REGISTER.md). Synthetic browser tests use local demo Auth/Firestore emulators, not production records.

50 observations (25 viewport sizes ? dark/light) in Chromium synthetic operator: no document horizontal overflow or pairwise outer-rectangle overlap detected. This is not a full clipping, touch or readability pass. Requested listed viewport sizes included; extra 767, 769, 779, 780 and 781 widths observed. At 320?568 the search rectangle is 32px wide, with placeholder not visible: [dark](evidence/topbar-dark-320x568.png), [light](evidence/topbar-light-320x568.png). At 768?1024 144px-wide brand; 1366?768 search width ~779px and controls centered by geometry.

Media source at 769 in dark run briefly recorded icon; images were not awaited after viewport change, so breakpoint mismatch is **not confirmed**. DPR, zoom, landscape, every breakpoint boundary and actual laptop viewport NOT TESTED. Exact real browser viewport and physical display resolution were not measured. [Raw metrics](evidence/measurements.json).
