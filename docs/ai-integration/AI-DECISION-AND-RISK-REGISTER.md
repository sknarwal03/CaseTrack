# AI Decision and Risk Register

**Assessment date:** 2026-11-23  
**Phase:** 1 — assessment and documentation only.  
**Phase 2 recommendation:** **NOT READY**.

## Decision register

| ID | Decision / question | Current fixed decision or assessment | Status | Required owner action |
|---|---|---|---|---|
| D-01 | AI provider | OpenAI API selected for generic, non-sensitive instructions only. | FIXED | Preserve; do not expand its access without explicit approval. |
| D-02 | Sensitive AI computation location | Device-only selected. | FIXED | Confirm it means inference/interpretation only or also forbids Firebase transport/sync. |
| D-03 | Storage of existing sensitive records | Existing Firestore retained subject to architecture assessment. | REQUIRES OWNER DECISION | Confirm Firebase cloud storage/synchronization remains acceptable; if not, Phase 2 requires a different records architecture. |
| D-04 | OpenAI user-prompt handling | “Generic non-sensitive instructions only” selected, but no concrete protocol exists. | REQUIRES OWNER DECISION | Approve fixed enum/static-template-only payload; simplest safe option is no OpenAI calls from private conversation. |
| D-05 | Local conversation/result retention | Not specified. | REQUIRES OWNER DECISION | Choose volatile-only default, idle timeout, clear-on-signout and whether user-requested export is allowed. |
| D-06 | Offline/cross-device semantics | Existing app uses Firestore cloud sync; Firestore persistent browser cache not configured. | REQUIRES OWNER DECISION | Decide whether offline AI is unsupported or uses a separately approved encrypted cache; define freshness display. |
| D-07 | Initial AI tool scope | No owner-approved role/tool matrix exists. | REQUIRES OWNER DECISION | Select first read-only tools and authorize roles/stations. |
| D-08 | Business-rule truth table | Source contains logic but some policy edge cases remain ambiguous. | REQUIRES OWNER DECISION | Approve status/disposal/UCR/committed and hearing-date rules with examples. |
| D-09 | Voice | Prefer verified on-device speech processing. | FIXED WITH LIMITATION | Accept typed commands as fallback and permit voice only where local processing is positively established. |
| D-10 | Writes | Explicit user confirmation and validation. | FIXED | Approve reauthentication threshold, proposal expiry, audit retention and high-risk human review. |
| D-11 | Platform | Preserve current PWA and green/blue theme. | FIXED | Choose minimum browser/device versions and whether a native companion is out of scope. |
| D-12 | Phase 2 start | Assessment only; do not start automatically. | FIXED | Give separate explicit authorization only after readiness gates are met. |

## Verified findings vs historical assumptions

### VERIFIED from current repository source

- FIR identity helper compares normalized FIR number, year and station; server `saveFirMaster` requires authenticated user and active Admin/Operator role, binds identity to station ID, detects existing/legacy matches and uses a transaction plus identity-claim record (`assets/js/fir-case-model.js`, `functions/save-fir-master.js`).
- FIR Master, linked proceedings and legacy case records are separate top-level collections. The common data model merges selected parent FIR fields into proceedings and groups legacy records.
- Current status derivation is source-defined in `assets/js/fir-status.mjs`: a case with nonterminal court proceeding is UT; all-committed court cases also remain UT; remaining all-terminal court cases are Disposed; absent court cases use the latest UCR report type or default UI. Owner/legal meaning has not been verified.
- Hearing records use array fields and date formats normalized in client functions; Register Diary writes them through Firestore transaction. Current local diary markers and note/photo storage are browser-specific.
- Charge Date is calculated as latest valid date on a hearing record at stage `Charge`.
- PO view derives from accused `poStatus`; Disposed Cases derives from disposed stage records and judgement fields.
- Checked-in Rules include active role and station ownership checks for case-related client reads/writes; FIR Master client writes are denied and callable path exists.
- PWA service worker caches shell/assets but excludes authenticated pages and Firebase data API traffic; no Firestore persistent cache initialization was found.
- No OpenAI or local AI feature found in source/package manifests; no tests were executed during this assessment.

### HISTORICAL ASSUMPTIONS not accepted as verified rules

- No historical legal, police procedure or owner-intent assumption has been treated as authoritative merely because it appears in UI labels, comments, older field aliases or a derived code path.
- Specifically not yet verified: what “Committed” means for FIR-level status; precedence among multiple disposed/committed court proceedings; when UCR is final; whether cancellation is a distinct outcome; authoritative disposal date/field; whether hearing stage and case status should be coupled; exact Lower Court/Sessions/JJB workflows; required fields by workflow; cross-station admin scope; local diary marker synchronization semantics; and statutory PO lifecycle.

## Risk register

| ID | Risk | Severity | Evidence/status | Mitigation / next action |
|---|---|---:|---|---|
| R-01 | A private prompt/transcript/result leaks to OpenAI through history, retry, logging or model feedback. | Critical | No AI egress exists today; future path not built. | Keep sensitive chat local; fixed allowlist; egress canaries and captured network tests; block uncertain content. |
| R-02 | “Device-only” is interpreted as device-only storage despite cloud Firestore records. | Critical | Existing Firestore is normal app system; local processing and local storage differ. | Resolve D-03 before Phase 2. Do not weaken fixed privacy boundary. |
| R-03 | Deployed Firebase Rules/Functions differ from reviewed source or privileged code lacks correct checks. | Critical | Only checked-in files reviewed; no Console/API access. | Authorized read-only production config/IAM review, emulator tests, signed off before Phase 2. |
| R-04 | Current domain behavior is silently presented as owner-approved policy. | High | Status/date rules verified as implementation but legal/business intent unverified. | Domain owner truth table; label unknown/conflict states; test synthetic fixtures. |
| R-05 | Existing browser storage contains case-linked state/notes without app encryption. | High | localStorage and IndexedDB paths found. | Retention decision, minimize and clear; evaluate encryption only as at-rest control; do not promise protection from compromised browser. |
| R-06 | Generic OpenAI endpoint expands from static generic instruction to free text or private context. | Critical | Owner allows only generic non-sensitive input; current path absent. | Prefer no endpoint; if used, finite typed payload and gateway rejection of unknown keys. |
| R-07 | Browser voice API sends audio to remote service despite “on-device” preference. | Critical | Browser API presence does not prove local mode. | Positive local mode/locale capability check, network audit, otherwise typed input. |
| R-08 | Small model support fails on older Android/Desktop or causes memory/battery issues. | Medium–high | No fleet specs/benchmarks; Chrome built-in model APIs exclude Android. | Deterministic baseline; synthetic device benchmark and capability gate before any optional model. |
| R-09 | AI writes use stale, wrong or ambiguous FIR/proceeding. | Critical | Existing data includes linked and legacy IDs; versioning not unified in AI layer. | Exact target confirmation, expected version, server-held immutable draft, transaction conflict. |
| R-10 | Confirmation can be replayed or changed payload is committed. | Critical | No current AI approval system. | One-time nonce, digest, expiry, recent reauth, idempotency and replay tests. |
| R-11 | Malicious case data becomes executable UI or model instruction. | Critical | Case text is user-controlled; UI uses dynamic rendering paths. | No record-to-model route; schema-only renderer/textContent; injection/XSS tests. |
| R-12 | Cross-device/offline state causes false “saved/current” answer. | High | SW doesn't cache case pages/data; local diary state may differ from Firestore. | Show data source/freshness, no offline commits, label local-only markers and test stale cases. |
| R-13 | Broad data queries, large prompts or repeated AI calls cause cost/DoS. | High | Some views load all records in authorized scope; no AI budgets. | Add limits/pagination/server rate limits; no collection-wide model tools; cost gates. |
| R-14 | Model/runtime supply chain or CDN script compromise exfiltrates local data. | High | Existing app includes external CSS/CDN use; no local model assets. | CSP/SRI/dependency review/model hash, self-host approved runtime assets, synthetic canaries. |
| R-15 | Functional accuracy for Hindi/Hinglish/FIR numbers is assumed without testing. | High | No speech feature, no target-device data. | Synthetic multilingual eval; user confirmation; typed fallback; voice optional. |

## Phase 2 blockers and exit conditions

Phase 2 remains **NOT READY** until:

1. D-03 and D-04 are decided in writing.
2. AC-02 deployed configuration verification is complete without live record reads.
3. AC-10 domain owner approves the needed business-rule truth table.
4. A role/tool matrix and retention policy are approved.
5. Synthetic emulator/privacy test environment is agreed; production is excluded.
6. Separate explicit authorization for implementation is received.

## Status labels

- **VERIFIED:** code behaviors and local repository configuration cited in this register.
- **ASSUMED:** only statements explicitly marked as assumptions elsewhere.
- **PROPOSED:** design controls and roadmap.
- **BLOCKED:** deployed environment, real device coverage, owner interpretation and production compliance posture.
- **REQUIRES OWNER DECISION:** D-03 through D-11 where no fixed value exists.


## Finding status legend

- **VERIFIED:** directly supported by inspected repository code/configuration or cited official documentation.
- **PROPOSED:** a design recommendation, contract, control or future implementation step; not present in the app today.
- **ASSUMED:** an unverified premise used to frame a recommendation; must be confirmed before relying on it.
- **BLOCKED:** could not be verified within Phase 1's read-only, no-production-access scope; the missing prerequisite is stated in the report.
- **REQUIRES OWNER DECISION:** a product, privacy, legal, operational or policy choice that repository evidence cannot decide.
