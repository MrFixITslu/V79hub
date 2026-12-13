import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {register} from "tsx/esm/api";
register();
const {freshMetrics,serviceStatusSnapshot,CommercialSnapshot}=await import("../src/components/CommercialSnapshot.tsx");
const {canShowOwnerSkills,OwnerSkillsSettings}=await import("../src/components/OwnerSkillsSettings.tsx");
const now=Date.now();
const source=metrics=>({status:"ok",sourceReportedAt:new Date(now).toISOString(),metrics});
const app=(id,appUrl,launchReady=true)=>({id,appUrl,launchReady,ssoSupported:true});
const owner={id:"owner-fixture",username:"qa",role:"admin",platformOperator:true,ownerAgent:true};
const customer={id:"customer-fixture",username:"qa",role:"admin",workspaceOwner:true};
test("fresh and authorised summary values are not converted to false zeroes",()=>{
 assert.deepEqual(freshMetrics(source({jobs:0}),now),{jobs:0});
 for(const bad of [undefined,{...source({jobs:1}),status:"restricted"},{...source({jobs:1}),sourceReportedAt:new Date(now-30001).toISOString()},{...source({jobs:1}),sourceReportedAt:null},{...source({jobs:1}),metrics:[]}]) assert.equal(freshMetrics(bad,now),null);
});
test("Tiquet status breakdown must reconcile to its own reported total",()=>{
 assert.deepEqual(serviceStatusSnapshot({jobs:3,jobsByStatus:{open:2,paid:1}}),[{label:"open",value:"2"},{label:"paid",value:"1"}]);
 assert.deepEqual(serviceStatusSnapshot({jobs:0,jobsByStatus:{}}),[]);
 for(const bad of [null,{}, {jobs:3,jobsByStatus:{open:2}},{jobs:1,jobsByStatus:{open:-1,paid:2}},{jobs:1,jobsByStatus:{open:"wrong"}},{jobs:1,jobsByStatus:["1"]},{jobs:1.5,jobsByStatus:{open:1.5}}])assert.equal(serviceStatusSnapshot(bad),null);
});
test("customer overview renders only assigned source records, with owner-only Website excluded",()=>{
 const sources={tiquet:source({clients:19,jobs:2,jobsByStatus:{paid:1,open:1}}),website:source({totalLeads:9999,followUpsDue:8888}),marketing:source({customers:7777})};
 const apps=[app("app-tiquet","https://tiquet.v79sl.com"),app("app-website","https://v79sl.com")];
 const html=renderToStaticMarkup(React.createElement(CommercialSnapshot,{sources,apps,platformOwner:false}));
 assert.match(html,/Tiquet service client records/);assert.match(html,/>19</);
 assert.doesNotMatch(html,/9999|9,999|8888|8,888|7777|7,777|Website CRM|Marketing customer records/);
 assert.match(html,/href="\/api\/apps\/tiquet\/launch"/);
 assert.match(html,/Individual customer profiles are not joined here/);
});
test("existing Skills manager is presented only to the verified platform owner",()=>{
 for(const user of [null,customer,{...customer,ownerAgent:true},{...customer,platformOperator:true}])assert.equal(canShowOwnerSkills(user),false);
 assert.equal(canShowOwnerSkills(owner),true);
 for(const context of ["platform","business"]){
  assert.equal(renderToStaticMarkup(React.createElement(OwnerSkillsSettings,{user:customer,context})),"");
  const html=renderToStaticMarkup(React.createElement(OwnerSkillsSettings,{user:owner,context}));
  assert.match(html,/Settings · Skills/);assert.match(html,/Owner only/);assert.match(html,/Manage Skills/);
  assert.doesNotMatch(html,/Create skill|Import package/);
 }
});
test("both settings destinations retain current server authority and existing reauthentication switch",()=>{
 const app=readFileSync(new URL("../src/App.tsx",import.meta.url),"utf8");
 const manager=readFileSync(new URL("../src/components/OwnerSkillsSettings.tsx",import.meta.url),"utf8");
 assert.match(app,/canShowOwnerSkills\(user\) \? <OwnerSkillsSettings user=\{user\} context="platform"/);
 assert.match(app,/canShowOwnerSkills\(user\) \? <OwnerSkillsSettings user=\{user\} context="business"/);
 assert.match(app,/result\.revoked!==true\|\|result\.reauthenticationRequired!==true/);
 assert.match(manager,/<WorkforceSkillManager \/>/);assert.doesNotMatch(manager,/fetch\(|localStorage/);
});
