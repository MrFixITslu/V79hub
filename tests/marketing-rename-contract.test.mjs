import test from 'node:test';
import assert from 'node:assert/strict';
import {createMarketingRenameHandler} from '../server/marketing-rename-endpoint.mjs';
import {resolveMarketingScopedOwner,validateMarketingRenameAuthorization} from '../server/marketing-rename-authorization.mjs';
import {signPlatformRequest,verifyPlatformRequest} from '../server/platform-contract.mjs';
const now=Date.now(), org='qa-org', owner='qa-owner', scoped='qa-scoped-owner';
const state=()=>({organizations:[{id:org,status:'active',name:'Old Name'}],
 users:[{id:owner}],memberships:[{organizationId:org,userId:owner,status:'active',role:'owner'}],
 appEntitlements:[{organizationId:org,appId:'app-marketing',enabled:true}],
 organizationPlans:[{organizationId:org,status:'active',accessPolicyType:'paid',paidThroughAt:new Date(now+86400000).toISOString()}],
 appTenantMappings:[{organizationId:org,appId:'app-marketing',status:'active',externalTenantId:'qa-business',externalOwnerId:'qa-marketing-user'}]});
const auth={organizationId:org,hubOwnerUserId:owner,marketingBusinessId:'qa-business',marketingUserId:'qa-marketing-user',expectedName:'Old Name'};
const scope=(u,o)=>u===owner&&o===org?scoped:'different';
test('scope resolves only the sole active owner in the requested workspace',()=>{
 const s=state();
 assert.equal(resolveMarketingScopedOwner(s,org,scoped,scope),owner);
 assert.equal(resolveMarketingScopedOwner(s,'other',scoped,scope),null);
 assert.equal(resolveMarketingScopedOwner(s,org,'wrong',scope),null);
 s.memberships.push({...s.memberships[0],userId:'other'});assert.equal(resolveMarketingScopedOwner(s,org,scoped,scope),null);
});
test('locked authorisation denies expired subscription, revoked membership, wrong mapping and stale name',()=>{
 assert.equal(validateMarketingRenameAuthorization(state(),auth,{now}).owner.id,owner);
 for(const alter of [
  s=>s.organizationPlans[0].paidThroughAt=new Date(now-1).toISOString(),
  s=>s.organizationPlans[0].status='paused',
  s=>s.appEntitlements[0].enabled=false,
  s=>s.memberships[0].status='revoked',
  s=>s.appTenantMappings[0].externalOwnerId='other',
  s=>s.organizations[0].status='suspended',
  s=>s.organizations[0].name='Changed']) {
  const s=state();alter(s);assert.throws(()=>validateMarketingRenameAuthorization(s,auth,{now}),{name:'MarketingRenameAccessError'});
 }
 assert.throws(()=>validateMarketingRenameAuthorization(state(),{...auth,organizationId:'other'},{now}));
});
test('internal workspace exception does not apply to customers',()=>{
 const s=state();s.organizationPlans=[];
 assert.throws(()=>validateMarketingRenameAuthorization(s,auth,{ownerOrganizationId:'other',now}));
 assert.equal(validateMarketingRenameAuthorization(s,auth,{ownerOrganizationId:org,now}).owner.id,owner);
});
const payload={organizationId:org,scopedOwnerUserId:scoped,marketingBusinessId:'qa-business',marketingUserId:'qa-marketing-user',expectedName:'Old Name',name:'New Name',eventId:'qa-event',occurredAt:new Date(now).toISOString()};
const key='synthetic-test-signing-key-not-production';
async function invoke(body,opts={}){
 let called=0,status,result;const raw=JSON.stringify(body),timestamp=String(Date.now());
 const signature=signPlatformRequest({method:'POST',pathname:'/api/platform/organization/rename',timestamp,body:raw,secret:key});
 const handler=createMarketingRenameHandler({verify:verifyPlatformRequest,secret:()=>key,resolveScopedOwner:(o,u)=>resolveMarketingScopedOwner(state(),o,u,scope),rename:async input=>{
  called++;assert.equal(input.marketingAuthorization.hubOwnerUserId,owner);assert.equal(input.auditEvent.actorUserId,owner);
  assert.deepEqual(input.destinations,['tiquet','pos']);
  return {applied:!opts.duplicate,duplicate:!!opts.duplicate,revision:2,state:{organizations:[{id:org,name:opts.currentName??body.name}]}};
 }});
 await handler({body,rawBody:Buffer.from(raw),get:n=>({'x-v79-service-id':'v79-marketing','x-v79-timestamp':timestamp,'x-v79-signature':opts.bad?'bad':signature}[n])},{setHeader(){},status(n){status=n;return this},json(v){result=v;return this}});
 return {called,status,result};
}
test('signed scoped request uses canonical owner in audit and acknowledges pending delivery',async()=>{
 const r=await invoke(payload);assert.equal(r.status,202);assert.equal(r.called,1);assert.equal(r.result.deliveryConfirmed,false);
});
test('bad signature, foreign scope and mixed identities never reach persistence',async()=>{
 for(const [body,opts,code] of [[payload,{bad:true},401],[{...payload,scopedOwnerUserId:'wrong'},{},403],[{...payload,hubOwnerUserId:owner},{},400]]) {
  const r=await invoke(body,opts);assert.equal(r.status,code);assert.equal(r.called,0);
 }
});
test('duplicate acknowledgement is valid only while the current name still matches',async()=>{
 assert.equal((await invoke(payload,{duplicate:true})).status,200);
 assert.equal((await invoke(payload,{duplicate:true,currentName:'Newer Name'})).status,409);
});
test('legacy canonical-owner request remains supported',async()=>{
 const {scopedOwnerUserId,...rest}=payload;
 assert.equal((await invoke({...rest,hubOwnerUserId:owner})).status,202);
});
