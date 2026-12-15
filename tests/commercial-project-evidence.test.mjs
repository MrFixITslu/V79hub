import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {register} from "tsx/esm/api";
import {createCustomerPortal,mountCustomerPortal} from "../server/customer-portal.mjs";
import {projectCustomerOverview} from "../server/customer-overview.mjs";
import express from "express";
register();
const {parseProjectEvidence}=await import("../src/components/CustomerProjectEvidence.tsx");
const {recordedCommercialTotals}=await import("../src/components/CustomerRecordOverview.tsx");
function fixture(){
 const owner="owner-org",org="customer-a",actor={userId:"owner",organizationId:owner};
 const id=randomUUID(),acceptanceId=randomUUID(),projectId=randomUUID(),proposalId=randomUUID(),activationId=randomUUID(),approvalId="approval-a";
 const fingerprint="a".repeat(64),offerDigest="b".repeat(64),commitmentDigest="c".repeat(64),eventId="v79-crm-"+id;
 const c={id,acceptanceId,proposalId,customerOrganizationId:org,providerOrganizationId:owner,leadId:12,offerDigest,approvalFingerprint:fingerprint,commitmentDigest,eventId,state:"committed",currency:"XCD",contractValueMinor:14900,committedAt:new Date().toISOString()};
 const m={id:randomUUID(),organizationId:org,activationId,acceptanceId,sourceOrg:owner,projectId,jobId:"TQ-12",approvalId,eventId,eventDigest:"d".repeat(64),payloadFingerprint:"e".repeat(64),acceptanceDigest:"f".repeat(64),enabled:true};
 const state={portals:[{organizationId:org,activationId,enabled:true}],portalProposalAcceptances:[{id:acceptanceId,organizationId:org,offerDigest,fingerprint}],portalCommercialCommitments:[c],portalProjectMappings:[m],portalCommercialReviews:[]};
 const opts={ownerOrganizationId:owner,organizationActive:o=>o===org};
 const progress={valid:true,taskCount:10,completedCount:4,observedAt:new Date().toISOString()};
 let live=actor;
 const callbacks={operations:{list:async a=>{assert.deepEqual(a,actor);return structuredClone(state);}},...opts,readProject:async(o,p,d)=>{assert.equal(o,owner);assert.equal(p,projectId);assert.equal(d,m.eventDigest);return {projectId,jobId:m.jobId,approvalId};},conversionProof:async(o,j,d)=>{assert.equal(o,owner);assert.equal(j,m.jobId);assert.equal(d,m.acceptanceDigest);return {eventId,payloadFingerprint:m.payloadFingerprint};},readProgress:async()=>[progress]};
 return {state,c,m,actor,opts,progress,callbacks,live:()=>live,revoke:()=>live=null};
}
test("selected project evidence verifies exact source and reports planning only",async()=>{
 const f=fixture(),portal=createCustomerPortal(f.callbacks);
 const r=await portal.customerProjectEvidence(f.actor,f.c.id,f.live);
 assert.equal(r.status,"planning-progress");assert.equal(r.completedCount,4);assert.equal(r.taskCount,10);
 assert.deepEqual(parseProjectEvidence(r,{commitmentId:f.c.id,projectId:f.m.projectId,jobId:f.m.jobId}),r);
 assert.equal(Object.hasOwn(r,"paid"),false);
});
test("missing, stale, future and invalid observations never become live progress",async()=>{
 for(const bad of [{valid:false},{observedAt:new Date(Date.now()-86400001).toISOString()},{observedAt:new Date(Date.now()+60000).toISOString()},{completedCount:11}]){
  const f=fixture();Object.assign(f.progress,bad);
  const r=await createCustomerPortal(f.callbacks).customerProjectEvidence(f.actor,f.c.id,f.live);
  assert.equal(r.status,"approval-recorded");assert.equal(r.completedCount,null);assert.equal(r.taskCount,null);
 }
});
test("revoked mapping, changed source proof and session revocation fail closed",async()=>{
 let f=fixture();f.state.portalProjectMappings.push({...f.m,enabled:false});
 await assert.rejects(createCustomerPortal(f.callbacks).customerProjectEvidence(f.actor,f.c.id,f.live),/mapping unavailable/);
 f=fixture();f.callbacks.conversionProof=async()=>({eventId:"wrong",payloadFingerprint:f.m.payloadFingerprint});
 await assert.rejects(createCustomerPortal(f.callbacks).customerProjectEvidence(f.actor,f.c.id,f.live),/proof changed/);
 f=fixture();f.callbacks.readProgress=async()=>{f.revoke();return [f.progress];};
 await assert.rejects(createCustomerPortal(f.callbacks).customerProjectEvidence(f.actor,f.c.id,f.live),/Current founder session/);
 f=fixture();f.callbacks.readProgress=async()=>{f.state.portalProjectMappings.push({...f.m,enabled:false});return [f.progress];};
 await assert.rejects(createCustomerPortal(f.callbacks).customerProjectEvidence(f.actor,f.c.id,f.live),/mapping unavailable/);
});
test("commitment totals do not duplicate records, overflow or imply recognised revenue",()=>{
 const f=fixture(),r=projectCustomerOverview(f.state,f.opts);
 assert.deepEqual(recordedCommercialTotals(r),{customers:1,commitments:1,mapped:1,reviewRequired:0,valueMinor:14900});
 r.customers[0].commitments.push({...r.customers[0].commitments[0]});assert.equal(recordedCommercialTotals(r),null);
 const q=projectCustomerOverview(f.state,f.opts);q.customers[0].commitments[0].contractValueMinor=Number.MAX_SAFE_INTEGER;
 q.customers[0].commitments.push({...q.customers[0].commitments[0],commitmentId:randomUUID(),leadId:99,projectId:null,jobId:null,contractValueMinor:1});
 assert.equal(recordedCommercialTotals(q),null);
});
test("browser rejects different project identity and malformed counts",async()=>{
 const f=fixture(),r=await createCustomerPortal(f.callbacks).customerProjectEvidence(f.actor,f.c.id,f.live),expected={commitmentId:f.c.id,projectId:f.m.projectId,jobId:f.m.jobId};
 for(const patch of [{jobId:"different"},{completedCount:-1},{taskCount:0},{observedAt:"invalid"},{status:"paid"}])assert.equal(parseProjectEvidence({...r,...patch},expected),null);
});
test("mounted evidence route denies non-owner and requires live founder identity",async()=>{
 const f=fixture(),app=express();let calls=0;
 mountCustomerPortal(app,{portal:{customerProjectEvidence:async(a,id,live)=>{calls++;return createCustomerPortal(f.callbacks).customerProjectEvidence(a,id,live);}},
 requireAuth:(req,res,next)=>req.headers["x-test-auth"]?next():res.sendStatus(401),
 ownerContext:req=>["owner","revoked"].includes(req.headers["x-test-auth"])?f.actor:null,
 sessionContext:()=>null,sameOrigin:()=>false,freshMfa:()=>false,beginWrite:()=>{throw Error("Unexpected mutation")},supportBridge:null,
 liveSessionContext:req=>req.headers["x-test-auth"]==="owner"?f.actor:null});
 const server=app.listen(0,"127.0.0.1");await new Promise(r=>server.once("listening",r));
 try{
  const url="http://127.0.0.1:"+server.address().port+"/api/operations-centre/customer-overview/"+f.c.id+"/progress";
  assert.equal((await fetch(url)).status,401);assert.equal((await fetch(url,{headers:{"x-test-auth":"customer"}})).status,403);assert.equal(calls,0);
  const ok=await fetch(url,{headers:{"x-test-auth":"owner"}});assert.equal(ok.status,200);assert.equal(ok.headers.get("cache-control"),"no-store");
  assert.equal((await fetch(url,{headers:{"x-test-auth":"revoked"}})).status,403);
  assert.equal((await fetch(url,{method:"POST",headers:{"x-test-auth":"owner"}})).status,404);
 }finally{server.closeAllConnections();await new Promise(r=>server.close(r));}
});
