import {createHash} from "node:crypto";
import {taskDigest} from "./workforce-specialist-delivery.mjs";
import {builtinSkillDetail} from "./workforce-builtins.mjs";
const fail=(status,message)=>Object.assign(Error(message),{status,publicMessage:message});
const fingerprint=/^[a-f0-9]{64}$/;
const roles={sop:["coo","ceo"],assessment:["strategy","ceo"],commercial:["finance","ceo"],proposal:["finance","ceo"],document:["coo","ceo"],"service-package":["finance","ceo"]};
export function reviewContract(record){
 if(!roles[record?.kind]||!fingerprint.test(record.fingerprint||""))throw fail(400,"Invalid review revision.");
 const checklist={
  sop:"Review scenario, prerequisites, safe operating steps, evidence, escalation and success criteria. Identify missing evidence and unsafe assumptions.",
  assessment:"Review documented consultation, current process, evidence, risks, pilot scope, measurable criteria and customer qualification. Identify missing evidence.",
  commercial:"Review the cost evidence, Trinidad benchmark comparability, scope limits, margin and proposed commercial terms. Do not approve a rate.",
  proposal:"Review one-off and recurring delivery cost, proposed selling prices, tax assumptions, exclusions and profitability. Do not authorise a quotation.",
  document:"Review the intended customer, scope, confidentiality, source evidence and exact content before sharing. Do not publish.",
  "service-package":"Review delivery cost, service limits, exclusions, SLA commitments, minimum term, margin, price validity and benchmark evidence. Quote-only services require customer-specific costing. Do not publish rates."
 }[record.kind];
 // Do not copy private free text or personal information to a model task.
 // The specialist receipt is an advisory checklist, not a content audit.
 const exception=record.kind==="proposal"&&record.marginException?" Separate founder margin exception required for "+record.marginException.periods.map(p=>p.period+":"+p.classification).join(", ")+".":"";
 const numeric=record.kind==="proposal"&&record.costing? " XCD one-off floor "+record.costing.oneOffPriceFloorXcd+" monthly floor "+record.costing.monthlyPriceFloorXcd+".": "";
 return {title:"Review Operations Centre "+record.kind+" revision "+record.revision,
  detail:"Exact revision fingerprint "+record.fingerprint+". "+checklist+numeric+exception+" Advice only; private source content must be independently reviewed by the founder.",roles:[...roles[record.kind]],system:"hub"};
}
export function verifiedReviewEvidence(state,record,owner){
 if(!state||state.paused)throw fail(409,"Workforce review ledger unavailable or paused.");
 const c=reviewContract(record);
 const out=[];
 for(const role of c.roles){
  const matching=state.jobs.filter(j=>{
   if(j.organizationId!==owner.organizationId||j.operation!=="run_specialist_review"||j.status!=="succeeded"||j.result?.ownerAccepted!==true||
    j.result.acceptedBy!==owner.userId||j.payload?.specialist!==role||j.payload.skillSha!==builtinSkillDetail(role).skillSha||
    j.result.skillSha!==j.payload.skillSha||j.result.taskDigest!==j.payload.taskDigest||typeof j.result.output!=="string"||
    createHash("sha256").update(j.result.output).digest("hex")!==j.result.outputSha256||j.approval?.digest!==j.digest)return false;
   const t=state.tasks.find(t=>t.id===j.payload.taskId&&t.organizationId===owner.organizationId);
   const origin=t&&state.jobs.find(x=>x.id===t.jobId&&x.organizationId===owner.organizationId);
   return t&&t.title===c.title&&t.detail===c.detail&&t.system===c.system&&taskDigest(t)===j.payload.taskDigest&&
    t.status==="completed"&&t.completion?.reviewJobId===j.id&&t.completion.outputSha256===j.result.outputSha256&&
    origin?.operation==="create_work_item"&&origin.status==="succeeded"&&origin.result?.taskId===t.id&&origin.approval?.digest===origin.digest;
  });
  if(!matching.length)throw fail(409,"Accepted "+role+" advisory review of this exact revision is required.");
  const selected=matching.at(-1);
  const reviewedAt=Date.parse(selected.result.acceptedAt);
  if(!Number.isFinite(reviewedAt)||(out.length&&reviewedAt<Date.parse(out.at(-1).acceptedAt)))throw fail(409,"Specialist advisory review must precede CEO advisory review.");
  out.push({role,jobId:selected.id,outputSha256:selected.result.outputSha256,acceptedAt:selected.result.acceptedAt});
 }
 return out;
}
export function searchPublishedSops(records,query,role=null){
 if(typeof query!=="string"||query.trim().length<2||query.length>120||/[\x00-\x1f\x7f]/.test(query))throw fail(400,"Enter a search term of 2–120 characters.");
 const terms=query.toLowerCase().trim().split(/\s+/).slice(0,8);
 return records.filter(r=>!role||(r.data.workforceRoles||"").split(",").map(x=>x.trim()).includes(role)).map(r=>{
  const words=[r.data.title,r.data.scenario,r.data.department,r.data.instructions].join(" ").toLowerCase();
  return {r,score:terms.filter(t=>words.includes(t)).length};
 }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.r.data.title.localeCompare(b.r.data.title)).slice(0,5).map(({r})=>({
  id:r.id,revision:r.revision,title:r.data.title,department:r.data.department,scenario:r.data.scenario,instructions:r.data.instructions,successCriteria:r.data.successCriteria,escalation:r.data.escalation,reviewDate:r.data.reviewDate,publishedAt:r.publishedAt
 }));
}
