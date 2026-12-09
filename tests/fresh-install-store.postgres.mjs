import assert from "node:assert/strict";
import pg from "pg";
import { initializeFreshStore } from "../server/fresh-install-store.mjs";
const target = "hub_bootstrap_fixture";
if (process.env.V79_BOOTSTRAP_DISPOSABLE_TEST !== "yes" ||
    process.env.PGHOST !== "/var/run/postgresql" ||
    process.env.PGDATABASE !== target ||
    process.env.PGUSER !== "hub_fixture" ||
    !process.env.PGPASSWORD) throw new Error("Disposable Unix socket fixture only.");
const pool = new pg.Pool({ host: process.env.PGHOST, database: target, user: process.env.PGUSER,
  password: process.env.PGPASSWORD, max: 3, connectionTimeoutMillis: 5000 });
const seed = () => ({ users: [], organizations: [], memberships: [], workspace: { companyName: "Synthetic QA" }, ecosystemApps: [] });
const countRelations = async () => Number((await pool.query("SELECT COUNT(*) AS n FROM pg_tables WHERE schemaname='public'")).rows[0].n);
try {
  assert.equal(await countRelations(), 0);
  await assert.rejects(initializeFreshStore(pool, "wrong_fixture", seed), /identity/);
  assert.equal(await countRelations(), 0);
  console.log("PASS: wrong database rejected without schema changes");
  await assert.rejects(initializeFreshStore(pool, target, () => ({ ...seed(), users: [{ role: "admin" }] })), /must not create/);
  assert.equal(await countRelations(), 0);
  console.log("PASS: invalid factory rolls back DDL and leaves database empty");
  const results = await Promise.allSettled([initializeFreshStore(pool, target, seed), initializeFreshStore(pool, target, seed)]);
  assert.equal(results.filter(r => r.status === "fulfilled").length, 1);
  assert.equal(results.filter(r => r.status === "rejected").length, 1);
  const initial = (await pool.query("SELECT revision, state FROM v79_hub_state")).rows;
  assert.equal(initial.length, 1);
  assert.equal(Number(initial[0].revision), 1);
  assert.deepEqual(initial[0].state, seed());
  console.log("PASS: concurrent attempts yield one revision-one store and no administrator");
  await assert.rejects(initializeFreshStore(pool, target, seed), /not empty/);
  const after = (await pool.query("SELECT revision, state FROM v79_hub_state")).rows;
  assert.deepEqual(after, initial);
  console.log("PASS: repeated initialisation cannot overwrite the existing store");
  await pool.query("CREATE SCHEMA synthetic_other");
  await pool.query("CREATE TABLE synthetic_other.fixture (id integer)");
  await assert.rejects(initializeFreshStore(pool, target, seed), /unrelated/);
  assert.deepEqual((await pool.query("SELECT revision, state FROM v79_hub_state")).rows, initial);
  console.log("PASS: unrelated schema data rejected");
} finally { await pool.end(); }
