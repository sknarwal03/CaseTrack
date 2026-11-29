# Root Cause Analysis

## Why legitimate workflows were denied

The Phase 2D-1 deny-by-default candidate intentionally closed client create/delete and tightly constrained updates before mapping all existing write flows. CaseTrack's Add Case UI writes linked proceedings from the client, supports same-station predecessor/successor linking, and writes shared preferences to a single global `settings/preferences` document. Those patterns did not fit the initial restrictive rules. The IO directory also lacks station ownership while exposing personal contact fields, so operator reads cannot safely be granted by current document data.

## Resolution

- Allowed only same-station, active-role proceeding creation and allowlisted proceeding edits; master identity, aggregate `firStatus`, role, ownership, station and creation identity remain immutable to clients.
- Allowed same-station predecessor/successor links only when both endpoints resolve after the atomic write to linked/legacy case records with matching station and master identity.
- Moved preference access to `settings/{Auth UID}` with a closed field set and removed unauthenticated client fallback writes.
- Allowed tightly shaped create-only crime-head registry additions to active operators, matching the existing Add Case workflow.
- Kept migration, deletion/detachment, aggregate FIR status, and operator IO directory access denied because safe client-side enforcement or approved policy is absent.

## Regression test observation

The emulator suite first revealed a Rules expression-evaluation ceiling in denied update paths. The final local candidate was simplified and the suite rerun; the final result is 13/13 passing groups. This is an emulator behavior finding, not evidence about deployed rules.

## Existing suite

`npm test`: 60 tests total, 59 passed, 1 failed. The failure is `test/fir-statusmap.test.mjs` line 47, expecting `#5B8DEF` but receiving `undefined` at line 60. It concerns the protected status-map CSS token contract; this phase did not modify chart/status-map implementation or its test. The failure remains unresolved and is not attributed to the Rules or preference changes based on current evidence.
