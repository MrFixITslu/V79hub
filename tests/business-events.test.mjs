import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {createBusinessEventReceiver} from '../server/business-events.mjs';
import {signPlatformRequest} from '../server/platform-contract.mjs';
const keys={tiquet:'t'.repeat(48),ffpro:'f'.repeat(48)};
function fixture(t,options={}) {
 const dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'v79-events-'));
 t.after(()=>fs.rmSync(dataDir,{recursive:true,force:true}));
 let notices=0;
 const receiver=createBusinessEventReceiver({dataDir,env:{V79_BUSINESS_EVENTS_ENABLED:'1',
 V79_TIQUET_EVENT_SECRET:keys.tiquet,V79_FFPRO_EVENT_SECRET:keys.ffpro},
 organizationAllowed:(s,o)=>o==='org-approved',notify:()=>{notices++;},...options});
 function send(event,service='tiquet',opts={}) {
 const raw=opts.raw??JSON.stringify(event),timestamp=opts.timestamp??String(Date.now());
 const headers={'x-v79-service-id':service,'x-v79-timestamp':timestamp,
 'x-v79-signature':signPlatformRequest({method:'POST',pathname:'/api/platform/events',
 body:raw,timestamp,secret:opts.key??keys[service]??keys.tiquet}),...opts.headers};
 const res={code:200,setHeader(){},status(n){this.code=n;return this;},json(body){this.body=body;return this;}};
 receiver.receive({rawBody:Buffer.from(raw),get:k=>headers[k]},res);
 return res;
 }
 return {send,dataDir,notices:()=>notices};
}
const event=(type='job.created',payload={title:'Synthetic job',status:'request',priority:'medium'})=>({
 id:crypto.randomUUID(),type,version:1,occurredAt:new Date().toISOString(),
 organizationRef:'org-approved',subjectId:crypto.randomUUID(),payload});
test('Tiquet immutable receipt, exact replay, conflict and restart recovery',t=>{
 const f=fixture(t),e=event();
 assert.equal(f.send(e).code,201);assert.equal(f.send(e).code,200);
 assert.equal(f.send({...e,payload:{...e.payload,title:'altered'}}).code,409);
 const files=fs.readdirSync(path.join(f.dataDir,'business-events','tiquet',
 crypto.createHash('sha256').update(e.organizationRef).digest('hex')));
 assert.equal(files.length,1);
 const file=path.join(f.dataDir,'business-events','tiquet',crypto.createHash('sha256').update(e.organizationRef).digest('hex'),files[0]);
 assert.equal(fs.statSync(file).mode&0o777,0o600);
 const stored=JSON.parse(fs.readFileSync(file));
 assert.equal(stored.event.subjectId,e.subjectId);assert.equal(stored.state,'received');
 const f2=fixture(t,{dataDir:f.dataDir});assert.equal(f2.send(e).code,200);
 assert.equal(f.notices(),2);
});
test('FFPRO native non-UUID snapshot identity and numeric counters',t=>{
 const f=fixture(t),e=event('finance.snapshot.updated',{version:2,transactionCount:5,savingGoals:1,investmentGoals:0,budgets:3});
 e.subjectId='12';e.id='finance.snapshot:12:2026113016';
 assert.equal(f.send(e,'ffpro').code,201);assert.equal(f.send(e,'ffpro').code,200);
 assert.equal(f.send({...e,payload:{...e.payload,budgets:-1}},'ffpro').code,400);
});
for(const [type,payload]of [
 ['job.status_changed',{title:'x',previousStatus:'request',status:'approved'}],
 ['job.paid',{title:'x',amount:20,currency:'XCD'}],
 ['customer.created',{company:'Synthetic',origin:'website'}],
 ['payment.recorded',{jobId:'job-1',title:'x',amount:20,currency:'XCD',method:'bank',reference:'synthetic'}],
]) test(type+' current sender payload accepted as receipt only',t=>{
 const r=fixture(t).send(event(type,payload));assert.equal(r.code,201);assert.equal(r.body.executionEnabled,false);
});
test('service keys, signature, timestamp and unknown service fail closed',t=>{
 const f=fixture(t),e=event();
 assert.equal(f.send(e,'tiquet',{key:keys.ffpro}).code,401);
 assert.equal(f.send(e,'tiquet',{timestamp:'1'}).code,401);
 assert.equal(f.send(e,'unknown').code,401);
 assert.equal(f.send(e,'tiquet',{headers:{'x-v79-signature':'0'.repeat(64)}}).code,401);
 assert.equal(f.notices(),0);
});
test('tenant, event schema, path traversal and contact fields rejected',t=>{
 const f=fixture(t),e=event();
 assert.equal(f.send({...e,organizationRef:'org-foreign'}).code,403);
 for(const altered of [{...e,id:'../../escape'},{...e,type:'owner.approved'},
 {...e,payload:{...e.payload,email:'synthetic@example.invalid'}},
 {...e,payload:{}},{...e,version:2},{...e,payload:{...e.payload,title:'x'.repeat(17000)}}])
 assert.equal(f.send(altered).code,400);
 assert.equal(f.send(e,'ffpro').code,400);assert.equal(f.notices(),0);
});
test('configuration disabled and disk failure stay retryable',t=>{
 const disabled=fixture(t,{env:{}});assert.equal(disabled.send(event()).code,503);
 const f=fixture(t);fs.writeFileSync(path.join(f.dataDir,'business-events'),'blocked');
 assert.equal(f.send(event()).code,503);assert.equal(f.notices(),0);
});
test('notification failure retries durable receipt and succeeds on replay',t=>{
 let fail=true;const f=fixture(t,{notify(){if(fail)throw Error('unavailable');}}),e=event();
 assert.equal(f.send(e).code,503);fail=false;const r=f.send(e);assert.equal(r.code,200);assert.equal(r.body.duplicate,true);
});
test('write fence failure has no receipt and returns retryable response',t=>{
 const f=fixture(t,{beginWrite(){throw Error('fenced');}});
 assert.equal(f.send(event()).code,503);assert.equal(fs.readdirSync(f.dataDir).length,0);
});
test('same ID in separate authenticated services uses separate namespaces',t=>{
 const f=fixture(t),a=event(),b=event('finance.snapshot.updated',{version:1,transactionCount:0,savingGoals:0,investmentGoals:0,budgets:0});
 b.id=a.id;assert.equal(f.send(a).code,201);assert.equal(f.send(b,'ffpro').code,201);
});
