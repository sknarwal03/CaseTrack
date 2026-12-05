// Baseline diagnostics only: this is NOT the replacement workflow or its acceptance suite.
// Firebase is replaced in a VM; no SDK, project configuration or network is used.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { setImmediate as nextTurn } from 'node:timers/promises';

const backend = fs.readFileSync(new URL('../functions/admin-role-management.cjs', import.meta.url), 'utf8');
const frontend = fs.readFileSync(new URL('../assets/js/admin-panel.js', import.meta.url), 'utf8').replace(/^import .*;\r?\n/gm, '');
const output = new URL('../docs/admin-panel/phase-1b/', import.meta.url);
fs.mkdirSync(output, { recursive: true });
const sensitive = 'synthetic-in-memory-only-' + randomUUID();
const cases = [];
const roleTemplate = () => ({ role: 'operator', status: 'active', policeStationId: 'synthetic-station', mustChangePassword: false });

function fixture(options = {}) {
    const role = { ...roleTemplate(), ...options.role };
    const account = { disabled: options.disabled === true, passwordChanges: 0 };
    const initial = { auth: { ...account }, role: { ...role } };
    const events = [], logs = [], histories = [];
    let targetReads = 0, mutations = 0, status = null, credentialsReturned = false, revocations = 0;
    const snapshot = value => ({ exists: Boolean(value), data: () => value ? { ...value } : undefined });
    const caller = options.callerRole || { role: 'admin', status: 'active' };
    const db = {
        collection(name) { return { doc(uid) { return { uid,
            async get() {
                if (name !== 'userRoles') throw new Error('unexpected-collection-read');
                if (uid === 'synthetic-admin') return snapshot(caller);
                targetReads++;
                if (targetReads === 2 && options.afterPasswordRead) throw new Error('synthetic-final-read-failure');
                return snapshot(options.missing ? null : role);
            }, collection() { throw new Error('unexpected-nested-collection'); }
        }; } }; },
        async runTransaction(callback) {
            events.push('transaction-enter');
            if (options.interrupted) return new Promise(() => {});
            if (options.transactionFails) throw new Error('synthetic-transaction-failure');
            return callback({
                get: async () => snapshot(role),
                update(_, fields) { Object.assign(role, fields); events.push('role-flag-committed'); }
            });
        }
    };
    const auth = {
        async verifyIdToken() {
            if (options.invalidToken) throw Object.assign(new Error('synthetic-invalid-token'), { code: 'auth/id-token-revoked' });
            return { uid: 'synthetic-admin' };
        },
        async getUser(uid) {
            if (options.beforeDisable || options.missing) throw Object.assign(new Error('synthetic-read-failure'), { code: options.missing ? 'auth/user-not-found' : 'auth/internal-error' });
            return { uid, email: 'synthetic@example.test', disabled: account.disabled };
        },
        async updateUser(_, fields) {
            mutations++;
            if (!fields.password) {
                if (mutations === 1 && options.disableFails) throw new Error('synthetic-disable-failure');
                account.disabled = fields.disabled; events.push(fields.disabled ? 'auth-disabled' : 'auth-enabled');
                return;
            }
            events.push('password-update-attempt');
            if (options.concurrentSuspension) { role.status = 'revoked'; events.push('intentional-role-suspension'); }
            if (options.authOnlySuspension) events.push('intentional-auth-suspension');
            if (options.passwordFails) throw new Error('synthetic-password-failure');
            account.passwordChanges++;
            if (fields.disabled !== undefined) { account.disabled = fields.disabled; events.push(fields.disabled ? 'auth-disabled-with-password' : 'auth-enabled-with-password'); }
            if (options.passwordTimeout) throw new Error('synthetic-timeout-after-commit');
        },
        async revokeRefreshTokens() { revocations++; }
    };
    const exports = {};
    const context = { exports, Buffer, process: { env: {} }, console: { error: (...args) => logs.push(args) },
        require(name) {
            if (name === 'node:crypto') return { randomUUID, randomBytes: () => ({ toString: () => sensitive }) };
            if (name === 'firebase-admin/app') return { initializeApp: () => ({}) };
            if (name === 'firebase-admin/auth') return { getAuth: () => auth };
            if (name === 'firebase-admin/firestore') return { getFirestore: () => db, FieldPath: { documentId: () => '__name__' }, FieldValue: { serverTimestamp: () => 'synthetic-server-time' } };
            if (name === 'firebase-functions/v2/https') return { onRequest: (_, handler) => handler };
            throw new Error('Unexpected dependency');
        }
    };
    vm.createContext(context); vm.runInContext(backend, context);
    async function call(body = { uid: 'synthetic-operator' }, authorization = 'Bearer synthetic-token') {
        const res = {
            set() {}, status(code) { status = code; return this; },
            json(value) { credentialsReturned = typeof value.temporaryPassword === 'string'; return this; }
        };
        await exports.resetOperatorPassword({ method: 'POST', headers: { authorization }, body }, res);
        return status;
    }
    return { call, initial, account, role, events,
        result() {
            const storageAndLogs = JSON.stringify({ role, histories, logs });
            assert.equal(storageAndLogs.includes(sensitive), false, 'Synthetic credential leaked outside response mechanism');
            return { initial, finalAuth: { ...account }, finalFirestore: { role: { ...role }, operation: 'absent' },
                auditHistory: 'No reset audit write exists', sessionSecurity: { explicitRevocationCalls: revocations, automaticFirebaseRevocation: 'NOT MODELLED; real SDK/backend verification BLOCKED' },
                httpStatus: status, credentialsReturned, events: [...events], credentialLeakDetected: false };
        }
    };
}

async function baseline(id, description, options, expected, assessment, validate, action) {
    const f = fixture(options);
    if (action) await action(f); else await f.call();
    validate?.(f.result());
    cases.push({ id, description, injectedFailure: options, expectedHardenedOutcome: expected,
        baselineAssessment: assessment, correctedWorkflowVerification: 'BLOCKED — schema/security decisions require owner approval', ...f.result() });
}

await baseline('PR-01', 'Enabled account success', {}, 'Complete once; audited and session-secure', 'BLOCKED', r => { assert.equal(r.httpStatus, 200); assert.equal(r.finalAuth.disabled, false); assert.equal(r.finalAuth.passwordChanges, 1); });
await baseline('PR-02', 'Previously disabled target', { disabled: true }, 'Reject without enabling or changing password', 'FAIL', r => { assert.equal(r.finalAuth.disabled, false); assert.equal(r.finalAuth.passwordChanges, 1); });
await baseline('PR-03', 'Read fails before disable', { beforeDisable: true }, 'Fail without mutation', 'PASS', r => { assert.equal(r.httpStatus, 503); assert.equal(r.finalAuth.passwordChanges, 0); assert.equal(r.finalAuth.disabled, false); });
await baseline('PR-04', 'Disable rejected before applying', { disableFails: true }, 'Fail without mutation; ambiguous disable handled separately', 'PASS', r => { assert.equal(r.httpStatus, 503); assert.equal(r.finalAuth.disabled, false); });
await baseline('PR-05', 'Transaction fails after disable', { transactionFails: true }, 'Recover safely or record explicit unresolved state', 'FAIL', r => { assert.equal(r.finalAuth.disabled, true); assert.equal(r.finalFirestore.role.mustChangePassword, false); });
await baseline('PR-06', 'Password update rejected after disable', { passwordFails: true }, 'Distinguish known failure and recover or reconcile safely', 'FAIL', r => { assert.equal(r.finalAuth.disabled, true); assert.equal(r.finalAuth.passwordChanges, 0); assert.equal(r.finalFirestore.role.mustChangePassword, true); });
await baseline('PR-07', 'Password succeeds; final role read fails', { afterPasswordRead: true }, 'No credential replay/re-rotation; record post-password unresolved state', 'FAIL', r => { assert.equal(r.httpStatus, 503); assert.equal(r.finalAuth.passwordChanges, 1); assert.equal(r.credentialsReturned, false); });
await baseline('PR-11', 'Timeout before password update', { transactionFails: true }, 'Preserve unknown step and expose recovery-required state', 'FAIL', r => assert.equal(r.finalAuth.disabled, true));
await baseline('PR-12', 'Timeout after password update applies', { passwordTimeout: true }, 'Do not blindly retry a possibly applied password mutation', 'FAIL', r => { assert.equal(r.httpStatus, 503); assert.equal(r.finalAuth.passwordChanges, 1); assert.equal(r.finalAuth.disabled, false); });
await baseline('PR-13', 'Same reset request replayed', {}, 'One password change for one operation ID', 'FAIL', r => assert.equal(r.finalAuth.passwordChanges, 2), async f => { await f.call(); await f.call(); });
await baseline('PR-14', 'Two concurrent resets', {}, 'One target-level reservation; reject competing reset', 'FAIL', r => assert.equal(r.finalAuth.passwordChanges, 2), f => Promise.all([f.call(), f.call()]));
await baseline('PR-15', 'Concurrent suspension', { authOnlySuspension: true }, 'Suspension must not be overwritten by reset', 'FAIL', r => { assert.equal(r.finalAuth.disabled, false); assert.equal(r.httpStatus, 200); });
const roleRace = fixture({ concurrentSuspension: true }); await roleRace.call();
assert.equal(roleRace.result().httpStatus, 409); assert.equal(roleRace.result().finalAuth.disabled, true);
cases.find(c => c.id === 'PR-15').additionalRoleSuspensionProbe = roleRace.result();
await baseline('PR-17', 'Interruption after disable', { interrupted: true }, 'Durable operation enables controlled reconciliation', 'FAIL', r => { assert.equal(r.httpStatus, null); assert.equal(r.finalAuth.disabled, true); }, async f => { void f.call(); for (let i = 0; i < 8; i++) await nextTurn(); });
await baseline('PR-18', 'Operator caller', { callerRole: roleTemplate() }, 'Deny before mutation', 'PASS', r => { assert.equal(r.httpStatus, 403); assert.equal(r.finalAuth.passwordChanges, 0); });
const noToken = fixture(); assert.equal(await noToken.call(undefined, ''), 401);
const revokedToken = fixture({ invalidToken: true }); assert.equal(await revokedToken.call(), 401);
cases.find(c => c.id === 'PR-18').additionalChecks = ['Missing bearer token: 401, no mutation', 'Revoked ID token: 401, no mutation'];
await baseline('PR-19', 'Nonexistent target', { missing: true }, 'Controlled rejection without mutation', 'PASS', r => { assert.equal(r.httpStatus, 503); assert.equal(r.finalAuth.passwordChanges, 0); });
const invalidUid = fixture(); assert.equal(await invalidUid.call({ uid: '../invalid' }), 400);
cases.find(c => c.id === 'PR-19').additionalChecks = ['Invalid UID: 400, no mutation; missing Auth target currently returns generic 503'];
await baseline('PR-20', 'Admin target protected', { role: { role: 'admin' } }, 'Reject protected target without mutation', 'PASS', r => { assert.equal(r.httpStatus, 404); assert.equal(r.finalAuth.passwordChanges, 0); });
const revokedTarget = fixture({ role: { status: 'revoked' } }); assert.equal(await revokedTarget.call(), 404);
cases.find(c => c.id === 'PR-20').additionalChecks = ['Revoked target rejected: 404; last-Admin target is excluded by Operator-only eligibility'];
await baseline('PR-24', 'Synthetic secret containment', {}, 'No secret in Firestore, logs or diagnostics; response only through approved UI mechanism', 'BLOCKED', r => assert.equal(r.credentialLeakDetected, false));
await baseline('PR-25', 'Existing successful reset behavior', {}, 'Enabled active Operator remains same role/station and must change password', 'PASS', r => { assert.equal(r.httpStatus, 200); assert.equal(r.finalFirestore.role.role, 'operator'); assert.equal(r.finalFirestore.role.policeStationId, 'synthetic-station'); assert.equal(r.finalFirestore.role.mustChangePassword, true); });

for (const [id, description, reason] of [
    ['PR-08', 'State restoration fails', 'No separate restoration/compensation operation exists; the combined password+enable call failure is covered by PR-06. Corrected recovery injection awaits an approved design.'],
    ['PR-09', 'Audit-history write fails', 'Current reset has no audit-history write to inject; corrected audit implementation requires approved schema.'],
    ['PR-10', 'Session revocation fails', 'No explicit revokeRefreshTokens call exists. Automatic Firebase effects are not proven by these mocks; proposed explicit step awaits owner approval.'],
    ['PR-16', 'Stale recovery operation', 'No recovery operation, durable fence, or recovery endpoint exists.'],
    ['PR-21', 'Recovery operation fails', 'No recovery operation exists; implementation and failure injection await schema/security approval.']
]) cases.push({ id, description, baselineAssessment: 'BLOCKED', correctedWorkflowVerification: 'BLOCKED', technicalJustification: reason,
    initial: 'Scenario cannot be instantiated in absent workflow', injectedFailure: 'NOT EXECUTED', expectedHardenedOutcome: 'Fail closed and retain operation/security fence for intervention',
    finalAuth: 'NOT EXECUTED', finalFirestore: 'NOT EXECUTED', auditHistory: 'NOT EXECUTED', sessionSecurity: 'NOT EXECUTED' });

async function uiProbe(stale) {
    const elements = new Map(); let authCallback, resolveResponse, fetchCount = 0, displays = 0;
    const element = () => ({ hidden: true, disabled: false, textContent: '', addEventListener() {}, appendChild() {}, replaceChildren() {}, setAttribute() {}, close() {}, open: false });
    const context = { URL, AbortController, console: { error() {} },
        document: { getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); }, createElement: element, createDocumentFragment: element },
        window: { location: { origin: 'https://synthetic.invalid', replace() {} }, addEventListener() {} },
        functionsEndpoint: name => `https://synthetic.invalid/${name}`,
        auth: { currentUser: { uid: 'synthetic-admin' } }, getIdToken: async () => 'synthetic-token',
        onAuthStateChanged: (_, callback) => { authCallback = callback; },
        showOperatorTemporaryCredentials: () => { displays++; },
        fetch: async url => {
            if (String(url).includes('listUserRoles')) return { status: 200, ok: true, json: async () => ({ users: [], nextPageToken: null }) };
            fetchCount++; return new Promise(resolve => { resolveResponse = resolve; });
        }
    };
    vm.createContext(context); vm.runInContext(frontend, context); authCallback(context.auth.currentUser);
    for (let i = 0; i < 8; i++) await nextTurn();
    const button = element(); button.hidden = false;
    const first = context.resetOperatorPassword('synthetic-operator', button);
    const duplicate = context.resetOperatorPassword('synthetic-operator', button);
    for (let i = 0; i < 8; i++) await nextTurn();
    if (stale) { context.auth.currentUser = null; authCallback(null); }
    resolveResponse({ status: 200, ok: true, json: async () => ({ operator: { uid: 'synthetic-operator', email: 'synthetic@example.test' }, temporaryPassword: sensitive }) });
    await Promise.all([first, duplicate]);
    return { fetchCount, credentialDialogDisplays: displays, buttonDisabledAfter: button.disabled,
        authChangedBeforeResponse: stale, secretPersistedByFixture: false };
}
const double = await uiProbe(false); assert.equal(double.fetchCount, 1);
const stale = await uiProbe(true); assert.equal(stale.credentialDialogDisplays, 1);
for (const [id, description, result, assessment] of [
    ['PR-22', 'UI double-click on same button', double, 'BLOCKED'],
    ['PR-23', 'UI delayed response after sign-out', stale, 'FAIL']
]) cases.push({ id, description, initial: 'Synthetic active Admin, enabled target', injectedFailure: id === 'PR-23' ? 'Sign-out before response resolves' : 'Rapid same-button duplicate call',
    expectedHardenedOutcome: id === 'PR-23' ? 'Ignore stale result; never display credentials in a changed session' : 'One target reset operation across buttons/refreshes',
    baselineAssessment: assessment, correctedWorkflowVerification: 'BLOCKED — owner approval required', actual: result,
    finalAuth: 'Not mutated; UI-only mock', finalFirestore: 'Not mutated; UI-only mock', auditHistory: 'Not exercised', sessionSecurity: 'Synthetic UI session only' });
cases.sort((a, b) => a.id.localeCompare(b.id));
assert.equal(cases.length, 25);
const report = { purpose: 'Current-source baseline diagnostics, NOT hardened workflow acceptance',
    sourceSha256: { backend: createHash('sha256').update(backend).digest('hex'), frontendWithoutImports: createHash('sha256').update(frontend).digest('hex') },
    credentialPolicy: 'Synthetic credential exists only in VM memory and mocked approved response; no password bytes are persisted.',
    cases };
const serialized = JSON.stringify(report, null, 2);
assert.equal(serialized.includes(sensitive), false);
fs.writeFileSync(new URL('baseline-failure-results.json', output), serialized + '\n');
function cell(value) {
    return (typeof value === 'string' ? value : JSON.stringify(value)).replaceAll('|', '\\|').replaceAll('\n', ' ');
}
const matrix = [
    '# Password reset failure matrix', '',
    '**Current-source baseline only. Corrected-workflow acceptance is BLOCKED for all PR-01–PR-25 until the owner-approved implementation exists.**', '',
    'These are isolated VM mocks of the actual production handler/UI source. No Firebase SDK/project, account or external network was used. PASS below means only the stated current-source observation met that scenario’s limited baseline expectation; it is not release acceptance. FAIL records a reproduced defect. BLOCKED identifies absent functionality or unverified session/end-to-end requirements. No case is silently marked NOT APPLICABLE.', '',
    'The automatic Firebase token effects are deliberately not simulated. Explicit revocation calls are counted, and corrected session behavior needs emulator/service verification. Password-change counts indicate mutations without storing password bytes. The emitted temporary credential is retained only in process memory for leakage checks and is never included in this report, JSON, logs, browser storage or screenshots.', '',
    'Audit and operation records are absent in the current reset endpoint. Blocked restoration/audit/recovery cases cannot be failure-injected into a nonexistent implementation; each technical blocker is recorded. Baseline interruption leaves a pending promise after disable, modelling the state left when a process disappears rather than claiming to terminate a real Function process.', '',
    'Machine evidence: [baseline-failure-results.json](baseline-failure-results.json). Exact original and proposed steps: [state transitions](PASSWORD-RESET-STATE-TRANSITIONS.md).', ''
];
for (const c of cases) {
    matrix.push(`## ${c.id} — ${c.description}`, '', '| Field | Observation |', '|---|---|');
    for (const [label, value] of [
        ['Initial account state', c.initial], ['Injected failure / action', c.injectedFailure],
        ['Expected hardened outcome', c.expectedHardenedOutcome],
        ['Actual current behavior', c.actual || { httpStatus: c.httpStatus ?? 'not executed', credentialsReturned: c.credentialsReturned ?? 'not executed', events: c.events || [] }],
        ['Final Firebase Authentication state', c.finalAuth], ['Final Firestore state', c.finalFirestore],
        ['Audit-history result', c.auditHistory], ['Session-security result', c.sessionSecurity],
        ['Baseline result', c.baselineAssessment], ['Corrected implementation acceptance', c.correctedWorkflowVerification],
        ['Technical blocker / additional checks', c.technicalJustification || c.additionalChecks || 'See scenario evidence and proposed approval contract']
    ]) matrix.push(`| ${label} | ${cell(value)} |`);
    if (c.additionalRoleSuspensionProbe) matrix.push(`| Additional role-revocation race | ${cell(c.additionalRoleSuspensionProbe)} |`);
    matrix.push('');
}
fs.writeFileSync(new URL('PASSWORD-RESET-FAILURE-MATRIX.md', output), matrix.join('\n'));
for (const c of cases) console.log(`${c.id}: ${c.baselineAssessment} (baseline) — ${c.description}`);
console.log('All executed baseline observations matched source behavior; corrected acceptance remains BLOCKED.');
