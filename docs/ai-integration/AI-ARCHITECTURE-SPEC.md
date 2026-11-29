# CaseTrack AI Architecture Specification

**Status:** PROPOSED architecture grounded in VERIFIED repository findings. No AI component is implemented.

## 1. Verified application map

The Vite app has multiple HTML entry points (see `vite.config.js`): `index.html`; login; dashboard; cases; FIR Register; FIR Index; FIR Status Map; PO Cases; Disposed Cases; Register Diary; Reports; Settings; Admin Panel; password setup/change; All Judges; and Manage IO. `assets/js/shared-layout.js` supplies the common navigation, search, auth-aware role display and hearing notifications. Page modules compose the case views and share `assets/js/fir-case-model.js`.

| Area | Verified implementation and boundary |
|---|---|
| Dashboard | `pages/dashboard.html`, `assets/js/dashboard.js`, `assets/css/dashboard.css`; case counts/trends/status and local dashboard tasks. The protected pie chart was inspected only as part of architecture mapping and was not changed. |
| FIR Register | `pages/fir-register.html`, `assets/js/fir-register.js`; summarizes FIR identity, linked proceedings, accused, witnesses, court/UCR records and timelines. |
| FIR Index | `pages/fir-index.html`, `assets/js/fir-index.js`; FIR search/list, year filters, paging and page-number editing. |
| FIR Status Map | `pages/fir-statusmap.html`, `assets/js/fir-statusmap.js`, `assets/js/fir-statusmap-data.js`, `assets/js/fir-statusmap-model.mjs`; year/station status counts and detail dialog. |
| All Cases | `pages/cases.html`, `components/add-case/add-case.js`, `assets/js/cases.js`; direct case/proceeding workflow and detail/edit dialogs. |
| PO Cases | `pages/po-cases.html`, `assets/js/po-cases.js`; derived from accused `poStatus` and proceeding state. |
| Disposed Cases | `pages/disposed-cases.html`, `assets/js/disposed-cases.js`; derives disposal rows from hearing-stage records and judgement/disposal fields. |
| Register Diary | `pages/register-diary.html`, `assets/js/register-diary.js`; daily listing, hearing date records, file markers and notes/photos in browser storage. |
| Reports | `pages/report.html`, `assets/js/report.js`; in-browser aggregation and export flow. |
| Settings/auth | `pages/settings.html`, `assets/js/settings.js`; login and setup pages use Firebase Auth in `assets/js/login.js` and related modules. |
| PWA | `public/manifest.webmanifest`, `assets/js/pwa.js`, `public/sw.js`. Static shell/assets are cached; authenticated pages and Firebase requests are excluded. Firestore offline cache is not enabled in the inspected config. |

## 2. Verified backend and data model

- `firebase/firebase-config.js` initializes Firebase Auth and Firestore in the browser. Its Firebase client configuration is bundled client-side; no secret value is reproduced here. No OpenAI key or AI endpoint exists in the inspected source.
- `firebase.json` points to `firestore.admin-panel.rules` and `functions/`, runtime `nodejs22`; emulator ports are local. `.firebaserc` and `scripts/assert-firebase-project.cjs` define a deployment project guard. A proxy for selected production Functions exists in `vite.config.js` for ordinary development; it is not evidence that deployment state was queried.
- `functions/index.js` exports callable `saveFirMaster`, Admin role/station functions, and HTTP operator password-setup endpoints. `functions/save-fir-master.js` requires an authenticated UID, active role and station, normalizes FIR identity, detects duplicates/legacy matches, and transactionally writes a Master plus identity claim. This is an example of a useful server-side pattern, not a complete authorization audit of all deployed handlers.
- Top-level collections found in active code/rules include `firMasters`, `linkedCases`, legacy `cases`, `firIdentityClaims`, `userRoles`, `policeStations`, `crimeHeads`, `judges`, `investigatingOfficers`, and `settings`; additional function flows use operator setup/rate-limit collections. No subcollection-based case hierarchy is used by the inspected shared model.
- `fir-case-model.js` merges a parent FIR Master with multiple top-level linked and legacy proceedings. It recognizes old field aliases and UCR records; `getFirSummaries()` groups records by master reference or legacy FIR number/year/station.
- Admin and operator scope differ: repository rules grant active operators access by assigned station ID; active admins can access station-owned case records. The app loads authorized sets into browser memory for filtering and rendering. The app-side station check is not a replacement for Firestore Rules.

### Data/business rules verified in source

| Rule | Verified behavior | Evidence |
|---|---|---|
| FIR identity | Unique tuple is normalized FIR number + year + stable station ID; callable checks active role/station and uses a hashed identity claim in a transaction. Legacy identity matching is available. | `assets/js/fir-case-model.js` (`sameFirIdentity`, `saveFirMaster`); `functions/save-fir-master.js` (`claimIdFor`, `assertAuthorizedRole`, handler). |
| Multiple proceedings | A single Master can be represented by linked proceeding documents; merged records inherit selected Master identity fields. Legacy cases are grouped/linked separately. | `assets/js/fir-case-model.js` (`mergeCaseRecords`, `getFirSummaries`, `loadRecordsForFir`). |
| UT/UCR/status | `deriveFirStatus()` returns UT if a court proceeding exists with a status not terminal, also returns UT when all court proceedings are `committed`; returns Disposed for other all-terminal court proceeding sets. With no court case it interprets UCR report type as UCR/Cancelled; otherwise UI. | `assets/js/fir-status.mjs`. This is current code behavior, not an independently approved policy. |
| Hearing dates | Date records are arrays with `kind` `previous`/`next`; Diary reconciliation normalizes the next hearing and writes through a Firestore transaction. Older `registerDiaryDaterecords` and `registerDiaryDateRecords` aliases are read/cleared. | `assets/js/register-diary.js`; `assets/js/notification-date-dialog.js`; `components/add-case/add-case.js`. |
| Charge date | `latestChargeDate()` selects the latest valid date whose normalized stage is `Charge` and returns `YYYY-MM-DD`. | `assets/js/charge-date.js`. |
| Diary behavior | Cases are loaded through the common model and filtered by `isCourtProceeding`; judge records come from `judges`; date records sync to a case document; day-specific markers/status are localStorage; notes/photos use localStorage/IndexedDB. | `assets/js/register-diary.js`. |
| PO lifecycle | PO rows derive from accused `poStatus`; status categories are UI mappings (`disposed` -> closed; `committed` -> review; UI -> pending; etc.). | `assets/js/po-cases.js`. This does not prove a complete statutory/lifecycle model. |
| Disposal/judgement | Disposed Cases reads `hearingDateRecord` (with legacy local fallback), filters stage `disposed`, and displays judgement/judgment and date data. Other views also display `decisionDate` and disposal fields. | `assets/js/disposed-cases.js`, `assets/js/fir-register.js`, `assets/js/cases.js`. |
| Court levels | Forms and diary consume `courtType`, `courtName`, judge designation/type; Diary branches for Sessions (`session`, DJ/ASJ) and JJB (`jjb`, JJB/ACJ). | `components/add-case/add-case.js`, `assets/js/register-diary.js`. Exact legal workflow semantics are not sufficiently established. |

See [AI-DECISION-AND-RISK-REGISTER.md](AI-DECISION-AND-RISK-REGISTER.md) for verified-vs-unresolved business rules.

## 3. Proposed components and boundaries

```mermaid
flowchart LR
  U[User] --> P[CaseTrack PWA]
  P --> L[Device runtime: deterministic parser, local state, safe renderer]
  P -->|ordinary authenticated reads/writes| F[Firebase Auth + Firestore]
  P -->|approved fixed generic request only| G[Generic OpenAI planner]
  L -->|typed domain read, authorized current-user scope| D[Existing CaseTrack domain modules]
  D --> P
  F -->|authorized records over TLS| P
  P -->|exact approved mutation only| C[Future commit endpoint / Cloud Function]
  C --> F
  P -. no private prompts, transcripts, identifiers, records, or results .-> G
```

### Component responsibilities

1. **CaseTrack PWA (proposed):** UI, user authentication state, local chat state, explicit confirmation, accessibility and safe JSON/DOM rendering. It may call existing domain read paths in response to locally parsed intent. It must not serialize private context into AI requests or third-party telemetry.
2. **Device AI runtime (proposed):** first-party deterministic intent/identifier/date parsing and local context only. A small local model may be evaluated behind an optional, capability-tested interface; it cannot replace authoritative existing business logic, and its output must be treated as untrusted input.
3. **Generic OpenAI planner (proposed, tightly constrained):** at most, takes a server-curated generic task enum, application version and non-sensitive allowlisted schema. It does not receive a user-authored prompt by default. The safest initial release can omit this component entirely and rely on static help plus a local parser.
4. **Firebase/Cloud Functions (verified existing + proposed AI endpoints):** existing Auth and Firestore remain authorization/synchronization systems. A future commit endpoint validates actor, exact case target, version and approval. Cloud Functions may enforce auth, policy, schema, audit and persistence; they must not infer sensitive prompts or send records to OpenAI.
5. **Existing domain logic (verified):** FIR Master identity, links, proceedings, hearing normalization, status calculation and existing validation stay authoritative. AI tools call narrow typed adapters over these functions instead of reimplementing domain rules.

## 4. Architecture alternatives

| Option | Privacy | Security | Performance | Offline | Complexity | Compatibility | Maintenance | Relative cost |
|---|---|---|---|---|---|---|---|---|
| A. Existing PWA + deterministic local tools | Strongest/easiest to prove if no prompt egress; case reads still use current Firestore sync | Reuses current auth/rules; must add tool allowlist and write protocol | Fast for search/filter; language understanding limited | Only over data already available locally; current Firestore persistence is off | Low–medium | Broad browser support | Low | Low; no inference compute |
| B. PWA + on-device LLM | No model-server data egress if runtime and assets verified; local model can still expose text in app state | Larger attack surface, prompt injection, model/runtime supply chain, browser compromise | Device/model-dependent; memory/battery and download size | Model can run offline after installation, data still needs local cache | Medium–high | Uneven; Chrome built-in foundation APIs currently exclude Android; custom WebGPU/WASM broadens reach but requires fallback | High: browser/model revisions | Medium (engineering, storage, support) |
| C. Native Android companion | Can use local native speech/model APIs and OS controls; sync remains a separate policy | Better key/device integration possible, still not immune to rooted/unlocked device | Best access to device acceleration | Strong local capabilities possible | High; second client and parity | Android only; desktop remains separate | High | High |
| D. Department-controlled private AI runtime | Keeps inference within controlled environment if deployment, logs and network isolation are verified | Centralized control, but expands sensitive-data attack surface and admin/IAM responsibilities | Server-dependent, potentially consistent | Requires network unless local private deployment | High | Broad clients | High | High; GPU/ops costs |

**Recommendation:** Start Phase 2 only after authorization, using Option A as the first release boundary. Treat B as a later optional feasibility spike on synthetic data. Do not choose C or D without owner approval because either changes deployment/platform posture.

## 5. Business logic integration constraints

- Do not expose arbitrary Firestore queries or document paths as model tools.
- Carry the signed-in user context implicitly from Firebase Auth; never trust actor IDs supplied by an LLM.
- Use existing `getCaseAccessContext()`, station scoping and repository rules for reads; enforce server-side authorization again for writes.
- Keep `deriveFirStatus()`, `latestChargeDate()`, hearing-date normalization and linked FIR identity helpers authoritative; do not duplicate their policy in an LLM prompt.
- Implement pagination, year/time bounds and result caps so tools do not load or return an entire station dataset by default.
- Render case data as text/known components, never as generated markup or executable code.

## 6. Verification status

- **VERIFIED:** repository entry points, page modules, PWA cache policy, Firebase config/rules selection, client case model, existing callable function patterns, relevant local-state behavior.
- **PROPOSED:** component split, generic planner constraints, AI endpoint roles, architecture options and first-release sequence.
- **BLOCKED:** production/deployed Firebase state, user/device performance baselines, approved legal/workflow definitions and actual app-user role matrix.
- **ASSUMED:** current Firebase cloud storage/synchronization can remain the product system of record if the owner confirms that device-only describes AI computation only.


## Finding status legend

- **VERIFIED:** directly supported by inspected repository code/configuration or cited official documentation.
- **PROPOSED:** a design recommendation, contract, control or future implementation step; not present in the app today.
- **ASSUMED:** an unverified premise used to frame a recommendation; must be confirmed before relying on it.
- **BLOCKED:** could not be verified within Phase 1's read-only, no-production-access scope; the missing prerequisite is stated in the report.
- **REQUIRES OWNER DECISION:** a product, privacy, legal, operational or policy choice that repository evidence cannot decide.
