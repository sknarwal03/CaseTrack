import { auth } from "@config/firebase-config.js";
import { getIdToken, onAuthStateChanged } from "firebase/auth";
import { functionsEndpoint } from "./firebase-functions.js";
import { showOperatorTemporaryCredentials, clearOperatorTemporaryCredentials } from "./operator-credentials.js";

const USERS_ENDPOINT = functionsEndpoint("listUserRoles");
const STATIONS_ENDPOINT = functionsEndpoint("policeStations");
const ROLE_TRANSITION_ENDPOINT = functionsEndpoint("manageUserRole");
const RESET_OPERATOR_PASSWORD_ENDPOINT = functionsEndpoint("resetOperatorPassword");
const RESET_OPERATOR_STATUS_ENDPOINT = functionsEndpoint("getPasswordResetOperation");
const resetInFlight = new Map();
let resetContextGeneration = 0;
const PAGE_SIZE = 50;
const PENDING_TRANSITIONS_KEY = "caseTrackPendingRoleTransitions";

const adminContent = document.getElementById("adminPanelContent");
const accessStatus = document.getElementById("adminPanelAccessStatus");
const usersTableBody = document.getElementById("adminUsersTableBody");
const usersStatus = document.getElementById("adminUsersStatus");
const loadMoreButton = document.getElementById("adminUsersLoadMore");
const retryButton = document.getElementById("adminUsersRetry");
const refreshButton = document.getElementById("adminUsersRefresh");
const accessRetryButton = document.getElementById("adminPanelAccessRetry");
const roleDialog = document.getElementById("roleManagementDialog");
const roleForm = document.getElementById("roleManagementForm");
const roleActionSelect = document.getElementById("roleManagementAction");
const roleStationField = document.getElementById("roleManagementStationField");
const roleStationSelect = document.getElementById("roleManagementStation");
const roleReason = document.getElementById("roleManagementReason");
const roleTarget = document.getElementById("roleManagementTarget");
const roleStatus = document.getElementById("roleManagementStatus");
const roleSubmitButton = document.getElementById("roleManagementSubmit");
const roleCancelButton = document.getElementById("roleManagementCancel");
const roleStationRetry = document.getElementById("roleStationRetry");

let activeUser = null;
let sessionGeneration = 0;
let pageToken = null;
let hasMore = false;
let requestInProgress = false;
let loadMoreRequested = false;
let loadedRecordCount = 0;
let refreshRequested = false;
let usersListGeneration = 0;
let usersRequestController = null;
let paginationTokenRejected = false;
const loadedUserUids = new Set();
const consumedPageTokens = new Set();
let stationsForTransitions = null;
let stationNames = null;
let stationNamesVersion = 0;
let stationListVersion = 0;
let selectedRecord = null;
let transitionInProgress = false;
let pendingTransition = null;
let roleDialogGeneration = 0;
let roleStationLoading = false;

function setUsersStatus(message, { showRetry = false, loading = false, loadingMore = false } = {}) {
    usersStatus.textContent = message;
    retryButton.hidden = !showRetry;
    retryButton.disabled = loading || requestInProgress;
    retryButton.textContent = paginationTokenRejected ? "Reload users" : "Retry";
    loadMoreButton.disabled = loading || requestInProgress || paginationTokenRejected;
    loadMoreButton.textContent = loadingMore ? "Loading more users…" : "Load more";
    refreshButton.disabled = loading || requestInProgress;
    // Continuation comes from the service, independently of Retry visibility.
    loadMoreButton.hidden = !hasMore;
}

function renderMessageRow(message) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 5;
    cell.className = "case-meta";
    cell.textContent = message;
    row.appendChild(cell);
    usersTableBody.appendChild(row);
}

function identityText(record) {
    const safe = value => typeof value === "string" && value.trim() && value.length <= 320 && !/[\u0000-\u001f\u007f-\u009f]/u.test(value) ? value.trim() : null;
    return [safe(record.displayName), safe(record.email), record.uid].filter(Boolean).join(" · ");
}
function stationText(record) {
    if (!record.policeStationId) return record.role === "admin" ? "Stationless or unavailable" : "Unassigned or unavailable";
    if (!stationNames) return "Station unavailable (ID: " + record.policeStationId + ")";
    return stationNames.get(record.policeStationId) || "Station not found (ID: " + record.policeStationId + ")";
}
async function refreshUserStationNames() {
    if (!activeUser) return;
    const user = activeUser, generation = sessionGeneration, version = ++stationNamesVersion;
    stationNames = null;
    updateUserStations();
    try {
        const stations = await loadStationsForTransitions();
        if (!isCurrentSession(user, generation) || version !== stationNamesVersion) return;
        stationNames = new Map(stations.filter(s => s.id && s.name.trim() && s.name.length <= 120 && !/[\u0000-\u001f\u007f-\u009f]/u.test(s.name)).map(s => [s.id, s.name.trim()]));
    } catch { if (!isCurrentSession(user, generation) || version !== stationNamesVersion) return; }
    updateUserStations();
}
function updateUserStations() {
    for (const cell of usersTableBody.querySelectorAll?.("[data-user-station]") || []) {
        const id = cell.getAttribute("data-user-station");
        cell.textContent = stationText({policeStationId:id, role:"operator"});
    }
    if (selectedRecord && roleDialog.open) roleTarget.textContent = identityText(selectedRecord) + " — " + selectedRecord.role + ", " + selectedRecord.status + " · " + stationText(selectedRecord);
}
function appendUserRecords(records) {
    const fragment = document.createDocumentFragment();
    for (const record of records) {
        if (loadedUserUids.has(record.uid)) continue;
        loadedUserUids.add(record.uid);
        const row = document.createElement("tr");
        const displayStatus = record.status === "active" && record.mustChangePassword === true
            ? "active · temporary password"
            : record.status;
        for (const [index, value] of [identityText(record), record.role, displayStatus, stationText(record)].entries()) {
            const cell = document.createElement("td");
            cell.textContent = value === null || value === undefined || value === ""
                ? "—"
                : String(value);
            if (index === 3 && record.policeStationId) cell.setAttribute("data-user-station", record.policeStationId);
            row.appendChild(cell);
        }
        const actionCell = document.createElement("td");
        const canManage = record.uid !== activeUser?.uid
            && ["admin", "operator"].includes(record.role)
            && ["active", "revoked"].includes(record.status);
        if (canManage) {
            const manageButton = document.createElement("button");
            manageButton.type = "button";
            manageButton.className = "po-filter admin-user-manage";
            manageButton.textContent = "Manage";
            manageButton.setAttribute("aria-label", `Manage account ${record.uid}`);
            manageButton.addEventListener("click", () => void openRoleDialog(record));
            actionCell.appendChild(manageButton);
            if (record.role === "operator" && record.status === "active") {
                const resetButton = document.createElement("button");
                resetButton.type = "button";
                resetButton.className = "po-filter admin-user-manage";
                resetButton.textContent = "Reset temporary password";
                resetButton.setAttribute("aria-label", `Reset temporary password for ${record.uid}`);
                resetButton.disabled = true;
                resetButton.setAttribute("aria-describedby", "adminResetUnavailable");
                actionCell.appendChild(resetButton);
                const statusButton = document.createElement("button");
                statusButton.type = "button";
                statusButton.className = "po-filter admin-user-manage";
                statusButton.textContent = "Reset status";
                statusButton.setAttribute("aria-label", `Inspect password reset status for ${record.uid}`);
                statusButton.setAttribute("data-reset-uid", record.uid);
                statusButton.addEventListener("click", () => void inspectOperatorPasswordReset(record.uid));
                actionCell.appendChild(statusButton);
            }
        } else {
            actionCell.textContent = record.uid === activeUser?.uid ? "Current account" : "—";
        }
        row.appendChild(actionCell);
        fragment.appendChild(row);
    }
    usersTableBody.appendChild(fragment);
    loadedRecordCount = loadedUserUids.size;
}

async function resetOperatorPassword(uid, button) {
    if (!activeUser || button.disabled || resetInFlight.has(uid)) return;
    const user = activeUser, generation = sessionGeneration, resetGeneration = resetContextGeneration;
    const path = window.location.pathname;
    const current = () => isCurrentSession(user, generation) && resetGeneration === resetContextGeneration && path === window.location.pathname;
    const request = {};
    resetInFlight.set(uid, request);
    setResetBusy(uid, true);
    const priorText = button.textContent;
    button.textContent = "Resetting…";
    usersStatus.textContent = "Processing password reset. Completion has not yet been confirmed.";
    try {
        const requestId = resetRequestId(user.uid, uid, true);
        const token = await getIdToken(user);
        if (!current()) return;
        const response = await fetch(RESET_OPERATOR_PASSWORD_ENDPOINT, {
            method: "POST",
            cache: "no-store",
            headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "Idempotency-Key": requestId },
            body: JSON.stringify({ uid, requestId })
        });
        if (!current()) return;
        const payload = await response.json().catch(() => ({}));
        if (!current()) return;
        if (!response.ok) {
            usersStatus.textContent = payload?.operation?.operationId === requestId && payload.operation.targetUid === uid
                && payload.operation.recoveryRequired ? resetOperationMessage(payload.operation) : resetMessage(response.status, payload.code, requestId);
            return;
        }
        if (payload?.operation?.operationId !== requestId || payload.operation.targetUid !== uid) {
            usersStatus.textContent = "The reset response could not be verified. Inspect reset status before another action.";
            return;
        }
        if (payload.operation.phase === "completed" && payload.operation.credentialsAvailable === true
            && payload?.operator?.uid === uid && typeof payload.operator.email === "string"
            && typeof payload.temporaryPassword === "string" && payload.temporaryPassword.length >= 12) {
            showOperatorTemporaryCredentials({ email: payload.operator.email, operatorUid: uid, temporaryPassword: payload.temporaryPassword });
            usersStatus.textContent = "Reset completion confirmed. Copy the one-time credentials from the credentials dialog.";
        } else usersStatus.textContent = resetOperationMessage(payload.operation);
    } catch {
        if (current()) usersStatus.textContent = "Reset outcome is unconfirmed. Inspect reset status; do not start a different operation.";
    } finally {
        if (current() && resetInFlight.get(uid) === request) {
            resetInFlight.delete(uid);
            setResetBusy(uid, false);
            if (button.isConnected !== false) button.textContent = priorText;
        }
    }
}

function resetRequestId(actorUid, uid, create) {
    const key = `caseTrackPasswordReset:${actorUid}:${uid}`;
    const saved = sessionStorage.getItem(key);
    if (saved && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(saved)) return saved;
    if (!create) return null;
    if (saved) throw new Error("invalid-operation-metadata");
    const id = crypto.randomUUID();
    sessionStorage.setItem(key, id); // Identifier only: never a credential or response payload.
    return id;
}

function setResetBusy(uid, busy) {
    for (const control of document.querySelectorAll("[data-reset-uid]")) {
        if (control.getAttribute("data-reset-uid") === uid) control.disabled = busy;
    }
}

function resetMessage(status, code, operationId) {
    if (status === 401) return "Session expired. Sign in again, then inspect reset status.";
    if (status === 403) return "Password reset requires current active Admin authorization.";
    if (status === 426) return "Update the application before resetting passwords.";
    if (code === "coordination_cutover_required") return "Password resets are unavailable until the coordinated security cutover is approved and verified.";
    if (code === "setup_coordination_policy_required") return "An existing setup record requires an approved coordination policy. No password was issued.";
    if (status === 409) return `Account-security conflict. Inspect reset operation ${operationId}; do not bypass the hold.`;
    return `Reset is unconfirmed or requires security review. Inspect operation ${operationId}.`;
}

function resetOperationMessage(operation) {
    if (operation.phase === "completed") return "This reset completed previously. Credentials cannot be replayed. Lost credentials require authorized security review.";
    if (operation.phase === "failed_safely_recovered") return "The operation is recorded as safely recovered; no credentials are available.";
    if (operation.recoveryRequired || operation.phase === "recovery_required") return "Recovery required. The security hold remains; owner or designated security-authority review is required.";
    return "Reset processing is recorded. Status inspection cannot repeat a password change or release the security hold.";
}

async function inspectOperatorPasswordReset(uid) {
    if (!activeUser || resetInFlight.has(uid)) return;
    const user = activeUser, generation = sessionGeneration, context = resetContextGeneration, path = window.location.pathname;
    const current = () => isCurrentSession(user, generation) && context === resetContextGeneration && path === window.location.pathname;
    try {
        const operationId = resetRequestId(user.uid, uid, false);
        if (!operationId) { usersStatus.textContent = "No reset operation identifier is saved for this account in this session."; return; }
        const token = await getIdToken(user);
        if (!current()) return;
        const url = new URL(RESET_OPERATOR_STATUS_ENDPOINT, window.location.origin);
        url.searchParams.set("operationId", operationId);
        const response = await fetch(url, { cache: "no-store", headers: { Authorization: `Bearer ${token}` } });
        if (!current()) return;
        const payload = await response.json().catch(() => ({}));
        if (!current()) return;
        usersStatus.textContent = response.ok && payload?.operation?.operationId === operationId && payload.operation.targetUid === uid
            ? resetOperationMessage(payload.operation) : resetMessage(response.status, payload.code, operationId);
    } catch { if (current()) usersStatus.textContent = "Reset status is unavailable. The security hold has not been released."; }
}

window.addEventListener("pagehide", () => {
    resetContextGeneration += 1;
    resetInFlight.clear();
    if (typeof clearOperatorTemporaryCredentials === "function") clearOperatorTemporaryCredentials();
});

function roleActionsFor(record) {
    if (record.status === "revoked") return [["reactivate", "Reactivate account"]];
    if (record.status !== "active") return [];
    if (record.role === "operator") {
        return [["promote", "Promote to Admin"], ["revoke", "Revoke access"]];
    }
    if (record.role === "admin") {
        return [["demote", "Demote to Operator"], ["revoke", "Revoke access"]];
    }
    return [];
}

async function loadStationsForTransitions() {
    if (stationsForTransitions) return stationsForTransitions;
    if (!activeUser) throw new Error("authentication-required");
    const user = activeUser;
    const generation = sessionGeneration;
    const token = await getIdToken(user);
    if (!isCurrentSession(user, generation)) return [];
    const response = await fetch(STATIONS_ENDPOINT, {
        method: "GET",
        headers: { Authorization: "Bearer ".concat(token) }
    });
    if (!isCurrentSession(user, generation)) return [];
    if (!response.ok) throw new Error(`station-list-http-${response.status}`);
    const payload = await response.json();
    if (!Array.isArray(payload?.stations) || payload.stations.some(station =>
        !station || typeof station.id !== "string" || typeof station.name !== "string")) {
        throw new Error("invalid-station-response");
    }
    return payload.stations;
}

async function refreshRoleStations(record, dialogGeneration, restoreFocus = false) {
    const version = stationListVersion;
    roleStationLoading = true;
    roleStationRetry.disabled = true;
    try {
        const stations = await loadStationsForTransitions();
        if (!roleDialog.open || transitionInProgress || selectedRecord !== record || dialogGeneration !== roleDialogGeneration || version !== stationListVersion) return;
        const selectedStation = roleStationSelect.value;
        const seen = new Set();
        stationsForTransitions = stations;
        roleStationSelect.replaceChildren(new Option("Select a police station", ""));
        for (const station of stations) {
            if (seen.has(station.id)) continue;
            seen.add(station.id);
            roleStationSelect.add(new Option(station.name, station.id));
        }
        if (seen.has(selectedStation)) roleStationSelect.value = selectedStation;
        const retryHadFocus = restoreFocus && (document.activeElement === roleStationRetry || document.activeElement === document.body);
        roleStationRetry.hidden = true;
        if (retryHadFocus) (roleStationField.hidden ? roleActionSelect : roleStationSelect).focus({ preventScroll: true });
        if (roleStatus.textContent.startsWith("Police stations could not be") || roleStatus.textContent === "Loading police stations…" || roleStatus.textContent === "No police stations available.") roleStatus.textContent = seen.size ? "" : "No police stations available.";
        else if (!seen.size && !roleStatus.textContent) roleStatus.textContent = "No police stations available.";
    } catch {
        if (roleDialog.open && !transitionInProgress && selectedRecord === record && dialogGeneration === roleDialogGeneration && version === stationListVersion) {
            roleStatus.textContent = roleStationSelect.options.length > 1
                ? "Police stations could not be refreshed. Previously loaded options may be out of date."
                : "Police stations could not be loaded. Retry to make Admin demotion available.";
            roleStationRetry.hidden = false;
        }
    } finally {
        if (dialogGeneration === roleDialogGeneration && version === stationListVersion) {
            roleStationLoading = false;
            roleStationRetry.disabled = transitionInProgress;
        }
    }
}

async function openRoleDialog(record) {
    if (transitionInProgress || roleDialog.open) return;
    const dialogGeneration = ++roleDialogGeneration;
    selectedRecord = record;
    pendingTransition = null;
    roleTarget.textContent = `${identityText(record)} — ${record.role}, ${record.status} · ${stationText(record)}`;
    roleStatus.textContent = "";
    roleStationLoading = false;
    roleStationRetry.hidden = true;
    roleStationRetry.disabled = false;
    roleReason.value = "";
    roleActionSelect.replaceChildren(new Option("Select an action", ""));
    for (const [value, label] of roleActionsFor(record)) {
        roleActionSelect.add(new Option(label, value));
    }
    roleStationSelect.replaceChildren(new Option("Loading police stations…", ""));
    roleStationField.hidden = true;
    roleStationSelect.required = false;
    roleSubmitButton.disabled = false;
    roleDialog.showModal();

    if (record.role === "admin" && record.status === "active") {
        await refreshRoleStations(record, dialogGeneration);
    }
}

function getSavedTransition(signature) {
    try {
        const saved = JSON.parse(sessionStorage.getItem(PENDING_TRANSITIONS_KEY) || "{}");
        const requestId = saved?.[signature];
        return typeof requestId === "string" ? requestId : null;
    } catch (error) {
        console.error("Could not read the pending role transition:", error?.name || "unknown");
        return null;
    }
}

function saveTransitionRequest(signature, requestId) {
    let saved = {};
    try {
        const parsed = JSON.parse(sessionStorage.getItem(PENDING_TRANSITIONS_KEY) || "{}");
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) saved = parsed;
        saved[signature] = requestId;
        sessionStorage.setItem(PENDING_TRANSITIONS_KEY, JSON.stringify(saved));
        return true;
    } catch (error) {
        console.error("Could not persist the pending role transition:", error?.name || "unknown");
        return false;
    }
}

function clearTransitionRequest(signature) {
    try {
        const saved = JSON.parse(sessionStorage.getItem(PENDING_TRANSITIONS_KEY) || "{}");
        if (!saved || typeof saved !== "object" || Array.isArray(saved)) return;
        delete saved[signature];
        sessionStorage.setItem(PENDING_TRANSITIONS_KEY, JSON.stringify(saved));
    } catch (error) {
        console.error("Could not clear the completed role transition:", error?.name || "unknown");
    }
}

function updateRoleActionControls() {
    const needsStation = roleActionSelect.value === "demote";
    roleStationField.hidden = !needsStation;
    roleStationSelect.required = needsStation;
    roleSubmitButton.disabled = transitionInProgress;
}

async function submitRoleTransition(event) {
    event.preventDefault();
    if (!selectedRecord || !activeUser || transitionInProgress) return;

    const action = roleActionSelect.value;
    const reason = roleReason.value.normalize("NFC").trim();
    const policeStationId = action === "demote" ? roleStationSelect.value : "";
    if (!action || !reason || Array.from(reason).length > 500 || (action === "demote" && !policeStationId)) {
        roleStatus.textContent = "Choose an action, enter a reason of 1 to 500 characters, and select a station when demoting to Operator.";
        return;
    }
    if (action === "revoke" && !window.confirm(`Revoke access for ${selectedRecord.uid}? The role record will be retained.`)) {
        return;
    }

    const signature = JSON.stringify([selectedRecord.uid, action, reason, policeStationId]);
    if (pendingTransition?.signature !== signature) {
        pendingTransition = {
            signature,
            requestId: getSavedTransition(signature) || crypto.randomUUID()
        };
        if (!saveTransitionRequest(signature, pendingTransition.requestId)) {
            roleStatus.textContent = "The request ID could not be saved for a safe retry. Enable session storage and retry.";
            pendingTransition = null;
            return;
        }
    }
    const requestId = pendingTransition.requestId;
    const body = {
        action,
        targetUid: selectedRecord.uid,
        reason,
        requestId,
        ...(action === "demote" ? { policeStationId } : {})
    };
    const user = activeUser;
    const generation = sessionGeneration;
    transitionInProgress = true;
    roleSubmitButton.disabled = true;
    roleCancelButton.disabled = true;
    roleActionSelect.disabled = true;
    roleStationSelect.disabled = true;
    roleReason.disabled = true;
    roleStationRetry.disabled = true;
    roleStatus.textContent = "Applying the server-authorized role change…";
    roleStatus.tabIndex = -1;
    roleStatus.focus();

    try {
        const send = async forceRefresh => {
            const token = await getIdToken(user, forceRefresh);
            if (!isCurrentSession(user, generation)) return null;
            return fetch(ROLE_TRANSITION_ENDPOINT, {
                method: "POST",
                headers: {
                    Authorization: "Bearer ".concat(token),
                    "Content-Type": "application/json",
                    "Idempotency-Key": requestId
                },
                body: JSON.stringify(body)
            });
        };
        let response = await send(false);
        if (!response || !isCurrentSession(user, generation)) return;
        if (response.status === 401) response = await send(true);
        if (!response || !isCurrentSession(user, generation)) return;

        const payload = await response.json().catch(() => ({}));
        if (!isCurrentSession(user, generation)) return;
        if (!response.ok) {
            roleStatus.textContent = typeof payload.error === "string"
                ? payload.error
                : "The role change was rejected. Review the current account state and retry if appropriate.";
            if (response.status === 401) roleStatus.textContent = "Your session could not be authenticated. Sign in again.";
            if (response.status === 403) roleStatus.textContent = payload.error || "An active Admin account is required.";
            if (response.status === 503) roleStatus.textContent = `${payload.error || "The transition outcome is incomplete."} Retry this same request before starting a different transition.`;
            else if (response.status === 408 || response.status >= 500) roleStatus.textContent = "The transition outcome is unknown. Retry with the same inputs and request ID before starting another change.";
            if (response.status === 409) void refreshUsers();
            return;
        }
        const expected = {
            promote: { role: "admin", status: "active", policeStationId: null },
            demote: { role: "operator", status: "active", policeStationId },
            revoke: { role: selectedRecord.role, status: "revoked", policeStationId: selectedRecord.policeStationId },
            reactivate: { role: selectedRecord.role, status: "active", policeStationId: selectedRecord.policeStationId }
        }[action];
        if (!payload?.user || payload.user.uid !== selectedRecord.uid
            || payload.user.role !== expected.role || payload.user.status !== expected.status
            || (payload.user.policeStationId || null) !== (expected.policeStationId || null)) {
            roleStatus.textContent = "The endpoint response did not confirm the requested account state. Retry this same request and verify the Users list.";
            return;
        }

        clearTransitionRequest(signature);
        pendingTransition = null;
        roleStatus.textContent = `${selectedRecord.uid} is now ${payload.user.status} ${payload.user.role}.`;
        roleDialog.close();
        refreshButton.focus({ preventScroll: true });
        void refreshUsers();
    } catch (error) {
        if (!isCurrentSession(user, generation)) return;
        console.error("Role transition request failed:", error);
        roleStatus.textContent = "The transition outcome is unknown. Retry with the same inputs and request ID before starting another change.";
    } finally {
        if (isCurrentSession(user, generation)) {
            transitionInProgress = false;
            roleSubmitButton.disabled = false;
            roleCancelButton.disabled = false;
            roleActionSelect.disabled = false;
            roleStationSelect.disabled = false;
            roleReason.disabled = false;
            roleStationRetry.disabled = roleStationLoading;
            if (roleDialog.open) roleSubmitButton.focus({ preventScroll: true });
            if (roleDialog.open && !stationsForTransitions && selectedRecord?.role === "admin" && selectedRecord.status === "active") {
                void refreshRoleStations(selectedRecord, roleDialogGeneration);
            }
        }
    }
}

function isCurrentSession(user, generation) {
    return generation === sessionGeneration && activeUser?.uid === user.uid
        && auth.currentUser?.uid === user.uid;
}

async function requestUserPage(user, generation, listGeneration, cursor, signal, forceRefresh = false) {
    const token = await getIdToken(user, forceRefresh);
    if (!isCurrentUsersList(user, generation, listGeneration)) return null;

    const url = new URL(USERS_ENDPOINT, window.location.origin);
    url.searchParams.set("limit", String(PAGE_SIZE));
    if (cursor) url.searchParams.set("pageToken", cursor);

    return fetch(url, {
        method: "GET",
        signal,
        headers: { Authorization: `Bearer ${token}` }
    });
}

function isCurrentUsersList(user, generation, listGeneration) {
    return isCurrentSession(user, generation) && listGeneration === usersListGeneration;
}

async function loadUsersPage({ retry = false } = {}) {
    if (!activeUser || requestInProgress || paginationTokenRejected) return;

    const user = activeUser;
    const generation = sessionGeneration;
    const listGeneration = usersListGeneration;
    const isCurrent = () => isCurrentUsersList(user, generation, listGeneration);
    const controller = new AbortController();
    usersRequestController = controller;
    const requestFocus = document.activeElement;
    const cursor = retry ? pageToken : (loadMoreRequested ? pageToken : null);
    const isNextPage = Boolean(cursor);
    requestInProgress = true;
    loadMoreRequested = false;
    retryButton.disabled = true;
    loadMoreButton.disabled = true;
    usersTableBody.setAttribute("aria-busy", "true");

    if (isNextPage) {
        setUsersStatus("Loading more users…", { loading: true, loadingMore: true });
    } else {
        usersTableBody.replaceChildren();
        loadedRecordCount = 0;
        loadedUserUids.clear();
        consumedPageTokens.clear();
        setUsersStatus("Loading user role records…", { loading: true });
        renderMessageRow("Loading user role records…");
    }

    try {
        let response;
        try {
            response = await requestUserPage(user, generation, listGeneration, cursor, controller.signal);
        } catch (error) {
            if (!isCurrent()) return;
            if (error?.code?.startsWith("auth/")) throw new Error("session-token-unavailable");
            throw new Error("endpoint-unavailable");
        }
        if (!response || !isCurrent()) return;

        if (response.status === 401) {
            try {
                response = await requestUserPage(user, generation, listGeneration, cursor, controller.signal, true);
            } catch (error) {
                if (error?.code?.startsWith("auth/")) throw new Error("session-token-unavailable");
                throw new Error("endpoint-unavailable");
            }
            if (!response || !isCurrent()) return;
        }

        if (response.status === 403) {
            usersTableBody.replaceChildren();
            pageToken = null;
            hasMore = false;
            loadedRecordCount = 0;
            loadedUserUids.clear();
            consumedPageTokens.clear();
            adminContent.hidden = true;
            accessStatus.textContent = "Access denied. An active admin account is required.";
            accessStatus.hidden = false;
            accessRetryButton.hidden = true;
            return;
        }
        if (response.status === 401) {
            throw new Error("session-unauthorized");
        }
        if (response.status === 400 && isNextPage) {
            paginationTokenRejected = true;
            throw new Error("pagination-token-rejected");
        }
        if (!response.ok) {
            throw new Error(`endpoint-http-${response.status}`);
        }

        const payload = await response.json();
        if (!isCurrent()) return;
        if (!payload || !Array.isArray(payload.users)
            || !(payload.nextPageToken === null || (typeof payload.nextPageToken === "string"
                && /^[A-Za-z0-9_-]{1,2000}$/.test(payload.nextPageToken)
                && payload.nextPageToken !== cursor && !consumedPageTokens.has(payload.nextPageToken)))
            || payload.users.some(record => !record || typeof record.uid !== "string" || !record.uid.trim()
                || !(record.role === null || typeof record.role === "string")
                || !(record.status === null || typeof record.status === "string")
                || !(record.policeStationId === null || typeof record.policeStationId === "string"))) {
            throw new Error("invalid-endpoint-response");
        }

        if (!isNextPage) usersTableBody.replaceChildren();
        appendUserRecords(payload.users);
        adminContent.hidden = false;
        accessStatus.hidden = true;
        accessRetryButton.hidden = true;
        if (cursor) consumedPageTokens.add(cursor);
        pageToken = payload.nextPageToken;
        hasMore = Boolean(pageToken);

        if (loadedRecordCount === 0 && !hasMore) {
            renderMessageRow("No user-role records were found.");
            setUsersStatus("No user-role records were found.");
        } else {
            setUsersStatus(`Showing ${loadedRecordCount} user-role record${loadedRecordCount === 1 ? "" : "s"}.`);
        }
    } catch (error) {
        if (!isCurrent()) return;
        console.error("Could not load Admin Panel user records:", error);
        const message = error?.message === "pagination-token-rejected"
            ? "The pagination token was rejected. Existing users are preserved. Reload users to restart the list."
            : error?.message === "endpoint-unavailable"
            ? "The Users service is unavailable. Check connectivity and retry."
            : error?.message === "session-unauthorized" || error?.message === "session-token-unavailable"
                ? "Your session could not be authenticated. Sign in again, then retry."
                : "User role records could not be loaded. Retry the request.";

        if (!isNextPage) {
            usersTableBody.replaceChildren();
            renderMessageRow(message);
        }
        setUsersStatus(message, { showRetry: true });
        if (adminContent.hidden) {
            accessStatus.textContent = `Admin access could not be verified. ${message}`;
            accessStatus.hidden = false;
            accessRetryButton.hidden = false;
        }
    } finally {
        if (isCurrentSession(user, generation)) {
            requestInProgress = false;
            usersRequestController = null;
            usersTableBody.setAttribute("aria-busy", "false");
            if (refreshRequested) {
                refreshRequested = false;
                refreshUsers();
            } else if (isCurrent()) {
                setUsersStatus(usersStatus.textContent, { showRetry: !retryButton.hidden });
                if ((loadMoreButton.hidden && document.activeElement === loadMoreButton)
                    || (retryButton.hidden && document.activeElement === retryButton)
                    || (document.activeElement === document.body
                        && ((requestFocus === loadMoreButton && loadMoreButton.hidden)
                            || (requestFocus === retryButton && retryButton.hidden)))) {
                    refreshButton.focus({ preventScroll: true });
                }
            }
        }
    }
}

function resetUsersForSession() {
    resetContextGeneration += 1;
    resetInFlight.clear();
    if (typeof clearOperatorTemporaryCredentials === "function") clearOperatorTemporaryCredentials();
    usersListGeneration += 1;
    usersRequestController?.abort();
    usersRequestController = null;
    pageToken = null;
    hasMore = false;
    loadMoreRequested = false;
    loadedRecordCount = 0;
    loadedUserUids.clear();
    consumedPageTokens.clear();
    paginationTokenRejected = false;
    requestInProgress = false;
    refreshRequested = false;
    stationsForTransitions = null;
    stationNames = null;
    stationNamesVersion += 1;
    stationListVersion += 1;
    selectedRecord = null;
    pendingTransition = null;
    transitionInProgress = false;
    roleDialogGeneration += 1;
    roleStationLoading = false;
    roleStationRetry.hidden = true;
    roleStationRetry.disabled = false;
    roleSubmitButton.disabled = false;
    roleCancelButton.disabled = false;
    roleActionSelect.disabled = false;
    roleStationSelect.disabled = false;
    roleReason.disabled = false;
    if (roleDialog.open) roleDialog.close();
    usersTableBody.replaceChildren();
    usersTableBody.setAttribute("aria-busy", "false");
    setUsersStatus("");
}

retryButton.addEventListener("click", () => {
    if (paginationTokenRejected) refreshUsers();
    else void loadUsersPage({ retry: true });
});

function refreshUsers() {
    // Invalidate synchronously, including responses whose JSON is still pending.
    usersListGeneration += 1;
    loadMoreRequested = false;
    if (requestInProgress) {
        refreshRequested = true;
        usersRequestController?.abort();
        return;
    }
    pageToken = null;
    hasMore = false;
    paginationTokenRejected = false;
    refreshRequested = false;
    void loadUsersPage();
}

refreshButton.addEventListener("click", refreshUsers);
window.addEventListener("caseTrackOperatorCreated", refreshUsers);
window.addEventListener("caseTrackPoliceStationsChanged", () => {
    stationsForTransitions = null;
    void refreshUserStationNames();
    stationListVersion += 1;
    if (roleDialog.open && !transitionInProgress && selectedRecord?.role === "admin" && selectedRecord.status === "active") {
        void refreshRoleStations(selectedRecord, roleDialogGeneration);
    }
});
accessRetryButton.addEventListener("click", () => {
    accessRetryButton.disabled = true;
    void loadUsersPage().finally(() => { accessRetryButton.disabled = false; });
});
roleActionSelect.addEventListener("change", updateRoleActionControls);
roleForm.addEventListener("submit", submitRoleTransition);
roleStationRetry.addEventListener("click", () => {
    if (roleDialog.open && selectedRecord && !transitionInProgress && !roleStationLoading) {
        roleStatus.textContent = "Loading police stations…";
        void refreshRoleStations(selectedRecord, roleDialogGeneration, document.activeElement === roleStationRetry);
    }
});
roleDialog.addEventListener("cancel", event => {
    if (transitionInProgress) event.preventDefault();
});
roleCancelButton.addEventListener("click", () => {
    if (!transitionInProgress) roleDialog.close();
});

loadMoreButton.addEventListener("click", () => {
    if (!hasMore || requestInProgress || paginationTokenRejected) return;
    loadMoreRequested = true;
    void loadUsersPage();
});

onAuthStateChanged(auth, user => {
    sessionGeneration += 1;
    activeUser = user;
    resetUsersForSession();
    adminContent.hidden = true;

    if (!user) {
        window.location.replace("login.html");
        return;
    }

    accessStatus.hidden = true;
    adminContent.hidden = true;
    accessStatus.textContent = "Verifying admin access…";
    accessStatus.hidden = false;
    void loadUsersPage();
    void refreshUserStationNames();
}, error => {
    sessionGeneration += 1;
    activeUser = null;
    resetUsersForSession();
    console.error("Could not determine signed-in account for Admin Panel:", error);
    adminContent.hidden = true;
    accessStatus.textContent = "Access could not be verified. The Admin Panel is unavailable.";
    accessStatus.hidden = false;
});
