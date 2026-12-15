import test from "node:test";
import assert from "node:assert/strict";
import {reviewSpecialistTask} from "../src/specialist-task-review.js";
import {chatRoleRoster} from "../src/chat-roles.js";
const context={userId:"synthetic-founder",email:"vision79slu@gmail.com",organizationId:"synthetic-org",organizationName:"Synthetic",ownerAgent:true,hubAdmin:true,allowedSystems:[]};
const snapshot=()=>({generatedAt:new Date().toISOString(),owner:{email:context.email,organizationId:context.organizationId},hubAdmin:{},business:{ffpro:{status:"ok",sourceReportedAt:new Date().toISOString(),metrics:{currentMonthIncome:100,currentMonthExpenses:20,currentMonthNet:80}}},platform:{},connections:{}});
const valid=JSON.stringify({steps:["Review the assigned task and identify gaps in the available evidence.","Prepare a short recommendation for the owner's review before any external changes."],questions:["What evidence would demonstrate the requested outcome?"]});
const fake=(raw:string,spy?:{body:any})=>(async(_url:any,req:any)=>{if(spy)spy.body=JSON.parse(req.body);return new Response(JSON.stringify({message:{content:raw}}));}) as typeof fetch;
const body=(role=chatRoleRoster().find(r=>r.id==="customer-service")!)=>({context,system:role.systems[0]||"tiquet",role:role.id,skillSha:role.skillSha,title:"Review the approved task scope",detail:"Prepare a bounded advisory review and identify missing evidence."});
for(const role of chatRoleRoster())test(role.id+(role.systems.length?" produces a scoped local draft":" denies application-evidence review without assigned systems"),async()=>{
 if(role.systems.length===0){
  let calls=0;
  await assert.rejects(reviewSpecialistTask(body(role),{readSnapshot:(async()=>{calls++;return snapshot();}) as any,fetchImpl:(async()=>{calls++;throw Error("Unexpected inference");}) as typeof fetch}),/SKILL_CHANGED/);
  assert.equal(calls,0);
  return;
 }
 const spy={body:null as any};const result=await reviewSpecialistTask(body(role),{readSnapshot:(async()=>snapshot()) as any,fetchImpl:fake(valid,spy)});
 assert.equal(result.roleId,role.id);assert.equal(result.skillSha,role.skillSha);assert.equal(result.ownerAccepted,false);assert.equal(result.mode,"read-only");assert.match(result.output,/DRAFT ADVICE/);
 assert.equal(spy.body.tools,undefined);assert.equal(spy.body.options.num_predict,256);assert.equal(spy.body.options.num_ctx,3072);assert.match(spy.body.messages[0].content,/read.only/i);assert.equal(spy.body.format.additionalProperties,false);assert.equal(spy.body.format.properties.steps.minItems,1);
});
test("untrusted roles, missing owner context, extra fields and modified skill pins fail before model invocation",async()=>{
 for(const change of [(x:any)=>x.role="shell",(x:any)=>x.context={...context,ownerAgent:false},(x:any)=>x.skillSha="a".repeat(40),(x:any)=>x.execute=true]){
  const input:any=body();change(input);let called=false;await assert.rejects(reviewSpecialistTask(input,{readSnapshot:(async()=>{called=true;return snapshot();}) as any,fetchImpl:fake(valid)}));assert.equal(called,false);
 }
});
test("unsafe model claims and model outages produce no deliverable",async()=>{
 for(const raw of ["I deployed the changes.",JSON.stringify({steps:["Consider disabling MFA before continuing."],questions:[]})])await assert.rejects(reviewSpecialistTask(body(),{readSnapshot:(async()=>snapshot()) as any,fetchImpl:fake(raw)}),/MODEL_REVIEW_UNAVAILABLE/);
 await assert.rejects(reviewSpecialistTask(body(),{readSnapshot:(async()=>snapshot()) as any,fetchImpl:(async()=>{throw Error("offline")}) as typeof fetch}),/MODEL_REVIEW_UNAVAILABLE/);
});

test("dedicated local review model is reported accurately without changing other chat defaults",async()=>{
 const spy={body:null as any};const result=await reviewSpecialistTask(body(),{readSnapshot:(async()=>snapshot()) as any,fetchImpl:fake(valid,spy),env:{V79_SPECIALIST_REVIEW_MODEL:"qwen2.5:3b"}});
 assert.equal(spy.body.model,"qwen2.5:3b");assert.equal(result.model,"qwen2.5:3b");
});

test("task-specific evidence excludes unrelated application observations",async()=>{
 const spy={body:null as any},stamp=new Date().toISOString();
 const data={...snapshot(),business:{marketing:{status:"ok",sourceReportedAt:stamp,metrics:{posts:2,scheduledPosts:2,publishedPosts:1,campaigns:2,activeCampaigns:1,customers:4,repeatCustomers:1,connectedSocialAccounts:2,aiCreditsRemaining:2}},academy:{status:"ok",sourceReportedAt:stamp,metrics:{publishedCourses:4,enrolledCourses:2,totalLessons:40}},ffpro:{status:"ok",sourceReportedAt:stamp,metrics:{currentMonthIncome:100,currentMonthExpenses:20,currentMonthNet:80}},tiquet:{status:"ok",sourceReportedAt:stamp,metrics:{clients:2,jobs:3,teamMembers:4,unreadNotifications:0,jobValueTotal:10}}}};
 const result=await reviewSpecialistTask({...body(),system:"tiquet"},{readSnapshot:(async()=>data) as any,fetchImpl:fake(valid,spy)});
 const request=JSON.parse(spy.body.messages[1].content);assert.equal(request.task.system,"tiquet");
 assert.ok(request.verifiedFacts.length>0,"App filtering must happen before the global candidate limit");assert.ok(request.verifiedFacts.every((x:any)=>x.system==="tiquet"));assert.ok(!result.output.includes("active campaigns"));
});

test("role-specific scope rejects unauthorized application and wrong skill revision before snapshot or model",async()=>{
 const role=chatRoleRoster().find(r=>r.id==="sales")!;
 let calls=0;
 for(const input of [{...body(role),system:"tiquet"},{...body(role),skillSha:"a".repeat(40)}]){
  await assert.rejects(reviewSpecialistTask(input,{readSnapshot:(async()=>{calls++;return snapshot();}) as any,fetchImpl:(async()=>{calls++;throw Error("Unexpected inference");}) as typeof fetch}),/SKILL_CHANGED/);
 }
 assert.equal(calls,0);
});
