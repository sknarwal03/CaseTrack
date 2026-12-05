'use strict';
// Offline planner only: no SDK, credentials, database or write/apply mode.
const fs=require('node:fs');
if(process.argv.length!==3)throw new Error('Usage: node scripts/plan-account-security-migration.cjs synthetic-snapshot.json');
const snapshot=JSON.parse(fs.readFileSync(process.argv[2],'utf8').replace(/^\uFEFF/,''));
if(snapshot.environment!=='synthetic-offline-fixture')throw new Error('Only an explicitly synthetic offline fixture is accepted by this rehearsal tool');
const result={mode:'DRY_RUN_ONLY',productionWrites:0,quiescenceProven:false,rolesRequiringReviewedInitialization:0,legacyOperationsInspectOnly:0,holdsPreserved:0,setupRecordsNeedingReviewedReissue:0,epochsRetained:true,proofSynthesized:false};
for(const role of snapshot.roles||[])if(!Number.isSafeInteger(role.securityRevision)||!Object.hasOwn(role,'passwordResetGateOwner'))result.rolesRequiringReviewedInitialization++;
for(const operation of snapshot.operations||[]){if(operation.schemaVersion===1)result.legacyOperationsInspectOnly++;if(!['completed','failed_safely_recovered'].includes(operation.phase))result.holdsPreserved++;}
for(const setup of snapshot.setup||[])if(setup.schemaVersion!==2)result.setupRecordsNeedingReviewedReissue++;
console.log(JSON.stringify(result,null,2));
