import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { readFile } from 'node:fs/promises';

const widths = [360, 390, 430, 560, 768, 1024, 1280, 1366, 1440, 1920];
const outDir = 'docs/dashboard-kpi/evidence';
await mkdir(outDir, { recursive: true });
const browser = await chromium.launch({ headless: true });
try {
    const fixture = JSON.parse(await readFile('test-results/e2e-fixture.json', 'utf8'));
    for (const theme of ['dark', 'light']) {
        const context = await browser.newContext({ viewport: { width: 1366, height: 1000 }, colorScheme: theme });
        const page = await context.newPage();
        await page.route('**/__casetrack_test_functions_disabled__/**', route => route.fulfill({
            status: 200, contentType: 'application/json', body: JSON.stringify({ role: 'operator', status: 'active', policeStationId: 'e2e-synthetic-station', policeStationName: 'Synthetic Test Station', mustChangePassword: false })
        }));
        await page.goto('http://127.0.0.1:5185/CaseTrack/pages/login.html', { waitUntil: 'domcontentloaded' });
        await page.locator('#email').fill(fixture.email); await page.locator('#password').fill(fixture.password);
        await page.locator('#loginForm button[type="submit"]').click();
        await page.waitForURL('**/CaseTrack/pages/dashboard.html', { timeout: 20000 });
        await page.evaluate(themeName => localStorage.setItem('caseTrackTheme', themeName), theme);
        await page.locator('.dashboard-kpi-grid .dashboard-kpi-card').last().waitFor();
        await page.waitForFunction(() => !document.querySelector('[data-kpi-sync]')?.textContent.includes('Loading authorized'), null, { timeout: 8000 }).catch(() => {});
        if (theme === 'light') await page.evaluate(() => document.body.classList.add('light-theme'));
        for (const width of widths) {
            await page.setViewportSize({ width, height: 1000 });
            await page.screenshot({ path: `${outDir}/${theme}-${width}.png`, fullPage: true });
            const state = await page.evaluate(() => ({
                page: document.body.dataset.page,
                cards: document.querySelectorAll('.dashboard-kpi-grid .dashboard-kpi-card').length,
                viewport: document.documentElement.clientWidth,
                scroll: document.documentElement.scrollWidth,
                heading: document.querySelector('.dashboard-kpi-card p')?.textContent?.trim(),
                sync: document.querySelector('[data-kpi-sync]')?.textContent?.trim()
            }));
            if (state.cards !== 6 || state.viewport !== state.scroll) throw new Error(`Responsive check failed at ${theme}/${width}: ${JSON.stringify(state)}`);
            console.log(`${theme} ${width}px ${JSON.stringify(state)}`);
        }
        const sample = [
            { id: 'sample-master-ut', recordType: 'fir_master', _collectionName: 'firMasters', firNo: '100', firYear: String(new Date().getFullYear()), policeStation: 'Synthetic Test Station', policeStationId: 'e2e-synthetic-station' },
            { id: 'sample-ut', recordType: 'proceeding', _collectionName: 'linkedCases', firMasterId: 'sample-master-ut', firNo: '100', firYear: String(new Date().getFullYear()), policeStation: 'Synthetic Test Station', policeStationId: 'e2e-synthetic-station', status: 'UT', courtName: 'Synthetic Court', accused: [{ name: 'Sample Person', fatherName: 'Sample Parent', poStatus: true, poDate: `${new Date().getFullYear()}-02-01` }] },
            { id: 'sample-master-disposed', recordType: 'fir_master', _collectionName: 'firMasters', firNo: '101', firYear: String(new Date().getFullYear()), policeStation: 'Synthetic Test Station', policeStationId: 'e2e-synthetic-station' },
            { id: 'sample-disposed', recordType: 'proceeding', _collectionName: 'linkedCases', firMasterId: 'sample-master-disposed', firNo: '101', firYear: String(new Date().getFullYear()), policeStation: 'Synthetic Test Station', policeStationId: 'e2e-synthetic-station', status: 'Disposed', disposalDate: `${new Date().getFullYear()}-03-10`, disposalType: 'Acquittal' }
        ];
        await page.evaluate(records => window.dispatchEvent(new CustomEvent('dashboardKpiData', { detail: { records, stations: [{ id: 'e2e-synthetic-station', name: 'Synthetic Test Station' }], stationIds: ['e2e-synthetic-station'], role: 'operator', uid: 'visual-synthetic-user', fromCache: false } })), sample);
        const populated = await page.evaluate(() => ({
            total: document.querySelector('[data-kpi-value="total"]')?.textContent,
            active: document.querySelector('[data-kpi-value="active"]')?.textContent,
            disposed: document.querySelector('[data-kpi-value="disposed"]')?.textContent,
            po: document.querySelector('[data-kpi-value="po"]')?.textContent,
            operatorStationPickerHidden: document.querySelector('[data-kpi-station-label]')?.hidden
        }));
        if (populated.total !== '2' || populated.active !== '1' || populated.disposed !== '1' || populated.po !== '1' || !populated.operatorStationPickerHidden) {
            throw new Error(`Synthetic KPI integration check failed: ${JSON.stringify(populated)}`);
        }
        await page.locator('[data-kpi-detail="active"]').click();
        if (!(await page.locator('[data-kpi-dialog]').evaluate(dialog => dialog.open))) throw new Error('KPI details dialog did not open.');
        await page.locator('[data-kpi-close]').click();
        await page.setViewportSize({ width: 1440, height: 1000 });
        await page.screenshot({ path: `${outDir}/${theme}-populated-1440.png`, fullPage: true });
        await page.setViewportSize({ width: 390, height: 1000 });
        await page.screenshot({ path: `${outDir}/${theme}-populated-390.png`, fullPage: true });
        await context.close();
    }
} finally {
    await browser.close();
}
