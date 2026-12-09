import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { initializeFreshStore, validateFreshInstall, preserveOrganizationMigrationBackup } from "../server/fresh-install-store.mjs";

const seed = () => ({ users: [], organizations: [], memberships: [], workspace: { companyName: "Synthetic QA" }, ecosystemApps: [] });
const config = () => ({ backend: "postgres", expectedDatabase: "synthetic_qa",
  env: { NODE_ENV: "production", V79_REQUIRE_ADMIN_MFA: "1",
    V79_HUB_ADMIN_PASSWORD: "synthetic-fixture-password-only", V79_HUB_SECURITY_KEY: "synthetic-fixture-security-key-32chars" },
  identityFiles: [] });
function fixture({ database = "synthetic_qa", schema = "public", relations = [], occupied = false, conflict = false, failInsert = false } = {}) {
  const queries = [];
  let released = false;
  const client = { async query(sql, values) {
    queries.push({ sql, values });
    if (sql.startsWith("SELECT current_database")) return { rows: [{ name: database, schema }] };
    if (sql.includes("FROM pg_catalog.pg_class")) return { rows: relations };
    if (sql.includes("AS occupied")) return { rows: [{ occupied }] };
    if (sql.includes("INSERT INTO v79_hub_state")) {
      if (failInsert) throw new Error("synthetic storage fault");
      if (conflict) return { rowCount: 0, rows: [] };
      return { rowCount: 1, rows: [{ revision: "1", state: JSON.parse(values[1]), updated_at: new Date() }] };
    }
    if (sql.includes("SELECT revision, state, updated_at")) return { rowCount: 1, rows: [{ revision: 1, state: seed(), updated_at: new Date() }] };
    return { rows: [], rowCount: 0 };
  }, release() { released = true; } };
  return { pool: { async connect() { return client; } }, queries, released: () => released };
}
const written = f => f.queries.filter(q => q.sql.includes("INSERT INTO v79_hub_state"));
const rolledBack = f => f.queries.some(q => q.sql === "ROLLBACK");
test("valid explicit PostgreSQL install configuration", () => validateFreshInstall(config()));
test("reject JSON backend, disabled MFA, weak credential and missing database target", () => {
  for (const change of [
    c => { c.backend = "json"; },
    c => { c.env.V79_REQUIRE_ADMIN_MFA = "0"; },
    c => { c.env.V79_HUB_ADMIN_PASSWORD = "short"; },
    c => { c.env.V79_HUB_SECURITY_KEY = ""; },
    c => { c.expectedDatabase = ""; },
    c => { c.env.NODE_ENV = "development"; },
  ]) { const c = config(); change(c); assert.throws(() => validateFreshInstall(c)); }
});
test("reject stale local identity file without modifying it", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "hub-first-install-test-"));
  try {
    const p = path.join(dir, "existing.json"); fs.writeFileSync(p, "synthetic");
    assert.throws(() => validateFreshInstall({ ...config(), identityFiles: [p] }), /recovery review/);
    assert.equal(fs.readFileSync(p, "utf8"), "synthetic");
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
test("fresh seed is inserted exactly once under transaction and contains no administrators", async () => {
  const f = fixture();
  assert.deepEqual(await initializeFreshStore(f.pool, "synthetic_qa", seed), { revision: 1 });
  assert.equal(written(f).length, 1);
  assert.deepEqual(JSON.parse(written(f)[0].values[1]), seed());
  assert.ok(f.queries.find(q => q.sql.startsWith("LOCK TABLE")));
  assert.equal(f.queries.at(-1).sql, "COMMIT");
  assert.equal(f.released(), true);
});
test("existing store or outbox rows refused before writing seed", async () => {
  const f = fixture({ occupied: true });
  await assert.rejects(initializeFreshStore(f.pool, "synthetic_qa", seed), /not empty/);
  assert.equal(written(f).length, 0); assert.ok(rolledBack(f)); assert.ok(f.released());
});
test("wrong database or schema refused before any schema change", async () => {
  for (const options of [{ database: "different_db" }, { schema: "different_schema" }]) {
    const f = fixture(options);
    await assert.rejects(initializeFreshStore(f.pool, "synthetic_qa", seed), /identity/);
    assert.ok(!f.queries.some(q => q.sql.includes("CREATE TABLE"))); assert.ok(rolledBack(f));
  }
});
test("unexpected application relation refused", async () => {
  const f = fixture({ relations: [{ schema: "public", name: "customer_orders" }] });
  await assert.rejects(initializeFreshStore(f.pool, "synthetic_qa", seed), /unrelated/);
  assert.equal(written(f).length, 0); assert.ok(rolledBack(f));
});
test("reject seed with a precreated administrator", async () => {
  const f = fixture();
  await assert.rejects(initializeFreshStore(f.pool, "synthetic_qa", () => ({ ...seed(), users: [{ role: "admin" }] })), /must not create/);
  assert.equal(written(f).length, 0); assert.ok(rolledBack(f));
});
test("concurrent insert conflict is refused", async () => {
  const f = fixture({ conflict: true });
  await assert.rejects(initializeFreshStore(f.pool, "synthetic_qa", seed), /Concurrent/);
  assert.ok(rolledBack(f)); assert.ok(!f.queries.some(q => q.sql === "COMMIT"));
});
test("database failure rolls back and releases connection", async () => {
  const f = fixture({ failInsert: true });
  await assert.rejects(initializeFreshStore(f.pool, "synthetic_qa", seed), /synthetic storage fault/);
  assert.ok(rolledBack(f)); assert.ok(f.released());
});
test("PostgreSQL migration preserves private backup without legacy JSON or overwrite", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "hub-org-backup-test-"));
  try {
    const backupPath = path.join(dir, "backup.json"), sourceFile = path.join(dir, "absent.json");
    assert.ok(preserveOrganizationMigrationBackup({ mode: "postgres", backupPath, sourceFile, state: seed() }));
    assert.deepEqual(JSON.parse(fs.readFileSync(backupPath, "utf8")), seed());
    assert.equal(fs.statSync(backupPath).mode & 0o777, 0o600);
    assert.equal(preserveOrganizationMigrationBackup({ mode: "postgres", backupPath, sourceFile, state: { different: true } }), false);
    assert.deepEqual(JSON.parse(fs.readFileSync(backupPath, "utf8")), seed());
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
