import { chromium } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';

let html=await readFile('pages/admin-panel.html','utf8');
const styles=[...html.matchAll(/<link rel="stylesheet" href="([^"]+)"\s*>/g)].map(m=>m[1]);
const css=(await Promise.all(styles.map(path=>readFile(resolve('pages',path),'utf8')))).join('\n');
html=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,'').replace(/<link\b[^>]*>/g,'');
const sources=await Promise.all(['assets/js/admin-panel.js','assets/js/police-station-master.js','assets/js/operator-management.js'].map(async file=>(await readFile(file,'utf8')).replace(/^import .*;\s*$/gm,'')));
const browser=await chromium.launch({headless:true});
async function fixture(width=1366,theme='dark') {
  const context=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block'});
  await context.route('**/*',route=>route.request().url()==='https://fixture.invalid/admin'?route.fulfill({contentType:'text/html',body:html}):route.abort());
  const page=await context.newPage();
  await page.goto('https://fixture.invalid/admin'); await page.addStyleTag({content:css});
  await page.evaluate(theme=>{
    document.body.classList.toggle('light-theme',theme==='light'); document.documentElement.classList.toggle('theme-light',theme==='light');
    window.auth={currentUser:{uid:'admin'}}; window.getIdToken=async()=> 'fixture-token';
    window.functionsEndpoint=name=>`https://fixture.invalid/${name}`;
    window.showOperatorTemporaryCredentials=()=>{}; window.clearOperatorTemporaryCredentials=()=>{};
    window.callbacks=[]; window.onAuthStateChanged=(_,callback)=>window.callbacks.push(callback);
    window.stations=[{id:'station-one',name:'Station One',createdAt:null}]; window.posts=0;
    window.fetch=async(url,options={})=>{
      const path=new URL(url).pathname;
      if(path==='/listUserRoles')return {ok:true,status:200,json:async()=>({users:[{uid:'admin-two',role:'admin',status:'active',policeStationId:null}],nextPageToken:null})};
      if(path==='/policeStations' && options.method==='POST'){
        window.posts++;
        if(window.postStatus) return {ok:false,status:window.postStatus,json:async()=>({error:'rejected'})};
        const station={id:'station-two',name:'Station Two',createdAt:null}; window.stations.push(station);
        return {ok:true,status:201,json:async()=>({station})};
      }
      if(path==='/policeStations') {
        if(window.failRole && options.method==='GET') return {ok:false,status:503,json:async()=>({})};
        if(window.failOperator && !options.method && window.posts) return {ok:false,status:503,json:async()=>({})};
        if(window.failRefresh && options.method==='GET' && window.posts) return {ok:false,status:503,json:async()=>({})};
        const stations=structuredClone(window.stations);
        if((window.delayOperator && !options.method)||(window.delayRole && options.method==='GET')) {
          return new Promise(resolve=>{(window.pendingGets ||= []).push({resolve,stations,kind:options.method?'role':'operator'});});
        }
        return {ok:true,status:200,json:async()=>({stations})};
      }
      if(path==='/manageUserRole') return new Promise(resolve=>{window.finishRole=()=>resolve({ok:false,status:403,json:async()=>({error:'Rejected'})});});
      throw Error('Unexpected fixture endpoint');
    };
  },theme);
  for(const source of sources)await page.addScriptTag({content:`(()=>{${source}\n})();`});
  await page.evaluate(()=>window.callbacks.forEach(callback=>callback(window.auth.currentUser)));
  await page.waitForFunction(()=>document.querySelector('#operatorPoliceStation option[value="station-one"]') && !document.getElementById('policeStationSave').disabled);
  await page.getByRole('button',{name:'Manage account admin-two'}).waitFor();
  return {page,context};
}
try {
  const {page,context}=await fixture();
  await page.selectOption('#operatorPoliceStation','station-one');
  await page.getByRole('button',{name:'Manage account admin-two'}).click();
  await page.waitForFunction(()=>document.querySelector('#roleManagementStation option[value="station-one"]'));
  await page.click('#roleManagementCancel');
  await page.fill('#policeStationName','Station Two'); await page.click('#policeStationSave');
  await page.waitForFunction(()=>document.querySelector('#operatorPoliceStation option[value="station-two"]'));
  await page.getByRole('button',{name:'Manage account admin-two'}).click();
  const newStation=await page.locator('#roleManagementStation option[value="station-two"]').count();
  const selected=await page.locator('#operatorPoliceStation').inputValue();
  if(process.argv.includes('--reproduce')) {
    assert.equal(newStation,0); assert.equal(selected,'');
    console.log('Reproduced: role dialog retained old cache and provisioning selection was cleared after station creation.');
  } else {
    assert.equal(newStation,1); assert.equal(selected,'station-one');
  }
  await context.close();
  if(!process.argv.includes('--reproduce')) {
    for(const status of [400,403]) {
      const f=await fixture(); await f.page.evaluate(status=>window.postStatus=status,status);
      await f.page.fill('#policeStationName','Invalid Station'); await f.page.click('#policeStationSave');
      await f.page.waitForFunction(()=>window.posts===1 && !document.getElementById('policeStationSave').disabled);
      assert.equal(await f.page.locator('#operatorPoliceStation option[value="station-two"]').count(),0);
      assert.match(await f.page.locator('#policeStationStatus').textContent(),status===400?/Enter a station name/:/active admin/);
      await f.context.close();
    }
    const failure=await fixture(); await failure.page.evaluate(()=>window.failRefresh=true);
    await failure.page.fill('#policeStationName','Station Two'); await failure.page.click('#policeStationSave');
    await failure.page.getByText(/Created Station Two, but the station list could not be refreshed/).waitFor();
    assert.equal(await failure.page.evaluate(()=>window.posts),1);
    assert.equal(await failure.page.locator('#operatorPoliceStation option[value="station-two"]').count(),1);
    await failure.context.close();
    const operatorFailure=await fixture();
    await operatorFailure.page.selectOption('#operatorPoliceStation','station-one');
    await operatorFailure.page.evaluate(()=>window.failOperator=true);
    await operatorFailure.page.fill('#policeStationName','Station Two'); await operatorFailure.page.click('#policeStationSave');
    await operatorFailure.page.getByText('Police stations could not be loaded. Check connectivity and retry.').waitFor();
    assert.equal(await operatorFailure.page.locator('#operatorPoliceStation').inputValue(),'station-one');
    assert.equal(await operatorFailure.page.locator('#operatorCreate').isDisabled(),true);
    assert.equal(await operatorFailure.page.evaluate(()=>window.posts),1);
    await operatorFailure.context.close();

    const race=await fixture();
    await race.page.selectOption('#operatorPoliceStation','station-one');
    await race.page.getByRole('button',{name:'Manage account admin-two'}).click();
    await race.page.waitForFunction(()=>document.querySelector('#roleManagementStation option[value="station-one"]'));
    await race.page.selectOption('#roleManagementAction','demote');
    await race.page.selectOption('#roleManagementStation','station-one');
    await race.page.evaluate(()=>{
      window.delayOperator=true;window.delayRole=true;
      window.dispatchEvent(new CustomEvent('caseTrackPoliceStationsChanged'));
    });
    await race.page.waitForFunction(()=>window.pendingGets?.length===3);
    await race.page.evaluate(()=>{
      window.stations.push({id:'station-two',name:'Station Two',createdAt:null});
      window.dispatchEvent(new CustomEvent('caseTrackPoliceStationsChanged'));
    });
    await race.page.waitForFunction(()=>window.pendingGets?.length===6);
    await race.page.evaluate(()=>window.pendingGets.slice(3).forEach(p=>p.resolve({ok:true,status:200,json:async()=>({stations:p.stations})})));
    await race.page.waitForFunction(()=>document.querySelector('#operatorPoliceStation option[value="station-two"]') && document.querySelector('#roleManagementStation option[value="station-two"]') && !document.getElementById('operatorCreate').disabled);
    await race.page.evaluate(()=>window.pendingGets.slice(0,3).forEach(p=>p.resolve({ok:true,status:200,json:async()=>({stations:p.stations})})));
    await race.page.waitForTimeout(50);
    assert.equal(await race.page.locator('#operatorPoliceStation option[value="station-two"]').count(),1);
    assert.equal(await race.page.locator('#roleManagementStation option[value="station-two"]').count(),1);
    assert.equal(await race.page.locator('#operatorPoliceStation').inputValue(),'station-one');
    assert.equal(await race.page.locator('#roleManagementStation').inputValue(),'station-one');
    await race.page.evaluate(()=>{
      window.delayOperator=false;window.delayRole=false;
      window.stations.push(structuredClone(window.stations[1]));
      window.dispatchEvent(new CustomEvent('caseTrackPoliceStationsChanged'));
      window.dispatchEvent(new CustomEvent('caseTrackPoliceStationsChanged'));
    });
    await race.page.waitForFunction(()=>document.querySelector('#operatorPoliceStation option[value="station-two"]') && document.querySelector('#roleManagementStation option[value="station-two"]'));
    assert.equal(await race.page.locator('#operatorPoliceStation option[value="station-two"]').count(),1);
    assert.equal(await race.page.locator('#roleManagementStation option[value="station-two"]').count(),1);
    await race.page.evaluate(()=>{
      window.failRole=true;
      window.dispatchEvent(new CustomEvent('caseTrackPoliceStationsChanged'));
    });
    await race.page.getByText(/Police stations could not be refreshed/).waitFor();
    assert.equal(await race.page.locator('#roleManagementStation').inputValue(),'station-one');
    await race.page.evaluate(()=>{
      window.failRole=false;
      window.dispatchEvent(new CustomEvent('caseTrackPoliceStationsChanged'));
    });
    await race.page.waitForFunction(()=>document.getElementById('roleManagementStatus').textContent==='');
    await race.context.close();

    const pending=await fixture();
    await pending.page.getByRole('button',{name:'Manage account admin-two'}).click();
    await pending.page.waitForFunction(()=>document.querySelector('#roleManagementStation option[value="station-one"]'));
    await pending.page.selectOption('#roleManagementAction','demote');
    await pending.page.selectOption('#roleManagementStation','station-one');
    await pending.page.fill('#roleManagementReason','Synthetic reason');
    await pending.page.click('#roleManagementSubmit');
    await pending.page.waitForFunction(()=>typeof window.finishRole==='function');
    await pending.page.evaluate(()=>{
      window.stations.push({id:'station-two',name:'Station Two',createdAt:null});
      window.dispatchEvent(new CustomEvent('caseTrackPoliceStationsChanged'));
    });
    assert.equal(await pending.page.locator('#roleManagementStation option[value="station-two"]').count(),0);
    await pending.page.evaluate(()=>window.finishRole());
    await pending.page.waitForFunction(()=>document.querySelector('#roleManagementStation option[value="station-two"]'));
    assert.equal(await pending.page.locator('#roleManagementStation').inputValue(),'station-one');
    await pending.context.close();

    for(const width of [390,768,1366]) for(const theme of ['light','dark']) {
      const f=await fixture(width,theme);
      await f.page.selectOption('#operatorPoliceStation','station-one');
      await f.page.fill('#policeStationName','Station Two'); await f.page.click('#policeStationSave');
      await f.page.waitForFunction(()=>document.querySelector('#operatorPoliceStation option[value="station-two"]'));
      assert.equal(await f.page.locator('#operatorPoliceStation').inputValue(),'station-one');
      await f.page.getByRole('button',{name:'Manage account admin-two'}).click();
      await f.page.waitForFunction(()=>document.querySelector('#roleManagementStation option[value="station-two"]'));
      await f.page.selectOption('#roleManagementAction','demote');
      const bounds=await f.page.locator('#roleManagementStation').boundingBox();
      assert.ok(bounds && bounds.x>=0 && bounds.x+bounds.width<=width);
      assert.equal(await f.page.locator('#roleManagementStation').isEnabled(),true);
      await f.page.evaluate(()=>{window.failOperator=true;window.dispatchEvent(new CustomEvent('caseTrackPoliceStationsChanged'));});
      await f.page.waitForFunction(()=>document.getElementById('operatorStatus').textContent.includes('could not be loaded'));
      assert.equal(await f.page.locator('#operatorPoliceStation').inputValue(),'station-one');
      assert.equal(await f.page.locator('#operatorCreate').isDisabled(),true);
      await f.context.close();
    }
    console.log('PASS STC browser fixture: creation, failures, invalidation, selection, out-of-order responses and six viewport/theme combinations.');
  }
} finally {await browser.close();}
