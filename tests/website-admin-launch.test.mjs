import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {register} from "tsx/esm/api";
register();
const {websiteAdminUrl,appLaunchUrl}=await import("../src/lib/appLaunch.ts");
const {SuiteShortcuts}=await import("../src/components/SuiteShortcuts.tsx");
test("Website Admin starts only on the matching Website origin",()=>{
  assert.equal(websiteAdminUrl("https://hub.v79sl.com"),"https://v79sl.com/api/admin/hub-sso/start");
  for(const origin of ["https://hub.v79sl.com.other.test","http://hub.v79sl.com","https://hub-gateway:4444",""])assert.equal(websiteAdminUrl(origin),null);
});
test("staging operator gets Website Admin without a catalogue record, never a live fallback",()=>{
  globalThis.window={location:new URL("https://hub-gateway:4443/")};
  try{
    const render=(platformOperator,apps=[],compact=true)=>renderToStaticMarkup(React.createElement(SuiteShortcuts,{apps,compact,user:{platformOperator,role:"admin"},onNavigate(){}}));
    for(const compact of [true,false]){
      const page=render(true,[],compact);
      assert.match(page,/href="https:\/\/website-gateway:4443\/api\/admin\/hub-sso\/start" target="_self"/);
      assert.doesNotMatch(page,/v79sl\.com/);
      assert.doesNotMatch(render(false,[],compact),/Website Admin|hub-sso/);
    }
    const app={id:"app-website",appUrl:"https://untrusted.invalid"};
    assert.equal(appLaunchUrl(app),websiteAdminUrl());
    assert.doesNotMatch(render(false,[app]),/hub-sso/);
    assert.doesNotMatch(render(true,[{...app,launchReady:false}]),/hub-sso/);
  }finally{delete globalThis.window}
});
