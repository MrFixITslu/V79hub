import {createHash} from "node:crypto";
const ID=/^[A-Za-z0-9_-]{1,200}$/;
const text=(v,n)=>typeof v==="string"&&v.trim().length>0&&v.length<=n;
export const WORKSPACE_OPERATIONS=Object.freeze(["create_workspace_document","replace_workspace_text","append_workspace_text","create_project_folder"]);
export function validateWorkspacePayload(operation,system,p){
  if(system!=="workspace"||!p||typeof p!=="object"||Array.isArray(p))throw Error("Invalid Workspace operation");
  const keys=Object.keys(p).sort().join(",");
  if(operation==="create_project_folder"){
    if(keys!=="eventId,receiptDigest"||typeof p.eventId!=="string"||!/^project\.approved:[0-9a-f-]{36}$/i.test(p.eventId)||! /^[a-f0-9]{64}$/.test(p.receiptDigest||""))throw Error("Exact approved project receipt required");
  }else if(operation==="create_workspace_document"){
    if(keys!=="title"||!text(p.title,180))throw Error("Invalid document title");
  }else if(operation==="replace_workspace_text"){
    if(keys!=="documentId,find,replace,revisionId"||!ID.test(p.documentId)||!text(p.revisionId,500)||!text(p.find,2000)||typeof p.replace!=="string"||p.replace.length>20000)throw Error("Invalid document revision or edit");
  }else if(operation==="append_workspace_text"){
    if(keys!=="documentId,revisionId,text"||!ID.test(p.documentId)||!text(p.revisionId,500)||!text(p.text,20000))throw Error("Invalid document append");
  }else throw Error("Operation not allowed");
  return structuredClone(p);
}
// Dedicated Drive.file access; no permissions changes or arbitrary URLs.
export function workspaceClient({rootId,ownerEmail,getAccessToken,fetchImpl=fetch,projectFoldersEnabled=()=>false,resolveApprovedProject=/** @type {null | ((organizationId:string,eventId:string,expectedDigest:string)=>any)} */ (null)}){
 if(!ID.test(rootId||"")||typeof ownerEmail!=="string"||!ownerEmail.includes("@"))throw Error("Approved private root and owner required");
 async function request(service,path,body){
  const token=await getAccessToken("workspace");
  if(!token||typeof token!=="string"||/[\r\n]/.test(token))throw Error("Workspace authorization required");
  const base=service==="drive"?"https://www.googleapis.com/drive/v3":"https://docs.googleapis.com/v1";
  let r;try{r=await fetchImpl(base+path,{method:body?"POST":"GET",redirect:"error",signal:AbortSignal.timeout(15000),headers:{Authorization:"Bearer "+token,...(body?{"Content-Type":"application/json"}:{})},...(body?{body:JSON.stringify(body)}:{})});}
  catch(e){throw Object.assign(Error("Workspace operation uncertain"),{uncertain:Boolean(body)});}
  if(!r.ok)throw Error("Workspace request rejected ("+r.status+")");
  return r.json();
 }
 async function privatePermissions(id){
  const p=await request("drive","/files/"+encodeURIComponent(id)+"/permissions?fields=nextPageToken,permissions(type,role,deleted,emailAddress)&pageSize=100");
  if(p.nextPageToken||!Array.isArray(p.permissions)||
    !p.permissions.some(x=>!x.deleted&&x.type==="user"&&x.role==="owner"&&x.emailAddress?.toLowerCase()===ownerEmail.toLowerCase())||
    p.permissions.some(x=>!x.deleted&&(x.type!=="user"||x.emailAddress?.toLowerCase()!==ownerEmail.toLowerCase())))throw Error("Document privacy unverified");
 }
 async function assertOwner(){
  const r=await request("drive","/about?fields=user(emailAddress)");
  if(r.user?.emailAddress?.toLowerCase()!==ownerEmail.toLowerCase())throw Error("Workspace owner mismatch");
 }
 async function privateFile(id){
  if(!ID.test(id))throw Error("Invalid document ID");
  const f=await request("drive","/files/"+encodeURIComponent(id)+"?fields=id,mimeType,parents,trashed");
  if(f.trashed||f.mimeType!=="application/vnd.google-apps.document"||f.parents?.length!==1||f.parents[0]!==rootId)throw Error("Document outside authorised folder");
  await privatePermissions(rootId);await privatePermissions(id);
 }
 async function readProjectAttachment({organizationId,eventId,eventDigest,fileId}){
  if(!projectFoldersEnabled()||typeof resolveApprovedProject!=="function"||!ID.test(fileId||""))throw Error("Private project file integration disabled");
  const approved=await resolveApprovedProject(organizationId,eventId,eventDigest);
  if(!approved||!ID.test(approved.projectId||"")||!ID.test(approved.approvalId||""))throw Error("Verified project required");
  const key=createHash("sha256").update(JSON.stringify([organizationId,approved.projectId,approved.approvalId])).digest("hex");
  await assertOwner();await privatePermissions(rootId);
  const q=new URLSearchParams({q:"'"+rootId+"' in parents and trashed=false and appProperties has { key='v79Project' and value='"+key+"' }",fields:"nextPageToken,files(id,name,mimeType,parents,appProperties,trashed)",pageSize:"100"});
  const folders=await request("drive","/files?"+q),folder=folders.files?.[0];
  if(folders.nextPageToken||folders.files?.length!==1||!ID.test(folder?.id||"")||folder.name!=="Tiquet "+approved.ticketNumber||folder.mimeType!=="application/vnd.google-apps.folder"||folder.trashed||folder.parents?.length!==1||folder.parents[0]!==rootId||folder.appProperties?.v79Project!==key)throw Error("Private project folder unavailable");
  const metadata=async()=>{
   const currentFolder=await request("drive","/files/"+encodeURIComponent(folder.id)+"?fields=id,name,mimeType,parents,appProperties,trashed");
   if(currentFolder.id!==folder.id||currentFolder.trashed||currentFolder.name!==folder.name||currentFolder.mimeType!=="application/vnd.google-apps.folder"||currentFolder.parents?.length!==1||currentFolder.parents[0]!==rootId||currentFolder.appProperties?.v79Project!==key)throw Error("Project folder changed");
   await privatePermissions(rootId);await privatePermissions(folder.id);await privatePermissions(fileId);
   const f=await request("drive","/files/"+encodeURIComponent(fileId)+"?fields=id,name,mimeType,parents,trashed,size,version,sha256Checksum");
   if(f.id!==fileId||f.trashed||f.parents?.length!==1||f.parents[0]!==folder.id||!["application/pdf","image/png","image/jpeg","text/plain","application/vnd.openxmlformats-officedocument.wordprocessingml.document","application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"].includes(f.mimeType)||typeof f.name!=="string"||!f.name.trim()||f.name.length>240||! /^[0-9]+$/.test(f.size||"")||Number(f.size)<1||Number(f.size)>10485760||! /^[0-9]+$/.test(f.version||"")||! /^[a-f0-9]{64}$/.test(f.sha256Checksum||""))throw Error("Unsupported or unverified private file");
   return {name:f.name,size:Number(f.size),version:f.version,sha256:f.sha256Checksum};
  };
  const m=await metadata(),token=await getAccessToken("workspace");
  if(typeof token!=="string"||!token||/[\r\n]/.test(token))throw Error("Workspace authorization required");
  const response=await fetchImpl("https://www.googleapis.com/drive/v3/files/"+encodeURIComponent(fileId)+"?alt=media",{headers:{Authorization:"Bearer "+token},redirect:"error",signal:AbortSignal.timeout(15000)});
  if(!response.ok||!response.body)throw Error("File unavailable");
  const reader=response.body.getReader(),chunks=[];let size=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>m.size||size>10485760)throw Error("File changed");chunks.push(Buffer.from(value));}}finally{await reader.cancel().catch(()=>{});}
  const bytes=Buffer.concat(chunks,size),after=await metadata();
  if(size!==m.size||createHash("sha256").update(bytes).digest("hex")!==m.sha256||JSON.stringify(m)!==JSON.stringify(after))throw Error("File version or privacy changed");
  return {...m,bytes};
 }
 return {readProjectAttachment,async readDocument(id){await assertOwner();await privateFile(id);return request("docs","/documents/"+encodeURIComponent(id));},
 async execute(job){
  const p=validateWorkspacePayload(job.operation,job.system,job.payload);
  if(job.operation==="create_project_folder"){
   if(!projectFoldersEnabled()||typeof resolveApprovedProject!=="function")throw Error("Project folder integration disabled");
   const approved=await resolveApprovedProject(job.organizationId,p.eventId,p.receiptDigest);
   if(!approved||!ID.test(approved.projectId||"")||! /^[A-Za-z0-9:._-]{1,100}$/.test(approved.ticketNumber||"")||
      ! /^[A-Za-z0-9:._-]{1,160}$/.test(approved.jobId||""))throw Error("Approved project identity unavailable");
   await assertOwner();
   const root=await request("drive","/files/"+encodeURIComponent(rootId)+"?fields=id,mimeType,trashed");
   if(root.id!==rootId||root.trashed||root.mimeType!=="application/vnd.google-apps.folder")throw Error("Private root unavailable");
   await privatePermissions(rootId);
   const key=createHash("sha256").update(JSON.stringify([job.organizationId,approved.projectId,approved.approvalId])).digest("hex");
   const query=new URLSearchParams({q:"'"+rootId+"' in parents and trashed=false and appProperties has { key='v79Project' and value='"+key+"' }",fields:"nextPageToken,files(id)",pageSize:"100"});
   const prior=await request("drive","/files?"+query);
   if(prior.nextPageToken||!Array.isArray(prior.files)||prior.files.length>1)throw Error("Project folder reconciliation required");
   let id=prior.files[0]?.id;
   if(!id){
    try{
     const created=await request("drive","/files?fields=id",{name:"Tiquet "+approved.ticketNumber,mimeType:"application/vnd.google-apps.folder",parents:[rootId],appProperties:{v79Project:key}});
     id=created.id;
    }catch{throw Object.assign(Error("Project folder outcome requires reconciliation"),{uncertain:true});}
   }
   try{
    if(!ID.test(id||""))throw Error();
    const folder=await request("drive","/files/"+encodeURIComponent(id)+"?fields=id,name,mimeType,parents,trashed,appProperties");
    if(folder.id!==id||folder.trashed||folder.name!=="Tiquet "+approved.ticketNumber||folder.mimeType!=="application/vnd.google-apps.folder"||
       folder.parents?.length!==1||folder.parents[0]!==rootId||folder.appProperties?.v79Project!==key)throw Error();
    await privatePermissions(id);
   }catch{throw Object.assign(Error("Project folder privacy or outcome requires reconciliation"),{uncertain:true});}
   return {folderId:id,projectId:approved.projectId,jobId:approved.jobId};
  }
  await assertOwner();
  if(job.operation==="create_workspace_document"){
   const key=createHash("sha256").update(JSON.stringify([job.organizationId,job.idempotencyKey])).digest("hex");
   await privatePermissions(rootId);
   const q=new URLSearchParams({q:"'"+rootId+"' in parents and trashed=false and appProperties has { key='v79Work' and value='"+key+"' }",fields:"nextPageToken,files(id)",pageSize:"100"});
   const prior=await request("drive","/files?"+q);
   if(prior.nextPageToken||!Array.isArray(prior.files)||prior.files.length>1)throw Error("Document reconciliation required");
   const f=prior.files[0]||await request("drive","/files?fields=id",{name:p.title,mimeType:"application/vnd.google-apps.document",parents:[rootId],appProperties:{v79Work:key}});
   await privateFile(f.id);return {documentId:f.id};
  }
  await privateFile(p.documentId);
  const doc=await request("docs","/documents/"+encodeURIComponent(p.documentId));
  if(doc.revisionId!==p.revisionId)throw Error("Document changed; obtain new approval");
  // Restrict initial edits to plain single-body documents. Tables, headers,
  // footers, multi-tab documents and suggested edits need their own review UI.
  if(Object.keys(doc.headers||{}).length||Object.keys(doc.footers||{}).length||
     (doc.tabs&&doc.tabs.length!==1)||!(doc.body?.content||[]).every(x=>x.paragraph||x.sectionBreak))
    throw Error("Complex document requires manual review");
  if(job.operation==="append_workspace_text"){
    await request("docs","/documents/"+encodeURIComponent(p.documentId)+":batchUpdate",{writeControl:{requiredRevisionId:p.revisionId},requests:[{insertText:{endOfSegmentLocation:{},text:p.text}}]});
    return {documentId:p.documentId,appended:true};
  }
  const contents=(doc.body?.content||[]).flatMap(x=>x.paragraph?.elements||[]).map(x=>x.textRun?.content||"").join("");
  if(contents.split(p.find).length!==2)throw Error("Exact edit must match once");
  const result=await request("docs","/documents/"+encodeURIComponent(p.documentId)+":batchUpdate",{writeControl:{requiredRevisionId:p.revisionId},requests:[{replaceAllText:{containsText:{text:p.find,matchCase:true},replaceText:p.replace}}]});
  if(result.replies?.[0]?.replaceAllText?.occurrencesChanged!==1)throw Object.assign(Error("Document edit reconciliation required"),{uncertain:true});
  return {documentId:p.documentId,changed:1};
 }};
}
