# Aggregate FIR Status Design

## Source of truth

The authoritative inputs are the FIR Master identity/station and all linked `linkedCases` / `cases` proceeding documents. `firMasters.firStatus` is a **cached display field**, not authority. The local aggregate handler writes `firStatusAuthority`, `firStatusSourceHash`, `firStatusSourceCount`, and `firStatusDerivedAt` as provenance. Browser code must derive the displayed value from authorized linked records and must not persist its own aggregate.

The shared domain function is `deriveFirStatus` in `assets/js/fir-status.mjs`; there is no second status calculator. `functions/fir-status-aggregate.cjs` imports and invokes that same function.

## Approved result behavior

- Any linked court proceeding with normalized status UT/Under Trial yields FIR `UT`.
- A committed-only group with no active Sessions successor returns `Unresolved`; the overall state is not guessed from the committed predecessor.
- A group with only completed court records yields `Disposed`; individual outcome fields remain on their proceeding records.
- Completed court proceedings take precedence over a pending UCR, per BR-05.
- With no court proceedings, a cancellation UCR maps to `Cancelled`, an untraced UCR maps to `UCR`, and a FIR without proceedings maps to `UI`.
- Unknown court status combinations return `Unresolved`. The trusted handler rejects the recomputation without changing the cached master status.
- Archived records are not handled because archive semantics are unresolved and no archive writes are enabled.

## Authorization and concurrency

`createFirStatusAggregateHandler` requires an authenticated callable context UID, reads the role from `userRoles/{uid}`, verifies active Admin or assigned active Operator status, checks password-setup state, loads the target master and station, and rejects cross-station operators. Client Rules permit no master aggregate writes; `saveFirMaster` strips `firStatus`, status aliases, and cache provenance from request fields.

The handler reads the master, role, station, and linked record queries inside a Firestore transaction. The source fingerprint includes document identity/version and status/link inputs. Transaction retry/revalidation prevents a stale read from blindly overwriting a concurrent status update. Unresolved/integrity-error states do not update the cache.

## Limitations

The local handler is not exported from `functions/index.js` or invoked after each current client write. Therefore cached fields may remain stale until a separately approved orchestration phase wires every proceeding mutation and establishes retries/reconciliation. Local tests validate handler logic only; they do not prove deployed authorization or trigger delivery.
