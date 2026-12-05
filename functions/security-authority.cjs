'use strict';
const S=require('./account-security.cjs');
// Internal only. The injected executor verifier must be supplied by a separately
// owner-authorized tool. No HTTP export, default allowlist, or inferred identity.
function createAuthorityManager({db,fieldValue,verifyExecutor}){return async(credential,input)=>{
 const actorUid=await verifyExecutor(credential);S.check(S.validUID(actorUid),'executor_required',403);
 S.check(S.exact(input,['changeId','enabled','authorizedAdminUids','expectedRevision','approvalReference'])&&S.UUID.test(input.changeId)&&typeof input.enabled==='boolean'&&S.uidList(input.authorizedAdminUids)&&S.integer(input.expectedRevision)&&S.referenceValid(input.approvalReference),'invalid_authority_change',400);
 const ref=db.collection('systemControl').doc('passwordResetAuthorities'),eventRef=ref.collection('history').doc(input.changeId),ts=()=>fieldValue.serverTimestamp();
 return db.runTransaction(async tx=>{const [current,event]=await Promise.all([tx.get(ref),tx.get(eventRef)]);const old=current.data();S.check(!current.exists||S.validAuthority(old));S.check(!event.exists,'authority_change_replay_requires_review');S.check((old?.revision||0)===input.expectedRevision,'authority_revision_conflict');const next=S.increment(old?.revision||0);
 tx.set(ref,{schemaVersion:1,enabled:input.enabled,authorizedAdminUids:input.authorizedAdminUids,revision:next,updatedBy:actorUid,updatedAt:ts(),approvalReference:input.approvalReference});
 tx.create(eventRef,{schemaVersion:1,changeId:input.changeId,actorUid,previousRevision:old?.revision||0,newRevision:next,previousEnabled:old?.enabled||false,newEnabled:input.enabled,previousAuthorizedAdminUids:old?.authorizedAdminUids||[],newAuthorizedAdminUids:input.authorizedAdminUids,approvalReference:input.approvalReference,occurredAt:ts()});return {revision:next};});
};}
module.exports={createAuthorityManager};
