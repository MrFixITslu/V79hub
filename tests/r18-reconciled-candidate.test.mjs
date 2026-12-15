import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { PRODUCT_BINDING_FLAGS, productBindingEnabled } from "../server/product-session-binding.mjs";

// Strict Git blob guards for the owner-authorised R3 source candidate.
// Previous accepted values and immutable recovered provenance are recorded in
// docs/launch/hub-r3-source-acceptance-20261119.json.
// This is source acceptance only, not production release approval.
const historicalR3 = {
  "server.ts": "7d8b791f7416ebc9f36fabb70473c674e7c973ed",
  "src/App.tsx": "1cc808958b331124f7c0476a065e44bc80ccd831",
  "src/components/Login.tsx": "98cf523d2bc8b8ac8ff5c75896e9913a37e353a5",
  "src/components/Sidebar.tsx": "e3ac9f4eb15345cf00786ec51755fdbf5515dda6",
  "src/components/AdminConsole.tsx": "e21c2fe167c53f180ce0f2b1dff8071bf834b0b7",
  "scripts/hub-isolated-browser-preview.mjs": "f7761f0fa93d9bc279ac28514fab95e72bfca894",
  "src/components/HubOverview.tsx": "088094e8afd16832499454b729a2d42e9318c629",
  "src/index.css": "05395ab058ef7b4a58140b94a761a2d7052b306e",
  "src/lib/dashboardTruth.ts": "fe60c5afc82f8f093ec94923fcbec9d40e267e7d",
  "tests/hub-dashboard-truth.test.mjs": "13350b4437668d7d13792ca2def755fa545d2739",
  "server/google-login.mjs": "ee9f40c65ba661c2fb9b0e3e67f1f07ea64a0602",
  "server/pos-team-acknowledgement.mjs": "1415a351786d6478e73830d6ce5647a26c712a61",
  "src/components/GoogleSignIn.tsx": "1f597890e965edb4ac3a95bfb7087aea9937c3ab",
  "scripts/hub-r3-isolated-browser-preview.mjs": "2cdd84705eb50f9d2c42ab47c119e8e33d07c56d",
  "tests/google-login-verifier.test.mjs": "c90279b5bc7a8b166a8a53c1fd3cb82d8c463e78"
};
function gitBlobSha(bytes) {
  const prefix = Buffer.from("blob " + bytes.length);
  return createHash("sha1").update(prefix).update(Buffer.from([0])).update(bytes).digest("hex");
}
// Immutable R3 record remains byte-for-byte intact. Only the explicitly
// reviewed R4 transition below is accepted for the current working tree.
const frozenR4 = {
  ...historicalR3,
  "server.ts": "c1d83ead869721e0f49829f99fc2a4e9202e6f36",
  "src/App.tsx": "5aee07a5bfc5757acc0fdcf838836895882095c1",
  "src/components/Login.tsx": "ce6658d1af922000e7a6999186d48f41fe27192c",
  "src/components/HubOverview.tsx": "1b7d37ea8f1dce7a114cdd0355e6c5b699e10e59",
  "src/index.css": "bf720a2221728130b203bb627dcf97d474272874",
  "src/lib/dashboardTruth.ts": "91e443e0def605823c29e00771dd85ed341c6d5f",
  "tests/hub-dashboard-truth.test.mjs": "cf9b468ec2da07144d46843ba0fefc1a8a4772a1",
  "server/product-session-binding.mjs": "37c7965c3c86b5fdfede875dedef2972b0219096",
  "server/session-lifetime.mjs": "ca2bccb44fa8ffff090a19c06c8cfa71e155a111",
  "tests/product-session-binding.test.mjs": "9f32bc9d6135366ed2850631694af2b581833a27",
  "tests/session-lifetime.test.mjs": "58d5907134a6e07be205d8640530fe82b06dec3d",
  "tests/paired-hub-tiquet-bound-session.test.mjs": "0430384450ba4905b36f62e7aa8b5fd232a27907",
  "src/components/AiProviderSettings.tsx": "95daea81a23e365d67230a9421f29146b8830bbc",
  "server/workforce-specialist-scopes.mjs": "2bfa55c469a235f9d57ffc6e4588ea9e94e8666d",
  "agent-service/workforce/integration-scopes.json": "2a67f6179cf505dbe113a99486ccc627b69fc404",
  "agent-service/workforce/chat-integration-scopes.json": "e7ab278e82c17edc032ef1b744cf526c22ed7596",
};
test("Historical R3 acceptance record remains intact", () => {
  const previous = readFileSync("docs/launch/hub-r3-source-acceptance-20261119.json");
  assert.equal(createHash("sha256").update(previous).digest("hex"), "c5a8e30a114fda3c47470c22d4dd66724fe8cd2c470f3662a2b9c74424509014");
  const r3 = JSON.parse(previous);
  const accepted = {...r3.prior_pins, ...Object.fromEntries(Object.entries(r3.updated_pins).map(([file, pin])=>[file,pin.recovered])), ...r3.additional_pins};
  assert.deepEqual(accepted,historicalR3);
});
test("R4 evidence record preserves exact historical and reviewed source pins", () => {
  const record = JSON.parse(readFileSync("docs/launch/hub-r4-source-acceptance-20261208.json","utf8"));
  assert.equal(record.prior_main,"13d01a82d4f382459a2899303100715f177ddde7");
  assert.equal(record.reviewed_source,"b924929c2ed5ad274c405348c6d778880d638dba");
  assert.deepEqual(record.r3_pins,historicalR3);
  assert.deepEqual(record.r4_pins,frozenR4);
});
// The immutable R3/R4 records above remain unchanged. This local candidate
// transition restores bounded skill transport and the approved support contact.
const candidateTransition = {
  "server.ts": {
    "prior": "c1d83ead869721e0f49829f99fc2a4e9202e6f36",
    "candidate": "4051c55ec50d323204293505036d244e1f9779e2"
  },
  "src/components/Login.tsx": {
    "prior": "ce6658d1af922000e7a6999186d48f41fe27192c",
    "candidate": "8486e066c861b25ee3f03dd8d71fb2131bf95128"
  }
};
test("Candidate transition preserves the historical record and explicitly identifies changed source", () => {
  const transition = JSON.parse(readFileSync("docs/launch/hub-ux-source-transition-20261209.json","utf8"));
  assert.equal(transition.status,"LOCAL_CANDIDATE_TRANSITION_NOT_RELEASE_APPROVAL");
  assert.equal(transition.parent,"74f2bf73a71e5a1fd29c58635f6cd176f096e093");
  assert.equal(transition.previous_record_sha256,createHash("sha256").update(readFileSync(transition.previous_record)).digest("hex"));
  assert.deepEqual(transition.changed_pins,candidateTransition);
  for(const [file, change] of Object.entries(candidateTransition))assert.equal(change.prior,frozenR4[file]);
});
const priorCandidatePins = {...frozenR4,...Object.fromEntries(Object.entries(candidateTransition).map(([file,change])=>[file,change.candidate]))};
// Keep R3/R4 and Dec 9 historical records immutable. The approved unified
// source freeze is a separate provenance transition, not production approval.
const unifiedPins = {
  "server.ts": {
    "prior": "4051c55ec50d323204293505036d244e1f9779e2",
    "candidate": "c3cbb6380af67b26cba4156effc4c450ceee037e",
    "verifiedPriorAncestor": "b9d140ab5ff0cf05a5a7196ee4e103186dc1e1d5"
  },
  "src/App.tsx": {
    "prior": "5aee07a5bfc5757acc0fdcf838836895882095c1",
    "candidate": "7763d442ff796048332a50d68dfb516d4eed8c1e",
    "verifiedPriorAncestor": "cb84e84dbbaaa7d6e509dc1ecf8a7c340dc0f381"
  },
  "src/components/Login.tsx": {
    "prior": "8486e066c861b25ee3f03dd8d71fb2131bf95128",
    "candidate": "f1fab2ae103d976402b7bb51b4cb4fabed12f40c",
    "verifiedPriorAncestor": "915c46b3d94639ca6c3bc1a33aa9fa674726f5a1"
  },
  "src/components/HubOverview.tsx": {
    "prior": "1b7d37ea8f1dce7a114cdd0355e6c5b699e10e59",
    "candidate": "d9284bd602aa44ed95fc9b5f6e9eb5fa5aa2112b",
    "verifiedPriorAncestor": "cb84e84dbbaaa7d6e509dc1ecf8a7c340dc0f381"
  }
};
test("Unified frozen source transition preserves exact predecessor and scoped changes",()=>{
 const record=JSON.parse(readFileSync("docs/launch/hub-unified-source-transition-20261210.json","utf8"));
 assert.equal(record.status,"FROZEN_SOURCE_VALIDATION_TRANSITION_NOT_RELEASE_APPROVAL");
 assert.equal(record.frozenSourceCommit,"8c9a2dc062ac5d017c4848216be41a034455023d");
 assert.equal(record.previousRecord,"docs/launch/hub-ux-source-transition-20261209.json");
 assert.equal(record.previousRecordSha256,"ef7d349457e02b331b4062c1b2e1ea135848745108531f2c99fccebecdf38eda");
 assert.equal(createHash("sha256").update(readFileSync(record.previousRecord)).digest("hex"),record.previousRecordSha256);
 assert.deepEqual(Object.keys(record.changedPins).sort(),Object.keys(unifiedPins).sort());
 for(const [file,pin] of Object.entries(unifiedPins)){
  assert.equal(pin.prior,priorCandidatePins[file]);
  const {history,...actual}=record.changedPins[file];
  assert.deepEqual(actual,pin);
  assert.ok(Array.isArray(history)&&history.length>0);
 }
});
const candidatePins={...priorCandidatePins,...Object.fromEntries(Object.entries(unifiedPins).map(([file,pin])=>[file,pin.candidate]))};
// Additive reviewed local transition. Prior R3/R4/Dec9/Dec10 records and pins remain immutable.
const reviewedDashboardPins = {
  "server.ts": {
    "prior": "c3cbb6380af67b26cba4156effc4c450ceee037e",
    "candidate": "96e5331c3bd91a820b010f74fbfffe1cb937cc88"
  },
  "src/App.tsx": {
    "prior": "7763d442ff796048332a50d68dfb516d4eed8c1e",
    "candidate": "4d23dd6a3ad0d3046915d11eda7ba325519768cd"
  },
  "src/components/Sidebar.tsx": {
    "prior": "e3ac9f4eb15345cf00786ec51755fdbf5515dda6",
    "candidate": "a26a0302cc2af2ae50f00ad4e684f0c46793a5f6"
  },
  "src/components/AdminConsole.tsx": {
    "prior": "e21c2fe167c53f180ce0f2b1dff8071bf834b0b7",
    "candidate": "ed4e8ee54effce593ecedc4e9bd97b4d38d1216d"
  },
  "src/components/HubOverview.tsx": {
    "prior": "d9284bd602aa44ed95fc9b5f6e9eb5fa5aa2112b",
    "candidate": "490e4090b7910a4fcb0986a6c6cc27914345221e"
  },
  "src/lib/dashboardTruth.ts": {
    "prior": "91e443e0def605823c29e00771dd85ed341c6d5f",
    "candidate": "704bf467c5a87c55e14b3d9cdc9d51a5877d4702"
  },
  "scripts/hub-r3-isolated-browser-preview.mjs": {
    "prior": "2cdd84705eb50f9d2c42ab47c119e8e33d07c56d",
    "candidate": "cab499649394e6bc01dfc748bffcb155ff166362"
  }
};
test("Reviewed dashboard source transition retains the exact predecessor and reviewed pins", () => {
  const bytes = readFileSync("docs/launch/hub-reviewed-dashboard-source-transition-20261214.json");
  assert.equal(createHash("sha256").update(bytes).digest("hex"), "3b270777c9f11b1ba1f8ad8ba535e9d3694366951c9e9ad26735cef705c0dc5d");
  const record = JSON.parse(bytes);
  assert.equal(record.status,"REVIEWED_LOCAL_SOURCE_TRANSITION_NOT_RELEASE_APPROVAL");
  assert.equal(record.baselineCommit,"8c9a2dc062ac5d017c4848216be41a034455023d");
  assert.equal(record.reviewedSourceCommit,"167c5cc14e42ebcd72876672f4aad140dde80d4d");
  assert.equal(record.reviewedSourceTree,"2fb8d2603e9ed9c0eb44dfd5026b968ed7fe7bfc");
  assert.equal(record.previousRecord,"docs/launch/hub-unified-source-transition-20261210.json");
  assert.equal(createHash("sha256").update(readFileSync(record.previousRecord)).digest("hex"),record.previousRecordSha256);
  assert.deepEqual(record.changedPins,reviewedDashboardPins);
  for (const [file,pin] of Object.entries(reviewedDashboardPins)) assert.equal(pin.prior,candidatePins[file]);
});
const reviewedCandidatePins = {...candidatePins,...Object.fromEntries(Object.entries(reviewedDashboardPins).map(([file,pin])=>[file,pin.candidate]))};
for (const [file, sha] of Object.entries(reviewedCandidatePins)) {
  test("Candidate release Git blob: " + file, () => {
    assert.equal(gitBlobSha(readFileSync(file)), sha);
  });
}
test("Hub retains feature-gated HMAC session lineage", () => {
  const server = readFileSync("server.ts", "utf8");
  assert.equal(PRODUCT_BINDING_FLAGS.tiquet,"V79_HUB_TIQUET_SESSION_BINDING");
  for (const product of ["pos","tiquet","ffpro","marketing"]) {
    assert.equal(productBindingEnabled(product,{}),false);
    assert.equal(productBindingEnabled(product,{[PRODUCT_BINDING_FLAGS[product]]:"1"}),true);
  }
  for (const marker of ["/api/platform/session/status", "/api/platform/session/consume", "verifyPlatformRequest"]) {
    assert.ok(server.includes(marker), "Missing security marker: " + marker);
  }
  const status = server.slice(server.indexOf('app.post("/api/platform/session/status"'),server.indexOf("function academyAllowed"));
  assert.match(status,/productBindingEnabled\(expectedProduct\)/);
  assert.match(status,/verifyPlatformRequest/);
  assert.match(status,/productSessionActive/);
  assert.doesNotMatch(status,/touchHubSessionLifetime/);
  const consume = server.slice(server.indexOf('app.post("/api/platform/session/consume"'),server.indexOf('server.on("upgrade"'));
  assert.match(consume,/productBindingEnabled\(product\)/);
  assert.match(consume,/productSessionActive\(bound/);
});
test("Hub dashboard delegates auth and preserves missing values", () => {
  const src = readFileSync("src/components/HubOverview.tsx", "utf8");
  for (const marker of ["dashboardTruth", "visibilityState", "appLaunchUrl"]) {
    assert.ok(src.includes(marker), "Missing dashboard marker: " + marker);
  }
});
