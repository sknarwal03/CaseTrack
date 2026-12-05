'use strict';
const S=require('./account-security.cjs');
const fields='schemaVersion action reconciliationAction operationId reconciliationId executionId actorUid targetUid expectedSecurityEpoch observedSecurityEpoch resultingSecurityEpoch authorityRevision gateSecurityRevision resultingSecurityRevision previousPhase newPhase reason occurredAt'.split(' ');
function validEvent(a){return S.exact(a,fields)&&a.schemaVersion===1&&a.action==='password_reset_reconciled'&&a.reconciliationAction==='close_pre_auth_hold'&&['operationId','reconciliationId','executionId'].every(k=>S.UUID.test(a[k]))&&S.UID.test(a.actorUid)&&S.UID.test(a.targetUid)&&['expectedSecurityEpoch','observedSecurityEpoch','resultingSecurityEpoch','gateSecurityRevision','resultingSecurityRevision'].every(k=>S.integer(a[k]))&&a.observedSecurityEpoch===a.expectedSecurityEpoch&&a.resultingSecurityEpoch===a.expectedSecurityEpoch+1&&a.resultingSecurityRevision===a.gateSecurityRevision+1&&S.integer(a.authorityRevision)&&a.authorityRevision>=1&&['pending','recovery_required'].includes(a.previousPhase)&&a.newPhase==='failed_safely_recovered'&&['pre_auth_stalled','pre_auth_failure'].includes(a.reason)&&S.timestamp(a.occurredAt);}
function createReconciliation({db,fieldValue,validOperation}){
 const role=uid=>db.collection('userRoles').doc(uid),opRef=id=>db.collection('passwordResetOperations').doc(id),lock=uid=>db.collection('accountSecurityOperations').doc(uid),ts=()=>fieldValue.serverTimestamp();
 return async(actorUid,input)=>{
  S.check(S.exact(input,['operationId','expectedSecurityEpoch','action','reason','reconciliationId'])&&S.UUID.test(input.operationId)&&S.UUID.test(input.reconciliationId)&&S.integer(input.expectedSecurityEpoch)&&input.action==='close_pre_auth_hold'&&['pre_auth_stalled','pre_auth_failure'].includes(input.reason),'invalid_reconciliation',400);
  const perform=async tx=>{
   const [actor,authority,operation]=await Promise.all([tx.get(role(actorUid)),tx.get(db.collection('systemControl').doc('passwordResetAuthorities')),tx.get(opRef(input.operationId))]);
   const config=authority.data(),op=operation.data();
   S.check(S.admin(actor.data())&&S.validAuthority(config)&&config.enabled&&config.authorizedAdminUids.includes(actorUid),'authority_required',403);
   S.check(validOperation(op)&&op.schemaVersion===2&&op.requestId===input.operationId);
   const eventRef=role(op.targetUid).collection('history').doc(`${op.requestId}-reconciled-${input.reconciliationId}`);
   const [parent,target,setup,event]=await Promise.all([tx.get(lock(op.targetUid)),tx.get(role(op.targetUid)),tx.get(db.collection('operatorSetupActionCodes').doc(op.targetUid)),tx.get(eventRef)]);
   const l=parent.data(),r=target.data();
   if(event.exists){const a=event.data();S.check(validEvent(a)&&a.actorUid===actorUid&&a.operationId===input.operationId&&a.reconciliationId===input.reconciliationId&&a.reconciliationAction===input.action&&a.reason===input.reason&&a.expectedSecurityEpoch===input.expectedSecurityEpoch&&a.targetUid===op.targetUid&&a.executionId===op.executionId&&a.gateSecurityRevision===op.gateSecurityRevision,'reconciliation_binding_conflict');S.check(op.phase==='failed_safely_recovered');return {operationId:op.requestId,phase:op.phase};}
   S.check(S.validLock(l)&&['locked','recovery_required'].includes(l.state)&&l.operationKind==='password_reset'&&l.activeOperationId===op.requestId&&l.executionId===op.executionId&&l.actorUid===op.actorUid&&l.epoch===op.securityEpoch&&l.epoch===input.expectedSecurityEpoch,'ownership_lost');
   S.check(['pending','recovery_required'].includes(op.phase)&&op.step==='reserved'&&op.passwordOutcome==='not_attempted'&&op.revocationOutcome==='not_attempted');
   S.check(r?.role==='operator'&&r.status==='active'&&(r.policeStationId??null)===op.originalPoliceStationId&&r.mustChangePassword===true&&S.roleProof(r)&&r.securityRevision===op.gateSecurityRevision&&r.passwordResetGateOwner?.operationId===op.requestId&&r.passwordResetGateOwner?.executionId===op.executionId&&r.passwordResetGateOwner?.securityEpoch===op.securityEpoch,'target_changed');
   S.check(S.setupAllowsReset(setup),'setup_in_progress');const nextEpoch=S.increment(l.epoch),nextRevision=S.revision(r);
   tx.update(role(op.targetUid),{mustChangePassword:op.originalMustChangePassword,passwordResetGateOwner:null,securityRevision:nextRevision,updatedAt:ts()});
   tx.set(lock(op.targetUid),S.idle(l,l.actorUid,ts,nextEpoch));tx.update(opRef(op.requestId),{phase:'failed_safely_recovered',updatedAt:ts()});
   tx.create(eventRef,{schemaVersion:1,action:'password_reset_reconciled',reconciliationAction:input.action,operationId:op.requestId,reconciliationId:input.reconciliationId,executionId:op.executionId,actorUid,targetUid:op.targetUid,expectedSecurityEpoch:input.expectedSecurityEpoch,observedSecurityEpoch:l.epoch,resultingSecurityEpoch:nextEpoch,authorityRevision:config.revision,gateSecurityRevision:op.gateSecurityRevision,resultingSecurityRevision:nextRevision,previousPhase:op.phase,newPhase:'failed_safely_recovered',reason:input.reason,occurredAt:ts()});
   return {operationId:op.requestId,phase:'failed_safely_recovered'};
  };
  try{return await db.runTransaction(perform);}catch(original){
   // Read-only acknowledgement after an uncertain commit; never repeat the transition.
   try{return await db.runTransaction(async tx=>{
    const [actor,authority,operation]=await Promise.all([tx.get(role(actorUid)),tx.get(db.collection('systemControl').doc('passwordResetAuthorities')),tx.get(opRef(input.operationId))]);
    const config=authority.data(),op=operation.data();S.check(S.admin(actor.data())&&S.validAuthority(config)&&config.enabled&&config.authorizedAdminUids.includes(actorUid),'authority_required',403);S.check(validOperation(op)&&op.schemaVersion===2&&op.phase==='failed_safely_recovered');
    const eventRef=role(op.targetUid).collection('history').doc(`${op.requestId}-reconciled-${input.reconciliationId}`);
    const [event,parent,target]=await Promise.all([tx.get(eventRef),tx.get(lock(op.targetUid)),tx.get(role(op.targetUid))]);const a=event.data(),l=parent.data(),r=target.data();
    S.check(validEvent(a)&&a.actorUid===actorUid&&a.operationId===input.operationId&&a.reconciliationId===input.reconciliationId&&a.reason===input.reason&&a.reconciliationAction===input.action&&a.expectedSecurityEpoch===input.expectedSecurityEpoch&&a.executionId===op.executionId&&a.targetUid===op.targetUid&&a.gateSecurityRevision===op.gateSecurityRevision);
    S.check(S.validLock(l)&&l.state==='idle'&&l.epoch===a.resultingSecurityEpoch&&r?.securityRevision===a.resultingSecurityRevision&&r.passwordResetGateOwner===null&&r.mustChangePassword===op.originalMustChangePassword&&r.role===op.originalRole&&r.status===op.originalStatus&&(r.policeStationId??null)===op.originalPoliceStationId);
    return {operationId:op.requestId,phase:op.phase};
   });}catch{throw original;}
  }
 };
}
module.exports={createReconciliation,validEvent};
