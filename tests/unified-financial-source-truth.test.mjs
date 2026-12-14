import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {register} from "tsx/esm/api";
register();
const {commercialPortfolioRows}=await import("../src/lib/dashboardTruth.ts");
const {CommercialSnapshot}=await import("../src/components/CommercialSnapshot.tsx");
const base={commercialPortfolioStatus:"partial",commercialProjectCount:3,commercialVerifiedProjectCount:2,commercialPendingProjectCount:1,commercialReconciliationRequiredCount:0,commercialVerifiedRevenueXcdMinor:20000,commercialVerifiedCostXcdMinor:7100,commercialVerifiedMarginXcdMinor:12900,commercialVerifiedRevenueUsdMinor:3000,commercialVerifiedCostUsdMinor:4000,commercialVerifiedMarginUsdMinor:-1000};
test("verified revenue and cost remain separated by currency, including negative margin",()=>{
 const rows=commercialPortfolioRows(base);
 for(const [label,value] of [["Recognised project revenue XCD",/200\.00/],["Verified project cost XCD",/71\.00/],["Verified margin XCD",/129\.00/],["Recognised project revenue USD",/30\.00/],["Verified project cost USD",/40\.00/],["Verified margin USD",/10\.00/]])assert.match(rows.find(r=>r.label===label).value,value);
 assert.equal(rows.some(r=>/total revenue/i.test(r.label)),false);
 assert.equal(rows[0].value,"2 / 3");
});
test("inconsistent second currency invalidates all reported verified totals",()=>{
 for(const patch of [{commercialVerifiedMarginUsdMinor:0},{commercialVerifiedCostUsdMinor:-1},{commercialVerifiedRevenueUsdMinor:"3000"},{commercialVerifiedCostUsdMinor:0.1}])assert.deepEqual(commercialPortfolioRows({...base,...patch}),[{label:"Verified project margins",value:"—"}]);
});
const source=metrics=>({status:"ok",sourceReportedAt:new Date().toISOString(),metrics});
const app=(id,appUrl)=>({id,appUrl,launchReady:true,ssoSupported:true});
test("owner sees CRM stage observations but not currency-ambiguous legacy pipeline value",()=>{
 const sources={website:source({pipelineValue:987654.32,newLeads:3,qualifiedLeads:2,proposalsSent:1,wonCustomers:4}),tiquet:source({jobs:1,jobsByStatus:{paid:1},jobValueTotal:123456.78}),ffpro:source(base)};
 const apps=[app("app-tiquet","https://tiquet.v79sl.com"),app("app-ffpro","https://ffpro.v79sl.com"),app("app-website","https://v79sl.com")];
 const html=renderToStaticMarkup(React.createElement(CommercialSnapshot,{sources,apps,platformOwner:true}));
 assert.match(html,/Website · CRM stage observations/);assert.match(html,/Won or converted/);assert.match(html,/Open pipeline value is unavailable/);
 assert.match(html,/Reconciled billing totals are not supplied/);assert.match(html,/Recognised project revenue XCD/);
 assert.doesNotMatch(html,/987654|987,654|123456|123,456/);
});
test("customer never sees owner CRM stages or currency-ambiguous pipeline",()=>{
 const html=renderToStaticMarkup(React.createElement(CommercialSnapshot,{sources:{website:source({newLeads:9999,pipelineValue:123456.78})},apps:[app("app-website","https://v79sl.com")],platformOwner:false}));
 assert.doesNotMatch(html,/CRM stage observations|Open pipeline value|9999|9,999|123456|123,456/);
});
