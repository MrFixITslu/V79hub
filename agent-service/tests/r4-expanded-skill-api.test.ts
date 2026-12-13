import test from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { createServer } from "node:http";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
// @ts-expect-error Existing JavaScript security module has no TypeScript declarations.
import { totpCode } from "../../server/security-contract.mjs";

async function availableUrl() {
  const socket=createServer();
  await new Promise<void>(resolve=>socket.listen(0,"127.0.0.1",()=>resolve()));
  const address=socket.address();
  if (!address || typeof address==="string") throw new Error("No ephemeral TCP port");
  const origin="http://127.0.0.1:"+address.port;
  await new Promise(resolve=>socket.close(resolve));
  return origin;
}

test("expanded skill API through actual Hub and worker on synthetic localhost only", {timeout:110000}, async t=>{
  const dir=await mkdtemp(join(tmpdir(),"v79-real-agent-internal-only-"));
  const hubOrigin=await availableUrl();
  const agentOrigin=await availableUrl();
  const secret="SYNTHETIC-BUSINESS-AGENT-TOKEN-ONLY-NEVER-DEPLOY";
  const workerToken="SYNTHETIC-WORKFORCE-WORKER-TOKEN-ONLY-NEVER-DEPLOY";
  const workerTokenFile=join(dir,"synthetic-worker.token");
  await writeFile(workerTokenFile,workerToken,{mode:0o600});
  const base=resolve(process.cwd(),"..");
  const children: ChildProcess[]=[];
  t.after(async()=>{
    for(const child of children){
      if(child.exitCode===null){
        child.kill();
        await Promise.race([
          new Promise(resolve=>child.once("exit",resolve)),
          new Promise(resolve=>setTimeout(resolve,1500)),
        ]);
      }
    }
    await rm(dir,{recursive:true,force:true});
  });
  let seen:any=null;
  const model=createServer(async(req,res)=>{
    let body="";for await(const chunk of req)body+=chunk;
    res.setHeader("content-type","application/json");
    if(req.url==="/api/chat"){
      seen=JSON.parse(body);
      res.end(JSON.stringify({message:{content:JSON.stringify({steps:["Review restored documents against the acceptance evidence."],questions:[]})}}));
    }else res.end("{}");
  });
  await new Promise<void>(resolve=>model.listen(11434,"127.0.0.1",resolve));
  t.after(()=>{model.closeAllConnections();model.close();});
  const common={
    NODE_ENV:"production",
    V79_AGENT_API_TOKEN:secret,
    V79_HUB_ADMIN_EMAIL:"vision79slu@gmail.com",
    WIPAY_ENABLED:"0",
    V79_SENTINEL_HUB_SERVICE_ENABLED:"0",
    V79_SENTINEL_GRANT_ADMIN_ENABLED:"0",
    V79_SENTINEL_OWNER_MAPPING_ATTESTED:"0",
    V79_EXECUTIVE_MODEL_CYCLE_ENABLED:"0",
  };
  const forbiddenOrigin="http://127.0.0.1:9";
  // Hub has no live Tiquet, finance, market, POS, real accounts or remote URLs.
  const hub=spawn(process.execPath,["--import","tsx","server.ts"],{
    cwd:base,env:{
      ...process.env,...common,
      DATA_DIR:dir,PORT:new URL(hubOrigin).port,APP_URL:hubOrigin,
      V79_HUB_STORE_BACKEND:"json",
      V79_WORKFORCE_SKILL_MANAGER_ENABLED:"1",
      V79_WORKFORCE_SKILL_REGISTRY_KEY:"SYNTHETIC-SKILL-REGISTRY-TEST-ONLY-KEY",
      V79_HUB_ADMIN_PASSWORD:"synthetic-owner-password-123456789",
      V79_REQUIRE_ADMIN_MFA:"1",
      V79_HUB_SECURITY_KEY:"SYNTHETIC-LOCAL-SECURITY-KEY-LONG-ENOUGH",
      V79_WORKFORCE_AUDIT_KEY:"SYNTHETIC-WORKFORCE-AUDIT-KEY-LONG-ENOUGH",
      V79_WORKFORCE_TOKEN_FILE:workerTokenFile,
      V79_WORKFORCE_ACTIONS_ENABLED:"1",
      V79_PLATFORM_SHARED_SECRET:"SYNTHETIC-LOCAL-PLATFORM-KEY-LONG-ENOUGH",
      V79_AGENT_INTERNAL_URL:agentOrigin,
      POS_BASE_URL:forbiddenOrigin,FFPRO_INTERNAL_URL:forbiddenOrigin,
      TIQUET_INTERNAL_URL:forbiddenOrigin,MARKETING_INTERNAL_URL:forbiddenOrigin,
      ACADEMY_INTERNAL_URL:forbiddenOrigin,LASERTAG_INTERNAL_URL:forbiddenOrigin,
      WEBSITE_INTERNAL_URL:forbiddenOrigin,GAMES_INTERNAL_URL:forbiddenOrigin,
    },stdio:["ignore","pipe","pipe"],
  });
  children.push(hub);
  let hubOutput="";
  hub.stdout.on("data",d=>hubOutput=(hubOutput+d).slice(-900));
  hub.stderr.on("data",d=>hubOutput=(hubOutput+d).slice(-900));
  const agent=spawn(process.execPath,["--import","tsx","src/index.ts"],{
    cwd:process.cwd(),env:{
      ...process.env,...common,
      PORT:new URL(agentOrigin).port,
      V79_HUB_AGENT_SNAPSHOT_URL:hubOrigin+"/internal/agent/snapshot",
      V79_AGENT_MODEL_PROVIDER:"ollama",
      OLLAMA_OPENAI_BASE_URL:"http://127.0.0.1:11434/v1",
      OLLAMA_BASE_URL:"http://127.0.0.1:11434",
      OLLAMA_PREWARM_TIMEOUT_MS:"300",
    },stdio:["ignore","pipe","pipe"],
  });
  children.push(agent);
  let agentOutput="";
  agent.stdout.on("data",d=>agentOutput=(agentOutput+d).slice(-900));
  agent.stderr.on("data",d=>agentOutput=(agentOutput+d).slice(-900));
  const wait=async(origin:string,endpoint:string,child:ChildProcess,log:()=>string)=>{
    for(let i=0;i<250;i++){
      if(child.exitCode!==null)break;
      try {
        const r=await fetch(origin+endpoint,{signal:AbortSignal.timeout(700)});
        if(r.ok)return;
      }catch{}
      await new Promise(r=>setTimeout(r,125));
    }
    assert.fail("local synthetic service startup failed: "+log().slice(-650));
  };
  await Promise.all([
    wait(hubOrigin,"/api/health",hub,()=>hubOutput),
    wait(agentOrigin,"/health",agent,()=>agentOutput),
  ]);
  const call=(path:string,options:RequestInit={})=>fetch(hubOrigin+path,{
    redirect:"manual",signal:AbortSignal.timeout(25000),...options,
  });
  // Public recovery contact uses the approved support mailbox, not owner or billing.
  const recovery=await call("/api/auth/recovery-status");
  assert.equal(recovery.status,200);
  assert.equal((await recovery.json()).supportEmail,"support@v79sl.com");
  const login=await call("/api/auth/login",{
    method:"POST",headers:{"content-type":"application/json"},
    body:JSON.stringify({username:"admin",password:"synthetic-owner-password-123456789"}),
  });
  assert.equal(login.status,202);
  const challenge=await login.json();
  assert.equal(challenge.mfaRequired,true);
  const mfa=await call("/api/auth/mfa/complete-login",{
    method:"POST",headers:{"content-type":"application/json"},
    body:JSON.stringify({challengeId:challenge.challengeId,code:totpCode(challenge.secret)}),
  });
  assert.equal(mfa.status,200,await mfa.clone().text());
  const cookie=(mfa.headers.get("set-cookie")||"").split(";")[0];
  assert.match(cookie,/^v79_hub_session=/);
  const headers={cookie,origin:hubOrigin,"content-type":"application/json"};


  const skills="/api/agent/skills";
  const get=async(path:string)=>call(path,{headers});
  const post=async(path:string,body:unknown)=>call(path,{method:"POST",headers,body:JSON.stringify(body)});
  assert.equal((await call(skills)).status,401);
  const content=("General supplier catalogue notes.\n\n").repeat(1800)+"Verify restoration evidence against the document baseline.";
  const draft=await post(skills,{name:"Synthetic recovery acceptance",content});
  assert.equal(draft.status,201,await draft.clone().text());
  const x=(await draft.json()).skill;
  const fetched=await (await get(skills+"/"+x.id)).json();
  assert.equal(fetched.versions[0].content,content);
  const activation=await post(skills+"/"+x.id+"/activate",{version:1,workers:["technical-security"],expectedRevision:x.revision});
  assert.equal(activation.status,200,await activation.clone().text());
  const active=(await activation.json()).skill;
  const second=await post(skills,{name:"Synthetic additional review",content:"Review documented recovery risks and acceptance criteria."});
  assert.equal(second.status,201,await second.clone().text());
  const y=(await second.json()).skill;
  const secondActivation=await post(skills+"/"+y.id+"/activate",{version:1,workers:["technical-security"],expectedRevision:y.revision});
  assert.equal(secondActivation.status,200,await secondActivation.clone().text());
  const chat=await post("/api/agent/chat",{message:"technical-security: Recommend a restoration evidence and document baseline review."});
  assert.equal(chat.status,200,await chat.clone().text());
  const result=await chat.json();
  assert.equal(result.advisoryOutcome,"accepted",JSON.stringify(result));
  assert.equal(result.managedSkillVersionsApplied.length,2);
  assert.equal(result.managedSkillContextSupplied.length,2);
  assert.equal(result.managedSkillContextSupplied[0].scope,"selected-excerpt");
  assert.equal(result.managedSkillContextSupplied[0].documentSha256,fetched.versions[0].sha256);
  assert.match(seen.messages[0].content,/Verify restoration evidence against the document baseline/);
  assert.doesNotMatch(seen.messages[0].content,/General supplier catalogue notes/);
  assert.match(result.output,/No action has been performed/);
  assert.equal(seen.tools,undefined);
  assert.equal((await post(skills+"/"+x.id+"/pause",{expectedRevision:x.revision})).status,409);
  assert.equal((await post(skills+"/"+x.id+"/pause",{expectedRevision:active.revision})).status,200);
  const final=await (await get(skills+"/"+x.id)).json();
  assert.equal(final.versions[0].content,content);
  assert.equal(final.workers.length,0);
  console.log("AUTHENTICATED_EXPANDED_SKILL_API=PASS; TWO_SKILLS=PASS; NO_EXECUTION; SYNTHETIC_ONLY");
});
