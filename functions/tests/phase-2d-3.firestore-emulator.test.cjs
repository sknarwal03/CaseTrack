const test = require("node:test");
const assert = require("node:assert/strict");
const { generateKeyPairSync } = require("node:crypto");
const { cert, initializeApp, deleteApp } = require("firebase-admin/app");
const { FieldValue, getFirestore } = require("firebase-admin/firestore");
const { HttpsError } = require("firebase-functions/v2/https");
const { createFirStatusAggregateHandler } = require("../fir-status-aggregate.cjs");
const { createFirMigrationHandler } = require("../fir-migration.cjs");
const { createSaveFirMasterHandler } = require("../save-fir-master.js");

const projectId = process.env.GCLOUD_PROJECT || "demo-casetrack-phase-2d-3";
const localTestKey = generateKeyPairSync("rsa", { modulusLength: 2048 }).privateKey
    .export({ type: "pkcs8", format: "pem" });
const app = initializeApp({
    projectId,
    credential: cert({
        projectId,
        clientEmail: "synthetic-emulator-only@demo-casetrack-phase-2d-3.iam.gserviceaccount.com",
        privateKey: localTestKey
    })
}, `phase-2d-3-${Date.now()}`);
const db = getFirestore(app);
const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
const stationA = `p2d3_station_a_${suffix}`;
const stationB = `p2d3_station_b_${suffix}`;
const adminUid = `p2d3_admin_${suffix}`;
const operatorUid = `p2d3_operator_${suffix}`;
const statusHandler = createFirStatusAggregateHandler({ db, FieldValue, HttpsError });
const migrationHandler = createFirMigrationHandler({ db, FieldValue, HttpsError });
const saveMasterHandler = createSaveFirMasterHandler({ db, FieldValue, HttpsError });

test.after(async () => {
    await deleteApp(app);
});

async function put(path, id, data) {
    await db.collection(path).doc(id).set(data);
}

async function setup() {
    await Promise.all([
        put("policeStations", stationA, { name: "Synthetic North" }),
        put("policeStations", stationB, { name: "Synthetic South" }),
        put("userRoles", adminUid, { role: "admin", status: "active", mustChangePassword: false }),
        put("userRoles", operatorUid, { role: "operator", status: "active", mustChangePassword: false, policeStationId: stationA })
    ]);
}

function request(uid, data) {
    return { auth: { uid }, data };
}

test("trusted aggregate recomputes from linked proceedings and enforces role, station and unresolved states", async t => {
    await setup();
    t.after(async () => {
        await Promise.all([
            db.collection("firMasters").doc(`aggregate_${suffix}`).delete(),
            db.collection("firMasters").doc(`foreign_${suffix}`).delete(),
            db.collection("firMasters").doc(`ambiguous_${suffix}`).delete(),
            db.collection("linkedCases").doc(`ut_${suffix}`).delete(),
            db.collection("linkedCases").doc(`disposed_${suffix}`).delete(),
            db.collection("linkedCases").doc(`committed_${suffix}`).delete(),
            db.collection("cases").doc(`ucr_${suffix}`).delete(),
            db.collection("userRoles").doc(adminUid).delete(),
            db.collection("userRoles").doc(operatorUid).delete(),
            db.collection("policeStations").doc(stationA).delete(),
            db.collection("policeStations").doc(stationB).delete()
        ]);
    });

    const masterId = `aggregate_${suffix}`;
    await put("firMasters", masterId, { policeStationId: stationA, firNo: "S-1", firYear: "2030", firStatus: "UI" });
    await put("linkedCases", `ut_${suffix}`, {
        firMasterId: masterId, firId: masterId, policeStationId: stationA,
        recordType: "lower", status: "UT"
    });
    await put("linkedCases", `disposed_${suffix}`, {
        firMasterId: masterId, firId: masterId, policeStationId: stationA,
        recordType: "sessions", status: "Disposed", outcome: "Acquittal"
    });
    const first = await statusHandler(request(adminUid, { masterId }));
    assert.equal(first.status, "UT");
    assert.equal(first.sourceCount, 2);
    const stored = await db.collection("firMasters").doc(masterId).get();
    assert.equal(stored.data().firStatus, "UT");
    assert.equal(stored.data().firStatusAuthority, "linked-proceedings-v1");
    assert.equal(stored.data().firStatusSourceHash, first.sourceHash);

    await assert.rejects(statusHandler(request(operatorUid, { masterId: `other_${suffix}` })), error => error.code === "not-found");
    await put("firMasters", `foreign_${suffix}`, { policeStationId: stationB, firNo: "S-2", firYear: "2030" });
    await assert.rejects(statusHandler(request(operatorUid, { masterId: `foreign_${suffix}` })), error => error.code === "permission-denied");
    await assert.rejects(statusHandler({ auth: null, data: { masterId } }), error => error.code === "unauthenticated");

    const caseRef = db.collection("linkedCases").doc(`ut_${suffix}`);
    await caseRef.update({ status: "Disposed" });
    await db.collection("linkedCases").doc(`disposed_${suffix}`).delete();
    await db.collection("cases").doc(`ucr_${suffix}`).set({
        firMasterId: masterId, firId: masterId, policeStationId: stationA,
        recordType: "ucr", status: "UCR", report_type: "Pending"
    });
    const second = await statusHandler(request(adminUid, { masterId }));
    assert.equal(second.status, "Disposed");
    assert.notEqual(second.sourceHash, first.sourceHash);

    const ambiguousId = `ambiguous_${suffix}`;
    await put("firMasters", ambiguousId, { policeStationId: stationA, firNo: "S-3", firYear: "2030", firStatus: "UT" });
    await put("linkedCases", `committed_${suffix}`, {
        firMasterId: ambiguousId, firId: ambiguousId, policeStationId: stationA,
        recordType: "lower", status: "Committed"
    });
    await assert.rejects(statusHandler(request(adminUid, { masterId: ambiguousId })), error => error.code === "failed-precondition");
    assert.equal((await db.collection("firMasters").doc(ambiguousId).get()).data().firStatus, "UT");
});

test("admin-only FIR migration previews, confirms atomically, detects stale and repeated requests", async t => {
    await setup();
    const masterId = `migration_master_${suffix}`;
    const legacyFirId = `legacy_group_${suffix}`;
    const requestId = `request_${suffix}`;
    await put("firMasters", masterId, {
        policeStationId: stationA, firNo: "M-1", firYear: "2030", firDate: "01/01/2030"
    });
    const ids = [`legacy_a_${suffix}`, `legacy_b_${suffix}`];
    await Promise.all(ids.map(id => put("cases", id, {
        policeStationId: stationA, firNo: "M-1", firYear: "2030", firId: legacyFirId,
        status: "UT", hearingDateRecord: [{ date: "01/02/2030", trialStage: "Synthetic" }]
    })));
    const dryRunData = {
        dryRun: true, confirm: false, firMasterId: masterId, policeStationId: stationA,
        recordIds: ids, requestId, previewToken: ""
    };
    const preview = await migrationHandler(request(adminUid, dryRunData));
    assert.equal(preview.status, "preview");
    assert.equal(preview.recordCount, 2);
    assert.equal((await db.collection("cases").doc(ids[0]).get()).data().firMasterId, undefined);

    const operatorDenied = { ...dryRunData, dryRun: false, confirm: true, previewToken: preview.previewToken };
    await assert.rejects(migrationHandler(request(operatorUid, operatorDenied)), error => error.code === "permission-denied");

    const commitData = { ...operatorDenied, recordIds: [ids[0]] };
    await assert.rejects(migrationHandler(request(adminUid, commitData)), error => error.code === "failed-precondition");

    const commit = await migrationHandler(request(adminUid, {
        ...operatorDenied, recordIds: preview.sourceRecordIds
    }));
    assert.equal(commit.status, "committed");
    for (const id of ids) {
        const saved = (await db.collection("cases").doc(id).get()).data();
        assert.equal(saved.firMasterId, masterId);
        assert.equal(saved.status, "UT");
        assert.equal(saved.hearingDateRecord[0].trialStage, "Synthetic");
    }
    const audit = await db.collection("firMigrationAudit").doc(commit.migrationId).get();
    assert.equal(audit.data().actorUid, adminUid);
    assert.equal(audit.data().recordIds.length, 2);
    assert.deepEqual(Object.keys(audit.data().before[0]).sort(), ["firId", "firMasterId", "id", "legacyFirId"]);
    const replay = await migrationHandler(request(adminUid, {
        ...operatorDenied, recordIds: preview.sourceRecordIds
    }));
    assert.equal(replay.status, "already-committed");

    const staleId = `stale_${suffix}`;
    const staleGroup = `stale_group_${suffix}`;
    await put("firMasters", `stale_master_${suffix}`, { policeStationId: stationA, firNo: "M-2", firYear: "2030" });
    await put("cases", staleId, { policeStationId: stationA, firNo: "M-2", firYear: "2030", firId: staleGroup });
    const stalePreview = await migrationHandler(request(adminUid, {
        ...dryRunData, firMasterId: `stale_master_${suffix}`, recordIds: [staleId], requestId: `stale_${suffix}`
    }));
    await db.collection("cases").doc(staleId).update({ status: "Disposed" });
    await assert.rejects(migrationHandler(request(adminUid, {
        ...operatorDenied,
        firMasterId: `stale_master_${suffix}`,
        recordIds: [staleId],
        requestId: `stale_${suffix}`,
        previewToken: stalePreview.previewToken
    })), error => error.code === "failed-precondition");

    t.after(async () => {
        await Promise.all([
            db.collection("firMasters").doc(masterId).delete(),
            db.collection("firMasters").doc(`stale_master_${suffix}`).delete(),
            ...ids.map(id => db.collection("cases").doc(id).delete()),
            db.collection("cases").doc(`stale_${suffix}`).delete(),
            db.collection("firMigrationAudit").doc(commit?.migrationId || "missing").delete().catch(() => {}),
            db.collection("userRoles").doc(adminUid).delete(),
            db.collection("userRoles").doc(operatorUid).delete(),
            db.collection("policeStations").doc(stationA).delete(),
            db.collection("policeStations").doc(stationB).delete()
        ]);
    });
});

test("FIR Master writer ignores caller aggregate status and protected provenance fields", async t => {
    await setup();
    const masterId = `master_writer_${suffix}`;
    const fields = {
        firNo: "W-1", firYear: "2030", policeStationId: stationA,
        policeStation: "Synthetic North", firStatus: "Disposed", fir_Status: "Disposed",
        status: "forged-status", caseStatus: "forged-case-status",
        firStatusAuthority: "client", firStatusSourceHash: "client", firStatusSourceCount: 999
    };
    const created = await saveMasterHandler(request(operatorUid, {
        masterId, isUpdate: false, fields, allowLegacyMatch: false
    }));
    assert.equal(created.masterId, masterId);
    let stored = (await db.collection("firMasters").doc(masterId).get()).data();
    assert.equal(stored.firStatus, "UI");
    assert.equal(stored.firStatusAuthority, "linked-proceedings-v1");
    assert.equal(stored.firStatusSourceCount, 0);
    assert.equal(stored.status, undefined);
    assert.equal(stored.caseStatus, undefined);
    await assert.rejects(saveMasterHandler(request(operatorUid, {
        masterId: `operator_migration_${suffix}`, isUpdate: false,
        fields: { ...fields, firNo: "W-2" }, allowLegacyMatch: true
    })), error => error.code === "permission-denied");

    await saveMasterHandler(request(operatorUid, {
        masterId, isUpdate: true,
        fields: { ...fields, firStatus: "Disposed", status: "UT", firStatusSourceCount: 100 },
        allowLegacyMatch: false
    }));
    stored = (await db.collection("firMasters").doc(masterId).get()).data();
    assert.equal(stored.firStatus, "UI");
    assert.equal(stored.firStatusSourceCount, 0);

    const claims = await db.collection("firIdentityClaims").where("firMasterId", "==", masterId).get();
    t.after(async () => {
        await db.collection("firMasters").doc(masterId).delete();
        await Promise.all(claims.docs.map(claim => claim.ref.delete()));
        await db.collection("userRoles").doc(adminUid).delete();
        await db.collection("userRoles").doc(operatorUid).delete();
        await db.collection("policeStations").doc(stationA).delete();
        await db.collection("policeStations").doc(stationB).delete();
    });
});
