# Controlled cutover/rollback — approved preparation, NOT production execution

Source readiness stays false, reconciliation HTTP unavailable, legacy UID-only reset426. SW shell versionv8 explicitly bypasses all credential/security endpoints. Actual old deployed assets/worker quiescence unknown.

Offline migration planner and synthetic closed-dispatch rollback protocol rehearsal run: integrated/migration-dry-run.json and integrated/cutover-rehearsal.json. Rehearsal proves new dispatch denial/old request rejection with unchanged held state/epoch/gate and no deletion; it is not an actual deployment-artifact rollback or operational drain.

Before any separately authorized cutover: resolve global Auth prevention and global reconciliation ID contract; approve exact authority UID/executor; verify effective IAM/deployed Rules; finish partial coverage; review backup excluding credentials; inventory schema1/legacy roles/setup and preserve unresolved evidence; establish old-writer quiescence through reviewed operational evidence (not elapsed time); reject old requests; coordinate all server/client assets; perform reviewed synthetic acceptance and explicit go/no-go.

Rollback keeps rejection/fencing and evidence. Never restore old disable/reset/enable, reset epochs, delete operation IDs, release holds or auto-enable accounts. Auth password changes/revocation are not reversible. No production maintenance/migration/cutover/rollback was authorized or performed.

---

## Historical material retained; superseded where conflicting

<!-- PHASE1B_PRE_INTEGRATION -->


# Controlled cutover and rollback plan — NOT EXECUTED

Production deployment, maintenance, migration and cutover are not authorized. This is an owner-review plan only.

## Current safety barrier

`functions/account-security-cutover.cjs` returns false unconditionally. There is no environment/client/document/timeout override. The production reset handler rejects legacy `{uid}` with 426 and a valid new request with `coordination_cutover_required` before creating an operation or mutating Auth. Do not remove this barrier until all release gates are met.

## Preconditions for a separately authorized cutover

1. Settle exact setup-token and newly discovered Settings writer contracts; integrate every writer in the coordination inventory. Review all unresolved algorithms rather than implement an unsafe workaround.
2. Verify deployed Rules against the reviewed candidate and audit available IAM/privileged writers. Local emulator proof is not proof of deployed configuration. Current read adapter found no usable workspace CLI account; no cloud policy was changed.
3. Approve the metadata retention review and privileged intervention authority/runbook.
4. Run authenticated synthetic Admin integration plus failure/concurrency/browser suites. Address remaining unrelated failures without broadening this change implicitly.
5. Review a deployable diff and production backup/rollback plan with the owner. Capture only authorized non-credential metadata/configuration evidence. Do not export passwords/password hashes or credential-bearing Auth dumps.

## Coordinated sequence for future approval

- Announce an approved account-security maintenance boundary. Prevent old/new security writers from accepting concurrent mutations.
- Inventory old in-flight executions. A missing coordination record or elapsed timestamp does not prove an old worker is gone. Require reviewed operational evidence of quiescence and account-state assessment.
- Deploy/review coordinated writers together before allowing new resets. Lazy initialization is valid only after that boundary is established.
- Update app/service-worker assets and verify old cached clients cannot invoke any unfenced reset path. Native GET status and POST credential routes are network-only; handler responses are no-store. Test the old UID-only request receives 426.
- Enable only through a separately approved reviewed change after all writers/verification gates pass. No enablement switch is delivered as part of this task.
- Review owner-approved synthetic/metadata-only health checks. Do not reset real accounts merely as deployment verification.

## Rollback

Disable new reset dispatch and preserve journal/coordination/history/epochs. Roll back only to a version that rejects reset calls or maintains equivalent fencing. **Never restore the old disable/reset/enable endpoint or allow provisioning/setup bypasses while reset holds exist.** Do not delete operations, clear gates, reset epochs or automatically enable accounts. Password changes and revocations cannot be rolled back. Every unresolved operation remains held for the approved intervention process.

## PWA compatibility

The existing service worker excludes authenticated pages from persistent caches. Phase 1B adds an explicit no-interception rule for reset/status/reconciliation endpoints. Security response headers include Cache-Control no-store, Pragma no-cache and Surrogate-Control no-store. Frontend requests use fetch cache no-store. Old JavaScript may remain cached until a future approved asset rollout; backend 426 prevents its old unfenced request from executing. No service-worker migration or production cache action was performed.
