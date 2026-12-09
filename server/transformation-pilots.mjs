import {randomUUID} from "node:crypto";
const fail=(status,message)=>Object.assign(Error(message),{status,publicMessage:message});
const exact=(x,keys)=>x&&typeof x==="object"&&!Array.isArray(x)&&Object.keys(x).sort().join(",")===keys;
const text=(x,n)=>typeof x==="string"&&x.trim().length>0&&x.length<=n&&!/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(x);
const fp=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
const id=x=>typeof x==="string"&&/^[a-zA-Z0-9_-]{1,128}$/.test(x);
const date=()=>new Date().toISOString();
function value(x){
 if(typeof x!=="string"||! /^-?(?:0|[1-9][0-9]{0,8})(?:\.[0-9]{1,4})?$/.test(x))throw fail(400,"Use a numeric value with up to four decimal places.");
 const sign=x.startsWith("-")?-1n:1n,[a,b=""]=x.replace(/^-/,"").split(".");
 return sign*(BigInt(a)*10000n+BigInt(b.padEnd(4,"0")));
}
function latest(s,key,recordId){return (s[key]||[]).filter(r=>r.id===recordId).at(-1);}
function append(s,key,r){s[key]??=[];if(s[key].length>=1000)throw fail(409,"Pilot ledger capacity reached.");s[key].push(r);return r;}
function assessment(s,ref,qualified=false){
 if(!exact(ref,"fingerprint,id,revision")||!id(ref.id)||!fp(ref.fingerprint)||!Number.isSafeInteger(ref.revision))throw fail(400,"Exact assessment revision required.");
 const r=s.records.filter(x=>x.id===ref.id).at(-1),d=s.decisions.filter(x=>x.id===ref.id).at(-1);
 if(!r||r.kind!=="assessment"||r.fingerprint!==ref.fingerprint||r.revision!==ref.revision)throw fail(409,"Current assessment revision required.");
 if(qualified&&(d?.decision!=="qualify-assessment"||d.fingerprint!==r.fingerprint))throw fail(409,"Founder-qualified assessment required.");
 return r;
}
function checkCriteria(criteria,kind){
 if(!Array.isArray(criteria)||criteria.length<1||criteria.length>12)throw fail(400,"Enter 1–12 explicit criteria.");
 const labels=new Set();
 return criteria.map(c=>{
  if(!exact(c,kind==="score"?"label,maxPoints":"baseline,direction,label,target,unit")||!text(c.label,120)||labels.has(c.label.trim().toLowerCase()))throw fail(400,"Unique criterion labels required.");
  labels.add(c.label.trim().toLowerCase());
  if(kind==="score"){
   if(!Number.isSafeInteger(c.maxPoints)||c.maxPoints<1||c.maxPoints>100)throw fail(400,"Set each maximum score from 1 to 100.");
   return {label:c.label.trim(),maxPoints:c.maxPoints};
  }
  if(!text(c.unit,40)||!["at-least","at-most"].includes(c.direction))throw fail(400,"Set a measurement unit and target direction.");
  const base=value(c.baseline),target=value(c.target);
  if(c.direction==="at-least"?target<=base:target>=base)throw fail(400,"Target must improve on the documented baseline.");
  return {label:c.label.trim(),unit:c.unit.trim(),baseline:c.baseline,target:c.target,direction:c.direction};
 });
}
export function transformationAction(s,actor,input){
 if(!exact(input,"action,data")||typeof input.action!=="string")throw fail(400,"Invalid transformation action.");
 const b=input.data;
 const meta={actorUserId:actor.userId,at:date()};
 switch(input.action){
 case "approve-rubric":{
  if(!exact(b,"assessment,criteria,evidence,tier")||!text(b.tier,80)||!text(b.evidence,4000))throw fail(400,"Enter proposed tier, criteria and founder approval rationale.");
  const a=assessment(s,b.assessment),criteria=checkCriteria(b.criteria,"score");
  const terms={assessment:b.assessment,tier:b.tier.trim(),criteria,evidence:b.evidence.trim(),status:"approved-for-scoring-only"};
  const prior=(s.assessmentRubrics||[]).find(r=>r.assessment.fingerprint===terms.assessment.fingerprint&&r.assessment.id===terms.assessment.id&&r.tier===terms.tier&&r.evidence===terms.evidence&&JSON.stringify(r.criteria)===JSON.stringify(criteria));
  return prior||append(s,"assessmentRubrics",{id:randomUUID(),...terms,...meta});
 }
 case "record-score":{
  if(!exact(b,"results,rubricId")||!id(b.rubricId))throw fail(400,"Select an approved rubric.");
  const r=latest(s,"assessmentRubrics",b.rubricId);
  if(!r)throw fail(404,"Rubric unavailable.");
  assessment(s,r.assessment);
  if(!Array.isArray(b.results)||b.results.length!==r.criteria.length)throw fail(400,"Score every criterion.");
  let score=0,max=0;
  const results=b.results.map((x,i)=>{
   const c=r.criteria[i];if(!exact(x,"evidence,points")||!Number.isSafeInteger(x.points)||x.points<0||x.points>c.maxPoints||!text(x.evidence,2000))throw fail(400,"Each score requires valid points and evidence.");
   score+=x.points;max+=c.maxPoints;return {label:c.label,points:x.points,maxPoints:c.maxPoints,evidence:x.evidence.trim()};
  });
  const prior=(s.assessmentScores||[]).find(x=>x.rubricId===r.id&&JSON.stringify(x.results)===JSON.stringify(results));
  return prior||append(s,"assessmentScores",{id:randomUUID(),rubricId:r.id,assessment:r.assessment,tier:r.tier,results,score,max,percentage:Math.round(score*10000/max)/100,status:"evidence-only-not-qualified",...meta});
 }
 case "approve-pilot":{
  if(!exact(b,"assessment,criteria,evidence,scope")||!text(b.scope,4000)||!text(b.evidence,4000))throw fail(400,"Set the pilot scope and approval evidence.");
  assessment(s,b.assessment,true);
  const criteria=checkCriteria(b.criteria,"pilot");
  if((s.transformationPilots||[]).some(p=>p.assessment.id===b.assessment.id&&p.assessment.fingerprint===b.assessment.fingerprint&&["approved","measured","hold"].includes(latest(s,"transformationPilots",p.id)?.status)))throw fail(409,"Existing pilot is active; record outcomes or close it first.");
  return append(s,"transformationPilots",{id:randomUUID(),revision:1,assessment:b.assessment,scope:b.scope.trim(),criteria,evidence:b.evidence.trim(),status:"approved",...meta});
 }
 case "record-measurement":{
  if(!exact(b,"expectedRevision,pilotId,results")||!id(b.pilotId))throw fail(400,"Select exact pilot revision.");
  const p=latest(s,"transformationPilots",b.pilotId);
  if(!p||p.revision!==b.expectedRevision||!["approved","measured","hold"].includes(p.status))throw fail(409,"Pilot revision or status changed.");
  assessment(s,p.assessment,true);
  if(!Array.isArray(b.results)||b.results.length!==p.criteria.length)throw fail(400,"Record evidence for every criterion.");
  const results=b.results.map((x,i)=>{
   const c=p.criteria[i];if(!exact(x,"actual,evidence")||!text(x.evidence,2000))throw fail(400,"Measurement evidence required.");
   const observed=value(x.actual),target=value(c.target);
   return {...c,actual:x.actual,evidence:x.evidence.trim(),passed:c.direction==="at-least"?observed>=target:observed<=target};
  });
  return append(s,"transformationPilots",{...p,revision:p.revision+1,results,status:results.every(x=>x.passed)?"measured":"hold",...meta});
 }
 case "accept-rollout":{
  if(!exact(b,"customerAcceptance,evidence,expectedRevision,pilotId")||!id(b.pilotId)||!text(b.customerAcceptance,4000)||!text(b.evidence,4000))throw fail(400,"Customer acceptance and founder rollout decision evidence required.");
  const p=latest(s,"transformationPilots",b.pilotId);
  if(!p||p.revision!==b.expectedRevision||p.status!=="measured"||!p.results?.length||p.results.length!==p.criteria.length||!p.results.every(x=>x.passed===true))throw fail(409,"Every pilot target must pass before rollout approval.");
  assessment(s,p.assessment,true);
  return append(s,"transformationPilots",{...p,revision:p.revision+1,status:"rollout-approved",customerAcceptance:b.customerAcceptance.trim(),rolloutEvidence:b.evidence.trim(),acceptanceProvenance:"founder-attested customer acceptance; no external signature verified",...meta});
 }
 case "post-implementation-review":{
  if(!exact(b,"adoptionEvidence,customerEvidence,expectedRevision,lessonsLearned,pilotId,results,rolloutEvidence")||!id(b.pilotId)||!text(b.adoptionEvidence,4000)||!text(b.customerEvidence,4000)||!text(b.lessonsLearned,4000)||!text(b.rolloutEvidence,4000))throw fail(400,"Record rollout, customer, adoption and lessons-learned evidence.");
  const p=latest(s,"transformationPilots",b.pilotId);
  if(!p||p.revision!==b.expectedRevision||!["rollout-approved","post-review-hold"].includes(p.status))throw fail(409,"Exact approved rollout revision required.");
  if(!Array.isArray(b.results)||b.results.length!==p.criteria.length)throw fail(400,"Review every original target.");
  const results=b.results.map((x,i)=>{
   const c=p.criteria[i];if(!exact(x,"actual,evidence")||!text(x.evidence,2000))throw fail(400,"Post-rollout measurement evidence required.");
   const observed=value(x.actual),target=value(c.target);
   return {...c,actual:x.actual,evidence:x.evidence.trim(),passed:c.direction==="at-least"?observed>=target:observed<=target};
  });
  return append(s,"transformationPilots",{...p,revision:p.revision+1,postReview:{results,adoptionEvidence:b.adoptionEvidence.trim(),customerEvidence:b.customerEvidence.trim(),lessonsLearned:b.lessonsLearned.trim(),rolloutEvidence:b.rolloutEvidence.trim(),provenance:"founder-attested evidence; no external execution verified"},status:results.every(x=>x.passed)?"post-review-recorded":"post-review-hold",...meta});
 }
 case "close-pilot":{
  if(!exact(b,"evidence,expectedRevision,pilotId")||!id(b.pilotId)||!text(b.evidence,4000))throw fail(400,"Closure rationale required.");
  const p=latest(s,"transformationPilots",b.pilotId);
  if(!p||p.revision!==b.expectedRevision||!["approved","measured","hold"].includes(p.status))throw fail(409,"Pilot revision or status changed.");
  return append(s,"transformationPilots",{...p,revision:p.revision+1,status:"closed-without-rollout",closureEvidence:b.evidence.trim(),...meta});
 }
 default:throw fail(400,"Unknown transformation action.");
 }
}
