const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

// Execute the production module with in-memory Firebase adapters. No SDK,
// credentials, emulator, production configuration, or network is initialized.
function fixture(count, role = { role: 'admin', status: 'active' }) {
    let reads = 0;
    const records = Array.from({ length: count }, (_, index) => ({
        id: `synthetic-${String(index).padStart(4, '0')}`,
        data: () => ({ role: 'operator', status: 'active', policeStationId: 'synthetic-station', privateField: 'never-return' })
    }));
    const db = {
        collection(name) {
            if (name === 'systemControl') return { doc: () => ({}) };
            assert.equal(name, 'userRoles');
            let cursor = null, limit;
            const query = {
                select(...fields) { assert.deepEqual(fields, ['role', 'status', 'policeStationId', 'mustChangePassword']); return query; },
                orderBy(field) { assert.equal(field, '__name__'); return query; },
                startAfter(value) { cursor = value; return query; },
                limit(value) { limit = value; return query; },
                async get() { reads++; return { docs: records.filter(record => !cursor || record.id > cursor).slice(0, limit) }; }
            };
            return query;
        }
    };
    const exports = {};
    const context = {
        exports, Buffer, console: { error() {} }, process: { env: {} },
        require(name) {
            if (["./password-reset-security.cjs", "./password-reset-http.cjs", "./account-security-cutover.cjs", "./account-security.cjs", "./self-password-http.cjs"].includes(name)) return require('../' + name.slice(2));
            if (name === 'node:crypto') return require(name);
            if (name === 'firebase-admin/app') return { initializeApp: () => ({}) };
            if (name === 'firebase-admin/auth') return { getAuth: () => ({}) };
            if (name === 'firebase-admin/firestore') return { FieldPath: { documentId: () => '__name__' }, FieldValue: {}, getFirestore: () => db };
            if (name === 'firebase-functions/v2/https') return { onRequest: (_, handler) => handler };
            throw new Error(`Unexpected dependency: ${name}`);
        }
    };
    vm.createContext(context);
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../admin-role-management.cjs'), 'utf8')
        + '\nexports.reviewListRolePage = listRolePage;', context);
    const handler = exports.createListUserRolesHandler({
        verifyIdToken: async () => ({ uid: 'synthetic-admin' }), getRole: async () => role,
        listRolePage: exports.reviewListRolePage
    });
    return {
        get reads() { return reads; },
        async call(query = {}, authorization = 'Bearer synthetic-token') {
            const res = { statusCode: 200, set() {}, status(code) { this.statusCode = code; return this; }, json(body) { this.body = body; return this; } };
            await handler({ method: 'GET', headers: { authorization }, query }, res);
            return { status: res.statusCode, body: JSON.parse(JSON.stringify(res.body)) };
        }
    };
}

for (const count of [0, 1, 49, 50, 51, 100, 101, 250]) {
    test(`production list handler + query: ${count} users, canonical tokens and bounded pages`, async () => {
        const f = fixture(count); const uids = [];
        let cursor = null, pages = 0;
        do {
            const result = await f.call(cursor ? { pageToken: cursor } : {});
            assert.equal(result.status, 200);
            assert.ok(result.body.users.length <= 50);
            for (const user of result.body.users) {
                assert.deepEqual(Object.keys(user).sort(), ['displayName', 'email', 'mustChangePassword', 'policeStationId', 'role', 'status', 'uid']);
                uids.push(user.uid);
            }
            cursor = result.body.nextPageToken;
            if (cursor) assert.equal(Buffer.from(cursor, 'base64url').toString(), uids.at(-1));
            pages++;
        } while (cursor);
        assert.equal(uids.length, count);
        assert.equal(new Set(uids).size, count);
        assert.deepEqual(uids, [...uids].sort());
        assert.equal(pages, Math.max(1, Math.ceil(count / 50)));
        assert.equal(f.reads, pages);
    });
}

test('invalid tokens and limits return controlled 400 before any query; fresh request recovers', async () => {
    const f = fixture(51);
    for (const query of [{ pageToken: '' }, { pageToken: 'invalid/token' }, { pageToken: 'YQ==' },
        { pageToken: Buffer.from('bad/path').toString('base64url') }, { pageToken: ['YQ'] },
        { pageToken: 'x'.repeat(2001) }, { limit: '0' }, { limit: '101' }, { limit: 'NaN' }]) {
        const result = await f.call(query);
        assert.equal(result.status, 400);
        assert.equal(result.body.error, 'Invalid pagination parameters.');
    }
    assert.equal(f.reads, 0);
    assert.equal((await f.call()).body.users.length, 50);
});

test('unauthenticated, Operator, revoked Admin and password-change-required Admin remain denied', async () => {
    const f = fixture(51);
    assert.equal((await f.call({}, '')).status, 401); assert.equal(f.reads, 0);
    for (const role of [{ role: 'operator', status: 'active', policeStationId: 'synthetic-station' },
        { role: 'admin', status: 'revoked' }, { role: 'admin', status: 'active', mustChangePassword: true }]) {
        const denied = fixture(51, role);
        assert.equal((await denied.call()).status, 403); assert.equal(denied.reads, 0);
    }
});

test('authorized listing batches approved Auth identity fields and handles lookup failure', async () => {
    const source = fs.readFileSync(path.join(__dirname, '../admin-role-management.cjs'), 'utf8');
    const moduleExports = {};
    const context = { exports:moduleExports, Buffer, console:{error(){}}, process:{env:{}}, require(name) {
        if (['./password-reset-security.cjs','./password-reset-http.cjs','./account-security-cutover.cjs','./account-security.cjs','./self-password-http.cjs'].includes(name)) return require('../'+name.slice(2));
        if(name==='node:crypto')return require(name); if(name==='firebase-admin/app')return {initializeApp:()=>({})};
        if(name==='firebase-admin/auth')return {getAuth:()=>({})}; if(name==='firebase-admin/firestore')return {FieldPath:{},FieldValue:{},getFirestore:()=>({collection:()=>({doc:()=>({})})})};
        if(name==='firebase-functions/v2/https')return {onRequest:(_,handler)=>handler}; throw Error(name);
    }};
    vm.createContext(context);vm.runInContext(source,context);
    let batches=0,fail=false;
    const handler=moduleExports.createListUserRolesHandler({verifyIdToken:async()=>({uid:'admin'}),getRole:async()=>({role:'admin',status:'active'}),listRolePage:async()=>({documents:[{id:'u1',data:()=>({role:'operator',status:'active'})},{id:'u2',data:()=>({role:'operator',status:'active'})}],nextCursor:null}),getUserProfiles:async ids=>{batches++;assert.equal(ids.length,2);if(fail)throw Error('offline');return [{uid:'u1',displayName:'Same',email:'one@example.test',privateField:'secret'},{uid:'u2',displayName:'Same',email:'bad\nvalue'}];}});
    async function call(){const res={statusCode:200,set(){},status(n){this.statusCode=n;return this},json(body){this.body=body;return this}};await handler({method:'GET',headers:{authorization:'Bearer token'},query:{}},res);return res;}
    let res=await call();assert.equal(res.body.users[0].email,'one@example.test');assert.equal(res.body.users[1].email,null);assert.equal(res.body.users[0].privateField,undefined);fail=true;res=await call();assert.equal(res.body.users[0].email,null);assert.equal(res.body.users[0].uid,'u1');assert.equal(batches,2);
});

