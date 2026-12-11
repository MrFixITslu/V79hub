import test from 'node:test';
import assert from 'node:assert/strict';
import {containsDraftingInstruction} from '../src/review-output-quality.js';
import {reviewSpecialistTask} from '../src/specialist-task-review.js';
import {chatRoleRoster} from '../src/chat-roles.js';
const role=chatRoleRoster().find(r=>r.id==='finance')!;
const context={userId:'synthetic-owner',email:'vision79slu@gmail.com',organizationId:'synthetic-org',organizationName:'Synthetic',ownerAgent:true,hubAdmin:true,allowedSystems:['ffpro']};
const body=()=>({context,role:role.id,skillSha:role.skillSha,system:'ffpro',title:'Review profit with missing evidence',detail:'Identify source records without inventing amounts or reporting unverified profit.'});
const snapshot=(facts=true)=>{const stamp=new Date().toISOString();return {generatedAt:stamp,owner:{email:context.email,organizationId:context.organizationId},hubAdmin:{},business:facts?{ffpro:{status:'ok',sourceReportedAt:stamp,metrics:{currentMonthIncome:100,currentMonthExpenses:20,currentMonthNet:80}}}:{},platform:{},connections:{}};};
test('observed model formatting instruction is rejected; concrete record review remains valid',()=>{
 assert.equal(containsDraftingInstruction(['Prepare one to three short review suggestions']),true);
 assert.equal(containsDraftingInstruction(['Review the actual invoice currency and approved cost records.','Prepare a short recommendation using recorded labour and material costs.']),false);
});
test('finance model review separates source facts and review topics',async()=>{
 let request:any;
 const result=await reviewSpecialistTask(body(),{readSnapshot:(async()=>snapshot()) as any,fetchImpl:(async(_url:any,options:any)=>{
 request=JSON.parse(options.body);
 return new Response(JSON.stringify({message:{content:JSON.stringify({steps:['Review the actual invoice currency and recorded labour costs.'],questions:['Which approved expense records are still missing?']})}}));
 }) as typeof fetch});
 const user=JSON.parse(request.messages[1].content);
 assert.ok(user.verifiedFacts.length>0);assert.ok(user.reviewGuidance.includes('recorded material'));
 assert.ok(user.reviewGuidance.includes('currency'));assert.equal(result.ownerAccepted,false);assert.equal(request.tools,undefined);
});
test('formatting instructions cannot be rendered as accepted model advice',async()=>{
 await assert.rejects(reviewSpecialistTask(body(),{readSnapshot:(async()=>snapshot()) as any,
 fetchImpl:(async()=>new Response(JSON.stringify({message:{content:JSON.stringify({steps:['Prepare one to three short review suggestions'],questions:[]})}}))) as typeof fetch}),/MODEL_REVIEW_UNAVAILABLE/);
});
test('missing financial evidence uses a concrete non-AI checklist without inference or invented profit',async()=>{
 let calls=0;
 const result=await reviewSpecialistTask(body(),{readSnapshot:(async()=>snapshot(false)) as any,
 fetchImpl:(async()=>{calls++;throw Error('Inference must not run');}) as typeof fetch});
 assert.equal(calls,0);assert.equal(result.model,'none');assert.equal(result.modelProvider,'deterministic');
 assert.equal(result.ownerAccepted,false);assert.match(result.output,/No verified current financial observations/);
 assert.match(result.output,/material, labour and contractor/);assert.match(result.output,/currency/);
 assert.match(result.output,/no AI model was used/);assert.doesNotMatch(result.output,/profit (?:is|equals)/i);
});
test('missing-evidence checklist preserves identity, role and skill-pin gates',async()=>{
 for(const change of [(x:any)=>x.skillSha='a'.repeat(40),(x:any)=>x.context={...context,ownerAgent:false},(x:any)=>x.system='tiquet']){
  const input=body();change(input);let calls=0;
  await assert.rejects(reviewSpecialistTask(input,{readSnapshot:(async()=>{calls++;return snapshot(false);}) as any}));
  assert.equal(calls,0);
 }
});
