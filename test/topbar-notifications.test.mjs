import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../assets/js/shared-layout.js', import.meta.url), 'utf8');
const body = source.slice(source.indexOf('function initNotifications() {'), source.indexOf('\n/* =========================================================\n   POPULATE USER INFO'));
function fixture(read) {
  const events = {};
  const nodes = {};
  let focused = false, opened = null;
  function element() {
    const el = { children: [], listeners: {}, dataset: {}, attrs: {}, className: '', textContent: '',
      classList: { values: new Set(), toggle(v) { this.values.has(v) ? this.values.delete(v) : this.values.add(v); }, add(v) { this.values.add(v); }, remove(v) { this.values.delete(v); }, contains(v) { return this.values.has(v); } },
      append(...children) { this.children.push(...children); }, replaceChildren(...children) { this.children = children; },
      setAttribute(k,v) { this.attrs[k] = v; }, addEventListener(k,fn) { this.listeners[k] = fn; },
      querySelector(selector) { return selector === '[role="alert"]' ? this.children.find(x => x.attrs?.role === 'alert') : null; },
      remove() { for (const n of Object.values(nodes)) n.children = n.children.filter(child => child !== this); },
      contains() { return false; }, focus() { focused = true; } };
    return el;
  }
  for (const id of ['notificationToggle','notificationPanel','notificationItems','notificationCount']) nodes[id]=element();
  const document = { getElementById: id => nodes[id], createElement: element, addEventListener: (name, cb) => { events['document:'+name]=cb; } };
  const window = { addEventListener: (name, cb) => { events[name]=cb; }, openNotificationDateDialog: async item => { opened=item; } };
  const context = { document, window, db:{}, doc: (_db,collection,id) => ({collection,id}), getDocFromServer:read,
    loadCaseRecords: () => new Promise(() => {}), console: {error(){}}, localStorage:{getItem(){return null;}}, isCourtProceeding:()=>false };
  vm.runInNewContext(body+'\ninitNotifications();', context);
  return {nodes, events, get focused(){return focused;}, get opened(){return opened;}};
}
async function click(f) {
  f.events.caseTrackNotificationsUpdated({detail:{notifications:[{caseId:'uncached',caseCollection:'cases',title:'Reminder'}]}});
  const item=f.nodes.notificationItems.children[0]; await item.listeners.click(); return item;
}
test('Escape closes open notifications and restores focus only when open', () => {
  const f=fixture(async()=>{}); f.nodes.notificationPanel.classList.add('show');
  f.events['document:keydown']({key:'Escape'});
  assert.equal(f.nodes.notificationPanel.classList.contains('show'),false); assert.equal(f.focused,true);
  const closed=fixture(async()=>{}); closed.events['document:keydown']({key:'Escape'}); assert.equal(closed.focused,false);
});
test('uncached case opens from server with trusted document identity', async () => {
  const f=fixture(async ref => {assert.deepEqual(ref,{collection:'cases',id:'uncached'}); return {exists:()=>true,id:'uncached',data:()=>({firNo:'1',id:'wrong',_collectionName:'wrong'})};});
  await click(f); assert.equal(f.opened.id,'uncached'); assert.equal(f.opened._collectionName,'cases');
});
for (const [name,read,message] of [
  ['missing',async()=>({exists:()=>false}),'This case no longer exists.'],
  ['denied',async()=>{throw {code:'permission-denied'};},"You don't have permission to open this case."],
  ['unavailable',async()=>{throw {code:'unavailable'};},'Could not load this case. Please try again.']
]) test(`uncached case ${name} is reported without opening dialog`,async()=>{
  const f=fixture(read), item=await click(f); assert.equal(f.opened,null); assert.equal(item.querySelector('[role="alert"]').textContent,message);
});
