import { chromium } from '@playwright/test';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import setup from '../../../e2e/playwright/global-setup.js';
const dir='docs/ui-ux-audit/dashboard-glass-review';
await mkdir(dir,{recursive:true});
await setup();
const {email,password}=JSON.parse(await readFile('test-results/e2e-fixture.json','utf8'));
const browser=await chromium.launch({headless:true});
try {
 for (const theme of ['light','dark']) {
  const context=await browser.newContext({viewport:{width:1366,height:768}});
  const page=await context.newPage();
  await page.route('**/*',route=>{const u=new URL(route.request().url()); if(u.pathname.endsWith('/listUserRoles')) return route.fulfill({status:403,contentType:'application/json',body:'{}'}); if(u.pathname.includes('__casetrack_test_functions_disabled__'))return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({role:'operator',status:'active',policeStationId:'e2e-synthetic-station',policeStationName:'Synthetic Test Station',mustChangePassword:false})}); return ['127.0.0.1','localhost'].includes(u.hostname)?route.continue():route.abort();});
  await page.goto('http://127.0.0.1:5185/CaseTrack/pages/login.html');
  await page.locator('#email').fill(email); await page.locator('#password').fill(password); await page.locator('#loginForm button[type="submit"]').click();
  await page.waitForURL('**/CaseTrack/pages/dashboard.html',{timeout:30000});
  await page.evaluate(t=>localStorage.setItem('caseTrackTheme',t),theme); await page.reload({waitUntil:'domcontentloaded'}); await page.locator('.dashboard-kpi-card').first().waitFor(); await page.waitForTimeout(1000);
  for(const width of [1366,390]) { await page.setViewportSize({width,height:768}); await page.screenshot({path:`${dir}/${theme}-${width}.png`,fullPage:true}); }
  await page.setViewportSize({width:1366,height:768});
  await page.locator('#notificationToggle').click(); await page.screenshot({path:`${dir}/${theme}-notifications.png`}); await page.locator('#notificationToggle').click();
  await page.locator('.profile-trigger').click(); await page.screenshot({path:`${dir}/${theme}-profile.png`}); await page.keyboard.press('Escape');
  await page.locator('[data-kpi-card="total"]').click(); await page.screenshot({path:`${dir}/${theme}-kpi.png`}); await page.locator('[data-kpi-close]').click();
  const state=await page.evaluate(()=>({viewport:innerWidth,documentWidth:document.documentElement.scrollWidth,bodyWidth:document.body.scrollWidth,theme:document.body.className,panels:[...document.querySelectorAll('.dashboard-kpi-card,.panel,.dashboard-hero')].map(el=>({name:el.id||el.className,background:getComputedStyle(el).backgroundImage,rect:el.getBoundingClientRect().toJSON()}))}));
  await writeFile(`${dir}/${theme}-measurements.json`,JSON.stringify(state,null,2));
  await context.close();
 }
} finally {await browser.close();}
