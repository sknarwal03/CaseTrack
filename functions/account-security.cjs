"use strict";
const { randomUUID } = require('node:crypto');
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const UID = /^[A-Za-z0-9_-]{1,128}$/;
const validUID=value=>typeof value==="string"&&UID.test(value);
const integer = n => Number.isSafeInteger(n) && n >= 0;
const timestamp = t => !!t && typeof t.toMillis === 'function' && Number.isFinite(t.toMillis());
const exact = (o, fields) => !!o && !Array.isArray(o) && typeof o === 'object' && Object.keys(o).length === fields.length && fields.every(k => Object.hasOwn(o,k));
const check = (ok, code='state_conflict', status=409) => { if (!ok) throw Object.assign(new Error(code), {code,status}); };
const increment = n => { check(integer(n) && integer(n+1)); return n+1; };
const admin = r => r?.role==='admin' && r.status==='active' && r.mustChangePassword!==true && r.policeStationId == null;
const revision = role => { check(integer(role?.securityRevision), 'security_migration_required',503); return increment(role.securityRevision); };
const markerValid = value => value === null || (exact(value,['operationId','executionId','securityEpoch']) && UUID.test(value.operationId) && UUID.test(value.executionId) && integer(value.securityEpoch));
const roleProof = role => integer(role?.securityRevision) && Object.hasOwn(role,'passwordResetGateOwner') && markerValid(role.passwordResetGateOwner);
const lockFields = 'schemaVersion epoch activeOperationId executionId actorUid state updatedAt operationKind'.split(' ');
const kinds = ['password_reset','role_transition','operator_provisioning','first_password_change','setup_completion','self_password_change'];
function validLock(l) { return exact(l,lockFields) && l.schemaVersion===1 && integer(l.epoch) && validUID(l.actorUid) && timestamp(l.updatedAt) && ['idle','locked','recovery_required'].includes(l.state) && (l.state==='idle' ? l.activeOperationId===null && l.executionId===null && l.operationKind===null : UUID.test(l.activeOperationId) && UUID.test(l.executionId) && kinds.includes(l.operationKind)); }
const idle = (l, actorUid, ts, epoch=l.epoch) => ({schemaVersion:1,epoch,activeOperationId:null,executionId:null,actorUid,state:'idle',updatedAt:ts(),operationKind:null});
function available(snapshot) { check(!snapshot.exists || (validLock(snapshot.data()) && snapshot.data().state==='idle'),'account_security_hold'); }
function acquire(snapshot, {operationId,executionId,actorUid,operationKind}, ts) { available(snapshot); check(UUID.test(operationId)&&UUID.test(executionId)&&validUID(actorUid)&&kinds.includes(operationKind)); return {schemaVersion:1,epoch:increment(snapshot.exists?snapshot.data().epoch:0),activeOperationId:operationId,executionId,actorUid,state:'locked',updatedAt:ts(),operationKind}; }
function owns(l, c) { return validLock(l)&&l.state==='locked'&&l.epoch===c.securityEpoch&&l.activeOperationId===c.operationId&&l.executionId===c.executionId&&l.actorUid===c.actorUid&&l.operationKind===c.operationKind; }
const tokenLifetime = 86400000;
function validToken(t) {
 if(!t||t.schemaVersion!==2||!integer(t.issuedSecurityEpoch)||!['initial_setup','password_recovery'].includes(t.purpose)||!['issued','consuming','used','revoked'].includes(t.status)||!Number.isFinite(t.issuedAt)||!Number.isFinite(t.expiresAt)||t.expiresAt<=t.issuedAt||t.expiresAt-t.issuedAt>tokenLifetime||!timestamp(t.updatedAt))return false;
 const base=['schemaVersion','issuedSecurityEpoch','purpose','status','issuedAt','expiresAt','updatedAt'];
 const consuming=['attemptId','securityOperationId','securityExecutionId','securityEpoch','consumingAt'];
 const failure=['completionFailureStage','completionFailureAt'];
 const allowed=[...base,...(['issued','consuming'].includes(t.status)?['tokenHash']:[]),...(['consuming','used'].includes(t.status)?consuming:[]),...(t.status==='used'?['usedAt']:[]),...failure];
 if(Object.keys(t).some(k=>!allowed.includes(k))||base.some(k=>!Object.hasOwn(t,k)))return false;
 if(['issued','consuming'].includes(t.status)&&!/^[a-f0-9]{64}$/.test(t.tokenHash))return false;
 if(['consuming','used'].includes(t.status)&&(!UUID.test(t.attemptId)||t.attemptId!==t.securityOperationId||!UUID.test(t.securityExecutionId)||!integer(t.securityEpoch)||!Number.isFinite(t.consumingAt)))return false;
 if(t.status==='used'&&!Number.isFinite(t.usedAt))return false;
 if(Object.hasOwn(t,'completionFailureStage')||Object.hasOwn(t,'completionFailureAt'))if(!['auth_account_recheck_failed','auth_update_failed','finalization_failed'].includes(t.completionFailureStage)||!Number.isFinite(t.completionFailureAt))return false;
 return true;
}
function setupAllowsReset(snapshot, now=Date.now()) { if(!snapshot.exists)return true; const t=snapshot.data(); return validToken(t) && (['used','revoked'].includes(t.status) || (t.status==='issued'&&t.expiresAt<=now)); }
const attemptFields='schemaVersion operationId executionId actorUid targetUid securityEpoch operationKind phase passwordOutcome createdAt updatedAt completedAt failureCode'.split(' ');
function validAttempt(a) { return exact(a,attemptFields)&&a.schemaVersion===1&&UUID.test(a.operationId)&&UUID.test(a.executionId)&&validUID(a.actorUid)&&validUID(a.targetUid)&&integer(a.securityEpoch)&&['self_password_change','setup_completion'].includes(a.operationKind)&&['reserved','password_update_intent','password_update_confirmed','completed','recovery_required'].includes(a.phase)&&['not_attempted','confirmed','unknown'].includes(a.passwordOutcome)&&[null,'authorization_changed','ownership_lost','target_changed','service_outcome_unknown','finalization_failed'].includes(a.failureCode)&&timestamp(a.createdAt)&&timestamp(a.updatedAt)&&(a.phase==='completed'?timestamp(a.completedAt)&&a.passwordOutcome==='confirmed':a.completedAt===null)&&(a.phase!=='reserved'||a.passwordOutcome==='not_attempted')&&(a.phase!=='password_update_intent'||a.passwordOutcome==='unknown')&&(a.phase!=='password_update_confirmed'||a.passwordOutcome==='confirmed'); }
const attempt = (ctx,ts) => ({schemaVersion:1,...ctx,phase:'reserved',passwordOutcome:'not_attempted',createdAt:ts(),updatedAt:ts(),completedAt:null,failureCode:null});
const authorityFields='schemaVersion enabled authorizedAdminUids revision updatedBy updatedAt approvalReference'.split(' ');
const uidList = a => Array.isArray(a)&&a.length<=20&&new Set(a).size===a.length&&a.every(u=>typeof u==='string'&&UID.test(u));
const referenceValid = r => typeof r==='string' && /^[A-Za-z0-9][A-Za-z0-9._:/-]{0,99}$/.test(r);
function validAuthority(a) { return exact(a,authorityFields)&&a.schemaVersion===1&&typeof a.enabled==='boolean'&&uidList(a.authorizedAdminUids)&&integer(a.revision)&&a.revision>=1&&validUID(a.updatedBy)&&timestamp(a.updatedAt)&&referenceValid(a.approvalReference); }
function createSelfPasswordSecurity({db,auth,fieldValue,uuid=randomUUID,now=Date.now,readPasswordPolicy=async()=>{const config=await auth.projectConfigManager().getProjectConfig();return config.passwordPolicyConfig;}}) {
 const roleRef=uid=>db.collection('userRoles').doc(uid), lockRef=uid=>db.collection('accountSecurityOperations').doc(uid), ts=()=>fieldValue.serverTimestamp();
 return {async execute(claims,requestId,password){
  check(validUID(claims?.uid)&&UUID.test(requestId),'invalid_request',400);
  check(!claims.firebase?.tenant,'ineligible_caller',403);
  check(integer(claims.auth_time)&&now()/1000-claims.auth_time>=0&&now()/1000-claims.auth_time<=300&&claims.firebase?.sign_in_provider==='password','recent_authentication_required',401);
  check(typeof password==='string'&&Array.from(password).length>=12&&Array.from(password).length<=128,'invalid_password',422);
  let policy;try{policy=await readPasswordPolicy();}catch{check(false,'password_policy_unavailable',503);}
  require('./password-policy.cjs').validatePasswordPolicy(password,policy);
  const uid=claims.uid, executionId=uuid(), ref=lockRef(uid).collection('attempts').doc(requestId); let ctx;
  const authorize=async(tx)=>{const r=await tx.get(roleRef(uid)); check(admin(r.data())||(r.data()?.role==='operator'&&r.data().status==='active'&&r.data().mustChangePassword!==true),'ineligible_caller',403);check(roleProof(r.data()),'security_migration_required',503); if(r.data().role==='operator'){const station=await tx.get(db.collection('policeStations').doc(r.data().policeStationId));check(station.exists&&typeof station.data().name==='string'&&station.data().name.trim(),'ineligible_caller',403);}return r.data();};
  try {
   const account=await auth.getUser(uid);check(!account.disabled,'ineligible_caller',403);
   const replay=await db.runTransaction(async tx=>{const r=await authorize(tx);const [l,a,s]=await Promise.all([tx.get(lockRef(uid)),tx.get(ref),tx.get(db.collection('operatorSetupActionCodes').doc(uid))]); if(a.exists){check(validAttempt(a.data())&&a.data().operationId===requestId&&a.data().actorUid===uid&&a.data().targetUid===uid&&a.data().operationKind==='self_password_change');return a.data();}check(setupAllowsReset(s,now()),'setup_in_progress'); const lock=acquire(l,{operationId:requestId,executionId,actorUid:uid,operationKind:'self_password_change'},ts);ctx={operationId:requestId,executionId,actorUid:uid,targetUid:uid,securityEpoch:lock.epoch,operationKind:'self_password_change'};tx.set(lockRef(uid),lock);tx.update(roleRef(uid),{securityRevision:revision(r),updatedAt:ts()});tx.create(ref,attempt(ctx,ts));return null;});
   if(replay)return {operationId:requestId,phase:replay.phase,credentialsAvailable:false};
   const transition=async(from,to)=>db.runTransaction(async tx=>{const r=await authorize(tx);const [l,a]=await Promise.all([tx.get(lockRef(uid)),tx.get(ref)]);check(owns(l.data(),ctx)&&validAttempt(a.data())&&a.data().operationId===requestId&&a.data().targetUid===uid&&a.data().actorUid===uid&&a.data().securityEpoch===ctx.securityEpoch&&a.data().operationKind==='self_password_change'&&a.data().phase===from&&a.data().executionId===executionId,'ownership_lost');tx.update(ref,{phase:to,passwordOutcome:to==='password_update_intent'?'unknown':'confirmed',updatedAt:ts(),...(to==='completed'?{completedAt:ts()}: {})});if(to==='completed'){tx.set(lockRef(uid),idle(l.data(),uid,ts));tx.update(roleRef(uid),{securityRevision:revision(r),updatedAt:ts()});}});
   await transition('reserved','password_update_intent');
   await db.runTransaction(async tx=>{await authorize(tx);const [l,a]=await Promise.all([tx.get(lockRef(uid)),tx.get(ref)]);check(owns(l.data(),ctx)&&a.data()?.phase==='password_update_intent','ownership_lost');});
   await auth.updateUser(uid,{password});
   await transition('password_update_intent','password_update_confirmed');
   check(!(await auth.getUser(uid)).disabled,'target_changed');
   await transition('password_update_confirmed','completed');return {operationId:requestId,completed:true};
  }catch(error){if(ctx){try{await db.runTransaction(async tx=>{const [l,a]=await Promise.all([tx.get(lockRef(uid)),tx.get(ref)]);if(!validAttempt(a.data())||a.data().executionId!==executionId||a.data().phase==='completed')return;tx.update(ref,{phase:'recovery_required',failureCode:'service_outcome_unknown',updatedAt:ts()});if(owns(l.data(),ctx))tx.update(lockRef(uid),{state:'recovery_required',updatedAt:ts()});});}catch{}}throw error;}
 }};
}
module.exports={UUID,UID,validUID,integer,timestamp,exact,check,increment,admin,revision,roleProof,markerValid,validLock,idle,available,acquire,owns,validToken,setupAllowsReset,validAttempt,attempt,validAuthority,uidList,referenceValid,createSelfPasswordSecurity};
