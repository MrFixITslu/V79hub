import { assertInspectableRequest } from "./classified-model-transport.js";
import {specialistIntegrationReport} from './specialist-integrations.js';
import {reviewSpecialistTask} from "./specialist-task-review.js";
import "dotenv/config";
import express from "express";
import fs from "node:fs";
import { BUSINESS_SYSTEMS } from "./business.js";
import { checkApproval, type ActionRisk } from "./policy.js";
import { isValidOwnerContext, type AgentContext } from "./context.js";
import { agentModelRuntime } from "./model-runtime.js";
import { readBusinessSnapshot,readReviewKnowledge } from "./tools.js";
import { compactOwnerSnapshot, deterministicFactAnswer, formatPriorityBrief, isPriorityBriefRequest } from "./grounding.js";
import { prewarmOllamaOwnerAssistant } from "./ollama-native.js";
import { buildEvidenceLedger, compactFromEvidence } from "./evidence.js";
import { buildInvestigationBrief } from "./investigations.js";
import { getWorkforceSpecialist } from "./workforce.js";
import { routeWorkforceRequest, specialistInstructions, workforceRoster } from "./workforce.js";
import { executiveWorkforceStructure } from "./executive-workforce.js";
import { prepareExecutiveHandoff } from "./executive-handoff.js";
import { runReadOnlyExecutiveCycle } from "./executive-cycle.js";
import { createLocalExecutiveSelector } from "./ollama-executive.js";
import { generateDevelopmentReview, InvalidDevelopmentOrder } from "./development-worker.js";
import { createLocalDevelopmentProposer } from "./ollama-development.js";

import { runEvidenceBoundOwnerAssistant } from "./evidence-answer.js";

import { resolveChatRole, chatRoleRoster } from "./chat-roles.js";
import { verifyManagedSkills, managedSkillGuidance } from "./managed-skills.js";
import { runSkillAdvisoryDraft } from "./skill-advisory.js";

const app = express();
const port = Number(process.env.PORT || 3055);
const tokenFile = process.env.V79_AGENT_TOKEN_FILE || "/run/secrets/v79-agent-token";
let modelWarmState: "pending" | "ready" | "failed" | "not_applicable" = agentModelRuntime.provider === "ollama" ? "pending" : "not_applicable";
function readApiToken() {
  const direct = String(process.env.V79_AGENT_API_TOKEN || "").trim();
  if (direct) return direct;
  try { return fs.readFileSync(tokenFile, "utf8").trim(); } catch { return ""; }
}

app.disable("x-powered-by");
app.use(express.json({ limit: "128kb" }));

app.get("/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "v79-business-agent",
    mode: "read-only",
    systemsKnown: BUSINESS_SYSTEMS.length,
    modelProvider: agentModelRuntime.provider,
    model: agentModelRuntime.model,
    modelWarmState,
  });
});
app.use("/api", (req, res, next) => {
  const apiToken = readApiToken();
  if (!apiToken) {
    if (process.env.NODE_ENV === "production") {
      return res.status(503).json({ error: "Owner Assistant internal token is not configured." });
    }
    return next();
  }
  if (req.header("x-v79-agent-token") !== apiToken) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  next();
});

// Inspect model-bearing requests before any specialist loads additional evidence.
app.use("/api", (req, res, next) => {
  if (req.method === "POST" && ["/agent/chat","/agent/executive-preview","/agent/development-proposal","/agent/task-review"].includes(req.path)) {
    try { assertInspectableRequest(req.body); }
    catch { return res.status(422).json({ error: "Input cannot be processed by an AI model under the information classification policy." }); }
  }
  next();
});

app.get("/api/agent/specialists", (_req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.json({ mode: "read-only", specialists: workforceRoster(), chatRoles: agentModelRuntime.provider === "ollama" ? chatRoleRoster() : [] });
});

// G1 only: role mapping metadata. No write tools or policy bypass.
app.get("/api/agent/executive-structure", (_req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.json(executiveWorkforceStructure());
});

app.get("/api/agent/capabilities", (_req, res) => {
  res.json({
    mode: "read-only",
    ownerOnly: true,
    modelProvider: agentModelRuntime.provider,
    model: agentModelRuntime.model,
    routing: agentModelRuntime.provider === "ollama" ? "canonical-role-with-legacy-evidence-scope" : "deterministic-specialist",
    privacyPolicy: { privateWorker: "local-only", unknownClassification: "local-only", cloudFallback: false, publicCloudWorker: "not-enabled", sharedClassificationSkill: "information-classification", policyVersion: "1.0.0", cloudExecution: "disabled", specialistDuplication: false },
    specialists: workforceRoster(),
    chatRoles: agentModelRuntime.provider === "ollama" ? chatRoleRoster() : [],
    can: [
      "answer business questions",
      "route work to specialist agents",
      "check permitted application health",
      "prepare drafts and recommendations",
      "explain whether an action needs owner approval",
    ],
    cannotYet: [
      "send email",
      "change bookings",
      "charge or refund customers",
      "change production data",
      "deploy code",
      "change security settings",
    ],
  });
});
app.post("/api/policy/check", (req, res) => {
  const risk = String(req.body?.risk || "") as ActionRisk;
  const valid: ActionRisk[] = [
    "read",
    "draft",
    "external_communication",
    "booking_change",
    "financial",
    "deployment",
    "security",
  ];
  if (!valid.includes(risk)) {
    return res.status(400).json({ error: "Unknown risk category." });
  }
  return res.json(checkApproval(risk));
});

app.post('/api/agent/specialist-integrations',async(req,res)=>{
 res.setHeader('Cache-Control','no-store');
 if(req.get('origin')||req.get('cookie')||!req.body||Object.keys(req.body).join(',')!=='context'||!isValidOwnerContext(req.body.context||{}))return res.status(403).json({error:'Trusted owner context required'});
 try{return res.json(specialistIntegrationReport(await readBusinessSnapshot(req.body.context),req.body.context));}
 catch{return res.status(502).json({error:'Verified specialist integration evidence is unavailable'});}
});

app.post("/api/agent/evidence", async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const context = req.body?.context as AgentContext | undefined;
  if (!context || !isValidOwnerContext(context)) {
    return res.status(403).json({ error: "Vision79 Owner Assistant access required." });
  }
  const id = String(req.body?.specialistId || "").trim();
  if (!workforceRoster().some(person => person.id === id)) {
    return res.status(400).json({ error: "Unknown specialist." });
  }
  try {
    const snapshot = await readBusinessSnapshot(context);
    const ledger = buildEvidenceLedger(snapshot, getWorkforceSpecialist(id as ReturnType<typeof workforceRoster>[number]["id"]));
    return res.json(ledger);
  } catch (error) {
    console.error("agent evidence read failed", error instanceof Error ? error.name : "error");
    return res.status(502).json({ error: "Evidence from V79 Hub is unavailable." });
  }
});

app.post("/api/agent/investigate", async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const context = req.body?.context as AgentContext | undefined;
  if (!context || !isValidOwnerContext(context)) {
    return res.status(403).json({ error: "Vision79 Owner Assistant access required." });
  }
  const id = String(req.body?.specialistId || "").trim();
  if (!workforceRoster().some(person => person.id === id)) {
    return res.status(400).json({ error: "Unknown specialist." });
  }
  try {
    const snapshot = await readBusinessSnapshot(context);
    const ledger = buildEvidenceLedger(snapshot, getWorkforceSpecialist(id as ReturnType<typeof workforceRoster>[number]["id"]));
    return res.json(buildInvestigationBrief(ledger));
  } catch (error) {
    console.error("agent investigation read failed", error instanceof Error ? error.name : "error");
    return res.status(502).json({ error: "Investigation data is unavailable." });
  }
});

// G1 COO -> CEO briefing. Uses the SAME token guard and verified owner snapshot
// as the existing read-only evidence APIs. Never dispatches an action.
app.post("/api/agent/executive-handoff", async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const context = req.body?.context as AgentContext | undefined;
  if (!context || !isValidOwnerContext(context)) {
    return res.status(403).json({ error: "Vision79 Owner Assistant access required." });
  }
  try {
    const snapshot = await readBusinessSnapshot(context);
    const evidence = buildEvidenceLedger(snapshot, getWorkforceSpecialist("owner"));
    return res.json(prepareExecutiveHandoff(evidence));
  } catch (error) {
    console.error("executive handoff read failed", error instanceof Error ? error.name : "error");
    return res.status(502).json({ error: "Verified V79 executive evidence is unavailable." });
  }
});

// Opt-in G1.1 model-assisted preview. OFF by default. No scheduler or writes.
// Two constrained local Ollama calls re-order existing signed evidence only.
app.post("/api/agent/executive-preview", async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (process.env.V79_EXECUTIVE_MODEL_CYCLE_ENABLED !== "1" ||
      agentModelRuntime.provider !== "ollama") {
    return res.status(404).json({ error: "Executive model preview is disabled." });
  }
  const context = req.body?.context as AgentContext | undefined;
  if (!context || !isValidOwnerContext(context)) {
    return res.status(403).json({ error: "Vision79 Owner Assistant access required." });
  }
  try {
    const snapshot = await readBusinessSnapshot(context);
    const evidence = buildEvidenceLedger(snapshot, getWorkforceSpecialist("owner"));
    const preview = await runReadOnlyExecutiveCycle(evidence, createLocalExecutiveSelector());
    return res.json(preview);
  } catch (error) {
    console.error("executive preview read failed", error instanceof Error ? error.name : "error");
    return res.status(502).json({ error: "Verified V79 executive preview is unavailable." });
  }
});

// G1 supervised draft-only developer. OFF by default and local Ollama only.
// A draft is NOT an applied patch, verified source or permission to deploy.
let developmentProposalInFlight = false;
app.post("/api/agent/development-proposal", async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (process.env.V79_DEVELOPMENT_PROPOSALS_ENABLED !== "1" ||
      agentModelRuntime.provider !== "ollama") {
    return res.status(404).json({ error: "Development proposals are disabled." });
  }
  const context = req.body?.context as AgentContext | undefined;
  if (!context || !isValidOwnerContext(context)) {
    return res.status(403).json({ error: "Vision79 Owner Assistant access required." });
  }
  if (developmentProposalInFlight) {
    return res.status(429).json({ error: "Development worker is already processing a draft." });
  }
  developmentProposalInFlight = true;
  try {
    const result = await generateDevelopmentReview(
      req.body?.workOrder, createLocalDevelopmentProposer(),
    );
    return res.json(result);
  } catch (error) {
    if (error instanceof InvalidDevelopmentOrder) {
      return res.status(400).json({ error: error.message });
    }
    console.error("development proposal failed", error instanceof Error ? error.name : "error");
    return res.status(502).json({ error: "Development draft unavailable or rejected." });
  } finally {
    developmentProposalInFlight = false;
  }
});

app.post("/api/agent/task-review", async (req,res)=>{
  res.setHeader("Cache-Control","no-store");
  const token=readApiToken();
  if(!token || req.header("x-v79-agent-token")!==token || req.get("origin") || req.get("cookie"))
    return res.status(403).json({error:"Trusted internal caller required"});
  if(agentModelRuntime.provider!=="ollama")return res.status(503).json({error:"Local model required"});
  try{
    const review=await reviewSpecialistTask(req.body,{readSnapshot:readBusinessSnapshot,readKnowledge:readReviewKnowledge});
    return res.json(review);
  }catch{return res.status(503).json({error:"Specialist review unavailable; task remains incomplete"});}
});

app.post("/api/agent/chat", async (req, res) => {
  const message = String(req.body?.message || "").trim();
  const context = req.body?.context as AgentContext | undefined;

  if (!message) return res.status(400).json({ error: "message is required" });
  if (message.length > 12000) return res.status(413).json({ error: "message is too long" });
  if (!context || !isValidOwnerContext(context)) {
    return res.status(403).json({ error: "Vision79 Owner Assistant access required." });
  }
  let attachedSkills: ReturnType<typeof verifyManagedSkills> | null = null;
  if (Object.prototype.hasOwnProperty.call(req.body || {}, "managedSkills")) {
    const apiToken = readApiToken();
    if (!apiToken || req.header("x-v79-agent-token") !== apiToken)
      return res.status(403).json({ error: "Trusted Hub service required for managed skills" });
    try { attachedSkills = verifyManagedSkills(req.body.managedSkills); }
    catch { return res.status(400).json({ error: "Managed skill integrity check failed" }); }
    if (agentModelRuntime.provider !== "ollama" && Object.values(attachedSkills).some(items => items.length))
      return res.status(503).json({ error: "Managed skills require local Ollama mode" });
  }
  try {
    const snapshot = await readBusinessSnapshot(context);
    const localFastPath = agentModelRuntime.provider === "ollama";
    const chatRole = localFastPath ? resolveChatRole(message) : null;
    const managed = chatRole && attachedSkills ? managedSkillGuidance(attachedSkills, chatRole.id) : null;
    const chosenSpecialist = chatRole?.specialist || routeWorkforceRequest(message);
    const evidence = buildEvidenceLedger(snapshot, chosenSpecialist);
    const investigation = buildInvestigationBrief(evidence);
    const grounding = compactFromEvidence(evidence);
    if (localFastPath) {
      if (isPriorityBriefRequest(message) && grounding.prioritySignals.length) {
        return res.json({
          output: formatPriorityBrief(grounding.prioritySignals, 5),
          evidence,
          investigation,
          specialist: chosenSpecialist.name,
          roleId: chatRole?.id,
          skillSha: chatRole?.skillSha,
          evidenceScopeId: chosenSpecialist.id,
          mode: "read-only",
          modelProvider: "ollama",
          model: agentModelRuntime.model,
          responseMode: "deterministic-priority",
        });
      }
      const factual = deterministicFactAnswer(message, grounding as ReturnType<typeof compactOwnerSnapshot>);
      if (factual) {
        return res.json({
          output: factual.output,
          evidence,
          investigation,
          specialist: chosenSpecialist.name,
          roleId: chatRole?.id,
          skillSha: chatRole?.skillSha,
          evidenceScopeId: chosenSpecialist.id,
          mode: "read-only",
          modelProvider: "ollama",
          model: agentModelRuntime.model,
          responseMode: "deterministic-facts",
          domain: factual.domain,
        });
      }
      if (managed?.versions.length) {
        const proposal = await runSkillAdvisoryDraft(message, evidence, {
          specialistInstructions: [chatRole?.instructions || specialistInstructions(chosenSpecialist), managed.instructions]
            .filter(Boolean).join("\n\n"),
        });
        return res.json({
          output: proposal.output,
          evidence,
          investigation,
          specialist: chosenSpecialist.name,
          roleId: chatRole?.id,
          skillSha: chatRole?.skillSha,
          evidenceScopeId: chosenSpecialist.id,
          mode: "read-only",
          modelProvider: "ollama",
          model: agentModelRuntime.model,
          responseMode: proposal.responseMode,
          advisoryOutcome: proposal.advisoryOutcome,
          managedSkillVersionsApplied: proposal.advisoryOutcome === "accepted" ? managed.versions : [],
          managedSkillContextSupplied: managed.coverage,
        });
      }
      const result = await runEvidenceBoundOwnerAssistant(message, evidence, {
        specialistInstructions: [chatRole?.instructions || specialistInstructions(chosenSpecialist), managed?.instructions]
          .filter(Boolean).join("\n\n"),
      });
      return res.json({
        output: result.output,
        evidence,
        investigation,
        specialist: chosenSpecialist.name,
        roleId: chatRole?.id,
        skillSha: chatRole?.skillSha,
        evidenceScopeId: chosenSpecialist.id,
        mode: "read-only",
        modelProvider: "ollama",
        model: agentModelRuntime.model,
        responseMode: result.responseMode,
        selectionOutcome: result.selectionOutcome,
        managedSkillVersionsApplied: managed?.versions || [],
        managedSkillContextSupplied: managed?.coverage || [],
      });
    }

    return res.status(503).json({ error: "Private workforce requires a local model." });
  } catch (error) {
    console.error("agent run failed", error instanceof Error ? error.name : "error");
    return res.status(500).json({ error: "The agent could not complete this request." });
  }
});

app.listen(port, "0.0.0.0", () => {
  console.log(`Vision79 Owner Assistant listening on :${port} in read-only mode`);
  if (agentModelRuntime.provider === "ollama") {
    prewarmOllamaOwnerAssistant()
      .then(({ model, keepAlive }) => {
        modelWarmState = "ready";
        console.log(`Ollama model prewarmed: ${model} (keep_alive=${keepAlive})`);
      })
      .catch((error) => {
        modelWarmState = "failed";
        console.error("Ollama model prewarm failed", error instanceof Error ? error.name : "error");
      });
  }
});
