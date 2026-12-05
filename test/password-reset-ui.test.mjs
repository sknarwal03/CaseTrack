import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
const source = readFileSync(new URL('../assets/js/admin-panel.js', import.meta.url), 'utf8').replace(/^import .*;\r?\n/gm, '');
const settle = async () => { for (let i = 0; i < 8; i++) await new Promise(resolve => setImmediate(resolve)); };
function fixture() {
    const elements = new Map(), storage = new Map(), events = new Map(), requests = [], logs = [];
    let callback, resolveReset, displays = 0, cleared = 0;
    const element = () => ({ hidden: true, disabled: false, open: false, textContent: 'Reset temporary password', isConnected: true,
        addEventListener() {}, setAttribute() {}, appendChild() {}, replaceChildren() {}, close() {}, getAttribute: () => 'synthetic-target' });
    const button = element();
    const context = { URL, AbortController, crypto: { randomUUID },
        auth: { currentUser: { uid: 'synthetic-admin' } }, getIdToken: async () => 'synthetic-token',
        onAuthStateChanged: (_, fn) => { callback = fn; }, functionsEndpoint: name => `https://fixture.invalid/${name}`,
        showOperatorTemporaryCredentials: () => { displays++; }, clearOperatorTemporaryCredentials: () => { cleared++; },
        document: { getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); },
            createElement: element, createDocumentFragment: element, querySelectorAll: () => [button] },
        window: { location: { origin: 'https://fixture.invalid', pathname: '/admin-panel', replace() {} }, addEventListener: (name, fn) => events.set(name, fn) },
        sessionStorage: { getItem: key => storage.get(key) || null, setItem: (key, value) => storage.set(key, value) },
        console: { error: (...args) => logs.push(args) },
        fetch: async (url, options) => {
            if (String(url).includes('listUserRoles')) return { status: 200, ok: true, json: async () => ({ users: [], nextPageToken: null }) };
            if (String(url).includes('policeStations')) return { status: 200, ok: true, json: async () => ({ stations: [] }) };
            requests.push({ url: String(url), options });
            return new Promise(resolve => { resolveReset = resolve; });
        }
    };
    vm.createContext(context); vm.runInContext(source, context);
    callback(context.auth.currentUser);
    const secret = `synthetic-memory-only-${randomUUID()}`;
    return { context, elements, storage, requests, logs, button, secret, events,
        get displays() { return displays; }, get cleared() { return cleared; },
        reset: (otherButton = button) => context.resetOperatorPassword('synthetic-target', otherButton),
        signOut() { context.auth.currentUser = null; callback(null); },
        reply(status = 200, overrides = {}) {
            const body = JSON.parse(requests.at(-1).options.body);
            resolveReset({ status, ok: status === 200, json: async () => ({ operation: { operationId: body.requestId, targetUid: body.uid, phase: 'completed', credentialsAvailable: true },
                operator: { uid: body.uid, email: 'synthetic@example.test' }, temporaryPassword: secret, ...overrides }) });
        }
    };
}
test('UI per-target lock blocks duplicates across buttons; header/body ID remains stable on retry', async () => {
    const f = fixture(); await settle(); const first = f.reset(); const second = f.reset({ ...f.button, disabled: false });
    await settle(); assert.equal(f.requests.length, 1);
    const sent = f.requests[0]; assert.equal(sent.options.headers['Idempotency-Key'], JSON.parse(sent.options.body).requestId);
    assert.equal(sent.options.cache, 'no-store'); f.reply(); await Promise.all([first, second]); assert.equal(f.displays, 1);
    const retry = f.reset(); await settle(); assert.equal(f.requests[0].options.body, f.requests[1].options.body);
    f.reply(200, { operation: { operationId: JSON.parse(sent.options.body).requestId, targetUid: 'synthetic-target', phase: 'completed', credentialsAvailable: false }, temporaryPassword: undefined });
    await retry; assert.equal(f.displays, 1);
    assert.equal([...f.storage.values()].some(value => value.includes(f.secret)), false);
});
for (const change of ['signout', 'pagehide', 'navigation', 'accountchange']) test(`UI discards delayed credentials after ${change}`, async () => {
    const f = fixture(); await settle(); const pending = f.reset(); await settle();
    if (change === 'signout') f.signOut();
    if (change === 'pagehide') f.events.get('pagehide')();
    if (change === 'navigation') f.context.window.location.pathname = '/different-page';
    if (change === 'accountchange') f.context.auth.currentUser = { uid: 'different-admin' };
    f.reply(); await pending; assert.equal(f.displays, 0);
    if (['signout', 'pagehide'].includes(change)) assert.ok(f.cleared > 0);
});
test('UI rejects mismatched operation target and ignores raw credential-bearing error text', async () => {
    const f = fixture(); await settle(); let pending = f.reset(); await settle();
    f.reply(200, { operation: { operationId: 'different', targetUid: 'different', phase: 'completed', credentialsAvailable: true } });
    await pending; assert.equal(f.displays, 0);
    pending = f.reset(); await settle(); f.reply(503, { error: f.secret, code: 'untrusted-error', operation: undefined }); await pending;
    assert.equal(f.elements.get('adminUsersStatus').textContent.includes(f.secret), false);
    assert.equal(JSON.stringify(f.logs).includes(f.secret), false);
    assert.equal(JSON.stringify([...f.storage]).includes(f.secret), false);
});

test('PWA never intercepts reset, status or reconciliation endpoint requests', () => {
    const handlers = new Map();
    const context = { URL, self: { location: { origin: 'https://fixture.invalid' }, addEventListener: (name, callback) => handlers.set(name, callback) } };
    vm.createContext(context);
    vm.runInContext(readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8'), context);
    for (const name of ['resetOperatorPassword', 'getPasswordResetOperation', 'reconcilePasswordResetOperation']) {
        for (const method of ['GET', 'POST']) {
            let intercepted = false;
            handlers.get('fetch')({ request: { url: `https://fixture.invalid/CaseTrack/${name}?operationId=synthetic`, method },
                respondWith() { intercepted = true; } });
            assert.equal(intercepted, false);
        }
    }
});
