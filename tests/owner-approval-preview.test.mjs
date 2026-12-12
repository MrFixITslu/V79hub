import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {register} from "tsx/esm/api";
register();
const {parseApprovalPreview}=await import("../src/components/OwnerApprovalPreview.tsx");
const item=(id,status="pending")=>({id,status,summary:"Review synthetic proposal",targetSystem:"tiquet"});
const response=(proposals,totalProposals=proposals.length)=>({mode:"decision-only",executionEnabled:false,auditIntegrity:"verified",offset:0,pageSize:100,totalProposals,proposals});
test("verified current owner inbox is projected to safe preview rows",()=>{
 const v=parseApprovalPreview(response([item("a"),item("b","approved"),item("c","expired")]));
 assert.deepEqual(v,{pending:[{id:"a",summary:"Review synthetic proposal",targetSystem:"tiquet"}],returned:3,total:3});
 assert.equal(parseApprovalPreview(response([])).pending.length,0);
});
test("paginated results never imply pending total across absent records",()=>{
 const a=Array.from({length:100},(_,i)=>item(String(i),i===0?"pending":"rejected"));
 const v=parseApprovalPreview(response(a,125));
 assert.equal(v.pending.length,1);assert.equal(v.returned,100);assert.equal(v.total,125);
});
test("missing audit, executable mode, duplicate or malformed records fail closed",()=>{
 const base=response([item("a")]);
 for(const bad of [null,{}, {...base,auditIntegrity:"unknown"}, {...base,executionEnabled:true}, {...base,mode:"execute"}, {...base,offset:1}, {...base,totalProposals:8},response([item("a"),item("a")]),response([item("b","unknown")]),response([{...item("b"),summary:123}])])assert.equal(parseApprovalPreview(bad),null);
});
test("preview is read-only, clears hidden and failed state, and requires existing owner gate",()=>{
 const component=readFileSync(new URL("../src/components/OwnerApprovalPreview.tsx",import.meta.url),"utf8");
 const dashboard=readFileSync(new URL("../src/components/HubOverview.tsx",import.meta.url),"utf8");
 assert.match(component,/fetch\("\/api\/agent\/proposals",\{method:"GET"/);
 assert.doesNotMatch(component,/method:"POST"|method:"PUT"|method:"DELETE"|localStorage/);
 assert.match(component,/setData\(null\)/);assert.match(component,/active\.current\?\.abort/);
 assert.match(dashboard,/user\.platformOperator === true && canAccessHubView\("assistant", user\).*OwnerApprovalPreview/);
});
