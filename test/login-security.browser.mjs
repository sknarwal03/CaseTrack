import { chromium } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';

// Isolated browser fixture: no Firebase or production requests; all credentials are synthetic.
const html = await readFile('pages/login.html', 'utf8');
const login = (await readFile('assets/js/login.js', 'utf8')).replace(/^import .*;\s*$/gm, '');
const baselineHtml = execFileSync('git', ['show', 'HEAD:pages/login.html'], {encoding:'utf8'});
const baselineLogin = execFileSync('git', ['show', 'HEAD:assets/js/login.js'], {encoding:'utf8'}).replace(/^import .*;\s*$/gm, '');
const browser = await chromium.launch({ headless: true });
const origin = 'http://casetrack.test';
const password = randomUUID();
let checks = 0;
async function fixture({ js = true, mode = 'admin', width = 390, theme = 'dark', baseline = false } = {}) {
  const context = await browser.newContext({ javaScriptEnabled: js, viewport: { width, height: 900 }, serviceWorkers: 'block' });
  await context.addInitScript(({ theme }) => { localStorage.setItem('caseTrackTheme', theme); }, { theme });
  const page = await context.newPage();
  page.on('pageerror', error => { if (mode !== 'init-fail') console.error('Fixture script error:', error.message); });
  let leaked = false;
  await page.route('**/*', async route => {
    const req = route.request();
    const url = new URL(req.url());
    if (req.url().includes(password) || (req.postData() || '').includes(password)) leaked = true;
    if (url.origin !== origin) return route.abort();
    if (url.pathname.endsWith('/login.js')) {
      if (mode === 'load-fail') return route.abort();
      const stub = `
        ${mode === 'init-fail' ? 'throw new Error("synthetic initialization failure");' : ''}
        const auth = {};
        window.loginCalls = 0;
        const signInWithEmailAndPassword = async () => {
          window.loginCalls++;
          ${mode === 'duplicate' ? 'await new Promise(resolve => setTimeout(resolve, 200));' : ''}
          ${mode === 'submitting' ? 'await new Promise(() => {});' : ''}
          ${mode === 'invalid' ? 'throw {code:"auth/invalid-credential"};' : ''}
          ${mode === 'unavailable' ? 'throw {code:"auth/network-request-failed"};' : ''}
          return {user:{}};
        };
        const signOut = async () => {};
        const getIdToken = async () => 'synthetic-token';
        const functionsEndpoint = () => '/access';
        const fetch = async () => ({ok:true, json:async () => (${JSON.stringify(mode === 'gate' ? {mustChangePassword:true} : mode === 'operator' ? {role:'operator', policeStationId:'station-1'} : mode === 'ineligible' ? {role:'operator'} : {role:'admin'})})});
      `;
      return route.fulfill({ contentType: 'application/javascript', body: stub + (baseline ? baselineLogin : login) });
    }
    if (url.pathname.endsWith('/pwa.js')) return route.fulfill({ contentType: 'application/javascript', body: '' });
    if (url.pathname.endsWith('/login.html')) return route.fulfill({ contentType: 'text/html', body: baseline ? baselineHtml : html });
    if (url.pathname.endsWith('.css')) {
      const file = url.pathname.split('/').pop();
      return route.fulfill({ contentType:'text/css', body:await readFile(`assets/css/${file}`, 'utf8') });
    }
    if (/\.(svg|webp|png|ttf)$/.test(url.pathname)) {
      try {
        const file = decodeURIComponent(url.pathname).replace(/^\//, '');
        let body;
        try { body = await readFile(file); } catch { body = await readFile(`public/${file}`); }
        const type = file.endsWith('.svg') ? 'image/svg+xml' : file.endsWith('.webp') ? 'image/webp' : file.endsWith('.png') ? 'image/png' : 'font/ttf';
        return await route.fulfill({ body, contentType: type });
      } catch { return route.abort(); }
    }
    return route.fulfill({ contentType:'text/html', body:'<!doctype html><title>Fixture destination</title>' });
  });
  await page.goto(`${origin}/pages/login.html`);
  return { page, context, leaked: () => leaked };
}
try {
  for (const mode of ['admin', 'operator', 'gate', 'ineligible']) {
    const f = await fixture({mode});
    await f.page.locator('#email').fill('sample@example.invalid');
    await f.page.locator('#password').fill(password);
    await f.page.locator('.login-btn').click();
    if (mode === 'ineligible') await f.page.getByText('This account does not have an active Admin or assigned Operator role.').waitFor();
    else await f.page.waitForURL(`**/${mode === 'admin' ? 'admin-panel' : mode === 'gate' ? 'password-change' : 'dashboard'}.html`);
    assert.equal(f.leaked(), false); checks++; await f.context.close();
  }
  for (const mode of ['invalid', 'unavailable', 'duplicate']) {
    const f = await fixture({mode});
    await f.page.locator('#email').fill('sample@example.invalid');
    await f.page.locator('#password').fill(password);
    if (mode === 'duplicate') await f.page.locator('#loginForm').evaluate(form => { form.requestSubmit(); form.requestSubmit(); });
    else await f.page.locator('.login-btn').click();
    if (mode === 'duplicate') { assert.equal(await f.page.evaluate(() => window.loginCalls), 1); await f.page.waitForURL('**/admin-panel.html'); }
    else await f.page.getByText(mode === 'invalid' ? 'Invalid email or password.' : 'Authentication failed. Please check your credentials.').waitFor();
    if (mode !== 'duplicate') assert.equal(await f.page.evaluate(() => window.loginCalls), 1);
    assert.equal(f.leaked(), false); checks++; await f.context.close();
  }
  for (const opts of [{js:false}, {mode:'load-fail'}, {mode:'init-fail'}]) {
    const f = await fixture(opts);
    assert.equal(await f.page.locator('#email').isDisabled(), true);
    assert.equal(await f.page.locator('#password').isDisabled(), true);
    assert.equal(await f.page.locator('.login-btn').isDisabled(), true);
    // Exercise both keyboard and click even though controls are disabled.
    await f.page.locator('body').press('Enter');
    await f.page.locator('.login-btn').click({force:true});
    assert.equal(new URL(f.page.url()).search, '');
    assert.equal(f.leaked(), false);
    assert.match(await f.page.locator('#loginError').textContent(), /unavailable/i);
    // Even a forced native submission cannot serialize the unnamed credentials.
    await f.page.evaluate(secret => {
      document.querySelector('#email').value = 'sample@example.invalid';
      document.querySelector('#password').value = secret;
      document.querySelector('#loginForm').submit();
    }, password);
    await f.page.waitForURL('**/login.html?remember=on');
    assert.equal(f.leaked(), false);
    checks++; await f.context.close();
  }
  for (const width of [320,390,768,1024,1366]) for (const theme of ['light','dark']) {
    const f=await fixture({width,theme}); const link=f.page.getByRole('link',{name:'Forgot your password?'}); await link.focus(); await f.page.keyboard.press('Enter');
    assert.equal(await f.page.locator('#loginError').innerText(),'Forgot your password? Password recovery is currently unavailable. Contact your office administrator for assistance.');
    assert.equal(await f.page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true); await f.context.close(); checks++;
  }
  for (const width of [390,768,1366]) for (const theme of ['light','dark']) {
    let baselinePixels;
    for (const state of ['baseline', 'disabled', 'ready', 'submitting']) {
      const f = await fixture({width, theme, baseline:state === 'baseline', mode:state === 'disabled' ? 'load-fail' : state === 'submitting' ? 'submitting' : 'admin'});
      if (state === 'disabled') await f.page.evaluate(t => document.body.classList.toggle('light-theme', t === 'light'), theme);
      const button = f.page.locator('.login-btn');
      if (state === 'submitting') {
        await f.page.locator('#email').fill('sample@example.invalid');
        await f.page.locator('#password').fill(password);
        await button.click();
        assert.equal(await button.textContent(), 'Authenticating...');
        await f.page.locator('#email').evaluate(el => { el.value = ''; });
        await f.page.locator('#password').evaluate(el => { el.value = ''; });
      } else assert.equal(await button.textContent(), 'Sign In');
      assert.equal(await button.isDisabled(), state === 'disabled' || state === 'submitting');
      assert.equal(await f.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      const style = await button.evaluate(el => { const s=getComputedStyle(el); return {color:s.color, fill:s.webkitTextFillColor, opacity:s.opacity, background:s.backgroundImage}; });
      assert.equal(style.color, 'rgb(8, 37, 29)');
      assert.equal(style.fill, 'rgb(8, 37, 29)');
      assert.equal(style.opacity, '1');
      assert.match(style.background, /133, 217, 193/);
      const box = await button.boundingBox();
      const shot = await f.page.screenshot(process.env.MIN01_CAPTURE ? {path:`${process.env.MIN01_CAPTURE}/${width}-${theme}-${state}.png`} : {});
      const pixels = await f.page.evaluate(async ({bytes, box}) => {
        const img = new Image(); img.src = `data:image/png;base64,${bytes}`; await img.decode();
        const canvas = document.createElement('canvas'); canvas.width = img.width; canvas.height = img.height;
        const ctx = canvas.getContext('2d'); ctx.drawImage(img,0,0);
        return Array.from(ctx.getImageData(Math.round(box.x + box.width / 2 - 50), Math.round(box.y + box.height / 2 - 10),100,20).data);
      }, {bytes:shot.toString('base64'), box});
      const darkPixels = pixels.filter((_, i) => i % 4 === 0 && pixels[i] < 60 && pixels[i+1] < 80 && pixels[i+2] < 80).length;
      assert.ok(darkPixels > 20, `button label has no visible dark pixels: ${width}/${theme}/${state}`);
      if (state === 'baseline') baselinePixels = pixels;
      if (state === 'ready' || state === 'disabled') assert.deepEqual(pixels, baselinePixels, `button label pixels differ from baseline: ${width}/${theme}/${state}`);
      checks++; await f.context.close();
    }
  }
  console.log(`Login browser fixture: ${checks} checks passed (stubbed authentication; no production calls).`);
} finally { await browser.close(); }
