# Screenshot index

Audit date: 2026-12-01 (Asia/Kolkata). Status: **NOT READY**. Evidence: [measurements](evidence/measurements.json) ? [issue register](TOPBAR-QA-ISSUE-REGISTER.md). Synthetic browser tests use local demo Auth/Firestore emulators, not production records.

All seven images are topbar crops from the isolated emulator with synthetic profile, not real police records. The live signed-in dashboard was inspected without saving its screen.

- [dark 320x568](evidence/topbar-dark-320x568.png)
- [dark 768x1024](evidence/topbar-dark-768x1024.png)
- [dark 1366x768](evidence/topbar-dark-1366x768.png)
- [light 320x568](evidence/topbar-light-320x568.png)
- [light 768x1024](evidence/topbar-light-768x1024.png)
- [light 1366x768](evidence/topbar-light-1366x768.png)

Raw [measurements](evidence/measurements.json); reproduction [audit script](evidence/audit-script.txt). Script is an audit artifact and was run temporarily from e2e/playwright with the existing isolated configuration.

- [Microsoft Edge dark 1366?768](evidence/topbar-edge-dark-1366x768.png)
