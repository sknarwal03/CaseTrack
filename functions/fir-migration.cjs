const { createHash } = require("node:crypto");

function fail(HttpsError, code, message) {
    throw new HttpsError(code, message);
}

function normalize(value) {
    return String(value ?? "").normalize("NFKC").trim().replace(/\s+/gu, "").toLocaleLowerCase();
}

function exactRequest(data, HttpsError) {
    const expected = ["confirm", "dryRun", "firMasterId", "policeStationId", "previewToken", "recordIds", "requestId"];
    if (!data || typeof data !== "object" || Array.isArray(data)
        || Object.keys(data).sort().join(",") !== expected.sort().join(",")
        || typeof data.dryRun !== "boolean" || typeof data.confirm !== "boolean"
        || typeof data.policeStationId !== "string" || typeof data.firMasterId !== "string"
        || !/^[A-Za-z0-9_-]{1,128}$/.test(data.policeStationId)
        || !/^[A-Za-z0-9_-]{1,1500}$/.test(data.firMasterId)
        || typeof data.requestId !== "string" || !/^[A-Za-z0-9_-]{8,120}$/.test(data.requestId)
        || typeof data.previewToken !== "string"
        || !Array.isArray(data.recordIds) || data.recordIds.length < 1 || data.recordIds.length > 400
        || data.recordIds.some(id => typeof id !== "string" || !id || id.length > 1500
            || id.includes("/") || id === "." || id === ".." || /^__.*__$/.test(id))) {
        fail(HttpsError, "invalid-argument", "Migration request is invalid.");
    }
    if (new Set(data.recordIds).size !== data.recordIds.length) {
        fail(HttpsError, "invalid-argument", "Migration record IDs must be unique.");
    }
}

function migrationToken(master, records) {
    const payload = JSON.stringify({
        master: [master.id, master.updateTime ? `${master.updateTime.seconds}:${master.updateTime.nanoseconds}` : "0:0", master.policeStationId, master.firNo, master.firYear],
        records: records.map(item => [item.id, item.updateTime ? `${item.updateTime.seconds}:${item.updateTime.nanoseconds}` : "0:0"]).sort((a, b) => a[0].localeCompare(b[0]))
    });
    return createHash("sha256").update(payload).digest("hex");
}

function recordPath(db, id) {
    if (id.includes("/")) throw new Error("INVALID_ID");
    return db.collection("cases").doc(id);
}

function createFirMigrationHandler({ db, FieldValue, HttpsError }) {
    if (!db || !FieldValue || !HttpsError) throw new TypeError("Firestore, FieldValue and HttpsError are required.");
    return async request => {
        const uid = request.auth?.uid;
        if (!uid) fail(HttpsError, "unauthenticated", "Sign in is required.");
        exactRequest(request.data, HttpsError);
        const data = request.data;
        const auditId = createHash("sha256").update(`${uid}:${data.requestId}`).digest("hex");
        const roleRef = db.collection("userRoles").doc(uid);
        const stationRef = db.collection("policeStations").doc(data.policeStationId);
        const masterRef = db.collection("firMasters").doc(data.firMasterId);
        const auditRef = db.collection("firMigrationAudit").doc(auditId);

        const work = async transaction => {
            const [roleSnap, stationSnap, masterSnap, auditSnap] = await Promise.all([
                transaction.get(roleRef), transaction.get(stationRef), transaction.get(masterRef), transaction.get(auditRef)
            ]);
            const role = roleSnap.exists ? roleSnap.data() : null;
            if (!role || role.role !== "admin" || role.status !== "active"
                || role.mustChangePassword === true || role.policeStationId != null) {
                fail(HttpsError, "permission-denied", "An active Admin role is required for FIR migration.");
            }
            if (!stationSnap.exists || typeof stationSnap.data().name !== "string" || !stationSnap.data().name.trim()) {
                fail(HttpsError, "failed-precondition", "Migration station could not be verified.");
            }
            if (!masterSnap.exists) fail(HttpsError, "not-found", "Target FIR Master not found.");
            const master = { id: masterSnap.id, ...masterSnap.data(), updateTime: masterSnap.updateTime };
            if (master.policeStationId !== data.policeStationId
                || typeof master.firNo !== "string" || typeof master.firYear !== "string") {
                fail(HttpsError, "failed-precondition", "Target FIR Master identity or station does not match.");
            }
            if (auditSnap.exists) {
                const event = auditSnap.data();
                if (event.actorUid !== uid || event.requestId !== data.requestId
                    || event.targetFirMasterId !== data.firMasterId) {
                    fail(HttpsError, "already-exists", "Migration request ID is already used.");
                }
                return { status: "already-committed", migrationId: auditId, recordCount: event.recordIds.length };
            }

            const recordRefs = data.recordIds.map(id => recordPath(db, id));
            const duplicateMasterQuery = db.collection("firMasters")
                .where("policeStationId", "==", data.policeStationId);
            const [recordSnaps, duplicateMasterSnap] = await Promise.all([
                Promise.all(recordRefs.map(ref => transaction.get(ref))),
                transaction.get(duplicateMasterQuery)
            ]);
            const duplicateMasters = duplicateMasterSnap.docs.filter(snapshot =>
                snapshot.id !== master.id
                && normalize(snapshot.data().firNo) === normalize(master.firNo)
                && normalize(snapshot.data().firYear) === normalize(master.firYear));
            if (duplicateMasters.length) {
                fail(HttpsError, "failed-precondition", "Duplicate FIR Master identity requires review.");
            }
            const records = recordSnaps.filter(snapshot => snapshot.exists);
            if (records.length !== data.recordIds.length) {
                fail(HttpsError, "failed-precondition", "A source record is missing; reload the migration preview.");
            }
            for (const snapshot of records) {
                const source = snapshot.data();
                if (source.policeStationId !== data.policeStationId
                    || source.firNo == null || normalize(source.firNo) !== normalize(master.firNo)
                    || normalize(source.firYear) !== normalize(master.firYear)
                    || source.firMasterId) {
                    fail(HttpsError, "failed-precondition", "Source record identity, link state, or station requires review.");
                }
            }

            const legacyFirIds = new Set(records.map(snapshot => String(snapshot.data().firId || "").trim()));
            if (legacyFirIds.size !== 1 || legacyFirIds.has("")) {
                fail(HttpsError, "failed-precondition", "Source records do not form one verified legacy FIR group.");
            }
            const legacyFirId = [...legacyFirIds][0];
            const groupQuery = db.collection("cases")
                .where("policeStationId", "==", data.policeStationId)
                .where("firId", "==", legacyFirId);
            const groupSnap = await transaction.get(groupQuery);
            const sourceIds = groupSnap.docs.map(snapshot => snapshot.id).sort();
            if (sourceIds.join("|") !== [...data.recordIds].sort().join("|")) {
                fail(HttpsError, "failed-precondition", "Preview must include the complete legacy FIR group.");
            }
            const token = migrationToken(master, records);
            if (data.dryRun) {
                if (data.confirm || data.previewToken) fail(HttpsError, "invalid-argument", "Dry-run cannot include commit confirmation.");
                return {
                    status: "preview",
                    previewToken: token,
                    targetFirMasterId: master.id,
                    sourceRecordIds: sourceIds,
                    recordCount: sourceIds.length
                };
            }
            if (!data.confirm || !data.previewToken || data.previewToken !== token) {
                fail(HttpsError, "failed-precondition", "Explicit confirmation with an unchanged preview is required.");
            }

            const before = records.map(snapshot => {
                const source = snapshot.data();
                return {
                    id: snapshot.id,
                    firMasterId: source.firMasterId || "",
                    firId: source.firId || "",
                    legacyFirId: source.legacyFirId || ""
                };
            });
            const now = FieldValue.serverTimestamp();
            for (const snapshot of records) {
                transaction.update(snapshot.ref, {
                    firMasterId: master.id,
                    firId: master.id,
                    legacyFirId,
                    updatedAt: now
                });
            }
            transaction.create(auditRef, {
                schemaVersion: 1,
                operation: "link-legacy-fir-group",
                actorUid: uid,
                stationId: data.policeStationId,
                targetFirMasterId: master.id,
                sourceLegacyFirId: legacyFirId,
                recordIds: sourceIds,
                before,
                after: { firMasterId: master.id, firId: master.id, legacyFirId },
                requestId: data.requestId,
                previewToken: token,
                createdAt: now
            });
            return { status: "committed", migrationId: auditId, recordCount: sourceIds.length };
        };

        return data.dryRun
            ? db.runTransaction(work)
            : db.runTransaction(work, { maxAttempts: 5 });
    };
}

module.exports = { createFirMigrationHandler, migrationToken };
