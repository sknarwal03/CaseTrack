import { readFileSync } from 'node:fs';
import vm from 'node:vm';

export const adminSource = readFileSync(new URL('../../assets/js/admin-panel.js', import.meta.url), 'utf8')
    .replace(/^import .*;\r?\n/gm, '');

export function record(index) {
    return { uid: `synthetic-user-${String(index).padStart(4, '0')}`, role: 'operator', status: 'active', policeStationId: 'synthetic-station' };
}
export function token(index) { return Buffer.from(String(index)).toString('base64url'); }
export function response(users = [], nextPageToken = null, status = 200) {
    return { status, ok: status >= 200 && status < 300, json: async () => ({ users, nextPageToken }) };
}
export function deferred() {
    let resolve, reject;
    const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
    return { promise, resolve, reject };
}
export async function settle() { for (let i = 0; i < 8; i++) await new Promise(resolve => setImmediate(resolve)); }

class Element {
    constructor(tag = 'div') {
        this.tag = tag; this.children = []; this.hidden = false; this.disabled = false;
        this.textContent = ''; this.attributes = {}; this.listeners = new Map(); this.open = false;
    }
    addEventListener(name, listener) { this.listeners.set(name, listener); }
    click() { if (!this.disabled) this.listeners.get('click')?.(); }
    setAttribute(name, value) { this.attributes[name] = value; }
    appendChild(child) { if (child.tag === 'fragment') this.children.push(...child.children); else this.children.push(child); }
    replaceChildren(...children) { this.children = children; }
    close() { this.open = false; }
    focus() { this.focused = true; }
}

export function createFixture(fetchPage) {
    const elements = new Map();
    const user = { uid: 'synthetic-admin' };
    let authCallback;
    const events = new Map();
    const requests = [];
    const context = {
        document: {
            getElementById(id) { if (!elements.has(id)) elements.set(id, new Element()); return elements.get(id); },
            createElement: tag => new Element(tag), createDocumentFragment: () => new Element('fragment')
        },
        window: { location: { origin: 'http://synthetic.test', replace() {} }, addEventListener: (name, fn) => events.set(name, fn) },
        URL, AbortController, console: { error() {} },
        auth: { currentUser: user }, getIdToken: async () => 'synthetic-id-token',
        functionsEndpoint: name => `http://synthetic.test/${name}`,
        onAuthStateChanged: (_, callback) => { authCallback = callback; },
        fetch: async (url, options) => { if (new URL(url).pathname === "/policeStations") return {ok:true,status:200,json:async()=>({stations:[{id:"synthetic-station",name:"Synthetic Station"}]})}; requests.push({ url: String(url), options }); return fetchPage(new URL(url), options); }
    };
    vm.createContext(context);
    vm.runInContext(adminSource, context);
    return {
        elements, requests,
        start: () => authCallback(user),
        signOut: () => { context.auth.currentUser = null; authCallback(null); },
        refresh: () => events.get('caseTrackOperatorCreated')(),
        click: id => elements.get(id).click(),
        focus: id => { context.document.activeElement = elements.get(id); },
        rows: () => elements.get('adminUsersTableBody').children.filter(row => row.children.length === 5),
        uids: () => elements.get('adminUsersTableBody').children.filter(row => row.children.length === 5).map(row => row.children[0].textContent)
    };
}
