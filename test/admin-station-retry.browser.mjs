import { chromium } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';

let html=await readFile('pages/admin-panel.html','utf8');
const files=[...html.matchAll(/<link rel="stylesheet" href="([^"]+)"\s*>/g)].map(m=>m[1]);
const css=(await Promise.all(files.map(file=>readFile(resolve('pages',file),'utf8')))).join('\n');
html=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,'').replace(/<link\b[^>]*>/g,'');
const sources=await Promise.all(['assets/js/admin-panel.js','assets/js/operator-management.js','assets/js/police-station-master.js'].map(async file=>(await readFile(file,'utf8')).replace(/^import .*;\s*$/gm,'')));
const browser=await chromium.launch({headless:true});
async function fixture({width=1366,theme='dark',fail=true,empty=false}={}) {
  const context=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block'});
  await context.route('**/*',route=>route.request().url()==='https://fixture.invalid/admin'?route.fulfill({contentType:'text/html',body:html}):route.abort());
  const page=await context.newPage();
  await page.goto('https://fixture.invalid/admin'); await page.addStyleTag({content:css});
  await page.evaluate(({theme,fail,empty})=>{
    document.body.classList.toggle('light-theme',theme==='light'); document.documentElement.classList.toggle('theme-light',theme==='light');
    window.auth={currentUser:{uid:'admin'}};window.getIdToken=async()=> 'synthetic-token';window.functionsEndpoint=name=>`https://fixture.invalid/${name}`;
    window.showOperatorTemporaryCredentials=()=>{};window.clearOperatorTemporaryCredentials=()=>{};
    window.callbacks=[];window.onAuthStateChanged=(_,callback)=>window.callbacks.push(callback);
    window.fail=fail;window.requests=[];window.posts=0;window.stations=empty?[]:[{id:'station-one',name:'Station One',createdAt:null}];
    window.fetch=async(url,options={})=>{
      const path=new URL(url).pathname;
      if(path==='/listUserRoles')return {ok:true,status:200,json:async()=>({users:[{uid:'admin-two',role:'admin',status:'active',policeStationId:null}],nextPageToken:null})};
      if(path==='/policeStations' && options.method==='POST'){window.posts++;const station={id:'station-two',name:'Station Two',createdAt:null};window.stations.push(station);window.fail=true;return {ok:true,status:201,json:async()=>({station})};}
      if(path==='/policeStations'){
        window.requests.push(options.method?'get':'operator');
        if(window.hold)return new Promise(resolve=>{(window.pending ||= []).push(resolve);});
        if(window.fail)return {ok:false,status:window.deny?403:503,json:async()=>({})};
        return {ok:true,status:200,json:async()=>({stations:structuredClone(window.stations)})};
      }
      throw Error('Unexpected fixture endpoint');
    };
  },{theme,fail,empty});
  for(const source of sources)await page.addScriptTag({content:`(()=>{${source}\n})();`});
  await page.evaluate(()=>window.callbacks.forEach(callback=>callback(window.auth.currentUser)));
  await page.getByRole('button',{name:'Manage account admin-two'}).waitFor();
  await page.waitForFunction(()=>window.requests.length>=2 && !document.getElementById('policeStationSave').disabled);
  return {page,context};
}
try {
  const f=await fixture();
  assert.match(await f.page.locator('#operatorStatus').textContent(),/could not be loaded/);
  assert.match(await f.page.locator('#policeStationStatus').textContent(),/unavailable/i);
  await f.page.getByRole('button',{name:'Manage account admin-two'}).click();
  await f.page.waitForFunction(()=>document.getElementById('roleManagementStatus').textContent.includes('could not be loaded'));
  if(process.argv.includes('--reproduce')) {
    assert.equal(await f.page.locator('#operatorStationRetry,#policeStationRetry,#roleStationRetry').count(),0);
    console.log('Reproduced: failed station reads have no in-place retry in Operator or Station Master; role retry requires reopening.');
  } else {
    assert.equal(await f.page.locator('#roleStationRetry').isVisible(),true);
    await f.page.evaluate(()=>window.fail=false);
    await f.page.click('#roleStationRetry');
    await f.page.waitForFunction(()=>document.querySelector('#roleManagementStation option[value="station-one"]'));
    assert.equal(await f.page.locator('#roleStationRetry').isVisible(),false);
    assert.equal(await f.page.evaluate(()=>document.activeElement.id),'roleManagementAction');
    await f.page.keyboard.press('Escape');
    assert.equal(await f.page.locator('#operatorStationRetry').isVisible(),true);
    assert.equal(await f.page.locator('#policeStationRetry').isVisible(),true);
    await f.page.evaluate(()=>{window.hold=true;});
    await f.page.click('#operatorStationRetry');
    await f.page.waitForFunction(()=>window.pending?.length===1);
    assert.equal(await f.page.locator('#operatorStationRetry').isDisabled(),true);
    assert.match(await f.page.locator('#operatorStatus').textContent(),/Loading police stations/);
    const before=await f.page.evaluate(()=>window.requests.length);
    await f.page.locator('#operatorStationRetry').evaluate(el=>el.dispatchEvent(new MouseEvent('click',{bubbles:true})));
    assert.equal(await f.page.evaluate(()=>window.requests.length),before);
    await f.page.evaluate(()=>{window.hold=false;window.pending[0]({ok:true,status:200,json:async()=>({stations:structuredClone(window.stations)})});});
    await f.page.waitForFunction(()=>document.querySelector('#operatorPoliceStation option[value="station-one"]'));
    assert.equal(await f.page.evaluate(()=>document.activeElement.id),'operatorPoliceStation');
    await f.page.click('#policeStationRetry');
    await f.page.waitForFunction(()=>document.getElementById('policeStationStatus').textContent==='1 police station.');
    assert.equal(await f.page.locator('#policeStationRetry').isVisible(),false);
    assert.equal(await f.page.evaluate(()=>document.activeElement.id),'policeStationStatus');
    assert.equal(await f.page.evaluate(()=>window.posts),0);
  }
  await f.context.close();
  if(!process.argv.includes('--reproduce')) {
    const empty=await fixture({fail:false,empty:true});
    assert.match(await empty.page.locator('#operatorStatus').textContent(),/Create a police station/);
    assert.match(await empty.page.locator('#policeStationTableBody').textContent(),/No police stations/);
    await empty.page.getByRole('button',{name:'Manage account admin-two'}).click();
    await empty.page.waitForFunction(()=>document.getElementById('roleManagementStatus').textContent==='No police stations available.');
    assert.equal(await empty.page.locator('#roleStationRetry').isVisible(),false);
    await empty.context.close();

    const repeat=await fixture();
    for(let i=0;i<2;i++) {
      await repeat.page.click('#operatorStationRetry');
      await repeat.page.waitForFunction(()=>!document.getElementById('operatorStationRetry').disabled);
      assert.equal(await repeat.page.locator('#operatorStationRetry').isVisible(),true);
    }
    const count=await repeat.page.evaluate(()=>window.requests.length);
    await repeat.page.waitForTimeout(100);
    assert.equal(await repeat.page.evaluate(()=>window.requests.length),count);
    await repeat.page.evaluate(()=>{window.deny=true;});
    await repeat.page.click('#operatorStationRetry');
    await repeat.page.waitForFunction(()=>document.getElementById('operatorStatus').textContent.includes('active admin'));
    assert.equal(await repeat.page.locator('#operatorCreate').isDisabled(),true);
    await repeat.context.close();

    const master=await fixture();
    await master.page.evaluate(()=>{window.hold=true;});
    await master.page.click('#policeStationRetry');
    await master.page.waitForFunction(()=>window.pending?.length===1);
    assert.equal(await master.page.locator('#policeStationRetry').isDisabled(),true);
    assert.match(await master.page.locator('#policeStationStatus').textContent(),/Loading police stations/);
    const masterCount=await master.page.evaluate(()=>window.requests.length);
    await master.page.locator('#policeStationRetry').evaluate(el=>el.dispatchEvent(new MouseEvent('click',{bubbles:true})));
    assert.equal(await master.page.evaluate(()=>window.requests.length),masterCount);
    await master.page.evaluate(()=>{window.hold=false;window.pending[0]({ok:true,status:200,json:async()=>({stations:structuredClone(window.stations)})});});
    await master.page.waitForFunction(()=>document.getElementById('policeStationStatus').textContent==='1 police station.');
    await master.context.close();

    const stale=await fixture({fail:false});
    await stale.page.selectOption('#operatorPoliceStation','station-one');
    await stale.page.evaluate(()=>{window.fail=true;window.dispatchEvent(new CustomEvent('caseTrackPoliceStationsChanged'));});
    await stale.page.waitForFunction(()=>document.getElementById('operatorStatus').textContent.includes('out of date'));
    assert.equal(await stale.page.locator('#operatorPoliceStation').inputValue(),'station-one');
    assert.equal(await stale.page.locator('#operatorCreate').isDisabled(),true);
    await stale.page.evaluate(()=>{window.fail=false;});
    await stale.page.click('#operatorStationRetry');
    await stale.page.waitForFunction(()=>!document.getElementById('operatorCreate').disabled);
    assert.equal(await stale.page.locator('#operatorPoliceStation').inputValue(),'station-one');
    await stale.page.fill('#policeStationName','Station Two');await stale.page.click('#policeStationSave');
    await stale.page.getByText(/Created Station Two, but the station list could not be refreshed/).waitFor();
    await stale.page.evaluate(()=>{window.fail=false;});
    await stale.page.click('#policeStationRetry');
    await stale.page.waitForFunction(()=>document.getElementById('policeStationStatus').textContent==='2 police stations.');
    assert.equal(await stale.page.evaluate(()=>window.posts),1);
    await stale.context.close();

    const role=await fixture({fail:false});
    await role.page.getByRole('button',{name:'Manage account admin-two'}).click();
    await role.page.waitForFunction(()=>document.querySelector('#roleManagementStation option[value="station-one"]'));
    await role.page.selectOption('#roleManagementAction','demote');
    await role.page.selectOption('#roleManagementStation','station-one');
    await role.page.evaluate(()=>{window.fail=true;window.dispatchEvent(new CustomEvent('caseTrackPoliceStationsChanged'));});
    await role.page.waitForFunction(()=>!document.getElementById('roleStationRetry').hidden);
    assert.match(await role.page.locator('#roleManagementStatus').textContent(),/out of date/);
    await role.page.evaluate(()=>{window.hold=true;});
    await role.page.click('#roleStationRetry');
    await role.page.waitForFunction(()=>window.pending?.length===1);
    assert.equal(await role.page.locator('#roleStationRetry').isDisabled(),true);
    assert.match(await role.page.locator('#roleManagementStatus').textContent(),/Loading police stations/);
    const roleCount=await role.page.evaluate(()=>window.requests.length);
    await role.page.locator('#roleStationRetry').evaluate(el=>el.dispatchEvent(new MouseEvent('click',{bubbles:true})));
    assert.equal(await role.page.evaluate(()=>window.requests.length),roleCount);
    await role.page.evaluate(()=>{window.hold=false;window.fail=false;window.pending[0]({ok:true,status:200,json:async()=>({stations:structuredClone(window.stations)})});});
    await role.page.waitForFunction(()=>document.getElementById('roleStationRetry').hidden);
    assert.equal(await role.page.locator('#roleManagementStation').inputValue(),'station-one');
    await role.context.close();

    for(const width of [390,768,1366])for(const theme of ['light','dark']) {
      const v=await fixture({width,theme});
      for(const id of ['operatorStationRetry','policeStationRetry']) {
        const control=v.page.locator(`#${id}`);assert.equal(await control.isVisible(),true);
        await control.focus();assert.equal(await control.evaluate(el=>document.activeElement===el),true);
        const box=await control.boundingBox();assert.ok(box && box.x>=0 && box.x+box.width<=width);
      }
      assert.match(await v.page.locator('#operatorStatus').textContent(),/could not be loaded/);
      assert.match(await v.page.locator('#policeStationStatus').textContent(),/unavailable/i);
      if(process.env.STR_CAPTURE) await v.page.screenshot({path:`${process.env.STR_CAPTURE}/${width}-${theme}-panels.png`,fullPage:true});
      await v.page.getByRole('button',{name:'Manage account admin-two'}).click();
      await v.page.waitForFunction(()=>!document.getElementById('roleStationRetry').hidden);
      const roleRetry=v.page.locator('#roleStationRetry');await roleRetry.focus();
      assert.equal(await roleRetry.evaluate(el=>document.activeElement===el),true);
      const box=await roleRetry.boundingBox();assert.ok(box && box.x>=0 && box.x+box.width<=width);
      assert.equal(await v.page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      if(process.env.STR_CAPTURE) await v.page.screenshot({path:`${process.env.STR_CAPTURE}/${width}-${theme}-role.png`});
      await v.context.close();
    }
    console.log('PASS station retry browser fixture: failure, recovery, duplicate retry, empty state, authorization feedback and six viewport/theme combinations.');
  }
} finally {await browser.close();}
