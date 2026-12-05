'use strict';
const assert = require('node:assert/strict');
const http = require('node:http');
const { randomUUID } = require('node:crypto');
if (!/^demo-/.test(process.env.GCLOUD_PROJECT || '') || !/^127\.0\.0\.1:\d+$/.test(process.env.FIREBASE_AUTH_EMULATOR_HOST || '')) throw Error('Loopback demo Auth Emulator required');
(async () => {
  const functionRequire = require('node:module').createRequire(require('node:path').resolve('functions/package.json'));
  const { initializeApp, deleteApp } = functionRequire('firebase-admin/app');
  const { getAuth } = functionRequire('firebase-admin/auth');
  const { chromium } = await import('@playwright/test');
  const { createServer } = await import('vite');
  const app = initializeApp({ projectId: process.env.GCLOUD_PROJECT });
  const auth = getAuth(app);
  const email = `min01-${randomUUID()}@example.invalid`;
  const password = `Synthetic-${randomUUID()}!`;
  await auth.createUser({ email, password });
  const vite = await createServer({ configFile:false, root:process.cwd(), base:'/CaseTrack/', plugins:[{
    name:'min01-emulator', enforce:'pre',
    resolveId(id) { if (id === '@config/firebase-config.js') return '\0min01-config'; if (id.replaceAll('\\','/').endsWith('/firebase-functions.js')) return '\0min01-functions'; },
    load(id) {
      if (id === '\0min01-config') return `import {initializeApp} from 'firebase/app'; import {getAuth,connectAuthEmulator} from 'firebase/auth'; const app=initializeApp({apiKey:'emulator-only',projectId:${JSON.stringify(process.env.GCLOUD_PROJECT)}}); const auth=getAuth(app); connectAuthEmulator(auth,'http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}',{disableWarnings:true}); export {auth};`;
      if (id === '\0min01-functions') return "export const functionsEndpoint=()=>'/test-access';";
    }
  }], server:{middlewareMode:true,hmr:false} });
  const server = http.createServer((req,res) => {
    if (req.url === '/test-access') { res.writeHead(200,{'Content-Type':'application/json'}); return res.end('{"role":"admin"}'); }
    return vite.middlewares(req,res);
  });
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({headless:true});
  try {
    const page = await browser.newPage({serviceWorkers:'block'});
    await page.route('**/*', route => { const u=new URL(route.request().url()); return u.origin===base || (u.hostname==='127.0.0.1' && u.port===process.env.FIREBASE_AUTH_EMULATOR_HOST.split(':')[1]) ? route.continue() : route.abort(); });
    await page.goto(`${base}/CaseTrack/pages/login.html`);
    await page.locator('#email').fill(email);
    await page.locator('#password').fill(password);
    await page.locator('.login-btn').click();
    await page.waitForURL('**/pages/admin-panel.html');
    assert.equal(new URL(page.url()).search, '');
    console.log('PASS real Firebase Auth Emulator login and Admin redirect (access response fixture).');
  } finally { await browser.close(); await vite.close(); await new Promise(resolve => server.close(resolve)); await deleteApp(app); }
})().catch(error => { console.error('Auth Emulator login failed:', error.name); process.exitCode=1; });
