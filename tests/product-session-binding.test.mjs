import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {newHubSessionLifetime,HUB_IDLE_MS} from '../server/session-lifetime.mjs';
import {productBindingEnabled,validLineage,productSessionActive} from '../server/product-session-binding.mjs';
const now=1700000000000;
const session={...newHubSessionLifetime(now),mfaVerified:true,userId:'user-a',organizationId:'org-a'};
const input={organizationId:'org-a',scopedUserId:'org-a/user-a',resolveScopedUserId:(u,o)=>o+'/'+u,entitled:()=>true,now};
test('product flags are independent and default disabled',()=>{
 for(const p of ['pos','tiquet','ffpro','marketing']){
  assert.equal(productBindingEnabled(p,{}),false);
  assert.equal(productBindingEnabled(p,{['V79_HUB_'+p.toUpperCase()+'_SESSION_BINDING']:'1'}),true);
 }
 assert.equal(productBindingEnabled('constructor',{}),false);
 assert.equal(validLineage('a'.repeat(64)),true);assert.equal(validLineage('bad'),false);
});
test('exact MFA-bound session, tenant, user, expiry and entitlement required',()=>{
 assert.equal(productSessionActive(session,input),true);
 for(const s of [null,{...session,mfaVerified:false},{...session,userId:'user-b'},{...session,organizationId:'org-b'},{...session,absoluteExpiresAt:0}]) assert.equal(productSessionActive(s,input),false);
 assert.equal(productSessionActive(session,{...input,now:now+HUB_IDLE_MS}),false);
 assert.equal(productSessionActive(session,{...input,entitled:()=>false}),false);
});
test('status and consume enforce the same live entitlement and do not renew the session',()=>{
 const s=readFileSync(new URL('../server.ts',import.meta.url),'utf8');
 const status=s.slice(s.indexOf('app.post("/api/platform/session/status"'),s.indexOf('function academyAllowed'));
 assert.match(status,/product!==expectedProduct/);
 assert.match(status,/if \(!expectedProduct\) return res\.status\(401\)/);
 assert.match(status,/if \(!productBindingEnabled\(expectedProduct\)\) return res\.status\(404\)/);
 assert.match(status,/verifyPlatformRequest/);assert.match(status,/productSessionActive/);
 assert.doesNotMatch(status,/touchHubSessionLifetime/);
 const consume=s.slice(s.indexOf('app.post("/api/platform/session/consume"'),s.indexOf('server.on("upgrade"'));
 assert.match(consume,/productBindingEnabled\(product\)/);assert.match(consume,/productSessionActive\(bound/);
 assert.match(consume,/posJwt\(.+entry.hubSessionId/);
});
