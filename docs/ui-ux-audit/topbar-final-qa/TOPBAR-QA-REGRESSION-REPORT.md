# Regression report

Audit date: 2026-12-01 (Asia/Kolkata). Status: **NOT READY**. Evidence: [measurements](evidence/measurements.json) ? [issue register](TOPBAR-QA-ISSUE-REGISTER.md). Synthetic browser tests use local demo Auth/Firestore emulators, not production records.

- npm run build: PASS (chunk-size warnings).
- npm test: FAIL, 62/63 passed; status-map token expectation test fails. HEAD shared.css already has different UI token, so unrelated/pre-existing is supported by source baseline; not proven by a clean baseline run.
- git diff --check and --cached --check: PASS at audit start.
- Playwright browser readiness: Chromium available.
- Existing sidebar-topbar-visual.spec: FAIL before its intended topbar assertions because .sidebar-police-artwork was null (getBoundingClientRect); test assumption / missing fixture requires investigation, not proof of a topbar regression.
- Isolated audit temporary spec: PASS as an execution harness; individual outcomes are separately recorded in [matrix](TOPBAR-QA-TEST-CASE-MATRIX.md).
- Full 44-test Playwright run: INCOMPLETE; interrupted after at least 23 started amid repeated preload timeouts and emulator warnings. Some accessibility and Add Case tests failed; no final aggregate is available, and their causes or connection to the topbar were not established. See [readiness](TOPBAR-QA-RELEASE-READINESS.md). No lint/type scripts are configured.
- Final git diff --check and git diff --cached --check: PASS.
