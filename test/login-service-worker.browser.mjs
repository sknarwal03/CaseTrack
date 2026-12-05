import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';

const worker=await readFile('public/sw.js','utf8');
assert.match(worker,/const CACHE_VERSION = "casetrack-shell-v11"/);
const oldWorker=worker.replace('casetrack-shell-v11','casetrack-shell-v10');
const paths={
 '/CaseTrack/pages/login.html':'pages/login.html',
 '/CaseTrack/pages/admin-panel.html':'pages/admin-panel.html',
 '/CaseTrack/assets/js/login.js':'assets/js/login.js',
 '/CaseTrack/assets/js/admin-panel.js':'assets/js/admin-panel.js',
 '/CaseTrack/assets/css/operator-management.css':'assets/css/operator-management.css',
 '/CaseTrack/assets/css/login.css':'assets/css/login.css'
};
const actual=Object.fromEntries(await Promise.all(Object.entries(paths).map(async ([url,path])=>[url,await readFile(path,'utf8')])));
const strip=html=>html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'');
let phase='old';
const server=createServer((req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;res.setHeader('Cache-Control','no-store');
 if(path==='/CaseTrack/sw.js'){res.setHeader('Content-Type','application/javascript');return res.end(phase==='old'?oldWorker:worker);}
 if(paths[path]){res.setHeader('Content-Type',path.endsWith('.html')?'text/html':path.endsWith('.css')?'text/css':'application/javascript');let body=actual[path];if(path.endsWith('.html'))body=strip(body);else if(phase==='old')body='/* old synthetic cached asset */';return res.end(body);}
 if(path.startsWith('/CaseTrack/')){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><title>fixture</title>');}res.writeHead(404).end();
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}`;
const browser=await chromium.launch({headless:true}),context=await browser.newContext();
try {
 const page=await context.newPage();await page.goto(base+'/CaseTrack/');await page.evaluate(async()=>{await navigator.serviceWorker.register('/CaseTrack/sw.js',{scope:'/CaseTrack/'});await navigator.serviceWorker.ready;});await page.reload();
 for(const url of Object.keys(paths).filter(u=>u.includes('/assets/')))assert.match(await page.evaluate(async u=>(await fetch(u)).text(),url),/old synthetic/);
 assert.deepEqual(await page.evaluate(()=>caches.keys()),['casetrack-shell-v10']);
 phase='new';await page.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration('/CaseTrack/');await r.update();});
 await page.waitForFunction(async()=>{const k=await caches.keys();return k.includes('casetrack-shell-v11')&&!k.includes('casetrack-shell-v10');});
 await page.goto(base+'/CaseTrack/pages/login.html');assert.equal(await page.locator('#password').getAttribute('name'),null);assert.equal(await page.locator('#password').isDisabled(),true);
 const storedSecret='Synthetic-cache-check-only'; await page.locator('#password').evaluate((el,v)=>{el.value=v;},storedSecret);
 const cachedBodies=await page.evaluate(async()=>{const cache=await caches.open('casetrack-shell-v11');return Promise.all((await cache.keys()).map(async req=>await (await cache.match(req)).text()));});assert.ok(cachedBodies.every(body=>!body.includes(storedSecret)));
 for(const url of Object.keys(paths).filter(u=>u.includes('/assets/')))assert.equal(await page.evaluate(async u=>(await fetch(u)).text(),url),actual[url]);
 await page.goto(base+'/CaseTrack/pages/admin-panel.html');assert.match(await page.locator('#adminResetUnavailable').innerText(),/currently unavailable/);
 const cache=await page.evaluate(async()=>{const c=await caches.open('casetrack-shell-v11');return (await c.keys()).map(r=>new URL(r.url).pathname);});assert.ok(!cache.includes('/CaseTrack/pages/admin-panel.html'));
 await context.setOffline(true);await page.goto(base+'/CaseTrack/pages/login.html');assert.equal(await page.locator('#password').getAttribute('name'),null);assert.equal(await page.locator('#password').isDisabled(),true);
 for(const url of Object.keys(paths).filter(u=>u.includes('/assets/')))assert.equal(await page.evaluate(async u=>(await fetch(u)).text(),url),actual[url]);
 const offlineAdmin=await page.evaluate(async()=>{try{await fetch('/CaseTrack/pages/admin-panel.html');return 'loaded';}catch{return 'unavailable';}});assert.equal(offlineAdmin,'unavailable');
 console.log('PASS real browser v10→v11 upgrade, obsolete cache removal, current login/Admin HTML and JS/CSS, offline login/assets and uncached Admin page.');
} finally {await context.close();await browser.close();await new Promise(r=>server.close(r));}
