# IAM Least-Privilege Plan

## Findings and status

**FAIL.** Phase 2B read-only IAM inspection found the Functions default Compute service account with project-level `roles/editor`; deployed Functions used that default runtime identity. The inventory also recorded one project Owner binding and other Editor service-account bindings. No `allUsers` or `allAuthenticatedUsers` IAM binding was found in the inspected project-level list. Inherited organization/folder policy, conditions, service account keys, and all transitive build/deploy dependencies were not fully inspected, so complete effective IAM remains **BLOCKED**.

Cloud Functions Admin SDK accesses bypass Firestore Rules. Firestore IAM permissions are not station/document-level. Least privilege at IAM must be paired with handler authorization and Rules for client access.

## Function inventory and permission hypotheses

The Phase 2B live inventory recorded eight active Gen 2 Functions in `us-central1`, all with `ALLOW_ALL` ingress and the default Compute service account. The live list did not match `functions/index.js`: local exports included `validateOperatorSetupCode` and `completeOperatorPasswordSetup`, while the live inventory did not. Verify drift before changing deployment identities. The table below is a planning hypothesis from local source, not a verified runtime call trace.

| Function/workload | Source-derived operation | Minimum permission direction | Risk / verification |
|---|---|---|---|
| `getMyAccess` | Verify Firebase ID token; read caller `userRoles/{uid}` | Auth token verification; Firestore document read | Confirm Admin SDK API dependencies and no unnecessary list access. |
| `listUserRoles` | Admin authorization; paginated role summaries | Auth token verification; Firestore query on `userRoles` | Restrict returned fields and pagination. No broader writes. |
| `policeStations` | Admin list/get/create station | Auth verification; Firestore station read and narrowly required create | Confirm whether this endpoint combines read and write actions. |
| `createOperator` | Create Auth identity, role doc, station validation, reservation/idempotency state | Firebase Auth user creation; Firestore role/station and request-state operations | High impact; identify email, transaction and audit dependencies. Separate from read functions. |
| `resetOperatorPassword` | Change Auth credential and role state | Firebase Auth user update; narrowly required role doc access | Require active Admin; audit without logging secrets. |
| `manageUserRole` | Role transition, station lookup, governance/request/history transactions; possibly Auth enable/disable | Auth user update as needed; Firestore governance, request, role, history, station operations | Highest privilege; validate transition matrix and replay protections. |
| `completeOperatorFirstPasswordChange` | Complete own first-password-change role state after auth | Auth verification/update as implemented; role doc update | Scope to caller only; do not grant role administration. |
| `saveFirMaster` | Validate caller role/station and transact canonical master/identity claim/legacy references | Firestore read/write on required FIR collections; Auth token verification | Sensitive production write path, outside this phase; keep no AI integration. Scope by handler checks, not IAM. |
| Setup validation/password completion (local exports; not in Phase2B live set) | Setup code, rate limiting, Auth user creation/credential setup | Auth/Firestore permissions only after live existence and code path verification | Deployment drift blocker. Do not create/redeploy as part of remediation preparation. |

## Migration sequence

1. Export an owner-reviewed inventory of every deployed function, runtime service account, trigger, secret binding, network access, API dependency and effective IAM grant. Inspect inherited policies and service-account key metadata without printing key material.
2. Capture current configuration and successful synthetic/non-sensitive health checks. Map each function's actual Admin SDK calls, transaction collections, Auth operations, secrets and logging.
3. Create dedicated runtime service accounts by privilege class, separating read-only identity/lookup from account administration and FIR writes. Prefer per-function identities for high-impact functions where operationally practical.
4. Grant required API/service-agent roles separately from runtime data permissions. Avoid project-level Editor. Use narrow predefined roles where suitable; consider custom roles only after checking permission support and maintenance overhead.
5. Deploy one canary in a non-production project first. Then migrate a low-risk production read-only function with observability and rollback. Keep previous identity and binding documented until the canary is stable.
6. Migrate privileged account-management and FIR-write Functions one at a time; verify least privilege with positive/negative test calls and audit logs. Revoke broad Editor only after all dependencies are proven, and through approved change control.
7. Re-run access inventory, function authorization tests, operational workflows and rollback rehearsal. Review role bindings at project, folder and organization levels.

## Dependency and failure assessment

Permission reduction can break Firestore transactions, Auth user lifecycle operations, Secret Manager access, Cloud Logging, Cloud Trace/Monitoring, task/event delivery, build/deploy service agents, artifact retrieval, and service-to-service invocation. Identify actual use before removing any binding. Runtime service accounts and build/deploy identities must be treated separately. Do not assume `roles/firebase.admin` or a single broad predefined role is least privilege.

**No IAM change was made.** IAM migration is **BLOCKED** pending complete effective policy and dependency inventory plus owner authorization.
