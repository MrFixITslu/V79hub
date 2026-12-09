import test from 'node:test';
import assert from 'node:assert/strict';
import {validateWorkspacePayload,workspaceClient} from '../server/workforce-workspace.mjs';
test('bounded document operations only',()=>{
 assert.deepEqual(validateWorkspacePayload('create_workspace_document','workspace',{title:'QA document'}),{title:'QA document'});
 for(const op of ['send_email','share_document','delete_document'])assert.throws(()=>validateWorkspacePayload(op,'workspace',{title:'QA'}));
 assert.throws(()=>validateWorkspacePayload('replace_workspace_text','workspace',{documentId:'../../other',find:'a',replace:'b',revisionId:'x'}));
});
test('document outside approved root is rejected before reading content',async()=>{
 let calls=0;
 const client=workspaceClient({rootId:'qa-root',ownerEmail:'qa@example.invalid',getAccessToken:async()=>'synthetic-token',fetchImpl:async(url)=>{calls++;return {ok:true,json:async()=>String(url).includes('/about?')?{user:{emailAddress:'qa@example.invalid'}}:{id:'qa-doc',mimeType:'application/vnd.google-apps.document',parents:['other']}}}});
 await assert.rejects(client.readDocument('qa-doc'));assert.equal(calls,2);
});
