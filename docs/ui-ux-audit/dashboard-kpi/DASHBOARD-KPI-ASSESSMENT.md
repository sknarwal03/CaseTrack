# Dashboard KPI Cards — Phase 2A Assessment

**Status:** Assessment complete; design and implementation require owner approval.  
**Scope:** Five dashboard KPI cards below the protected hero. The hero and protected pie chart were inspected only for page context and were not changed.  
**Evidence labels:** **Verified** means observed in the current working-tree source or isolated browser run. **Assumption / owner decision** means the source does not establish an approved business definition. **Unverified** means production data, deployed rules, or behavior could not be safely established from this local review.

## 1. Executive summary

The dashboard has five static KPI cards: **Unique FIRs**, **Court Proceedings**, **Active Cases**, **Pending Hearings**, and **Disposed Cases**. The first counts FIR groups; the second, third, fourth, and fifth count proceeding records or proceeding dates. The cards show only a title and number, have no supporting definition or direct click action, and do not offer a card-level loading or error state.

The largest correctness concern is that the labels hide different counting units and current status logic. “Active Cases” counts a proceeding only when its raw status is exactly `UT` or `UI`; “Disposed Cases” counts disposed proceedings; “Pending Hearings” counts non-committed, non-successor proceedings with a parseable `nextDate` today or later. The hearing count can include disposed proceedings with a future date. These are implementation facts, not approved KPI definitions.

**Recommendation:** Option B, a balanced set of five operational cards, subject to approval of proceeding eligibility/status and hearing date rules. Make each count open a matching, authorized filtered list. Resolve calculation definitions before changing labels or code. No application code, business rule, Firestore data/schema/rules, or hero/chart was modified for this assessment.

## 2. Existing KPI inventory

Markup is in [`pages/dashboard.html`](../../../pages/dashboard.html), in `.stats` with five `<article class="stat">` elements. The shared renderer is `renderDashboard()` in [`assets/js/dashboard.js`](../../../assets/js/dashboard.js). Card selectors are `.stats`, `.stat`, `.stat-icon`, `.stat p`, and `.stat strong` in [`assets/css/dashboard.css`](../../../assets/css/dashboard.css). Values are plain text nodes; no card has an `href`, button role, click handler, or `tabindex`.

| Existing card | Purpose / displayed value | Icon and color | Calculation and counting unit | Click, refresh, and states |
|---|---|---|---|---|
| **Unique FIRs** (`#totalCases`) | All FIR groups represented in the loaded dataset. | Solid block glyph; blue icon tile. | `countUniqueFirs(casesCache)` → `getFirSummaries()`. Groups by master/FIR reference; otherwise FIR number + year + station; falls back to record ID when identity is incomplete. Counts a master without proceedings as one FIR. **FIR-level.** | No click. Recomputed on full dashboard render after auth change or `caseAdded`. Initial HTML is `0`; if load fails with no records it becomes an em dash. |
| **Court Proceedings** (`#totalProceedings`) | Total records accepted by `isCourtProceeding()`. | Document glyph; markup says `purple`, but no `.stat-icon.purple` rule exists. | `casesCache.filter(isCourtProceeding).length`. Includes non-UCR court-like records regardless of status; excludes master, explicit UCR/untrace/cancellation aliases and `ucrNumber`. **Record-level.** | No click. Same refresh. Initial `0`; becomes em dash on empty load failure. |
| **Active Cases** (`#activeCases`) | Records whose normalized display status is exactly `UT` or `UI`. | Circle glyph; green tile. | Among proceeding records, skips `committed`; counts `disposed`/`cancellation` as closed; counts exact lowercase `ut` or `ui` as active. Other values are counted in an internal `pending` variable that is not displayed. **Record-level, with raw-status buckets.** | No click. Same refresh. Initial/error value is always `0`, which can look like a verified zero after a load failure. |
| **Pending Hearings** (`#pendingHearings`) | Proceedings with a current/future `nextDate`. | Square glyph; red/purple tile. | One count per accepted proceeding where status is not `committed`, `successorCaseId` is absent, `nextDate` exists, parses, and is at/after local midnight today. It does not require an active status and does not exclude `disposed`. **Proceeding-level, date-based.** | No click. Same refresh. Initial/error value is always `0`. No today/upcoming/overdue split. |
| **Disposed Cases** (`#closedCases`) | Disposed proceeding records. | Check glyph; mint tile. | In the same proceeding loop, counts `disposed` or `cancellation`. Since `isCourtProceeding()` excludes `cancellation`, `cancelled`, and `canceled` statuses, that branch normally amounts to disposed records only. **Record-level.** | No click. Same refresh. Initial/error value is always `0`. |

There is no secondary text, date period, tooltip, comparison, or trend attached to any KPI. Trend chart controls and the page’s other panels are separate dashboard sections and are outside this inventory.

## 3. Data sources and formulas

`loadCases()` calls `loadDashboardCaseData(db)` once and retains the merged result in the in-memory `casesCache`. The dashboard does not issue a separate Firestore query for each KPI.

- **Collections:** `firMasters`, `linkedCases`, and legacy `cases`; record classification/merging/deduplication is in [`assets/js/fir-case-model.js`](../../../assets/js/fir-case-model.js). `fir-status.mjs` supplies `isCourtProceeding()` and shared FIR status derivation.
- **Station-scoped path:** the access context reads the authenticated user’s `userRoles/{uid}` record and verifies an active Admin/Operator role and station assignment. It queries FIR Masters and legacy cases per station, then linked cases per master, keyed by station and `firMasterId`. Same Firestore document paths are deduplicated; legacy records referenced by `legacyCaseId` are suppressed. Query count grows with station count and master count (approximately two queries per station plus one linked-record query per master, in addition to role/station lookups).
- **Non-station-scoped path:** `loadCaseRecords()` concurrently reads all three named collections. Whether this path is allowed depends on Firebase project policy and deployed rules. The assessment did not validate a deployed project or production rule behavior.
- **Aggregation and refresh:** all card calculations run client-side over the same merged array. A new full load starts on auth-state changes and the `caseAdded` event. No listener-based refresh, periodic refresh, or card-specific refresh was found. Other case mutations may therefore leave the counts stale until another full load or page reload.
- **FIR grouping / duplicates:** grouping and loader deduplication cover master references, legacy identity fallback, same document path, and linked-to-legacy references. Distinct document IDs representing the same real court proceeding are not generally merged; fuzzy deduplication is not evidenced.
- **Failure behavior:** the initial markup is zero. When a failed load leaves the cache empty, only Unique FIRs and Court Proceedings switch to an em dash. The other three still show zero. The dashboard does show an error message in the upcoming-hearings/list areas, but not on each KPI.

## 4. Business-rule verification

The inspected business-rule references include [`ADD-CASE-BUSINESS-LOGIC.md`](../../ADD-CASE-BUSINESS-LOGIC.md), [`UX-010-PENDING-COURT-PROCEEDINGS-DECISION.md`](../UX-010-PENDING-COURT-PROCEEDINGS-DECISION.md), and [`AGGREGATE-FIR-STATUS-DESIGN.md`](../../ai-integration/phase-2d-3/AGGREGATE-FIR-STATUS-DESIGN.md). UX-010 expressly leaves several proceeding-level inclusion decisions open. The Phase 2A request does not authorize changing those decisions.

| Topic | Verified current behavior | Assessment / decision needed |
|---|---|---|
| **FIRs vs proceedings** | Unique FIRs groups records; the other four cards use the broad proceeding predicate or a proceeding’s date. | Do not compare these counts as if they share a unit. Label every KPI as “FIRs” or “proceedings/hearings.” Confirm whether “Court Proceedings” should include any non-UCR case record without court identity fields. |
| **Multiple proceedings per FIR** | Every distinct accepted proceeding record contributes independently to proceeding cards; a single FIR may contribute several. | Suitable only if each document represents a distinct proceeding. Distinct-ID duplicates remain a possible overcount. Approve or define a stable duplicate policy before relabeling as active/pending totals. |
| **Under Investigation (UI)** | A record with UI status passes `isCourtProceeding()` unless another exclusion applies, and contributes to “Active Cases.” A master-only FIR contributes only to Unique FIRs. | UI is normally an FIR-level status in current rules. Confirm whether a linked UI-status record is genuinely a court proceeding and should be “active.” |
| **Under Trial (UT)** | UT proceeding records contribute to Active Cases. | Consistent with active court-work interpretation, subject to the broad record-eligibility rule. |
| **Untraced / Cancellation** | UCR/untrace/cancellation records are excluded from `isCourtProceeding()`. FIR summary logic may classify an FIR as UCR or Cancelled, but those FIR statuses do not feed the cards. | These FIRs can appear in Unique FIRs but not as a court proceeding. Confirm if a separate FIR-status KPI is operationally useful. |
| **Committed / disposed proceedings** | Committed proceedings stay in Court Proceedings but are skipped from active/closed card totals. Disposed proceedings remain in total proceedings and count as Disposed. | Existing approved rules indicate committed-only groups can be unresolved at the FIR level, while transferred/committed predecessors should not inflate active work. Decide whether card metrics are proceeding-level and how a committed record with no successor is treated. |
| **Mixed active and disposed proceedings** | Each proceeding is counted separately. A disposed and an active proceeding under one FIR can yield one disposed record and one active record; Unique FIRs still yields one FIR. | This is a defensible proceeding-grain model but must be described clearly to avoid apparent totals not reconciling to Unique FIRs. |
| **Proclaimed Offender** | No PO field participates in any card formula. | A PO flag is accused-level/contextual and should not change proceeding eligibility. A PO-specific card would need a defined unique accused or FIR counting unit and access to relevant accused data. |
| **Hearings: today, overdue, upcoming** | “Pending Hearings” includes today and future dates, excludes past dates; the upcoming-hearings list uses the same date test. Neither distinguishes today from later dates. | It is not a general pending-hearing workload: past-due and missing-date proceedings disappear. Proposed “overdue” must be defined as a valid past date on an otherwise active eligible proceeding. |
| **Disposed proceeding with future date** | Hearing filter excludes only committed or successor-linked records; disposed is not excluded. | A disposed proceeding with a future `nextDate` may inflate Pending Hearings and appear in Upcoming Hearings. **High-priority verified inconsistency.** |
| **Missing / invalid hearing dates** | Missing/falsy and unparseable dates are skipped from the hearing metric/list; no warning or count is shown. | Can conceal active proceedings needing a date or correction. Define a separate missing/invalid-date alert only after owner approval. |
| **Duplicate records** | Same-path duplicates and certain linked/legacy references are handled by the loader. Different document IDs are not merged by business identity. | Data-quality exposure remains; do not implement fuzzy merges without approved rules. |
| **Archived records** | Current aggregate design states archived records are not handled; archive writes/semantics are unresolved. | No archive exclusion/inclusion behavior is verified for KPI calculations. Do not claim archived-case counts. |
| **Station / user access** | Station-scoped loader checks active role/assignment and scopes queries by station. Local isolated browser used a synthetic operator and empty emulator dataset. | No unauthorized records were accessed. Deployed Firestore rules, admin station scoping, and production aggregation exposure remain unverified. Preserve the existing access context for any future KPI work. |
| **Calendar / financial year** | KPI totals are all-time. They do not filter by either year. Hero shows FY; trend control uses calendar-year/month options. | Do not imply that the KPI totals are FY-based. If a period is proposed, specify calendar vs Indian financial year (1 April–31 March) and which record date controls inclusion. |

**Conflicting or evolving documentation:** older Add/Edit notes describe some committed combinations differently from the newer Aggregate FIR Status design. This assessment treats the aggregate design and decision package as the latest source-backed references but does not resolve disagreements. Confirm the current approved rule set with the owner before implementing status-dependent KPIs.

## 5. Functionality assessment

| Card | Recommendation | Reason |
|---|---|---|
| Unique FIRs | **Retain; improve definition and click-through.** | Useful station workload baseline, but all-time status is not a daily action. Click should open FIR Register filtered to the same authorized station(s), with a clear all-time period. |
| Court Proceedings | **Rename or replace after eligibility approval.** | Current name is vague; value includes all accepted proceedings across statuses, including committed and disposed. Candidate label: “Total Court Proceedings,” explicitly record-grain. Could be removed if active/pending workload cards replace it. |
| Active Cases | **Replace with “Active Court Proceedings” only after approval.** | “Cases” implies FIRs, while formula counts records and only exact UI/UT values. Define eligible record and active status list first. Click to filtered All Cases/proceedings list. |
| Pending Hearings | **Improve / rename.** | Current formula is future-or-today hearing dates, not all pending hearing work. A useful replacement separates Today, Upcoming (next 7 days), and Overdue. Click each to a date-filtered diary/list. |
| Disposed Cases | **Rename or replace.** | Formula is disposed proceeding records, not unique disposed FIRs. Candidate “Disposed Proceedings” with a chosen period (e.g. FY-to-date) if an operational review need is confirmed; click to disposed records. |

All cards should be keyboard-accessible links/buttons only if they navigate to a useful filtered view. A card that is only decorative should remain non-interactive and should not imply clickability. Tooltips can explain counting units/edge cases; they should supplement, not replace, readable titles or accessible descriptions. Trend comparisons should wait until the chosen date field and reliable historical coverage are verified.

## 6. UI/UX findings

- **Hierarchy/readability — Medium:** the row is prominent directly under the hero. Desktop numbers are 30px; compact cards reduce them to 23px. Labels wrap on narrower cards, especially Court Proceedings and Pending Hearings. Values are visually clear in empty-state captures.
- **Grid / dimensions — Medium:** desktop uses five columns and 20px gaps. At 1280px each card is about 180px wide; at 1366px about 197px. At widths ≤1100px the grid switches to two columns, and at ≤500px it is nominally one column, but a later 380–500px override switches back to two. At 390px cards are about 176px wide and labels wrap across lines; the fifth card is alone in a shorter final row.
- **Alignment/equal heights — Low:** cards stretch to equal height within each grid row, but row heights differ as content wraps; at 390px, first rows are 105px and the orphaned fifth card is 92px. At 1280–1440px wrapped labels produce 127px cards; at 1920px cards return to the 118px minimum.
- **Color / theme — Medium:** dark cards use blue/navy surfaces with blue, green, red-purple and mint tiles. Light theme uses white/pale-blue cards with corresponding icon fills. The Court Proceedings `purple` class has no matching purple style rule, leaving it visually inconsistent with its four peers. Text and surfaces are readable in the captures, but a formal WCAG contrast calculation was not performed.
- **Icons — Low:** iconography is implemented as mixed Unicode glyphs and colored tiles rather than a consistent icon set. There is no KPI-specific accessible label for these decorative glyphs.
- **Hover/focus/active — Medium:** cards are static `<article>` elements; no hover, focus, active, or pressed state exists. This is consistent with their current non-clickable behavior but prevents direct action from the KPI row.
- **Spacing / radius / depth — Low:** 14px rounded cards, 18px padding, subtle border and shadow align generally with the premium blue surfaces; green/mint accents connect to CaseTrack’s palette. The cards are more utilitarian and less articulated than the finalized hero, but do not visibly conflict with it.
- **Responsive/touch — Medium:** no horizontal overflow occurred at tested widths; touch-target sizing is not applicable because cards have no controls. If made interactive, each card must receive a clear, adequately sized focusable target.

## 7. Responsive verification matrix

**Verified in Chromium** at all ten widths in both Dark and Light themes using a synthetic operator account in the local `demo-casetrack-date-regression` Auth/Firestore emulators. The emulator contained no case records; screenshots therefore show zero-value empty-data cards. No real or unauthorized records were accessed. Results were identical across themes. “Card size” is the measured card width and height in the rendered grid; cards wrap in multiple lines where noted.

| Viewport | Grid / columns | Measured card size(s) | Overflow | Notes |
|---:|---|---|---|---|
| 360px | 1 column | 332 × 118px | None | One card per row. |
| 390px | 2 columns | 176 × 105px; last card 176 × 92px | None | Labels wrap; fifth card is orphaned. |
| 430px | 2 columns | 196 × 92px | None | Labels wrap; fifth card is orphaned. |
| 560px | 2 columns | 256 × 118px | None | Two-column breakpoint despite additional horizontal room. |
| 768px | 2 columns | 360 × 118px | None | Two columns. |
| 1024px | 2 columns | 352 × 118px | None | Main content is narrower with desktop sidebar present. |
| 1280px | 5 columns | 180 × 127px | None | Longer labels wrap, increasing row height. |
| 1366px | 5 columns | 197 × 127px | None | Representative desktop capture. |
| 1440px | 5 columns | 212 × 127px | None | Five columns. |
| 1920px | 5 columns | 273 × 118px | None | Wide cards return to minimum height. |

Representative full-page screenshots (Dark and Light) are stored in [`baseline/`](baseline/): `390px-dark.png`, `390px-light.png`, `768px-dark.png`, `768px-light.png`, `1366px-dark.png`, and `1366px-light.png`. Screenshots include the protected hero for page context; it was not changed.

## 8. Performance and security findings

- **Firestore reads — Medium:** the KPI row reuses one data load, so it does not cause five extra KPI-specific reads. The station-scoped loader’s linked-case query count scales with the number of FIR Masters. Large stations may incur many document reads and latency; there is no KPI-only aggregate/cache. No production read volume or billing estimate was available.
- **Client aggregation — Low/Medium:** FIR grouping and proceeding/date counting run in the browser over all loaded authorized records. This is simple and shares a single data snapshot, but work and memory scale with the station dataset. Repeated full loads can happen on auth changes and `caseAdded`; a data-generation guard ignores stale responses but does not reduce reads.
- **Cache / freshness — Medium:** the in-memory cache is per page session; no server-side materialized KPI or listener refresh was found. Other add/edit/delete mutations may not dispatch `caseAdded`, so freshness after those mutations is unverified.
- **Station scoping — High assurance boundary; production status unverified:** the station-scoped loader explicitly validates role and station and constrains queries. Future KPI implementations must aggregate only this authorized set and not introduce broader client queries.
- **Role/rules / aggregate exposure — Unverified:** source contains access checks and Firestore project policy, but this assessment did not inspect a deployed ruleset or production account. No unauthorized access was attempted. The empty emulator verifies only the local synthetic operator path.
- **Data exposure from counts — Low with current design, subject to scope:** aggregated totals reveal less than record details, but cross-station counts are still sensitive operational data. Any future aggregate endpoint/cache must preserve station and role filtering server-side as well as in the UI.

## 9. Prioritized issue register

| ID | Severity | Finding | Evidence / impact | Decision or next action |
|---|---|---|---|---|
| KPI-01 | **High** | “Pending Hearings” can include disposed proceedings with a future `nextDate`. | Verified formula excludes committed/successor-linked only; disposed is not excluded. | Confirm active-status/date rules; then decide whether disposed proceedings must be excluded. |
| KPI-02 | **High** | Card labels obscure mixed counting units and status definitions. | Unique FIRs is FIR-grain; all other cards are proceeding-grain/date-grain. “Active Cases” is exact UI/UT. | Approve canonical card definitions and labels before implementation. |
| KPI-03 | **High** | Cards provide no direct route to filtered work lists. | Static `<article>` markup; no click handlers. | Approve destinations and filters; make only actionable cards interactive. |
| KPI-04 | **Medium** | Load failures appear as zeros on three cards. | Only first two cards use em dash when initial load fails. | Use a consistent loading/error state separate from a genuine zero. |
| KPI-05 | **Medium** | Active proceedings without dates, invalid dates, and overdue work are invisible to the hearing KPI. | `nextDate` must parse and be today/future. | Consider separate overdue and missing-date queues after defining valid date/status combinations. |
| KPI-06 | **Medium** | Read count grows with master count in station-scoped mode. | One linked collection query per master; all loaded records then aggregate client-side. | Measure at representative station scale before deciding whether to batch or add a secured aggregate. |
| KPI-07 | **Medium** | Dashboard freshness after non-add mutations is uncertain. | Re-load hooks observed for auth changes and `caseAdded`; no periodic/realtime refresh found. | Inventory edit/delete flows and agree refresh trigger before implementation. |
| KPI-08 | **Medium** | Court Proceedings icon lacks a matching purple CSS style. | Markup class exists; stylesheet defines blue/green/red/mint only. | Normalize icon mapping during an approved KPI design pass. |
| KPI-09 | **Low** | Mobile two-column layout creates wrapped titles and an orphaned fifth card. | Verified at 390/430px; no horizontal overflow. | Revisit card count/flow only after the owner selects a KPI configuration. |
| KPI-10 | **Low** | KPI cards have no explanatory definition, time period, or assistive interaction. | No secondary copy, tooltip, or focus state exists. | Add concise definitions and accessible names with the approved functionality. |
| KPI-11 | **Unverified** | Deployed rules, production scoping, and real-data duplication rates were not validated. | Assessment used source and empty local emulator only. | Verify through approved read-only production test when authorized. |

No Critical issue was verified from source/local empty-data testing. The Unverified item is a validation limitation, not evidence of an exposure.

## 10. Proposed KPI configurations

All formulas below are **candidate definitions**, not approved business rules. Any configuration with status-sensitive counts requires an owner-approved eligible-record predicate, inclusion/exclusion statuses, transfer behavior, and handling of unknown/blank status. All clicks must use existing station/user authorization and apply exactly the same filters as the displayed count.

### Option A — Minimal

| Card | Exact candidate meaning and counting method | Use / data / destination | Complexity |
|---|---|---|---|
| Hearings Today | Distinct eligible active proceeding records with one valid next hearing date equal to local calendar today. | Daily court preparation; uses `nextDate` and approved proceeding status; opens today’s Diary list. | Low–Medium |
| Overdue Hearings | Distinct eligible active proceeding records with a valid `nextDate` before today and no later saved hearing date. | Surfaces missed/unscheduled follow-up; opens overdue Diary list. Confirm hearing history/current-date semantics first. | Medium |
| Active Court Proceedings | Distinct authorized linked/legacy proceeding documents in owner-approved active status. | Daily file-management workload; opens active All Cases/proceedings list. | Medium |

**Advantages:** three direct actions, compact mobile row, no decorative totals. **Disadvantages:** no all-FIR baseline and no future hearing visibility beyond today; the active/overdue definitions require approval.

### Option B — Balanced (recommended)

| Card | Exact candidate meaning and counting method | Use / data / destination | Complexity |
|---|---|---|---|
| Unique FIRs | One per FIR Master/approved legacy FIR identity in the current authorized scope; all-time unless an explicit period is selected. | Station workload baseline; opens FIR Register with matching scope. | Low |
| Active Court Proceedings | One per distinct linked/legacy proceeding in the approved active status set; committed/disposed excluded as approved. | Workload queue; opens active proceedings filter. | Medium |
| Hearings Today | One per eligible active proceeding with a valid hearing date today. | Immediate daily preparation; opens today’s Diary filter. | Low–Medium |
| Upcoming Hearings | One per eligible active proceeding with valid date after today through the next 7 calendar days. | Short-term planning; opens date-range Diary filter. | Low–Medium |
| Overdue Hearings | One per eligible active proceeding with valid latest `nextDate` before today. | Follow-up queue; opens overdue Diary filter. | Medium |

**Advantages:** combines stable caseload context with actionable daily and near-term work; explicit date windows; matches Parvi Officer workflow. **Disadvantages:** five cards retain a dense row on desktop and require clear FIR-vs-proceeding labels; overdue and active status semantics need decisions. **Required data:** existing loaded authorized records and valid hearing date fields; no new schema needed if existing dates are trustworthy.

### Option C — Advanced

| Card | Exact candidate meaning and counting method | Use / data / destination | Complexity |
|---|---|---|---|
| Unique FIRs | Unique FIR identities in station/user scope, with optional approved FY or calendar-year registration filter. | Caseload overview; opens matching FIR Register. | Medium |
| Active Proceedings | Unique eligible proceeding documents in approved active statuses. | Active workload; opens active proceedings list. | Medium |
| Hearings Today | Eligible active proceeding with valid date today. | Daily court list. | Low–Medium |
| Hearings Next 7 Days | Eligible active proceeding with valid date tomorrow through day 7. | Weekly court preparation. | Low–Medium |
| Overdue Hearings | Eligible active proceeding with latest valid date before today. | Escalation queue. | Medium |
| Missing/Invalid Hearing Date | Eligible active proceeding with no valid current next date. | Data completion queue; opens records needing schedule entry. | Medium–High; define whether a missing date is expected and how malformed values are detected. |
| Disposed Proceedings (FY-to-date) | Distinct proceedings disposed in the approved Indian FY (1 April–31 March), using an approved disposal date field. | Periodic completion review; opens disposed records filtered by FY. | Medium; date completeness and FY rule needed. |
| Proclaimed Offender FIRs / Accused | Separate metric only after the owner chooses **unique FIRs** or **unique accused** and identifies authoritative PO fields. | PO follow-up queue; opens existing PO Cases filter. | High; likely requires accused-level grouping and validated record scope. |

**Advantages:** surfaces scheduling gaps, period completions, and PO follow-up. **Disadvantages:** more cards increase cognitive load; date/data-quality/PO definitions and potentially broader data access need review; historical trends should be omitted until consistent history is verified. The current source does not support treating PO as a proceeding status or counting trend comparisons as reliable.

## 11. Recommended implementation roadmap

1. **Owner decisions:** approve KPI configuration and definitions for eligible court records, active/terminal/committed/unknown status, mixed active/disposed FIR treatment, hearing status/date rules, date periods, PO unit (if any), and duplicate policy.
2. **Data verification:** with an approved, station-scoped read-only sample, compare proposed counts against FIR Register, All Cases, Diary, Disposed Cases, PO Cases, and legacy link/dedup behavior. Do not export unapproved records or broaden access.
3. **Interaction and state design:** map each card to the existing filtered destination, specify exact filter transfer, loading/empty/error copy, keyboard behavior, focus state, definitions, theme contrast, and mobile layout. Preserve the finalized hero and protected pie chart.
4. **Implementation proposal:** after owner approval, make the smallest scoped changes to KPI markup/styles/aggregation/navigation, keeping all calculations on the authorized dataset unless a secured aggregate is separately approved.
5. **Verification:** test synthetic edge cases (multiple proceedings per FIR, mixed active/disposed, committed successor, UCR/cancellation, PO, duplicate references, missing/invalid/today/past/future dates, archived semantics), verify both themes and the ten widths, and check role/station isolation. These are proposed follow-on acceptance checks, not performed application tests in this assessment.

## 12. Decisions requiring owner approval

1. Select Option A, B, or C. **Recommendation: Option B.**
2. Define “court proceeding” eligibility for legacy/linked records that lack court identifiers.
3. Approve status inclusion and exclusion for active/pending/committed/disposed, including blank/unknown values and committed records without successors.
4. Confirm separate proceeding counts under a single FIR and handling of distinct-ID duplicates.
5. Define hearings Today, Upcoming window, Overdue, disposed-proceeding exclusion, multiple hearing history, and missing/invalid-date treatment.
6. Choose all-time vs calendar-year vs financial-year periods and the controlling date field for any period-based metric.
7. Decide whether PO should appear and whether the unit is unique accused, proceedings, or FIRs.
8. Confirm whether archived records remain excluded while archive semantics are unresolved.
9. Approve filtered destinations and any KPI refresh expectations after case edits/deletions.
10. Authorize any later representative read-only production verification; this assessment used only a local empty emulator dataset.

---

**Assessment-only boundary:** No source code, Firestore data/schema/security rules, unrelated dashboard section, hero, pie chart, baseline/rollback asset, commit, push, or deployment was changed. The six files in `baseline/` and this report are the only requested assessment artifacts. The browser run used a synthetic account and empty local emulator collections; it does not prove production authorization, real-data accuracy, or deployed rule behavior.
