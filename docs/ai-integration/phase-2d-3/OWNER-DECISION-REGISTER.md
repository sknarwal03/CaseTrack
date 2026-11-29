# Owner Decision Register

## Confirmed in this phase

- **SEC-OD-01:** BR-01 through BR-05 are the only approved aggregate-status rules. Overall FIR status derives from linked proceedings. No arbitrary client aggregate writes.
- **SEC-OD-02:** migration is Admin-only, trusted-backend mediated, station-scoped, previewable, explicitly confirmed, atomic, idempotent, and audited.
- **SEC-OD-03:** deletion/detachment must become a soft-delete/archive with actor/time/reason/target/before-after audit. Archive effects on aggregate status require a rule-preserving decision. Until then, affected operations stay disabled.
- **SEC-OD-04:** operators may access their assigned station's IO directory. Cross-station access is denied; Admin retains shared-directory management.

## Still unresolved or requiring release approval

1. **Archive status semantics:** whether an archived proceeding remains in aggregate derivation, whether links remain live, what restoration means, and who may archive/restore. This blocks archive implementation.
2. **Migration edge cases:** local handler links only an existing matching FIR Master and a complete legacy group with one nonempty legacy ID, up to 400 records. It blocks missing targets, duplicate identities, ambiguous/empty IDs, already-linked records and larger groups. Confirm whether a future workflow should create target masters and how groups over 400 are handled.
3. **Aggregate refresh orchestration:** choose triggers or validated post-write calls and define reconciliation cadence/retry/dead-letter handling. Current local recompute handler is not exported or wired.
4. **IO legacy data:** confirm a reviewed migration/assignment plan for existing global records before operator rollout. No real records were inspected. Firestore Rules cannot project/strip fields from a document returned by a list query; every operator-visible document must use the approved minimal schema.
5. **Deployment and credential safety:** owner previously attested Firebase CLI OAuth revocation and logout, but no independent verification was attempted. Continue to treat prior credential material as exposed. Deployed Rules, Functions parity, IAM, and production data schema remain unverified in this phase.
6. **Known regression:** the existing status-map CSS color-token test remains failing as recorded in Phase 2B–2D-2. It was not changed to mask the failure.

No BR-06+ rule or archive behavior was inferred.
