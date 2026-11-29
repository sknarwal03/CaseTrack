import { chromium } from '@playwright/test';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import setup from '../../../e2e/playwright/global-setup.js';

const dir = 'docs/ui-ux-audit/topbar-phase-2r';
await mkdir(`${dir}/screenshots`, { recursive: true });
await setup();
const fixture = JSON.parse(await readFile('test-results/e2e-fixture.json', 'utf8'));
const configs = {
  A: { shine: .22, edge: .18, refract: .12, depth: 2, shadow: .12 },
  B: { shine: .34, edge: .28, refract: .20, depth: 3, shadow: .18 },
  C: { shine: .47, edge: .38, refract: .28, depth: 4, shadow: .24 }
};
function css(c) {
  return `/* Preview only; applied to the existing surface in an isolated browser session. */
body[data-page] .topbar {
  background-color: transparent !important;
  background-image: radial-gradient(ellipse 38% 100% at 4% -28%, rgba(230,255,255,${c.shine}), transparent 72%), radial-gradient(ellipse 30% 80% at 98% 120%, rgba(70,205,196,${c.refract}), transparent 72%), linear-gradient(115deg, rgba(20,53,78,.43), rgba(8,40,54,.34) 56%, rgba(4,54,53,.42)) !important;
  border: 1px solid rgba(187,232,238,${c.edge}) !important;
  box-shadow: inset 1px 1px 0 rgba(242,255,255,${c.shine}), inset -1px -${c.depth}px ${c.depth + 2}px rgba(41,193,195,${c.refract}), inset 0 -1px 0 rgba(186,250,247,${c.edge}), 1px 2px 3px rgba(0,15,29,${c.shadow}), 3px ${c.depth + 3}px ${c.depth * 3 + 7}px rgba(0,18,30,${c.shadow}), 0 12px 28px rgba(8,34,49,.10) !important;
  -webkit-backdrop-filter: blur(16px) saturate(135%); backdrop-filter: blur(16px) saturate(135%);
}
body.light-theme[data-page] .topbar {
  background-image: radial-gradient(ellipse 38% 100% at 4% -28%, rgba(255,255,255,${Math.min(c.shine + .20, .8)}), transparent 72%), radial-gradient(ellipse 30% 80% at 98% 120%, rgba(107,207,196,${c.refract}), transparent 72%), linear-gradient(115deg, rgba(206,229,241,.42), rgba(220,239,244,.30) 55%, rgba(190,231,226,.38)) !important;
  border-color: rgba(255,255,255,${Math.min(c.edge + .2, .8)}) !important;
  box-shadow: inset 1px 1px 0 rgba(255,255,255,${Math.min(c.shine + .3, .9)}), inset -1px -${c.depth}px ${c.depth + 2}px rgba(89,176,184,${c.refract}), inset 0 -1px 0 rgba(255,255,255,${c.edge}), 1px 2px 3px rgba(43,75,98,${c.shadow}), 3px ${c.depth + 3}px ${c.depth * 3 + 7}px rgba(64,99,120,${c.shadow}), 0 12px 28px rgba(73,107,128,.10) !important;
}`;
}
for (const [name, config] of Object.entries(configs)) await writeFile(`${dir}/candidate-${name.toLowerCase()}.css`, css(config));
const browser = await chromium.launch({ headless: true });
try {
  for (const theme of ['light', 'dark']) {
    const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    await page.route('**/*', route => {
      const u = new URL(route.request().url());
      if (u.pathname.includes('__casetrack_test_functions_disabled__')) return route.fulfill({status: 200, contentType: 'application/json', body: JSON.stringify({ role:'operator', status:'active', policeStationId:'e2e-synthetic-station', policeStationName:'Synthetic Test Station', mustChangePassword:false })});
      if (['127.0.0.1', 'localhost'].includes(u.hostname)) return route.continue();
      return route.abort();
    });
    await page.goto('http://127.0.0.1:5185/CaseTrack/pages/login.html');
    await page.locator('#email').fill(fixture.email);
    await page.locator('#password').fill(fixture.password);
    await page.locator('#loginForm button[type="submit"]').click();
    await page.waitForURL('**/CaseTrack/pages/dashboard.html', { timeout: 30000 });
    await page.evaluate(t => { localStorage.setItem('caseTrackTheme', t); document.body.classList.toggle('light-theme', t === 'light'); document.documentElement.classList.toggle('theme-light', t === 'light'); }, theme);
    await page.reload({ waitUntil:'domcontentloaded' });
    await page.locator('.topbar').waitFor();
    await page.waitForTimeout(1500);
    const measurements = {};
    for (const name of ['baseline', ...Object.keys(configs)]) {
      let style;
      if (name !== 'baseline') style = await page.addStyleTag({ content: css(configs[name]) });
      await page.screenshot({ path:`${dir}/screenshots/${theme}-${name.toLowerCase()}.png` });
      await page.screenshot({ path:`${dir}/screenshots/${theme}-${name.toLowerCase()}-closeup.png`, clip:{ x:0, y:0, width:1366, height:95 }, scale:'device' });
      measurements[name] = await page.locator('.topbar').evaluate(el => { const r=el.getBoundingClientRect(), s=getComputedStyle(el); return { x:r.x,y:r.y,width:r.width,height:r.height,background:s.backgroundImage,boxShadow:s.boxShadow,backdropFilter:s.backdropFilter,borderRadius:s.borderRadius }; });
      if (style) await style.evaluate(el => el.remove());
    }
    await writeFile(`${dir}/${theme}-computed.json`, JSON.stringify(measurements, null, 2));
    await context.close();
  }
} finally { await browser.close(); }
