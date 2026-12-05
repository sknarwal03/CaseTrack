import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, getDoc, getDocs, collection, setDoc, updateDoc, deleteDoc } from 'firebase/firestore';

const host = process.env.FIRESTORE_EMULATOR_HOST || '';
const enabled = /^(127\.0\.0\.1|localhost):\d+$/.test(host) && /^demo-/.test(process.env.GCLOUD_PROJECT || '');
let env;
before(async () => {
    if (!enabled) return;
    const [hostname, port] = host.split(':');
    env = await initializeTestEnvironment({ projectId: process.env.GCLOUD_PROJECT, firestore: {
        host: hostname, port: Number(port), rules: await readFile(new URL('../firestore.admin-panel.rules', import.meta.url), 'utf8')
    } });
    await env.withSecurityRulesDisabled(async context => {
        const db = context.firestore();
        await setDoc(doc(db, 'userRoles/rules-admin'), { role: 'admin', status: 'active' });
        await setDoc(doc(db, 'userRoles/rules-operator'), { role: 'operator', status: 'active', policeStationId: 'rules-station', mustChangePassword: false });
        await setDoc(doc(db, 'policeStations/rules-station'), { name: 'Synthetic Rules Station' });
        await setDoc(doc(db, 'firMasters/rules-master'), { policeStationId: 'rules-station' });
        for (const path of ['passwordResetOperations/rules-operation', 'accountSecurityOperations/rules-operator', 'userRoles/rules-operator/history/rules-event'])
            await setDoc(doc(db, path), { synthetic: true });
    });
});
after(async () => { await env?.cleanup(); });
test('Rules deny direct operation/lock/history access for Admin, Operator and unauthenticated clients', { skip: !enabled }, async () => {
    for (const uid of [null, 'rules-admin', 'rules-operator']) {
        const db = uid ? env.authenticatedContext(uid).firestore() : env.unauthenticatedContext().firestore();
        for (const path of ['passwordResetOperations/rules-operation', 'accountSecurityOperations/rules-operator', 'userRoles/rules-operator/history/rules-event', 'alternateOperations/rules-operation', 'accountSecurityOperations/rules-operator/attempts/rules-attempt', 'systemControl/passwordResetAuthorities', 'systemControl/passwordResetAuthorities/history/rules-change', 'operatorSetupActionCodes/rules-operator']) {
            const ref = doc(db, path);
            await assertFails(getDoc(ref)); await assertFails(setDoc(ref, { injected: true }));
            await assertFails(updateDoc(ref, { injected: true })); await assertFails(deleteDoc(ref));
            await assertFails(getDocs(collection(db, path.split('/').slice(0, -1).join('/'))));
        }
    }
    assert.ok(true);
});
test('actual Rules enforce the mustChangePassword gate for station data', { skip: !enabled }, async () => {
    const db = env.authenticatedContext('rules-operator').firestore();
    await assertSucceeds(getDoc(doc(db, 'firMasters/rules-master')));
    await env.withSecurityRulesDisabled(context => updateDoc(doc(context.firestore(), 'userRoles/rules-operator'), { mustChangePassword: true }));
    await assertFails(getDoc(doc(db, 'firMasters/rules-master')));
    await assertSucceeds(getDoc(doc(db, 'userRoles/rules-operator'))); // Own role remains readable for the existing password-change route.
});
