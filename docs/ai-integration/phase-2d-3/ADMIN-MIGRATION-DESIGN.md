# Admin Migration Design

## Implemented local contract

`functions/fir-migration.cjs` is an unexported trusted-handler factory. It accepts only a verified callable UID context plus bounded `{dryRun, confirm, firMasterId, policeStationId, previewToken, recordIds, requestId}` input. It never accepts role, UID, or station authorization as proof: role is re-read from `userRoles/{uid}`, must be active Admin with no station assignment, and the referenced station and target master are re-read from Firestore.

The preview verifies an existing target Master, stable matching identity and station, no duplicate Master identity, a complete set of unlinked source documents, and exactly one nonempty legacy FIR ID. It returns a digest over the target/source versions. Commit requires `confirm: true` and the unchanged digest. A transaction updates only link fields and `updatedAt`, preserving source IDs, hearing history and all other historical data. The transaction creates one audit record under a UID/request-derived ID; it includes actor, station, target, source IDs, before/after link fields, request ID, digest and server timestamp. A replay returns the prior result; stale previews, incomplete groups, duplicate target identity, and unauthorized actors fail closed. The local cap is 400 records to leave room for audit writes under Firestore transaction limits.

Client Rules deny migration fields and the browser legacy-link entry point displays a disabled-state message. No migration endpoint is exported or deployed.

## Edges intentionally blocked

- New Master creation as part of migration is not supported; the target must already exist.
- Empty/ambiguous legacy group IDs, identity mismatch, any pre-linked source, duplicate Masters, missing source, incomplete group, and groups over 400 are blocked for manual review.
- No batch fallback is permitted because it would allow partial migration.
- Status is not written by the migration handler; a separately orchestrated trusted aggregate recomputation must follow after an approved integration.

These limits avoid inventing migration semantics beyond the existing link workflow and the confirmed Admin-only policy.
