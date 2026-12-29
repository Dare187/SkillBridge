import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/server", async (original) => ({ ...(await original<typeof import("next/server")>()), connection: async () => {} }));

const getDb = vi.fn();
vi.mock("@/lib/db", () => ({ getDb: () => getDb() }));

const { GET } = await import("./route");

afterEach(() => {
  getDb.mockReset();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe("/api/health", () => {
  it("reports ok when the database answers", async () => {
    const execute = vi.fn(async () => ({ rows: [] }));
    getDb.mockResolvedValue({ execute });
    const res = await GET();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(execute).toHaveBeenCalledTimes(1);
  });

  it("returns 503 when the database can't be opened", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    getDb.mockRejectedValue(new Error("connect ECONNREFUSED"));
    const res = await GET();
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ ok: false });
  });

  it("returns 503 when the database opened but no longer answers", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    getDb.mockResolvedValue({ execute: vi.fn().mockRejectedValue(new Error("Connection terminated")) });
    const res = await GET();
    expect(res.status).toBe(503);
  });
});

describe("/api/health with a real database", () => {
  it("reports ok against the embedded database", async () => {
    vi.stubEnv("PGLITE_DATA_DIR", "memory://");
    vi.stubEnv("DATABASE_URL", "");
    const real = await vi.importActual<typeof import("@/lib/db")>("@/lib/db");
    getDb.mockImplementation(() => real.getDb());
    const res = await GET();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
  });
});
