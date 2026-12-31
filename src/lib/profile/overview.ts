import { activities as activityCatalog, activityGroups } from "@/lib/activities/catalog";
import type { ActivityAnswers } from "@/lib/activities/schema";
import { experienceSections, type ExperienceSectionKey } from "@/lib/experience/sections";
import type { Experience } from "@/lib/experience/schema";
import { leadingPreferences, type PreferenceResult } from "@/lib/preferences/scoring";

type SkillLike = { id: string; name: string; type: string; confirmed: boolean };

/** Confirmed skills to show, plus how many are still waiting to be checked. */
export function skillsSummary(skills: SkillLike[]) {
  const confirmed = skills.filter((s) => s.confirmed).map((s) => ({ id: s.id, name: s.name, type: s.type }));
  return { total: skills.length, confirmed, toReview: skills.length - confirmed.length };
}

/** The strongest work preferences (up to three) and the preferred setting. */
export function preferencesSummary(result: PreferenceResult | null) {
  if (!result) return null;
  return { top: leadingPreferences(result).slice(0, 3).map((d) => d.summary), setting: result.setting.label };
}

export type ExperienceGroup = { key: ExperienceSectionKey; title: string; entries: Array<{ title: string; organisation: string; period: string }> };

/** Education and experience the person wrote down, grouped by section, empty sections left out. */
export function experienceGroups(experience: Experience): ExperienceGroup[] {
  return experienceSections
    .map((s) => ({
      key: s.key,
      title: s.title,
      entries: (experience[s.key] ?? []).map((e) => ({ title: e.title, organisation: e.organisation ?? "", period: e.period ?? "" })),
    }))
    .filter((g) => g.entries.length > 0);
}

/** Activity labels the person ticked, plus their own typed entries. */
export function activityLabels(answers: ActivityAnswers): string[] {
  const ticked = activityCatalog.filter((a) => answers.selected.includes(a.id)).map((a) => a.short || a.label);
  const typed = activityGroups.map((g) => answers.own?.[g.id]?.trim() ?? "").filter(Boolean);
  return [...ticked, ...typed.map((t) => (t.length > 60 ? `${t.slice(0, 57)}…` : t))];
}

export type CompletenessInput = {
  basics: boolean;
  background: boolean;
  skillsConfirmed: number;
  preferences: boolean;
  interests: boolean;
  evidence: boolean;
  proofDone: number;
};

/** A simple "what's filled in" count for the profile header. */
export function profileCompleteness(c: CompletenessInput) {
  const items = [
    { id: "basics", label: "About you", done: c.basics, href: "/experience?step=basics&from=profile" },
    { id: "background", label: "Education and experience", done: c.background, href: "/experience?step=background&from=profile" },
    { id: "skills", label: "Confirmed skills", done: c.skillsConfirmed > 0, href: "/skills" },
    { id: "preferences", label: "Work preferences", done: c.preferences, href: "/preferences" },
    { id: "interests", label: "Career interests", done: c.interests, href: "/experience?step=background&from=profile" },
    { id: "evidence", label: "Links, files or accounts", done: c.evidence, href: "/experience?step=connect&from=profile" },
    { id: "proof", label: "A finished project", done: c.proofDone > 0, href: "/proof-of-work" },
  ];
  const done = items.filter((i) => i.done).length;
  return { done, total: items.length, percent: Math.round((done / items.length) * 100), next: items.find((i) => !i.done) ?? null };
}
