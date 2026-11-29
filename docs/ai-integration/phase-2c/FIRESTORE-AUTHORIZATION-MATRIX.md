# Firestore Authorization Matrix

## Assessment result

**Deployed authorization: FAIL.** Phase 2B retrieved the deployed default Firestore release and recorded `allow read, write: if request.auth != null` for every document. Therefore any authenticated Firebase user can read and write across stations and collections. The separate deny-all restore-check database does not mitigate the default database.

**Repository candidate: BLOCKED for deployment.** `firestore.admin-panel.rules` has a catch-all deny and role/station checks, but existing user workflows and all collections are not yet verified against it. This matrix is a review map, not approval to deploy.

## Principals

| Principal | Source of identity | Candidate scope |
|---|---|---|
| Unauthenticated | No Firebase Auth identity | Deny all document access. |
| Active Admin | `userRoles/{uid}`: `role=admin`, `status=active`, `mustChangePassword!=true`, no assigned station | Candidate rules allow broad station and case reads; business approval must confirm whether Admin can read/write every station. |
| Active Operator | `userRoles/{uid}`: `role=operator`, active, password-change complete, `policeStationId` points to valid station | Read/write only records whose `policeStationId` equals the assigned station, subject to collection-specific operation allowlist. |
| Inactive, revoked, setup-pending or malformed role | Role record does not satisfy active checks | Deny. |
| Firebase Admin SDK function | Service account, outside Firestore Rules | Rules do not constrain this principal; handler must verify caller and station scope explicitly. |

Custom claims are not the client app's current role source according to Phase 2B; role documents are. Per-user claims and inherited IAM were not exhaustively inspected.

## Collection and operation map

“Candidate” summarizes current checked-in `firestore.admin-panel.rules`, not deployed behavior. “Unknown” means a workflow or schema has not been fully reconciled. Every server-side Admin SDK use additionally requires handler authorization.

| Collection/path | Data purpose / source evidence | Candidate client permissions | Station boundary | Required decision / concern |
|---|---|---|---|---|
| `userRoles/{uid}` | Role and station assignment; read by app and Functions | Owner may `get` own doc; no list/write | UID only | Protect role fields from self-escalation. Admin role changes stay server-side. Nested `history` is currently denied to clients. |
| `policeStations/{stationId}` | Station directory; Rules and Functions use it to validate station IDs | Admin list; active authorized user get; client writes denied | Operator assigned station; Admin broad | Confirm which station metadata is safe for operators. Creation currently Function-side. |
| `crimeHeads/{id}` | FIR form dictionary | Active Admin/Operator get/list/create; update/delete denied | Not station scoped | Confirm shared/global dictionary visibility and create permission. Validate allowed field set and uniqueness. |
| `judges/{id}` | Judge registry; `all-judges.js`, register diary | Active Admin/Operator get/list; Admin create/update/delete | Not station scoped | Confirm registry is truly shared and edits are Admin-only. |
| `investigatingOfficers/{id}` | IO directory and case linking | Active Admin/Operator get/list; Admin writes | Potentially station-specific in records, but candidate rules do not enforce it | BLOCKER: determine station ownership, cross-station visibility and link-update workflow. |
| `settings/{id}` | App settings/preferences | Any signed-in get/list; Admin writes | Unknown | BLOCKER: classify each document; split public config from user/private settings; avoid blanket list. |
| `firMasters/{id}` | Canonical FIR records; `fir-case-model.js`, `fir-statusmap-data.js`, save function | Station-matching get/list; client writes denied | `policeStationId` | Confirm query constraints, field-level exposure, and save function's transaction. Rules cannot filter results. |
| `firIdentityClaims/{id}` | FIR identity/uniqueness claim records | Admin get/list; Operator station-scoped get/list; client writes denied | `policeStationId` | Sensitive identifiers; confirm minimum fields exposed and missing-document get semantics. |
| `linkedCases/{id}` | Linked/canonical case records | Station-scoped get/list/create/update/delete if linked master and station invariants hold | `policeStationId` + `firMasterId` | Writes are enabled in candidate rules; validate all existing register workflows and immutable ownership. |
| `cases/{id}` | Legacy case records and register diary updates | Station-scoped get/list/create/update/delete; valid master reference | `policeStationId` | Existing diary workflows update cases directly. Confirm legacy compatibility, field allowlists, immutability and delete policy. |
| `userRoles/{uid}/history/{event}` | Role governance history | Candidate nested catch-all denies clients | UID parent | Admin SDK only; ensure no client direct path currently used. |
| `operatorCreationRequests/{actorUid}/requests/{requestId}` | Function workflow reservations/idempotency | Admin SDK only; no explicit client rule | Actor UID | Confirm retention and server authorization; keep denied to clients. |
| `roleManagementRequests/{actorUid}/requests/{requestId}` | Function role transition requests | Admin SDK only | Actor UID | Confirm state transitions and anti-replay/idempotency. |
| `systemControl/adminGovernance` | Function governance state | Admin SDK only | Project-wide privileged state | Confirm no client access; protect against function misauthorization. |
| `operatorSetupActionCodes/{uid}` | Operator setup action codes | Admin SDK only | UID | Secret-bearing workflow state: never expose through client Rules, logs or reports. |
| Password setup/rate-limit collection(s) | `password-setup.cjs` constant-backed state | Admin SDK only | Function-specific | Exact collection name and schema must be inventoried during implementation review; deny client access. |

The client source directly shows use of `judges`, `investigatingOfficers`, `settings` in existing app paths; case model and status map use `firMasters`, `linkedCases`, `cases`; `register-diary.js` reads `judges` and writes register data. Function source additionally accesses the server-only paths above. Complete collection inventory remains blocked until all dynamic collection names, nested paths and workflows are reconciled.

## Repository rules comparison

The checked-in candidate has role helpers validating active state and station existence, explicit matches for the collections above, and a catch-all deny. It is narrower than the deployed default rule recorded in Phase 2B. Risks to resolve before use:

- Operator reads for `judges`, `investigatingOfficers`, `crimeHeads` and `settings` are broad collection-level access without station scope.
- `settings` grants every signed-in user list/get.
- `linkedCases` allows client writes when station/master checks pass; field-level mutation constraints are not present.
- `cases` permits client create/update/delete under station/reference conditions, but field-level restrictions are not present.
- Several UI paths query legacy fields and may not satisfy the rule's station and linked-master requirements.
- Firestore query authorization requires each query to be provably limited to allowed documents; rules do not post-filter a broad query.
- Role documents are self-readable; assess whether sensitive role fields should be separated from safe profile data.
- Admin's project-wide access is broad; confirm it is the approved business role boundary.

## Deny-by-default proposal

Retain the final catch-all `allow read, write: if false`, then grant only named operations per collection. For each allow, require: validated active role; explicit collection operation; for station data, matching immutable `policeStationId`; strict field allowlist and type/range checks for writes; and server-only writes where a callable already owns that workflow. Deny unknown collections and nested paths. Keep setup tokens, governance, idempotency, rate-limit and role-history paths server-only. Confirm Admin scope and Operators' global registries with the product owner before assigning access.

Do not copy this prose as rules code. Generate the proposed rules only after the unknowns in the matrix are decided and the emulator plan passes.
