# Current Implementation Inventory

Source and prior KPI documentation review, Phase 4A.1. No app source was modified.

| Path | Purpose / relevant code | Inputs → outputs / dependencies | Shared / redesign impact |
|---|---|---|---|
| `pages/dashboard.html` | Six KPI articles, labels, filters, reset/detail controls, quality center, native dialog; module entry | Static markup/data attributes → UI root | Shared Dashboard document; keep chart/hero markup protected |
| `assets/css/dashboard.css` | `.dashboard-kpi-*`, `.dashboard-kpi-grid`, theme/responsive rules | Theme tokens + layout → appearance | Shared Dashboard stylesheet; scope edits narrowly |
| `assets/css/shared.css` | Shared colors, responsive and reduced-motion rules | Global theme → tokens | Site-wide cascade impact |
| `assets/js/dashboard-kpi-model.mjs` | KPI definitions/calculation, date parsing, PO estimate, alerts | Authorized records + filters → counts and alerts | KPI-only; all card values depend on this contract |
| `assets/js/dashboard-kpi-ui.js` | Rendering, local filters, dialogs, alerts and event handlers | KPI events + DOM/localStorage → visible state | KPI-only; interaction and persistence impact |
| `assets/js/dashboard.js` | Dashboard data lifecycle/event orchestration plus protected charts | Authenticated data → Dashboard UI | Shared with pie chart; do not change chart logic |
| `assets/js/fir-case-model.js` | `getCaseAccessContext`, load/subscribe, merge/dedupe, `getFirSummaries` | Auth role/stations + Firestore → scoped records | Shared/security critical |
| `assets/js/fir-status.mjs` | Canonical FIR status derivation | Master + proceedings → aggregate status | Shared across features |
| `assets/js/settings.js`, `firebase-project-policy.js`, `firebase-functions.js` | User settings, project policy and Functions endpoint | Auth/config → permitted context | Security-sensitive shared dependencies |
| `assets/js/cases.js`, `po-cases.js`, `disposed-cases.js`, `fir-index.js`, `fir-statusmap-data.js` | KPI destination lists/links | URL filters + authorized loader → detail views | Shared destinations; filter parity needs verification |
| `assets/js/register-diary.js`, `proceeding-fields.mjs`, `hearing-date.js` | Hearing date/stage and diary workflow | Case records + browser-local file state → diary | File state is not hearing outcome evidence |
| `test/dashboard-kpi-model.test.mjs` | Synthetic model tests | Fixture records → assertions | Prior report: 7/7 passed; not rerun in 4A.1 |
| `scripts/dashboard-kpi-visual-check.mjs` | Earlier synthetic Playwright matrix | Isolated app + fixtures → screenshots/assertions | Prior evidence only; Phase 4A.1 used temporary spec, now removed |
| `docs/dashboard-kpi/DASHBOARD-KPI-{BUSINESS-RULES,DATA-MAPPING,DECISION-REGISTER,IMPLEMENTATION-REPORT,IMPLEMENTATION-TRACKER,TECHNICAL-ARCHITECTURE,TEST-REPORT,UI-UX-SPECIFICATION,UNRESOLVED-BACKLOG}.md` | Prior rules, architecture, decisions and evidence | Historical approved/source review → constraints | Preserve and use as historical records |
| `docs/ui-ux-audit/dashboard-kpi/DASHBOARD-KPI-ASSESSMENT.md` | Earlier five-card/Phase 2A snapshot | Historical facts → prior recommendation | Retain; superseded by subsequent six-card decision |

Source review confirms six cards, date filters, status/detail controls, cached-state display pathway, shared station-scoped data model and explicit unavailable hearing metrics. Production rules, current scope freshness and live dialog behavior require a verifiable live browser session. Prior test/build claims are historical and are not production verification.
