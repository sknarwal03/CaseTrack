# Project Cleanup Approval Shortlist

**Status:** Approved Batches A, B, and D executed. See [the consolidated execution report](PROJECT-CLEANUP-REPORT.md); Batch E remains preserved.

## Inventory and proposed impact

Inventory covers 2,114 files (355,210,085 bytes; about 338.8 MiB) and 23 empty directories. `.git`, `node_modules`, `.firebase`, and `.vite` were excluded; generated `dist/` output was included. All 164 exact SHA-256 duplicate groups (191 extra copies) were examined.

| Classification | Entries | Bytes | Meaning |
|---|---:|---:|---|
| SAFE DELETE | 122 | 11,246,884 | 99 reproducible `dist/` files plus 23 empty directories (no file bytes) |
| MERGE THEN DELETE | 78 | 19,055,473 | 69 verified duplicate screenshots plus 9 documentation sources to consolidate |
| RETAIN | 1,856 | 323,060,215 | Runtime source/assets, approved design references, unique evidence, and project history |
| MANUAL REVIEW | 81 | 1,847,513 | Focused screenshot ambiguities listed in Batch E; all retained |

Execution of batches A, B, and D recovered **30,302,357 bytes (about 28.9 MiB)** from the inventory scope, leaving **324,907,728 bytes (about 309.9 MiB)**. The 23 empty directories recovered no file bytes.

## Approval batches

### Batch A — Completed: confirmed redundant screenshots

- **69 screenshots, 19,039,272 bytes:** exact SHA-256 copies. Each row names the canonical retained image and any exact local-document links that must be retargeted before deletion. Candidate groups are:
  - 38 exact copies in `docs/ui-ux-audit/topbar-phase-2/screenshots/before/` that match Phase 1A captures. Unique Phase 2 captures remain.
  - 4 baseline copies in `docs/dashboard-kpi/compact-redesign/screenshots/before/` that match `docs/ui-ux-audit/dashboard-kpi/baseline/`.
  - 1 correction copy in `docs/ui-ux-audit/sidebar-topbar-redesign/screenshots/correction/before-1366x768.png`.
  - 2 crop-fix copies in `docs/ui-ux-audit/navy-emerald-background/screenshots/crop-fix/after/`.
  - 24 repeated captures across the Phase 5F/5G/5H evidence folders and the Phase 3 topbar default-state folder. Each canonical path is recorded per row.
- **References:** links were retargeted as recorded in the manifest. Canonical screenshots, Phase 2R evidence, pending approval status, and all other unique before/after captures remain.

### Batch B — Completed: documentation consolidation

The following sources were consolidated, verified in their destinations, and deleted after inbound links were updated:

1. `docs/dashboard-kpi/compact-redesign/01-BASELINE-AUDIT.md`, `02-DESIGN-SPECIFICATION.md`, `03-IMPLEMENTATION-REPORT.md`, `04-KPI-DATA-VERIFICATION.md`, `05-RESPONSIVE-VISUAL-VERIFICATION.md`, `06-TEST-REPORT.md`, and `07-SCREENSHOT-INDEX.md` into the existing `docs/dashboard-kpi/compact-redesign/08-FINAL-SUMMARY.md`. Preserve the baseline/design decisions, implementation details, KPI data findings, responsive matrix, exact test outcomes and limits, and screenshot index. Keep all after captures; refer to the shared dashboard KPI baseline instead of copied before images.
2. `docs/dashboard-kpi/DASHBOARD-KPI-IMPLEMENTATION-TRACKER.md` and `docs/dashboard-kpi/DASHBOARD-KPI-TEST-REPORT.md` into `docs/dashboard-kpi/DASHBOARD-KPI-IMPLEMENTATION-REPORT.md`. Preserve granular status and all test results, including the existing FIR Status Map color-token failure (62 passed, 1 failed), and retain blocked/unverified items as such.

Required link updates are itemized in the manifest. Known inbound references include `DASHBOARD-KPI-DECISION-REGISTER.md` to the tracker and implementation-report references to the tracker/test report. Preserve separate business-rule, security, unresolved-backlog, and AI integration documents; no merge is proposed for them.

### Batch C — Unused assets

**No deletion candidates.** Runtime reference checks found the responsive Light/Dark backgrounds in CSS; branding WebP assets in dynamic Vite `new URL(...)` references; PNG/source-quality branding variants documented as masters/fallbacks; current courthouse artwork in Dashboard HTML; and the Devanagari font dynamically imported by data export. PWA manifest and service-worker icon/shell paths resolve to retained `public/` assets. No unused dependency was confirmed from package scripts and imports.

### Batch D — Completed: generated build output and empty directories

- **99 generated `dist/` files:** all current output files matched the approved manifest paths, sizes, and SHA-256 checksums after build verification. The output was ignored and untracked; the deployment workflow rebuilds it before upload. It was removed after verification.
- **23 empty directories, 0 bytes:** rechecked empty and removed. Exact paths and execution status are recorded in the manifest.
- No other temporary script, debug log, or browser output is proposed for deletion. The Playwright report/results are from the current 2026-11-29 run and are retained as current verification evidence. Firebase/Firestore debug output is retained under the no Firebase/Firestore modification rule. Existing user scripts and working-tree files are retained.

### Batch E — Focused manual review

**81 screenshot files, all retained pending a narrow evidence decision:**

- 43 password setup/change captures where theme and Node-version labels have identical pixels; determine whether this is expected theme-neutral output or a capture issue.
- 36 Phase 3 hero captures whose Light/Dark files hash identically; determine whether the page is intentionally theme-neutral or the theme capture failed.
- 2 Phase 2A hover/focus state captures identical to the after-state image; determine whether they show an unresolved interaction-state issue.

These are the only items left genuinely uncertain after reference/hash analysis. The manifest supplies each SHA-256 group; no deletion is proposed in this batch.

## Preservation and risk

All current application assets, business/security documentation, approved design masters, and unique historical evidence are retained. Liquid Glass master/reference files and Phase 2R evidence remain untouched. No source-code consolidation, Firebase/Firestore change, application-data operation, or dashboard pie-chart change is proposed. The pie chart's protected markup, logic, and chart-specific CSS were not modified.

Unrelated working-tree changes remain in place. The manifest records each candidate’s batch, action, byte size, reason, canonical replacement, reference check, and execution status. Batch E remains held until its three evidence questions are resolved.

**Execution record:** Batches `A`, `B`, and `D` are complete. Batch `C` had no candidates. Batch `E` remains unapproved and preserved.
