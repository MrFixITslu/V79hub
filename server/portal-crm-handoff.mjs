import {requireDisplayedTerms} from "./portal-offer.mjs";
import {createHash} from "node:crypto";
import {signPlatformRequest} from "./platform-contract.mjs";
const fail=(status=409)=>Object.assign(Error("Verified CRM lead unavailable."),{status,publicMessage:"Verified CRM lead unavailable."});
export function createCrmLeadBridge({baseUrl,secret,fetchImpl=fetch}){
 return async function get(leadId){
  if(!Number.isSafeInteger(leadId)||leadId<1)throw fail(400);
  const base=new URL(baseUrl),key=secret();
  if(typeof key!=="string"||key.length<32||base.username||base.password||base.search||base.hash||base.pathname!=="/"||!(base.protocol==="https:"||(base.protocol==="http:"&&["website","v79website","localhost","127.0.0.1"].includes(base.hostname))))throw fail();
  const pathname="/api/platform/crm-lead/"+leadId,timestamp=String(Date.now());
  const response=await fetchImpl(base.origin+pathname,{method:"GET",headers:{"x-v79-service-id":"v79-hub","x-v79-timestamp":timestamp,"x-v79-signature":signPlatformRequest({method:"GET",pathname,timestamp,body:"",secret:key})},redirect:"error",signal:AbortSignal.timeout(5000)});
  if(!response.ok)throw fail();
  const reader=response.body?.getReader();if(!reader)throw fail();const chunks=[];let n=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>8192)throw fail();chunks.push(Buffer.from(value));}}finally{await reader.cancel().catch(()=>{});}
  const v=JSON.parse(Buffer.concat(chunks,n).toString("utf8"));
  if(v.leadId!==leadId||typeof v.name!=="string"||typeof v.company!=="string"||typeof v.email!=="string"||!Number.isFinite(Date.parse(v.createdAt))||typeof v.converted!=="boolean"||! /^[a-f0-9]{64}$/.test(v.identityDigest||""))throw fail();
  if(createHash("sha256").update(JSON.stringify([v.leadId,v.createdAt,v.name,v.company,v.email])).digest("hex")!==v.identityDigest)throw fail();
  return v;
 };
}
export function portalContract(offer,months){
 requireDisplayedTerms(offer);
 const cents=v=>{if(typeof v!=="string"||! /^(?:0|[1-9][0-9]{0,7})(?:\.[0-9]{1,2})?$/.test(v))throw fail(400);const [a,b=""]=v.split(".");return BigInt(a)*100n+BigInt(b.padEnd(2,"0"));};
 const monthly=cents(offer.monthlyPrice),oneOff=cents(offer.oneOffPrice);
 if(!Number.isSafeInteger(months)||months<0||months>60||(monthly>0n?months<1:months!==0))throw Object.assign(Error("Enter the agreed recurring contract duration (1–60 months), or zero for a one-off offer."),{status:400,publicMessage:"Enter the agreed recurring contract duration (1–60 months), or zero for a one-off offer."});
 if(offer.minimumMonths!==undefined&&(!Number.isSafeInteger(offer.minimumMonths)||months<offer.minimumMonths))throw fail(409);
 const total=oneOff+monthly*BigInt(months);
 if(total<=0n||total>999999999999n)throw fail(400);
 const scope=[offer.title,offer.scope,"Exclusions: "+offer.exclusions,"Assumptions and tax treatment: "+offer.assumptionsAndTaxTreatment,...(offer.packageTitle?["Approved package: "+offer.packageTitle+"; minimum months "+offer.minimumMonths]:[]),"XCD before tax: one-off "+offer.oneOffPrice+"; monthly "+offer.monthlyPrice+"; agreed months "+months+"."].join("\n");
 if(!scope.trim()||scope.length>2000)throw Object.assign(Error("Accepted offer exceeds CRM scope limit; reconcile the offer before conversion."),{status:409,publicMessage:"Accepted offer exceeds CRM scope limit; reconcile the offer before conversion."});
 return {contractValueMinor:Number(total),scope};
}
