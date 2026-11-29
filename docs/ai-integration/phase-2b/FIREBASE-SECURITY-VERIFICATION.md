# Firebase Security Verification

**Inspection date:** 2026-11-24. Read-only metadata/config inspection only. No Firestore document contents, Auth users, or case records were read.

## Project and database configuration

- `.firebaserc` selects Firebase project `casetrack-97a4e`; `firebase.json` points deployment at `firestore.admin-panel.rules` and the `functions/` source. Its predeploy assertion protects against deploying to the wrong project, but does not prove that deployed resources match source.
- Read-only Firebase CLI project listing confirmed the project is active.
- Firestore database metadata lists the default `(default)` native database in `asia-south2` and a `restore-check-20261020` native database. The restore-check database metadata showed delete protection enabled; that setting was not changed.

## Deployed Firestore Rules — FAIL

Rules API release metadata and ruleset text were fetched read-only:

| Database / release | Active Rules text | Assessment |
|---|---|---|
| Default database, `projects/casetrack-97a4e/releases/cloud.firestore` (created 2026-09-13) | `match /{document=**} { allow read, write: if request.auth != null; }` | Critical mismatch. Any signed-in Firebase user can read and write any document, subject to valid Firebase Auth. No role, station, collection, or field constraint applies. |
| `restore-check-20261020` | `match /{document=**} { allow read, write: if false; }` | Deny-all for this separate database. It does not protect the default database. |

The checked-in `firestore.admin-panel.rules` contains role/status/station checks for `firMasters`, `linkedCases`, `cases`, and `policeStations`, denies browser writes to FIR Masters, and denies unlisted document paths. It is materially stricter than the deployed default Rules and cannot be treated as live protection. `firestore.test.rules` is emulator configuration with authenticated broad permissions and must remain test-only.

## Firebase Authentication and roles

- Live project Auth configuration was read through the Identity Toolkit project config endpoint. It reports email sign-in enabled, no active blocking-function types, four authorized domains, and duplicate email sign-in disabled. This did not enumerate users or read user records.
- Repository source implements app roles in Firestore `userRoles/{uid}` (`admin`/`operator`, `active`, `mustChangePassword`, `policeStationId`). It does not use `setCustomUserClaims`; checked-in Firestore Rules use role documents rather than token claims. Per-user custom claims were not enumerated and remain **BLOCKED** for this assessment.
- Local client access context requires an active role and validates station membership. Server Functions call `verifyIdToken(token, true)` and read the role document for role-protected operations. These checks do not cure the deployed Firestore Rules gap: a user can access Firestore directly without going through that UI/Function logic.
- Phase 2A owner gate compares a bundled email string in the browser. It does not enforce owner-only Firebase data access. Owner account Firebase UID and an authoritative role/station matrix must be reviewed before any AI tool is enabled.

## Station-level authorization — FAIL

The source Rules and `getCaseAccessContext()` use station IDs and active roles. The active default deployed Rules do not. The app-level project mode checks are not a security boundary because a user can call Firestore APIs directly. Do not connect `searchFIR`, details, hearings, or aggregates to the current default database under the assumption of station isolation.

## App Check — FAIL / no configuration found

Repository search found no `initializeAppCheck` in the prototype or main app, and no `enforceAppCheck` option in Functions source. A read-only Firebase App Check `projects.services.list` call returned an empty list for the project. This is evidence of no configured service enforcement entry at inspection time; App Check enforcement is unconfigured/off by default according to the [Firebase App Check enforcement mode reference](https://firebase.google.com/docs/reference/appcheck/rest/v1/EnforcementMode). Auth and Rules remain the authorization controls; App Check would be an additional abuse-resistance layer, not a substitute for them.

## Cloud Functions authorization and inventory

The read-only Cloud Functions inventory returned eight active `us-central1` functions, all with `ALLOW_ALL` ingress and the default Compute service account. Public network reachability is not the same as authorization: checked-in role-managed handlers require a bearer ID token, verify token revocation, and check the caller’s `userRoles` record. The callable FIR Master save function checks `request.auth.uid` and active Admin/Operator role plus station identity. These are source findings; deployed source parity was not verified.

The live inventory omits two source exports (`validateOperatorSetupCode` and `completeOperatorPasswordSetup`) in `functions/index.js`. Treat this as a deployment/source mismatch requiring reconciliation. There is no AI read function in the listed deployed inventory. No function was invoked.

## IAM — FAIL / least-privilege risk

A read-only Cloud Resource Manager project IAM policy call found:

- One project-level `roles/owner` binding to a user principal (identity redacted here).
- Three principals with project-level `roles/editor`, all service-account principals. The default Compute service account used by the listed Functions has project-level Editor.
- No `allUsers` or `allAuthenticatedUsers` project IAM binding.

Project `Editor` on the general-purpose default Compute service account is broader than least privilege for runtime functions. For future integration, use a dedicated service account with only the minimum required read permissions; do not grant project Editor. IAM policy conditions, inherited organization/folder grants, service-account key inventory, and effective access across the organization were not assessed.

## Logging, telemetry, and deployment gaps

- Phase 2A source has no application `console`, analytics, or error-reporting call. The controller has no telemetry dependency.
- Existing Functions log generic error codes/stages in several handlers; the inspected snippets do not intentionally log case payloads. Cloud Logging retention/access policy was not inspected.
- Firebase CLI showed Functions with execution IDs enabled. Cloud Logging IAM, audit log retention, and access were not inspected.
- Hosting response headers/CSP, API key restrictions, Auth email/password policies, service-account key exposure, inherited IAM and Functions deployed-source parity remain unverified.

## Overall Firebase security result

**FAIL** for enabling real read-only AI tools because the active default Rules release allows all authenticated users to read and write all documents, role/station scoping is absent in that release, and runtime IAM is overbroad. This assessment did not modify or deploy any resource.
