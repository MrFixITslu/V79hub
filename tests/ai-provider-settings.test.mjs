import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createProviderSettingsStore, effectiveProviderStatus, createProviderSettingsHandlers} from '../server/ai-provider-settings.mjs';
const runtime={modelProvider:'ollama',modelWarmState:'ready',model:'qwen2.5:1.5b'};
const defaults={revision:0,preferredCloudProvider:'chatgpt',requestedLocalModel:'qwen2.5:1.5b'};
test('cloud preferences never enable execution or charges; unavailable local defers',()=>{
 for(const preferredCloudProvider of ['chatgpt','openai','gemini','claude','local']){
  const s=effectiveProviderStatus({...defaults,preferredCloudProvider},runtime);
  assert.equal(s.effectiveProvider,'ollama');assert.equal(s.cloudExecutionEnabled,false);assert.equal(s.additionalBudgetXcdMinor,0);assert.equal(s.cloudFallbackForPrivate,false);
 }
 assert.equal(effectiveProviderStatus(defaults,null).effectiveProvider,'defer');
 assert.equal(effectiveProviderStatus(defaults,{...runtime,modelProvider:'openai'}).effectiveProvider,'defer');
 assert.equal(effectiveProviderStatus({...defaults,requestedLocalModel:'qwen2.5:3b'},runtime).modelChangeStatus,'verification-required');
});
test('settings persist atomically with strict fields, revision and private permissions',t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ai-settings-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const file=path.join(dir,'settings.json'),s=createProviderSettingsStore(file);
 assert.deepEqual(s.read(),defaults);
 for(const invalid of [{...defaults,apiKey:'synthetic'},{...defaults,preferredCloudProvider:'unknown'},{...defaults,requestedLocalModel:'qwen:cloud'},{...defaults,requestedLocalModel:'https://invalid.example'}])assert.throws(()=>s.save(invalid),/INVALID_SETTINGS/);
 const next=s.save({...defaults,preferredCloudProvider:'gemini'});
 assert.equal(next.revision,1);assert.equal(s.read().preferredCloudProvider,'gemini');assert.equal(fs.statSync(file).mode&0o777,0o600);
 assert.throws(()=>s.save(defaults),/SETTINGS_CONFLICT/);
 fs.writeFileSync(file,'invalid');assert.throws(()=>s.read(),/SETTINGS_UNAVAILABLE/);
});
test('owner MFA, recent verification, same origin and no subscriber access enforced',async()=>{
 let writes=0;
 const h=createProviderSettingsHandlers({settings:{read:()=>defaults,save:v=>{writes++;return {...v,revision:1};}},ownerContext:r=>r.owner&&r.user?.mfaVerified,sameOrigin:r=>r.origin===true,runtime:()=>runtime,now:()=>1000000});
 const res=()=>({code:200,setHeader(){},status(n){this.code=n;return this;},json(v){this.body=v;return this;}});
 const owner={owner:true,user:{mfaVerified:true,mfaVerifiedAt:999000},origin:true,body:defaults};
 for(const req of [{},{...owner,owner:false},{...owner,user:{mfaVerified:false,mfaVerifiedAt:999000}}]){const r=res();await h.get(req,r);assert.equal(r.code,403);await h.put(req,r);assert.equal(r.code,403);}
 for(const req of [{...owner,origin:false},{...owner,user:{mfaVerified:true,mfaVerifiedAt:0}},{...owner,user:{mfaVerified:true,mfaVerifiedAt:1000001}}]){const r=res();await h.put(req,r);assert.equal(r.code,403);}
 assert.equal(writes,0);const r=res();await h.put(owner,r);assert.equal(r.code,200);assert.equal(writes,1);assert.equal(r.body.cloudExecutionEnabled,false);
});
