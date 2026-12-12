import "server-only";
import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema";

/**
 * Ordered schema migrations. Each runs once; PRAGMA user_version records how many have run.
 * Never edit or reorder an existing entry: append a new one.
 */
const MIGRATIONS: string[][] = [
  [
    `CREATE TABLE IF NOT EXISTS profiles (
       id TEXT PRIMARY KEY,
       created_at TEXT NOT NULL,
       updated_at TEXT NOT NULL,
       experience TEXT,
       preference_answers TEXT,
       preference_result TEXT
     )`,
    `CREATE TABLE IF NOT EXISTS analyses (
       id TEXT PRIMARY KEY,
       profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
       kind TEXT NOT NULL,
       mode TEXT NOT NULL,
       input_hash TEXT NOT NULL,
       data TEXT NOT NULL,
       created_at TEXT NOT NULL
     )`,
    `CREATE INDEX IF NOT EXISTS analyses_profile_kind ON analyses (profile_id, kind, created_at)`,
  ],
  // Screen 3: activity answers, public links and uploaded files.
  [
    `ALTER TABLE profiles ADD COLUMN activities TEXT`,
    `ALTER TABLE profiles ADD COLUMN links TEXT`,
    `CREATE TABLE IF NOT EXISTS uploads (
       id TEXT PRIMARY KEY,
       profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
       kind TEXT NOT NULL,
       original_name TEXT NOT NULL,
       mime_type TEXT NOT NULL,
       size_bytes INTEGER NOT NULL,
       storage_path TEXT NOT NULL,
       extracted_text TEXT,
       created_at TEXT NOT NULL
     )`,
    `CREATE INDEX IF NOT EXISTS uploads_profile ON uploads (profile_id, kind)`,
  ],
  // Screen 3: skill review decisions, age band and (for under-18s) guardian consent.
  [
    `ALTER TABLE profiles ADD COLUMN skill_review TEXT`,
    `ALTER TABLE profiles ADD COLUMN about TEXT`,
  ],
  // Authorised account connections (OAuth). Tokens are stored encrypted; imported data is normalised and minimal.
  [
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
       imported TEXT,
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
];

function migrate(sqlite: Database.Database) {
  const current = sqlite.pragma("user_version", { simple: true }) as number;
  for (let v = current; v < MIGRATIONS.length; v++) {
    sqlite.transaction(() => {
      for (const statement of MIGRATIONS[v]) sqlite.exec(statement);
      sqlite.pragma(`user_version = ${v + 1}`);
    })();
  }
}

type Db = BetterSQLite3Database<typeof schema>;

const globalForDb = globalThis as unknown as { skillbridgeDb?: Db };

function createDb(): Db {
  const file = process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "skillbridge.db");
  if (file !== ":memory:") fs.mkdirSync(path.dirname(file), { recursive: true });
  const sqlite = new Database(file);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  migrate(sqlite);
  return drizzle(sqlite, { schema });
}

/** Lazily-created singleton (reused across hot reloads in development). */
export function getDb(): Db {
  globalForDb.skillbridgeDb ??= createDb();
  return globalForDb.skillbridgeDb;
}

/** Directory for uploaded files (outside the public folder; served only through the API). */
export function uploadsDir(): string {
  return process.env.UPLOADS_DIR ?? path.join(process.cwd(), "data", "uploads");
}

export { schema };
