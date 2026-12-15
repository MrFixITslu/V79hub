import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {register} from "tsx/esm/api";register();
const {settlementDashboardRows}=await import("../src/lib/dashboardTruth.ts");
const {CommercialSnapshot}=await import("../src/components/CommercialSnapshot.tsx");
const x={jobs:1,invoiceStageJobs:1,dispatchConfirmedJobs:1,grossMinor:4000,refundMinor:1000,netReceivedMinor:3000,invoiceStageValueMinor:9500,invoiceStageCreditMinor:500,invoiceStageOutstandingMinor:6500,overpaidMinor:0,preInvoiceNetMinor:0,cancelledNetMinor:0};
const report={version:1,status:"partial",jobCount:2,classifiedCount:1,reconciliationCount:1,currencies:{XCD:x,USD:null}};
test("settlement rows retain partial coverage, separate refunds and invoice-stage balance",()=>{
 const rows=settlementDashboardRows(report,2);assert.equal(rows[1].value,"1");
 assert.match(rows.find(r=>r.label==="Invoice-stage outstanding XCD").value,/65\.00/);
 assert.match(rows.find(r=>r.label==="Approved refunds XCD").value,/10\.00/);
 assert.equal(rows.some(r=>r.label.endsWith("USD")),false);
});
test("contradictory totals and mismatched native job count fail closed",()=>{
 assert.equal(settlementDashboardRows(report,3),null);
 for(const patch of [{netReceivedMinor:4000},{refundMinor:-1},{invoiceStageOutstandingMinor:10000},{dispatchConfirmedJobs:2},{jobs:2},{overpaidMinor:4000},{preInvoiceNetMinor:4000}]){
  assert.equal(settlementDashboardRows({...report,currencies:{XCD:{...x,...patch},USD:null}},2),null);
 }
 assert.equal(settlementDashboardRows({...report,status:"complete"},2),null);
});
test("unassigned or restricted source does not expose settlement amounts",()=>{
 const app={id:"app-tiquet",appUrl:"https://tiquet.v79sl.com",launchReady:true,ssoSupported:true};
 const sources={tiquet:{status:"ok",sourceReportedAt:new Date().toISOString(),metrics:{jobs:2,settlement:report}}};
 const render=(apps,s)=>renderToStaticMarkup(React.createElement(CommercialSnapshot,{sources:s,apps,platformOwner:false}));
 assert.match(render([app],sources),/Adjusted invoice-stage value XCD/);
 assert.doesNotMatch(render([],sources),/Adjusted invoice-stage value XCD/);
 assert.doesNotMatch(render([app],{tiquet:{...sources.tiquet,status:"restricted"}}),/Adjusted invoice-stage value XCD/);
});
