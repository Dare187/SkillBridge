import "server-only";
import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema";

const MIGRATIONS = [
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
];

type Db = BetterSQLite3Database<typeof schema>;

const globalForDb = globalThis as unknown as { skillbridgeDb?: Db };

function createDb(): Db {
  const file = process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "skillbridge.db");
  if (file !== ":memory:") fs.mkdirSync(path.dirname(file), { recursive: true });
  const sqlite = new Database(file);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  for (const statement of MIGRATIONS) sqlite.exec(statement);
  return drizzle(sqlite, { schema });
}

/** Lazily-created singleton (reused across hot reloads in development). */
export function getDb(): Db {
  globalForDb.skillbridgeDb ??= createDb();
  return globalForDb.skillbridgeDb;
}

export { schema };
