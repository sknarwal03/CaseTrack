# Test plan

Audit date: 2026-12-01 (Asia/Kolkata). Status: **NOT READY**. Evidence: [measurements](evidence/measurements.json) ? [issue register](TOPBAR-QA-ISSUE-REGISTER.md). Synthetic browser tests use local demo Auth/Firestore emulators, not production records.

Independent read-only source audit; actual signed-in dashboard visual observation in Chrome; isolated synthetic operator tests using local Firebase emulators and network guard; Chromium viewport geometry, axe and selected interactions; regression commands. No production case creation, no external AI input, no application fixes.

Statuses reflect only executed assertions; functional coverage, zoom, DPR, browser engines, admin/security isolation and performance remain unverified. Reference images supplied in the conversation include search, AI, avatar and bell; screenshot comparisons are qualitative. The live signed-in screenshot was not persisted to avoid disclosing case data.
