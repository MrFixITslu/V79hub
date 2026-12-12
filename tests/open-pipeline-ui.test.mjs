import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {register} from "tsx/esm/api";register();
const {openPipelineRows}=await import("../src/lib/dashboardTruth.ts");
const {CommercialSnapshot}=await import("../src/components/CommercialSnapshot.tsx");
const p={openCount:3,classifiedCount:2,unclassifiedCount:1,xcdMinor:12025,usdMinor:1000,status:"partial"};
test("currency-separated open estimates and unclassified count are displayed",()=>{
 const rows=openPipelineRows(p);
 assert.match(rows.find(r=>r.label.endsWith("XCD")).value,/120\.25/);
 assert.match(rows.find(r=>r.label.endsWith("USD")).value,/10\.00/);
 assert.equal(rows[1].value,"1");
});
test("invalid, contradictory or legacy reports are unavailable",()=>{
 for(const x of [undefined,{}, {...p,openCount:2},{...p,status:"complete"},{...p,xcdMinor:-1},{...p,usdMinor:0.1},{...p,classifiedCount:0,unclassifiedCount:3},{...p,xcdMinor:null,usdMinor:null}])assert.equal(openPipelineRows(x),null);
 assert.equal(openPipelineRows({openCount:1,classifiedCount:0,unclassifiedCount:1,xcdMinor:null,usdMinor:null,status:"partial"})[2].value,"—");
});
test("new pipeline is owner-only and legacy amount is never used",()=>{
 const sources={website:{status:"ok",sourceReportedAt:new Date().toISOString(),metrics:{openPipeline:p,pipelineValue:999999}}};
 const render=platformOwner=>renderToStaticMarkup(React.createElement(CommercialSnapshot,{sources,apps:[],platformOwner}));
 assert.match(render(true),/Classified open estimates XCD/);
 assert.doesNotMatch(render(true),/999,999|999999/);
 assert.doesNotMatch(render(false),/Classified open estimates|Unclassified estimates/);
});
