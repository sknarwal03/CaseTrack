import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
const base = 'docs/admin-panel/phase-1b';
const records = JSON.parse(readFileSync(path.join(base, 'current/lifecycle-results.json'), 'utf8'));
const success = records.find(item => item.id === 'PR-01');
const ui = JSON.parse(readFileSync(path.join(base, 'current/ui-results.json'), 'utf8'));
const counts = name => {
    const bytes = readFileSync(path.join(base, 'current', name));
    const text = bytes[0] === 0xff && bytes[1] === 0xfe ? bytes.subarray(2).toString('utf16le') : bytes.toString('utf8');
    if (!text.includes('ℹ tests')) throw new Error(`Missing completed test summary: ${name}`);
    return { tests: Number(text.match(/ℹ tests (\d+)/)?.[1]), pass: Number(text.match(/ℹ pass (\d+)/)?.[1]), fail: Number(text.match(/ℹ fail (\d+)/)?.[1]) };
};
function update(file, text) {
    const full = path.join(base, file), previous = readFileSync(full, 'utf8');
    const marker = '<!-- PHASE1B_HISTORICAL_REPORT -->';
    const historical = previous.includes(marker) ? previous.split(marker).slice(1).join(marker).replace(/^\s*\n/, '') : previous;
    writeFileSync(full, text.trim() + '\n\n---\n\n## Historical investigation report — preserved, predating final authorization\n\n' + marker + '\n' + historical);
}
const stats = { functions: counts('functions-tests.log'), app: counts('app-tests.log'), core: counts('phase1b-tests.log'), pagination: counts('pagination-tests.log') };
const links = `- [Owner decision register](PHASE-1B-OWNER-DECISION-REGISTER.md)\n- [Writer/concurrency matrix](ACCOUNT-SECURITY-COORDINATION-MATRIX.md)\n- [Remaining exact decisions](PHASE-1B-REMAINING-SECURITY-DECISIONS.md)\n- [Cutover/rollback plan](PHASE-1B-CUTOVER-AND-ROLLBACK-PLAN.md)\n- [Intervention runbook](PASSWORD-RESET-RECOVERY-AND-INTERVENTION-RUNBOOK.md)`;

update('PHASE-1B-IMPLEMENTATION-REPORT.md', `
# Phase 1B — Current approved implementation and owner review

**Policy: 11/11 APPROVED. Overall implementation: PARTIALLY IMPLEMENTED. Production cutover/release: BLOCKED. Deployment: NOT AUTHORIZED.**

## Executive result

The vulnerable reset handler's disable/reset/enable sequence is removed. Approved durable password-only execution, execution ownership, replay protection, metadata status and denial of unapproved reconciliation are implemented and tested. The production reset entry is intentionally fail-closed: the account-security cutover readiness function unconditionally returns false. No production password, user, Firestore record, Rules, IAM or infrastructure was changed.

Full cross-writer coordination is not complete. The exhaustive inventory discovered a direct Firebase client password writer in Settings; its coordinated replacement needs an additional exact contract/operation kind. Setup-token issuance/claim/gate interactions also require the owner-reserved policy. Rather than enable an incomplete coordinator, the remaining integrations are stopped and all production reset dispatch is unavailable. This is not reported as full Phase 1B completion.

## Scope and working tree

The pre-change tree was recorded in [current/working-tree-before.txt](current/working-tree-before.txt). Earlier sidebar CSS, Add Case layering, Phase 1A work and untracked greeting preview were preserved. All five historical investigation reports and baseline evidence remain below/currently linked; no historical failure was overwritten to claim a fix.

## Changed source/test files

| Path | Change |
|---|---|
| functions/password-reset-security.cjs | Pure dependency-injected engine, exact schema validators, transactional ownership/intent/audit, held failures, metadata inspection, shared availability/suspension foundation |
| functions/password-reset-http.cjs | Authorized reset/status/reconciliation adapters, legacy 426, exact idempotency contract, no-store responses |
| functions/account-security-cutover.cjs | Unconditionally closed production gate with concrete writer/cutover blockers |
| functions/admin-role-management.cjs; functions/index.js | Replace old reset and export separate approved endpoints; preserve existing role/provisioning/setup handlers |
| functions/save-fir-master.js | One authorization condition closes a discovered password-change-gate bypass in the server-side FIR save route; no FIR data/logic redesign |
| assets/js/admin-panel.js | Reset-only per-target lock, actor-bound request ID metadata, status action, safe messages, no-store fetch and session/navigation guards; Phase 1A pagination behavior preserved |
| assets/js/operator-credentials.js | Clear credentials on close/context change and contain keyboard Tab focus in existing dialog |
| assets/css/operator-management.css | Two credential-dialog background declarations use a themed surface fallback for the missing panel token; fixes directly related transparent credential presentation without redesign |
| public/sw.js | Explicitly exclude security endpoints from interception/caching |
| package.json | Add UI tests to main test command and repeatable Phase 1B test/browser commands |
| functions/tests/password-reset-*.test.cjs; functions/tests/password-reset.firestore-emulator.test.cjs; functions/tests/helpers/security-memory.cjs; functions/tests/password-change-gate.test.cjs | New lifecycle/HTTP/concurrency/gate/emulator tests and deterministic adapters |
| functions/tests/admin-users-pagination.test.cjs | VM loader recognizes the new pure local modules; pagination assertions unchanged |
| test/password-reset-ui.test.mjs; test/password-reset.rules.test.mjs | UI/privacy/PWA and direct-access/gate Rules regressions |
| scripts/verify-password-reset-ui.mjs; scripts/run-phase1b-emulator-tests.cjs; scripts/review-phase1b-cloud-readonly.cjs; scripts/report-phase1b-current.mjs | Repeatable evidence tooling; no deployment or account-management command |

## Contract and execution

POST resetOperatorPassword requires exact body {uid, requestId}, canonical UUID v4 and matching Idempotency-Key. UID-only legacy requests receive 426. GET getPasswordResetOperation?operationId=... returns sanitized metadata to current active Admins only. POST reconcilePasswordResetOperation verifies active Admin then returns reconciliation_unavailable for every action: designation, audit and closure algorithms are not invented.

The approved operation/lock/audit fields, enums and immutable identity are implemented without extra production schema. Reservation creates gate, operation, coordination and create-only reserved event atomically. Intent precedes explicit refresh-token revocation and password-only Auth update. Phase/step/epoch/execution guards run before each transition; Auth calls never occur inside retryable transactions. Completion releases the matching lock and creates completion audit atomically. Uncertain finalization is read back; no credential is returned without positive completion evidence. Only the original execution holds/returns the temporary password. Replays never generate or return credentials.

Failure handling never restores gates, retries Auth mutations, enables/disables accounts, expires ownership or deletes evidence. It best-effort records recovery_required; a durable intent is still unresolved when that write also fails. Failed_safely_recovered is schema-compatible but deliberately never emitted without an approved safe algorithm.

## Work packages

| Package | Status |
|---|---|
| I1 baseline/contracts/inventory | COMPLETE for source/local baseline; deployed review blocked |
| I2 durable foundation | Implemented and mock/emulator tested |
| I3 password reset core | Implemented and mock/emulator tested; production dispatch disabled |
| I4 cross-function coordination | BLOCKED/PARTIAL: foundation adapters present, actual writers not integrated pending exact Settings/setup contracts |
| I5 status/UI/restricted recovery | Status and UI implemented; all state-changing reconciliation unavailable by design |
| I6 verification | Local core/Rules/UI tests pass; integrated writers/authenticated Admin route and other release checks blocked; unrelated suite failures recorded |
| I7 owner-review documentation | Current reports, register, matrices and runbooks supplied |

## Operation overhead

Measured successful engine adapter calls: **${success.state.metrics.reads} reads, ${success.state.metrics.writes} writes, ${success.state.metrics.transactions} transactions, ${success.state.metrics.retries} retries**. Root authorization adds one role read: approximately 29 reads/11 writes in the uncomplicated HTTP path. Status engine uses 3 document reads plus root authorization: 4 reads/no writes. These are instrumented logical calls, not measured production billing. Transaction retries, failure journaling and uncertain-finalization readback add overhead. The normal core makes 3 target Auth reads, one explicit revocation and one password-only update, plus caller token verification. No new indexes, TTL or services.

## Verification and limitations

${stats.functions.pass}/${stats.functions.tests} relevant Functions tests and ${stats.core.pass}/${stats.core.tests} Phase 1B tests pass. Phase 1A ${stats.pagination.pass}/${stats.pagination.tests} passes. Build passes. Main application suite has ${stats.app.pass} passed/${stats.app.fail} failed/${stats.app.tests} total: the known unrelated FIR palette token assertion remains. Local Rules suites pass 15/15; real loopback Auth/Firestore core integration 1/1; two existing setup/token emulator tests pass. The separate existing B3 completion emulator test still fails its concurrent winner password sign-in assertion at line 187; neither its implementation nor test was changed. Initial wrong-default-project run also failed earlier at line 108; both logs retained.

Browser fixture passes ${ui.results.length} theme/viewport combinations and records ${ui.results.reduce((n, item) => n + item.screenshots.length, 0)} sanitized screenshots. It loads actual HTML/CSS/reset/credentials JS with synthetic fetch/auth, not a logged-in full application route. Screenshot checks require empty password values before capture; dialog placeholder redaction is fixture-only. Sign-out/navigation/account changes are covered by unit guards. Real emulator core integration is distinct from authenticated Admin HTTP/browser integration, which remains BLOCKED while production readiness is false and the full coordinator is incomplete.

Read-only cloud review was attempted using the existing CLI adapter; no usable workspace/default account was selected, so deployed Rules/IAM were not retrieved. Local Rules must not be asserted equal to deployed Rules. No credentials or principal identities were emitted. See current/cloud-readonly-review.json.

## Owner-review links

${links}

Final status: approved core implemented/tested, overall Phase 1B PARTIALLY IMPLEMENTED; C-2 integration, reserved algorithms/authority, retention review, deployed review, cutover and authenticated verification remain release blockers. No commit, push, deploy, production cutover or Phase 2A.
`);

update('PASSWORD-RESET-STATE-TRANSITIONS.md', `
# Password reset — current implemented state transitions

**Core implemented; production dispatch disabled until coordinated cutover. No automatic recovery/ownership takeover.**

Before: target disable → independent role transaction → password-plus-enable → final role read; no durable reset identity. After: authorization/ID checks → eligible Auth snapshot → atomic reservation/gate/audit → durable revocation intent → explicit revocation → acknowledgement → durable password intent → password-only write → acknowledgement → final account/authorization/ownership checks → atomic completion/audit/lock release → original-only credential response.

~~~mermaid
stateDiagram-v2
    [*] --> pending: approved reservation transaction
    pending --> in_progress: revocation intent CAS
    in_progress --> in_progress: revocation ack then password intent and ack
    in_progress --> completed: final validation and atomic audit commit
    pending --> recovery_required: committed reservation or later failure
    in_progress --> recovery_required: conflict or uncertain service outcome
    completed --> completed: metadata replay only
    recovery_required --> recovery_required: status review only
~~~

The step sequence is reserved → revocation_intent → revocation_confirmed → password_update_intent → password_update_confirmed → finalized. Operations store strict schemaVersion 1 fields, execution identity and epoch. The coordinator retains epochs and becomes idle only on confirmed matching completion. A stale worker cannot finalize or clear a newer owner. Suspension foundation increments epoch and retains evidence, but actual role writer integration is not enabled.

Failed_safely_recovered is an approved schema value only; no current transition emits it. No committed gate restoration, automatic lock release, password rollback, Auth retry, revocation replay or enable/disable write exists in reset. A pending/intent state left by process interruption remains durable and cannot be resumed by duplicates. An intent without acknowledgement independently signals unresolved status even if the recovery journal write fails.

The production route is stopped before reservation by the hard-closed readiness function. The factory can be exercised only with an explicitly injected test readiness adapter; this is not production cutover authorization. Existing setup records are rejected before reservation pending the exact setup contract; consuming state is explicitly conflicting.

Auth and Firestore remain separate services. Committing an intent does not atomically dispatch/cancel Auth. A suspended account can still have an already-dispatched password mutation finish; reset never enables it and stale finalization fails. Credential delivery is not atomic with all later suspensions. These limitations remain documented, not solved by an epoch.
`);

const statuses = {
    'PR-01': ['PASS, core mocks + emulator', 'current/lifecycle-results.json; emulator-tests.log'],
    'PR-02': ['PASS, core mocks + emulator', 'Initially disabled target rejected; zero reset disabled writes'],
    'PR-03': ['PASS, mocks', 'Read failure before reservation; no mutation'],
    'PR-04': ['PASS, mocks', 'Reservation before-commit failure leaves no reservation/Auth mutation'],
    'PR-05': ['PASS, mocks', 'Committed reservation read back and held; no gate restore'],
    'PR-06': ['PASS, mocks', 'Revocation error never dispatches password'],
    'PR-07': ['PASS, mocks', 'Unconfirmed revocation stays unknown/held; no replay'],
    'PR-08': ['PASS, mocks', 'Known rejection recorded service_rejected; no retry'],
    'PR-09': ['PASS, mocks', 'Applied-password timeout remains unknown/held'],
    'PR-10': ['PASS, mocks', 'Password acknowledgement failure cannot dispatch again'],
    'PR-11': ['PASS, mocks', 'Caller loses active Admin; no credential success'],
    'PR-12': ['PASS, mocks', 'Finalization failure retains hold'],
    'PR-13': ['PASS, mocks', 'Completion audit/transaction failure cannot report success'],
    'PR-14': ['PASS, mocks', 'Failed failure-record write leaves durable intent and lock'],
    'PR-15': ['PASS, mocks + emulator', 'Same-ID replay is metadata-only'],
    'PR-16': ['PASS, mocks', 'New ID cannot bypass hold'],
    'PR-17': ['PASS, interruption model', 'Worker paused after reservation; no takeover or auto gate restore'],
    'PR-18': ['PASS, interruption model', 'Paused revocation intent cannot be resumed'],
    'PR-19': ['PASS, interruption model', 'Paused password intent cannot be resumed'],
    'PR-20': ['PASS, root HTTP mocks', 'Missing/revoked token, Operator, inactive/password-pending Admin denied'],
    'PR-21': ['PASS, mocks', 'Protected Admin/invalid IDs and immutable binding conflicts denied'],
    'PR-22': ['PASS for denial; closure BLOCKED', 'Every reconciliation action unavailable; authority/audit/algorithm not invented'],
    'PR-23': ['PASS, mocks + emulator', 'Lost completion result replay has no password or generation'],
    'PR-24': ['PASS, exercised scope', 'Durable-state/log/storage scans and redacted screenshots; no real credential used'],
    'PR-25': ['PARTIAL / integrated regression BLOCKED', 'Successful reset/gate/pagination preserved; actual cross-writer coordination incomplete']
};
let matrix = '# Password reset — current failure-injection matrix\n\n**Approved core tests only. Overall integration remains PARTIAL/BLOCKED. Historical original matrix is preserved below.**\n\n';
matrix += '| Revised ID | Current result | Evidence / actual outcome |\n|---|---|---|\n';
for (let i = 1; i <= 25; i++) { const id = `PR-${String(i).padStart(2, '0')}`; matrix += `| ${id} | ${statuses[id][0]} | ${statuses[id][1]} |\n`; }
matrix += '\nFor every recorded lifecycle case, [current/lifecycle-results.json](current/lifecycle-results.json) provides initial Auth/Firestore snapshots, injected failure, actual response, final role/account, phase/step, coordination state/epoch, audit documents, credential-delivery boolean, Auth dispatch counts and measured operations. No password bytes are written. HTTP/UI cases are in current/functions-tests.log and current/phase1b-tests.log. Expected invariants are asserted in the named source tests. Interruption is deterministic adapter pausing, not a deployed process kill. Concurrency is reported separately in the writer matrix.\n\n';
matrix += '## Original-to-revised scenario preservation\n\n| Original IDs | Current mapping / disposition |\n|---|---|\n| 01–03 | Revised PR-01–03 |\n| 04 (disable failure) | NOT APPLICABLE as a dispatch: reset has no disabled write. Zero disabled-property dispatch asserted in all lifecycle records |\n| 05–07 | PR-05, PR-08–13 |\n| 08 (restoration fails) | Automatic restoration prohibited; PR-05/14 and held-gate assertions replace the removed step |\n| 09–12 | PR-06–10, PR-13 |\n| 13–14 | PR-15 and CC-01/02 |\n| 15 | CC-14 suspension adapter PASS; actual production role integration BLOCKED |\n| 16–17 | CC-13, PR-17–19; reconciliation actions unavailable |\n| 18–20 | PR-20/21; integrated last-Admin coordination regression BLOCKED |\n| 21 | PR-22 denial plus PR-14 journal failure; unapproved recovery actions intentionally not executed |\n| 22–23 | UI per-UID duplicate/context tests and browser fixtures |\n| 24–25 | PR-24/25; integrated account-management regression remains BLOCKED |\n\nNo scenario was discarded because its vulnerable disable/restore step was removed. The original 25 baseline observations remain below unchanged.\n';
update('PASSWORD-RESET-FAILURE-MATRIX.md', matrix);

update('PASSWORD-RESET-SECURITY-VERIFICATION.md', `
# Password reset — current security verification

**Local core/security checks PASS in their stated scopes. Overall account-management integration and production release remain BLOCKED.**

| Control | Current evidence / status |
|---|---|
| Caller authentication | Actual root handler with injected revoked-aware token verifier tested: unauthenticated/revoked 401, non-Admin/inactive/password-pending Admin 403; production Firebase token/Functions route integration not executed |
| Protected target / binding | Active Operator only; initially disabled rejection; canonical UUID/header equality; actor/target/action binding and strict required schema tested |
| Ownership / idempotency | Dedicated execution UUID, epoch, phase/step CAS; no Auth inside retryable transaction; same/different-ID contention tests; no takeover |
| Failure safety | No disabled mutation, password rollback/retry, automatic gate restore, lock expiry, deletion or generic unlock. Explicit intents survive unavailable failure journaling |
| Session controls | Explicit revocation before password dispatch; real Auth emulator call exercised. Already-issued production token behavior and per-resource propagation not certified |
| Password gate | Local Rules deny password-pending station access. Existing login/shared-layout/initial-change/case-access guards inspected. A missing saveFirMaster server gate was fixed with a targeted regression; aggregate/migration guards already checked the gate |
| Credential confidentiality | No secret in durable-state evidence, audit, UI storage/logs or screenshots. Original-only in-memory response; status/replay omit credentials/execution internals. Context changes clear dialog values. Screenshot capture asserts empty password field |
| Direct client access | New Rules tests deny get/list/create/update/delete for Admin, Operator and anonymous clients on operation/lock/history and alternate paths; local Rules unchanged |
| Audit | Create-only reservation/completion, atomic with metadata changes; collision/failure tests pass. No reconciliation audit invented |
| Reconciliation | Active Admin guard followed by unavailable response for every action; no authority assumed from Admin status |
| Cross-writer privilege/consistency | PARTIAL/BLOCKED: actual provisioning/role/setup/first-change/Settings writers not fully coordinated. Reset is hard-disabled until this is resolved |
| Deployed Rules / IAM | BLOCKED at existing CLI account selection; no usable default/workspace account. No cloud Rules/IAM content retrieved or modified |

Firestore/Admin SDK coordination is not an Auth-native fencing token. Already-dispatched Auth calls can finish after invalidation. Console/Admin SDK and direct client APIs can bypass application coordination. No blanket claim of eliminated races, immediate universal ID-token invalidation or exactly-once Firebase execution is made.

All eleven policies are recorded in the owner decision register. Remaining reserved proof, authority/audit, setup and newly found Settings requirements are in the remaining-decisions report. No B4, new IAM, scheduled recovery worker, new infrastructure or automatic retention/cleanup was introduced. No production credential/account/data operation was executed.
`);

let screenshots = '| Width | Dark redacted dialog | Light redacted dialog |\n|---:|---|---|\n';
for (const width of [320, 360, 390, 768, 1024, 1366, 1536, 1920]) screenshots += `| ${width} | [PNG](current/screenshots/dark-${width}-completed-redacted-dialog.png) | [PNG](current/screenshots/light-${width}-completed-redacted-dialog.png) |\n`;
update('PHASE-1B-TEST-RESULTS.md', `
# Phase 1B — Current verification results

**Not a full release PASS. Core, Rules and fixture checks below ran; cross-writer/authenticated route acceptance remains blocked.** Historical earlier counts/results are preserved below and not reused as current execution.

| Check | Actual current outcome | Evidence |
|---|---|---|
| Pre-change application baseline | 92 pass / 1 fail / 93 total | current/baseline-app-tests.log |
| Pre-change relevant Functions baseline | 32/32 pass | current/baseline-functions-tests.log |
| Production Vite build | PASS | current/build.log |
| Main application suite | ${stats.app.pass} pass / ${stats.app.fail} fail / ${stats.app.tests} total | current/app-tests.log |
| Relevant Functions units/mocks | ${stats.functions.pass}/${stats.functions.tests} pass | current/functions-tests.log |
| npm run test:phase1b | ${stats.core.pass}/${stats.core.tests} pass | current/phase1b-tests.log |
| Phase 1A pagination | ${stats.pagination.pass}/${stats.pagination.tests} pass | current/pagination-tests.log |
| Local Firestore authorization/Rules | 15/15 pass | current/emulator-tests.log |
| Real loopback Auth/Firestore reset core | 1/1 pass | current/emulator-tests.log |
| Existing token/validation emulator suites | 2/2 pass | current/emulator-tests.log |
| Existing B3 completion emulator regression | FAIL, separate demo-project rerun at line 187 | current/legacy-b3-emulator-tests.log; original first run retained in emulator-tests-initial.log |
| Browser fixture | ${ui.results.length} combinations, ${ui.results.reduce((n, item) => n + item.screenshots.length, 0)} sanitized screenshots, PASS | current/ui-results.json; current/ui-tests.log |
| Authenticated Admin application/Functions route | BLOCKED; core direct SDK/emulator is not a full authenticated route | Incomplete coordination/cutover; no authorized integrated Admin fixture run |
| Deployed Rules / IAM read-only review | BLOCKED; no usable CLI workspace/default account selected | current/cloud-readonly-review.json |
| Syntax and git diff checks | See current/syntax-and-diff.log | No Rules or IAM change/deploy |

## Separate unrelated failures

The main suite still fails the pre-existing FIR Status Map CSS token test at test/fir-statusmap.test.mjs:47/60 (expected #5B8DEF, actual undefined). No FIR Status Map/CSS repair was made.

The initial combined emulator run used the Phase 1B default project while the existing B3 test hardcodes a different project and signs in through a default-project REST key; its first sign-in failed at line 108. A separate run using its own demo project progressed further but still failed line 187: it asserts that a particular one of two concurrent password submissions won. That assumption is a possible explanation, not a proven diagnosis. The existing B3 implementation/test is untouched and its suite is **not marked passed**. No additional repair was made to force a green result.

## Fixture and service boundaries

New lifecycle/concurrency tests use deterministic barriers and in-memory transaction adapters, including commit-before/after failure, callback retry and unknown Auth outcome. The real emulator test uses disposable demo Auth accounts and real Firestore transactions; it verifies reset dispatch/replay/disabled-target behavior but does not certify production token-revocation timing. No data was exported from the emulator and no existing production record was touched.

Browser uses actual Admin HTML/CSS and reset/credential code with synthetic auth/fetch and all external requests blocked. It verifies focus/Tab containment/Escape, loading, per-target duplicates, recovery/status messages, pagination append/exhaustion and changed-auth stale-response discard. The recovery-held target is never unlocked: a different synthetic target exercises original successful credential delivery. Password fields are emptied before every screenshot; no credential bytes appear in PNG evidence. Shared-layout/runtime and authenticated page integration are not claimed.

## Screenshot evidence

${screenshots}

Each width/theme also has available, loading, recovery-required and status screenshots; exact paths/geometry are listed in [current/ui-results.json](current/ui-results.json). Total 80 screenshots. Initial source/Rules candidate is used; no protected dashboard/sidebar/topbar asset was modified for Phase 1B.

## Acceptance

Approved reset foundation and tested core are implemented. Overall Phase 1B remains PARTIALLY IMPLEMENTED because actual account-management writers cannot yet be integrated without the reserved setup and additional Settings contracts. Unsafe reconciliation remains unavailable. Production cutover/release/deployment remain unauthorized/blocked, not silently enabled. No Phase 2A work was started.
`);
writeFileSync(path.join(base, 'current/verification-summary.json'), JSON.stringify({ overall: 'PARTIALLY_IMPLEMENTED', productionResetEnabled: false,
    stats, engineOverhead: success.state.metrics, browserCombinations: ui.results.length,
    screenshots: ui.results.reduce((n, item) => n + item.screenshots.length, 0), fullCoordination: 'BLOCKED',
    authenticatedAdminRoute: 'BLOCKED', legacyB3EmulatorRegression: 'FAIL' }, null, 2) + '\n');
console.log('Updated five existing reports; historical evidence preserved.');
