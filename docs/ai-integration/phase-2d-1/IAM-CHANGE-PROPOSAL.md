# IAM Change Proposal

## Status

**Proposal only. No IAM binding or service account was modified.** Phase 2B records the Functions default Compute service account with project-level `roles/editor`. Credential containment remains blocked, so no authenticated Firebase CLI/IAM inspection was run in Phase 2D-1.

## Proposed target state

- Remove project-level Editor from runtime service accounts after every function dependency is mapped and replacement identity is verified.
- Separate runtime identities by privilege class, preferably per function for high-impact operations:
  - **Caller-access read:** verify Firebase Auth tokens and read only required role documents/queries.
  - **Account administration:** Auth user create/update and limited role/station/governance documents.
  - **FIR master writer:** only required Firestore API access for FIR master, identity claims and legacy/link transactions; retain server-side station and role checks.
  - **Setup/password flows:** Auth account completion plus narrowly required setup-code, role and rate-limit documents.
- Keep build/deploy service agents distinct from runtime identities. Grant deployment authority only to the controlled release identity; do not pass deploy privileges to runtime functions.
- Review project, folder and organization policies, conditions, service account keys, Secret Manager, logging/monitoring, network and service-agent dependencies before removal.

## Function permission hypotheses

| Workload | Required capability to verify | Avoid |
|---|---|---|
| `getMyAccess` | Verify token; read caller's own role document | Project Editor; broad Auth user list |
| `listUserRoles` | Verify active Admin; read/paginate role summaries | Auth/Firestore write permissions if not needed |
| `policeStations` | Verify Admin; list/get and create station only if that endpoint action is used | General project mutation permissions |
| `createOperator`, `resetOperatorPassword`, `manageUserRole` | Auth user lifecycle actions and limited role/governance/request/history/station reads/writes | Shared identity with read-only functions; broad runtime Editor |
| `completeOperatorFirstPasswordChange` | Verify caller; update only own role state and required Auth account state | Cross-user role administration |
| `saveFirMaster` | Auth verification; transactional Firestore access for master, identity claim, station, role and relevant legacy/link records | Treating IAM as station authorization; Admin SDK bypasses Rules |
| Setup validation/password completion exports | Confirm whether deployed; if so, narrow Auth + setup-token + rate-limit document access | Assuming local exports match deployed inventory |

Exact IAM permissions are **BLOCKED** pending a verified live inventory, effective inherited policy, and actual API call/dependency trace. Firestore IAM generally cannot restrict reads/writes by document station; enforce that in function code and Rules.

## Safe migration sequence

1. Owner confirms credential containment and uses a clean authorized inspection session.
2. Snapshot effective IAM and function-to-service-account mapping; record non-secret identifiers only.
3. Trace Admin SDK/API use and exercise each path in a non-production project.
4. Create dedicated identities and grant tested minimum roles; do not change current production grants yet.
5. Test function success and denial behavior with synthetic identities and data.
6. Canary one low-risk function identity, monitor errors/audit logs, and exercise rollback.
7. Migrate privileged functions individually; remove Editor only after all dependencies and inherited bindings are accounted for.
8. Verify no unexpected service account or inherited broad binding remains.

This proposal is not IAM deployment authorization.
