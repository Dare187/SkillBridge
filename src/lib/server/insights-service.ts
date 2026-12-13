import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { and, count, desc, eq, gte } from "drizzle-orm";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { getDb, schema } from "@/lib/db";
import type { ProfileRow } from "@/lib/db/schema";
import { AI_MODEL, AiError, aiMode, anthropic, toAiError } from "@/lib/ai/client";
import { buildDemoInsights } from "@/lib/insights/demo";
import { buildInsightsUserMessage, INSIGHTS_SYSTEM_PROMPT } from "@/lib/insights/prompt";
import { modelInsightsSchema, type InsightsInput, type ModelInsights, type StoredInsights } from "@/lib/insights/schema";
import { validateInsights, type ValidatedInsights } from "@/lib/insights/validate";
import { applicationOf, profileSkills } from "@/lib/skills/schema";
import { profileView } from "./profile-view";
import { latestSkillAnalysis, personTexts, skillReview } from "./skills-service";

const KIND = "insights";
const DAILY_LIMIT = Number(process.env.SKILLBRIDGE_DAILY_ANALYSIS_LIMIT ?? 10);

export type InsightsReadiness = { ready: boolean; missing: Array<"skills" | "preferences"> };

/** Everything the combined profile is built from, read from the saved profile on the server. */
export async function insightsInput(row: ProfileRow): Promise<{ input: InsightsInput | null; readiness: InsightsReadiness }> {
  const view = await profileView(row);
  const analysis = await latestSkillAnalysis(row.id);
  const skills = profileSkills(analysis?.analysis ?? null, skillReview(row)).map((s) => ({
    id: s.id,
    name: s.name,
    category: s.category,
    type: s.type,
    confirmed: s.confirmed,
    addedByYou: s.addedByYou,
    explanation: s.explanation,
    level: s.level,
    application: applicationOf(s),
  }));

  const missing: InsightsReadiness["missing"] = [];
  // Directions need at least one skill that was shown or reported, not only AI guesses.
  if (!skills.some((s) => s.type !== "inferred")) missing.push("skills");
  if (!view.preferences) missing.push("preferences");
  if (missing.length) return { input: null, readiness: { ready: false, missing } };

  const { result } = view.preferences!;
  return {
    input: {
      skills,
      preferences: { dimensions: result.dimensions, setting: result.setting },
      ageBand: view.about.ageBand,
      interests: { areas: [...view.experience.careerInterests.areas], notes: view.experience.careerInterests.notes },
    },
    readiness: { ready: true, missing: [] },
  };
}

export function insightsHash(input: InsightsInput): string {
  const key = {
    skills: [...input.skills].sort((a, b) => a.id.localeCompare(b.id)),
    preferences: { dims: input.preferences.dimensions.map((d) => [d.key, d.average]), setting: input.preferences.setting.key },
    ageBand: input.ageBand,
    interests: { areas: [...input.interests.areas].sort(), notes: input.interests.notes },
  };
  return createHash("sha256").update(JSON.stringify(key)).digest("hex").slice(0, 32);
}

export async function latestInsights(profileId: string): Promise<StoredInsights | null> {
  const row = await (await getDb())
    .select()
    .from(schema.analyses)
    .where(and(eq(schema.analyses.profileId, profileId), eq(schema.analyses.kind, KIND)))
    .orderBy(desc(schema.analyses.createdAt))
    .limit(1)
    .then((r) => r[0]);
  const data = row?.data as (StoredInsights & { withdrawn?: unknown }) | undefined;
  // A withdrawn result (built on a since-disconnected account) is gone until made again.
  return data?.version === 1 && !data.withdrawn ? data : null;
}

async function runsToday(profileId: string): Promise<number> {
  const since = new Date(Date.now() - 86_400_000).toISOString();
  return (
    await (await getDb())
      .select({ n: count() })
      .from(schema.analyses)
      .where(and(eq(schema.analyses.profileId, profileId), eq(schema.analyses.kind, KIND), gte(schema.analyses.createdAt, since)))
      .then((r) => r[0])
      .then((r) => r?.n ?? 0)
  );
}

async function callModel(input: InsightsInput): Promise<ModelInsights | null> {
  const response = await anthropic().beta.messages.parse({
    model: AI_MODEL,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "medium", format: betaZodOutputFormat(modelInsightsSchema) },
    system: INSIGHTS_SYSTEM_PROMPT,
    messages: [{ role: "user", content: buildInsightsUserMessage(input) }],
  });
  if (response.stop_reason === "refusal") {
    throw new AiError("Model refused insights", "We couldn't build your combined profile. Please review your skills and try again.", 422);
  }
  if (response.stop_reason === "max_tokens") return null;
  return response.parsed_output ?? null;
}

/** Build (or reuse) the combined profile. Output is validated against the person's own skills before saving. */
export async function runInsights(row: ProfileRow, { force = false }: { force?: boolean } = {}): Promise<StoredInsights> {
  const { input, readiness } = await insightsInput(row);
  if (!input) {
    const message = readiness.missing.includes("skills")
      ? "Find and review your skills first, then we can bring everything together."
      : "Finish the work-preference check first, then we can bring everything together.";
    throw new AiError("Insights not ready", message, 409);
  }

  const mode = aiMode();
  const hash = insightsHash(input);
  const existing = await latestInsights(row.id);
  if (!force && existing && existing.inputHash === hash && existing.mode === mode) return existing;
  if (await runsToday(row.id) >= DAILY_LIMIT) {
    throw new AiError("Daily insights limit reached", "You've reached today's limit. Please try again tomorrow.", 429);
  }

  let validated: ValidatedInsights | null = null;
  // The person's own words: AI text may only repeat figures found here.
  const own = await personTexts(row);
  if (mode === "demo") {
    validated = validateInsights(buildDemoInsights(input), input, own);
  } else {
    try {
      for (let attempt = 0; attempt < 2 && !validated; attempt++) {
        const raw = await callModel(input);
        if (raw) validated = validateInsights(raw, input, own);
        if (!validated) console.warn(`[insights] attempt ${attempt + 1} produced no valid result`);
      }
    } catch (error) {
      const aiError = toAiError(error);
      console.error("[insights]", aiError.message);
      throw aiError;
    }
  }
  if (!validated) {
    throw new AiError(
      "No valid insights",
      "We couldn't build a combined profile from your skills yet. Try confirming a few skills or adding more experience.",
      422,
    );
  }

  const stored: StoredInsights = {
    version: 1,
    insights: validated.insights,
    mode,
    inputHash: hash,
    createdAt: new Date().toISOString(),
    removedClaims: validated.removedClaims,
    skills: input.skills.map(({ id, name, type, confirmed }) => ({ id, name, type, confirmed })),
  };
  await (await getDb())
    .insert(schema.analyses)
    .values({ id: randomUUID(), profileId: row.id, kind: KIND, mode, inputHash: hash, data: stored, createdAt: stored.createdAt });
  return stored;
}
