# Performance report

Audit date: 2026-12-01 (Asia/Kolkata). Status: **NOT READY**. Evidence: [measurements](evidence/measurements.json) ? [issue register](TOPBAR-QA-ISSUE-REGISTER.md). Synthetic browser tests use local demo Auth/Firestore emulators, not production records.

**NOT TESTED:** topbar render time, interaction latency, CPU, memory, frame rate, compositor layers, CLS, search latency and read count, normal/throttled network or CPU. Asset byte sizes listed in [source audit](TOPBAR-QA-SOURCE-AUDIT.md) are file sizes, not timing measurements. Presence of backdrop-filter and large branding assets is a profiling lead, not proof of degradation.
