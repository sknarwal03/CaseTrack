const { createHash } = require("node:crypto");

const CASE_COLLECTIONS = ["linkedCases", "cases"];

function assertMasterId(masterId, HttpsError) {
    if (typeof masterId !== "string" || !/^[A-Za-z0-9_-]{1,1500}$/.test(masterId)) {
        throw new HttpsError("invalid-argument", "A valid FIR Master ID is required.");
    }
}

function assertRole(role, stationId, HttpsError) {
    if (!role || role.status !== "active" || role.mustChangePassword === true
        || !["admin", "operator"].includes(role.role)) {
        throw new HttpsError("permission-denied", "An active CaseTrack role is required.");
    }
    if (role.role === "admin" && role.policeStationId != null) {
        throw new HttpsError("permission-denied", "The Admin role record is malformed.");
    }
    if (role.role === "operator" && role.policeStationId !== stationId) {
        throw new HttpsError("permission-denied", "Operators may access only their assigned station.");
    }
}

function snapshotRecords(snapshots, master) {
    const unique = new Map();
    for (const snapshot of snapshots) {
        for (const doc of snapshot.docs) {
            const data = doc.data();
            if (data.policeStationId !== master.policeStationId
                || (data.firMasterId !== master.id && data.firId !== master.id)) {
                throw new Error("FIR_LINK_INTEGRITY");
            }
            unique.set(`${doc.ref.parent.id}/${doc.id}`, {
                ...data,
                id: doc.id,
                _collectionName: doc.ref.parent.id,
                _sourceVersion: doc.updateTime
                    ? `${doc.updateTime.seconds}:${doc.updateTime.nanoseconds}`
                    : "0:0"
            });
        }
    }
    return [...unique.values()];
}

function sourceFingerprint(records) {
    const source = records.map(record => [
        record._collectionName,
        record.id,
        record._sourceVersion,
        record.recordType || "",
        record.status || record.caseStatus || "",
        record.report_type || record.ucrType || "",
        record.ucrNumber || "",
        record.predecessorCaseId || "",
        record.successorCaseId || ""
    ]).sort((left, right) => `${left[0]}/${left[1]}`.localeCompare(`${right[0]}/${right[1]}`));
    return createHash("sha256").update(JSON.stringify(source)).digest("hex");
}

function createFirStatusAggregateHandler({ db, FieldValue, HttpsError, deriveStatus }) {
    if (!db || !FieldValue || !HttpsError) throw new TypeError("Firestore, FieldValue and HttpsError are required.");

    return async request => {
        const uid = request.auth?.uid;
        if (!uid) throw new HttpsError("unauthenticated", "Sign in is required.");
        assertMasterId(request.data?.masterId, HttpsError);

        let calculate = deriveStatus;
        if (!calculate) {
            const statusModule = await import("../assets/js/fir-status.mjs");
            calculate = statusModule.deriveFirStatus;
        }

        const masterRef = db.collection("firMasters").doc(request.data.masterId);
        const roleRef = db.collection("userRoles").doc(uid);
        const transactionResult = await db.runTransaction(async transaction => {
            const [roleSnap, masterSnap] = await Promise.all([
                transaction.get(roleRef), transaction.get(masterRef)
            ]);
            if (!masterSnap.exists) throw new HttpsError("not-found", "FIR Master not found.");
            const master = { id: masterSnap.id, ...masterSnap.data() };
            if (typeof master.policeStationId !== "string" || !master.policeStationId) {
                throw new HttpsError("failed-precondition", "FIR Master station scope is invalid.");
            }
            const role = roleSnap.exists ? roleSnap.data() : null;
            assertRole(role, master.policeStationId, HttpsError);

            const stationSnap = await transaction.get(db.collection("policeStations").doc(master.policeStationId));
            if (!stationSnap.exists || typeof stationSnap.data().name !== "string" || !stationSnap.data().name.trim()) {
                throw new HttpsError("failed-precondition", "FIR Master station could not be verified.");
            }

            const queries = CASE_COLLECTIONS.flatMap(collectionName => [
                db.collection(collectionName).where("firMasterId", "==", master.id),
                db.collection(collectionName).where("firId", "==", master.id)
            ]);
            const snapshots = await Promise.all(queries.map(query => transaction.get(query)));
            let records;
            try {
                records = snapshotRecords(snapshots, master);
            } catch {
                throw new HttpsError("failed-precondition", "Linked proceeding integrity requires review.");
            }

            const status = calculate(master, records);
            if (status === "Unresolved" || !status) {
                throw new HttpsError("failed-precondition", "Linked proceeding combination has no approved aggregate status.");
            }
            const fingerprint = sourceFingerprint(records);
            transaction.update(masterRef, {
                firStatus: status,
                firStatusAuthority: "linked-proceedings-v1",
                firStatusSourceHash: fingerprint,
                firStatusSourceCount: records.length,
                firStatusDerivedAt: FieldValue.serverTimestamp()
            });
            return { status, sourceHash: fingerprint, sourceCount: records.length };
        });
        return transactionResult;
    };
}

module.exports = { createFirStatusAggregateHandler, sourceFingerprint };
