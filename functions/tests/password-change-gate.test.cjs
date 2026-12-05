"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");

test("saveFirMaster server authorization enforces pending password gate for Admin and Operator", () => {
    const context = { module: { exports: {} }, require };
    vm.createContext(context);
    vm.runInContext(fs.readFileSync(path.join(__dirname, "../save-fir-master.js"), "utf8")
        + "\nmodule.exports.reviewAuthorization = assertAuthorizedRole;", context);
    class ErrorResult extends Error { constructor(code) { super(code); this.code = code; } }
    const station = { exists: true, data: () => ({ name: "Synthetic Station" }) };
    for (const role of ["admin", "operator"]) {
        const record = { role, status: "active", ...(role === "operator" ? { policeStationId: "synthetic-station" } : {}) };
        const check = mustChangePassword => context.module.exports.reviewAuthorization({ exists: true, data: () => ({ ...record, mustChangePassword }) },
            station, { policeStationId: "synthetic-station" }, ErrorResult);
        assert.doesNotThrow(() => check(false));
        assert.throws(() => check(true), error => error.code === "permission-denied");
    }
});
