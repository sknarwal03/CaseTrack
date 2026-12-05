import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { adminSource } from './helpers/admin-users-fixture.mjs';

let html = await readFile('pages/admin-panel.html', 'utf8');
const styles = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)"\s*>/g)].map(m => m[1]);
const css = (await Promise.all(styles.map(file => readFile(resolve('pages', file), 'utf8')))).join('\n');
html = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '').replace(/<link\b[^>]*>/g, '');
const credentials = (await readFile('assets/js/operator-credentials.js','utf8')).replace(/^export /gm, '');
const browser = await chromium.launch({headless:true});
function contrast(a,b) {
  const luminance = value => {
    const rgb = value.match(/\d+/g).slice(0,3).map(Number).map(v=>{ const c=v/255; return c<=0.04045 ? c/12.92 : ((c+0.055)/1.055)**2.4; });
    return 0.2126*rgb[0]+0.7152*rgb[1]+0.0722*rgb[2];
  };
  const [high,low]=[luminance(a),luminance(b)].sort((x,y)=>y-x);
  return (high+0.05)/(low+0.05);
}

async function fixture(width, theme) {
  const context = await browser.newContext({viewport:{width,height:900},serviceWorkers:'block'});
  await context.route('**/*', route => route.request().url()==='https://fixture.invalid/admin' ? route.fulfill({contentType:'text/html',body:html}) : route.abort());
  const page = await context.newPage();
  await page.goto('https://fixture.invalid/admin');
  await page.addStyleTag({content:css});
  await page.evaluate(theme => {
    document.body.classList.toggle('light-theme',theme==='light');
    document.documentElement.classList.toggle('theme-light',theme==='light');
    window.auth = {currentUser:{uid:'acting-admin'}};
    window.getIdToken = async () => 'fixture-token';
    window.functionsEndpoint = name => `https://fixture.invalid/${name}`;
    window.onAuthStateChanged = (_,callback) => {window.startSession=()=>callback(window.auth.currentUser);};
    window.records = [
      {uid:'operator-one',role:'operator',status:'active',policeStationId:'station-one'},
      {uid:'admin-two',role:'admin',status:'active',policeStationId:null}
    ];
    window.transitionRequests=[];
    window.fetch = async (url, options={}) => {
      const path = new URL(url).pathname;
      if (path === '/listUserRoles') return {status:200,ok:true,json:async()=>({users:window.records,nextPageToken:null})};
      if (path === '/policeStations') {
        if (window.delayStations) return new Promise(resolve => { (window.stationResolvers ||= []).push(resolve); });
        return {status:200,ok:true,json:async()=>({stations:[{id:'station-one',name:'Station One'}]})};
      }
      if (path === '/manageUserRole') {
        window.transitionRequests.push(JSON.parse(options.body));
        return new Promise((resolve,reject)=>{window.finishTransition=(status,payload)=>resolve({status,ok:status>=200&&status<300,json:async()=>payload});window.failTransition=()=>reject(new Error('synthetic network loss'));});
      }
      throw Error('Unexpected fixture endpoint');
    };
  },theme);
  await page.addScriptTag({content:credentials});
  await page.addScriptTag({content:adminSource});
  await page.evaluate(()=>window.startSession());
  await page.getByRole('button',{name:'Manage account operator-one'}).waitFor();
  return {page,context};
}
async function open(page, uid='operator-one') {
  await page.getByRole('button',{name:`Manage account ${uid}`}).click();
  await page.locator('#roleManagementDialog').waitFor({state:'visible'});
}
async function submit(page) {
  await page.selectOption('#roleManagementAction','promote');
  await page.fill('#roleManagementReason','Synthetic reason');
  await page.click('#roleManagementSubmit');
  await page.waitForFunction(()=>window.transitionRequests.length > 0);
}
try {
  for (const width of [320,390,768,1024,1366]) for (const theme of ['light','dark']) {
    const {page,context}=await fixture(width,theme);
    await page.getByRole('button',{name:'Manage account operator-one'}).focus();
    await page.evaluate(()=>showOperatorTemporaryCredentials({email:'example.invalid',operatorUid:'sample-uid',temporaryPassword:'placeholder'}));
    const dialog=page.locator('#operatorCredentialsDialog');
    const visual=await dialog.evaluate(el=>{let s=getComputedStyle(el),r=el.getBoundingClientRect();return {bg:s.backgroundColor,color:s.color,left:r.left,right:r.right,top:r.top,bottom:r.bottom,scroll:el.scrollWidth,client:el.clientWidth};});
    assert.equal(visual.bg,theme==='light'?'rgb(255, 255, 255)':'rgb(12, 27, 45)');
    assert.ok(contrast(visual.color,visual.bg)>=4.5);
    assert.ok(visual.left>=0 && visual.right<=width && visual.top>=0 && visual.bottom<=900 && visual.scroll<=visual.client);
    assert.equal(await page.locator('#operatorCredentialsDialog button').last().isVisible(),true);
    await page.keyboard.press('Tab');
    assert.equal(await dialog.evaluate(el=>el.contains(document.activeElement)),true);
    await page.keyboard.press('Escape');
    assert.equal(await dialog.isVisible(),false);
    assert.equal(await page.evaluate(()=>document.activeElement.getAttribute('aria-label')),'Manage account operator-one');
    await page.waitForFunction(()=>document.getElementById('operatorCredentialPassword').value==='');
    await open(page);
    const role=page.locator('#roleManagementDialog');
    const box=await role.boundingBox();
    assert.ok(box.x>=0 && box.x+box.width<=width && box.y>=0 && box.y+box.height<=900);
    assert.equal(await page.locator('#roleManagementCancel').isVisible(),true);
    assert.equal(await page.locator('#roleManagementSubmit').isVisible(),true);
    await page.keyboard.press('Escape');
    assert.equal(await role.isVisible(),false);
    assert.equal(await page.evaluate(()=>document.activeElement.getAttribute('aria-label')),'Manage account operator-one');
    await open(page); await page.click('#roleManagementCancel');
    assert.equal(await role.isVisible(),false);
    await context.close();
  }
  const {page,context}=await fixture(1366,'dark');
  await open(page);
  await page.click('#roleManagementSubmit');
  assert.match(await page.locator('#roleManagementStatus').textContent(),/Choose an action/);
  assert.equal(await page.evaluate(()=>window.transitionRequests.length),0);
  await submit(page);
  assert.equal(await page.locator('#roleManagementCancel').isDisabled(),true);
  assert.equal(await page.locator('#roleManagementSubmit').isDisabled(),true);
  assert.equal(await page.locator('#roleManagementAction').isDisabled(),true);
  assert.equal(await page.evaluate(()=>document.activeElement.id),'roleManagementStatus');
  await page.keyboard.press('Escape');
  await page.mouse.click(2,2);
  await page.locator('#roleManagementCancel').evaluate(el=>el.dispatchEvent(new MouseEvent('click',{bubbles:true})));
  await page.locator('#roleManagementForm').evaluate(el=>el.requestSubmit());
  await page.getByRole('button',{name:'Manage account admin-two'}).evaluate(el=>el.click());
  assert.equal(await page.locator('#roleManagementDialog').isVisible(),true);
  assert.match(await page.locator('#roleManagementTarget').textContent(),/operator-one/);
  assert.equal(await page.evaluate(()=>window.transitionRequests.length),1);
  await page.evaluate(()=>window.finishTransition(403,{error:'Admin authorization required.'}));
  await page.getByText('Admin authorization required.').waitFor();
  assert.equal(await page.locator('#roleManagementSubmit').isEnabled(),true);
  assert.equal(await page.evaluate(()=>document.activeElement.id),'roleManagementSubmit');
  await page.click('#roleManagementSubmit');
  await page.waitForFunction(()=>window.transitionRequests.length===2);
  assert.equal(await page.evaluate(()=>window.transitionRequests[0].requestId===window.transitionRequests[1].requestId),true);
  await page.evaluate(()=>window.failTransition());
  await page.getByText(/outcome is unknown/).waitFor();
  await page.click('#roleManagementSubmit');
  await page.waitForFunction(()=>window.transitionRequests.length===3);
  await page.evaluate(()=>window.finishTransition(500,{}));
  await page.getByText(/outcome is unknown/).waitFor();
  await page.click('#roleManagementSubmit');
  await page.waitForFunction(()=>window.transitionRequests.length===4);
  await page.evaluate(()=>window.finishTransition(200,{user:{uid:'operator-one',role:'admin',status:'active',policeStationId:null}}));
  await page.locator('#roleManagementDialog').waitFor({state:'hidden'});
  assert.equal(await page.evaluate(()=>document.activeElement.id),'adminUsersRefresh');
  await page.getByRole('button',{name:'Manage account admin-two'}).waitFor();
  await open(page,'admin-two');
  assert.match(await page.locator('#roleManagementTarget').textContent(),/admin-two/);
  assert.equal(await page.locator('#roleManagementAction').inputValue(),'');
  assert.equal(await page.locator('#roleManagementReason').inputValue(),'');
  await page.selectOption('#roleManagementAction','demote');
  assert.equal(await page.locator('#roleManagementStation').inputValue(),'');
  assert.equal(await page.locator('#roleManagementStation option').count(),2);
  await page.fill('#roleManagementReason','Synthetic reason');
  await page.click('#roleManagementSubmit');
  assert.match(await page.locator('#roleManagementStatus').textContent(),/select a station/i);
  assert.equal(await page.evaluate(()=>window.transitionRequests.length),4);
  await page.locator('#roleManagementAction').focus();
  await page.keyboard.press('Tab');
  assert.equal(await page.locator('#roleManagementDialog').evaluate(el=>el.contains(document.activeElement)),true);
  await context.close();
  const delayed = await fixture(1366,'dark');
  await delayed.page.evaluate(()=>window.delayStations=true);
  await open(delayed.page,'admin-two');
  await delayed.page.waitForFunction(()=>window.stationResolvers?.length===1);
  await delayed.page.keyboard.press('Escape');
  await open(delayed.page,'admin-two');
  await delayed.page.waitForFunction(()=>window.stationResolvers?.length===2);
  await delayed.page.evaluate(()=>window.stationResolvers[0]({status:200,ok:true,json:async()=>({stations:[{id:'stale',name:'Stale Station'}]})}));
  await delayed.page.waitForTimeout(50);
  assert.equal(await delayed.page.locator('#roleManagementStation option').count(),1);
  await delayed.page.evaluate(()=>window.stationResolvers[1]({status:200,ok:true,json:async()=>({stations:[{id:'fresh',name:'Fresh Station'}]})}));
  await delayed.page.waitForFunction(()=>document.querySelector('#roleManagementStation option[value="fresh"]'));
  assert.equal(await delayed.page.locator('#roleManagementStation option[value="stale"]').count(),0);
  await delayed.context.close();
  console.log('PASS Admin dialog browser fixture: 10 viewport/theme combinations and role request state, authorization feedback, focus and retry checks.');
} finally { await browser.close(); }
