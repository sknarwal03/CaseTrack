# Security and privacy

Audit date: 2026-12-01 (Asia/Kolkata). Status: **NOT READY**. Evidence: [measurements](evidence/measurements.json) ? [issue register](TOPBAR-QA-ISSUE-REGISTER.md). Synthetic browser tests use local demo Auth/Firestore emulators, not production records.

Synthetic emulator project and allowlisted local network guard used for automated tests. Source inspection shows user-controlled search output rendered with textContent; this is not a complete XSS assessment. AI prototype page states messages stay local and no external AI calls; network enforcement was not verified. Authentication enforcement, logout/session, station scope, notification isolation, privileged access, local storage content and adversarial payloads **BLOCKED/NOT TESTED**. A synthetic operator fixture is not evidence of admin authorization or cross-station isolation. No production Firestore writes or real case details included in audit evidence.
