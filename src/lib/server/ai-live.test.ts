/**
 * Live AI path, end to end, with a simulated Anthropic client (no real key or network is used).
 * Checks the request each service sends, that results are validated against the person's own
 * words before they are stored, and that refusals, cut-off answers and SDK failures become
 * friendly errors with nothing saved.
 */
import Anthropic from "@anthropic-ai/sdk";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.stubEnv("PGLITE_DATA_DIR", "memory://");
vi.stubEnv("DATABASE_URL", "");
vi.stubEnv("SKILLBRIDGE_AI_MODE", "");
vi.stubEnv("ANTHROPIC_API_KEY", "sk-ant-simulated-live-key-for-tests");

type Reply = { stop_reason: string; parsed_output: unknown } | Error | ((params: Record<string, unknown>) => unknown);
const queue: Reply[] = [];
const calls: Record<string, unknown>[] = [];
const fake = {
  beta: {
    messages: {
      parse: vi.fn(async (params: Record<string, unknown>) => {
        calls.push(params);
        const next = queue.shift();
        if (!next) throw new Error("test queued no reply");
        if (next instanceof Error) throw next;
        return typeof next === "function" ? next(params) : next;
      }),
    },
  },
};
vi.mock("@/lib/ai/client", async (importOriginal) => ({ ...(await importOriginal<object>()), anthropic: () => fake }));

const ok = (parsed_output: unknown) => ({ stop_reason: "end_turn", parsed_output });

const { getDb, schema } = await import("@/lib/db");
const { eq, and } = await import("drizzle-orm");
const { aiMode, AiError } = await import("@/lib/ai/client");
const { tundeProfile } = await import("@/lib/demo/tunde");
const { collectSources } = await import("@/lib/skills/sources");
const { buildDemoAnalysis } = await import("@/lib/skills/demo");
const { buildDemoInsights } = await import("@/lib/insights/demo");
const { buildDemoCareers } = await import("@/lib/careers/demo");
const { buildDemoRoadmap } = await import("@/lib/roadmap/demo");
const { buildDemoProjects } = await import("@/lib/proof/demo");
const { discoveryInput, runSkillAnalysis, latestSkillAnalysis } = await import("./skills-service");
const { insightsInput, runInsights } = await import("./insights-service");
const { careersInput, runCareers } = await import("./careers-service");
const { roadmapInput, runRoadmap } = await import("./roadmap-service");
const { projectsInput, runProjects } = await import("./proof-service");
const db = await getDb();

const MAIN = "99999999-9999-4999-8999-999999999991";
const ERRORS = "99999999-9999-4999-8999-999999999992";
const now = new Date().toISOString();
const row = async (id: string) => (await db.select().from(schema.profiles).where(eq(schema.profiles.id, id)))[0];
const stored = async (id: string, kind: string) =>
  db.select().from(schema.analyses).where(and(eq(schema.analyses.profileId, id), eq(schema.analyses.kind, kind)));

async function seed(id: string) {
  const t = tundeProfile();
  await db.insert(schema.profiles).values({
    id,
    createdAt: now,
    updatedAt: now,
    about: t.about,
    activities: t.activities,
    experience: t.experience,
    preferenceAnswers: t.preferenceAnswers,
    preferenceResult: t.preferenceResult,
  });
}

/** What the demo engine would say for this person: a well-behaved model reply. */
async function goodSkills(id: string) {
  return buildDemoAnalysis(collectSources(await discoveryInput(await row(id))));
}

beforeAll(async () => {
  await seed(MAIN);
  await seed(ERRORS);
});
beforeEach(() => {
  queue.length = 0;
  calls.length = 0;
});

describe("live AI mode", () => {
  it("is used only when a real key is set on the server", () => {
    expect(aiMode()).toBe("live");
    vi.stubEnv("ANTHROPIC_API_KEY", "your-key-here");
    expect(aiMode()).toBe("demo");
    vi.stubEnv("ANTHROPIC_API_KEY", "sk-ant-simulated-live-key-for-tests");
  });

  it("discovers skills, removes invented evidence and figures, and stores the checked result", async () => {
    const reply = structuredClone(await goodSkills(MAIN));
    const first = reply.skills[0];
    first.explanation = `${first.explanation} You have served over 500 customers and made 2 million naira.`;
    // A skill backed only by a quote the person never wrote.
    reply.skills.push({ ...structuredClone(first), name: "Contract negotiation", evidence: [{ sourceId: first.evidence[0].sourceId, quote: "I negotiated a 3-year supply contract for a bank" }] });
    queue.push(ok(reply));

    const result = await runSkillAnalysis(await row(MAIN));

    expect(result.mode).toBe("live");
    expect(result.removedClaims).toBeGreaterThanOrEqual(2);
    const text = JSON.stringify(result.analysis);
    expect(text).not.toContain("500 customers");
    expect(text).not.toContain("2 million");
    expect(result.analysis.skills.map((s) => s.name)).not.toContain("Contract negotiation");
    for (const s of result.analysis.skills) expect(s.evidence.length).toBeGreaterThan(0);
    expect((await stored(MAIN, "skills")).length).toBe(1);

    const params = calls[0];
    expect(params.model).toBe("claude-opus-5-5");
    expect(params.betas).toEqual(["server-side-fallback-2026-07-01"]);
    expect(params.fallbacks).toBe("default");
    expect((params.output_config as { effort: string }).effort).toBe("medium");
    expect(String(params.system)).toMatch(/never invent/i);
  });

  it("builds insights and careers from the checked skills, dropping figures that aren't in the input", async () => {
    const insights = buildDemoInsights((await insightsInput(await row(MAIN))).input!);
    insights.summary = `${insights.summary} You earned 40,000 naira last month.`;
    queue.push(ok(insights));
    const savedInsights = await runInsights(await row(MAIN));
    expect(savedInsights.mode).toBe("live");
    expect(JSON.stringify(savedInsights.insights)).not.toContain("40,000");

    const careers = buildDemoCareers((await careersInput(await row(MAIN))).input!);
    careers.paths[0].whyFit = `${careers.paths[0].whyFit} You already manage 12 staff.`;
    queue.push(ok(careers));
    const savedCareers = await runCareers(await row(MAIN));
    expect(savedCareers.mode).toBe("live");
    expect(JSON.stringify(savedCareers.careers)).not.toContain("12 staff");
    expect(savedCareers.careers.paths.length).toBeGreaterThan(0);
  });

  it("generates a roadmap and proof-of-work projects for a chosen path", async () => {
    const careers = (await stored(MAIN, "careers"))[0].data as { careers: { paths: { id: string }[] } };
    const pathId = careers.careers.paths[0].id;

    queue.push(ok(buildDemoRoadmap((await roadmapInput(await row(MAIN), pathId, 4))!)));
    const roadmap = await runRoadmap(await row(MAIN), { pathId, hoursPerWeek: 4 });
    expect(roadmap.mode).toBe("live");
    expect(roadmap.pathId).toBe(pathId);

    queue.push(ok(buildDemoProjects((await projectsInput(await row(MAIN), pathId))!.input)));
    const projects = await runProjects(await row(MAIN), { pathId });
    expect(projects.mode).toBe("live");
    expect(projects.projects.projects.length).toBeGreaterThan(0);
    expect(calls.every((c) => c.model === "claude-opus-5-5" && c.fallbacks === "default")).toBe(true);
  });

  it("retries once when the first answer fails the checks", async () => {
    const bad = structuredClone(await goodSkills(ERRORS));
    for (const s of bad.skills) s.evidence = [{ sourceId: s.evidence[0].sourceId, quote: "words the person never wrote at all" }];
    queue.push(ok(bad), ok(await goodSkills(ERRORS)));
    const result = await runSkillAnalysis(await row(ERRORS), { force: true });
    expect(calls.length).toBe(2);
    expect(result.analysis.skills.length).toBeGreaterThan(0);
    await db.delete(schema.analyses).where(eq(schema.analyses.profileId, ERRORS));
  });
});

describe("AI errors and unavailable services", () => {
  const friendly = async (replies: Reply[], status: number, message: RegExp) => {
    queue.push(...replies);
    const error = await runSkillAnalysis(await row(ERRORS), { force: true }).catch((e) => e);
    expect(error).toBeInstanceOf(AiError);
    expect(error.status).toBe(status);
    expect(error.userMessage).toMatch(message);
    expect(error.userMessage).not.toMatch(/sk-ant|api key|anthropic/i);
    expect(await latestSkillAnalysis(ERRORS)).toBeNull();
  };
  const headers = new Headers();

  it("turns a refusal into a friendly message and saves nothing", () =>
    friendly([{ stop_reason: "refusal", parsed_output: null }], 422, /couldn't analyse/i));

  it("handles answers that were cut off twice", () =>
    friendly([{ stop_reason: "max_tokens", parsed_output: null }, { stop_reason: "max_tokens", parsed_output: null }], 422, /couldn't find clear evidence/i));

  it("handles answers that never pass the checks", async () => {
    const empty = { ...(await goodSkills(ERRORS)), skills: [] };
    await friendly([ok(empty), ok(empty)], 422, /couldn't find clear evidence/i);
  });

  it("handles a busy service", () =>
    friendly([new Anthropic.RateLimitError(429, undefined, "rate limited", headers)], 503, /busy/i));

  it("handles an unreachable service", () =>
    friendly([new Anthropic.APIConnectionError({ message: "network down" })], 503, /couldn't reach/i));

  it("handles a timeout", () => friendly([new Anthropic.APIConnectionTimeoutError()], 504, /too long/i));

  it("handles a bad or missing key without exposing it", () =>
    friendly([new Anthropic.AuthenticationError(401, undefined, "invalid x-api-key", headers)], 503, /isn't configured/i));

  it("handles an overloaded or failing service", () =>
    friendly([Anthropic.APIError.generate(529, undefined, "overloaded", headers)], 502, /had a problem/i));
});
