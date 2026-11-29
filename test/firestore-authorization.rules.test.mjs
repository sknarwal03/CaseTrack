import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test, { after, before } from 'node:test';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import {
    collection,
    deleteDoc,
    doc,
    getDoc,
    getDocs,
    query,
    serverTimestamp,
    setDoc,
    Timestamp,
    updateDoc,
    where,
    writeBatch
} from 'firebase/firestore';

const projectId = 'demo-casetrack-rules';
const emulatorHost = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';
const [host, portText] = emulatorHost.split(':');
let testEnv;

const stationA = 'station-a';
const stationB = 'station-b';
const operatorA = 'operator-a';
const operatorB = 'operator-b';
const admin = 'admin-a';

function asUser(uid) {
    return testEnv.authenticatedContext(uid).firestore();
}

async function assertDeniedByRule(operation) {
    const error = await assertFails(operation);
    assert.doesNotMatch(error?.message || '', /maximum of 1000 expressions/i);
}

function stationRecord(policeStationId, extra = {}) {
    return { policeStationId, firMasterId: 'master-a', firNo: 'synthetic-1', ...extra };
}

before(async () => {
    const rules = await readFile(new URL('../firestore.admin-panel.rules', import.meta.url), 'utf8');
    testEnv = await initializeTestEnvironment({
        projectId,
        firestore: { host, port: Number(portText), rules }
    });
    await testEnv.clearFirestore();
    await testEnv.withSecurityRulesDisabled(async context => {
        const db = context.firestore();
        await Promise.all([
            setDoc(doc(db, 'policeStations', stationA), { name: 'Synthetic Station A' }),
            setDoc(doc(db, 'policeStations', stationB), { name: 'Synthetic Station B' }),
            setDoc(doc(db, 'userRoles', operatorA), {
                role: 'operator', status: 'active', mustChangePassword: false, policeStationId: stationA
            }),
            setDoc(doc(db, 'userRoles', operatorB), {
                role: 'operator', status: 'active', mustChangePassword: false, policeStationId: stationB
            }),
            setDoc(doc(db, 'userRoles', admin), {
                role: 'admin', status: 'active', mustChangePassword: false
            }),
            setDoc(doc(db, 'userRoles', 'inactive'), {
                role: 'operator', status: 'inactive', mustChangePassword: false, policeStationId: stationA
            }),
            setDoc(doc(db, 'userRoles', 'pending'), {
                role: 'operator', status: 'active', mustChangePassword: true, policeStationId: stationA
            }),
            setDoc(doc(db, 'userRoles', 'readonly'), {
                role: 'readonly', status: 'active', mustChangePassword: false, policeStationId: stationA
            }),
            setDoc(doc(db, 'firMasters', 'master-a'), stationRecord(stationA, { pageNo: '5' })),
            setDoc(doc(db, 'firMasters', 'master-b'), stationRecord(stationB, { pageNo: '9' })),
            setDoc(doc(db, 'linkedCases', 'linked-a'), stationRecord(stationA, { proceedingType: 'synthetic-linked' })),
            setDoc(doc(db, 'linkedCases', 'linked-b'), { ...stationRecord(stationB), firMasterId: 'master-b' }),
            setDoc(doc(db, 'cases', 'hearing-a'), stationRecord(stationA, {
                hearingDateRecord: [], nextDate: '', trialStage: '', chargeDate: '', pageNo: '2'
            })),
            setDoc(doc(db, 'cases', 'po-a'), stationRecord(stationA, {
                syntheticCategory: 'po-case', hearingDateRecord: [], nextDate: '', trialStage: '', chargeDate: ''
            })),
            setDoc(doc(db, 'cases', 'hearing-b'), { ...stationRecord(stationB), firMasterId: 'master-b' }),
            setDoc(doc(db, 'firIdentityClaims', 'claim-a'), { policeStationId: stationA, normalizedIdentity: 'synthetic' }),
            setDoc(doc(db, 'firMigrationAudit', 'synthetic-event-a'), {
                schemaVersion: 1, actorUid: admin, stationId: stationA,
                targetFirMasterId: 'master-a', recordIds: ['case-a'], createdAt: Timestamp.now()
            }),
            setDoc(doc(db, 'settings', 'preferences'), { notifications: true, autoSave: true }),
            setDoc(doc(db, 'judges', 'judge-a'), { name: 'Synthetic Judge' }),
            setDoc(doc(db, 'investigatingOfficers', 'io-a'), {
                policeStationId: stationA, ioRank: 'SI', ioName: 'Synthetic Officer',
                ioBeltno: 'belt-a', iomobileNo: '0000000000', active: true
            }),
            setDoc(doc(db, 'investigatingOfficers', 'io-b'), {
                policeStationId: stationB, ioRank: 'SI', ioName: 'Other Station Officer',
                ioBeltno: 'belt-b', iomobileNo: '1111111111', active: true
            }),
            setDoc(doc(db, 'crimeHeads', 'crime-a'), { value: 'synthetic', label: 'Synthetic', normalized: 'synthetic' })
        ]);
    });
});

after(async () => {
    if (testEnv) await testEnv.cleanup();
});

test('unauthenticated users cannot read or write protected data', async () => {
    const db = testEnv.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(db, 'cases', 'hearing-a')));
    await assertFails(getDocs(collection(db, 'firMasters')));
    await assertFails(setDoc(doc(db, 'cases', 'new'), stationRecord(stationA)));
});

test('active operator reads own station cases and is denied cross-station records', async () => {
    const db = asUser(operatorA);
    await assertSucceeds(getDoc(doc(db, 'cases', 'hearing-a')));
    await assertFails(getDoc(doc(db, 'cases', 'hearing-b')));
    await assertSucceeds(getDoc(doc(db, 'firMasters', 'master-a')));
    await assertFails(getDoc(doc(db, 'firMasters', 'master-b')));
    await assertSucceeds(getDoc(doc(db, 'linkedCases', 'linked-a')));
    await assertFails(getDoc(doc(db, 'linkedCases', 'linked-b')));
});

test('operators can query only records constrained to their station', async () => {
    const db = asUser(operatorA);
    await assertSucceeds(getDocs(query(collection(db, 'cases'), where('policeStationId', '==', stationA))));
    await assertSucceeds(getDocs(query(collection(db, 'firMasters'), where('policeStationId', '==', stationA))));
    await assertSucceeds(getDocs(query(collection(db, 'linkedCases'), where('policeStationId', '==', stationA))));
    await assertFails(getDocs(collection(db, 'cases')));
    await assertFails(getDocs(query(collection(db, 'cases'), where('policeStationId', '==', stationB))));
});

test('role documents and server-only administrative data cannot be escalated or enumerated', async () => {
    const db = asUser(operatorA);
    await assertSucceeds(getDoc(doc(db, 'userRoles', operatorA)));
    await assertFails(getDoc(doc(db, 'userRoles', operatorB)));
    await assertFails(getDocs(collection(db, 'userRoles')));
    await assertFails(updateDoc(doc(db, 'userRoles', operatorA), { role: 'admin' }));
    await assertFails(getDoc(doc(db, 'systemControl', 'adminGovernance')));
    await assertFails(getDoc(doc(db, 'operatorSetupActionCodes', operatorA)));
    await assertFails(getDoc(doc(db, 'firIdentityClaims', 'claim-a')));
    await assertFails(getDocs(collection(db, 'firIdentityClaims')));
    await assertFails(getDoc(doc(db, 'firMigrationAudit', 'synthetic-event-a')));
});

test('inactive, password-pending, and unsupported read-only roles are denied', async () => {
    for (const uid of ['inactive', 'pending', 'readonly']) {
        const db = asUser(uid);
        await assertFails(getDoc(doc(db, 'cases', 'hearing-a')));
        await assertFails(getDoc(doc(db, 'policeStations', stationA)));
    }
});

test('admin can perform explicitly supported administrative operations', async () => {
    const db = asUser(admin);
    await assertSucceeds(getDocs(collection(db, 'policeStations')));
    await assertSucceeds(getDoc(doc(db, 'cases', 'hearing-b')));
    await assertSucceeds(setDoc(doc(db, 'judges', 'judge-b'), { name: 'Synthetic Judge B' }));
    await assertSucceeds(setDoc(doc(db, 'crimeHeads', 'v_b3RoZXItc3ludGhldGlj'), {
        value: 'Other Synthetic', label: 'Other Synthetic', normalized: 'other-synthetic', createdAt: serverTimestamp()
    }));
    await assertSucceeds(updateDoc(doc(db, 'cases', 'hearing-b'), {
        ioId: 'io-a', ioName: 'Synthetic Officer', updatedAt: serverTimestamp()
    }));
    await assertDeniedByRule(updateDoc(doc(db, 'cases', 'hearing-b'), { firStatus: 'forged' }));
    await assertFails(setDoc(doc(db, 'policeStations', 'station-c'), { name: 'No client station writes' }));
    await assertFails(getDoc(doc(db, 'settings', 'preferences')));
    const auditRef = doc(db, 'firMigrationAudit', 'synthetic-event-a');
    await assertSucceeds(getDoc(auditRef));
    await assertFails(updateDoc(auditRef, { actorUid: operatorA }));
    await assertFails(deleteDoc(auditRef));
    await assertFails(setDoc(doc(db, 'firMigrationAudit', 'operator-event'), { actorUid: operatorA }));
});

test('FIR Master page number is the only direct master update allowed', async () => {
    const db = asUser(operatorA);
    await assertSucceeds(updateDoc(doc(db, 'firMasters', 'master-a'), { pageNo: '6' }));
    await assertFails(updateDoc(doc(db, 'firMasters', 'master-a'), { underSection: 'forged' }));
    await assertFails(updateDoc(doc(db, 'firMasters', 'master-a'), { policeStationId: stationB }));
    await assertFails(updateDoc(doc(db, 'firMasters', 'master-a'), { firStatus: 'forged' }));
    await assertFails(setDoc(doc(db, 'firMasters', 'new-master'), stationRecord(stationA)));
    await assertSucceeds(updateDoc(doc(db, 'cases', 'hearing-a'), { pageNo: '3' }));
    await assertDeniedByRule(updateDoc(doc(db, 'cases', 'hearing-a'), { pageNo: 3 }));
});

test('Register Diary and hearing updates are station-limited and field-limited', async () => {
    const db = asUser(operatorA);
    const changes = {
        hearingDateRecord: [{ date: '2030-01-01', trialStage: 'Synthetic' }],
        nextDate: '01/01/2030',
        trialStage: 'Synthetic',
        chargeDate: ''
    };
    await assertSucceeds(updateDoc(doc(db, 'cases', 'hearing-a'), changes));
    await assertSucceeds(updateDoc(doc(db, 'cases', 'po-a'), changes));
    await assertSucceeds(updateDoc(doc(db, 'linkedCases', 'linked-a'), changes));
    await assertSucceeds(updateDoc(doc(db, 'cases', 'hearing-a'), {
        status: 'Committed', updatedAt: serverTimestamp()
    }));
    await assertFails(updateDoc(doc(db, 'cases', 'hearing-b'), changes));
    await assertDeniedByRule(updateDoc(doc(db, 'cases', 'hearing-a'), { firStatus: 'forged', updatedAt: serverTimestamp() }));
    await assertDeniedByRule(updateDoc(doc(db, 'cases', 'hearing-a'), { archived: true, updatedAt: serverTimestamp() }));
    await assertFails(updateDoc(doc(db, 'cases', 'hearing-a'), { policeStationId: stationB }));
    await assertFails(updateDoc(doc(db, 'cases', 'hearing-a'), { hearingDateRecord: 'not-a-list' }));
});

test('linked proceedings cannot be created, deleted, or detached by clients', async () => {
    const db = asUser(operatorA);
    await assertFails(setDoc(doc(db, 'linkedCases', 'new-linked'), stationRecord(stationA)));
    await assertFails(deleteDoc(doc(db, 'linkedCases', 'linked-a')));
    await assertFails(updateDoc(doc(db, 'linkedCases', 'linked-a'), { firMasterId: 'master-b' }));
});

function proceedingFixture(overrides = {}) {
    return {
        firNo: 'synthetic-1',
        firYear: '2026',
        fileNo: 'synthetic-file',
        firDate: '01/01/2026',
        policeStation: 'Synthetic Station A',
        policeStationId: stationA,
        underSection: 'synthetic section',
        crimeHead: 'synthetic',
        incidentDate: '01/01/2026',
        incidentPlace: 'Synthetic location',
        beatDetails: '',
        complainantName: 'Synthetic complainant',
        complainantFatherName: '',
        complainantMobile: '',
        complainantAddress: '',
        ioRank: '',
        ioName: '',
        ioId: '',
        ioBeltno: '',
        iomobileNo: '',
        highlighted: false,
        accused: [],
        witnesses: [],
        predecessorCaseId: '',
        successorCaseId: '',
        recordType: 'lower',
        status: 'UT',
        courtType: 'Synthetic Court',
        regPrefix: 'SYN',
        regNo: '1',
        regYear: '2026',
        regDate: '01/01/2026',
        courtName: 'Synthetic Court',
        courtNumber: '1',
        judgeCourtType: 'Synthetic Court',
        judgeName: 'Synthetic Judge',
        judgeId: 'judge-a',
        judgeDisplayName: 'Synthetic Judge',
        challanDate: '',
        chargeDate: '',
        nextDate: '',
        trialStage: '',
        hearingDateRecord: [],
        ucrNumber: '',
        report_type: '',
        ucr_dod: '',
        firId: 'master-a',
        firMasterId: 'master-a',
        createdAt: Timestamp.now(),
        updatedAt: serverTimestamp(),
        ...overrides
    };
}

test('operators can create and edit only validated same-station proceedings', async () => {
    const db = asUser(operatorA);
    const createdRef = doc(db, 'linkedCases', 'operator-created-proceeding');
    await assertSucceeds(setDoc(createdRef, proceedingFixture()));
    await assertSucceeds(updateDoc(createdRef, {
        status: 'Committed', regNo: '2', updatedAt: serverTimestamp()
    }));
    await assertFails(updateDoc(createdRef, {
        firMasterId: 'master-b', firId: 'master-b', updatedAt: serverTimestamp()
    }));
    await assertFails(updateDoc(createdRef, {
        policeStationId: stationB, updatedAt: serverTimestamp()
    }));
    await assertDeniedByRule(updateDoc(createdRef, { firStatus: 'Disposed', updatedAt: serverTimestamp() }));
    await assertDeniedByRule(updateDoc(createdRef, { adminOnly: true, updatedAt: serverTimestamp() }));
    await assertFails(deleteDoc(createdRef));

    await assertFails(setDoc(doc(db, 'linkedCases', 'cross-station-proceeding'), proceedingFixture({
        policeStationId: stationB,
        policeStation: 'Synthetic Station B',
        firMasterId: 'master-b',
        firId: 'master-b'
    })));
});

test('session successor linkage is atomic and cannot reference another station', async () => {
    const db = asUser(operatorA);
    const baseRef = doc(db, 'linkedCases', 'session-base-a');
    const successorRef = doc(db, 'linkedCases', 'session-successor-a');
    await assertSucceeds(setDoc(baseRef, proceedingFixture({ predecessorCaseId: '', successorCaseId: '' })));

    const batch = writeBatch(db);
    batch.update(baseRef, { successorCaseId: 'session-successor-a', status: 'Committed', updatedAt: serverTimestamp() });
    batch.set(successorRef, proceedingFixture({ predecessorCaseId: 'session-base-a', courtType: 'Synthetic Sessions Court' }));
    await assertSucceeds(batch.commit());

    await assertFails(setDoc(doc(db, 'linkedCases', 'cross-station-link-a'), proceedingFixture({
        predecessorCaseId: 'linked-b'
    })));
});

test('per-user preferences work only at the authenticated UID path and with allowed fields', async () => {
    const db = asUser(operatorA);
    const ownPreferences = doc(db, 'settings', operatorA);
    await assertSucceeds(setDoc(ownPreferences, {
        notifications: false, autoSave: true, updatedAt: '2030-01-01T00:00:00.000Z'
    }));
    await assertSucceeds(updateDoc(ownPreferences, { notifications: true }));
    await assertFails(getDoc(doc(db, 'settings', operatorB)));
    await assertFails(getDocs(collection(db, 'settings')));
    await assertFails(updateDoc(ownPreferences, { role: 'admin' }));
    await assertFails(updateDoc(ownPreferences, { autoSave: 'yes' }));
    await assertFails(deleteDoc(ownPreferences));
});

test('registries and station-scoped IO directory enforce least access', async () => {
    const operatorDb = asUser(operatorA);
    await assertSucceeds(getDocs(collection(operatorDb, 'judges')));
    await assertSucceeds(getDoc(doc(operatorDb, 'investigatingOfficers', 'io-a')));
    await assertFails(getDoc(doc(operatorDb, 'investigatingOfficers', 'io-b')));
    await assertSucceeds(getDocs(query(collection(operatorDb, 'investigatingOfficers'), where('policeStationId', '==', stationA))));
    await assertFails(getDocs(collection(operatorDb, 'investigatingOfficers')));
    await assertFails(getDocs(query(collection(operatorDb, 'investigatingOfficers'), where('policeStationId', '==', stationB))));
    await assertFails(setDoc(doc(operatorDb, 'investigatingOfficers', 'io-escalate'), {
        policeStationId: stationA, ioName: 'Synthetic Escalation', active: true
    }));
    await assertFails(setDoc(doc(operatorDb, 'judges', 'judge-x'), { name: 'Unauthorized' }));
    await assertFails(setDoc(doc(operatorDb, 'crimeHeads', 'v_eA'), {
        value: 'x', label: 'not x', normalized: 'x', createdAt: serverTimestamp()
    }));
    await assertSucceeds(setDoc(doc(operatorDb, 'crimeHeads', 'v_c3ludGhldGljLW9w'), {
        value: 'Synthetic Operator', label: 'Synthetic Operator', normalized: 'synthetic operator', createdAt: serverTimestamp()
    }));
    await assertFails(updateDoc(doc(operatorDb, 'crimeHeads', 'v_c3ludGhldGljLW9w'), { label: 'Changed' }));
    await assertFails(updateDoc(doc(operatorDb, 'crimeHeads', 'crime-a'), { label: 'Tampered' }));

    const adminDb = asUser(admin);
    await assertSucceeds(getDoc(doc(adminDb, 'investigatingOfficers', 'io-b')));
    await assertSucceeds(setDoc(doc(adminDb, 'investigatingOfficers', 'io-admin-new'), {
        policeStationId: stationA, ioRank: 'SI', ioName: 'Synthetic New Officer',
        ioBeltno: '', iomobileNo: '', active: true,
        createdAt: serverTimestamp(), updatedAt: serverTimestamp()
    }));
    await assertFails(setDoc(doc(adminDb, 'investigatingOfficers', 'io-admin-private'), {
        policeStationId: stationA, ioName: 'Synthetic Invalid Officer', active: true,
        adminNotes: 'must not be stored in operator-visible document',
        createdAt: serverTimestamp(), updatedAt: serverTimestamp()
    }));
});
