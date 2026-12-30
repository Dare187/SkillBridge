import "server-only";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema";

/**
 * Postgres everywhere:
 * - DATABASE_URL set (for example a free Neon database on Vercel): node-postgres.
 * - Otherwise: PGlite, an embedded Postgres, stored in ./data/pglite (or PGLITE_DATA_DIR,
 *   "memory://" for tests). So local development needs no database setup.
 *
 * Ordered schema migrations. Each runs once; the schema_migrations table records how many
 * have run. Never edit or reorder an existing entry: append a new one.
 */
const MIGRATIONS: string[][] = [
  [
    `CREATE TABLE IF NOT EXISTS profiles (
       id TEXT PRIMARY KEY,
       created_at TEXT NOT NULL,
       updated_at TEXT NOT NULL,
       experience JSONB,
       preference_answers JSONB,
       preference_result JSONB,
       activities JSONB,
       links JSONB,
       skill_review JSONB,
       about JSONB
     )`,
    `CREATE TABLE IF NOT EXISTS analyses (
       id TEXT PRIMARY KEY,
       profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
       kind TEXT NOT NULL,
       mode TEXT NOT NULL,
       input_hash TEXT NOT NULL,
       data JSONB NOT NULL,
       created_at TEXT NOT NULL
     )`,
    `CREATE INDEX IF NOT EXISTS analyses_profile_kind ON analyses (profile_id, kind, created_at)`,
    `CREATE TABLE IF NOT EXISTS uploads (
       id TEXT PRIMARY KEY,
       profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
       kind TEXT NOT NULL,
       original_name TEXT NOT NULL,
       mime_type TEXT NOT NULL,
       size_bytes INTEGER NOT NULL,
       content BYTEA NOT NULL,
       extracted_text TEXT,
       created_at TEXT NOT NULL
     )`,
    `CREATE INDEX IF NOT EXISTS uploads_profile ON uploads (profile_id, kind)`,
    // Authorised account connections (OAuth). Tokens are stored encrypted; imported data is normalised and minimal.
    `CREATE TABLE IF NOT EXISTS connections (
       id TEXT PRIMARY KEY,
       profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
       platform TEXT NOT NULL,
       external_id TEXT,
       display_name TEXT,
       profile_url TEXT,
       scopes TEXT,
       access_token_enc TEXT,
       refresh_token_enc TEXT,
       expires_at TEXT,
       status TEXT NOT NULL,
       imported JSONB,
       imported_at TEXT,
       last_error TEXT,
       connected_at TEXT NOT NULL,
       updated_at TEXT NOT NULL
     )`,
    `CREATE UNIQUE INDEX IF NOT EXISTS connections_profile_platform ON connections (profile_id, platform)`,
    `CREATE TABLE IF NOT EXISTS oauth_states (
       state_hash TEXT PRIMARY KEY,
       profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
       platform TEXT NOT NULL,
       code_verifier_enc TEXT NOT NULL,
       created_at TEXT NOT NULL
     )`,
  ],
  // Stage 6: ticked roadmap tasks.
  ["ALTER TABLE profiles ADD COLUMN IF NOT EXISTS roadmap_progress JSONB"],
  // Stage 7: the person's own proof for each project.
  ["ALTER TABLE profiles ADD COLUMN IF NOT EXISTS project_proof JSONB"],
  // Stage 8: saved opportunities.
  ["ALTER TABLE profiles ADD COLUMN IF NOT EXISTS saved_opportunities JSONB"],
  // Accounts: email + password and/or Google sign-in. Each account owns exactly one profile; deleting the
  // profile ("Delete my data") deletes the account and its sessions too.
  [
    `CREATE TABLE IF NOT EXISTS users (
       id TEXT PRIMARY KEY,
       profile_id TEXT NOT NULL UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,
       email TEXT NOT NULL UNIQUE,
       name TEXT,
       password_hash TEXT,
       google_sub TEXT UNIQUE,
       failed_logins INTEGER NOT NULL DEFAULT 0,
       locked_until TEXT,
       created_at TEXT NOT NULL,
       updated_at TEXT NOT NULL
     )`,
    `CREATE TABLE IF NOT EXISTS auth_sessions (
       token_hash TEXT PRIMARY KEY,
       user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
       created_at TEXT NOT NULL,
       expires_at TEXT NOT NULL
     )`,
    `CREATE INDEX IF NOT EXISTS auth_sessions_user ON auth_sessions (user_id)`,
  ],
  // Skill paths: started paths and the proof sent in for each step.
  ["ALTER TABLE profiles ADD COLUMN IF NOT EXISTS learning JSONB"],
  // Password reset links.
  [
    `CREATE TABLE IF NOT EXISTS password_resets (
       token_hash TEXT PRIMARY KEY,
       user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
       created_at TEXT NOT NULL,
       expires_at TEXT NOT NULL
     )`,
    `CREATE INDEX IF NOT EXISTS password_resets_user ON password_resets (user_id)`,
  ],
  // Skills people ask for.
  [
    `CREATE TABLE IF NOT EXISTS skill_requests (
       profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
       skill TEXT NOT NULL,
       created_at TEXT NOT NULL,
       PRIMARY KEY (profile_id, skill)
     )`,
  ],
];

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

async function migrate(db: Db) {
  // An advisory lock stops two server instances migrating at the same time.
  await db.transaction(async (tx) => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(724001)`);
    await tx.execute(sql`CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER NOT NULL)`);
    const rows = (await tx.execute(sql`SELECT version FROM schema_migrations`)) as unknown as { rows?: Array<{ version: number }> };
    const list = rows.rows ?? (rows as unknown as Array<{ version: number }>);
    const current = list.length ? Number(list[0].version) : 0;
    for (let v = current; v < MIGRATIONS.length; v++) {
      for (const statement of MIGRATIONS[v]) await tx.execute(sql.raw(statement));
    }
    if (current === 0) await tx.execute(sql`INSERT INTO schema_migrations (version) VALUES (${MIGRATIONS.length})`);
    else if (current < MIGRATIONS.length) await tx.execute(sql`UPDATE schema_migrations SET version = ${MIGRATIONS.length}`);
  });
}

async function createDb(): Promise<Db> {
  const url = process.env.DATABASE_URL?.trim();
  let db: Db;
  if (url) {
    const { Pool } = await import("pg");
    const { drizzle } = await import("drizzle-orm/node-postgres");
    // Small pool: serverless functions run many instances, and Neon's pooler handles the fan-in.
    const pool = new Pool({ connectionString: url, max: 3, idleTimeoutMillis: 10_000 });
    db = drizzle(pool, { schema }) as unknown as Db;
  } else {
    const { PGlite } = await import("@electric-sql/pglite");
    const { drizzle } = await import("drizzle-orm/pglite");
    const dir = process.env.PGLITE_DATA_DIR ?? path.join(/*turbopackIgnore: true*/ process.cwd(), "data", "pglite");
    // PGlite creates only the last folder in the path, so a fresh clone (no ./data yet) would fail without this.
    // Addresses such as memory:// aren't folders.
    if (!dir.includes("://")) await mkdir(dir, { recursive: true });
    const client = new PGlite(dir);
    db = drizzle(client, { schema }) as unknown as Db;
  }
  await migrate(db);
  return db;
}

const globalForDb = globalThis as unknown as { skillbridgeDb?: Promise<Db> };

/** Lazily-created, migrated database (reused across hot reloads in development). */
export function getDb(): Promise<Db> {
  globalForDb.skillbridgeDb ??= createDb().catch((error) => {
    globalForDb.skillbridgeDb = undefined; // let the next request retry
    throw error;
  });
  return globalForDb.skillbridgeDb;
}

/** Tests only: start from a fresh in-memory database. */
export function resetDbForTests() {
  globalForDb.skillbridgeDb = undefined;
}

export { schema };
