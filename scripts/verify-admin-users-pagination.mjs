import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { adminSource } from '../test/helpers/admin-users-fixture.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = path.join(root, 'docs/admin-panel/phase-1a');
await mkdir(path.join(output, 'screenshots'), { recursive: true });
let html = await readFile(path.join(root, 'pages/admin-panel.html'), 'utf8');
const stylesheets = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)"\s*>/g)].map(match => match[1]);
html = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '').replace(/<link\b[^>]*>/g, '');
const css = (await Promise.all(stylesheets.map(file => readFile(path.resolve(root, 'pages', file), 'utf8')))).join('\n');
const browser = await chromium.launch({ headless: true });
const results = [];
try {
    for (const theme of ['dark', 'light']) for (const width of [320, 360, 390, 768, 1024, 1366, 1536, 1920]) {
        const context = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
        // No external resources are permitted. Application scripts/config are never loaded.
        await context.route('**/*', route => route.request().url() === 'https://fixture.invalid/admin-panel'
            ? route.fulfill({ status: 200, contentType: 'text/html', body: html })
            : route.abort('blockedbyclient'));
        const page = await context.newPage();
        page.setDefaultTimeout(15000);
        console.log(`Checking ${theme} ${width}`);
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.goto('https://fixture.invalid/admin-panel');
        await page.addStyleTag({ content: css });
        await page.evaluate(theme => {
            document.body.classList.toggle('light-theme', theme === 'light');
            document.documentElement.classList.toggle('theme-light', theme === 'light');
            window.auth = { currentUser: { uid: 'synthetic-admin' } };
            window.getIdToken = async () => 'synthetic-token';
            window.functionsEndpoint = name => `https://synthetic.invalid/${name}`;
            window.onAuthStateChanged = (_, callback) => { window.startSyntheticSession = () => callback(window.auth.currentUser); };
            window.record = i => ({ uid: `synthetic-user-${String(i).padStart(4, '0')}`, role: 'operator', status: 'active', policeStationId: 'synthetic-station' });
            window.requestCount = 0;
            window.fetch = async url => {
                window.requestCount++;
                if (!new URL(url).searchParams.has('pageToken')) {
                    return { status: 200, ok: true, json: async () => ({ users: Array.from({ length: 50 }, (_, i) => window.record(i)), nextPageToken: 'NTA' }) };
                }
                return new Promise((resolve, reject) => { window.resolvePage = resolve; window.rejectPage = reject; });
            };
        }, theme);
        await page.addScriptTag({ content: adminSource });
        await page.evaluate(() => window.startSyntheticSession());
        await page.waitForFunction(() => document.getElementById('adminUsersStatus').textContent === 'Showing 50 user-role records.');
        const load = page.locator('#adminUsersLoadMore');
        const refresh = page.locator('#adminUsersRefresh');
        assert.equal(await load.isVisible(), true);
        assert.equal(await load.isEnabled(), true);
        await refresh.focus(); await page.keyboard.press('Tab');
        assert.equal(await load.evaluate(button => document.activeElement === button), true);
        const focus = await load.evaluate(button => ({ visible: button.matches(':focus-visible'), outline: getComputedStyle(button).outlineStyle, width: getComputedStyle(button).outlineWidth }));
        assert.equal(focus.visible, true); assert.notEqual(focus.outline, 'none'); assert.notEqual(focus.width, '0px');
        const entry = { theme, width, focus, screenshots: [], states: [] };
        async function capture(state) {
            await page.locator('#adminUsersStatus').scrollIntoViewIfNeeded();
            if (await load.isVisible()) await load.scrollIntoViewIfNeeded();
            const geometry = await page.evaluate(() => {
                const button = document.getElementById('adminUsersLoadMore');
                const rect = button.getBoundingClientRect();
                return { viewport: innerWidth, document: document.documentElement.scrollWidth,
                    buttonVisible: !button.hidden, buttonDisabled: button.disabled,
                    buttonLeft: rect.left, buttonRight: rect.right,
                    busy: document.getElementById('adminUsersTableBody').getAttribute('aria-busy'),
                    rows: document.querySelectorAll('#adminUsersTableBody tr').length,
                    retryVisible: !document.getElementById('adminUsersRetry').hidden,
                    focusId: document.activeElement.id };
            });
            assert.ok(geometry.document <= width, `${theme}/${width}/${state}: document overflow ${geometry.document}`);
            if (geometry.buttonVisible) {
                assert.ok(geometry.buttonLeft >= 0 && geometry.buttonRight <= width, `${state}: button outside viewport`);
            }
            const file = `screenshots/${theme}-${width}-${state}.png`;
            await page.screenshot({ path: path.join(output, file), animations: 'disabled' });
            entry.screenshots.push(file); entry.states.push({ state, ...geometry });
        }
        await capture('available-focus');
        await page.keyboard.press('Enter');
        await page.waitForFunction(() => Boolean(window.rejectPage));
        assert.equal(await load.isDisabled(), true);
        assert.match(await load.textContent(), /Loading more/);
        assert.equal(await load.evaluate(button => getComputedStyle(button).opacity), '0.55');
        await capture('loading-disabled');
        await page.evaluate(() => window.rejectPage(new Error('Synthetic offline failure')));
        await page.waitForFunction(() => !document.getElementById('adminUsersRetry').hidden);
        assert.equal(await page.locator('#adminUsersTableBody tr').count(), 50);
        assert.equal(await load.isEnabled(), true);
        await capture('error-retry');
        await page.locator('#adminUsersRetry').click();
        await page.waitForFunction(() => document.getElementById('adminUsersTableBody').getAttribute('aria-busy') === 'true');
        await page.evaluate(() => window.resolvePage({ status: 200, ok: true, json: async () => ({ users: [window.record(50)], nextPageToken: null }) }));
        await page.waitForFunction(() => document.getElementById('adminUsersStatus').textContent === 'Showing 51 user-role records.');
        assert.equal(await load.isVisible(), false);
        assert.equal(await page.locator('#adminUsersTableBody tr').count(), 51);
        assert.equal(await refresh.evaluate(button => document.activeElement === button), true);
        await capture('exhausted');
        assert.deepEqual(errors, []);
        entry.requestCount = await page.evaluate(() => window.requestCount);
        results.push(entry);
        await context.close();
        console.log(`PASS ${theme} ${width}: visibility, keyboard/focus, loading/disabled, error/retry, exhaustion, overflow`);
    }
    await writeFile(path.join(output, 'visual-results.json'), JSON.stringify({
        status: 'PASS', fixture: 'Actual Admin Panel HTML/CSS and pagination JS with synthetic auth/fetch; no authenticated route, shared-layout runtime, SDK, or external network.',
        browser: browser.version(), results
    }, null, 2) + '\n');
} finally { await browser.close(); }
