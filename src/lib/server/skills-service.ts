import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { and, desc, eq, gte, count } from "drizzle-orm";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { getDb, schema } from "@/lib/db";
import { AI_MODEL, AiError, aiMode, anthropic, toAiError } from "@/lib/ai/client";
import { experienceReadiness, type Experience } from "@/lib/experience/schema";
import { buildDemoAnalysis } from "@/lib/skills/demo";
import { buildSkillsUserMessage, SKILLS_SYSTEM_PROMPT } from "@/lib/skills/prompt";
import { modelSkillAnalysisSchema, type ModelSkillAnalysis, type StoredSkillAnalysis } from "@/lib/skills/schema";
import { validateSkillAnalysis } from "@/lib/skills/validate";

const KIND = "skills";
const DAILY_LIMIT = Number(process.env.SKILLBRIDGE_DAILY_ANALYSIS_LIMIT ?? 10);

export function experienceHash(experience: Experience): string {
  return createHash("sha256").update(JSON.stringify(experience)).digest("hex").slice(0, 32);
}

export function latestSkillAnalysis(profileId: string): StoredSkillAnalysis | null {
  const row = getDb()
    .select()
    .from(schema.analyses)
    .where(and(eq(schema.analyses.profileId, profileId), eq(schema.analyses.kind, KIND)))
    .orderBy(desc(schema.analyses.createdAt))
    .limit(1)
    .get();
  return row ? (row.data as StoredSkillAnalysis) : null;
}

function analysesToday(profileId: string): number {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const row = getDb()
    .select({ n: count() })
    .from(schema.analyses)
    .where(and(eq(schema.analyses.profileId, profileId), eq(schema.analyses.kind, KIND), gte(schema.analyses.createdAt, since)))
    .get();
  return row?.n ?? 0;
}

async function callModel(experience: Experience): Promise<ModelSkillAnalysis | null> {
  const response = await anthropic().beta.messages.parse({
    model: AI_MODEL,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    // If the primary model declines, the API retries on a suitable fallback model in the same call.
    fallbacks: "default",
    output_config: { effort: "medium", format: betaZodOutputFormat(modelSkillAnalysisSchema) },
    system: SKILLS_SYSTEM_PROMPT,
    messages: [{ role: "user", content: buildSkillsUserMessage(experience) }],
  });

  if (response.stop_reason === "refusal") {
    throw new AiError("Model refused skills analysis", "We couldn't analyse this story. Please review what you wrote and try again.", 422);
  }
  if (response.stop_reason === "max_tokens") return null;
  return response.parsed_output ?? null;
}

/**
 * Run (or reuse) the skills analysis for a profile. AI output is validated against the
 * person's own text before it is stored; one retry is made if validation fails.
 */
export async function runSkillAnalysis(
  profileId: string,
  experience: Experience,
  { force = false }: { force?: boolean } = {},
): Promise<StoredSkillAnalysis> {
  if (!experienceReadiness(experience).ready) {
    throw new AiError("Experience not ready", "Please finish your experience section before we analyse it.", 409);
  }

  const mode = aiMode();
  const inputHash = experienceHash(experience);
  const existing = latestSkillAnalysis(profileId);
  if (!force && existing && existing.inputHash === inputHash && existing.mode === mode) return existing;

  if (analysesToday(profileId) >= DAILY_LIMIT) {
    throw new AiError("Daily analysis limit reached", "You've reached today's analysis limit. Please try again tomorrow.", 429);
  }

  let validated: ReturnType<typeof validateSkillAnalysis> = null;
  if (mode === "demo") {
    validated = validateSkillAnalysis(buildDemoAnalysis(experience), experience);
  } else {
    try {
      for (let attempt = 0; attempt < 2 && !validated; attempt++) {
        const raw = await callModel(experience);
        if (raw) validated = validateSkillAnalysis(raw, experience);
        if (!validated) console.warn(`[skills] attempt ${attempt + 1} produced no valid result`);
      }
    } catch (error) {
      const aiError = toAiError(error);
      console.error("[skills]", aiError.message);
      throw aiError;
    }
  }

  if (!validated) {
    throw new AiError(
      "No valid skills after validation",
      "We couldn't find clear evidence of skills yet. Try adding more detail about what you did in each experience.",
      422,
    );
  }

  const stored: StoredSkillAnalysis = {
    analysis: validated.analysis,
    mode,
    inputHash,
    createdAt: new Date().toISOString(),
    removedClaims: validated.removedClaims,
  };
  getDb()
    .insert(schema.analyses)
    .values({ id: randomUUID(), profileId, kind: KIND, mode, inputHash, data: stored, createdAt: stored.createdAt })
    .run();
  return stored;
}
