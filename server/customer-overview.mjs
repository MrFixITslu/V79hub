// Read-only projection of durable customer portal records. No identity inference,
 // no financial posting and no claim that a recorded project mapping is live progress.
const uuid=v=>typeof v==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
const orgId=v=>typeof v==="string"&&/^[A-Za-z0-9_.:-]{1,180}$/.test(v);
const digest=v=>typeof v==="string"&&/^[0-9a-f]{64}$/.test(v);
const stamp=v=>typeof v==="string"&&Number.isFinite(Date.parse(v))&&/Z$/.test(v);
const latest=(rows,key)=>{const m=new Map();for(const r of rows)m.set(key(r),r);return [...m.values()];};
export function projectCustomerOverview(s,{ownerOrganizationId,organizationActive}){
  if(!s||typeof s!=="object"||!orgId(ownerOrganizationId)||typeof organizationActive!=="function")throw Error("Customer overview unavailable");
  const fields=["portals","portalProposalAcceptances","portalCommercialCommitments","portalCommercialReviews","portalProjectMappings"];
  const get=k=>{const rows=s[k]??[];if(!Array.isArray(rows)||rows.length>2000||rows.some(x=>!x||typeof x!=="object"||Array.isArray(x)))throw Error("Customer overview unavailable");return rows;};
  const records=Object.fromEntries(fields.map(k=>[k,get(k)]));
  const portals=latest(records.portals,p=>p.organizationId).filter(p=>orgId(p.organizationId)&&p.organizationId!==ownerOrganizationId&&p.enabled===true&&uuid(p.activationId)&&organizationActive(p.organizationId));
  const acceptances=records.portalProposalAcceptances;
  const commitments=records.portalCommercialCommitments;
  const mappings=latest(records.portalProjectMappings,m=>JSON.stringify([m.organizationId,m.projectId]));
  const reviews=records.portalCommercialReviews;
  const customers=portals.map(p=>{
    const org=p.organizationId;
    const links=commitments.filter(c=>c.customerOrganizationId===org&&c.providerOrganizationId===ownerOrganizationId&&c.state==="committed"&&uuid(c.id)&&uuid(c.acceptanceId)&&uuid(c.proposalId)&&digest(c.commitmentDigest)&&Number.isSafeInteger(c.leadId)&&c.leadId>0&&c.currency==="XCD"&&Number.isSafeInteger(c.contractValueMinor)&&c.contractValueMinor>=0&&stamp(c.committedAt)&&
      commitments.filter(x=>x.id===c.id||x.acceptanceId===c.acceptanceId||x.leadId===c.leadId||x.proposalId===c.proposalId).length===1&&
      acceptances.filter(a=>a.id===c.acceptanceId).length===1&&acceptances.some(a=>a.id===c.acceptanceId&&a.organizationId===org&&a.offerDigest===c.offerDigest&&a.fingerprint===c.approvalFingerprint&&digest(a.offerDigest)&&digest(a.fingerprint)));
    return {organizationId:org,commitments:links.map(c=>{
      const candidates=mappings.filter(m=>m.organizationId===org&&m.acceptanceId===c.acceptanceId&&m.enabled===true&&m.activationId===p.activationId&&m.sourceOrg===ownerOrganizationId&&uuid(m.projectId)&&typeof m.jobId==="string"&&m.jobId.length>0&&m.jobId.length<=180&&digest(m.eventDigest)&&digest(m.payloadFingerprint)&&m.eventId===c.eventId);
      const m=candidates.length===1?candidates[0]:null;
      const validMapping=m&&records.portalProjectMappings.every(x=>!(x.projectId===m.projectId||x.jobId===m.jobId||x.acceptanceId===m.acceptanceId)||(x.organizationId===org&&x.projectId===m.projectId&&x.jobId===m.jobId&&x.acceptanceId===m.acceptanceId));
      return {commitmentId:c.id,leadId:c.leadId,committedAt:c.committedAt,currency:c.currency,contractValueMinor:c.contractValueMinor,reviewRequired:reviews.some(r=>r.commitmentId===c.id&&r.commitmentDigest===c.commitmentDigest),projectId:validMapping?m.projectId:null,jobId:validMapping?m.jobId:null};
    }).sort((a,b)=>b.committedAt.localeCompare(a.committedAt))};
  });
  return {scope:"recorded-owner-commercial-links",generatedAt:new Date().toISOString(),customers};
}
