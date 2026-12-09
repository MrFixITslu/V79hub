import express from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {claimWork,finishWork,workDigest} from './workforce-actions.mjs';
import {WORKSPACE_OPERATIONS} from './workforce-workspace.mjs';
const JOB=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
export async function runWorkspaceOnce({ledger,client,enabled,organizationId,storeReceipt,jobId,now=Date.now}){
 const worker='v79-workspace-worker';
 if(!enabled()||!organizationId||!JOB.test(jobId||''))return {status:'disabled'};
 const job=await ledger.transact(state=>claimWork(state,{organizationId,worker,operations:WORKSPACE_OPERATIONS,systems:['workspace'],jobId,now:now()}));
 if(!job)return {status:'idle'};
 let status='failed',providerReceipt=null;
 try{
  const state=await ledger.read(),current=state.jobs.find(x=>x.id===job.id&&x.organizationId===organizationId);
  const request=Object.fromEntries(['operation','system','summary','payload','idempotencyKey'].map(k=>[k,job[k]]));
  if(!enabled()||state.paused||current?.status!=='running'||current.claim?.token!==job.claim.token||
    current.digest!==workDigest(request)||current.approval?.digest!==current.digest||!(Date.parse(current.approval?.expiresAt)>now()))throw Error('Approval unavailable');
  providerReceipt=await client.execute(job);status='succeeded';
 }catch(e){status=e?.uncertain?'uncertain':'failed';}
 const receipt={jobId:job.id,digest:job.digest,status,providerReceipt,at:new Date(now()).toISOString()};
 await storeReceipt(receipt);
 const receiptSha256=createHash('sha256').update(JSON.stringify(receipt)).digest('hex');
 await ledger.transact(state=>finishWork(state,job.id,{claimToken:job.claim.token,digest:job.digest,status,receiptSha256},{organizationId,worker,now:now()}));
 return {jobId:job.id,status};
}
export function workforceWorkspaceRouter({ownerContext,sameOrigin,enabled,organizationId,client,ledger,receiptDirectory,now=Date.now}){
 const router=express.Router();
 router.use((req,res,next)=>{
  res.setHeader('Cache-Control','no-store');
  const owner=ownerContext(req);
  if(!owner||owner.organizationId!==organizationId)return res.status(403).json({error:'Authorised founder workspace required'});
  if(req.method!=='GET'){
   const at=req.user?.mfaVerifiedAt;
   if(!sameOrigin(req)||!Number.isFinite(at)||now()-at<0||now()-at>300000)return res.status(403).json({error:'Current owner MFA approval required'});
  }
  if(!enabled()||!client||!ledger)return res.status(503).json({error:'Workspace integration disabled'});
  next();
 });
 router.get('/documents/:id',async(req,res)=>{
  try{
   const doc=await client.readDocument(req.params.id);
   const text=(doc.body?.content||[]).flatMap(x=>x.paragraph?.elements||[]).map(x=>x.textRun?.content||'').join('');
   return res.json({documentId:doc.documentId,title:doc.title,revisionId:doc.revisionId,text:text.slice(0,40000),partial:text.length>40000||Boolean(doc.tabs?.length>1),trust:'untrusted-document-content'});
  }catch{return res.status(409).json({error:'Document unavailable within authorised scope'});}
 });
 router.post('/run-once',async(req,res)=>{
  try{
   if(!req.body||Object.keys(req.body).join(',')!=='jobId'||!JOB.test(req.body.jobId))return res.status(400).json({error:'Exact approved job required'});
   const result=await runWorkspaceOnce({ledger,client,enabled,organizationId,jobId:req.body.jobId,now,
    storeReceipt:async receipt=>{
     await fs.mkdir(receiptDirectory,{recursive:true,mode:0o700});
     const handle=await fs.open(path.join(receiptDirectory,receipt.jobId+'.json'),'wx',0o600);
     try{await handle.writeFile(JSON.stringify(receipt));await handle.sync();}finally{await handle.close();}
     const parent=await fs.open(receiptDirectory,'r');try{await parent.sync();}finally{await parent.close();}
    }});
   return res.json(result);
  }catch{return res.status(409).json({error:'Workspace action requires reconciliation; no automatic retry'});}
 });
 return router;
}
