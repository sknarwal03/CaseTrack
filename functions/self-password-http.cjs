'use strict';
const S=require('./account-security.cjs');
function createSelfPasswordEndpoint({security,verifyIdToken,cors}) {return async(req,res)=>{
 res.set('Cache-Control','no-store, max-age=0');res.set('Pragma','no-cache');res.set('Surrogate-Control','no-store');
 if(!cors(req,res,{methods:['POST'],allowedHeaders:['authorization','content-type','idempotency-key']}))return;
 if(req.method!=='POST')return res.status(405).json({code:'method_not_allowed'});
 const b=req.body;if(!S.exact(b,['requestId','newPassword'])||!S.UUID.test(b.requestId)||req.headers?.['idempotency-key']!==b.requestId||typeof b.newPassword!=='string')return res.status(400).json({code:'invalid_request'});
 const match=/^Bearer ([^\s]+)$/i.exec(req.headers?.authorization||'');if(!match)return res.status(401).json({code:'unauthorized'});
 let claims;try{claims=await verifyIdToken(match[1]);}catch{return res.status(401).json({code:'unauthorized'});}
 try{return res.status(200).json(await security.execute(claims,b.requestId,b.newPassword));}catch(e){const known=['invalid_request','recent_authentication_required','invalid_password','ineligible_caller','account_security_hold','setup_in_progress','ownership_lost','state_conflict','security_migration_required','password_policy_unavailable'];return res.status(known.includes(e.code)?e.status||409:503).json({code:known.includes(e.code)?e.code:'password_change_unavailable'});}
};}
module.exports={createSelfPasswordEndpoint};
