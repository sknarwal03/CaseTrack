# Refined Implementation Roadmap

No implementation phase started. Recommended dependency order: **4B → 4C → 4D → 4E/4F → 4G → 4H**.

| Phase | Objectives / issues | Likely files | Dependencies / acceptance | Explicit exclusions |
|---|---|---|---|---|
| 4B — Business Rules and Owner Decisions | Resolve ODR-02–10; disposal/PO/hearing/date/archive/scope/freshness; review clipping/pointer issue | Decision/business-rule docs first | Owner approves unit/scope per measure; no invented outcomes; preserve six cards | No app edits before approval |
| 4C — Premium Reference-Based Card Design | KPI-UI-01 hierarchy, accents, glass, wave | KPI-only dashboard HTML/CSS | Approved six-card content; compare against attached reference | Pie chart, hero, background, sidebar, topbar, Case Trends, Quick Actions untouched |
| 4D — Responsive Layout | KPI-RS-01 clipped controls/subtitles and narrow 6-column layout | KPI-only CSS/markup | 20 combinations with all content visible; no clipping/overflow; touch targets usable | No broad Dashboard redesign |
| 4E — Hearing and PO Data Accuracy | KPI-FN-01, KPI-DQ-01 and PO lifecycle | Model/UI/workflow only if approved | Auditable event/lifecycle fields and fixtures; reconcile units and counts | No live record edits or estimates treated exact |
| 4F — Filters and Drill-down | KPI-DQ-03, KPI-FN-02 | KPI UI and supported destination filters | Mouse/keyboard controls work; correct reset/scope; no chart overlap | No chart changes or authorization widening |
| 4G — Complete Testing | KPI-DQ-02, KPI-AX-01, KPI-PF-01 | Tests, audit scripts and docs | Live freshness/scope where authorized; exact 10×2 matrix/40 screenshots; axe, keyboard, contrast, scale profile | No live load tests or deploy |
| 4H — Approval and Freeze | Accept evidence/open limits | Reports only | Owner sign-off | Deployment separate |

Keep VIS-012 deferred. Any fix to pointer obstruction must remain outside the protected pie-chart implementation.
