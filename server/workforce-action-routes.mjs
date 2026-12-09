import {specialistSystems} from './workforce-specialist-scopes.mjs';
import {REVIEW_OPERATION, REVIEW_WORKER, REVIEW_ROLES, publicReviewTask, verifiedReviewTask, finishSpecialistReview, acceptSpecialistReview, reconcileSpecialistReview} from "./workforce-specialist-delivery.mjs";
import {builtinSkillCatalog} from "./workforce-builtins.mjs";
import express from "express";
import { timingSafeEqual } from "node:crypto";
import { GOOGLE_OPERATIONS } from './workforce-google.mjs';
import {WORKSPACE_OPERATIONS} from './workforce-workspace.mjs';
import { WORK_OPERATIONS, WORK_SYSTEMS, proposeWork, decideWork, cancelWork, claimWork,
  finishWork, createApprovedWorkItem, executeApprovedTaskUpdate, administrativeTaskDigest, pauseWork, publicWorkJob } from "./workforce-actions.mjs";

const exact = (body, fields) => body && typeof body === "object" && !Array.isArray(body) &&
  Object.keys(body).sort().join(",") === fields.slice().sort().join(",");
export function workforceActionRouters({ ledger, enabled, ownerContext, sameOrigin, workerToken,
  ownerOrganizationId, ownerReady, googleEnabled = () => false, workspaceEnabled = () => false, specialistEnabled = () => false, knowledgeReferences = async(_actor,_tasks)=>/** @type {any[]} */ ([]), now = Date.now }) {
  const owner = express.Router(), worker = express.Router();
  const wrap = fn => async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    try { return await fn(req, res); }
    catch (e) {
      if(e?.code==="REVIEW_MFA_REQUIRED")return res.status(403).json({code:"FRESH_MFA_REQUIRED",error:"Refresh owner MFA verification to approve this exact review."});
      if(e?.message==="Action revision conflict")return res.status(409).json({code:"ACTION_CHANGED",error:"This action changed since it was displayed. Refresh status and review its current state."});
      if(e?.message==="Work item requires current approval")return res.status(409).json({code:"CURRENT_APPROVAL_REQUIRED",error:"This action needs a current unused approval. Refresh status; an expired or completed action cannot be executed again."});
      if(e?.message==="Action cannot be approved")return res.status(409).json({code:"APPROVAL_STATE_CHANGED",error:"The action is no longer awaiting this decision. Refresh status and review the current scope."});
      if(["EACCES","EROFS","ENOSPC","ECONNREFUSED","57P01","53300"].includes(e?.code))return res.status(503).json({code:"STORAGE_UNAVAILABLE",error:"Action storage is temporarily unavailable. No success is confirmed; check status before retrying."});
      return res.status(409).json({code:"ACTION_NOT_COMPLETED",error:"This action was not completed. Refresh its current status before retrying."});
    }
  };
  owner.use((req, res, next) => {
    const context = ownerContext(req);
    if (!context) return res.status(403).json({ error: "MFA-verified founder required" });
    req.workOwner = context;
    if (req.method !== "GET") {
      if (!enabled()) return res.status(503).json({ error: "Approved actions are disabled" });
      if (!sameOrigin(req)) return res.status(403).json({ error: "Same-origin request required" });
      const at = req.user?.mfaVerifiedAt;
      if (!Number.isFinite(at) || now() - at < 0) return res.status(403).json({ error: "MFA-verified owner session required" });
    }
    if (!ledger) return res.status(503).json({ error: "Workforce ledger key is not configured" });
    next();
  });
  owner.get("/", wrap(async (req, res) => {
    const state = await ledger.read(), org = req.workOwner.organizationId;
    const reviewTasks=[];
    if(!state.paused&&specialistEnabled()){
     for(const j of state.jobs.filter(j=>j.organizationId===org&&j.operation===REVIEW_OPERATION&&["pending","approved","running"].includes(j.status)).slice(-20)){
      try{const t=verifiedReviewTask(state,j.payload,org);reviewTasks.push({jobId:j.id,taskId:t.id,taskDigest:j.payload.taskDigest,role:j.payload.specialist,title:t.title});}catch{}
     }
    }
    let knowledge=null;try{knowledge=await knowledgeReferences(req.workOwner,reviewTasks);}catch{}
    return res.json({ knowledgeReferences:knowledge,mode: "owner-approved-actions", enabled: enabled(), paused: state.paused,
      specialistReviewsEnabled: specialistEnabled(), specialists: builtinSkillCatalog().map(({id,name,skillSha})=>({id,name,skillSha,systems:specialistSystems(id)})),
      operations: WORK_OPERATIONS.filter(op=>(specialistEnabled() || op!==REVIEW_OPERATION) && (googleEnabled() || !GOOGLE_OPERATIONS.includes(op)) && (workspaceEnabled() || !WORKSPACE_OPERATIONS.includes(op))),
      systems: WORK_SYSTEMS.filter(system=>(googleEnabled() || !['gmail','calendar'].includes(system)) && (workspaceEnabled() || system!=='workspace')),
      jobs: state.jobs.filter(j => j.organizationId === org).slice(-200).reverse().map(publicWorkJob),
      tasks: state.tasks.filter(j => j.organizationId === org).slice(-200).reverse().map(t=>({...publicReviewTask(t),administrativeTaskDigest:administrativeTaskDigest(t)})) });
  }));
  owner.post("/", wrap(async (req, res) => {
    if(req.body?.operation===REVIEW_OPERATION&&!specialistEnabled())return res.status(503).json({error:"Specialist reviews disabled"});
    if (GOOGLE_OPERATIONS.includes(req.body?.operation) && !googleEnabled()) return res.status(503).json({ error: "Google workforce integration is disabled" });
    if(WORKSPACE_OPERATIONS.includes(req.body?.operation)&&!workspaceEnabled())return res.status(503).json({error:"Workspace integration disabled"});
    const job = await ledger.transact(s => proposeWork(s, req.body, {
      organizationId: req.workOwner.organizationId, actor: req.workOwner.userId, now: now() }));
    return res.status(201).json({ job: publicWorkJob(job) });
  }));
  owner.post("/pause", wrap(async (req, res) => {
    if (!exact(req.body, ["paused"])) return res.status(400).json({ error: "Invalid pause request" });
    await ledger.transact(s => pauseWork(s, req.body.paused, { actor: req.workOwner.userId, now: now() }));
    return res.json({ paused: req.body.paused });
  }));
  owner.post("/:id/decision", wrap(async (req, res) => {
    if (!exact(req.body, ["decision", "expectedRevision", "digest"])) return res.status(400).json({ error: "Invalid action decision" });
    const job = await ledger.transact(s => {
      const existing = s.jobs.find(j=>j.id===req.params.id && j.organizationId===req.workOwner.organizationId);
      if(existing?.operation===REVIEW_OPERATION && req.body.decision==='approve') {
        if(!specialistEnabled() || now()-req.user.mfaVerifiedAt>300000)throw Object.assign(Error("Fresh owner MFA required"),{code:"REVIEW_MFA_REQUIRED"});
        verifiedReviewTask(s,existing.payload,req.workOwner.organizationId);
      }
      if (req.body.decision === 'approve' && GOOGLE_OPERATIONS.includes(existing?.operation) && !googleEnabled()) throw new Error('Google integration disabled');
      if(req.body.decision==='approve'&&WORKSPACE_OPERATIONS.includes(existing?.operation)&&!workspaceEnabled())throw Error('Workspace integration disabled');
      return decideWork(s, req.params.id, req.body.decision, {
      organizationId: req.workOwner.organizationId, actor: req.workOwner.userId,
      expectedRevision: req.body.expectedRevision, digest: req.body.digest, now: now() });
    });
    return res.json({ job: publicWorkJob(job) });
  }));
  owner.post("/:id/cancel", wrap(async (req, res) => {
    if (!exact(req.body, ["expectedRevision"])) return res.status(400).json({ error: "Invalid cancellation" });
    const job = await ledger.transact(s => cancelWork(s, req.params.id, {
      organizationId: req.workOwner.organizationId, actor: req.workOwner.userId,
      expectedRevision: req.body.expectedRevision, now: now() }));
    return res.json({ job: publicWorkJob(job) });
  }));
  owner.post("/:id/execute", wrap(async (req, res) => {
    if (!exact(req.body, ["expectedRevision"])) return res.status(400).json({ error: "Invalid execution request" });
    const job = await ledger.transact(s => {
      const j=s.jobs.find(x=>x.id===req.params.id&&x.organizationId===req.workOwner.organizationId);
      const execute=j?.operation==="update_work_item"?executeApprovedTaskUpdate:createApprovedWorkItem;
      return execute(s, req.params.id, {
      organizationId: req.workOwner.organizationId, actor: req.workOwner.userId,
      expectedRevision: req.body.expectedRevision, now: now() });});
    return res.json({ job: publicWorkJob(job) });
  }));
  owner.post("/:id/reconcile-review",wrap(async(req,res)=>{
    if(!specialistEnabled()||!exact(req.body,["expectedRevision","digest"])||
      now()-req.user.mfaVerifiedAt>300000)return res.status(403).json({error:"Fresh owner MFA required"});
    const job=await ledger.transact(s=>reconcileSpecialistReview(s,req.params.id,{
      ...req.body,organizationId:req.workOwner.organizationId,actor:req.workOwner.userId,now:now()}));
    return res.json({job:publicWorkJob(job)});
  }));
  owner.post("/:id/accept-review",wrap(async(req,res)=>{
    if(!specialistEnabled()||!exact(req.body,["expectedRevision","digest","outputSha256"])||
      now()-req.user.mfaVerifiedAt>300000)return res.status(403).json({error:"Fresh owner MFA and exact review result required"});
    const job=await ledger.transact(s=>acceptSpecialistReview(s,req.params.id,{
      ...req.body,organizationId:req.workOwner.organizationId,actor:req.workOwner.userId,now:now()}));
    return res.json({job:publicWorkJob(job)});
  }));
  worker.use((req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    if (!enabled() || !ledger || !ownerReady()) return res.status(503).json({ error: "Worker execution unavailable" });
    // Separate credential: the existing read-only agent token cannot claim jobs.
    const expected = String(workerToken() || ""), supplied = String(req.get("x-v79-workforce-token") || "");
    if (req.get("origin") || req.get("cookie") || expected.length < 32 ||
        Buffer.byteLength(expected) !== Buffer.byteLength(supplied) ||
        !timingSafeEqual(Buffer.from(expected), Buffer.from(supplied))) return res.status(403).json({ error: "Trusted worker required" });
    next();
  });
  worker.post("/propose", wrap(async (req, res) => {
    if (req.body?.operation===REVIEW_OPERATION || GOOGLE_OPERATIONS.includes(req.body?.operation) || WORKSPACE_OPERATIONS.includes(req.body?.operation)) return res.status(403).json({ error: "Google proposals require the owner session" });
    const job = await ledger.transact(s => proposeWork(s, req.body, {
      organizationId: ownerOrganizationId(), actor: "coo-worker", now: now() }));
    return res.status(201).json({ job: publicWorkJob(job) });
  }));
  worker.get("/work-items", wrap(async (_req, res) => {
    const state = await ledger.read();
    return res.json({ tasks: state.tasks.filter(t => t.organizationId === ownerOrganizationId()).slice(-200) });
  }));
  worker.post("/execute-work-item", wrap(async (req, res) => {
    if (!exact(req.body, [])) return res.status(400).json({ error: "No worker-supplied task payload accepted" });
    const job = await ledger.transact(s => {
      if (s.paused) return null;
      const j = s.jobs.find(j => j.organizationId === ownerOrganizationId() && j.operation === "create_work_item" &&
        j.status === "approved" && Date.parse(j.approval?.expiresAt) > now());
      if (!j) return null;
      return createApprovedWorkItem(s, j.id, { organizationId: ownerOrganizationId(), actor: "coo-worker",
        expectedRevision: j.revision, now: now() });
    });
    return res.json({ job: job ? publicWorkJob(job) : null });
  }));
  worker.post("/claim-specialist-review",wrap(async(req,res)=>{
    if(!specialistEnabled())return res.status(503).json({error:"Specialist reviews disabled"});
    if(!exact(req.body,[]))return res.status(400).json({error:"No worker-selected scope accepted"});
    const claimed=await ledger.transact(s=>{
      if(s.jobs.some(j=>j.organizationId===ownerOrganizationId()&&j.operation===REVIEW_OPERATION&&["running","uncertain"].includes(j.status)))return null;
      const job=claimWork(s,{organizationId:ownerOrganizationId(),worker:REVIEW_WORKER,
        operations:[REVIEW_OPERATION],systems:WORK_SYSTEMS,now:now()});
      if(!job)return null;
      const task=verifiedReviewTask(s,job.payload,ownerOrganizationId());
      return {job,task:{id:task.id,title:task.title,detail:task.detail,system:task.system}};
    });
    return res.json(claimed||{job:null});
  }));
  worker.post("/:id/specialist-receipt",wrap(async(req,res)=>{
    const job=await ledger.transact(s=>finishSpecialistReview(s,req.params.id,req.body,{
      organizationId:ownerOrganizationId(),now:now()}));
    return res.json({job:publicWorkJob(job)});
  }));
  worker.post("/claim", wrap(async (req, res) => {
    if (!exact(req.body, ["worker", "operations", "systems"]) ||
        req.body.worker !== "v79-release-worker" ||
        !Array.isArray(req.body.operations) || !req.body.operations.every(x => ["validate_release", "deploy_release", "rollback_release"].includes(x)) ||
        !Array.isArray(req.body.systems) || !req.body.systems.every(x => WORK_SYSTEMS.includes(x) && !["workspace","gmail","calendar"].includes(x))) return res.status(400).json({ error: "Invalid worker scope" });
    const job = await ledger.transact(s => claimWork(s, { ...req.body, organizationId: ownerOrganizationId(), now: now() }));
    return res.json({ job });
  }));
  worker.get("/:id/authorization", wrap(async (req, res) => {
    const state = await ledger.read();
    const job = state.jobs.find(j => j.id === req.params.id && j.organizationId === ownerOrganizationId());
    const authorized = !state.paused && job?.status === "running" && job.claim?.worker === "v79-release-worker" &&
      job.claim.token === req.get("x-v79-workforce-claim") && Date.parse(job.approval?.expiresAt) > now();
    return res.status(authorized ? 200 : 403).json({ authorized });
  }));
  worker.post("/:id/receipt", wrap(async (req, res) => {
    const job = await ledger.transact(s => finishWork(s, req.params.id, req.body, {
      organizationId: ownerOrganizationId(), worker: "v79-release-worker", now: now() }));
    return res.json({ job: publicWorkJob(job) });
  }));
  return { owner, worker };
}

