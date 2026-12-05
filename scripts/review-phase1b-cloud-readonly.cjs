"use strict";
// Owner-authorized metadata review only. No deploy, setIamPolicy, Rules write,
// Firestore document access or Auth-account API is called.
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const cli = path.join(process.env.APPDATA || "", "npm/node_modules/firebase-tools/lib");
const project = JSON.parse(fs.readFileSync(".firebaserc", "utf8")).projects.default;
const result = { project, mode: "read-only Rules release/ruleset and project IAM metadata", rules: {}, iam: {} };
let stage = "load-cli";
const digest = text => createHash("sha256").update(text.replaceAll("\r\n", "\n").trim()).digest("hex");
async function main() {
    const { logger } = require(path.join(cli, "logger"));
    logger.silent = true;
    const auth = require(path.join(cli, "auth"));
    const { requireAuth } = require(path.join(cli, "requireAuth"));
    stage = "select-existing-cli-account";
    const account = auth.getProjectDefaultAccount(process.cwd());
    if (!account) throw new Error("no-cli-account");
    const options = { project, projectId: project, nonInteractive: true };
    stage = "authorize-existing-cli-account";
    auth.setActiveAccount(options, account); await requireAuth(options, true);
    stage = "read-rules-and-iam";
    const rules = require(path.join(cli, "gcp/rules"));
    try {
        const releases = await rules.listAllReleases(project);
        const release = releases.find(item => item.name === `projects/${project}/releases/cloud.firestore`);
        if (!release) result.rules = { status: "BLOCKED", reason: "no-default-firestore-release" };
        else {
            const files = await rules.getRulesetContent(release.rulesetName);
            const localHash = digest(fs.readFileSync("firestore.admin-panel.rules", "utf8"));
            result.rules = { status: "READ", releaseName: release.name, rulesetName: release.rulesetName,
                localHash, files: files.map(file => ({ name: file.name, hash: digest(file.content) })),
                matchesLocalCandidate: files.length === 1 && digest(files[0].content) === localHash,
                literalUnconditionalAllowDetected: files.some(file => /allow\s+(?:read\s*,\s*write|write)\s*:\s*if\s+true\s*;/.test(file.content)) };
        }
    } catch { result.rules = { status: "BLOCKED", reason: "rules-metadata-read-failed; no raw service response logged" }; }
    try {
        const policy = await require(path.join(cli, "gcp/resourceManager")).getIamPolicy(project);
        result.iam = { status: "READ", version: policy.version || 1,
            bindings: (policy.bindings || []).map(binding => ({ role: binding.role, principalCount: (binding.members || []).length,
                publicPrincipal: (binding.members || []).some(member => member === "allUsers" || member === "allAuthenticatedUsers"), conditional: Boolean(binding.condition) })),
            limits: "Project bindings only; no principal identities persisted; inherited policies, runtime service-account selection and privileged operational discipline are not proven." };
    } catch { result.iam = { status: "BLOCKED", reason: "project-iam-read-failed; no raw service response logged" }; }
}
main().catch(error => {
    const failure = { status: "BLOCKED", reason: "authenticated-read-only-review-unavailable", stage,
        errorType: ["Error", "TypeError", "FirebaseError"].includes(error?.name) ? error.name : "unavailable",
        accountAvailable: stage !== "select-existing-cli-account" };
    result.rules = failure;
    result.iam = { ...failure };
}).finally(() => {
    fs.writeFileSync("docs/admin-panel/phase-1b/integrated/cloud-readonly-review.json", JSON.stringify(result, null, 2) + "\n");
    console.log(JSON.stringify({ rules: result.rules.status, localRulesMatch: result.rules.matchesLocalCandidate ?? null, iam: result.iam.status }));
});
