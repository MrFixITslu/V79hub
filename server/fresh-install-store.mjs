import fs from "node:fs";
import { randomUUID } from "node:crypto";
import { PostgresStoreRepository } from "./postgres-store.mjs";

// Explicit installation mode only. Normal startup remains fail-closed.
export function validateFreshInstall({ backend, expectedDatabase, env, identityFiles }) {
  if (backend !== "postgres" || env.NODE_ENV !== "production" ||
      env.V79_REQUIRE_ADMIN_MFA !== "1" ||
      String(env.V79_HUB_ADMIN_PASSWORD || "").length < 16 ||
      String(env.V79_HUB_SECURITY_KEY || "").trim().length < 32) {
    throw new Error("Fresh installation requires PostgreSQL, production authentication and mandatory administrator MFA.");
  }
  if (typeof expectedDatabase !== "string" || !/^[a-zA-Z0-9_][a-zA-Z0-9_-]{0,62}$/.test(expectedDatabase)) {
    throw new Error("Explicit expected database name required for a fresh installation.");
  }
  if (!Array.isArray(identityFiles) || identityFiles.some(file => fs.existsSync(file))) {
    throw new Error("Existing Hub identity, session or migration data requires recovery review; fresh installation refused.");
  }
}

export async function initializeFreshStore(pool, expectedDatabase, initialFactory) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SET LOCAL lock_timeout = '5s'");
    await client.query("SET LOCAL statement_timeout = '10s'");
    const target = await client.query("SELECT current_database() AS name, current_schema() AS schema");
    if (target.rows[0]?.name !== expectedDatabase || target.rows[0]?.schema !== "public") {
      throw new Error("Fresh installation database identity does not match.");
    }
    await client.query("SELECT pg_advisory_xact_lock(19470916, 20261125)");
    await client.query("SET LOCAL search_path TO public, pg_catalog");
    const relations = await client.query(`
      SELECT n.nspname AS schema, c.relname AS name
        FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace
       WHERE c.relkind IN ('r','p','v','m','f','S')
         AND n.nspname NOT IN ('pg_catalog','information_schema')
         AND n.nspname NOT LIKE 'pg_toast%'
         AND n.nspname NOT LIKE 'pg_temp_%'
    `);
    const allowed = new Set(["v79_hub_state", "v79_hub_organization_name_outbox"]);
    if (relations.rows.some(row => row.schema !== "public" || !allowed.has(row.name))) {
      throw new Error("Database contains unrelated or existing application data; fresh installation refused.");
    }
    const repository = new PostgresStoreRepository(client);
    await repository.ensureSchema();
    await client.query("LOCK TABLE public.v79_hub_state, public.v79_hub_organization_name_outbox IN ACCESS EXCLUSIVE MODE");
    const occupied = await client.query(`SELECT
      EXISTS (SELECT 1 FROM public.v79_hub_state) OR
      EXISTS (SELECT 1 FROM public.v79_hub_organization_name_outbox) AS occupied`);
    if (occupied.rows[0]?.occupied !== false) throw new Error("Hub database is not empty; fresh installation refused.");
    const state = initialFactory();
    if (!state || !Array.isArray(state.users) || state.users.length !== 0 ||
        !Array.isArray(state.organizations) || state.organizations.length !== 0 ||
        !Array.isArray(state.memberships) || state.memberships.length !== 0) {
      throw new Error("Fresh installation factory must not create users, organisations or memberships.");
    }
    const result = await repository.initialize(state);
    if (!result.initialized || result.current?.revision !== 1) throw new Error("Concurrent installation detected; fresh installation refused.");
    await client.query("COMMIT");
    return { revision: 1 };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

// PostgreSQL-backed organisation migration must preserve its actual previous
// state, not require a legacy JSON source from an unrelated installation.
export function preserveOrganizationMigrationBackup({ mode, sourceFile, backupPath, state }) {
  if (fs.existsSync(backupPath)) return false;
  if (mode === "postgres") {
    const temporary = backupPath + "." + randomUUID() + ".tmp";
    let fd;
    try {
      fd = fs.openSync(temporary, "wx", 0o600);
      fs.writeFileSync(fd, JSON.stringify(state));
      fs.fsyncSync(fd);
      fs.closeSync(fd);
      fd = undefined;
      // Hard-link creation is atomic and refuses to replace an existing backup.
      fs.linkSync(temporary, backupPath);
    } finally {
      if (fd !== undefined) fs.closeSync(fd);
      if (fs.existsSync(temporary)) fs.unlinkSync(temporary);
    }
  } else {
    fs.copyFileSync(sourceFile, backupPath, fs.constants.COPYFILE_EXCL);
    fs.chmodSync(backupPath, 0o600);
  }
  return true;
}
