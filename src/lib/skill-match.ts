import { skillId } from "@/lib/skills/schema";

export type ResolvedSkill = { skill: string; skillKind: "gap" | "have" };

/**
 * Match a skill name the AI wrote to one of a career path's gaps or one of the person's own skills.
 * Anything else is unknown and gets dropped, so plans never rest on skills nobody identified.
 */
export function skillResolver(gapNames: string[], haveNames: string[]) {
  const gaps = new Map(gapNames.map((n) => [skillId(n), n]));
  const have = new Map(haveNames.map((n) => [skillId(n), n]));
  return (name: string): ResolvedSkill | null => {
    const key = skillId(name);
    if (!key) return null;
    if (gaps.has(key)) return { skill: gaps.get(key)!, skillKind: "gap" };
    if (have.has(key)) return { skill: have.get(key)!, skillKind: "have" };
    // Allow a small wording difference at the end, e.g. "Budgeting skills" for "Budgeting".
    for (const [k, v] of gaps) if (key.startsWith(k) || k.startsWith(key)) return { skill: v, skillKind: "gap" };
    for (const [k, v] of have) if (key.startsWith(k) || k.startsWith(key)) return { skill: v, skillKind: "have" };
    return null;
  };
}
