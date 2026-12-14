import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { register } from "tsx/esm/api";
register();
const { SuiteShortcuts } = await import("../src/components/SuiteShortcuts.tsx");
const render = (user, apps, compact = false) => renderToStaticMarkup(React.createElement(SuiteShortcuts, { user, apps, compact, onNavigate() {} }));
const customer = { id: "synthetic-customer", role: "admin", username: "qa", permissions: ["overview","connections"] };
const owner = { ...customer, platformOperator: true, ownerAgent: true };
const app = (id, appUrl, launchReady = true) => ({id, appUrl, launchReady, ssoSupported: true});
const tiquet = app("app-tiquet", "https://tiquet.v79sl.com");
const website = app("app-website", "https://v79sl.com");

test("official master company logo is the byte-identical repository approved asset", () => {
  const bytes = readFileSync(new URL("../public/brand/vision79-official-company.png", import.meta.url));
  assert.equal(createHash("sha256").update(bytes).digest("hex"), "115c60b7976598e09ca01813af03d316475fa35488fe0e5b923db8f5eeb41744");
  for (const name of ["../src/App.tsx","../src/components/Sidebar.tsx"]) {
    assert.match(readFileSync(new URL(name, import.meta.url),"utf8"), /\/brand\/vision79-official-company\.png/);
  }
});
test("both sidebar and dashboard retain server-returned app allowlist and owner-only boundaries", () => {
  for (const compact of [false,true]) {
    const html = render(customer,[tiquet,website],compact);
    assert.match(html,/href="\/api\/apps\/tiquet\/launch"/);
    assert.doesNotMatch(html,/Website|AI Workforce|FFPRO|Marketing|Academy/);
    assert.doesNotMatch(render({...customer,ownerAgent:true},[website],compact), /AI Workforce|Website/);
    const authorized = render(owner,[tiquet,website],compact);
    assert.match(authorized,/Website/);
    assert.match(authorized,/AI Workforce/);
    assert.match(authorized,/Owner only/);
  }
});
test("unassigned or not-ready services never get a launch href", () => {
  const absent = render(owner,[]);
  assert.doesNotMatch(absent,/Tiquet|Website|POS|FFPRO|Marketing|Academy/);
  const blocked = render(customer,[app("app-tiquet","https://tiquet.v79sl.com",false)]);
  assert.match(blocked,/aria-disabled="true"/);
  assert.doesNotMatch(blocked,/href=/);
});
test("dashboard preserves source-truth contract and labels unverified counts honestly", () => {
  const src = readFileSync(new URL("../src/components/HubOverview.tsx",import.meta.url),"utf8");
  assert.match(src,/fetch\("\/api\/dashboard\/summary"/);
  assert.match(src,/OwnerApprovalPreview/);
  assert.match(src,/user\.platformOperator === true && canAccessHubView\("assistant", user\)/);
  assert.match(src,/Workflow guide · live stage totals are not yet available/);
  assert.match(src,/Application details/);
  assert.match(src,/Course enrolments/);
});
