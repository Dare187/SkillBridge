/**
 * The final career discovery report (spec Part 7). Assembled from what is already saved: no new AI call,
 * so it never says more than the earlier, validated steps did. The starting point and next steps are rules.
 */
import { ageBands, type AgeBand } from "@/lib/about/schema";
import type { CareerPath, Difficulty, StoredCareers } from "@/lib/careers/schema";
import { experienceSections } from "@/lib/experience/sections";
import type { Experience } from "@/lib/experience/schema";
import type { StoredInsights } from "@/lib/insights/schema";
import type { PreferenceResult } from "@/lib/preferences/scoring";
import type { StoredRoadmap } from "@/lib/roadmap/schema";
import { applicationInfo, skillCategories, type ApplicationLevel, type Confidence, type SkillLevel, type SkillType } from "@/lib/skills/schema";

export type ReportSkill = {
  id: string;
  name: string;
  category: string;
  type: SkillType;
  level: SkillLevel;
  confirmed: boolean;
  hidden: boolean;
  transferableTo: string | null;
  explanation: string;
  application: ApplicationLevel;
  confidence: Confidence;
  confidenceScore: number | null;
  /** Where the evidence came from, e.g. "Informal work: Family shop". */
  sources: string[];
};

export type ReportInput = {
  ageBand: AgeBand | null;
  experience: Experience;
  preferences: PreferenceResult | null;
  skills: ReportSkill[];
  insights: StoredInsights | null;
  careers: StoredCareers | null;
  roadmaps: StoredRoadmap[];
  /** Ticked tasks per roadmap id. */
  progress: Record<string, string[]>;
  proofDone: number;
  savedOpportunities: number;
};

export type NextStep = { title: string; detail: string; href: string };

const difficultyRank: Record<Difficulty, number> = { low: 0, moderate: 1, high: 2 };
const readinessRank = { "strong-start": 0, "some-groundwork": 1, "bigger-step": 2 } as const;

/** Best suitability first; ties go to the easier move, then the person's interests. */
export function startingPoint(paths: CareerPath[]): { path: CareerPath; reasons: string[] } | null {
  if (!paths.length) return null;
  const sorted = [...paths].sort((a, b) => {
    const s = (b.suitability?.total ?? 0) - (a.suitability?.total ?? 0);
    if (s) return s;
    const d = difficultyRank[a.difficulty?.level ?? "moderate"] - difficultyRank[b.difficulty?.level ?? "moderate"];
    if (d) return d;
    const r = readinessRank[a.readiness] - readinessRank[b.readiness];
    if (r) return r;
    return Number(b.matchesInterest) - Number(a.matchesInterest);
  });
  const path = sorted[0];
  const reasons: string[] = [];
  if (path.suitability && sorted.length > 1) reasons.push(`It has the highest indicative suitability score of your paths (${path.suitability.total}/100).`);
  if (path.difficulty) reasons.push(`The move is rated ${path.difficulty.level} difficulty: ${path.difficulty.reason}`);
  reasons.push(`You already have ${path.matchedSkills.length} of the skills it uses.`);
  if (path.matchesInterest) reasons.push("It sits in an area you said interests you.");
  return { path, reasons };
}

/** Three to five concrete steps, from what is still missing to what to do this week. */
export function nextSteps(input: ReportInput, start: CareerPath | null): NextStep[] {
  const steps: NextStep[] = [];
  const unconfirmed = input.skills.filter((s) => !s.confirmed && s.type !== "inferred").length;
  if (unconfirmed > 0) {
    steps.push({ title: "Check your skills", detail: `Confirm, edit or remove the ${unconfirmed} skill${unconfirmed === 1 ? "" : "s"} you haven't reviewed yet, so the rest of the report rests on what you agree with.`, href: "/skills" });
  }
  if (start) {
    const roadmap = input.roadmaps.find((r) => r.pathId === start.id);
    if (!roadmap) {
      steps.push({ title: `Make your 90-day roadmap for ${start.title}`, detail: "Pick how many hours a week you can give and get a week-by-week plan.", href: "/roadmap" });
    } else {
      const done = new Set(input.progress[roadmap.id] ?? []);
      const next = roadmap.roadmap.phases.flatMap((p) => p.weeks.flatMap((w) => w.tasks.map((t) => ({ ...t, week: w.week })))).find((t) => !done.has(t.id));
      if (next) steps.push({ title: `This week: ${next.title}`, detail: `Week ${next.week} of your ${start.title} roadmap. ${next.detail}`, href: "/roadmap" });
    }
    const essential = start.gaps.find((g) => g.importance === "essential") ?? start.gaps[0];
    if (essential) steps.push({ title: `Start building ${essential.name.toLowerCase()}`, detail: essential.howToBuild, href: "/careers" });
  }
  if (input.proofDone === 0) {
    steps.push({ title: "Finish one project and save the proof", detail: "A short write-up, a link or a photo of real work counts for more than a list of skills.", href: "/proof-of-work" });
  }
  if (input.savedOpportunities === 0) {
    steps.push({ title: "Save one opportunity to aim for", detail: "Pick a course, community or opening that matches your starting point.", href: "/opportunities" });
  }
  if (steps.length < 3) {
    steps.push({ title: "Talk your plan through with someone", detail: "Share this report with a mentor, teacher or friend in the field and ask what they'd change.", href: "/report" });
  }
  return steps.slice(0, 5);
}

export function buildReport(input: ReportInput) {
  const paths = input.careers?.careers.paths ?? [];
  const start = startingPoint(paths);
  const sections = experienceSections
    .map((s) => ({ key: s.key, title: s.title, entries: input.experience[s.key].map((e) => ({ title: e.title, organisation: e.organisation, period: e.period })) }))
    .filter((s) => s.entries.length);
  const byCategory = skillCategories
    .map((category) => ({ category, skills: input.skills.filter((s) => s.category === category) }))
    .filter((c) => c.skills.length);
  const other = input.skills.filter((s) => !(skillCategories as readonly string[]).includes(s.category));
  if (other.length) byCategory.push({ category: "Other" as (typeof skillCategories)[number], skills: other });

  return {
    profile: {
      ageBand: ageBands.find((a) => a.id === input.ageBand)?.label ?? null,
      summary: input.insights?.insights.summary ?? null,
      experience: sections,
      interests: input.experience.careerInterests.areas,
      interestNotes: input.experience.careerInterests.notes,
      setting: input.preferences?.setting.label ?? null,
    },
    personality: {
      preferences: input.preferences?.dimensions ?? [],
      traits: input.insights?.insights.traitProfile ?? null,
    },
    strengths: {
      themes: input.insights?.insights.strengths ?? [],
      byCategory,
      transferable: input.skills.filter((s) => s.transferableTo || s.hidden).slice(0, 8),
      /** Every skill, strongest evidence first: what they know, what they can do, and how sure we are. */
      evidence: [...input.skills].sort(
        (a, b) => applicationInfo[b.application].n - applicationInfo[a.application].n || (b.confidenceScore ?? 0) - (a.confidenceScore ?? 0),
      ),
    },
    careers: paths,
    careersIntro: input.careers?.careers.intro ?? null,
    roadmaps: paths.map((p) => ({ pathId: p.id, pathTitle: p.title, roadmap: input.roadmaps.find((r) => r.pathId === p.id) ?? null })),
    startingPoint: start ? { pathId: start.path.id, title: start.path.title, reasons: start.reasons } : null,
    nextSteps: nextSteps(input, start?.path ?? null),
    skillNames: Object.fromEntries(input.skills.map((s) => [s.id, s.name])),
    skillApplications: Object.fromEntries(input.skills.map((s) => [s.id, s.application])) as Record<string, ApplicationLevel>,
    mode: input.careers?.mode ?? input.insights?.mode ?? null,
    missing: [
      ...(input.skills.length ? [] : ["skills"]),
      ...(input.preferences ? [] : ["preferences"]),
      ...(input.insights ? [] : ["insights"]),
      ...(paths.length ? [] : ["careers"]),
    ] as Array<"skills" | "preferences" | "insights" | "careers">,
  };
}

export type Report = ReturnType<typeof buildReport>;
