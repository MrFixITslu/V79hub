import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {randomUUID} from "node:crypto";
import express from "express";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {register} from "tsx/esm/api";
import {projectCustomerOverview} from "../server/customer-overview.mjs";
import {mountCustomerPortal} from "../server/customer-portal.mjs";
register();
const {parseCustomerOverview,CustomerRecordOverview}=await import("../src/components/CustomerRecordOverview.tsx");
const fixture=()=>{
 const org="customer-a",owner="owner-org",activationId=randomUUID(),acceptanceId=randomUUID(),projectId=randomUUID(),id=randomUUID(),proposalId=randomUUID();
 const fingerprint="a".repeat(64),offerDigest="b".repeat(64),commitmentDigest="c".repeat(64),eventId="v79-crm-"+id;
 const c={id,acceptanceId,proposalId,customerOrganizationId:org,providerOrganizationId:owner,leadId:12,offerDigest,approvalFingerprint:fingerprint,commitmentDigest,eventId,state:"committed",currency:"XCD",contractValueMinor:14900,committedAt:new Date().toISOString(),billingEmail:"private@example.invalid",scope:"Private notes"};
 const m={organizationId:org,activationId,acceptanceId,sourceOrg:owner,projectId,jobId:"TQ-12",eventId,eventDigest:"d".repeat(64),payloadFingerprint:"e".repeat(64),enabled:true,evidence:"Private mapping notes"};
 const s={portals:[{organizationId:org,activationId,enabled:true}],portalProposalAcceptances:[{id:acceptanceId,organizationId:org,offerDigest,fingerprint}],portalCommercialCommitments:[c],portalProjectMappings:[m],portalCommercialReviews:[]};
 return {s,c,m,org,owner,opts:{ownerOrganizationId:owner,organizationActive:o=>o===org}};
};
test("record projection uses explicit durable links and excludes private source fields",()=>{
 const {s,c,m,opts}=fixture();const r=projectCustomerOverview(s,opts);
 assert.equal(r.customers.length,1);assert.deepEqual(r.customers[0].commitments,[{commitmentId:c.id,leadId:12,committedAt:c.committedAt,currency:"XCD",contractValueMinor:14900,reviewRequired:false,projectId:m.projectId,jobId:"TQ-12"}]);
 assert.doesNotMatch(JSON.stringify(r),/private@example|Private notes|Private mapping|commitmentDigest|payloadFingerprint/);
 assert.deepEqual(parseCustomerOverview(r),r);
});
test("disabled portal, old activation and revoked mapping cannot expose current links",()=>{
 const {s,m,opts}=fixture();s.portalProjectMappings.push({...m,enabled:false});
 assert.equal(projectCustomerOverview(s,opts).customers[0].commitments[0].projectId,null);
 s.portalProjectMappings.push(m);s.portals.push({...s.portals[0],activationId:randomUUID()});
 assert.equal(projectCustomerOverview(s,opts).customers[0].commitments[0].projectId,null);
 s.portals.push({...s.portals[0],enabled:false});assert.deepEqual(projectCustomerOverview(s,opts).customers,[]);
});
test("cross-organisation identity collision, stale approval and duplicate commitment fail closed",()=>{
 let {s,c,m,opts}=fixture();s.portalProjectMappings.push({...m,organizationId:"customer-b"});
 assert.equal(projectCustomerOverview(s,opts).customers[0].commitments[0].projectId,null);
 s.portalProposalAcceptances[0].organizationId="customer-b";assert.equal(projectCustomerOverview(s,opts).customers[0].commitments.length,0);
 ({s,c,opts}=fixture());s.portalCommercialCommitments.push({...c,id:randomUUID()});
 assert.equal(projectCustomerOverview(s,opts).customers[0].commitments.length,0);
});
test("review is flagged without changing recorded value or implying settlement",()=>{
 const {s,c,opts}=fixture();s.portalCommercialReviews.push({commitmentId:c.id,commitmentDigest:c.commitmentDigest,kind:"cancellation-review"});
 const r=projectCustomerOverview(s,opts).customers[0].commitments[0];
 assert.equal(r.reviewRequired,true);assert.equal(r.contractValueMinor,14900);
});
test("browser parser rejects malformed currency, record shape and cross-source identifiers",()=>{
 const {s,opts}=fixture();const r=projectCustomerOverview(s,opts);
 for(const mutate of [x=>x.customers[0].commitments[0].currency="USD",x=>x.customers[0].commitments[0].contractValueMinor=-1,x=>x.customers[0].commitments[0].projectId=null,x=>x.customers.push(x.customers[0])]){
  const copy=structuredClone(r);mutate(copy);assert.equal(parseCustomerOverview(copy),null);
 }
 const html=renderToStaticMarkup(React.createElement(CustomerRecordOverview));
 assert.match(html,/Load linked records/);assert.match(html,/not recognised revenue/);
});
test("actual mounted GET requires authentication and founder context, with no-store and no mutation",async()=>{
 const {s,opts}=fixture();let reads=0;
 const app=express();
 mountCustomerPortal(app,{portal:{customerOverview:async()=>{reads++;return projectCustomerOverview(s,opts);}},
 requireAuth:(req,res,next)=>req.headers["x-test-auth"]?next():res.sendStatus(401),
 ownerContext:req=>req.headers["x-test-auth"]==="owner-mfa"?{userId:"owner",organizationId:opts.ownerOrganizationId}:null,
 sessionContext:()=>null,sameOrigin:()=>false,freshMfa:()=>false,beginWrite:()=>{throw Error("Unexpected mutation")},supportBridge:null,liveSessionContext:()=>null});
 const server=app.listen(0,"127.0.0.1");
 await new Promise(resolve=>server.once("listening",resolve));
 try{
  const url="http://127.0.0.1:"+server.address().port+"/api/operations-centre/customer-overview";
  assert.equal((await fetch(url)).status,401);
  for(const role of ["customer-admin","owner-without-mfa"])assert.equal((await fetch(url,{headers:{"x-test-auth":role}})).status,403);
  assert.equal(reads,0);
  const res=await fetch(url,{headers:{"x-test-auth":"owner-mfa"}});
  assert.equal(res.status,200);assert.equal(res.headers.get("cache-control"),"no-store");assert.equal(reads,1);
  assert.equal((await res.json()).customers.length,1);
  assert.equal((await fetch(url,{method:"POST",headers:{"x-test-auth":"owner-mfa"}})).status,404);assert.equal(reads,1);
 }finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
});
test("dashboard preserves double owner UI gate and read-only fetch",()=>{
 const ui=readFileSync(new URL("../src/components/HubOverview.tsx",import.meta.url),"utf8");
 const panel=readFileSync(new URL("../src/components/CustomerRecordOverview.tsx",import.meta.url),"utf8");
 assert.match(ui,/user\.platformOperator === true && user\.ownerAgent === true.*CustomerRecordOverview/);
 assert.match(panel,/method:"GET"/);assert.doesNotMatch(panel,/method:"POST"|localStorage/);
});
