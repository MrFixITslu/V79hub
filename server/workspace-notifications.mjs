import fs from 'node:fs/promises';
import {constants} from 'node:fs';
import path from 'node:path';
import {createHmac,timingSafeEqual,randomBytes} from 'node:crypto';
import {Pool} from 'pg';
import {PostgresStoreRepository} from './postgres-store.mjs';

const products=['ffpro','tiquet','marketing','pos'];
const hex=/^[a-f0-9]{64}$/;
const finite=v=>{
 if(typeof v==='number')return Number.isFinite(v)?v:null;
 if(typeof v!=='string'||!/^[-+]?(?:[0-9]+[.]?[0-9]*|[.][0-9]+)(?:e[+-]?[0-9]+)?$/i.test(v.trim()))return null;
 const n=Number(v);return Number.isFinite(n)?n:null;
};
const count=v=>{const n=finite(v);return n!==null&&Number.isSafeInteger(n)&&n>=0?n:null;};
const fresh=(v,now)=>typeof v==='string'&&Number.isFinite(Date.parse(v))&&now-Date.parse(v)<=30000&&Date.parse(v)-now<=5000;
export function workspaceSignals(summaries,now=Date.now()){
 const rows=[],unavailable=[];
 for(const product of products){
  const s=summaries[product];
  if(!s)continue;
  if(s.status!=='ok'||!fresh(s.sourceReportedAt,now)){unavailable.push(product);continue;}
  const m=s.metrics||{};let value=null,title='';
  if(product==='ffpro'){value=finite(m.currentMonthNet);if(value!==null&&value<0)title='Monthly cash flow needs attention';}
  if(product==='pos'){value=count(m.openPurchaseOrders);if(value!==null&&value>0)title='Purchase orders require follow-up';}
  if(product==='marketing'){value=count(m.activeCampaigns);if(value===0)title='No active marketing campaign';}
  if(product==='tiquet'){
   const entries=m.jobsByStatus&&typeof m.jobsByStatus==='object'&&!Array.isArray(m.jobsByStatus)?Object.entries(m.jobsByStatus):[];
   if(entries.length&&entries.every(([,v])=>count(v)!==null)){
    value=entries.reduce((n,[status,v])=>n+(/^(resolved|closed|complete|completed|paid|cancelled|canceled)$/i.test(status.trim())?0:count(v)),0);
    if(!Number.isSafeInteger(value))value=null;
    if(value>0)title='Open service jobs require review';
   }
  }
  if(value===null){unavailable.push(product);continue;}
  if(title)rows.push({product,title,value,sourceReportedAt:s.sourceReportedAt});
 }
 return {rows,unavailable};
}
export function createWorkspaceNotificationLedger({file,secret,backend='json',databaseUrl='',pool=null,now=Date.now}){
 if(typeof secret!=='string'||secret.length<32||!['json','postgres'].includes(backend))throw Error('Notification ledger configuration invalid');
 const hmac=(kind,value)=>createHmac('sha256',secret).update('v79-notifications-v1:'+kind+'\0'+JSON.stringify(value)).digest('hex');
 if(backend==='postgres'&&!pool&&!String(databaseUrl).trim())throw Error('Notification database URL required');
 const activePool=backend==='postgres'?(pool||new Pool({connectionString:databaseUrl})):null;
 const repo=activePool?new PostgresStoreRepository(activePool,{storeKey:'workspace-notifications-v1'}):null;
 const empty=()=>({schema:1,acks:[]});
 const seal=s=>({state:s,mac:hmac('ledger',s)});
 function open(e){
  // JSONB may reorder object keys; sign a fixed positional projection.
  if(!e?.state||e.state.schema!==1||!Array.isArray(e.state.acks)||e.state.acks.length>50000||!hex.test(e.mac||''))throw Error('Invalid notification ledger');
  const s={schema:1,acks:e.state.acks};
  if(s.acks.some(a=>!Array.isArray(a)||a.length!==3||!hex.test(a[0])||!hex.test(a[1])||!Number.isSafeInteger(a[2])))throw Error('Invalid acknowledgement');
  if(!timingSafeEqual(Buffer.from(hmac('ledger',s),'hex'),Buffer.from(e.mac,'hex')))throw Error('Notification ledger integrity failure');
  return s;
 }
 async function fileRead(){
  let fd;try{fd=await fs.open(file,constants.O_RDONLY|constants.O_NOFOLLOW);}catch(e){if(e.code==='ENOENT')return empty();throw e;}
  try{const st=await fd.stat();if(!st.isFile()||st.size>12*1024*1024)throw Error('Invalid notification ledger file');return open(JSON.parse(await fd.readFile('utf8')));}finally{await fd.close();}
 }
 let ready;
 async function pgReady(){ready??=(async()=>{await repo.initialize(seal(empty()));})().catch(e=>{ready=undefined;throw e;});await ready;}
 async function read(){if(repo){const row=await repo.load();return row?open(row.state):empty();}return fileRead();}
 async function mutate(fn){
  if(repo){await pgReady();const result=await repo.transact(async e=>{const s=open(e),r=fn(s);Object.assign(e,seal(s));return r;});return result.result;}
  await fs.mkdir(path.dirname(file),{recursive:true,mode:0o700});const lock=file+'.lock';await fs.mkdir(lock,{mode:0o700});
  let tmp;
  try{const s=await fileRead(),result=fn(s);tmp=file+'.'+randomBytes(8).toString('hex')+'.tmp';const fd=await fs.open(tmp,'wx',0o600);
   try{await fd.writeFile(JSON.stringify(seal(s)));await fd.sync();}finally{await fd.close();}
   await fs.rename(tmp,file);tmp=undefined;const dir=await fs.open(path.dirname(file),'r');try{await dir.sync();}finally{await dir.close();}return result;
  }finally{if(tmp)await fs.unlink(tmp).catch(()=>{});await fs.rmdir(lock);}
 }
 const scope=(org,user)=>hmac('actor',[org,user]);
 // Same measured condition in the same Saint Lucia calendar day is one
 // actionable signal. A changed value or next day is a new review.
 function signalId(org,user,row){const day=new Date(now()-4*3600000).toISOString().slice(0,10);return hmac('signal',[org,user,day,row.product,row.value]);}
 async function list(org,user,signals){
  const s=await read(),actor=scope(org,user),cutoff=now()-2*86400000;
  return signals.map(row=>{const id=signalId(org,user,row);return {id,product:row.product,title:row.title,sourceReportedAt:row.sourceReportedAt,
   acknowledged:s.acks.some(a=>a[0]===actor&&a[1]===id&&a[2]>=cutoff)};});
 }
 async function acknowledge(org,user,id,signals,stillAllowed){
  if(!hex.test(id)||!signals.some(r=>signalId(org,user,r)===id))throw Object.assign(Error('Signal is no longer current'),{status:409});
  return mutate(s=>{if(!stillAllowed())throw Object.assign(Error('Session changed'),{status:403});
   if(!signals.some(r=>fresh(r.sourceReportedAt,now())&&signalId(org,user,r)===id))throw Object.assign(Error('Signal changed'),{status:409});
   const actor=scope(org,user),at=now();s.acks=s.acks.filter(a=>a[2]>=at-2*86400000);
   if(!s.acks.some(a=>a[0]===actor&&a[1]===id)){if(s.acks.length>=50000)throw Error('Notification ledger capacity reached');s.acks.push([actor,id,at]);}
   return {ok:true,id,acknowledged:true};
  });
 }
 return {list,acknowledge,close:async()=>{if(activePool&&!pool)await activePool.end();}};
}
