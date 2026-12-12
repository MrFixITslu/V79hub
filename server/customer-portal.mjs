import {projectCustomerOverview} from "./customer-overview.mjs";
import {customerOffer as offerProjection,customerOfferDigest as offerDigest,acceptedOfferMatches} from "./portal-offer.mjs";
import {validateProposalPackage} from "./service-catalogue.mjs";
import {careAction,careGovernance,currentCarePolicy} from "./care-governance.mjs";
import {randomUUID,createHash} from "node:crypto";
import {portalContract} from "./portal-crm-handoff.mjs";
import {validateHelpTicket,HelpTicketError} from "./customer-help-tickets.mjs";
// Customer portal: explicit qualification and per-person access, no new identities.
// The founder's private ledger contains configuration; the customer receives only
// a purpose-built projection. No payment, subscription or application entitlement.
export function createCustomerPortal({operations,ownerOrganizationId,activeMember,organizationActive,readProject,readProgress,attachmentBridge,learningBridge,learningAllowed,commercialAuthority,conversionProof,crmLead,driveAttachment}){
 const fail=(status,message)=>Object.assign(new Error(message),{status,publicMessage:message});
 const id=v=>typeof v==="string"&&/^[A-Za-z0-9_.:-]{1,180}$/.test(v);
 const uuid=v=>typeof v==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
 const text=(v,max)=>typeof v==="string"&&v.trim().length>0&&v.length<=max&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v);
 const exact=(v,fields)=>v&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).sort().join(",")===fields;
 const at=()=>new Date().toISOString();
 const day=v=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
 function allowedOrg(org){return id(org)&&org!==ownerOrganizationId&&organizationActive(org);}
 function state(s,org){return (s.portals||[]).filter(p=>p.organizationId===org).at(-1);}
 function currentGrant(s,org,user){return (s.portalGrants||[]).filter(g=>g.organizationId===org&&g.userId===user).at(-1);}
 function mapping(s,org,id){const all=s.portalProjectMappings||[],m=all.find(x=>x.id===id&&x.organizationId===org);const latest=m&&all.filter(x=>x.organizationId===org&&x.projectId===m.projectId).at(-1);return latest?.id===id&&latest.enabled&&latest.activationId===state(s,org)?.activationId?latest:null;}
 function shared(s,org){const m=new Map();for(const p of s.portalProjects||[])if(p.organizationId===org)m.set(p.projectId,p);return [...m.values()].filter(p=>p.enabled&&p.activationId===state(s,org)?.activationId&&(!p.mappingId||mapping(s,org,p.mappingId)?.projectId===p.projectId));}
 async function source(s,org,p){
  if(!p.mappingId)return {sourceOrg:org,receipt:await readProject(org,p.projectId,p.eventDigest)};
  const m=mapping(s,org,p.mappingId);
  if(!m||m.projectId!==p.projectId||m.eventDigest!==p.eventDigest||m.sourceOrg!==ownerOrganizationId)throw fail(404,"Project mapping unavailable.");
  const receipt=await readProject(m.sourceOrg,p.projectId,p.eventDigest);
  if(!receipt||receipt.jobId!==m.jobId||receipt.projectId!==m.projectId||receipt.approvalId!==m.approvalId)throw fail(404,"Project source changed.");
  const proof=await conversionProof(m.sourceOrg,m.jobId,m.acceptanceDigest);
  if(proof.eventId!==m.eventId||proof.payloadFingerprint!==m.payloadFingerprint)throw fail(404,"Conversion proof changed.");
  return {sourceOrg:m.sourceOrg,receipt};
 }
 function customer(s,actor,org){
  if(!allowedOrg(org)||actor?.organizationId!==org||!activeMember(actor.userId,org)||state(s,org)?.enabled!==true)throw fail(404,"Customer portal unavailable.");
  const grant=currentGrant(s,org,actor.userId);
  if(grant?.enabled!==true||grant.activationId!==state(s,org)?.activationId)throw fail(404,"Customer portal unavailable.");
  return grant;
 }
 function approvedContent(s,org,id){
  const r=s.records.filter(x=>x.id===id).at(-1),d=s.decisions.filter(x=>x.id===id).at(-1);
  if(!r||!["document","proposal"].includes(r.kind)||d?.decision!==(r.kind==="document"?"approve-document":"approve-proposal")||d.fingerprint!==r.fingerprint||!Array.isArray(d.advisoryReviews)||d.advisoryReviews.length<2)return null;
  if((r.kind==="document"?r.data.customerReference:r.customerReference)!==org)return null;
  if(r.kind==="proposal"){
   if(!r.costing||!r.sourceRevisions)return null;
   try{if(JSON.stringify(validateProposalPackage(s,r.data))!==JSON.stringify(r.servicePackage??null))return null;}catch(e){if(e.publicMessage)return null;throw e;}
   for(const [kind,ref] of [["assessment",r.data.assessmentReference],["commercial",r.data.commercialReference]]){
    const [id,rev,fp]=ref.split(":"),source=s.records.filter(x=>x.id===id).at(-1),decision=s.decisions.filter(x=>x.id===id).at(-1);
    if(!source||source.kind!==kind||source.revision!==Number(rev)||source.fingerprint!==fp||r.sourceRevisions[kind]!==fp||decision?.fingerprint!==fp||decision.decision!==(kind==="assessment"?"qualify-assessment":"approve-commercial"))return null;
   }
  }
  return r;
 }
 function contentShares(s,org){
  const m=new Map();for(const p of s.portalContent||[])if(p.organizationId===org)m.set(p.recordId,p);
  return [...m.values()].filter(p=>p.enabled&&p.activationId===state(s,org)?.activationId);
 }
 function fileShares(s,org){
  const m=new Map();for(const p of s.portalAttachments||[])if(p.organizationId===org)m.set(p.shareId,p);
  return [...m.values()].filter(p=>p.enabled&&p.activationId===state(s,org)?.activationId);
 }
 async function fileScope(s,org,projectId){
  const p=shared(s,org).find(x=>x.projectId===projectId);
  if(!p)throw fail(404,"Shared project unavailable.");
  const {sourceOrg,receipt}=await source(s,org,p);
  if(!receipt||receipt.projectId!==p.projectId)throw fail(404,"Shared project unavailable.");
  return {p,receipt,sourceOrg};
 }
 function append(s,key,record){s[key]??=[];if(s[key].length>=2000)throw fail(409,"Portal record capacity reached.");s[key].push(record);return record;}
 return {
  async customerOverview(actor){const s=await operations.list(actor);return projectCustomerOverview(s,{ownerOrganizationId,organizationActive});},
  // One explicit owner-selected commitment per request. Use the existing verified
  // receipt and conversion bridge, never infer delivery/payment from task completion.
  async customerProjectEvidence(actor,commitmentId,liveActor){
   if(!uuid(commitmentId)||typeof liveActor!=="function")throw fail(404,"Recorded project unavailable.");
   const select=s=>{
    const view=projectCustomerOverview(s,{ownerOrganizationId,organizationActive});
    const customer=view.customers.find(c=>c.commitments.some(r=>r.commitmentId===commitmentId));
    const row=customer?.commitments.find(r=>r.commitmentId===commitmentId);
    if(!row?.projectId||!row.jobId)throw fail(404,"Current recorded project mapping unavailable.");
    const raw=s.portalCommercialCommitments.find(c=>c.id===commitmentId);
    const map=(s.portalProjectMappings||[]).filter(m=>m.organizationId===customer.organizationId&&m.projectId===row.projectId).at(-1);
    if(!map||!uuid(map.id)||map.acceptanceId!==raw.acceptanceId||map.jobId!==row.jobId)throw fail(404,"Current recorded project mapping unavailable.");
    return {org:customer.organizationId,row,map};
   };
   const before=select(await operations.list(actor));
   const {sourceOrg,receipt}=await source(await operations.list(actor),before.org,{mappingId:before.map.id,projectId:before.map.projectId,eventDigest:before.map.eventDigest});
   if(sourceOrg!==ownerOrganizationId||receipt.projectId!==before.row.projectId||receipt.jobId!==before.row.jobId)throw fail(404,"Verified project receipt unavailable.");
   const latest=(await readProgress(sourceOrg,receipt))[0];
   const current=liveActor();
   if(!current||current.userId!==actor.userId||current.organizationId!==actor.organizationId)throw fail(403,"Current founder session required.");
   const after=select(await operations.list(current));
   if(JSON.stringify(after)!==JSON.stringify(before)||!liveActor())throw fail(409,"Recorded mapping changed; refresh.");
   const age=Date.now()-Date.parse(latest?.observedAt||"");
   const valid=latest?.valid===true&&Number.isFinite(age)&&age>=0&&age<=86400000&&Number.isSafeInteger(latest.taskCount)&&latest.taskCount>0&&latest.taskCount<=2000&&Number.isSafeInteger(latest.completedCount)&&latest.completedCount>=0&&latest.completedCount<=latest.taskCount;
   return {scope:"verified-provider-planning-receipt",commitmentId,projectId:receipt.projectId,jobId:receipt.jobId,status:valid?"planning-progress":"approval-recorded",observedAt:valid?latest.observedAt:null,taskCount:valid?latest.taskCount:null,completedCount:valid?latest.completedCount:null};
  },
  async list(actor){const s=await operations.list(actor);return {portals:s.portals||[],grants:s.portalGrants||[],projects:s.portalProjects||[],content:s.portalContent||[],attachments:s.portalAttachments||[],training:s.portalTraining||[],proposalAcceptances:s.portalProposalAcceptances||[],projectMappings:s.portalProjectMappings||[],conversionHandoffs:s.portalConversionHandoffs||[],commercialCommitments:s.portalCommercialCommitments||[],commercialReviews:s.portalCommercialReviews||[]};},
  async careDecision(actor,input){return operations.portalMutation(actor,s=>{if(input?.action==="portal-reply"){const r=(s.portalSupportReceipts||[]).find(x=>x.reference===input.data?.reference);if(!r)throw fail(404,"Confirmed support request unavailable.");customer(s,{organizationId:r.organizationId,userId:r.userId},r.organizationId);}return careAction(s,actor,input);});},
  async careReport(actor,supportBridge){
   const s=await operations.list(actor),since=Date.now()-7*86400000,receipts=(s.portalSupportReceipts||[]).filter(r=>Date.parse(r.recordedAt)>=since),feedback=(s.portalFeedback||[]).filter(r=>Date.parse(r.recordedAt)>=since);
   const byApp=Object.create(null),byCategory=Object.create(null);
   for(const r of receipts)byApp[r.app]=(byApp[r.app]||0)+1;
   for(const r of feedback)byCategory[r.category]=(byCategory[r.category]||0)+1;
   const governance=careGovernance(s);let tiquet=null;try{tiquet=await supportBridge.report();}catch{}
   return {tiquet,governance,reportSchedule:(s.careReportSchedules||[]).at(-1)||null,weeklyReports:(s.careWeeklyReports||[]).slice(-12).reverse(),periodDays:7,scope:"Confirmed portal support receipts only",confirmedRequests:receipts.length,acknowledgementsQueued:receipts.filter(r=>r.acknowledgementEmail==="queued").length,acknowledgementDeliveryConfirmed:null,responseTime:null,resolutionTime:null,overdueCases:null,byApp,feedbackCount:feedback.length,byCategory,exceptions:governance.open.filter(r=>r.complaint).map(r=>({reference:r.reference,category:"complaint",recordedAt:r.recordedAt,status:r.complaint})),source:"Tiquet acceptance receipts and customer-submitted feedback; not a complete service desk KPI report"};
  },
  async recordSupport(actor,org,body,receipt){
   if(receipt?.submitted!==true||!/^HELP-[a-f0-9-]{36}$/i.test(receipt.reference||""))throw fail(503,"Verified Tiquet receipt required.");
   return operations.portalCustomerMutation(s=>{
    if(!customer(s,actor,org).canRequestSupport)throw fail(403,"Support access required.");
    const prior=(s.portalSupportReceipts||[]).find(r=>r.organizationId===org&&r.userId===actor.userId&&r.requestId===body.idempotencyKey);
    if(prior){if(prior.reference!==receipt.reference)throw fail(409,"Receipt conflict requires review.");return prior;}
    return append(s,"portalSupportReceipts",{organizationId:org,userId:actor.userId,requestId:body.idempotencyKey,reference:receipt.reference,app:body.app,kind:body.kind,acknowledgementEmail:receipt.acknowledgementEmail==="queued"?"queued":"unverified",carePolicyId:currentCarePolicy(s)?.id??null,recordedAt:at()});
   });
  },
  async supportHistory(actor,org){
   const s=await operations.portalRead();customer(s,actor,org);
   return (s.portalSupportReceipts||[]).filter(r=>r.organizationId===org&&r.userId===actor.userId).slice(-50).reverse().map(r=>({reference:r.reference,recordedAt:r.recordedAt,replies:(s.carePortalReplies||[]).filter(x=>x.reference===r.reference&&x.organizationId===org&&x.userId===actor.userId).map(x=>({id:x.id,message:x.message,at:x.at})),resolved:(s.careEvents||[]).some(x=>x.reference===r.reference&&x.organizationId===org&&x.kind==="customer-confirmed-resolution"&&x.provenance==="authenticated customer portal confirmation")}));
  },
  async confirmResolution(actor,org,b){
   if(!exact(b,"confirmed,reference")||b.confirmed!==true||!/^HELP-[a-f0-9-]{36}$/i.test(b.reference||""))throw fail(400,"Confirm the exact resolved support request.");
   return operations.portalCustomerMutation(s=>{
    customer(s,actor,org);
    const r=(s.portalSupportReceipts||[]).find(r=>r.organizationId===org&&r.userId===actor.userId&&r.reference===b.reference);
    if(!r||!(s.carePortalReplies||[]).some(x=>x.reference===b.reference&&x.organizationId===org&&x.userId===actor.userId))throw fail(409,"A confirmed support request and portal reply are required.");
    const prior=(s.careEvents||[]).find(x=>x.reference===b.reference&&x.organizationId===org&&x.kind==="customer-confirmed-resolution"&&x.provenance==="authenticated customer portal confirmation");if(prior)return {reference:r.reference,confirmedAt:prior.occurredAt};
    const timestamp=at(),event=append(s,"careEvents",{id:randomUUID(),reference:r.reference,organizationId:org,kind:"customer-confirmed-resolution",occurredAt:timestamp,evidence:"Explicit confirmation by the original authenticated support requester",provenance:"authenticated customer portal confirmation",actorUserId:actor.userId,at:timestamp});
    return {reference:r.reference,confirmedAt:event.occurredAt};
   });
  },
  async feedback(actor,org,b){
   if(!exact(b,"category,reference")||!["helpful","needs-improvement","complaint"].includes(b.category)||!/^HELP-[a-f0-9-]{36}$/i.test(b.reference||""))throw fail(400,"Select a confirmed support reference and feedback category.");
   return operations.portalCustomerMutation(s=>{
    customer(s,actor,org);
    if(!(s.portalSupportReceipts||[]).some(r=>r.organizationId===org&&r.userId===actor.userId&&r.reference===b.reference))throw fail(404,"Support receipt unavailable.");
    const prior=(s.portalFeedback||[]).find(r=>r.organizationId===org&&r.userId===actor.userId&&r.reference===b.reference);
    if(prior){if(prior.category!==b.category)throw fail(409,"Feedback is already recorded. Contact support for corrections.");return {reference:prior.reference,category:prior.category,recordedAt:prior.recordedAt};}
    const f=append(s,"portalFeedback",{organizationId:org,userId:actor.userId,reference:b.reference,category:b.category,recordedAt:at()});
    return {reference:f.reference,category:f.category,recordedAt:f.recordedAt};
   });
  },
  async qualify(actor,b){
   if(!exact(b,"assessmentId,enabled,evidence,fingerprint,organizationId,revision")||!allowedOrg(b.organizationId)||typeof b.enabled!=="boolean"||!text(b.evidence,2000)||(b.enabled&&(!id(b.assessmentId)||!Number.isSafeInteger(b.revision)||! /^[a-f0-9]{64}$/.test(b.fingerprint||""))))throw fail(400,"A qualified customer, exact assessment revision and evidence are required.");
   return operations.portalMutation(actor,s=>{
    const prior=state(s,b.organizationId);
    if(!b.enabled){
     if(!prior)throw fail(404,"No existing portal.");
     if(!prior.enabled)return prior;
     return append(s,"portals",{...prior,enabled:false,evidence:b.evidence.trim(),actorUserId:actor.userId,at:at()});
    }
    const r=s.records.filter(x=>x.id===b.assessmentId).at(-1),d=s.decisions.filter(x=>x.id===b.assessmentId).at(-1);
    if(!r||r.kind!=="assessment"||r.data.customerReference!==b.organizationId||r.revision!==b.revision||r.fingerprint!==b.fingerprint||d?.decision!=="qualify-assessment"||d.fingerprint!==r.fingerprint)throw fail(409,"Current reviewed assessment must identify this exact customer organisation.");
    if(prior?.enabled===b.enabled&&prior.fingerprint===b.fingerprint&&prior.evidence===b.evidence.trim())return prior;
    return append(s,"portals",{organizationId:b.organizationId,assessmentId:r.id,revision:r.revision,fingerprint:r.fingerprint,activationId:randomUUID(),enabled:b.enabled,evidence:b.evidence.trim(),actorUserId:actor.userId,at:at()});
   });
  },
  async grant(actor,b){
   if(!exact(b,"canRequestSupport,enabled,organizationId,userId")||!allowedOrg(b.organizationId)||!id(b.userId)||typeof b.enabled!=="boolean"||typeof b.canRequestSupport!=="boolean"||(b.enabled&&!activeMember(b.userId,b.organizationId)))throw fail(400,"Active individual customer membership required.");
   return operations.portalMutation(actor,s=>{
    if(b.enabled&&state(s,b.organizationId)?.enabled!==true)throw fail(409,"Qualify customer before granting access.");
    const prior=currentGrant(s,b.organizationId,b.userId);
    if(prior?.enabled===b.enabled&&prior.canRequestSupport===b.canRequestSupport&&prior.activationId===state(s,b.organizationId)?.activationId)return prior;
    return append(s,"portalGrants",{organizationId:b.organizationId,userId:b.userId,activationId:state(s,b.organizationId)?.activationId??null,enabled:b.enabled,canRequestSupport:b.enabled&&b.canRequestSupport,actorUserId:actor.userId,at:at()});
   });
  },
  async shareContent(actor,b){
   if(!exact(b,"enabled,fingerprint,organizationId,recordId,revision")||!allowedOrg(b.organizationId)||!uuid(b.recordId)||typeof b.enabled!=="boolean"||!Number.isSafeInteger(b.revision)||! /^[a-f0-9]{64}$/.test(b.fingerprint||""))throw fail(400,"Exact customer document revision required.");
   return operations.portalMutation(actor,s=>{
    const prior=(s.portalContent||[]).filter(x=>x.organizationId===b.organizationId&&x.recordId===b.recordId).at(-1);
    if(!b.enabled){if(!prior)throw fail(404,"No existing share.");if(!prior.enabled)return prior;return append(s,"portalContent",{...prior,enabled:false,actorUserId:actor.userId,at:at()});}
    if(state(s,b.organizationId)?.enabled!==true)throw fail(409,"Qualify customer before sharing.");
    const r=approvedContent(s,b.organizationId,b.recordId);
    if(!r||r.revision!==b.revision||r.fingerprint!==b.fingerprint)throw fail(409,"Only an exact current approved customer revision may be shared.");
    if(prior?.enabled&&prior.fingerprint===b.fingerprint&&prior.activationId===state(s,b.organizationId).activationId)return prior;
    return append(s,"portalContent",{organizationId:b.organizationId,recordId:r.id,revision:r.revision,fingerprint:r.fingerprint,kind:r.kind,activationId:state(s,b.organizationId).activationId,enabled:true,actorUserId:actor.userId,at:at()});
   });
  },
  async content(actor,org,recordId){
   const s=await operations.portalRead();customer(s,actor,org);
   const p=contentShares(s,org).find(x=>x.recordId===recordId),r=p&&approvedContent(s,org,recordId);
   if(!r||r.fingerprint!==p.fingerprint||r.revision!==p.revision)throw fail(404,"Shared content unavailable.");
   // Narrow text projection. No internal notes, costs, fingerprints or provider links.
   if(r.kind==="document")return {kind:r.kind,title:r.data.title,revision:r.revision,body:r.data.body};
   const prior=(s.portalProposalAcceptances||[]).find(x=>x.organizationId===org&&x.recordId===r.id&&x.fingerprint===r.fingerprint);
   const requiresReissue=Boolean(prior&&!acceptedOfferMatches(prior,r));
   return {...offerProjection(r),offerDigest:offerDigest(r),canAccept:commercialAuthority(actor.userId,org)&&!prior,requiresReissue,acceptedAt:prior?.acceptedAt||null,status:requiresReissue?"Earlier acceptance lacks the complete displayed terms; V79 must issue a newly reviewed proposal revision.":prior?"Customer acceptance recorded; V79 conversion approval pending.":"Founder-approved offer; no payment processing."};
  },
  async acceptProposal(actor,org,b){
   if(!exact(b,"confirmed,offerDigest,recordId,revision")||b.confirmed!==true||!uuid(b.recordId)||!Number.isSafeInteger(b.revision)||! /^[a-f0-9]{64}$/.test(b.offerDigest||""))throw fail(400,"Confirm the exact displayed offer.");
   return operations.portalCustomerMutation(s=>{
    customer(s,actor,org);
    if(!commercialAuthority(actor.userId,org))throw fail(403,"Customer organisation owner required.");
    const p=contentShares(s,org).find(x=>x.recordId===b.recordId),r=p&&approvedContent(s,org,b.recordId);
    if(!r||r.kind!=="proposal"||r.fingerprint!==p.fingerprint||r.revision!==b.revision||offerDigest(r)!==b.offerDigest)throw fail(409,"Offer changed or unavailable.");
    const prior=(s.portalProposalAcceptances||[]).find(x=>x.organizationId===org&&x.recordId===r.id&&x.fingerprint===r.fingerprint);
    if(prior&&!acceptedOfferMatches(prior,r))throw fail(409,"Earlier acceptance uses incomplete displayed terms; issue a newly reviewed proposal revision.");
    const v=prior||append(s,"portalProposalAcceptances",{id:randomUUID(),organizationId:org,recordId:r.id,revision:r.revision,fingerprint:r.fingerprint,offerDigest:b.offerDigest,offer:offerProjection(r),acceptedBy:actor.userId,acceptedAt:at(),conversionStatus:"pending-founder-approval"});
    return {reference:v.id,acceptedAt:v.acceptedAt,conversionStatus:v.conversionStatus};
   });
  },
  async approvedFiles(actor,org,projectId){
   const s=await operations.list(actor);if(!allowedOrg(org)||!uuid(projectId))throw fail(404,"Shared project unavailable.");
   const {receipt,sourceOrg}=await fileScope(s,org,projectId);
   return attachmentBridge.list(sourceOrg,projectId,receipt.jobId);
  },
  async previewDriveAttachment(actor,b){
   if(!exact(b,"fileId,organizationId,projectId")||!allowedOrg(b.organizationId)||!uuid(b.projectId)||! /^[A-Za-z0-9_-]{1,200}$/.test(b.fileId||""))throw fail(400,"Exact project and private Drive file required.");
   const s=await operations.list(actor),scope=await fileScope(s,b.organizationId,b.projectId);
   const {bytes,...m}=await driveAttachment({organizationId:scope.sourceOrg,eventId:"project.approved:"+b.projectId,eventDigest:scope.p.eventDigest,fileId:b.fileId});
   return m;
  },
  async shareDriveAttachment(actor,b){
   if(!exact(b,"enabled,evidence,fileId,organizationId,projectId,sha256")||!allowedOrg(b.organizationId)||!uuid(b.projectId)||! /^[A-Za-z0-9_-]{1,200}$/.test(b.fileId||"")||typeof b.enabled!=="boolean"||! /^[a-f0-9]{64}$/.test(b.sha256||"")||!text(b.evidence,4000))throw fail(400,"Exact reviewed Drive file and evidence required.");
   const s=await operations.list(actor),org=b.organizationId;let approved=null,project=null;
   if(b.enabled){const scope=await fileScope(s,org,b.projectId);project=scope.p;approved=await driveAttachment({organizationId:scope.sourceOrg,eventId:"project.approved:"+b.projectId,eventDigest:project.eventDigest,fileId:b.fileId});if(approved.sha256!==b.sha256)throw fail(409,"File changed; review exact version again.");}
   return operations.portalMutation(actor,next=>{
    const prior=(next.portalAttachments||[]).filter(x=>x.source==="drive"&&x.organizationId===org&&x.projectId===b.projectId&&x.fileId===b.fileId).at(-1);
    if(!b.enabled){if(!prior)throw fail(404,"No attachment share.");if(!prior.enabled)return prior;return append(next,"portalAttachments",{...prior,enabled:false,evidence:b.evidence.trim(),at:at(),actorUserId:actor.userId});}
    const current=shared(next,org).find(x=>x.projectId===b.projectId);
    if(!current||current.at!==project.at||current.eventDigest!==project.eventDigest||current.activationId!==project.activationId||state(next,org)?.enabled!==true)throw fail(409,"Project sharing changed.");
    if(prior?.enabled&&prior.sha256===b.sha256&&prior.version===approved.version&&prior.projectSharedAt===current.at)return prior;
    return append(next,"portalAttachments",{source:"drive",shareId:prior?.shareId||randomUUID(),organizationId:org,projectId:b.projectId,fileId:b.fileId,sha256:approved.sha256,version:approved.version,name:approved.name,size:approved.size,eventDigest:current.eventDigest,projectSharedAt:current.at,activationId:current.activationId,enabled:true,evidence:b.evidence.trim(),actorUserId:actor.userId,at:at()});
   });
  },
  async shareAttachment(actor,b){
   if(!exact(b,"enabled,fileId,organizationId,projectId,sha256")||!allowedOrg(b.organizationId)||!uuid(b.projectId)||!uuid(b.fileId)||typeof b.enabled!=="boolean"||! /^[a-f0-9]{64}$/.test(b.sha256||""))throw fail(400,"Exact approved file version required.");
   const s=await operations.list(actor),org=b.organizationId;
   let approved=null,project=null;
   if(b.enabled){
    const scope=await fileScope(s,org,b.projectId);project=scope.p;
    approved=(await attachmentBridge.list(scope.sourceOrg,b.projectId,scope.receipt.jobId)).find(f=>f.id===b.fileId&&f.sha256===b.sha256);
    if(!approved)throw fail(404,"Reviewer-approved file unavailable.");
   }
   return operations.portalMutation(actor,next=>{
    const prior=(next.portalAttachments||[]).filter(x=>x.source!=="drive"&&x.organizationId===org&&x.projectId===b.projectId&&x.fileId===b.fileId).at(-1);
    if(!b.enabled){if(!prior)throw fail(404,"No attachment share.");if(!prior.enabled)return prior;return append(next,"portalAttachments",{...prior,enabled:false,at:at(),actorUserId:actor.userId});}
    const current=shared(next,org).find(x=>x.projectId===b.projectId);
    if(!current||current.at!==project.at||current.eventDigest!==project.eventDigest||current.activationId!==project.activationId||state(next,org)?.enabled!==true)throw fail(409,"Project sharing changed.");
    if(prior?.enabled&&prior.sha256===b.sha256&&prior.activationId===current.activationId&&prior.eventDigest===current.eventDigest&&prior.projectSharedAt===current.at)return prior;
    return append(next,"portalAttachments",{shareId:prior?.shareId||randomUUID(),organizationId:org,projectId:b.projectId,fileId:b.fileId,sha256:approved.sha256,name:approved.name,size:approved.size,eventDigest:current.eventDigest,projectSharedAt:current.at,activationId:current.activationId,enabled:true,actorUserId:actor.userId,at:at()});
   });
  },
  async attachment(actor,org,shareId,liveActor){
   const s=await operations.portalRead();customer(s,actor,org);
   const share=fileShares(s,org).find(x=>x.shareId===shareId);if(!share)throw fail(404,"Attachment unavailable.");
   const {p,receipt,sourceOrg}=await fileScope(s,org,share.projectId);
   if(p.eventDigest!==share.eventDigest||p.at!==share.projectSharedAt)throw fail(404,"Attachment unavailable.");
   let bytes;
   if(share.source==="drive"){
    const f=await driveAttachment({organizationId:sourceOrg,eventId:"project.approved:"+share.projectId,eventDigest:p.eventDigest,fileId:share.fileId});
    if(f.sha256!==share.sha256||f.size!==share.size||f.version!==share.version||f.name!==share.name)throw fail(404,"Attachment version unavailable.");
    bytes=f.bytes;
   }else bytes=await attachmentBridge.download(sourceOrg,share.projectId,receipt.jobId,share.fileId,share);
   // Recheck access and exact share after the asynchronous upstream read.
   const latest=await operations.portalRead(),currentActor=liveActor();customer(latest,currentActor,org);if(currentActor.userId!==actor.userId)throw fail(404,"Attachment unavailable.");
   const still=fileShares(latest,org).find(x=>x.shareId===shareId);
   if(!still||still.at!==share.at||still.sha256!==share.sha256||!shared(latest,org).some(x=>x.projectId===share.projectId&&x.eventDigest===share.eventDigest&&x.at===share.projectSharedAt))throw fail(404,"Attachment unavailable.");
   return {bytes,name:share.name};
  },
  async assignTraining(actor,b){
   if(!exact(b,"courseId,dueDate,enabled,organizationId,userId")||!allowedOrg(b.organizationId)||!id(b.courseId)||!id(b.userId)||!day(b.dueDate)||typeof b.enabled!=="boolean")throw fail(400,"Exact individual training assignment required.");
   const org=b.organizationId;
   let course=null;
   if(b.enabled){if(!activeMember(b.userId,org)||!learningAllowed(b.userId,org))throw fail(409,"Existing Academy entitlement required.");course=await learningBridge.course(b.courseId);}
   return operations.portalMutation(actor,s=>{
    const prior=(s.portalTraining||[]).filter(x=>x.organizationId===org&&x.userId===b.userId&&x.courseId===b.courseId).at(-1);
    if(!b.enabled){if(!prior)throw fail(404,"Training assignment unavailable.");if(!prior.enabled)return prior;return append(s,"portalTraining",{...prior,enabled:false,at:at(),actorUserId:actor.userId});}
    customer(s,{organizationId:org,userId:b.userId},org);
    if(!learningAllowed(b.userId,org))throw fail(409,"Academy entitlement required.");
    const activationId=state(s,org).activationId;
    const current=new Map();for(const x of s.portalTraining||[])if(x.organizationId===org&&x.userId===b.userId)current.set(x.courseId,x);
    if([...current.values()].filter(x=>x.enabled&&x.activationId===activationId&&x.courseId!==b.courseId).length>=20)throw fail(409,"Active training assignment limit reached.");
    if(prior?.enabled&&prior.activationId===activationId&&prior.dueDate===b.dueDate)return prior;
    return append(s,"portalTraining",{organizationId:org,userId:b.userId,courseId:b.courseId,title:course.title,dueDate:b.dueDate,enabled:true,activationId,at:at(),actorUserId:actor.userId});
   });
  },
  async training(actor,org,liveActor){
   const s=await operations.portalRead();customer(s,actor,org);
   const m=new Map();for(const x of s.portalTraining||[])if(x.organizationId===org&&x.userId===actor.userId)m.set(x.courseId,x);
   const assignments=[...m.values()].filter(x=>x.enabled&&x.activationId===state(s,org).activationId).slice(0,20);
   const enabled=learningAllowed(actor.userId,org);
   const result=[];
   for(let i=0;i<assignments.length;i+=4)result.push(...await Promise.all(assignments.slice(i,i+4).map(async a=>{
    let progress=null;
    if(enabled)try{progress=await learningBridge.progress(org,actor.userId,a.courseId);}catch{}
    return {title:a.title,dueDate:a.dueDate,progress,accessStatus:!enabled?"Entitlement unavailable":!progress?"Evidence unavailable":!progress.linked?"Launch Academy to link your learner account":!progress.courseAccess?"Course access unavailable":progress.enrolled?"Enrolled":"Open Academy to enrol"};
   })));
   const latest=await operations.portalRead(),currentActor=liveActor();customer(latest,currentActor,org);
   if(currentActor.userId!==actor.userId)throw fail(404,"Training unavailable.");
   const latestMap=new Map();for(const x of latest.portalTraining||[])if(x.organizationId===org&&x.userId===actor.userId)latestMap.set(x.courseId,x);
   if(state(latest,org).activationId!==state(s,org).activationId||learningAllowed(actor.userId,org)!==enabled||assignments.some(x=>latestMap.get(x.courseId)?.at!==x.at))throw fail(409,"Training assignments changed; refresh.");
   return {assignments:result,launchAvailable:enabled};
  },
  async previewCrmLead(actor,leadId){
   await operations.list(actor);return crmLead(leadId);
  },
  async prepareConversion(actor,b){
   if(!exact(b,"acceptanceId,billingEmail,contractMonths,enabled,evidence,leadId,leadIdentityDigest,organizationId")||!allowedOrg(b.organizationId)||!uuid(b.acceptanceId)||typeof b.enabled!=="boolean"||!Number.isSafeInteger(b.leadId)||b.leadId<1||! /^[a-f0-9]{64}$/.test(b.leadIdentityDigest||"")||!text(b.evidence,4000)||typeof b.billingEmail!=="string"||b.billingEmail.length>254||! /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.billingEmail))throw fail(400,"Exact CRM lead, billing email and founder evidence required.");
   const org=b.organizationId,s=await operations.list(actor);
   const a=(s.portalProposalAcceptances||[]).find(x=>x.id===b.acceptanceId&&x.organizationId===org);
   if(!a)throw fail(404,"Customer acceptance unavailable.");
   let lead=null,contract=null;
   if(b.enabled){
    const r=approvedContent(s,org,a.recordId);
    if(!r||r.fingerprint!==a.fingerprint||!acceptedOfferMatches(a,r)||state(s,org)?.enabled!==true)throw fail(409,"Current qualified accepted offer required.");
    contract=portalContract(a.offer,b.contractMonths);
    lead=await crmLead(b.leadId);
    if(lead.converted||lead.identityDigest!==b.leadIdentityDigest)throw fail(409,"CRM lead changed or already converted.");
   }
   return operations.portalMutation(actor,next=>{
    const all=next.portalConversionHandoffs||[],prior=all.filter(x=>x.acceptanceId===a.id&&x.organizationId===org).at(-1);
    if(!b.enabled){if((next.portalCommercialCommitments||[]).some(c=>c.acceptanceId===a.id))throw fail(409,"A durable commercial commitment exists. Record reviewed cancellation or compensation evidence instead.");if(!prior)throw fail(404,"Handoff unavailable.");if(!prior.enabled)return prior;return append(next,"portalConversionHandoffs",{...prior,enabled:false,at:at(),actorUserId:actor.userId,evidence:b.evidence.trim()});}
    const r=approvedContent(next,org,a.recordId);
    if(!r||r.fingerprint!==a.fingerprint||!acceptedOfferMatches(a,r)||state(next,org)?.enabled!==true||state(next,org).activationId!==state(s,org)?.activationId)throw fail(409,"Accepted offer or workspace changed.");
    if(all.some(x=>(x.acceptanceId===a.id||x.leadId===b.leadId)&&(x.acceptanceId!==a.id||x.leadId!==b.leadId||x.organizationId!==org)))throw fail(409,"Acceptance or CRM lead already bound; no reassignment allowed.");
    const terms={organizationId:org,acceptanceId:a.id,acceptanceReference:"hub-portal:"+a.id,offerDigest:a.offerDigest,fingerprint:a.fingerprint,leadId:b.leadId,leadIdentityDigest:lead.identityDigest,leadCreatedAt:lead.createdAt,contractMonths:b.contractMonths,contractValueMinor:contract.contractValueMinor,scope:contract.scope,billingEmail:b.billingEmail.trim().toLowerCase(),activationId:state(next,org).activationId};
    if(prior&&Object.entries(terms).some(([k,v])=>prior[k]!==v))throw fail(409,"Approved handoff terms are immutable; reconcile before changing.");
    if(prior?.enabled)return prior;
    return append(next,"portalConversionHandoffs",{...terms,enabled:true,evidence:b.evidence.trim(),actorUserId:actor.userId,at:at()});
   });
  },
  async conversionHandoff(actor,reference,leadId,leadIdentityDigest){
   if(typeof reference!=="string"||!reference.startsWith("hub-portal:")||!uuid(reference.slice(11))||!Number.isSafeInteger(leadId)||leadId<1||! /^[a-f0-9]{64}$/.test(leadIdentityDigest||""))throw fail(400,"Exact conversion reference required.");
   const s=await operations.list(actor),a=(s.portalProposalAcceptances||[]).find(x=>x.id===reference.slice(11));
   const h=a&&(s.portalConversionHandoffs||[]).filter(x=>x.acceptanceId===a.id&&x.organizationId===a.organizationId).at(-1);
   const r=a&&approvedContent(s,a.organizationId,a.recordId);
   if(!h?.enabled||!r||r.fingerprint!==a.fingerprint||!acceptedOfferMatches(a,r)||state(s,a.organizationId)?.enabled!==true||h.activationId!==state(s,a.organizationId).activationId||h.leadId!==leadId||h.leadIdentityDigest!==leadIdentityDigest||h.acceptanceReference!==reference)throw fail(409,"Current founder-approved handoff required.");
   return {acceptanceReference:h.acceptanceReference,leadId:h.leadId,leadCreatedAt:h.leadCreatedAt,leadIdentityDigest:h.leadIdentityDigest,contractValueMinor:h.contractValueMinor,currency:"XCD",billingEmail:h.billingEmail,scope:h.scope};
  },
  // A durable commitment is the authority linearisation point, not proof of
  // delivery. One acceptance/lead/proposal/event tuple can never be reassigned.
  async commitConversion(actor,b,stillAuthorized=()=>false){
   if(!exact(b,"billingEmail,contractValueMinor,leadId,leadIdentityDigest,proposalId,providerOrganizationId,reference,scope")||
    !uuid(b.proposalId)||b.providerOrganizationId!==ownerOrganizationId||typeof b.reference!=="string"||!b.reference.startsWith("hub-portal:")||!uuid(b.reference.slice(11))||
    !Number.isSafeInteger(b.leadId)||b.leadId<1||! /^[a-f0-9]{64}$/.test(b.leadIdentityDigest||"")||!Number.isSafeInteger(b.contractValueMinor)||b.contractValueMinor<0||
    !text(b.scope,4000)||!text(b.billingEmail,254))throw fail(400,"Exact approved conversion terms required.");
   return operations.portalMutation(actor,s=>{
    if(!stillAuthorized())throw fail(403,"Current founder MFA required.");
    const all=s.portalCommercialCommitments||[],acceptanceId=b.reference.slice(11),prior=all.find(c=>c.acceptanceId===acceptanceId);
    if(prior){
     if(prior.proposalId!==b.proposalId||prior.providerOrganizationId!==b.providerOrganizationId||prior.leadId!==b.leadId||
      prior.leadIdentityDigest!==b.leadIdentityDigest||prior.contractValueMinor!==b.contractValueMinor||prior.scope!==b.scope||prior.billingEmail!==b.billingEmail)throw fail(409,"Committed terms cannot change.");
     return prior;
    }
    if(process.env.V79_COMMERCIAL_COMMITMENT_ENABLED!=="1")throw fail(503,"Commitment pilot disabled.");
    const a=(s.portalProposalAcceptances||[]).find(x=>x.id===acceptanceId);
    const h=a&&(s.portalConversionHandoffs||[]).filter(x=>x.acceptanceId===a.id&&x.organizationId===a.organizationId).at(-1);
    const r=a&&approvedContent(s,a.organizationId,a.recordId);
    if(!a||!h?.enabled||!r||r.fingerprint!==a.fingerprint||!acceptedOfferMatches(a,r)||state(s,a.organizationId)?.enabled!==true||
     h.activationId!==state(s,a.organizationId).activationId||h.leadId!==b.leadId||h.leadIdentityDigest!==b.leadIdentityDigest||
     h.contractValueMinor!==b.contractValueMinor||h.scope!==b.scope||h.billingEmail!==b.billingEmail||
     all.some(c=>c.leadId===b.leadId||c.proposalId===b.proposalId))throw fail(409,"Current exact founder-approved handoff required.");
    const id=randomUUID(),terms={id,acceptanceId,acceptanceReference:b.reference,proposalId:b.proposalId,
     providerOrganizationId:ownerOrganizationId,customerOrganizationId:a.organizationId,leadId:h.leadId,leadCreatedAt:h.leadCreatedAt,
     leadIdentityDigest:h.leadIdentityDigest,contractValueMinor:h.contractValueMinor,currency:"XCD",billingEmail:h.billingEmail,scope:h.scope,
     offerDigest:a.offerDigest,approvalFingerprint:a.fingerprint,eventId:"v79-crm-"+id,committedAt:at(),committedBy:actor.userId};
    return append(s,"portalCommercialCommitments",{...terms,commitmentDigest:createHash("sha256").update(JSON.stringify(terms)).digest("hex"),state:"committed"});
   });
  },
  async verifyCommittedConversion(b,product){
   const common="commitmentDigest,commitmentId,contractValueMinor,currency,customerOrganizationId,eventId,providerOrganizationId";
   const required=product==="tiquet"?common+",acceptanceReference,billingEmail,proposalId,scope":common+",jobId";
   if(!exact(b,required.split(",").sort().join(","))||!uuid(b.commitmentId)||! /^[a-f0-9]{64}$/.test(b.commitmentDigest||"")||
    b.providerOrganizationId!==ownerOrganizationId||b.currency!=="XCD"||!Number.isSafeInteger(b.contractValueMinor))throw fail(400,"Exact commitment identity required.");
   const s=await operations.portalRead(),c=(s.portalCommercialCommitments||[]).find(x=>x.id===b.commitmentId);
   if(!c||c.state!=="committed"||c.commitmentDigest!==b.commitmentDigest||
    c.providerOrganizationId!==b.providerOrganizationId||c.customerOrganizationId!==b.customerOrganizationId||
    c.eventId!==b.eventId||c.contractValueMinor!==b.contractValueMinor||c.currency!==b.currency||
    (product==="tiquet"&&(c.acceptanceReference!==b.acceptanceReference||c.proposalId!==b.proposalId||c.billingEmail!==b.billingEmail||c.scope!==b.scope)))
     throw fail(409,"Commitment mismatch.");
   if(product==="ffpro"){
    const proof=await conversionProof(c.providerOrganizationId,b.jobId,createHash("sha256").update(c.acceptanceReference).digest("hex"));
    if(proof.eventId!==c.eventId||proof.commitmentId!==c.id||proof.commitmentDigest!==c.commitmentDigest||proof.customerOrganizationId!==c.customerOrganizationId)
      throw fail(409,"Exact Tiquet conversion receipt required.");
   }
   return {allowed:true,commitmentId:c.id,commitmentDigest:c.commitmentDigest,eventId:c.eventId,providerOrganizationId:c.providerOrganizationId,customerOrganizationId:c.customerOrganizationId};
  },
  async reviewCommitment(actor,b){
   if(!exact(b,"commitmentDigest,commitmentId,evidence,kind")||!uuid(b.commitmentId)||! /^[a-f0-9]{64}$/.test(b.commitmentDigest||"")||
    !["cancellation-review","compensation-review"].includes(b.kind)||!text(b.evidence,4000))throw fail(400,"Exact commitment and review evidence required.");
   return operations.portalMutation(actor,s=>{
    const c=(s.portalCommercialCommitments||[]).find(x=>x.id===b.commitmentId&&x.commitmentDigest===b.commitmentDigest);
    if(!c)throw fail(404,"Commitment unavailable.");
    const prior=(s.portalCommercialReviews||[]).find(x=>x.commitmentId===c.id&&x.kind===b.kind&&x.evidence===b.evidence.trim());
    if(prior)return prior;
    return append(s,"portalCommercialReviews",{id:randomUUID(),commitmentId:c.id,commitmentDigest:c.commitmentDigest,kind:b.kind,evidence:b.evidence.trim(),recordedBy:actor.userId,recordedAt:at(),state:"review-recorded-no-financial-effect"});
   });
  },
  async mapProject(actor,b){
   if(!exact(b,"acceptanceId,enabled,eventDigest,evidence,organizationId,projectId")||!allowedOrg(b.organizationId)||!uuid(b.acceptanceId)||!uuid(b.projectId)||typeof b.enabled!=="boolean"||! /^[a-f0-9]{64}$/.test(b.eventDigest||"")||!text(b.evidence,4000))throw fail(400,"Exact customer acceptance, project and evidence required.");
   const org=b.organizationId,s=await operations.list(actor);
   const acceptance=(s.portalProposalAcceptances||[]).find(a=>a.id===b.acceptanceId&&a.organizationId===org);
   if(!acceptance)throw fail(404,"Customer acceptance unavailable.");
   let receipt=null,proof=null,digest=null;
   if(b.enabled){
    if(state(s,org)?.enabled!==true)throw fail(409,"Qualify customer first.");
    const approved=approvedContent(s,org,acceptance.recordId);
    if(!approved||approved.fingerprint!==acceptance.fingerprint||!acceptedOfferMatches(acceptance,approved))throw fail(409,"Current accepted offer required.");
    receipt=await readProject(ownerOrganizationId,b.projectId,b.eventDigest);
    if(!receipt||receipt.projectId!==b.projectId)throw fail(409,"Verified provider project unavailable.");
    digest=createHash("sha256").update("hub-portal:"+acceptance.id).digest("hex");
    proof=await conversionProof(ownerOrganizationId,receipt.jobId,digest);
    if(Date.parse(proof.recordedAt)<Date.parse(acceptance.acceptedAt))throw fail(409,"Source conversion predates customer acceptance.");
   }
   return operations.portalMutation(actor,next=>{
    const all=next.portalProjectMappings||[],prior=all.filter(m=>m.organizationId===org&&m.projectId===b.projectId).at(-1);
    if(!b.enabled){if(!prior||prior.acceptanceId!==b.acceptanceId)throw fail(404,"Mapping unavailable.");if(!prior.enabled)return prior;return append(next,"portalProjectMappings",{...prior,enabled:false,evidence:b.evidence.trim(),actorUserId:actor.userId,at:at()});}
    const current=approvedContent(next,org,acceptance.recordId);
    if(state(next,org)?.enabled!==true||state(next,org)?.activationId!==state(s,org)?.activationId||!current||current.fingerprint!==acceptance.fingerprint||!acceptedOfferMatches(acceptance,current))throw fail(409,"Customer or accepted offer changed.");
    if(all.some(m=>(m.projectId===b.projectId||m.jobId===receipt.jobId||m.acceptanceId===acceptance.id)&&(m.organizationId!==org||m.projectId!==b.projectId||m.jobId!==receipt.jobId||m.acceptanceId!==acceptance.id)))throw fail(409,"Source identity already bound; no transfer or duplicate allowed.");
    if(prior&&(prior.eventDigest!==b.eventDigest||prior.payloadFingerprint!==proof.payloadFingerprint||prior.eventId!==proof.eventId))throw fail(409,"Existing mapping evidence differs.");
    if(prior?.enabled&&prior.activationId===state(next,org).activationId)return prior;
    const latest=new Map();for(const m of all)if(m.organizationId===org)latest.set(m.projectId,m);
    if([...latest.values()].filter(m=>m.enabled&&m.activationId===state(next,org).activationId&&m.projectId!==b.projectId).length>=10)throw fail(409,"Active mapped project limit reached.");
    return append(next,"portalProjectMappings",{id:randomUUID(),organizationId:org,sourceOrg:ownerOrganizationId,projectId:b.projectId,jobId:receipt.jobId,approvalId:receipt.approvalId,eventDigest:b.eventDigest,acceptanceId:acceptance.id,acceptanceDigest:digest,eventId:proof.eventId,payloadFingerprint:proof.payloadFingerprint,activationId:state(next,org).activationId,enabled:true,evidence:b.evidence.trim(),actorUserId:actor.userId,at:at()});
   });
  },
  async shareProject(actor,b){
   if(!(exact(b,"commitmentDate,enabled,eventDigest,organizationId,projectId,title")||exact(b,"commitmentDate,enabled,eventDigest,mappingId,organizationId,projectId,title"))||!allowedOrg(b.organizationId)||!uuid(b.projectId)||typeof b.enabled!=="boolean"||!text(b.title,160)||!day(b.commitmentDate)||! /^[a-f0-9]{64}$/.test(b.eventDigest||""))throw fail(400,"Exact approved project and original commitment required.");
   // Explicit mapping only; never fall back across source organisations.
   if(b.mappingId!=null&&!uuid(b.mappingId))throw fail(400,"Invalid mapping.");
   const before=await operations.list(actor);
   let scopeDigest=null;
   if(b.enabled){
    const {sourceOrg,receipt}=await source(before,b.organizationId,b);if(!receipt||receipt.projectId!==b.projectId)throw fail(409,"Verified project receipt unavailable.");
    const current=(await readProgress(sourceOrg,receipt))[0];
    if(current?.valid&&Date.now()-Date.parse(current.observedAt)<=86400000)scopeDigest=current.scopeDigest;
   }
   return operations.portalMutation(actor,s=>{
    if(b.enabled&&state(s,b.organizationId)?.enabled!==true)throw fail(409,"Qualify customer before sharing.");
    const prior=(s.portalProjects||[]).filter(p=>p.projectId===b.projectId&&p.organizationId===b.organizationId).at(-1);
    if(!b.enabled){if(!prior)throw fail(404,"No existing share.");if(!prior.enabled)return prior;return append(s,"portalProjects",{...prior,enabled:false,actorUserId:actor.userId,at:at()});}
    if(b.mappingId&&(!mapping(s,b.organizationId,b.mappingId)||mapping(s,b.organizationId,b.mappingId).eventDigest!==b.eventDigest))throw fail(409,"Mapping changed.");
    if(prior&&prior.commitmentDate!==b.commitmentDate)throw fail(409,"Original commitment is immutable.");
    if(prior?.enabled===b.enabled&&prior.title===b.title.trim()&&prior.eventDigest===b.eventDigest&&prior.scopeDigest===scopeDigest&&(prior.mappingId||null)===(b.mappingId||null)&&prior.activationId===state(s,b.organizationId)?.activationId)return prior;
    return append(s,"portalProjects",{organizationId:b.organizationId,projectId:b.projectId,eventDigest:b.eventDigest,mappingId:b.mappingId||null,scopeDigest,activationId:state(s,b.organizationId)?.activationId,title:b.title.trim(),commitmentDate:b.commitmentDate,enabled:b.enabled,actorUserId:actor.userId,at:at()});
   });
  },
  async view(actor,org,liveActor=()=>actor){
   const s=await operations.portalRead();
   const grant=customer(s,actor,org);
   // Never return the internal ledger, source payload, other customer identities,
   // assessment evidence, price calculations, or raw internal project IDs.
   const projects=[],verifiedProjects=new Set(),shares=shared(s,org);
   for(let offset=0;offset<shares.length;offset+=4){await Promise.all(shares.slice(offset,offset+4).map(async p=>{
    try{
     const {sourceOrg,receipt:r}=await source(s,org,p);
     if(r?.projectId===p.projectId){
      const result={title:p.title,reference:r.ticketNumber,originalCommitment:p.commitmentDate,status:"Approval recorded",progress:null,eta:null,evidence:"Verified FFPRO approval; current approved task evidence unavailable"};
      const [latest,prior]=await readProgress(sourceOrg,r);
      if(latest?.valid&&p.scopeDigest&&latest.scopeDigest===p.scopeDigest&&Date.now()-Date.parse(latest.observedAt)<=86400000&&latest.taskCount>0){
       result.progress=Math.round(100*latest.completedCount/latest.taskCount);result.status="Planning task progress";result.evidence=latest.completedCount+" of "+latest.taskCount+" top-level tasks completed; FFPRO observation "+latest.observedAt;
       // Explicit indicative estimate based on observed task completion rate, never a commitment.
       if(prior?.valid&&prior.scopeDigest===latest.scopeDigest&&prior.taskCount===latest.taskCount&&prior.completedCount<latest.completedCount&&latest.completedCount<latest.taskCount){
        const elapsed=Date.parse(latest.observedAt)-Date.parse(prior.observedAt);
        const remainingMs=elapsed*(latest.taskCount-latest.completedCount)/(latest.completedCount-prior.completedCount);
        if(elapsed>=86400000&&remainingMs>0&&remainingMs<=365*86400000){
         result.eta=new Date(Date.parse(latest.observedAt)+remainingMs).toISOString().slice(0,10);
         result.evidence+="; indicative equal-task-rate forecast, not delivery commitment";
        }
       }
      }else if(latest&&p.scopeDigest&&latest.scopeDigest!==p.scopeDigest)result.evidence="Task scope changed; customer sharing must be reviewed again";
      projects.push(result);verifiedProjects.add(p.projectId);
     }
    }catch{/* revoked or unavailable source is not shown */}
   }));}
   const documents=contentShares(s,org).flatMap(p=>{
    const r=approvedContent(s,org,p.recordId);
    return r&&r.fingerprint===p.fingerprint&&r.revision===p.revision?[{id:r.id,kind:r.kind,title:r.data.title,revision:r.revision}]:[];
   });
   const attachments=fileShares(s,org).filter(f=>verifiedProjects.has(f.projectId)&&shared(s,org).some(p=>p.projectId===f.projectId&&p.eventDigest===f.eventDigest&&p.at===f.projectSharedAt)).map(f=>({id:f.shareId,name:f.name,size:f.size}));
   // Source verification can involve network IO. Recheck session and ledger before projection.
   const latest=await operations.portalRead(),currentActor=liveActor();
   const currentGrant=customer(latest,currentActor,org);
   if(currentActor.userId!==actor.userId||currentGrant.at!==grant.at||state(latest,org).activationId!==state(s,org).activationId)throw fail(404,"Customer portal unavailable.");
   if(JSON.stringify(shared(latest,org))!==JSON.stringify(shares)||JSON.stringify(contentShares(latest,org))!==JSON.stringify(contentShares(s,org))||JSON.stringify(fileShares(latest,org))!==JSON.stringify(fileShares(s,org))||JSON.stringify(latest.decisions)!==JSON.stringify(s.decisions)||JSON.stringify(latest.records)!==JSON.stringify(s.records))throw fail(409,"Workspace changed; refresh.");
   return {organizationId:org,canRequestSupport:grant.canRequestSupport===true,projects,paymentEnabled:false,training:"Not assigned",documents,attachments};
  },
  async supportAllowed(actor,org){const s=await operations.portalRead();return customer(s,actor,org).canRequestSupport===true;}
 };
}
export function mountCustomerPortal(app,{portal,requireAuth,ownerContext,sessionContext,sameOrigin,freshMfa,beginWrite,supportBridge,liveSessionContext}){
 const respond=fn=>async(req,res)=>{res.setHeader("Cache-Control","no-store");try{if(!portal)throw Error("Unavailable");return res.json(await fn(req));}catch(e){return res.status(e.publicMessage?e.status:503).json({error:e.publicMessage||"Customer portal unavailable."});}};
 const owner=req=>{const actor=ownerContext(req);if(!actor)throw Object.assign(Error("Founder MFA required."),{status:403,publicMessage:"Founder MFA required."});return actor;};
 const write=fn=>respond(async req=>{const a=owner(req);if(!sameOrigin(req)||!freshMfa(req))throw Object.assign(Error("Fresh founder MFA required."),{status:403,publicMessage:"Fresh founder MFA required."});const end=beginWrite();try{return await fn(a,req.body);}finally{end();}});
 app.get("/api/operations-centre/customer-portals",requireAuth,respond(req=>portal.list(owner(req))));
 app.get("/api/operations-centre/customer-overview",requireAuth,respond(req=>portal.customerOverview(owner(req))));
 app.get("/api/operations-centre/customer-overview/:commitmentId/progress",requireAuth,respond(req=>{
  const actor=owner(req);
  return portal.customerProjectEvidence(actor,String(req.params.commitmentId),()=>{
   const live=liveSessionContext(req),current=ownerContext(req);
   return live&&current&&live.userId===actor.userId&&live.organizationId===actor.organizationId&&current.userId===actor.userId&&current.organizationId===actor.organizationId?current:null;
  });
 }));
 app.post("/api/operations-centre/customer-portals/care-decision",requireAuth,write((a,b)=>portal.careDecision(a,b)));
 app.get("/api/operations-centre/customer-portals/care-report",requireAuth,respond(req=>portal.careReport(owner(req),supportBridge)));
 app.post("/api/operations-centre/customer-portals/qualification",requireAuth,write((a,b)=>portal.qualify(a,b)));
 app.post("/api/operations-centre/customer-portals/grant",requireAuth,write((a,b)=>portal.grant(a,b)));
 app.get("/api/operations-centre/customer-portals/crm-lead/:id",requireAuth,respond(req=>portal.previewCrmLead(owner(req),Number(req.params.id))));
 app.post("/api/operations-centre/customer-portals/conversion-handoff",requireAuth,write((a,b)=>portal.prepareConversion(a,b)));
 app.post("/api/operations-centre/customer-portals/commercial-review",requireAuth,write((a,b)=>portal.reviewCommitment(a,b)));
 app.post("/api/operations-centre/customer-portals/project-mapping",requireAuth,write((a,b)=>portal.mapProject(a,b)));
 app.post("/api/operations-centre/customer-portals/project",requireAuth,write((a,b)=>portal.shareProject(a,b)));
 app.post("/api/operations-centre/customer-portals/content",requireAuth,write((a,b)=>portal.shareContent(a,b)));
 app.get("/api/operations-centre/customer-portals/approved-files/:organizationId/:projectId",requireAuth,respond(req=>portal.approvedFiles(owner(req),req.params.organizationId,req.params.projectId)));
 app.post("/api/operations-centre/customer-portals/drive-preview",requireAuth,write((a,b)=>portal.previewDriveAttachment(a,b)));
 app.post("/api/operations-centre/customer-portals/drive-attachment",requireAuth,write((a,b)=>portal.shareDriveAttachment(a,b)));
 app.post("/api/operations-centre/customer-portals/attachment",requireAuth,write((a,b)=>portal.shareAttachment(a,b)));
 let activeDownloads=0;
 app.get("/api/customer-portal/:organizationId/attachments/:shareId",requireAuth,async(req,res)=>{
  res.setHeader("Cache-Control","no-store");res.setHeader("X-Content-Type-Options","nosniff");res.setHeader("Referrer-Policy","no-referrer");
  if(!portal)return res.sendStatus(503);
  if(activeDownloads>=3)return res.sendStatus(429);
  activeDownloads++;
  try{
   const f=await portal.attachment(sessionContext(req),req.params.organizationId,req.params.shareId,()=>liveSessionContext(req));
   const name=f.name.replace(/[^A-Za-z0-9._ -]/g,"_").replace(/^\.+/,"_").slice(0,120)||"approved-file.bin";
   res.setHeader("Content-Type","application/octet-stream");res.setHeader("Content-Disposition",'attachment; filename="'+name+'"');res.setHeader("Content-Length",String(f.bytes.length));return res.end(f.bytes);
  }catch(e){return res.sendStatus(e.publicMessage?e.status:503);}finally{activeDownloads--;}
 });
 app.post("/api/operations-centre/customer-portals/training",requireAuth,write((a,b)=>portal.assignTraining(a,b)));
 let activeLearning=0;
 app.get("/api/customer-portal/:organizationId/training",requireAuth,respond(async req=>{
  if(activeLearning>=3)throw Object.assign(Error("Training evidence busy."),{status:429,publicMessage:"Training evidence busy."});
  activeLearning++;try{return await portal.training(sessionContext(req),req.params.organizationId,()=>liveSessionContext(req));}finally{activeLearning--;}
 }));
 app.post("/api/customer-portal/:organizationId/accept-proposal",requireAuth,respond(async req=>{
  if(!sameOrigin(req)||!freshMfa(req))throw Object.assign(Error("Fresh customer owner MFA required."),{status:403,publicMessage:"Fresh customer owner MFA required."});
  const end=beginWrite();try{return await portal.acceptProposal(sessionContext(req),req.params.organizationId,req.body);}finally{end();}
 }));
 app.get("/api/customer-portal/:organizationId/content/:recordId",requireAuth,respond(req=>portal.content(sessionContext(req),req.params.organizationId,req.params.recordId)));
 app.get("/api/customer-portal/:organizationId",requireAuth,respond(req=>portal.view(sessionContext(req),req.params.organizationId,()=>liveSessionContext(req))));
 // Short-lived, bounded SSE; each emission revalidates the actual session and grant.
 const streams=new Set();
 app.get("/api/customer-portal/:organizationId/events",requireAuth,async(req,res)=>{
  if(!portal)return res.sendStatus(503);
  const actor=liveSessionContext(req),org=req.params.organizationId,key=JSON.stringify([actor?.organizationId,actor?.userId]);
  if(streams.size>=20||streams.has(key))return res.sendStatus(429);
  let initial;try{initial=await portal.view(actor,org,()=>liveSessionContext(req));}catch{return res.sendStatus(404);}
  if(streams.size>=20||streams.has(key))return res.sendStatus(429);
  streams.add(key);
  res.setHeader("Content-Type","text/event-stream");res.setHeader("Cache-Control","no-store, no-transform");res.setHeader("X-Accel-Buffering","no");res.flushHeaders();
  let closed=false,running=false;
  const close=()=>{if(closed)return;closed=true;clearInterval(timer);clearTimeout(deadline);streams.delete(key);res.end();};
  const send=value=>{if(!closed&&!res.write("event: workspace\ndata: "+JSON.stringify(value)+"\n\n"))close();};
  const tick=async()=>{if(closed||running)return;running=true;try{send(await portal.view(liveSessionContext(req),org,()=>liveSessionContext(req)));}catch{if(!closed)res.write("event: unavailable\ndata: {}\n\n");close();}finally{running=false;}};
  const timer=setInterval(tick,15000),deadline=setTimeout(close,60000);
  res.on("close",close);send(initial);
 });
 // Reuse the existing idempotent Hub->Tiquet support bridge, preserving its
 // verified receipt and acknowledgement state. No separate outbound channel.
 const budgets=new Map();
 app.post("/api/customer-portal/:organizationId/support",requireAuth,respond(async req=>{
  if(!sameOrigin(req)||!await portal.supportAllowed(sessionContext(req),req.params.organizationId))throw Object.assign(Error("Support access required."),{status:403,publicMessage:"Support access required."});
  if(!supportBridge?.enabled)throw Object.assign(Error("Ticket submission is unavailable."),{status:503,publicMessage:"Ticket submission is unavailable. No ticket created."});
  const actor=sessionContext(req),key=JSON.stringify([actor.organizationId,actor.userId]),now=Date.now();
  for(const [k,b] of budgets)if(b.until<=now)budgets.delete(k);
  let budget=budgets.get(key);if(!budget){if(budgets.size>=5000)throw Object.assign(Error("Support busy."),{status:429,publicMessage:"Support busy."});budget={until:now+60000,count:0};budgets.set(key,budget);}
  if(++budget.count>10)throw Object.assign(Error("Please retry in one minute."),{status:429,publicMessage:"Please retry in one minute."});
  const invalid=validateHelpTicket(req.body);if(invalid)throw Object.assign(Error(invalid),{status:400,publicMessage:invalid});
  const end=beginWrite();
  try{const receipt=await supportBridge.submit(req.body,actor);await portal.recordSupport(actor,req.params.organizationId,req.body,receipt);return receipt;}catch(e){if(e instanceof HelpTicketError)throw Object.assign(e,{publicMessage:e.message});throw e;}finally{end();}
 }));
 app.get("/api/customer-portal/:organizationId/support-history",requireAuth,respond(req=>portal.supportHistory(sessionContext(req),req.params.organizationId)));
 app.post("/api/customer-portal/:organizationId/confirm-resolution",requireAuth,respond(async req=>{
  if(!sameOrigin(req))throw Object.assign(Error("Invalid origin."),{status:403,publicMessage:"Invalid origin."});
  const end=beginWrite();try{return await portal.confirmResolution(sessionContext(req),req.params.organizationId,req.body);}finally{end();}
 }));
 app.post("/api/customer-portal/:organizationId/feedback",requireAuth,respond(async req=>{
  if(!sameOrigin(req))throw Object.assign(Error("Invalid origin."),{status:403,publicMessage:"Invalid origin."});
  const end=beginWrite();try{return await portal.feedback(sessionContext(req),req.params.organizationId,req.body);}finally{end();}
 }));
}
