import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {workspaceSignals,createWorkspaceNotificationLedger} from '../server/workspace-notifications.mjs';
const now=Date.parse('2026-12-10T12:00:00Z');
const summary=metrics=>({status:'ok',sourceReportedAt:new Date(now).toISOString(),metrics});
test('signals use actual fresh metrics, never unavailable or fabricated zero',()=>{
 const result=workspaceSignals({ffpro:summary({currentMonthNet:'-150.25'}),pos:summary({openPurchaseOrders:'2'}),
 tiquet:summary({jobsByStatus:{request:'2',completed:'3'}}),marketing:{...summary({activeCampaigns:0}),sourceReportedAt:new Date(now-31000).toISOString()}},now);
 assert.deepEqual(result.rows.map(r=>[r.product,r.value]),[['ffpro',-150.25],['tiquet',2],['pos',2]]);
 assert.deepEqual(result.unavailable,['marketing']);
 assert.equal(workspaceSignals({marketing:summary({activeCampaigns:null})},now).rows.length,0);
});
test('acknowledgements persist only in exact actor and signal scope',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'v79-notification-fixture-'));
 try{
  let clock=now;
  const cfg={file:path.join(dir,'ledger.json'),secret:'fixture-only-notification-key-not-for-production',now:()=>clock};
  const first=createWorkspaceNotificationLedger(cfg);
  const rows=workspaceSignals({pos:summary({openPurchaseOrders:2})},now).rows;
  const [item]=await first.list('org-a','user-a',rows);
  assert.equal(item.acknowledged,false);
  await assert.rejects(first.acknowledge('org-b','user-a',item.id,rows,()=>true),{status:409});
  await assert.rejects(first.acknowledge('org-a','user-a',item.id,rows,()=>false),{status:403});
  assert.deepEqual(await first.acknowledge('org-a','user-a',item.id,rows,()=>true),{ok:true,id:item.id,acknowledged:true});
  await first.acknowledge('org-a','user-a',item.id,rows,()=>true);
  const second=createWorkspaceNotificationLedger(cfg);
  assert.equal((await second.list('org-a','user-a',rows))[0].acknowledged,true);
  assert.equal((await second.list('org-a','user-b',rows))[0].acknowledged,false);
  clock+=31000;
  await assert.rejects(second.acknowledge('org-a','user-a',item.id,rows,()=>true),{status:409});
 }finally{await fs.rm(dir,{recursive:true,force:true});}
});
