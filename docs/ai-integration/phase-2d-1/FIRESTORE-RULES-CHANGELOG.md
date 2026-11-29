# Firestore Rules Changelog

## Change scope

Changed only the local repository candidate `firestore.admin-panel.rules`. No production Rules API call or deployment was made. The deployed default database finding recorded in Phase 2B remains the broad signed-in read/write rule until a separate owner-approved production change is completed.

## Authorization changes

- Retained explicit active Admin and station-assigned active Operator helpers, password-change-state checks, station existence validation, and catch-all deny.
- Kept role records client read-only for the authenticated UID; clients cannot list or mutate roles or nested role history.
- Kept station reads scoped to the operator's assigned station and station list Admin-only; all client station writes denied.
- Restricted `crimeHeads` writes to Admins; retained active Admin/Operator reads. Validated required value/label/normalized fields on create/update.
- Retained active Admin/Operator reads for the shared judge directory; Admin-only writes.
- Restricted investigating-officer directory reads and writes to Admin because records contain contact information and no station ownership field was established. This is a known operator workflow break pending owner decision/schema work.
- Denied all `settings` access because the application uses a shared `settings/preferences` document that cannot isolate individual users.
- Limited `firMasters` reads by station. Denied create/delete and allowed only station-preserving `pageNo` updates. All other master changes must use validated server-side logic; existing direct status/file number/delete UI paths therefore fail closed.
- Denied all client access to `firIdentityClaims` as sensitive identity/uniqueness records.
- Limited `linkedCases` reads by station. Removed external master-existence lookup from the read predicate after the emulator demonstrated it makes Firestore reject station-constrained queries; writes remain constrained by station and linked-master integrity. Client create/delete/detachment denied.
- Limited `cases` reads by station and optional valid legacy master reference. Client updates are restricted to hearing/register fields, legacy date-field cleanup and page number; Admin may additionally update the IO snapshot field set. Client create/delete denied.
- Kept all unlisted and nested collections denied by default.

## Tested query behavior

Station equality queries for cases, masters, and linked cases pass for the caller's station. Broad queries and queries scoped to another station fail. The Rules do not rely on client-side filtering.

## Limitations

- Data field schemas for some older records and all legacy migration/delete/status workflows are incomplete.
- Current app has direct writes that this candidate intentionally rejects; see `WORKFLOW-COMPATIBILITY-REPORT.md`.
- Existing Admin SDK Functions bypass Firestore Rules and still require independent authentication/authorization tests.
- This file is a local candidate only and has not been compared to a newly captured deployed rule snapshot in this phase.
