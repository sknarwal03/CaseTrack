const ALLOWED_TASK_CODES = new Set(['generic-app-help', 'generic-navigation-help']);
const ALLOWED_SCHEMA_VERSIONS = new Set([1]);

/** Validate a deliberately tiny generic payload. No user text or case context is accepted. */
export function validateGenericPlannerPayload(payload) {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
        return { ok: false, reason: 'invalid-shape' };
    }
    const keys = Object.keys(payload).sort();
    if (keys.length !== 2 || keys[0] !== 'schemaVersion' || keys[1] !== 'taskCode') {
        return { ok: false, reason: 'unexpected-field' };
    }
    if (!ALLOWED_TASK_CODES.has(payload.taskCode)) {
        return { ok: false, reason: 'task-not-allowlisted' };
    }
    if (!ALLOWED_SCHEMA_VERSIONS.has(payload.schemaVersion)) {
        return { ok: false, reason: 'schema-not-allowlisted' };
    }
    return { ok: true, value: Object.freeze({ taskCode: payload.taskCode, schemaVersion: payload.schemaVersion }) };
}

/**
 * Port interface only. No fetch, SDK, API key, endpoint, retry, or default
 * transport exists in this prototype. Production integration is out of scope.
 */
export function createGenericOpenAIAdapter() {
    return Object.freeze({
        enabled: false,
        async request() {
            throw new Error('Generic external AI transport is disabled in this prototype.');
        }
    });
}

export const GENERIC_OPENAI_TASK_CODES = Object.freeze([...ALLOWED_TASK_CODES]);
