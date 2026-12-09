import {fixtureLogin} from './helpers/fixture-mfa-login.mjs';
import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

async function freeOrigin() {
  const server = createServer();
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const port = server.address().port;
  await new Promise(resolve => server.close(resolve));
  return `http://127.0.0.1:${port}`;
}

test("Owner Assistant snapshot is service-authenticated and locked to Vision79 owner identity", { timeout: 30000 }, async t => {
  const dir = await mkdtemp(join(tmpdir(), "v79-owner-agent-"));
  const origin = await freeOrigin();
  const agentToken = "agent-test-token-123456789012345678901234";
  const dead = "http://127.0.0.1:9";

  const server = spawn(process.execPath, ["--import", "tsx", "server.ts"], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      NODE_ENV: "production",
      DATA_DIR: dir,
      PORT: new URL(origin).port,
      APP_URL: origin,
      V79_HUB_ADMIN_PASSWORD: "owner-password-123456789",
      V79_HUB_ADMIN_EMAIL: "vision79slu@gmail.com",
      V79_PLATFORM_SHARED_SECRET: "platform-test-secret-12345678901234567890",
      V79_AGENT_API_TOKEN: agentToken,
      POS_BASE_URL: dead,
      FFPRO_INTERNAL_URL: dead,
      TIQUET_INTERNAL_URL: dead,
      MARKETING_INTERNAL_URL: dead,
      ACADEMY_INTERNAL_URL: dead,
      LASERTAG_INTERNAL_URL: dead,
    },
    stdio: ["ignore", "pipe", "pipe"],
  });

  let logs = "";
  server.stdout.on("data", chunk => logs += chunk);
  server.stderr.on("data", chunk => logs += chunk);
  t.after(async () => {
    if (server.exitCode === null) {
      const exited = new Promise(resolve => server.once("exit", resolve));
      server.kill();
      await Promise.race([exited, new Promise(resolve => setTimeout(resolve, 1500))]);
    }
    await rm(dir, { recursive: true, force: true });
  });

  const request = (url, options = {}) => fetch(origin + url, { redirect: "manual", ...options });
  const loginFixture=fixtureLogin(origin);
  let ready = false;
  for (let i = 0; i < 300; i++) {
    try {
      if ((await request("/api/health")).ok) {
        ready = true;
        break;
      }
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  assert.equal(ready, true, logs || "Hub test server did not become ready.");

  const loginOptions = {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ username: "admin", password: "owner-password-123456789" }),
  };
  const pending = await request("/api/auth/login", loginOptions);
  assert.equal(pending.status, 202);
  assert.equal(pending.headers.get("set-cookie"), null);
  const challenge = await pending.json();
  assert.equal(challenge.mfaRequired, true);
  const login = await loginFixture(loginOptions);
  assert.equal(login.status, 200, logs);
  const identity = await login.json();
  const organizationId = identity.organization.id;
  assert.equal(identity.user.ownerAgent, true);

  // A pending MFA challenge is not an authenticated founder session.
  // The Sentinel lifecycle fixture separately verifies denial of a persisted,
  // authenticated session that has no session-scoped MFA verification.
  const cookie = String(login.headers.get("set-cookie") || "").split(";")[0];
  const ownerHeaders = { "content-type": "application/json", origin, Authorization: "Bearer " + challenge.challengeId };
  assert.equal((await request("/api/agent/proposals")).status, 401);
  assert.equal((await request("/api/agent/proposals", { headers: ownerHeaders })).status, 401);
  assert.equal((await request("/api/agent/proposals", { headers: { cookie } })).status, 200);
  assert.equal((await request("/api/agent/proposals", {
    method: "POST", headers: ownerHeaders,
    body: JSON.stringify({
      operation: "draft_inventory_review", targetSystem: "pos",
      summary: "Review replenishment requirements",
      rationale: "Examine the POS stock aggregate before any request.",
      idempotencyKey: "isolated-owner-ledger-test-0001",
    }),
  })).status, 401);
  assert.equal((await request("/api/agent/proposals/01234567-89ab-4cde-8000-0123456789ab/decision", {
    method: "POST", headers: ownerHeaders,
    body: JSON.stringify({ decision: "approve", expectedRevision: 1 }),
  })).status, 401);

  assert.equal((await request("/internal/agent/snapshot")).status, 403);
  assert.equal((await request("/internal/agent/snapshot", {
    headers: {
      "x-v79-agent-token": agentToken,
      "x-v79-owner-email": "someone@example.com",
      "x-v79-organization-id": organizationId,
    },
  })).status, 403);

  const snapshotResponse = await request("/internal/agent/snapshot", {
    headers: {
      "x-v79-agent-token": agentToken,
      "x-v79-owner-email": "vision79slu@gmail.com",
      "x-v79-organization-id": organizationId,
    },
  });
  assert.equal(snapshotResponse.status, 200, logs);
  const snapshot = await snapshotResponse.json();
  assert.equal(snapshot.owner.email, "vision79slu@gmail.com");
  assert.equal(snapshot.owner.organizationId, organizationId);
  assert.equal(snapshot.hubAdmin.enabledApps.includes("app-lasertag"), true);
  assert.equal(typeof snapshot.hubAdmin.users, "number");
  assert.equal(typeof snapshot.connections.lasertag.status, "string");
  assert.equal(typeof snapshot.business.lasertag.status, "string");
  assert.equal(typeof snapshot.platform.lasertag.status, "string");
});