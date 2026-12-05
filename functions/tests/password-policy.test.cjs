'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {validatePasswordPolicy}=require('../password-policy.cjs');
const {createSelfPasswordSecurity}=require('../account-security.cjs');
const {fixture}=require('./helpers/security-memory.cjs');
const {randomUUID}=require('node:crypto');
for(const [name,constraints,password] of [
 ['uppercase',{requireUppercase:true},'synthetic-password1!'],
 ['lowercase',{requireLowercase:true},'SYNTHETIC-PASSWORD1!'],
 ['numeric',{requireNumeric:true},'Synthetic-password!'],
 ['punctuation',{requireNonAlphanumeric:true},'SyntheticPassword123'],
 ['minimum',{minLength:30},'Synthetic-password1!'],
 ['maximum',{maxLength:12},'Synthetic-password1!']
])test(`configured password policy rejects missing ${name}`,()=>assert.throws(()=>validatePasswordPolicy(password,{enforcementState:'ENFORCE',constraints}),e=>e.status===422));
test('configured policy accepts all required classes without normalization',()=>assert.doesNotThrow(()=>validatePasswordPolicy('Synthetic-password1!',{enforcementState:'ENFORCE',constraints:{requireUppercase:true,requireLowercase:true,requireNumeric:true,requireNonAlphanumeric:true,minLength:12,maxLength:128}})));
for(const config of [{enforcementState:'UNKNOWN'},{enforcementState:'ENFORCE',constraints:{unknown:true}},{enforcementState:'ENFORCE',constraints:{minLength:-1}}])test('malformed configured password policy fails closed',()=>assert.throws(()=>validatePasswordPolicy('Synthetic-password1!',config),e=>e.status===503));
test('unavailable policy read denies Settings before any Auth password mutation or reservation',async()=>{const f=fixture();const service=createSelfPasswordSecurity({db:f.db,auth:f.auth,fieldValue:f.fieldValue,now:()=>1000000,readPasswordPolicy:async()=>{throw new Error('synthetic policy unavailable');}});await assert.rejects(service.execute({uid:f.target,auth_time:1000,firebase:{sign_in_provider:'password'}},randomUUID(),'Synthetic-password1!'),e=>e.code==='password_policy_unavailable');assert.equal(f.calls.password,0);assert.equal(f.lock(),undefined);});
test('default-project Settings writer refuses tenant-scoped identity before policy/account access',async()=>{const f=fixture();const service=createSelfPasswordSecurity({db:f.db,auth:f.auth,fieldValue:f.fieldValue,now:()=>1000000,readPasswordPolicy:async()=>{throw new Error('must not read config');}});await assert.rejects(service.execute({uid:f.target,auth_time:1000,firebase:{sign_in_provider:'password',tenant:'synthetic-tenant'}},randomUUID(),'Synthetic-password1!'),e=>e.status===403);assert.equal(f.calls.password,0);});
