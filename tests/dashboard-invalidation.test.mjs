import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createDashboardInvalidation,DASHBOARD_EVENT_PATH} from '../server/dashboard-invalidation.mjs';
import {signPlatformRequest} from '../server/platform-contract.mjs';
const secret='synthetic-dashboard-contract-only-2026';
function fixture(){
 let clock=Date.now(), fail=false;
 const calls=[];
 const receive=createDashboardInvalidation({
  env:{V79_DASHBOARD_EVENT_TIQUET_SECRET:secret},
  authorize:(product,org)=>product==='tiquet'&&org==='qa-org',
  notify:(org,product)=>{if(fail)throw Error('synthetic delivery unavailable');calls.push([org,product]);},
  now:()=>clock
 });
 const event=(changes={})=>({id:randomUUID(),type:'dashboard.changed',version:1,organizationRef:'qa-org',occurredAt:new Date(clock).toISOString(),...changes});
 function send(e,opts={}){
  const raw=JSON.stringify(e), timestamp=String(Date.now());
  const headers={'x-v79-service-id':'tiquet','x-v79-timestamp':timestamp,'x-v79-signature':signPlatformRequest({method:'POST',pathname:DASHBOARD_EVENT_PATH,timestamp,body:raw,secret}),...opts};
  const result={};
  receive({rawBody:Buffer.from(raw),get:k=>headers[k]},{setHeader:(k,v)=>{result[k]=v;},status(n){result.status=n;return this;},json(v){result.body=v;return this;}});
  assert.equal(result['Cache-Control'],'no-store');
  return result;
 }
 return {event,send,calls,advance:ms=>clock+=ms,fail:v=>fail=v};
}
test('signed event notifies only its product and organisation; exact replay is idempotent',()=>{
 const f=fixture(),e=f.event();
 assert.equal(f.send(e).status,202);
 assert.deepEqual(f.calls,[['qa-org','tiquet']]);
 assert.deepEqual(f.send(e).body,{accepted:true,duplicate:true});
 assert.equal(f.calls.length,1);
});
test('malformed identifiers, empty workspace and non-event fields are rejected without notification',()=>{
 const f=fixture();
 for(const change of [{id:[randomUUID()]},{id:123},{id:null},{organizationRef:''},{organizationRef:' '},{metrics:{profit:10}},{version:2},{type:'other'},{occurredAt:'not-a-date'}]){
  assert.equal(f.send(f.event(change)).status,400,JSON.stringify(change));
 }
 assert.equal(f.calls.length,0);
});
test('foreign workspace rejected and unconfigured source fails closed',()=>{
 const f=fixture();
 assert.equal(f.send(f.event({organizationRef:'qa-other'})).status,403);
 assert.equal(f.send(f.event(),{'x-v79-service-id':'marketing'}).status,503);
 assert.equal(f.send(f.event(),{'x-v79-service-id':'unknown'}).status,401);
 assert.equal(f.calls.length,0);
});
test('invalid signature is rejected and future event time is bounded',()=>{
 const f=fixture();
 assert.equal(f.send(f.event(),{'x-v79-signature':'0'.repeat(64)}).status,401);
 assert.equal(f.send(f.event({occurredAt:new Date(Date.now()+600000).toISOString()})).status,400);
 assert.equal(f.calls.length,0);
});
test('rate limit does not consume an event; retry after window works',()=>{
 const f=fixture(),a=f.event(),b=f.event();
 assert.equal(f.send(a).status,202);
 assert.equal(f.send(b).status,429);
 f.advance(250);
 assert.equal(f.send(b).status,202);
 assert.equal(f.calls.length,2);
});
test('failed notification remains retryable',()=>{
 const f=fixture(),e=f.event();
 f.fail(true);
 assert.equal(f.send(e).status,503);
 f.fail(false);
 assert.equal(f.send(e).status,202);
 assert.equal(f.calls.length,1);
});
