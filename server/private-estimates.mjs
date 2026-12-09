import {createHash,randomUUID} from "node:crypto";
import {calculateCommercialEstimate} from "./commercial-pricing-engine.mjs";
const fail=(status,publicMessage)=>{throw Object.assign(Error(publicMessage),{status,publicMessage});};
const uuid=v=>typeof v==="string"&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(v);
const canonical=v=>JSON.stringify(v,(_k,x)=>x&&typeof x==="object"&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
export function createPrivateEstimates({ledger,bridge,now=()=>new Date().toISOString()}){
 const scope=a=>{if(!a?.userId||!a?.organizationId)fail(403,"Owner identity required.");};
 const reference=r=>r.estimateId+":"+r.revision+":"+createHash("sha256").update(canonical(r)).digest("hex");
 const owned=(r,a)=>r.ownerId===a.userId&&r.organizationId===a.organizationId;
 return {
 async reference(actor,ref){scope(actor);const rows=(await ledger.read()).requests.filter(r=>owned(r,actor)&&reference(r)===ref);if(rows.length!==1)fail(409,"Exact saved estimate unavailable.");const r=rows[0];return {reference:ref,estimateId:r.estimateId,revision:r.revision,calculation:structuredClone(r.calculation)};},
 async list(actor){scope(actor);const s=await ledger.read();return {estimates:s.requests.filter(r=>owned(r,actor)).map(r=>({estimateId:r.estimateId,revision:r.revision,title:r.title,createdAt:r.createdAt,calculation:r.calculation,input:r.input,status:r.status,reference:reference(r)}))};},
 async save(actor,input){
  scope(actor);
  if(!input||Object.keys(input).sort().join("|")!=="estimateId|expectedRevision|input|requestId|title"||!uuid(input.requestId)||!uuid(input.estimateId)||!Number.isSafeInteger(input.expectedRevision)||input.expectedRevision<0||typeof input.title!=="string"||!input.title.trim()||input.title.length>180||!input.input||Buffer.byteLength(JSON.stringify(input))>24000)fail(400,"Invalid saved estimate.");
  const digest=createHash("sha256").update(canonical(input)).digest("hex");
  // Read-only replay must still verify ledger integrity, but does not need current rates.
  const replay=s=>{const prior=s.requests.find(r=>r.requestId===input.requestId&&owned(r,actor));if(prior){if(prior.requestDigest!==digest)fail(409,"Request identifier already used.");return {...prior,reference:reference(prior),duplicate:true};}return null;};
  const old=replay(await ledger.read());if(old)return old;
  const data=await bridge("read");
  const active=new Set(data.staff.map(s=>s.staffId));
  if(!Array.isArray(input.input.staff)||input.input.staff.some(s=>!active.has(s?.staffId)))fail(400,"Select active Tiquet staff.");
  const calculation=calculateCommercialEstimate(input.input,data.rates);
  return ledger.transact(s=>{
   const prior=replay(s);if(prior)return prior;
   const revisions=s.requests.filter(r=>r.estimateId===input.estimateId);
   if(revisions.some(r=>!owned(r,actor)))fail(403,"Estimate identity unavailable.");
   const latest=revisions.reduce((n,r)=>Math.max(n,r.revision),0);
   if(latest!==input.expectedRevision)fail(409,"Estimate changed. Reload the latest revision.");
   if(s.requests.length>=5000)fail(409,"Estimate history capacity reached.");
   const record={estimateId:input.estimateId,revision:latest+1,title:input.title.trim(),ownerId:actor.userId,organizationId:actor.organizationId,requestId:input.requestId,requestDigest:digest,input:structuredClone(input.input),calculation,status:"DRAFT_ONLY_NOT_APPROVED",createdAt:now()};
   s.requests.push(record);
   s.events.push({id:randomUUID(),type:"private-estimate-saved",estimateId:record.estimateId,revision:record.revision,ownerId:actor.userId,organizationId:actor.organizationId,at:record.createdAt});
   if(Buffer.byteLength(canonical(s))>18*1024*1024)fail(409,"Estimate storage capacity reached.");
   return {...record,reference:reference(record),duplicate:false};
  });
 }
 };
}
