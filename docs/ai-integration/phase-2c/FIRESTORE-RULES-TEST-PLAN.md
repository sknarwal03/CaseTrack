# Firestore Rules Test Plan

## Status

**BLOCKED for release.** No Phase 2C emulator tests were run and no candidate rules were changed. The existing repo rules candidate and deployed default rules differ materially. This plan uses only synthetic fixtures and Firebase Emulator Suite; tests must never point to a production project.

## Test harness and safety controls

- Start a dedicated Firestore Emulator on the repository's configured local endpoint (port 8080) with a unique non-production project ID.
- Assert emulator host and project ID before loading fixtures; fail closed if either is absent or appears to be a real project.
- Load rules explicitly from a temporary reviewed candidate file. Do not use `firestore.test.rules` as a candidate: it intentionally grants broad authenticated test access and is test-only.
- Use `@firebase/rules-unit-testing` authenticated contexts with synthetic UIDs, role records, station docs, FIR masters, linked records and cases.
- Clear emulator data between test groups. Do not import Firestore exports or production snapshots.
- Test both direct `get` and queries; include malformed/missing station IDs and documents with no station field.
- Keep test reports to pass/fail counts and synthetic IDs. Never log real data, auth tokens, setup codes, or credential files.

## Authorization test matrix

| Scenario | Expected result |
|---|---|
| Unauthenticated read/write to every collection and nested path | Denied |
| Authenticated user with no role, malformed role, inactive/revoked role, or `mustChangePassword=true` | Denied |
| Active operator reads own role document | Allowed only if this remains an approved need; role mutation denied |
| Operator lists `userRoles`, role history, governance, setup-code, rate-limit, idempotency paths | Denied |
| Operator reads own station; reads another station | Own permitted as approved; other denied |
| Admin queries all stations | Allowed only after owner confirms global scope |
| Operator reads/list queries for each station-scoped collection with exact assigned station | Allowed when workflow requires |
| Operator direct-gets a document from a different station or missing station | Denied |
| Operator broad/unconstrained query that could return another station | Denied |
| Operator changes `policeStationId` during update, or creates forged cross-station master link | Denied |
| Operator updates protected identity, ownership, audit, or immutable fields | Denied |
| Operator case/register field updates required by diary/hearing workflows | Allowed only for approved field set and valid station |
| Operator creates/deletes `cases` or `linkedCases` | Expected policy must be confirmed; default recommendation is deny unless a documented workflow requires it |
| Admin modifies permitted dictionary or officer/judge records | Allowed only for approved global registry fields |
| Operator reads/writes shared dictionaries | Resolve business scope; test exact approved operations |
| `settings` access to public config vs user-private settings | Separate collections/docs and test least disclosure |
| `firIdentityClaims` missing doc get, cross-station get/list, and attempted writes | No existence oracle across stations; all client writes denied |
| Invalid field types, oversized fields, unknown fields, extra nested maps | Writes denied |
| Legacy records with no `policeStationId`, malformed references, missing master | Denied or explicitly handled through controlled migration; never silently broaden |
| Role station reassignment while session is active | New station becomes effective only after authoritative role state; old station denied |

## Workflow regression tests

Construct synthetic browser/API contract scenarios for:

1. Sign-in and role load (`userRoles/{uid}`), including inactive and first-password-change states.
2. Station selector and station directory access.
3. FIR register list, search, detail, status-map query, and result counts.
4. FIR master save through `saveFirMaster` (test only in emulator/local function harness; never invoke deployed callable).
5. Linked-case create/update and legacy case lookup.
6. Register diary hearing date, next date, trial stage and charge date updates, including existing transaction fields.
7. Judge and investigating-officer lookup/edit/link flows.
8. Settings load/save, crime-head list/create, operator management functions.
9. Offline/read-only behavior and permission-denied UX.

For each workflow, assert intended role/station, exact read/write fields, and denied adjacent station. Include query constraints and pagination. A rules test that passes without these workflows is insufficient.

## Exit criteria

- All denial tests pass; no unexpected allow exists, including collection group and nested paths.
- All explicitly approved existing workflows pass with synthetic records under the candidate rules.
- Zero production endpoints, real records, credentials, or externally routed data are used.
- Test output and emulator configuration reviewed for accidental credential/project leakage.
- Results, tool versions, commit/source hash and candidate rule hash recorded in a subsequent owner-reviewed report.

Until then, compatibility is **BLOCKED** and no rules deployment is approved.
