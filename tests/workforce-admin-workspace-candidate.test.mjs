import test from 'node:test';
import assert from 'node:assert/strict';
import {initialWorkState,proposeWork,decideWork,createApprovedWorkItem,executeApprovedTaskUpdate,administrativeTaskDigest,pauseWork} from '../server/workforce-actions.mjs';
import {runWorkspaceOnce} from '../server/workforce-workspace-routes.mjs';
const now=Date.now(),org='qa-owner-org',scope={organizationId:org,actor:'qa-owner',now};
const approve=(s,j)=>decideWork(s,j.id,'approve',{...scope,expectedRevision:j.revision,digest:j.digest});
function setup(){
 const s=initialWorkState(),j=proposeWork(s,{operation:'create_work_item',system:'hub',summary:'Synthetic work item',idempotencyKey:'qa-create-work-item-0001',payload:{detail:'Review synthetic delivery evidence'}},scope);
 approve(s,j);createApprovedWorkItem(s,j.id,{...scope,expectedRevision:j.revision});
 return {s,t:s.tasks[0]};
}
function change(s,t,key,assignedTo='finance',status='open'){
 return proposeWork(s,{operation:'update_work_item',system:'hub',summary:'Review and update synthetic work item',idempotencyKey:key,payload:{taskId:t.id,expectedTaskDigest:administrativeTaskDigest(t),assignedTo,status,evidence:'Synthetic reviewed evidence'}},scope);
}
test('administrative updates require current approval and exact task digest; no replay or stale action',()=>{
 const {s,t}=setup(),a=change(s,t,'qa-update-task-key-0001'),b=change(s,t,'qa-update-task-key-0002','sales','completed');
 assert.throws(()=>executeApprovedTaskUpdate(s,a.id,{...scope,expectedRevision:a.revision}));
 approve(s,a);approve(s,b);
 assert.throws(()=>executeApprovedTaskUpdate(s,a.id,{...scope,organizationId:'other-tenant',expectedRevision:a.revision}));
 executeApprovedTaskUpdate(s,a.id,{...scope,expectedRevision:a.revision});
 assert.equal(t.assignedTo,'finance');assert.equal(t.status,'open');
 assert.throws(()=>executeApprovedTaskUpdate(s,a.id,{...scope,expectedRevision:a.revision}));
 assert.throws(()=>executeApprovedTaskUpdate(s,b.id,{...scope,expectedRevision:b.revision}));
 const c=change(s,t,'qa-update-task-key-0003','finance','completed');approve(s,c);
 pauseWork(s,true,scope);assert.throws(()=>executeApprovedTaskUpdate(s,c.id,{...scope,expectedRevision:c.revision}));
 pauseWork(s,false,scope);assert.throws(()=>executeApprovedTaskUpdate(s,c.id,{...scope,now:now+3600001,expectedRevision:c.revision}));
 executeApprovedTaskUpdate(s,c.id,{...scope,expectedRevision:c.revision});
 assert.equal(t.status,'completed');assert.equal(t.completion.kind,'owner-approved-administrative-evidence');
});
test('workspace operation claims only exact owner-approved job and records receipt before completion',async()=>{
 const s=initialWorkState();let executed=0,receipts=0;
 const ledger={read:async()=>s,transact:async fn=>fn(s)};
 const j=proposeWork(s,{operation:'create_workspace_document',system:'workspace',summary:'Create synthetic QA document',idempotencyKey:'qa-workspace-create-0001',payload:{title:'QA document'}},scope);
 const opts={ledger,client:{execute:async job=>{executed++;assert.equal(job.id,j.id);return {documentId:'qa-doc'}}},enabled:()=>true,organizationId:org,jobId:j.id,now:()=>now,storeReceipt:async()=>{receipts++}};
 assert.equal((await runWorkspaceOnce(opts)).status,'idle');assert.equal(executed,0);
 approve(s,j);assert.equal((await runWorkspaceOnce({...opts,organizationId:'foreign-org'})).status,'idle');
 assert.equal((await runWorkspaceOnce(opts)).status,'succeeded');assert.equal(executed,1);assert.equal(receipts,1);
 assert.equal((await runWorkspaceOnce(opts)).status,'idle');assert.equal(executed,1);
});
