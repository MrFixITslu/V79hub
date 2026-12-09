import test from 'node:test';
import assert from 'node:assert/strict';
import {academySessionAllowed} from '../server/academy-sso-access.mjs';
import {managedLaunchTarget} from '../server/managed-launch-origin.mjs';
const now=Date.now();
const store={users:[{id:'user-a'}],organizations:[{id:'org-a',status:'active'}],memberships:[{userId:'user-a',organizationId:'org-a',role:'staff',status:'active',appIds:['app-academy']}],organizationPlans:[{organizationId:'org-a',status:'active',accessPolicyType:'paid',paidThroughAt:new Date(now+60000).toISOString()}],appEntitlements:[{organizationId:'org-a',appId:'app-academy',enabled:true}]};
const session={userId:'user-a',organizationId:'org-a',mfaVerified:true,expiresAt:now+60000};
const options={ownerOrganizationId:'internal',ownerUserId:'internal-owner',memberCanAccessApp:(m,id)=>m.appIds?.includes(id),now};
test('Academy access requires active subscription, assigned app and MFA-bound session',()=>{
 assert.equal(academySessionAllowed(store,session,options),true);
 for(const candidate of [null,{...session,mfaVerified:false},{...session,expiresAt:now},{...session,organizationId:'org-b'},{...session,userId:'user-b'}])assert.equal(academySessionAllowed(store,candidate,options),false);
 const paused=structuredClone(store);paused.organizationPlans[0].status='paused';assert.equal(academySessionAllowed(paused,session,options),false);
 const revoked=structuredClone(store);revoked.appEntitlements[0].enabled=false;assert.equal(academySessionAllowed(revoked,session,options),false);
 const unassigned=structuredClone(store);unassigned.memberships[0].appIds=[];assert.equal(academySessionAllowed(unassigned,session,options),false);
});
test('private staging launch targets never fall back to production',()=>{
 for(const product of ['marketing','academy']){
  assert.equal(managedLaunchTarget(product,'https://'+product+'-gateway:4443','https://hub-gateway:4443').pathname,'/api/platform/launch');
  assert.throws(()=>managedLaunchTarget(product,'https://'+product+'.v79sl.com','https://hub-gateway:4443'));
 }
});
