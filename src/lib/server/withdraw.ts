import "server-only";
import { and, desc, eq, gte, inArray } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import type { ImportedData, PlatformId } from "@/lib/integrations/types";
import { profileSkills, skillReviewSchema, type SkillAnalysis } from "@/lib/skills/schema";

/**
 * When a connected account is disconnected (or its data passes the platform's retention limit), the
 * skills analyses lose its evidence (see stripAccountEvidence). The later AI results built on those skills
 * (insights, career paths, roadmaps and projects) are then withdrawn here, so nothing derived from the
 * account is still presented as current:
 *
 * - Insights and career paths are statements about the person, written from every skill at once, so their
 *   text can't be reliably split into "from the account" and "not". Their AI text is deleted and the row
 *   kept as a marker: the page says the result was removed and asks the person to make it again.
 * - Roadmaps and projects are plans the person may be working through (their ticks and proof are stored
 *   separately and kept). They stay readable but are marked out of date, with every sentence that names
 *   something from the account removed, and any skill the account alone supported is no longer listed as
 *   one the person has.
 *
 * Only results made at or after the first skills analysis that used the account are touched: anything
 * older was made before the account's details were read.
 */

export type Withdrawal = { platform: PlatformId; at: string };

/** Stored in place of an insights or careers result that was withdrawn. */
export type WithdrawnResult = { version: 1; withdrawn: Withdrawal; mode: "live" | "demo"; inputHash: ""; createdAt: string; removedClaims: 0 };

export const REMOVED_TEXT = "Removed: it used a disconnected account.";

const DERIVED = ["insights", "careers", "roadmap", "projects"] as const;
type DerivedKind = (typeof DERIVED)[number];

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** A whole-word, case-insensitive match. */
const phrase = (s: string) => new RegExp(`(?<![\\p{L}\\p{N}])${escape(s.trim())}(?![\\p{L}\\p{N}])`, "iu");

/**
 * A title is only used as a marker when it is distinctive enough to point at the account: several words,
 * or a name with digits, separators or inner capitals ("ada/shop", "my-site", "StockTracker"). A
 * one-word title like "portfolio" would also remove ordinary advice, so it is not used.
 */
const distinctive = (title: string) => {
  const t = title.trim();
  return t.length >= 4 && (/\s/.test(t) || /[/_.\-\d]/.test(t) || /\p{Ll}\p{Lu}/u.test(t));
};

/** Patterns that identify text taken from one account: what it imported, and the evidence quoted from it. */
export function accountMarkers(
  label: string,
  imported: ImportedData | null,
  evidence: Array<{ sourceId: string; label: string; quote?: string }>,
): RegExp[] {
  const words = new Set<string>();
  for (const item of imported?.items ?? []) {
    if (distinctive(item.title)) words.add(item.title);
    if (item.url) words.add(item.url.replace(/^https?:\/\//, ""));
    const fullName = /^repo:(.+\/.+)$/.exec(item.id)?.[1];
    if (fullName) words.add(fullName);
  }
  if (imported?.profile.url) words.add(imported.profile.url.replace(/^https?:\/\//, ""));
  for (const e of evidence) {
    const title = /: (.+) \(connected\)$/.exec(e.label)?.[1];
    if (title && distinctive(title)) words.add(title);
    const fullName = /:repo:(.+\/.+)$/.exec(e.sourceId)?.[1];
    if (fullName) words.add(fullName);
    // An exact quote from the account, long enough not to be a common phrase.
    if (e.quote && e.quote.trim().length >= 16) words.add(e.quote);
  }
  return [
    ...[...words].map(phrase),
    new RegExp(`\\byour\\s+${escape(label)}\\b`, "i"),
    new RegExp(`\\b${escape(label)}\\s+(?:repositor(?:y|ies)|repos?|videos?|channel|profile|account)\\b`, "i"),
    /\(connected\)/i,
  ];
}

/** Drop every sentence matching a marker. A string with nothing left becomes REMOVED_TEXT. */
export function scrubText(text: string, markers: RegExp[]): { text: string; changed: boolean } {
  if (!markers.some((m) => m.test(text))) return { text, changed: false };
  const kept = text.split(/(?<=[.!?])\s+/).filter((s) => !markers.some((m) => m.test(s)));
  return { text: kept.length ? kept.join(" ") : REMOVED_TEXT, changed: true };
}

/** Keys holding ids, enums or dates, never prose. */
const SKIP = new Set(["id", "kind", "skillKind", "phase", "level", "area", "readiness", "type", "importance", "skill", "skillId", "week", "hours"]);

/** Scrub every prose string in a roadmap or projects payload, and stop listing dropped skills as ones the person has. */
export function scrubTree<T>(value: T, markers: RegExp[], dropped: Set<string>): { value: T; changed: number } {
  let changed = 0;
  const walk = (v: unknown): unknown => {
    if (typeof v === "string") {
      const r = scrubText(v, markers);
      if (r.changed) changed++;
      return r.text;
    }
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === "object") {
      const out: Record<string, unknown> = {};
      for (const [k, x] of Object.entries(v)) out[k] = SKIP.has(k) ? x : walk(x);
      const o = out as { skill?: unknown; skillKind?: unknown };
      if (o.skillKind === "have" && typeof o.skill === "string" && dropped.has(o.skill.toLowerCase())) {
        out.skillKind = "gap";
        changed++;
      }
      return out;
    }
    return v;
  };
  return { value: walk(value) as T, changed };
}

/** Skill names the person still has after the account's evidence was removed (latest analysis plus their own). */
async function currentSkillNames(profileId: string): Promise<Set<string>> {
  const db = await getDb();
  const [profile] = await db.select().from(schema.profiles).where(eq(schema.profiles.id, profileId)).limit(1);
  const [latest] = await db
    .select()
    .from(schema.analyses)
    .where(and(eq(schema.analyses.profileId, profileId), eq(schema.analyses.kind, "skills")))
    .orderBy(desc(schema.analyses.createdAt))
    .limit(1);
  const review = skillReviewSchema.safeParse(profile?.skillReview ?? {});
  const analysis = (latest?.data as { version?: number; analysis?: SkillAnalysis } | undefined)?.analysis ?? null;
  return new Set(profileSkills(analysis, review.success ? review.data : {}).flatMap((s) => (s.name ? [s.name.toLowerCase()] : [])));
}

/**
 * Withdraw every insights, careers, roadmap and projects result made at or after `since` (the first skills
 * analysis that used the account). `droppedNames` are skills that lost all their evidence.
 */
export async function withdrawDerived(
  profileId: string,
  platform: PlatformId,
  { since, markers, droppedNames }: { since: string; markers: RegExp[]; droppedNames: string[] },
): Promise<number> {
  const db = await getDb();
  const at = new Date().toISOString();
  const withdrawn: Withdrawal = { platform, at };
  const current = await currentSkillNames(profileId);
  const dropped = new Set(droppedNames.map((n) => n.toLowerCase()).filter((n) => !current.has(n)));
  const rows = await db
    .select()
    .from(schema.analyses)
    .where(and(eq(schema.analyses.profileId, profileId), inArray(schema.analyses.kind, [...DERIVED]), gte(schema.analyses.createdAt, since)));
  let n = 0;
  for (const row of rows) {
    const kind = row.kind as DerivedKind;
    const data = row.data as { version?: number; withdrawn?: Withdrawal; mode?: "live" | "demo"; createdAt?: string } & Record<string, unknown>;
    if (data?.version !== 1) continue;
    let next: Record<string, unknown>;
    if (kind === "insights" || kind === "careers") {
      if (data.withdrawn) continue;
      const tombstone: WithdrawnResult = { version: 1, withdrawn, mode: data.mode ?? "demo", inputHash: "", createdAt: data.createdAt ?? row.createdAt, removedClaims: 0 };
      next = tombstone;
    } else {
      const key = kind === "roadmap" ? "roadmap" : "projects";
      const scrubbed = scrubTree(data[key], markers, dropped);
      next = { ...data, [key]: scrubbed.value, withdrawn: data.withdrawn ?? withdrawn };
    }
    await db.update(schema.analyses).set({ data: next }).where(eq(schema.analyses.id, row.id));
    n++;
  }
  return n;
}

/** Why the latest result of a kind is unavailable, if it was withdrawn. */
export async function latestWithdrawal(profileId: string, kind: "insights" | "careers"): Promise<Withdrawal | null> {
  const [row] = await (await getDb())
    .select()
    .from(schema.analyses)
    .where(and(eq(schema.analyses.profileId, profileId), eq(schema.analyses.kind, kind)))
    .orderBy(desc(schema.analyses.createdAt))
    .limit(1);
  return (row?.data as { withdrawn?: Withdrawal } | undefined)?.withdrawn ?? null;
}

export const isWithdrawn = (data: unknown): boolean => !!(data && typeof data === "object" && "withdrawn" in data && (data as { withdrawn?: unknown }).withdrawn);
