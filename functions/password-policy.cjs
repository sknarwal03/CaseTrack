'use strict';
const {check,integer}=require('./account-security.cjs');
// Validate an authenticated project-config snapshot; never fall back after a failed read.
function validatePasswordPolicy(password,policy){
 if(policy===undefined)return; // Successful config read with no configured policy; app minimum still applies.
 check(policy&&typeof policy==='object'&&!Array.isArray(policy)&&['OFF','ENFORCE'].includes(policy.enforcementState),'password_policy_unavailable',503);
 if(policy.enforcementState==='OFF')return;
 const c=policy.constraints||{};const booleans=['requireUppercase','requireLowercase','requireNonAlphanumeric','requireNumeric'];
 check(Object.keys(c).every(k=>[...booleans,'minLength','maxLength'].includes(k))&&booleans.every(k=>c[k]===undefined||typeof c[k]==='boolean')&&['minLength','maxLength'].every(k=>c[k]===undefined||(integer(c[k])&&c[k]>0)),'password_policy_unavailable',503);
 const length=Array.from(password).length;
 check((c.minLength===undefined||length>=c.minLength)&&(c.maxLength===undefined||length<=c.maxLength)&&(!c.requireUppercase||/[A-Z]/.test(password))&&(!c.requireLowercase||/[a-z]/.test(password))&&(!c.requireNumeric||/[0-9]/.test(password))&&(!c.requireNonAlphanumeric||/[\x21-\x2f\x3a-\x40\x5b-\x60\x7b-\x7e]/.test(password)),'invalid_password',422);
}
module.exports={validatePasswordPolicy};
