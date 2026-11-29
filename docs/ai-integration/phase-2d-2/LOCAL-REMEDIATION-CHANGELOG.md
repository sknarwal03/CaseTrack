# Local Remediation Changelog

Local repository changes only; no production resources, IAM, deployed rules, or real FIR records were accessed or changed.

- `firestore.admin-panel.rules`: added bounded proceeding payload create; same-station active-role updates with field allowlist; protected aggregate/master identity fields; atomic same-station successor/predecessor validation; deny proceeding deletes; constrain settings to own UID; protect identity claims; constrain crime-head writes; leave IO reads Admin-only.
- `assets/js/settings.js`: load/save settings under current Firebase Auth UID, restore defaults when signed out or missing, prevent stale account responses from updating the UI, and require sign-in to save.
- `test/firestore-authorization.rules.test.mjs`: synthetic authorization cases for station separation, role/status escalation, protected fields, proceeding edits/linkage, settings, and registry writes.

No migrations were run for existing `settings/preferences`. Existing shared settings data is left untouched and will not be read by the new client path.

Owner reports Firebase CLI OAuth access revoked and `firebase logout` completed. Containment is **PASS by owner attestation; independent verification unavailable**. Prior credential material remains treated as exposed. No authenticated Firebase CLI commands were run.
