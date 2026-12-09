import {signPlatformRequest} from "./platform-contract.mjs";
const fail=()=>Object.assign(Error("Academy evidence unavailable."),{status:503,publicMessage:"Academy evidence unavailable."});
const id=v=>typeof v==="string"&&/^[A-Za-z0-9._:-]{1,180}$/.test(v);
export function createPortalLearningBridge({baseUrl,secret,scopedUserId,fetchImpl=fetch}){
 async function get(path){
  const key=secret(),base=new URL(baseUrl);
  if(typeof key!=="string"||key.length<32||base.username||base.password||base.search||base.hash||base.pathname!=="/"||!(base.protocol==="https:"||(base.protocol==="http:"&&["academy","v79_course_builder","localhost","127.0.0.1"].includes(base.hostname))))throw fail();
  const timestamp=String(Date.now()),response=await fetchImpl(base.origin+path,{method:"GET",headers:{"x-v79-service-id":"v79-hub","x-v79-timestamp":timestamp,"x-v79-signature":signPlatformRequest({method:"GET",pathname:path,timestamp,body:"",secret:key})},redirect:"error",signal:AbortSignal.timeout(6000)});
  if(!response.ok)throw fail();
  const reader=response.body?.getReader();if(!reader)throw fail();const parts=[];let total=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>65536)throw fail();parts.push(Buffer.from(value));}}finally{await reader.cancel().catch(()=>{});}
  return JSON.parse(Buffer.concat(parts,total).toString("utf8"));
 }
 return {
  async course(courseId){if(!id(courseId))throw fail();const v=await get("/api/platform/portal-course/"+encodeURIComponent(courseId));if(v.courseId!==courseId||typeof v.title!=="string"||!v.title.trim()||v.title.length>240||v.published!==true)throw fail();return {courseId,title:v.title};},
  async progress(org,userId,courseId){
   const scoped=scopedUserId(userId,org);if(![org,scoped,courseId].every(id))throw fail();
   const v=await get("/api/platform/portal-learning/"+[org,scoped,courseId].map(encodeURIComponent).join("/"));
   if(v.organizationId!==org||v.scopedUserId!==scoped||v.courseId!==courseId||typeof v.linked!=="boolean"||typeof v.courseAccess!=="boolean"||typeof v.enrolled!=="boolean"||!Number.isSafeInteger(v.completedLessons)||!Number.isSafeInteger(v.totalLessons)||v.completedLessons<0||v.totalLessons<v.completedLessons||v.totalLessons>100000)throw fail();
   return {linked:v.linked,courseAccess:v.courseAccess,enrolled:v.enrolled,completedLessons:v.completedLessons,totalLessons:v.totalLessons};
  }
 };
}
