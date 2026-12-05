"use strict";
const { spawnSync } = require("node:child_process");
if (!/^demo-/.test(process.env.GCLOUD_PROJECT || "")
    || !/^(127\.0\.0\.1|localhost):\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST || "")
    || !/^(127\.0\.0\.1|localhost):\d+$/.test(process.env.FIREBASE_AUTH_EMULATOR_HOST || "")) {
    throw new Error("Refusing tests outside explicit loopback demo emulators");
}
const all=process.argv.includes('--all-functions');
const suites = all ? [require('node:fs').readdirSync('functions/tests').filter(f=>f.endsWith('.test.cjs')).map(f=>'functions/tests/'+f)] : process.env.GCLOUD_PROJECT === "demo-casetrack-password-b3" ? [
    ["functions/tests/password-setup-completion.firestore-emulator.test.cjs"]
] : [
    ["test/firestore-authorization.rules.test.mjs", "test/password-reset.rules.test.mjs"],
    ["functions/tests/password-reset.firestore-emulator.test.cjs"],
    ["functions/tests/account-security-http.firestore-emulator.test.cjs"],
    ["functions/tests/operator-email.firestore-emulator.test.cjs", "functions/tests/password-setup.firestore-emulator.test.cjs"]
];
if(process.argv.includes('--rules'))suites.unshift(['test/firestore-authorization.rules.test.mjs','test/password-reset.rules.test.mjs']);
for (const files of suites) {
    // Run Rules files sequentially: each loads its own Rules/fixture setup.
    const result = spawnSync(process.execPath, ["--test", "--test-concurrency=1", ...files], { stdio: "inherit", env: process.env });
    if (result.status !== 0) process.exit(result.status || 1);
}
