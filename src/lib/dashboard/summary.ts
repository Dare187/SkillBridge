import { phaseInfo, type PhaseId, type Roadmap } from "@/lib/roadmap/schema";

/**
 * Pure helpers that turn saved data into what the dashboard shows. Nothing here invents progress:
 * every value is read from what the person has actually done or saved.
 */

export type CompletionStep = { id: string; label: string; done: boolean; href: string };

export type CompletionInput = {
  hasBasics: boolean;
  activities: number;
  preferences: boolean;
  skills: number;
  confirmed: number;
  careers: boolean;
  roadmap: boolean;
  projectsStarted: number;
};

/** The journey steps, in order, and whether each is done. Completion = steps done / steps. */
export function completionSteps(s: CompletionInput): CompletionStep[] {
  return [
    { id: "basics", label: "About you", done: s.hasBasics, href: "/experience" },
    { id: "activities", label: "Things you've done", done: s.activities > 0, href: "/experience?step=activities" },
    { id: "preferences", label: "How you like to work", done: s.preferences, href: "/preferences" },
    { id: "skills", label: "Skills discovered", done: s.skills > 0, href: "/skills" },
    { id: "confirmed", label: "Skills confirmed", done: s.confirmed > 0, href: "/skills" },
    { id: "careers", label: "Career paths", done: s.careers, href: "/careers" },
    { id: "roadmap", label: "90-day roadmap", done: s.roadmap, href: "/roadmap" },
    { id: "proof", label: "Proof-of-work project", done: s.projectsStarted > 0, href: "/proof-of-work" },
  ];
}

export type RoadmapFocus = {
  phase: { id: PhaseId; label: string; days: string } | null;
  nextTask: { id: string; title: string; week: number; hours: number; kind: string } | null;
};

/** The phase the person is in (the phase of their first unticked task) and that task. All ticked: no next task. */
export function roadmapFocus(roadmap: Roadmap, done: Iterable<string>): RoadmapFocus {
  const ticked = new Set(done);
  for (const p of roadmap.phases) {
    for (const w of p.weeks) {
      for (const t of w.tasks) {
        if (!ticked.has(t.id)) {
          return {
            phase: { id: p.phase, label: phaseInfo[p.phase].label, days: phaseInfo[p.phase].days },
            nextTask: { id: t.id, title: t.title, week: w.week, hours: t.hours, kind: t.kind },
          };
        }
      }
    }
  }
  return { phase: null, nextTask: null };
}

/** A short, honest encouragement that matches where the person is. It never states a number. */
export function encouragement(s: CompletionInput & { roadmapDone: boolean }): string {
  if (!s.activities) return "The things you already do every day count. Let's find the skills in them.";
  if (!s.skills) return "You've shared real experience. Next, let's turn it into skills, each with evidence.";
  if (!s.confirmed) return "Your skills are waiting for you. Check each one so your profile is truly yours.";
  if (!s.careers) return "You've uncovered real skills. Now see where they can take you.";
  if (!s.roadmap) return "You know your direction. A 90-day plan turns it into steady, practical steps.";
  if (!s.projectsStarted) return "Learning sticks when you build something. A small project is a great next step.";
  if (!s.roadmapDone) return "Small, steady steps add up. Keep building, one task at a time.";
  return "You've built a strong foundation. Keep showing what you can do.";
}

/** First sentence of a longer explanation, cut at a word boundary if it is still long. */
export function briefly(text: string, max = 160): string {
  const first = text.trim().split(/(?<=[.!?])\s+/)[0] ?? "";
  if (first.length <= max) return first;
  const cut = first.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:]$/, "")}…`;
}

/**
 * What the completion ring measures: progress through the eight SkillBridge journey steps.
 * It says nothing about skill level or employability.
 */
export const COMPLETION_NOTE = "Steps of the SkillBridge journey you've completed. This isn't a measure of your skills or employability.";

export function completionLabel(done: number, total: number): string {
  return `${done} of ${total} SkillBridge journey steps complete`;
}

type CatalogueListing = {
  id: string;
  type: string;
  title: string;
  org: string;
  location: string;
  format: string;
  reasons: Array<{ text: string }>;
  applyUrl?: string | null;
  source?: { provider: string; sample: boolean };
};

/**
 * A matched listing as the dashboard shows it. A listing is labelled a sample unless a real provider
 * says otherwise, so the built-in catalogue is always marked, even if it carries an application link.
 */
export function dashboardOpportunity(o: CatalogueListing, typeLabel: string) {
  return {
    id: o.id,
    type: o.type,
    typeLabel,
    title: o.title,
    org: o.org,
    location: o.location,
    format: o.format,
    reason: o.reasons[0]?.text ?? null,
    sample: o.source?.sample !== false,
  };
}
