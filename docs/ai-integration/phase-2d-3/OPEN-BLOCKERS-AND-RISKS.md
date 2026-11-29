# Open Blockers and Risks

1. Aggregate handler is not exported or triggered after every proceeding/status/migration mutation; cached `firStatus` may be stale until an approved orchestration and reconciliation process is added.
2. Migration handler tests pass locally, but callable transport, deployed authorization, endpoint exposure and operational audit review are unverified because the handler is unexported and undeployed.
3. The archive policy is blocked: no agreed aggregate treatment, role matrix, restore rule or reason/retention policy. Saved delete paths stay disabled.
4. Operator IO data schema has not been inspected in production. Rules do not strip fields from list results; legacy records with extra sensitive fields require approved inventory/sanitization before operator rollout.
5. Current client flow has not been end-to-end tested against Rules after disabling migration/deletion and modifying IO queries. Emulator tests cover Rules and handlers separately.
6. Admin IO page depends on existing `getCaseAccessContext` and station-list endpoint behavior; integration UI tests have not been run.
7. Functions handler tests use synthetic auth context objects and emulator Admin SDK, not callable transport/token verification or live IAM.
8. Phase 2B documented broad deployed default Firestore Rules and project-level Editor risk. Phase 2D-3 does not re-inspect deployed resources and performs no authenticated CLI operations.
9. Prior Firebase CLI OAuth material remains treated as exposed. Owner attested revocation/logout in Phase 2D-2; no independent verification here.
10. Existing status-map token test failure remains (`npm test`: 62/63). No lint configuration or production verification was added.

No production readiness claim follows from emulator-only evidence.
