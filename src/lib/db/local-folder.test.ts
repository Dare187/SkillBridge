import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, expect, it, vi } from "vitest";
import { getDb, resetDbForTests, schema } from "@/lib/db";

afterEach(() => {
  vi.unstubAllEnvs();
  resetDbForTests();
});

it("creates the local database folder when its parent doesn't exist yet (a fresh clone)", async () => {
  const root = mkdtempSync(path.join(tmpdir(), "skillbridge-db-"));
  const dir = path.join(root, "data", "pglite");
  vi.stubEnv("DATABASE_URL", "");
  vi.stubEnv("PGLITE_DATA_DIR", dir);
  resetDbForTests();
  try {
    const db = await getDb();
    expect(await db.select().from(schema.profiles)).toEqual([]);
    expect(existsSync(dir)).toBe(true);
    await (db as unknown as { $client: { close(): Promise<void> } }).$client.close();
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
