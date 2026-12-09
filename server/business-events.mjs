import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { verifyPlatformRequest } from './platform-contract.mjs';

export const BUSINESS_EVENT_PATH = '/api/platform/events';
const text = (v, max=4000) => typeof v === 'string' && v.length <= max;
const identity = v => text(v, 200) && /^[a-zA-Z0-9][a-zA-Z0-9_.:-]*$/.test(v);
const count = v => Number.isSafeInteger(v) && v >= 0;
const amount = v => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const projectId=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
const ticket=v=>typeof v==='string'&&/^[A-Za-z0-9:._-]{1,100}$/.test(v);
const schemas = {
  tiquet: {
    'job.created': {title:text,status:text,priority:text,origin:text},
    'job.status_changed': {title:text,previousStatus:text,status:text},
    'job.paid': {title:text,amount,currency:v=>typeof v==='string' && /^[A-Z]{3}$/.test(v)},
    'customer.created': {company:text,origin:text},
    'payment.recorded': {jobId:identity,title:text,amount,currency:v=>typeof v==='string' && /^[A-Z]{3}$/.test(v),
      method:text,reference:v=>v===null||text(v,120),provider:text,billingOrderId:identity},
  },
  ffpro: {
    'project.approved': {projectId,jobId:identity,ticketNumber:ticket,approvalId:identity},
    'project.progress': {projectId,jobId:identity,approvalId:identity,revision:count,scopeDigest:v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v),valid:v=>typeof v==='boolean',taskCount:count,completedCount:count},
    'finance.snapshot.updated': {version:count,transactionCount:count,savingGoals:count,investmentGoals:count,budgets:count},
  },
};
const required = {
  'job.created':['title','status','priority'],
  'job.status_changed':['title','previousStatus','status'],
  'job.paid':['title','amount','currency'],
  'customer.created':['company'],
  'payment.recorded':['jobId','title','amount','currency','method','reference'],
  'project.approved':['projectId','jobId','ticketNumber','approvalId'],
  'project.progress':['projectId','jobId','approvalId','revision','scopeDigest','valid','taskCount','completedCount'],
  'finance.snapshot.updated':['version','transactionCount','savingGoals','investmentGoals','budgets'],
};
function parse(raw,service) {
  const e=JSON.parse(raw), schema=schemas[service]?.[e?.type];
  if (!e || Array.isArray(e) || !schema || !identity(e.id) || !identity(e.organizationRef) ||
      !identity(e.subjectId) || e.version!==1 || !text(e.occurredAt,50) ||
      !Number.isFinite(Date.parse(e.occurredAt)) ||
      (e.correlationId!==undefined && !identity(e.correlationId)) ||
      Object.keys(e).some(k=>!['id','type','version','occurredAt','organizationRef','subjectId','correlationId','payload'].includes(k)) ||
      !e.payload || Array.isArray(e.payload) || typeof e.payload!=='object' ||
      required[e.type].some(k=>!Object.hasOwn(e.payload,k)) ||
      Object.entries(e.payload).some(([k,v])=>!Object.hasOwn(schema,k)||!schema[k](v))) throw Error('INVALID_EVENT');
  if(e.type==='project.approved'&&(e.id!=='project.approved:'+e.payload.projectId||!projectId(e.subjectId)))throw Error('INVALID_PROJECT_RECEIPT');
  if(e.type==='project.progress'){const p=e.payload;if(e.id!=='project.progress:'+p.projectId+':'+p.revision||!projectId(e.subjectId)||p.revision<1||p.taskCount>2000||p.completedCount>p.taskCount||(!p.valid&&(p.taskCount!==0||p.completedCount!==0))||Date.parse(e.occurredAt)>Date.now()+60000)throw Error('INVALID_PROGRESS_RECEIPT');}
  return e;
}
const hash = value => crypto.createHash('sha256').update(value).digest('hex');
function syncDirectory(directory) {
  const fd=fs.openSync(directory,'r'); try {fs.fsyncSync(fd);} finally {fs.closeSync(fd);}
}
function ensureDirectory(directory) {
  fs.mkdirSync(directory,{recursive:true,mode:0o700});
  if (!fs.lstatSync(directory).isDirectory()) throw Error('INVALID_DIRECTORY');
  fs.chmodSync(directory,0o700);
}
function readRecord(file) {
  const fd=fs.openSync(file,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW);
  try {return JSON.parse(fs.readFileSync(fd,'utf8'));} finally {fs.closeSync(fd);}
}
// A private, verified receipt is the only source for a project-folder intent.
export function readApprovedProjectReceipt({dataDir,organizationId,eventId,expectedDigest}){
  if(!identity(organizationId)||typeof eventId!=='string'||!eventId.startsWith('project.approved:')||
     !projectId(eventId.slice('project.approved:'.length))||! /^[a-f0-9]{64}$/.test(expectedDigest||''))throw Error('Invalid project reference');
  const file=path.join(dataDir,'business-events','ffpro',hash(organizationId),hash(eventId)+'.json');
  const receipt=readRecord(file),event=receipt.event;
  if(receipt.service!=='ffpro'||receipt.state!=='received'||receipt.digest!==expectedDigest||
     receipt.digest!==hash(JSON.stringify(event))||event?.organizationRef!==organizationId||event?.id!==eventId||
     parse(JSON.stringify(event),'ffpro').type!=='project.approved')throw Error('Verified approved project receipt unavailable');
  return structuredClone(event.payload);
}
// Indexed immutable source events; never scan other tenants or expose raw events.
function progressDirectory(dataDir,organizationId,project){
 return path.join(dataDir,'business-events','ffpro',hash(organizationId),'progress',hash(project));
}
export function readProjectProgress({dataDir,organizationId,projectId:project,jobId,approvalId}){
 if(!identity(organizationId)||!projectId(project)||!identity(jobId)||!identity(approvalId))throw Error('Invalid progress identity');
 const dir=progressDirectory(dataDir,organizationId,project);
 let files;try{files=fs.readdirSync(dir);}catch(e){if(e.code==='ENOENT')return [];throw e;}
 const names=files.filter(f=>/^[1-9][0-9]{0,15}\.json$/.test(f)).sort((a,b)=>Number(b.slice(0,-5))-Number(a.slice(0,-5))).slice(0,2);
 return names.map(name=>{
  const record=readRecord(path.join(dir,name)),e=record.event;
  const p=parse(JSON.stringify(e),'ffpro').payload;
  if(record.state!=='received'||record.service!=='ffpro'||record.digest!==hash(JSON.stringify(e))||e.type!=='project.progress'||e.organizationRef!==organizationId||p.projectId!==project||p.jobId!==jobId||p.approvalId!==approvalId||name!==p.revision+'.json')throw Error('Progress identity or integrity mismatch');
  return {...p,observedAt:e.occurredAt};
 });
}
// Immutable service receipts only. Source applications remain authoritative
// for approvals, balances, lifecycle and access; no event executes these actions.
export function createBusinessEventReceiver({dataDir,env=process.env,organizationAllowed,
  notify=(service,organizationId)=>{},beginWrite=()=>()=>{}}) {
  return {receive(req,res) {
    res.setHeader('Cache-Control','no-store');
    const service=req.get('x-v79-service-id');
    if (!Object.hasOwn(schemas,service)) return res.status(401).json({error:'Unknown event service'});
    const secret=String(env['V79_'+service.toUpperCase()+'_EVENT_SECRET']||'').trim();
    if (env.V79_BUSINESS_EVENTS_ENABLED!=='1'||secret.length<32)
      return res.status(503).json({error:'Business events are not configured'});
    const raw=req.rawBody?.toString('utf8'), signature=req.get('x-v79-signature')||'';
    if (typeof raw!=='string'||Buffer.byteLength(raw)>16384)
      return res.status(400).json({error:'Invalid event body'});
    if (!/^[a-f0-9]{64}$/i.test(signature)||!verifyPlatformRequest({
      method:'POST',pathname:BUSINESS_EVENT_PATH,body:raw,signature,
      timestamp:req.get('x-v79-timestamp'),secret}))
      return res.status(401).json({error:'Invalid event signature'});
    let event;
    try {event=parse(raw,service);} catch {return res.status(400).json({error:'Invalid business event'});}
    if (!organizationAllowed(service,event.organizationRef))
      return res.status(403).json({error:'Event workspace is not permitted'});
    const digest=hash(raw), root=path.join(dataDir,'business-events'),
      directory=path.join(root,service,hash(event.organizationRef)),file=path.join(directory,hash(event.id)+'.json');
    let temporary,endWrite;
    try {
      endWrite=beginWrite();
      ensureDirectory(root);ensureDirectory(path.join(root,service));ensureDirectory(directory);
      syncDirectory(dataDir);syncDirectory(root);syncDirectory(path.join(root,service));
      let duplicate=fs.existsSync(file);
      if (!duplicate) {
        temporary=path.join(directory,'.'+crypto.randomUUID()+'.tmp');
        const fd=fs.openSync(temporary,'wx',0o600);
        try {fs.writeFileSync(fd,JSON.stringify({digest,service,state:'received',
          receivedAt:new Date().toISOString(),event}));fs.fsyncSync(fd);} finally {fs.closeSync(fd);}
        try {fs.linkSync(temporary,file);} catch(error) {
          if(error.code!=='EEXIST') throw error; duplicate=true;
        }
      }
      const record=readRecord(file);
      if (record.digest!==digest||record.service!==service||
          record.event?.organizationRef!==event.organizationRef||record.event?.id!==event.id)
        return res.status(409).json({error:'Event identity already used'});
      syncDirectory(directory);
      if(event.type==='project.progress'){
        const parent=path.join(directory,'progress'),index=progressDirectory(dataDir,event.organizationRef,event.payload.projectId);
        ensureDirectory(parent);ensureDirectory(index);syncDirectory(directory);syncDirectory(parent);
        const target=path.join(index,event.payload.revision+'.json');
        try{fs.linkSync(file,target);}catch(e){if(e.code!=='EEXIST')throw e;}
        const indexed=readRecord(target);
        if(indexed.digest!==digest||indexed.event?.id!==event.id) return res.status(409).json({error:'Progress revision conflict'});
        syncDirectory(index);
      }
      // Repeated invalidation is safe and permits recovery if notification
      // failed after the durable receipt was committed.
      notify(service,event.organizationRef);
      return res.status(duplicate?200:201).json({id:event.id,state:'received',duplicate,executionEnabled:false});
    } catch {
      return res.status(503).json({error:'Event persistence or notification unavailable'});
    } finally {
      if(temporary) try {fs.unlinkSync(temporary);} catch {}
      if(endWrite) endWrite();
    }
  }};
}

export function createPlatformEventDispatcher(websiteReceive,businessReceive) {
  return (req,res) => {
    const service=req.get('x-v79-service-id');
    return (service==='tiquet'||service==='ffpro') ? businessReceive(req,res) : websiteReceive(req,res);
  };
}
