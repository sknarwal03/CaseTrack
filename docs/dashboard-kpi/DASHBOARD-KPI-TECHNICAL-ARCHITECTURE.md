# Dashboard KPI Technical Architecture

## Design

`assets/js/fir-case-model.js` remains the shared authorized Firestore loader and FIR identity/aggregation service. A new pure `assets/js/dashboard-kpi-model.mjs` calculates KPI results from the authorized in-memory records and `getFirSummaries()` output; it owns normalized eligibility, date/year filters, deduped alerts, and estimate grouping. `assets/js/dashboard.js` remains the page orchestrator and pie-chart owner; only its non-chart load lifecycle/event integration may change. KPI UI is isolated in `assets/js/dashboard-kpi-ui.js` and `assets/css/dashboard.css` selectors scoped to a dedicated KPI root. No chart code/selectors are edited.

## Data flow and state

Auth state -> existing role/station access context -> one shared authorized dataset -> normalized records/FIR summaries -> pure calculation snapshot -> card render. The page carries explicit loading/success/partial/error/unauthorized/offline state, generation IDs to discard stale responses, retry, visibility/reopen and reconnect refresh, and one calendar-boundary timer. Auth changes clear in-memory records and listeners before loading another UID. No police record cache is written to localStorage/IndexedDB. UID-scoped localStorage stores filters only, never counts or record details.

Remote synchronization reuses existing authorized query constraints; listener teardown is required when auth or dashboard lifetime changes. Listener/query failure makes impacted totals unavailable. If exact same-constraint snapshot subscriptions cannot be established from the existing loader, fall back to explicit refresh/reconnect and mark remote real-time refresh incomplete instead of opening broader queries.

## Navigation and scope

All links carry only filter parameters, not record payloads. Destination pages must reload through their existing authorized loaders. Station IDs are accepted only if present in the existing authorized station list; Operator input is ignored/rejected. Year values must be All or valid four-digit years. No Firestore Rules or callable authorization is widened.

## Unsupported metrics

Persisted hearing dates/stages do not reliably identify outcome completion or whether the record was closed before a hearing. Today's completion subtotals and Overdue remain unavailable. PO uses current `poStatus === true`; source lifecycle semantics beyond that boolean are unverified. KPI preferences are device-local pending safe existing settings field support. No server aggregate, persistence, schema change, or identity registry is introduced.

## Failure and refresh

Initial loading uses skeleton; successful no-match is zero; error/unverified state is unavailable. Retry is user-triggered with bounded safe automatic retry/online refresh; page visibility and midnight transition recalculate/reload. Snapshot listeners use stored unsubscribe handles and are disposed on auth switch/unload. Avoid interval polling and duplicate per-card reads.
