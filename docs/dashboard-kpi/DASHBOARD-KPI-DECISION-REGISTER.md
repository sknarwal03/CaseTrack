# Dashboard KPI Decision Register

Phase: 2B.41 decision freeze. Scope: six dashboard KPI cards and the supporting data engine/UI. The user instructed the team to defer further business-rule discussion and implement only what existing verified data can support.

## Status vocabulary

- **Approved:** Explicitly specified by the owner in the Phase 2B.41 request.
- **Implemented:** Present in local source and supported by evidence/tests.
- **Partially implemented:** Some requirements work; the rest are unavailable or deferred.
- **Deferred:** Explicitly postponed, or cannot be implemented safely with available data/authorization.
- **Blocked:** A required security or technical dependency prevents safe use.
- **Unverified:** Source exists, but deployed or real-world behavior is not proven.
- **Superseded:** Replaced by a later explicit owner decision.

## Approved decisions

| ID | Decision | Status |
|---|---|---|
| D-01 | Replace the KPI layout with exactly Total FIRs, Active Proceedings, Disposed Proceedings, Today's Hearings, Overdue Hearings, and Proclaimed Offenders. Remove the standalone Court Proceedings card only. | Approved; implementation tracked below |
| D-02 | Total FIRs is unique FIR-grain, includes valid masters with no proceedings, defaults to current calendar year by FIR registration year, supports All Years and independent year filter. | Approved |
| D-03 | Active Proceedings has Under Trial FIRs and Active Proceedings measures; unknown status must not be guessed; committed, final disposed, investigation-only and UCR/cancellation records are excluded from active trial records. | Approved |
| D-04 | Disposed Proceedings has Fully Disposed FIRs and Final Disposed Proceedings; supports registration-year and disposal-year bases; missing disposal date is included in All Years/registration-year but excluded from a selected disposal year with a data-quality alert. | Approved |
| D-05 | Today's Hearings counts hearing occurrences, not FIRs; includes active trial and pending UCR/cancellation hearings; preserves work scheduled today after today's completion/update/disposal/committal; excludes proceedings closed before that hearing. | Approved; current outcome history is insufficient for full calculation |
| D-06 | Overdue Hearings counts distinct past scheduled hearings still unresolved; excludes today, future, invalid/missing dates, and resolved hearings. | Approved; current outcome history is insufficient for full calculation |
| D-07 | Proclaimed Offenders has PO FIRs, Estimated PO Persons, and PO Records. Active PO is current `poStatus === true`; disposed FIR does not auto-resolve PO. | Approved; active-flag interpretation is source-aligned, production mapping unverified |
| D-08 | Estimated persons use normalized exact accused-name + father-name matching only; missing identity produces a separate estimate; no fuzzy, transliteration, or source-record merging. Estimate is not verified identity. | Approved |
| D-09 | Preserve station authorization: Admin may aggregate/choose authorized stations; Operator remains assigned-station only. | Approved; Admin station list is delivered by existing authorized endpoint; deployment unverified |
| D-10 | Do not weaken rules, create unsafe persistent case-data caches, modify source records for calculations, or display fabricated numbers/zero on fetch failure. | Approved |
| D-11 | Use a shared data engine, state management, synchronization, dedupe, alerts and responsive/light/dark UI where compatible with existing architecture. | Approved |
| D-12 | Do not implement centralized accused identity system from Phase 2B.33 Option C. | Superseded by Basic/Normalized Exact Matching |
| D-13 | Phase 2B.42 archive/soft-delete/inactive-record proposal was not approved; Phase 2B.43 and subsequent rule discussions are deferred. | Deferred |

## Decisions not approved

No additional rules are created by this register. In particular, archive semantics, new timezone rules, unknown record lifecycle values, committed-only FIR aggregate changes, and inferred hearing outcomes remain unresolved. Affected values must be incomplete/unavailable when they cannot be calculated without those assumptions.

## Current implementation state

See [`DASHBOARD-KPI-IMPLEMENTATION-REPORT.md#kpi-status`](./DASHBOARD-KPI-IMPLEMENTATION-REPORT.md) and [`DASHBOARD-KPI-UNRESOLVED-BACKLOG.md`](DASHBOARD-KPI-UNRESOLVED-BACKLOG.md). Code-backed decisions are labeled separately from owner-approved requirements; implementation does not itself prove production correctness.
