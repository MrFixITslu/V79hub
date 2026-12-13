import {signPlatformRequest} from "./platform-contract.mjs";
const id=v=>typeof v==="string"&&/^[A-Za-z0-9._:-]{1,180}$/.test(v);
const sha=v=>typeof v==="string"&&/^[a-f0-9]{64}$/.test(v);
const fail=()=>Object.assign(Error("Verified conversion lineage unavailable."),{status:409,publicMessage:"Verified conversion lineage unavailable."});
export function createConversionProofBridge({baseUrl,secret,fetchImpl=fetch}){
 return async function proof(org,jobId,digest){
  if(!id(org)||!id(jobId)||!sha(digest))throw fail();
  const base=new URL(baseUrl),key=secret();
  if(typeof key!=="string"||key.length<32||base.username||base.password||base.search||base.hash||base.pathname!=="/"||!(base.protocol==="https:"||(base.protocol==="http:"&&["tiquet","v79-tiquet-manager","localhost","127.0.0.1"].includes(base.hostname))))throw fail();
  const pathname="/api/platform/conversion-proof/"+[org,jobId,digest].map(encodeURIComponent).join("/"),timestamp=String(Date.now());
  const response=await fetchImpl(base.origin+pathname,{method:"GET",headers:{"x-v79-service-id":"v79-hub","x-v79-timestamp":timestamp,"x-v79-signature":signPlatformRequest({method:"GET",pathname,timestamp,body:"",secret:key})},redirect:"error",signal:AbortSignal.timeout(5000)});
  if(!response.ok)throw fail();
  const reader=response.body?.getReader();if(!reader)throw fail();let n=0;const chunks=[];
  try{while(true){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>4096)throw fail();chunks.push(Buffer.from(value));}}finally{await reader.cancel().catch(()=>{});}
  const v=JSON.parse(Buffer.concat(chunks,n).toString("utf8"));
  if(v.organizationId!==org||v.jobId!==jobId||v.acceptanceDigest!==digest||!id(v.eventId)||!sha(v.payloadFingerprint)||!Number.isFinite(Date.parse(v.recordedAt))||Date.parse(v.recordedAt)>Date.now()+60000)throw fail();
  if(v.commitmentId!==undefined&&(!id(v.commitmentId)||!sha(v.commitmentDigest)||!id(v.customerOrganizationId)))throw fail();
  return {organizationId:org,jobId,eventId:v.eventId,acceptanceDigest:digest,payloadFingerprint:v.payloadFingerprint,recordedAt:v.recordedAt,
   ...(v.commitmentId?{commitmentId:v.commitmentId,commitmentDigest:v.commitmentDigest,customerOrganizationId:v.customerOrganizationId}:{})};
 };
}
