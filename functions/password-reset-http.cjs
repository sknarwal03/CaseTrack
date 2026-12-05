"use strict";
const { UUID, UID, SecurityError } = require("./password-reset-security.cjs");

function createPasswordResetEndpoints({ security, authorize, cors }) {
    async function guard(req, res, method, headers) {
        res.set("Cache-Control", "no-store, max-age=0");
        res.set("Pragma", "no-cache");
        res.set("Surrogate-Control", "no-store");
        if (!cors(req, res, { methods: [method], allowedHeaders: headers })) return null;
        if (req.method !== method) { res.status(405).json({ code: "method_not_allowed" }); return null; }
        return authorize(req, res);
    }
    const safeError = (error, res) => res.status(error instanceof SecurityError ? error.status : 503)
        .json({ code: error instanceof SecurityError ? error.code : "operation_status_unavailable" });
    return {
        async reset(req, res) {
            const actorUid = await guard(req, res, "POST", ["authorization", "content-type", "idempotency-key"]);
            if (!actorUid) return;
            const body = req.body;
            if (body && Object.keys(body).sort().join(",") === "uid") {
                return res.status(426).json({ code: "application_update_required" });
            }
            if (!body || Array.isArray(body) || Object.keys(body).sort().join(",") !== "requestId,uid"
                || typeof body.uid !== "string" || !UID.test(body.uid)
                || typeof body.requestId !== "string" || !UUID.test(body.requestId)
                || req.headers?.["idempotency-key"] !== body.requestId) {
                return res.status(400).json({ code: "invalid_reset_request" });
            }
            try {
                const { status, ...payload } = await security.execute(actorUid, body.uid, body.requestId);
                return res.status(status).json(payload);
            } catch (error) { return safeError(error, res); }
        },
        async status(req, res) {
            const actorUid = await guard(req, res, "GET", ["authorization"]);
            if (!actorUid) return;
            if (!req.query || Object.keys(req.query).join(",") !== "operationId" || typeof req.query.operationId !== "string") {
                return res.status(400).json({ code: "invalid_operation_id" });
            }
            try { return res.status(200).json({ operation: await security.inspect(actorUid, req.query.operationId) }); }
            catch (error) { return safeError(error, res); }
        },
        async reconcile(req, res) {
            const actorUid = await guard(req, res, "POST", ["authorization", "content-type"]);
            if (!actorUid) return;
            // Approved local core exists. Production designation and global replay binding
            // remain unresolved; no production reconciliation enablement is supplied.
            return res.status(503).json({ code: "reconciliation_unavailable", nextAction: "owner_security_review_required" });
        }
    };
}
module.exports = { createPasswordResetEndpoints };
