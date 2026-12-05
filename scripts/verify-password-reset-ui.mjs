import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
const output = path.join(root, 'docs/admin-panel/phase-1b/integrated');
await mkdir(path.join(output, 'screenshots'), { recursive: true });
let html = await readFile(path.join(root, 'pages/admin-panel.html'), 'utf8');
const cssFiles = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)"\s*>/g)].map(match => match[1]);
html = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '').replace(/<link\b[^>]*>/g, '');
const css = (await Promise.all(cssFiles.map(file => readFile(path.resolve(root, 'pages', file), 'utf8')))).join('\n');
const admin = (await readFile(path.join(root, 'assets/js/admin-panel.js'), 'utf8')).replace(/^import .*;\r?\n/gm, '');
const credentials = (await readFile(path.join(root, 'assets/js/operator-credentials.js'), 'utf8')).replaceAll('export function ', 'function ');
const browser = await chromium.launch({ headless: true });
const results = [];
try {
    for (const theme of ['dark', 'light']) for (const width of [320, 360, 390, 768, 1024, 1366, 1536, 1920]) {
        const context = await browser.newContext({ viewport: { width, height: ({320:640,360:800,390:844,768:1024,1024:768,1366:768,1536:864,1920:1080})[width] }, deviceScaleFactor: 1 });
        await context.route('**/*', route => route.request().url() === 'https://fixture.invalid/admin-panel'
            ? route.fulfill({ status: 200, contentType: 'text/html', body: html }) : route.abort('blockedbyclient'));
        const page = await context.newPage(); page.setDefaultTimeout(15000);
        const errors = []; page.on('pageerror', error => errors.push(error.message));
        await page.goto('https://fixture.invalid/admin-panel'); await page.addStyleTag({ content: css });
        await page.evaluate(theme => {
            document.body.classList.toggle('light-theme', theme === 'light');
            document.documentElement.classList.toggle('theme-light', theme === 'light');
            window.auth = { currentUser: { uid: 'synthetic-admin' } };
            window.getIdToken = async () => 'synthetic-token';
            window.functionsEndpoint = name => `https://synthetic.invalid/${name}`;
            window.onAuthStateChanged = (_, callback) => { window.syntheticAuthCallback = callback; };
            window.resetFetchCount = 0; window.pageCount = 0;
            window.record = index => ({ uid: `synthetic-operator-${index}`, role: 'operator', status: 'active', policeStationId: 'synthetic-station' });
            window.fetch = async (url, options = {}) => {
                if (String(url).includes('listUserRoles')) {
                    window.pageCount++;
                    return { status: 200, ok: true, json: async () => ({ users: [window.record(window.pageCount)], nextPageToken: window.pageCount === 1 ? 'NTA' : null }) };
                }
                if (String(url).includes('getPasswordResetOperation')) {
                    return { status: 200, ok: true, json: async () => ({ operation: { operationId: window.lastReset.requestId, targetUid: window.lastReset.uid,
                        phase: 'recovery_required', step: 'password_update_intent', recoveryRequired: true, credentialsAvailable: false } }) };
                }
                window.resetFetchCount++;
                window.lastReset = JSON.parse(options.body);
                if (options.headers['Idempotency-Key'] !== window.lastReset.requestId || options.cache !== 'no-store') throw new Error('bad-request-contract');
                return new Promise(resolve => { window.resolveReset = resolve; });
            };
        }, theme);
        await page.addScriptTag({ content: credentials }); await page.addScriptTag({ content: admin });
        await page.evaluate(() => window.syntheticAuthCallback(window.auth.currentUser));
        await page.waitForFunction(() => document.querySelector('#adminUsersTableBody tr td')?.textContent === 'synthetic-operator-1');
        const entry = { theme, width, screenshots: [], checks: [] };
        async function capture(state) {
            if (!(await page.locator('#operatorCredentialsDialog').isVisible())) await page.locator('#adminUsersStatus').scrollIntoViewIfNeeded();
            const geometry = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth,
                dialogOpen: document.getElementById('operatorCredentialsDialog').open,
                passwordEmpty: !document.getElementById('operatorCredentialPassword').value }));
            assert.ok(geometry.document <= width, `overflow ${theme}/${width}/${state}`);
            // Never take a screenshot while any credential bytes are present, even synthetic ones.
            assert.equal(geometry.passwordEmpty, true);
            const file = `screenshots/${theme}-${width}-${state}.png`;
            await page.screenshot({ path: path.join(output, file), animations: 'disabled' });
            entry.screenshots.push(file); entry.checks.push({ state, ...geometry });
        }
        const reset = page.getByRole('button', { name: 'Reset temporary password for synthetic-operator-1', exact: true });
        await reset.focus(); assert.equal(await reset.evaluate(el => el.matches(':focus-visible')), true);
        await capture('available');
        await page.keyboard.press('Enter');
        await page.waitForFunction(() => window.resetFetchCount === 1);
        await page.evaluate(() => document.querySelector('[aria-label="Reset temporary password for synthetic-operator-1"]').click());
        assert.equal(await page.evaluate(() => window.resetFetchCount), 1);
        assert.equal(await reset.isDisabled(), true); await capture('loading');
        await page.evaluate(() => window.resolveReset({ status: 503, ok: false, json: async () => ({ code: 'outcome_unknown', operation: {
            operationId: window.lastReset.requestId, targetUid: window.lastReset.uid, recoveryRequired: true, credentialsAvailable: false } }) }));
        await page.waitForFunction(() => document.getElementById('adminUsersStatus').textContent.startsWith('Recovery required.'));
        await capture('recovery-required');
        await page.getByRole('button', { name: 'Inspect password reset status for synthetic-operator-1', exact: true }).click();
        await page.waitForFunction(() => document.getElementById('adminUsersStatus').textContent.startsWith('Recovery required.'));
        await capture('status');
        await page.getByRole('button', { name: 'Load more', exact: true }).click();
        await page.waitForFunction(() => document.querySelectorAll('#adminUsersTableBody tr').length === 2);
        assert.equal(await page.getByRole('button', { name: 'Load more', exact: true }).isVisible(), false);
        // A different synthetic target exercises its original successful execution;
        // the held operation for target 1 is never unlocked or replayed with credentials.
        await page.getByRole('button', { name: 'Reset temporary password for synthetic-operator-2', exact: true }).click();
        await page.waitForFunction(() => window.resetFetchCount === 2);
        await page.evaluate(() => window.resolveReset({ status: 200, ok: true, json: async () => ({ operation: {
            operationId: window.lastReset.requestId, targetUid: window.lastReset.uid, phase: 'completed', credentialsAvailable: true },
            operator: { uid: window.lastReset.uid, email: 'synthetic@example.test' }, temporaryPassword: 'synthetic-memory-only-credential' }) }));
        await page.locator('#operatorCredentialsDialog').waitFor({ state: 'visible' });
        assert.notEqual(await page.locator('#operatorCredentialsDialog').evaluate(el => getComputedStyle(el).backgroundColor), 'rgba(0, 0, 0, 0)');
        for (let i = 0; i < 10; i++) {
            await page.keyboard.press('Tab');
            assert.equal(await page.evaluate(() => document.getElementById('operatorCredentialsDialog').contains(document.activeElement)), true);
        }
        // Redact before screenshot, preserving geometry of the actual dialog.
        await page.locator('#operatorCredentialPassword').evaluate(el => { el.value = ''; el.placeholder = '[REDACTED]'; });
        await page.addScriptTag({content:await readFile(path.join(root,'node_modules/axe-core/axe.min.js'),'utf8')});
        const accessibility=await page.evaluate(async()=>{const r=await axe.run(document.getElementById('operatorCredentialsDialog'));return {violations:r.violations.map(v=>({id:v.id,impact:v.impact,count:v.nodes.length})),incomplete:r.incomplete.map(v=>v.id)};});
        entry.checks.push({automatedDialogAccessibility:accessibility});
        const targetMetrics=await page.evaluate(()=>[...document.querySelectorAll('#operatorCredentialsDialog button')].map(el=>{const r=el.getBoundingClientRect();return {label:el.getAttribute('aria-label')||el.textContent.trim(),width:r.width,height:r.height,meets24:r.width>=24&&r.height>=24,meets44:r.width>=44&&r.height>=44};}));
        entry.checks.push({touchTargets:targetMetrics});
        await page.locator('#operatorCredentialsDialog').evaluate(el=>{el.scrollTop=0;});
        await capture('completed-redacted-dialog');
        await page.keyboard.press('Escape');
        await page.locator('#operatorCredentialsDialog').waitFor({ state: 'hidden' });
        assert.equal(await page.locator('#operatorCredentialPassword').inputValue(), '');
        entry.checks.push({ phase1aAppendAndExhaustion: true, duplicateClickRequests: 1, nativeDialogTabContainment: true, escapeClearsCredentials: true });
        // A changed authenticated account invalidates a pending response.
        const resetAgain = page.getByRole('button', { name: 'Reset temporary password for synthetic-operator-1', exact: true });
        await resetAgain.click(); await page.waitForFunction(() => window.resetFetchCount === 3);
        await page.evaluate(() => {
            window.auth.currentUser = { uid: 'synthetic-different-admin' }; window.syntheticAuthCallback(window.auth.currentUser);
            window.resolveReset({ status: 200, ok: true, json: async () => ({ operation: { operationId: window.lastReset.requestId, targetUid: window.lastReset.uid, phase: 'completed', credentialsAvailable: true },
                operator: { uid: window.lastReset.uid, email: 'synthetic@example.test' }, temporaryPassword: 'synthetic-memory-only-credential' }) });
        });
        await page.waitForTimeout(30);
        assert.equal(await page.locator('#operatorCredentialsDialog').isVisible(), false);
        assert.equal(await page.locator('#operatorCredentialPassword').inputValue(), '');
        entry.checks.push({ changedAuthResponseDiscarded: true });
        assert.deepEqual(errors, []); results.push(entry); await context.close();
        console.log(`PASS ${theme}/${width}: reset/status/loading/recovery/dialog/focus/privacy/pagination/stale response`);
    }
    await writeFile(path.join(output, 'ui-results.json'), JSON.stringify({ status: 'PASS', browser: browser.version(),
        environment: 'Actual HTML/CSS/reset JS/credentials helper; synthetic mocked auth/fetch; all external resources blocked; NOT authenticated route/backend integration.', results }, null, 2) + '\n');
} finally { await browser.close(); }
