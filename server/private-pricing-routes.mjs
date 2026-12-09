// Private owner pricing bridge, never called by customer portal or workforce agents.
import {randomUUID} from "node:crypto";
import {signPlatformRequest} from "./platform-contract.mjs";
import {calculateCommercialEstimate} from "./commercial-pricing-engine.mjs";
const path="/api/platform/private-pricing/rates";
const fail=(status,publicMessage)=>Object.assign(Error(publicMessage),{status,publicMessage});
export function createPricingRateBridge({baseUrl,secret,ownerOrganizationId,ownerHubUserId,fetchImpl=fetch,now=()=>Date.now()}){
 return async(action,input=null)=>{
  let base;try{base=new URL(baseUrl);}catch{throw fail(503,"Private pricing connection unavailable.");}
  const key=secret();
  if(typeof key!=="string"||key.length<32||!ownerOrganizationId||!ownerHubUserId||base.username||base.password||base.search||base.hash||base.pathname!=="/"||base.protocol!=="https:")throw fail(503,"Private pricing connection unavailable.");
  const requestId=action==="append"?input?.requestId:randomUUID();
  if(!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(requestId||""))throw fail(400,"Invalid request identifier.");
  const body=JSON.stringify({action,input,organizationId:ownerOrganizationId,ownerHubUserId,requestId}),timestamp=String(now());
  let response;
  try{response=await fetchImpl(base.origin+path,{method:"POST",headers:{"content-type":"application/json","x-v79-service-id":"v79-hub-pricing","x-v79-timestamp":timestamp,"x-v79-signature":signPlatformRequest({method:"POST",pathname:path,timestamp,body,secret:key})},body,redirect:"error",signal:AbortSignal.timeout(5000)});}catch{throw fail(503,"Tiquet rates unavailable.");}
  if(!response.ok)throw fail([400,403,404,409].includes(response.status)?response.status:503,"Tiquet rate request rejected.");
  const reader=response.body?.getReader();if(!reader)throw fail(503,"Tiquet rates unavailable.");
  const chunks=[];let n=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>524288)throw fail(503,"Tiquet response too large.");chunks.push(Buffer.from(value));}}finally{await reader.cancel().catch(()=>{});}
  let v;try{v=JSON.parse(Buffer.concat(chunks,n).toString("utf8"));}catch{throw fail(503,"Invalid Tiquet response.");}
  if(v?.requestId!==requestId||v.organizationId!==ownerOrganizationId||v.ownerHubUserId!==ownerHubUserId||!v.result)throw fail(503,"Tiquet identity mismatch.");
  if(action==="read"&&(!Array.isArray(v.result.staff)||!Array.isArray(v.result.rates)||v.result.organizationId!==ownerOrganizationId||v.result.ownerHubUserId!==ownerHubUserId||v.result.staff.length>101||v.result.rates.length>1000))throw fail(503,"Invalid Tiquet rate data.");
  if(action==="actual-labour-preview"){
   const r=v.result;
   if(r.reviewReceipt!==undefined&&(typeof r.reviewReceipt!=="string"||r.reviewReceipt.length>4096||!/^([A-Za-z0-9_-]+)\.([a-f0-9]{64})$/.test(r.reviewReceipt)))throw fail(503,"Invalid linked labour receipt.");
   if(r.status!=="DRAFT_ONLY_NOT_RECORDED"||r.organizationId!==ownerOrganizationId||!input||["jobId","staffId","workDate","minutes","workReference"].some(k=>r[k]!==input[k])||r.currency!=="XCD"||!Number.isSafeInteger(r.amountMinor)||r.amountMinor<=0||!Number.isSafeInteger(r.rateMinor)||r.rateMinor<=0||!/^tiquet-labour-[a-f0-9]{64}$/.test(r.sourceId||"")||!/^([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/i.test(r.projectId||"")||!/^([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/i.test(r.rateId||"")||typeof r.approvalId!=="string"||!r.approvalId||typeof r.rateEffectiveFrom!=="string"||r.rateEffectiveFrom>r.workDate||r.amountMinor!==Number((BigInt(r.rateMinor)*BigInt(r.minutes)+59n)/60n))throw fail(503,"Invalid linked labour draft.");
  }
  return v.result;
 };
}
export function mountPrivatePricing(app,{requireAuth,ownerContext,sameOrigin,freshMfa,bridge,beginWrite,estimates=/** @type {ReturnType<typeof import("./private-estimates.mjs").createPrivateEstimates>|null} */(null)}){
 const route=fn=>async(req,res)=>{res.setHeader("Cache-Control","no-store");try{const actor=ownerContext(req);if(!actor)throw fail(403,"Founder MFA session required.");return res.json(await fn(req,actor));}catch(e){return res.status(e.publicMessage?e.status:503).json({error:e.publicMessage||"Private pricing unavailable."});}};
 app.get("/api/private-pricing/rates",requireAuth,route(()=>bridge("read")));
 app.get("/api/private-pricing/estimates",requireAuth,route((_req,actor)=>{
  if(!estimates)throw fail(503,"Estimate storage unavailable.");return estimates.list(actor);
 }));
 app.post("/api/private-pricing/estimates",requireAuth,route(async(req,actor)=>{
  if(!sameOrigin(req)||!freshMfa(req))throw fail(403,"Fresh founder MFA and same origin required.");
  if(!estimates)throw fail(503,"Estimate storage unavailable.");
  const end=beginWrite();try{return await estimates.save(actor,req.body);}finally{end();}
 }));

 app.post("/api/private-pricing/preview",requireAuth,route(async req=>{
  if(!sameOrigin(req))throw fail(403,"Same origin required.");
  const data=await bridge("read");
  const active=new Set(data.staff.map(s=>s.staffId));
  if(!Array.isArray(req.body?.staff)||req.body.staff.some(s=>!active.has(s?.staffId)))throw fail(400,"Select active Tiquet staff.");
  return calculateCommercialEstimate(req.body,data.rates);
 }));
 app.post("/api/private-pricing/actual-labour-preview",requireAuth,route(async req=>{
  if(!sameOrigin(req)||!freshMfa(req))throw fail(403,"Fresh founder MFA and same origin required.");
  return bridge("actual-labour-preview",req.body);
 }));
 app.post("/api/private-pricing/rates",requireAuth,route(async req=>{
  if(!sameOrigin(req)||!freshMfa(req))throw fail(403,"Fresh founder MFA and same origin required.");
  const end=beginWrite();try{return await bridge("append",req.body);}finally{end();}
 }));
}
