# Schema and migration specification

New reset v2 retains every A1 field and adds gateSecurityRevision; exact validators are functions/password-reset-security.cjs validOperation. Schema1 accepts only its original fields for inspection, never execution/closure. Parent retains exact8 fields/states and adds approved self_password_change kind. Role securityRevision is a safe integer; passwordResetGateOwner is null or exact operationId/executionId/securityEpoch. Missing/malformed proof denies updates; no runtime legacy initialization.

S1 has exact13 fields/enums in functions/account-security.cjs validAttempt. Journal IDs/kind/UID/epoch bind to parent and path. No first_password_change/provisioning/role kind was added to S1; these use existing request records or conservative parent evidence. New setupv2 records bind issue/claim epochs, purpose and strict bounded fields. Used records retain claim metadata and must bind completed S1 before reset. Consuming never expires into availability.

Authority config exact7 fields; authority history exact11; reconciliation exact18; canonical UUID4, UID/type/timestamp, enums and overflow validation implemented. Refer approved remaining-decisions report for field tables, superseded only by final approved assignment. No extra production collection/index/TTL/service introduced.

## Dry-run preparation

Command: node scripts/plan-account-security-migration.cjs docs/admin-panel/phase-1b/integrated/migration-fixture.json. Evidence integrated/migration-dry-run.json. Offline tool imports no SDK and accepts only explicitly synthetic fixtures; no apply mode. It flags legacy roles/setup, preserves schema1 holds/epochs and never fabricates proof.

Future production migration requires separate authorization, frozen writers, verified no paused/in-flight old operations (not time alone), provenance-bearing backup excluding credentials/hashes/tokens, reviewed role revision initialization and setup reissuance. Preserve unresolved operations and IDs unchanged. Do not update legacy operation schemaVersion. Old issued tokens are not silently upgraded. Restore/rollback must retain ownership/epochs/audits and reject old reset contracts. No production scan/export/write performed.

No new composite index, cleanup, TTL or automatic lock expiry. Deny Rules cover attempts/config/history/roles/setup; privileged Admin SDK bypass remains IAM-dependent.
