import {createHash} from "node:crypto";
import {signPlatformRequest} from "./platform-contract.mjs";
const uuid=v=>typeof v==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
const sha=v=>typeof v==="string"&&/^[a-f0-9]{64}$/.test(v);
const max=10*1024*1024;
const fail=(status=503)=>Object.assign(Error("Approved attachment unavailable."),{status,publicMessage:"Approved attachment unavailable."});
async function bounded(r,limit){
 const size=r.headers.get("content-length");if(size!==null&&(!/^\d+$/.test(size)||Number(size)>limit))throw fail();
 const reader=r.body?.getReader();if(!reader)throw fail();
 const chunks=[];let n=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>limit)throw fail();chunks.push(Buffer.from(value));}}finally{await reader.cancel().catch(()=>{});}
 return Buffer.concat(chunks,n);
}
export function createPortalAttachmentBridge({baseUrl,secret,fetchImpl=fetch}){
 async function request(org,project,job,file=null){
  if(!uuid(project)||! /^[A-Za-z0-9._:-]{8,180}$/.test(org)||! /^[A-Za-z0-9:._-]{1,160}$/.test(job)||(file!==null&&!uuid(file)))throw fail(404);
  const key=secret();if(typeof key!=="string"||key.length<32)throw fail();
  const base=new URL(baseUrl);if(!["http:","https:"].includes(base.protocol)||base.username||base.password||base.search||base.hash||base.pathname!=="/")throw fail();
  if(base.protocol==="http:"&&!["ffpro","fire-finance-app","localhost","127.0.0.1"].includes(base.hostname))throw fail();
  const pathname="/api/platform/portal-files/"+[org,project,job,...(file?[file]:[])].map(encodeURIComponent).join("/");
  const timestamp=String(Date.now());
  const r=await fetchImpl(base.origin+pathname,{method:"GET",headers:{"x-v79-service-id":"v79-hub","x-v79-timestamp":timestamp,"x-v79-signature":signPlatformRequest({method:"GET",pathname,timestamp,body:"",secret:key})},redirect:"error",signal:AbortSignal.timeout(10000)});
  if(!r.ok)throw fail([403,404,409].includes(r.status)?404:503);
  const bytes=await bounded(r,file?max:65536);
  if(file)return bytes;
  const data=JSON.parse(bytes.toString("utf8"));
  if(!Array.isArray(data.files)||data.files.length>25||data.files.some(f=>!uuid(f.id)||!sha(f.sha256)||typeof f.name!=="string"||!f.name.trim()||f.name.length>240||!Number.isSafeInteger(f.size)||f.size<0||f.size>max)||new Set(data.files.map(f=>f.id)).size!==data.files.length)throw fail();
  return data.files.map(f=>({id:f.id,name:f.name,size:f.size,sha256:f.sha256}));
 }
 return {list:(org,project,job)=>request(org,project,job),async download(org,project,job,file,expected){
  const bytes=await request(org,project,job,file);
  if(bytes.length!==expected.size||createHash("sha256").update(bytes).digest("hex")!==expected.sha256)throw fail(404);
  return bytes;
 }};
}
