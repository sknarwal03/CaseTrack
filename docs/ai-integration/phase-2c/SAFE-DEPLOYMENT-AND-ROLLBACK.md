# Safe Deployment and Rollback Procedure

This is a future controlled procedure, not deployment authorization. No production change was made in Phase 2C.

## Preconditions

- Owner explicitly approves the exact rules/IAM/App Check change and release window.
- OAuth exposure response is complete; deployment operator uses a clean, trusted session.
- Repository working tree changes are inventoried and preserved. Deploy only the reviewed security artifact; do not bundle unrelated FIR or Phase 2A changes.
- Complete workflow and collection inventory; reviewed rules diff; synthetic emulator suite passes.
- Confirm target project/database with a non-secret project identifier and independent second-person review. The checked-in project assertion script is a guardrail, not sole verification.
- Securely retain the currently deployed ruleset and IAM/function configuration snapshot in owner-controlled access-restricted storage. Never include credentials or real FIR exports in the repo.
- Confirm monitoring, support contact, change owner, stop conditions and rollback operator.

## Firestore Rules staged release

1. Review exact candidate diff against deployed default database rules and confirm intended database ID; separately account for any named databases.
2. Run emulator tests and workflow regression suite against the exact candidate bytes. Record hashes and results.
3. Deploy only Firestore Rules in the approved project/database using a reviewed, explicit target. Do not combine with Functions or other Firebase deployment targets.
4. Immediately verify the deployed release/version and run approved synthetic or non-sensitive authorization smoke checks. Do not query or alter real FIR records for smoke testing.
5. Monitor permission-denied rates, app errors, operator/admin workflows, and cross-station denial probes. Pause if any unexpected access is granted or required workflow fails.

## IAM staged release

Create and validate dedicated runtime identities first, then deploy one function/canary at a time. Compare effective permissions and exercise all dependencies. Remove broad Editor grants only after every function has a verified replacement identity and dependency check. Avoid simultaneous rules and IAM changes where possible so failures can be attributed and rolled back independently.

## App Check staged release

Begin in observation mode, review valid-token metrics, then stage enforcement only with explicit separate approval and a tested supported-client threshold. Do not enable enforcement as part of the initial rules or IAM release.

## Rollback

- **Rules:** Redeploy the securely preserved prior deployed rules to the same database after confirming that rollback restores expected service. This may also restore the broad authenticated-user rule; rollback reduces outage risk but reopens the known security exposure. Escalate immediately and use the shortest owner-approved recovery window to deploy a corrected deny-by-default ruleset.
- **IAM:** Restore the last known-good service-account binding/configuration for the affected function only, under owner control. If restoration reintroduces Editor, record the risk, time-limit it, and remove it after the corrected least-privilege fix is proven.
- **App Check:** Disable enforcement for the affected service/cohort while preserving monitoring; do not remove authentication or Rules protections.
- **Function identity:** Revert the affected function to its documented previous runtime identity and verify operation; avoid rolling back unrelated functions.
- Preserve audit/change records, timestamps and version IDs. Do not include tokens or case data in incident reports.

## Stop conditions

Stop rollout on any unexpected cross-station allow; unexpected write; blocked critical workflow; material increase in permission errors; unsupported PWA/client behavior; unclear target project; mismatch between reviewed and deployed hash/version; or missing rollback operator. No production action is approved until all gates in `SECURITY-READINESS-GATE.md` pass.
