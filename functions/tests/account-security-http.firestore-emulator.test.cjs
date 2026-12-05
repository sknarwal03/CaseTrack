'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{randomUUID}=require('node:crypto'),http=require('node:http');
const fs=require('node:fs'),path=require('node:path');
const configured=/^demo-/.test(process.env.GCLOUD_PROJECT||'')&&/^(127\.0\.0\.1|localhost):\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST||'')&&/^(127\.0\.0\.1|localhost):\d+$/.test(process.env.FIREBASE_AUTH_EMULATOR_HOST||'');
test('Authenticated real HTTP exported handlers and direct Auth bypass under a security hold',{skip:!configured,timeout:90000},async()=>{
 process.env.FUNCTIONS_EMULATOR='true';
 const express=require('express');
 const exports=require('../index.js');
 const {getAuth}=require('firebase-admin/auth'),{getFirestore,FieldValue}=require('firebase-admin/firestore');
 const {createPasswordResetSecurity}=require('../password-reset-security.cjs');
 const db=getFirestore(),auth=getAuth(),app=express();app.use(express.json());
 for(const name of ['changeOwnPassword','resetOperatorPassword','getPasswordResetOperation','reconcilePasswordResetOperation','completeOperatorFirstPasswordChange','manageUserRole','createOperator'])app.all('/'+name,exports[name]);
 const server=http.createServer(app);await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}`;
 const actor='admin-'+randomUUID(),target='operator-'+randomUUID(),station='station-'+randomUUID();const email=uid=>`${uid}@example.test`;const initial='Synthetic-in-memory-'+randomUUID()+'!';
 const signIn=async(uid,password)=>{const r=await fetch(`http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=fake-key`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:email(uid),password,returnSecureToken:true})});const b=await r.json();assert.equal(r.status,200);return b.idToken;};
 const request=async(name,token,body,id)=>{const r=await fetch(base+'/'+name,{method:body?'POST':'GET',headers:{Origin:'http://127.0.0.1:5174','Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`} : {}),...(id?{'Idempotency-Key':id}:{})},...(body?{body:JSON.stringify(body)}:{})});return {status:r.status,cache:r.headers.get('cache-control'),body:await r.json()};};
 try{
  await auth.createUser({uid:actor,email:email(actor),password:initial});await auth.createUser({uid:target,email:email(target),password:initial});
  await db.collection('policeStations').doc(station).set({name:'Synthetic integration station'});
  await db.collection('userRoles').doc(actor).set({role:'admin',status:'active',securityRevision:0,passwordResetGateOwner:null});
  await db.collection('userRoles').doc(target).set({role:'operator',status:'active',policeStationId:station,mustChangePassword:false,securityRevision:0,passwordResetGateOwner:null});
  await db.collection('systemControl').doc('adminGovernance').set({schemaVersion:1,activeAdminCount:2});
  const adminToken=await signIn(actor,initial),operatorToken=await signIn(target,initial);
  const expiredParts=adminToken.split('.');const expiredClaims=JSON.parse(Buffer.from(expiredParts[1],'base64url').toString());expiredClaims.exp=1;expiredParts[1]=Buffer.from(JSON.stringify(expiredClaims)).toString('base64url');
  const expiredId=randomUUID();assert.equal((await request('changeOwnPassword',expiredParts.join('.'),{requestId:expiredId,newPassword:'Synthetic-only-Password!'},expiredId)).status,401);
  const shortId=randomUUID();assert.equal((await request('changeOwnPassword',adminToken,{requestId:shortId,newPassword:'x'.repeat(11)},shortId)).status,422);
  const injectedId=randomUUID();assert.equal((await request('changeOwnPassword',adminToken,{requestId:injectedId,newPassword:'Synthetic-only-Password!',uid:target},injectedId)).status,400);
  const denied=await request('resetOperatorPassword',operatorToken,{uid:target,requestId:randomUUID()},randomUUID());assert.equal(denied.status,403);
  const id=randomUUID(),newPassword='Synthetic-new-'+randomUUID()+'!';
  const changed=await request('changeOwnPassword',operatorToken,{requestId:id,newPassword},id);assert.equal(changed.status,200);assert.equal(changed.body.completed,true);assert.match(changed.cache,/no-store/);
  const fresh=await signIn(target,newPassword);
  const replay=await request('changeOwnPassword',fresh,{requestId:id,newPassword:'Synthetic-unused-'+randomUUID()+'!'},id);assert.equal(replay.status,200);assert.equal(replay.body.credentialsAvailable,false);
  const resetId=randomUUID();const closed=await request('resetOperatorPassword',adminToken,{uid:target,requestId:resetId},resetId);assert.equal(closed.status,503);assert.equal(closed.body.code,'coordination_cutover_required');
  // Test-only core injection, no production flag/environment override exists.
  const core=createPasswordResetSecurity({db,auth,fieldValue:FieldValue,coordinatedWritersReady:()=>true});
  const reset=await core.execute(actor,target,randomUUID());assert.equal(reset.status,200);
  const status=await request('getPasswordResetOperation?operationId='+reset.operation.operationId,adminToken);assert.equal(status.status,200);assert.equal(status.body.operation.credentialsAvailable,false);assert.equal(status.body.temporaryPassword,undefined);
  const blockedStatus=await request('getPasswordResetOperation?operationId='+reset.operation.operationId,fresh);assert.notEqual(blockedStatus.status,200);
  const gatedToken=await signIn(target,reset.temporaryPassword);
  const finalPassword='Synthetic-final-'+randomUUID()+'!';const firstChange=await request('completeOperatorFirstPasswordChange',gatedToken,{password:finalPassword});assert.equal(firstChange.status,200);assert.equal((await db.collection('userRoles').doc(target).get()).data().mustChangePassword,false);
  const heldUid='held-'+randomUUID();await auth.createUser({uid:heldUid,email:email(heldUid),password:initial});
  await db.collection('userRoles').doc(heldUid).set({role:'operator',status:'active',policeStationId:station,mustChangePassword:true,securityRevision:0,passwordResetGateOwner:null});
  await db.collection('accountSecurityOperations').doc(heldUid).set({schemaVersion:1,epoch:1,activeOperationId:randomUUID(),executionId:randomUUID(),actorUid:heldUid,state:'recovery_required',updatedAt:FieldValue.serverTimestamp(),operationKind:'first_password_change'});
  const heldToken=await signIn(heldUid,initial);const deniedFirst=await request('completeOperatorFirstPasswordChange',heldToken,{password:'Synthetic-never-applied-'+randomUUID()+'!'});assert.ok([409,503].includes(deniedFirst.status));await signIn(heldUid,initial);
  for(const action of ['promote','demote']){const rid=randomUUID();const body={action,targetUid:target,reason:'Synthetic HTTP integration',requestId:rid,...(action==='demote'?{policeStationId:station}:{})};assert.equal((await request('manageUserRole',adminToken,body,rid)).status,201);}
  const createId=randomUUID(),createBody={email:'created-'+randomUUID()+'@example.test',policeStationId:station,requestId:createId};
  const created=await request('createOperator',adminToken,createBody,createId);assert.equal(created.status,201);assert.equal(typeof created.body.temporaryPassword,'string');
  const createdReplay=await request('createOperator',adminToken,createBody,createId);assert.equal(createdReplay.status,200);assert.equal(createdReplay.body.temporaryPassword,undefined);assert.equal(createdReplay.body.credentialsAvailable,false);
  // R7 counterexample: real direct Firebase Auth endpoint ignores a valid Firestore hold.
  const directToken=await signIn(target,finalPassword),holdId=randomUUID();
  await db.collection('accountSecurityOperations').doc(target).set({schemaVersion:1,epoch:99,activeOperationId:holdId,executionId:randomUUID(),actorUid:actor,state:'recovery_required',updatedAt:FieldValue.serverTimestamp(),operationKind:'password_reset'});
  const bypassPassword='Synthetic-direct-'+randomUUID()+'!';
  const direct=await fetch(`http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com/v1/accounts:update?key=fake-key`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:directToken,password:bypassPassword,returnSecureToken:true})});
  assert.equal(direct.status,200);await signIn(target,bypassPassword);assert.equal((await db.collection('accountSecurityOperations').doc(target).get()).data().state,'recovery_required');
  const malformedId=randomUUID();assert.equal((await request('changeOwnPassword',directToken,{requestId:malformedId,newPassword:'Synthetic-only-Password!'},randomUUID())).status,400);
  await auth.revokeRefreshTokens(actor);
  assert.equal((await request('getPasswordResetOperation?operationId='+reset.operation.operationId,adminToken)).status,401);
  const reconciliationId=randomUUID();assert.equal((await request('reconcilePasswordResetOperation',adminToken,{operationId:reset.operation.operationId,expectedSecurityEpoch:1,action:'close_pre_auth_hold',reason:'pre_auth_stalled',reconciliationId},reconciliationId)).status,401);
  const evidence={expiredBearerFixture:'PASS; emulator token expiry fixture, not forged production JWT',firstChangeHoldDenial:'PASS',revokedReconciliationGuard:'PASS',revokedSession:'PASS',actualRolePromotionDemotion:'PASS',actualProvisioningReplay:'PASS',environment:'loopback demo Auth/Firestore; real Express HTTP; actual exported handlers',authenticatedSettings:'PASS',metadataStatus:'PASS',firstPasswordChange:'PASS',productionResetGate:'CLOSED',resetCompletion:'direct core injection only; not production HTTP enablement',directAuthMutationUnderHold:'SUCCEEDED; global prevention NOT ESTABLISHED',noCredentialsPersisted:true};
  fs.writeFileSync(path.join(__dirname,'../../docs/admin-panel/phase-1b/integrated/authenticated-results.json'),JSON.stringify(evidence,null,2)+'\n');
 }finally{await new Promise(r=>server.close(r));}
});
