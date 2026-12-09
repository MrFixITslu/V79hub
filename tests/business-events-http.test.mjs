import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {createRequire} from 'node:module';
import {createBusinessEventReceiver,createPlatformEventDispatcher} from '../server/business-events.mjs';
import {createWebsiteLeadEventReceiver} from '../server/website-lead-events.mjs';
import {signPlatformRequest} from '../server/platform-contract.mjs';
const require=createRequire('/app-reconciled/package.json'),express=require('express');
test('real HTTP dispatch: Website preserved, Tiquet/FFPRO receipt, concurrent replay and tenant denial',async t=>{
 const dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'v79-http-events-'));
 const keys={website:'w'.repeat(48),tiquet:'t'.repeat(48),ffpro:'f'.repeat(48)};
 const env={V79_WEBSITE_EVENTS_ENABLED:'1',V79_WEBSITE_EVENT_SECRET:keys.website,
 V79_WEBSITE_ORGANIZATION_REF:'org-http',V79_BUSINESS_EVENTS_ENABLED:'1',
 V79_TIQUET_EVENT_SECRET:keys.tiquet,V79_FFPRO_EVENT_SECRET:keys.ffpro};
 const notices=[];
 const website=createWebsiteLeadEventReceiver({dataDir,env,organizationAllowed:id=>id==='org-http'});
 const business=createBusinessEventReceiver({dataDir,env,organizationAllowed:(s,id)=>id==='org-http',
 notify:(s,id)=>notices.push([s,id])});
 const app=express();app.use(express.json({limit:'32kb',verify(req,res,buf){req.rawBody=buf;}}));
 app.post('/api/platform/events',createPlatformEventDispatcher(website.receive,business.receive));
 const server=app.listen(0,'127.0.0.1');await new Promise(resolve=>server.once('listening',resolve));
 t.after(async()=>{await new Promise(resolve=>server.close(resolve));fs.rmSync(dataDir,{recursive:true,force:true});});
 const url='http://127.0.0.1:'+server.address().port+'/api/platform/events';
 async function send(service,event,key=keys[service]) {
  const body=JSON.stringify(event),timestamp=String(Date.now());
  const r=await fetch(url,{method:'POST',headers:{'content-type':'application/json',
  'x-v79-service-id':service,'x-v79-timestamp':timestamp,
  'x-v79-signature':signPlatformRequest({method:'POST',pathname:'/api/platform/events',timestamp,body,secret:key})},body});
  return {status:r.status,body:await r.json()};
 }
 const base={id:crypto.randomUUID(),version:1,occurredAt:new Date().toISOString(),organizationRef:'org-http'};
 const lead={...base,type:'lead.created',subjectId:'1',payload:{leadId:1,interest:'ICT'}};
 assert.equal((await send('website',lead)).status,201);assert.equal((await send('website',lead)).status,200);
 const job={...base,id:crypto.randomUUID(),type:'job.created',subjectId:crypto.randomUUID(),
 payload:{title:'Synthetic HTTP job',status:'request',priority:'medium'}};
 const results=await Promise.all(Array.from({length:16},()=>send('tiquet',job)));
 assert.equal(results.filter(r=>r.status===201).length,1);assert.equal(results.filter(r=>r.status===200).length,15);
 assert.equal((await send('tiquet',{...job,payload:{...job.payload,title:'conflict'}})).status,409);
 assert.equal((await send('tiquet',{...job,organizationRef:'org-other'})).status,403);
 assert.equal((await send('tiquet',job,keys.ffpro)).status,401);
 const finance={...base,id:'finance.snapshot:12:2026113016',type:'finance.snapshot.updated',subjectId:'12',
 payload:{version:2,transactionCount:3,savingGoals:0,investmentGoals:0,budgets:1}};
 assert.equal((await send('ffpro',finance)).status,201);
 assert.equal((await send('ffpro',finance)).body.executionEnabled,false);
 assert.equal(notices.length,18);
 const source=fs.readFileSync(new URL('../server.ts',import.meta.url),'utf8');
 assert.match(source,/app.post\("\/api\/platform\/events", createPlatformEventDispatcher\(websiteLeadEvents.receive, businessEvents.receive\)\)/);
});
test('currency is a string, never an array or coerced object',t=>{
 const dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'v79-currency-'));
 t.after(()=>fs.rmSync(dataDir,{recursive:true,force:true}));
 const receiver=createBusinessEventReceiver({dataDir,env:{V79_BUSINESS_EVENTS_ENABLED:'1',V79_TIQUET_EVENT_SECRET:'t'.repeat(48)},organizationAllowed:()=>true});
 for(const currency of [['XCD'],{currency:'XCD'},null,123]){
  const body=JSON.stringify({id:crypto.randomUUID(),type:'job.paid',version:1,occurredAt:new Date().toISOString(),organizationRef:'org-http',subjectId:'job-1',payload:{title:'x',amount:1,currency}});
  const timestamp=String(Date.now()),headers={'x-v79-service-id':'tiquet','x-v79-timestamp':timestamp,'x-v79-signature':signPlatformRequest({method:'POST',pathname:'/api/platform/events',timestamp,body,secret:'t'.repeat(48)})};
  const res={status(n){this.code=n;return this;},json(){return this;},setHeader(){}};
  receiver.receive({rawBody:Buffer.from(body),get:k=>headers[k]},res);assert.equal(res.code,400);
 }
});

test('cash payment sender permits its explicit null reference',t=>{
 const dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'v79-cash-'));
 t.after(()=>fs.rmSync(dataDir,{recursive:true,force:true}));
 const receiver=createBusinessEventReceiver({dataDir,env:{V79_BUSINESS_EVENTS_ENABLED:'1',V79_TIQUET_EVENT_SECRET:'t'.repeat(48)},organizationAllowed:()=>true});
 const body=JSON.stringify({id:crypto.randomUUID(),type:'payment.recorded',version:1,occurredAt:new Date().toISOString(),organizationRef:'org-http',subjectId:'payment-1',payload:{jobId:'job-1',title:'x',amount:1,currency:'XCD',method:'cash',reference:null}});
 const timestamp=String(Date.now()),headers={'x-v79-service-id':'tiquet','x-v79-timestamp':timestamp,'x-v79-signature':signPlatformRequest({method:'POST',pathname:'/api/platform/events',timestamp,body,secret:'t'.repeat(48)})};
 const res={status(n){this.code=n;return this;},json(){return this;},setHeader(){}};
 receiver.receive({rawBody:Buffer.from(body),get:k=>headers[k]},res);assert.equal(res.code,201);
});
