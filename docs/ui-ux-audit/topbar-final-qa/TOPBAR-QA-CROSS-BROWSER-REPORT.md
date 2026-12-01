# Cross-browser

Audit date: 2026-12-01 (Asia/Kolkata). Status: **NOT READY**. Evidence: [measurements](evidence/measurements.json) ? [issue register](TOPBAR-QA-ISSUE-REGISTER.md). Synthetic browser tests use local demo Auth/Firestore emulators, not production records.

Chromium engine: automated synthetic operator run, viewport/axe/limited interactions. Google Chrome: existing signed-in live dashboard visually observed; no complete independent Chrome test matrix or version captured. Microsoft Edge 158.0.4370.45: synthetic signed-in dashboard at 1366?768 dark; topbar/search present, no document overflow, backdrop-filter reported. [Evidence](evidence/edge.json). Other Edge states and themes NOT TESTED. Firefox is installed but its Playwright engine is absent; Firefox NOT TESTED. WebKit Playwright engine and Safari NOT TESTED. WebKit would not establish full Safari coverage. Backdrop-filter, font and SVG parity across engines remain NOT TESTED.

The user requested that remaining browser testing be skipped on 2026-12-01. Unchecked engines and states remain NOT TESTED.
