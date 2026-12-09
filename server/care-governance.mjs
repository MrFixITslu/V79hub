import {randomUUID} from "node:crypto";
import {currentCommercial} from "./service-catalogue.mjs";
const fail=(status,message)=>Object.assign(Error(message),{status,publicMessage:message});
const exact=(v,k)=>v&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).sort().join(",")===k;
const text=(v,n)=>typeof v==="string"&&v.trim().length>0&&v.length<=n&&!/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(v);
const reference=v=>typeof v==="string"&&/^HELP-[a-f0-9-]{36}$/i.test(v);
const append=(s,k,v)=>{s[k]??=[];if(s[k].length>=2000)throw fail(409,"Care ledger capacity reached.");s[k].push(v);return v;};
const last=(s,k,fn)=>(s[k]||[]).filter(fn).at(-1);
function policy(s,r){
 // Bind targets when the confirmed receipt arrives, never retroactively.
 return (s.carePolicies||[]).find(p=>p.id===r.carePolicyId)||null;
}
export function currentCarePolicy(s){
 const p=(s.carePolicies||[]).at(-1);if(!p?.enabled)return null;
 try{if(currentCommercial(s,p.commercialReference).fingerprint!==p.commercialFingerprint)return null;}catch(e){if(e.publicMessage)return null;throw e;}
 return p;
}
export function careAction(s,actor,input,now=Date.now()){
 if(!exact(input,"action,data"))throw fail(400,"Invalid care action.");
 const b=input.data,meta={actorUserId:actor.userId,at:new Date(now).toISOString()};
 if(input.action==="portal-reply"){
  if(!exact(b,"message,reference,requestId")||!reference(b.reference)||!text(b.message,2000)||! /^[a-f0-9-]{36}$/i.test(b.requestId||""))throw fail(400,"Exact support reference, reply and request ID required.");
  const matches=(s.portalSupportReceipts||[]).filter(r=>r.reference===b.reference);if(matches.length!==1)throw fail(404,"Unique confirmed support receipt required.");
  const r=matches[0],prior=(s.carePortalReplies||[]).find(x=>x.requestId===b.requestId);
  if(prior){if(prior.reference!==r.reference||prior.message!==b.message.trim())throw fail(409,"Reply request conflict.");return prior;}
  const reply=append(s,"carePortalReplies",{id:randomUUID(),requestId:b.requestId,reference:r.reference,organizationId:r.organizationId,userId:r.userId,message:b.message.trim(),...meta});
  if(!last(s,"careEvents",e=>e.reference===r.reference&&e.kind==="human-response"&&e.provenance==="authenticated founder portal reply")){
   append(s,"careEvents",{id:randomUUID(),reference:r.reference,organizationId:r.organizationId,kind:"human-response",occurredAt:reply.at,evidence:"Authenticated portal reply "+reply.id,provenance:"authenticated founder portal reply",...meta});
  }
  return reply;
 }
 if(input.action==="report-schedule"){
  if(!exact(b,"enabled,evidence")||typeof b.enabled!=="boolean"||!text(b.evidence,4000))throw fail(400,"Explicit internal report schedule decision required.");
  const prior=(s.careReportSchedules||[]).at(-1);
  if(prior?.enabled===b.enabled)return prior;
  return append(s,"careReportSchedules",{id:randomUUID(),enabled:b.enabled,evidence:b.evidence.trim(),schedule:"Friday 06:00 AST",delivery:"internal Hub dashboard only",...meta});
 }
 if(input.action==="policy"){
  if(!exact(b,"commercialReference,enabled,evidence,resolutionHours,responseHours")||typeof b.enabled!=="boolean"||!text(b.evidence,4000))throw fail(400,"Enter exact policy evidence.");
  if(!b.enabled)return append(s,"carePolicies",{id:randomUUID(),enabled:false,evidence:b.evidence.trim(),...meta});
  const c=currentCommercial(s,b.commercialReference);
  if(!Number.isSafeInteger(b.responseHours)||!Number.isSafeInteger(b.resolutionHours)||b.responseHours<1||b.resolutionHours<b.responseHours||b.resolutionHours>720)throw fail(400,"Set explicit elapsed-hour targets (1–720; resolution not earlier than response).");
  return append(s,"carePolicies",{id:randomUUID(),enabled:true,commercialReference:b.commercialReference,commercialFingerprint:c.fingerprint,responseHours:b.responseHours,resolutionHours:b.resolutionHours,evidence:b.evidence.trim(),...meta});
 }
 if(input.action==="event"){
  if(!exact(b,"evidence,kind,occurredAt,reference")||!reference(b.reference)||!["human-response","customer-confirmed-resolution","complaint-review","complaint-close"].includes(b.kind)||!text(b.evidence,4000))throw fail(400,"Exact support reference and evidence required.");
  const receipts=(s.portalSupportReceipts||[]).filter(r=>r.reference===b.reference);
  if(receipts.length!==1)throw fail(404,"Unique confirmed support receipt required.");
  const r=receipts[0],t=Date.parse(b.occurredAt),start=Date.parse(r.recordedAt);
  if(!Number.isFinite(t)||t<start||t>now||new Date(t).toISOString()!==b.occurredAt)throw fail(400,"Enter a valid observation time between receipt and now.");
  const existing=last(s,"careEvents",e=>e.reference===b.reference&&e.kind===b.kind);
  if(existing){if(existing.occurredAt===b.occurredAt&&existing.evidence===b.evidence.trim())return existing;throw fail(409,"This event is already recorded; preserve original evidence.");}
  if(b.kind.startsWith("complaint-")){
   const f=last(s,"portalFeedback",f=>f.reference===b.reference&&f.category==="complaint"&&f.organizationId===r.organizationId&&f.userId===r.userId);
   if(!f||t<Date.parse(f.recordedAt))throw fail(409,"Confirmed complaint evidence required.");
  }
  const predecessor=b.kind==="customer-confirmed-resolution"?"human-response":b.kind==="complaint-close"?"complaint-review":null;
  if(predecessor){const prior=last(s,"careEvents",e=>e.reference===b.reference&&e.kind===predecessor);if(!prior||t<Date.parse(prior.occurredAt))throw fail(409,"Record the preceding evidenced event first.");}
  return append(s,"careEvents",{id:randomUUID(),reference:r.reference,organizationId:r.organizationId,kind:b.kind,occurredAt:b.occurredAt,evidence:b.evidence.trim(),provenance:"founder-attested, not independently verified",...meta});
 }
 throw fail(400,"Unknown care action.");
}
export function careGovernance(s,now=Date.now()){
 const receipts=s.portalSupportReceipts||[],events=s.careEvents||[],feedback=s.portalFeedback||[];
 const pending=[],samples={response:[],resolution:[]},weekly={response:[],resolution:[]};
 const weekStart=now-7*86400000;
 for(const r of receipts){
  const start=Date.parse(r.recordedAt);if(!Number.isFinite(start)||start>now)continue;
  const p=policy(s,r),response=last(s,"careEvents",e=>e.reference===r.reference&&e.kind==="human-response"&&e.provenance==="authenticated founder portal reply")||last(s,"careEvents",e=>e.reference===r.reference&&e.kind==="human-response"),resolution=last(s,"careEvents",e=>e.reference===r.reference&&e.kind==="customer-confirmed-resolution"&&e.provenance==="authenticated customer portal confirmation")||last(s,"careEvents",e=>e.reference===r.reference&&e.kind==="customer-confirmed-resolution");
  const complaint=last(s,"portalFeedback",f=>f.reference===r.reference&&f.category==="complaint");
  const review=last(s,"careEvents",e=>e.reference===r.reference&&e.kind==="complaint-review"),closed=last(s,"careEvents",e=>e.reference===r.reference&&e.kind==="complaint-close");
  const age=(now-start)/3600000;
  for(const [k,event,limit] of [["response",response,p?.responseHours],["resolution",resolution,p?.resolutionHours]]){
   if(event){const hours=(Date.parse(event.occurredAt)-start)/3600000;if(Number.isFinite(hours)&&hours>=0){const sample={hours,met:limit==null?null:hours<=limit,authenticated:event.provenance==="authenticated founder portal reply"||event.provenance==="authenticated customer portal confirmation"};samples[k].push(sample);if(start>weekStart)weekly[k].push(sample);}}
  }
  if(!resolution||complaint&&!closed)pending.push({reference:r.reference,recordedAt:r.recordedAt,policyAssigned:Boolean(p),responseRecorded:Boolean(response),resolutionRecorded:Boolean(resolution),responseProvenance:response?.provenance??null,resolutionProvenance:resolution?.provenance??null,responseOverdue:p&&!response?age>p.responseHours:null,resolutionOverdue:p&&!resolution?age>p.resolutionHours:null,complaint:complaint&&!closed?(review?"reviewed-open":"CEO review required"):null});
 }
 const metrics=a=>({evidencedCount:a.length,authenticatedCount:a.filter(x=>x.authenticated).length,meanHours:a.length?Math.round(a.reduce((n,x)=>n+x.hours,0)*100/a.length)/100:null,targetSamples:a.filter(x=>x.met!==null).length,targetMet:a.filter(x=>x.met===true).length});
 return {provenance:"Authenticated portal events and founder-attested observations; separate authenticated counts; elapsed hours; not contractual SLA certification",policy:currentCarePolicy(s),open:pending,weekly:{periodDays:7,response:metrics(weekly.response),resolution:metrics(weekly.resolution)},allTime:{response:metrics(samples.response),resolution:metrics(samples.resolution)}};
}

// Friday 06:00 in Saint Lucia is Friday 10:00 UTC throughout the year.
// Report is as-of cutoff: late-entered evidence does not alter a closed week.
export function dueCareReport(s,now=Date.now()){
 const schedule=(s.careReportSchedules||[]).at(-1);
 if(!schedule?.enabled)return null;
 const day=new Date(now-4*3600000),offset=(day.getUTCDay()+2)%7;
 const cutoff=Date.UTC(day.getUTCFullYear(),day.getUTCMonth(),day.getUTCDate()-offset,10);
 const week=7*86400000,latest=cutoff>now?cutoff-week:cutoff,enabledAt=Date.parse(schedule.at);
 if(!Number.isFinite(enabledAt)||enabledAt>latest)return null;
 // Replay oldest missing Friday within the CURRENT enabled interval, one
 // snapshot per tick. Never generate for a period while reporting was disabled.
 let end=latest-Math.floor((latest-enabledAt)/week)*week;
 const completed=new Set((s.careWeeklyReports||[]).map(r=>r.periodEnd));
 while(end<=latest&&completed.has(new Date(end).toISOString()))end+=week;
 if(end>latest)return null;
 const start=end-week;
 const before=(v,k)=>Number.isFinite(Date.parse(v[k]))&&Date.parse(v[k])<=end;
 const receipts=(s.portalSupportReceipts||[]).filter(r=>before(r,"recordedAt")),events=(s.careEvents||[]).filter(e=>before(e,"at")&&before(e,"occurredAt")),feedback=(s.portalFeedback||[]).filter(f=>before(f,"recordedAt"));
 const asOf={...s,portalSupportReceipts:receipts,careEvents:events,portalFeedback:feedback};
 const g=careGovernance(asOf,end);
 return {periodStart:new Date(start).toISOString(),periodEnd:new Date(end).toISOString(),generatedAt:new Date(now).toISOString(),scheduleId:schedule.id,confirmedRequests:receipts.filter(r=>Date.parse(r.recordedAt)>start).length,feedbackCount:feedback.filter(r=>Date.parse(r.recordedAt)>start).length,weekly:g.weekly,openCount:g.open.length,open:g.open.filter(x=>x.complaint||x.responseOverdue===true||x.resolutionOverdue===true).slice(0,100),exceptionCount:g.open.filter(x=>x.complaint||x.responseOverdue===true||x.resolutionOverdue===true).length,provenance:g.provenance,delivery:"internal dashboard only; no external notification"};
}
export function storeDueCareReport(s,now=Date.now()){
 const report=dueCareReport(s,now);
 return report?append(s,"careWeeklyReports",report):null;
}
