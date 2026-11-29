# Unresolved Owner Decisions

The following must be decided before the relevant workflow is implemented or deployment considered:

1. **FIR migration:** approve canonical identity/duplicate resolution, treatment of legacy links/statuses, who may initiate migration, and audit/rollback expectations.
2. **Proceeding deletion or detachment:** define permitted actors and circumstances, retention/audit requirements, and whether a FIR master with no proceedings may be deleted.
3. **Aggregate status:** confirm the authoritative status vocabulary and transition semantics for FIR master vs proceeding status; approve trusted recomputation and stale-write behavior.
4. **Operator IO access:** choose station-specific IO directories or explicitly approve global operator visibility of name, rank, belt number and mobile; define any field masking and audit expectations.
5. **Shared preferences migration:** decide whether legacy `settings/preferences` is to be migrated, discarded, or retained for some other approved purpose. Current client uses only per-UID settings.
6. **Crime-head registry administration:** confirm that operators may add global crime-head values. Current bounded create permission follows the existing UI path but global impact should be owner-confirmed before deployment.
7. **Role source and deployment rules:** verify actual deployed `userRoles` trust model and deployed Firestore Rules through an approved, credential-safe process. This local phase did not authenticate to Firebase.
8. **Regression failure:** resolve the status-map token test mismatch and establish baseline status before release.

No pending business rule was invented to unblock a workflow.
