import {bindPricingEstimate} from "./pricing-estimate-proposal.mjs";
import {dueCareReport,storeDueCareReport} from "./care-governance.mjs";
import {createHash,createHmac,timingSafeEqual,randomUUID} from "node:crypto";
import {Pool} from "pg";
import {reviewContract,verifiedReviewEvidence,searchPublishedSops} from "./operations-review.mjs";
import {transformationAction} from "./transformation-pilots.mjs";
import {currentCommercial,packageCosting,activeServiceCatalogue,validateProposalPackage} from "./service-catalogue.mjs";
import {calculateProposalCosting} from "./proposal-costing.mjs";
import {proposalMarginException,requireExactMarginApproval} from "./commercial-margin-guard.mjs";
import {PostgresStoreRepository} from "./postgres-store.mjs";
const stable = value => JSON.stringify(value, (_k,v)=>v && typeof v==="object"&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
const digest = value => createHash("sha256").update(stable(value)).digest("hex");
const fail=(status,message)=>Object.assign(new Error(message),{status,publicMessage:message});
const validId = v => typeof v==="string" && /^[a-zA-Z0-9_-]{1,128}$/.test(v);
const str=(v,max=4000)=>typeof v==="string" && v.trim().length>0 && v.length<=max && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v);
const schemas={
 sop:{title:160,scenario:500,department:120,prerequisites:2000,instructions:12000,evidence:4000,approvals:2000,successCriteria:4000,escalation:2000,relatedDocuments:4000,reviewDate:10,workforceRoles:240},
 assessment:{title:160,customerReference:128,objectives:4000,currentProcess:6000,challenges:6000,evidence:6000,risks:4000,proposedNextSteps:6000,consultationEvidence:4000,assessmentTier:80,pilotBaseline:4000,pilotSuccessCriteria:4000,trainingNeeds:4000},
 commercial:{title:160,scope:4000,localCostEvidence:6000,marketEvidence:6000,proposedTerms:6000,risks:4000},
 proposal:{pricingEstimateReference:240,monthlyPricingEstimateReference:240,marginExceptionReason:4000,title:160,assessmentReference:240,commercialReference:240,servicePackageReference:240,scope:4000,exclusions:4000,costBreakdown:6000,oneOffCostXcd:11,monthlyCostXcd:11,targetMarginPercent:5,assumptionsAndTaxTreatment:4000,offeredOneOffXcd:11,offeredMonthlyXcd:11},
 document:{title:160,customerReference:128,body:16000,sourceEvidence:4000},
 "service-package":{title:160,commercialReference:240,serviceCategory:120,targetCustomers:1000,included:6000,excluded:4000,serviceLimits:4000,serviceLevels:4000,billingTerms:4000,pricingMode:20,minimumMonths:2,oneOffCostXcd:11,monthlyCostXcd:11,targetMarginPercent:7,offeredOneOffXcd:11,offeredMonthlyXcd:11,validUntil:10,costEvidence:4000,marketEvidence:4000,taxTreatment:2000}
};
function normalize(kind,body){
 const schema=schemas[kind];
 if(!Object.hasOwn(schemas,kind)||!body||typeof body!=="object"||Array.isArray(body)||Object.keys(body).some(k=>!Object.hasOwn(schema,k)))throw fail(400,"Invalid record fields.");
 const data={};
 for(const [field,max] of Object.entries(schema)){
  if(kind==="proposal"&&["servicePackageReference","pricingEstimateReference","monthlyPricingEstimateReference","marginExceptionReason"].includes(field)&&body[field]===undefined)continue;
  if(!str(body[field],max))throw fail(400,"Required field invalid: "+field);
  data[field]=body[field].trim();
 }
 if(kind==="sop"&&data.workforceRoles!=="none"&&data.workforceRoles.split(",").map(x=>x.trim()).some(x=>!["ceo","coo","finance","strategy","marketing","customer-service","technical-security","sales"].includes(x)))throw fail(400,"Select recognised workforce roles or none.");
 if(kind==="sop"&&(!/^\d{4}-\d{2}-\d{2}$/.test(data.reviewDate)||!Number.isFinite(Date.parse(data.reviewDate))||new Date(data.reviewDate).toISOString().slice(0,10)!==data.reviewDate))throw fail(400,"Invalid review date.");
 return data;
}
export function createOperationsCentre({databaseUrl,secret,organizationId,ownerId,readReviews=async()=>null,readPricingEstimate=/** @type {(actor:any,ref:string)=>Promise<any>} */(async()=>null)}){
 if(!databaseUrl||typeof secret!=="string"||secret.length<32||!validId(organizationId)||!validId(ownerId))throw Error("Operations Centre identity or storage unavailable.");
 const pool=new Pool({connectionString:databaseUrl,max:2,connectionTimeoutMillis:3000,idleTimeoutMillis:10000});
 const repo=new PostgresStoreRepository(pool,{storeKey:"business-operations-v1"});
 const key=createHmac("sha256",secret).update("v79-business-operations-v1").digest();
 const mac=s=>createHmac("sha256",key).update(stable(s)).digest("hex");
 const seal=state=>({state,mac:mac(state)});
 const initial=()=>({version:1,organizationId,ownerId,records:[],decisions:[],grants:[]});
 function open(e){
  const st=e?.state;
  if(!st||typeof e.mac!=="string"||!/^[a-f0-9]{64}$/.test(e.mac)||!timingSafeEqual(Buffer.from(e.mac,"hex"),Buffer.from(mac(st),"hex"))||st.version!==1||st.organizationId!==organizationId||st.ownerId!==ownerId||!Array.isArray(st.records)||!Array.isArray(st.decisions)||!Array.isArray(st.grants))throw Error("Operations Centre integrity unavailable.");
  return structuredClone(st);
 }
 async function read(){const row=await repo.load();return row?open(row.state):initial();}
 async function mutate(fn){
  await repo.initialize(seal(initial()));
  const result=await repo.transact(e=>{const state=open(e);const value=fn(state);if(Buffer.byteLength(stable(state))>8*1024*1024)throw fail(409,"Storage limit reached; contact administrator.");Object.assign(e,seal(state));return value;});
  return result.result;
 }
 function assertOwner(actor){if(actor?.userId!==ownerId||actor.organizationId!==organizationId)throw fail(403,"Founder identity required.");}
 const stamp=()=>new Date().toISOString();
 return {
  async list(actor){assertOwner(actor);return read();},
  // Internal server-only portal functions; never exposed as generic writes.
  async portalMutation(actor,fn){assertOwner(actor);return mutate(fn);},
  async portalRead(){return read();},
  async careReportDue(){return Boolean(dueCareReport(await read()));},
  async generateDueCareReport(){return mutate(s=>storeDueCareReport(s));},
  async transformation(actor,input){assertOwner(actor);return mutate(s=>transformationAction(s,actor,input));},
  async portalCustomerMutation(fn){return mutate(fn);},
  async serviceCatalogue(actor){assertOwner(actor);return activeServiceCatalogue(await read());},
  async reviewDue(actor){
   assertOwner(actor);const s=await read();
   const today=new Date(Date.now()-4*3600000).toISOString().slice(0,10),soon=new Date(Date.now()-4*3600000+30*86400000).toISOString().slice(0,10);
   const decisions=new Map();for(const d of s.decisions)decisions.set(d.id,d);
   return [...decisions.values()].filter(d=>d.decision==="publish-sop").flatMap(d=>{
    const r=s.records.find(x=>x.id===d.id&&x.revision===d.revision&&x.fingerprint===d.fingerprint&&x.kind==="sop");
    if(!r)throw Error("Published revision unavailable.");
    return r.data.reviewDate<=soon?[{id:r.id,title:r.data.title,revision:r.revision,reviewDate:r.data.reviewDate,status:r.data.reviewDate<today?"Overdue":"Due within 30 days"}]:[];
   }).sort((a,b)=>a.reviewDate.localeCompare(b.reviewDate));
  },
  async reviewRequest(actor,recordId){
   assertOwner(actor);const s=await read(),r=s.records.filter(x=>x.id===recordId).at(-1);
   if(!r)throw fail(404,"Record unavailable.");return {...reviewContract(r),fingerprint:r.fingerprint,revision:r.revision};
  },
  async search(actor,eligible,query){return searchPublishedSops(await this.published(actor,eligible),query);},
  async workforceKnowledge(actor,query,role){
   assertOwner(actor);if(!["ceo","coo","finance","strategy","marketing","customer-service","technical-security","sales"].includes(role))throw fail(400,"Unknown role.");
   const records=await this.published({...actor,ownerMfa:true},()=>false);
   return searchPublishedSops(records.filter(r=>r.data.reviewDate>=new Date(Date.now()-4*3600000).toISOString().slice(0,10)),query,role);
  },
  async workforceTaskReferences(actor,tasks){
   assertOwner(actor);
   const records=(await this.published({...actor,ownerMfa:true},()=>false)).filter(r=>r.data.reviewDate>=new Date(Date.now()-4*3600000).toISOString().slice(0,10));
   const stop=new Set(["review","task","approved","revision","operations","centre","with","from","this","that","the","and","for","into","your","work","item","current","check"]);
   return tasks.slice(0,20).map(t=>{
    const terms=[...new Set(t.title.toLowerCase().match(/[a-z0-9-]{4,}/g)||[])].filter(x=>!stop.has(x)).slice(0,8);
    const matches=terms.length?searchPublishedSops(records,terms.join(" ").slice(0,120),t.role):[];
    return {jobId:t.jobId,taskId:t.taskId,taskDigest:t.taskDigest,role:t.role,references:matches.map(m=>({id:m.id,revision:m.revision,title:m.title,reviewDate:m.reviewDate}))};
   });
  },
  async draft(actor,input){
   assertOwner(actor);
   if(!input||Object.keys(input).sort().join(",")!=="data,expectedRevision,id,kind,requestId"||!validId(input.requestId)||!(input.id===null||validId(input.id))||!Number.isSafeInteger(input.expectedRevision)||input.expectedRevision<0)throw fail(400,"Invalid revision request.");
   const data=normalize(input.kind,input.data),requestHash=digest(input);
   const pricingSnapshot=input.kind==="proposal"&&data.pricingEstimateReference?await readPricingEstimate(actor,data.pricingEstimateReference):null;
    const monthlyPricingSnapshot=input.kind==="proposal"&&data.monthlyPricingEstimateReference?await readPricingEstimate(actor,data.monthlyPricingEstimateReference):null;
   return mutate(s=>{
    const prior=s.records.find(r=>r.requestId===input.requestId);
    if(prior){if(prior.requestHash!==requestHash)throw fail(409,"Request identity already used.");return prior;}
    const versions=s.records.filter(r=>r.id===input.id);const latest=versions.at(-1);
    if((input.id!==null&&!latest)|| (latest&&latest.kind!==input.kind) || (latest?.revision??0)!==input.expectedRevision)throw fail(409,"Record revision changed.");
    if(s.records.length>=2000)throw fail(409,"Revision capacity reached.");
    const record={id:latest?.id??randomUUID(),kind:input.kind,revision:input.expectedRevision+1,data,createdAt:stamp(),createdBy:ownerId,requestId:input.requestId,requestHash};
    if(input.kind==="service-package"){
     const policy=currentCommercial(s,data.commercialReference);
     record.sourceRevisions={commercial:policy.fingerprint};
     record.costing=packageCosting(data);
    }
    if(input.kind==="proposal"){
     const marginException=proposalMarginException(data);if(marginException)record.marginException=marginException;
      if(data.pricingEstimateReference||data.monthlyPricingEstimateReference)record.pricingEstimate=bindPricingEstimate(data,pricingSnapshot,monthlyPricingSnapshot);
     const resolve=(ref,kind)=>{
      const [id,rev,fp,...extra]=ref.split(":");
      if(extra.length||!validId(id)||! /^[1-9][0-9]{0,5}$/.test(rev||"")||! /^[a-f0-9]{64}$/.test(fp||""))throw fail(400,"Choose a valid source revision.");
      const source=s.records.filter(r=>r.id===id).at(-1);
      if(!source||source.kind!==kind||source.revision!==Number(rev)||source.fingerprint!==fp)throw fail(409,"Source revision changed; review the latest record.");
      return source;
     };
     const assessment=resolve(data.assessmentReference,"assessment");
     const decision=s.decisions.filter(d=>d.id===assessment.id).at(-1);
     if(decision?.decision!=="qualify-assessment"||decision.fingerprint!==assessment.fingerprint)throw fail(409,"Record an assessment decision before costing a proposal.");
     const commercial=resolve(data.commercialReference,"commercial");
     const selectedPackage=validateProposalPackage(s,data);if(selectedPackage)record.servicePackage=selectedPackage;
     record.costing=calculateProposalCosting(data);
     // Shared margin guard validates each period and requires explicit exceptions.
     record.customerReference=assessment.data.customerReference;
     record.sourceRevisions={assessment:assessment.fingerprint,commercial:commercial.fingerprint};
     record.costing.evidenceProvenance="owner-entered; commercial terms not approved";
    }
    record.fingerprint=digest(record);
    s.records.push(record);return record;
   });
  },
  async decide(actor,input){
   assertOwner(actor);
   if(!input||Object.keys(input).sort().join(",")!=="decision,evidence,fingerprint,id,revision"||!validId(input.id)||!Number.isSafeInteger(input.revision)||!["publish-sop","withdraw-sop","record-assessment-decision","qualify-assessment","approve-commercial","approve-proposal","approve-margin-exception","approve-document","withdraw-proposal","withdraw-document","approve-service-package","withdraw-service-package"].includes(input.decision)||!str(input.evidence,4000)||typeof input.fingerprint!=="string")throw fail(400,"Invalid decision.");
   const withdrawal=input.decision.startsWith("withdraw-");
   const needsReview=["publish-sop","qualify-assessment","approve-commercial","approve-proposal","approve-margin-exception","approve-document","approve-service-package"].includes(input.decision);
   const reviewState=needsReview?await readReviews():null;
   return mutate(s=>{
    const records=s.records.filter(r=>r.id===input.id),previous=s.decisions.filter(d=>d.id===input.id).at(-1);
    const r=withdrawal?records.find(x=>x.revision===previous?.revision):records.at(-1);
    if(!r||r.revision!==input.revision||r.fingerprint!==input.fingerprint)throw fail(409,"Exact current record revision required.");
    const allowed={sop:["publish-sop","withdraw-sop"],assessment:["record-assessment-decision","qualify-assessment"],commercial:["approve-commercial"],proposal:["approve-proposal","approve-margin-exception","withdraw-proposal"],document:["approve-document","withdraw-document"],"service-package":["approve-service-package","withdraw-service-package"]};
    if(!allowed[r.kind]?.includes(input.decision))throw fail(400,"Decision not allowed.");
    if(withdrawal&&previous?.decision!==({sop:"publish-sop",proposal:"approve-proposal",document:"approve-document","service-package":"approve-service-package"}[r.kind]))throw fail(409,"No approved revision to withdraw.");
    let reviews=[];
    if(input.decision==="publish-sop"&&r.data.reviewDate<new Date(Date.now()-4*3600000).toISOString().slice(0,10))throw fail(409,"A current review date is required.");
    if(needsReview){
     // Old partial drafts require a new revision with the full required fields.
     normalize(r.kind,r.data);
     reviews=verifiedReviewEvidence(reviewState,r,actor);
    }
    if(input.decision==="qualify-assessment"&&(previous?.fingerprint!==r.fingerprint||!["record-assessment-decision","qualify-assessment"].includes(previous?.decision)))throw fail(409,"Record the assessment review and consultation evidence first.");
    if(input.decision==="approve-service-package"){
     const policy=currentCommercial(s,r.data.commercialReference);
     if(policy.fingerprint!==r.sourceRevisions?.commercial||JSON.stringify(packageCosting(r.data))!==JSON.stringify(r.costing))throw fail(409,"Package costs or commercial source changed; revise before approval.");
    }
    if(["approve-proposal","approve-margin-exception"].includes(input.decision)){
     if(JSON.stringify(validateProposalPackage(s,r.data))!==JSON.stringify(r.servicePackage??null))throw fail(409,"Package changed; revise proposal.");
     if(!r.sourceRevisions||!r.customerReference||!r.costing)throw fail(409,"Current source-linked proposal required.");
      if(input.decision==="approve-margin-exception"){
       const exception=proposalMarginException(r.data);
       if(!exception||digest(exception)!==digest(r.marginException??null))throw fail(409,"Exact below-floor proposal revision required.");
       if(previous?.revision===r.revision&&["approve-proposal","withdraw-proposal"].includes(previous.decision))throw fail(409,"A final proposal decision exists; prepare a new revision.");
      }else requireExactMarginApproval(r,s.decisions,ownerId);
     for(const [kind,ref] of [["assessment",r.data.assessmentReference],["commercial",r.data.commercialReference]]){
      const [id,rev,fp]=ref.split(":"),source=s.records.filter(x=>x.id===id).at(-1),d=s.decisions.filter(x=>x.id===id).at(-1);
      if(!source||source.kind!==kind||source.revision!==Number(rev)||source.fingerprint!==fp||r.sourceRevisions[kind]!==fp||d?.fingerprint!==fp||d.decision!==(kind==="assessment"?"qualify-assessment":"approve-commercial"))throw fail(409,"Approve the exact current assessment and commercial terms first.");
     }
    }
    if(previous?.revision===r.revision&&previous.decision===input.decision&&previous.evidence===input.evidence)return previous;
    if(input.decision==="withdraw-sop"&&previous?.decision!=="publish-sop")throw fail(409,"No published SOP to withdraw.");
    if(s.decisions.length>=4000)throw fail(409,"Decision capacity reached.");
    const d={id:r.id,revision:r.revision,fingerprint:r.fingerprint,decision:input.decision,evidence:input.evidence.trim(),evidenceProvenance:"owner-attested",advisoryReviews:reviews,actorUserId:ownerId,createdAt:stamp()};s.decisions.push(d);return d;
   });
  },
  async employeeDirectory(actor,employees){
   assertOwner(actor);const s=await read(),current=new Map();for(const g of s.grants)current.set(g.userId,g);
   const roster=employees(),ids=new Set(roster.map(e=>e.userId));return {employees:roster.map(e=>({...e,grant:current.get(e.userId)||null})),inactiveGrants:[...current.values()].filter(g=>g.enabled&&!ids.has(g.userId))};
  },
  async grant(actor,userId,enabled,eligible,departments=null){
   assertOwner(actor);
   if(!validId(userId)||userId===ownerId||typeof enabled!=="boolean"||(enabled&&!eligible(userId)))throw fail(400,"Active employee identity required.");
   if(enabled&&departments!==null&&(!Array.isArray(departments)||!departments.length||departments.length>30||departments.some(d=>!str(d,120))||new Set(departments).size!==departments.length))throw fail(400,"Select explicit approved departments or all departments.");
   return mutate(s=>{
    const prior=s.grants.filter(g=>g.userId===userId).at(-1);
    const scope=enabled?departments:null;
    if(enabled&&scope!==null&&!scope.every(d=>s.records.some(r=>r.kind==="sop"&&r.data.department===d)))throw fail(400,"Unknown SOP department.");
    if(prior?.enabled===enabled&&JSON.stringify(prior.departments??null)===JSON.stringify(scope))return prior;
    const g={userId,enabled,departments:scope,actorUserId:ownerId,createdAt:stamp()};
    if(s.grants.length>=2000)throw fail(409,"Grant capacity reached.");
    s.grants.push(g);return g;
   });
  },
  async published(actor,eligible){
   if(actor?.organizationId!==organizationId||!validId(actor.userId))throw fail(403,"Employee access required.");
   const s=await read();
   if(actor.userId===ownerId&&!actor.ownerMfa)throw fail(403,"Founder MFA session required.");
   if(actor.userId!==ownerId&&(!eligible(actor.userId)||s.grants.filter(g=>g.userId===actor.userId).at(-1)?.enabled!==true))throw fail(403,"Explicit employee access required.");
   const ids=[...new Set(s.decisions.map(d=>d.id))];
   const scope=actor.userId===ownerId?null:s.grants.filter(g=>g.userId===actor.userId).at(-1)?.departments??null;
   return ids.flatMap(id=>{const d=s.decisions.filter(x=>x.id===id).at(-1);if(d.decision!=="publish-sop")return [];const r=s.records.find(x=>x.id===id&&x.revision===d.revision&&x.fingerprint===d.fingerprint&&x.kind==="sop");if(!r)throw Error("Published revision unavailable.");if(scope!==null&&!scope.includes(r.data.department))return [];if(actor.userId!==ownerId&&r.data.reviewDate<new Date(Date.now()-4*3600000).toISOString().slice(0,10))return [];return [{id:r.id,revision:r.revision,data:r.data,publishedAt:d.createdAt}];});
  }
 };
}
export function mountOperationsCentre(app,{requireAuth,store,ownerContext,sessionContext,eligible,employees=()=>/** @type {Array<{userId:string,name:string,role:string}>} */ ([]),sameOrigin,freshMfa,beginWrite}){
 const respond=fn=>async(req,res)=>{res.setHeader("Cache-Control","no-store");try{return res.json(await fn(req));}catch(e){return res.status(e.publicMessage?e.status:503).json({error:e.publicMessage||"Operations Centre unavailable."});}};
 const ready=()=>{if(!store)throw fail(503,"Operations Centre storage unavailable.");};
 const owner=req=>{ready();const a=ownerContext(req);if(!a)throw fail(403,"Founder MFA session required.");return a;};
 const mutate=fn=>respond(async req=>{const a=owner(req);if(!sameOrigin(req)||!freshMfa(req))throw fail(403,"Fresh founder MFA and same origin required.");const end=beginWrite();try{return await fn(req,a);}finally{end();}});
 app.get("/api/operations-centre",requireAuth,respond(req=>store.list(owner(req))));
 app.post("/api/operations-centre/transformation",requireAuth,mutate((req,a)=>store.transformation(a,req.body)));
 app.post("/api/operations-centre/drafts",requireAuth,mutate((req,a)=>store.draft(a,req.body)));
 app.post("/api/operations-centre/decisions",requireAuth,mutate((req,a)=>store.decide(a,req.body)));
 app.get("/api/operations-centre/employees",requireAuth,respond(req=>store.employeeDirectory(owner(req),employees)));
 app.post("/api/operations-centre/employee-grants",requireAuth,mutate((req,a)=>{
  const b=req.body||{};if(Object.keys(b).sort().join(",")!=="departments,enabled,userId")throw fail(400,"Explicit grant scope required.");
  return store.grant(a,b.userId,b.enabled,eligible,b.departments);
 }));
 app.get("/api/operations-centre/published-sops",requireAuth,respond(req=>{ready();return store.published(sessionContext(req),eligible);}));
 app.get("/api/operations-centre/knowledge-search",requireAuth,respond(req=>{ready();return store.search(sessionContext(req),eligible,req.query.q);}));
 app.get("/api/operations-centre/service-catalogue",requireAuth,respond(req=>store.serviceCatalogue(owner(req))));
 app.get("/api/operations-centre/review-due",requireAuth,respond(req=>store.reviewDue(owner(req))));
 app.get("/api/operations-centre/review-request/:id",requireAuth,respond(req=>store.reviewRequest(owner(req),req.params.id)));
}
