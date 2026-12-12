import { NextResponse } from "next/server";
import { activityAnswersSchema, emptyActivityAnswers } from "@/lib/activities/schema";
import { aiMode } from "@/lib/ai/client";
import { activityCount } from "@/lib/discovery/readiness";
import { leadingPreferences, type PreferenceResult } from "@/lib/preferences/scoring";
import { latestCareers } from "@/lib/server/careers-service";
import { opportunitiesFor } from "@/lib/server/opportunities-service";
import { profileAbout } from "@/lib/server/profile-view";
import { latestProjects, proofFor } from "@/lib/server/proof-service";
import { roadmapProgress, roadmapsByPath, roadmapSummaries } from "@/lib/server/roadmap-service";
import { briefly, completionSteps, encouragement, roadmapFocus } from "@/lib/dashboard/summary";
import { typeInfo } from "@/lib/opportunities/catalogue";
import { findProfile } from "@/lib/server/session";
import { latestSkillAnalysis, skillReview } from "@/lib/server/skills-service";
import { profileSkills } from "@/lib/skills/schema";

/** Everything the dashboard shows, read from what is already saved. Nothing here runs the AI. */
export async function GET() {
  const row = await findProfile();
  const about = profileAbout(row);
  if (!row) return NextResponse.json({ started: false, mode: aiMode() });

  const activities = activityAnswersSchema.safeParse(row.activities ?? emptyActivityAnswers());
  const [analysis, careers, roadmaps, projects, opportunities] = await Promise.all([
    latestSkillAnalysis(row.id),
    latestCareers(row.id),
    roadmapsByPath(row.id),
    latestProjects(row.id),
    opportunitiesFor(row),
  ]);
  const skills = analysis ? profileSkills(analysis.analysis, skillReview(row)) : [];
  const proof = await proofFor(row, projects);
  const proofEntries = Object.values(proof);
  const prefs = row.preferenceResult as PreferenceResult | null;
  const roadmap = roadmapSummaries(row, roadmaps);

  const counts = {
    activities: activities.success ? activityCount(activities.data) : 0,
    skillsDiscovered: skills.length,
    skillsConfirmed: skills.filter((s) => s.confirmed).length,
    skillsAwaiting: skills.filter((s) => !s.confirmed).length,
    // "Needs more evidence" = Low confidence (score under 40), the same band shown on each skill.
    skillsNeedingEvidence: skills.filter((s) => (s.confidenceScore ?? 0) < 40).length,
    projectsActive: proofEntries.filter((p) => p.status === "in-progress").length,
    projectsDone: proofEntries.filter((p) => p.status === "done").length,
    projectsTotal: projects?.projects.projects.length ?? 0,
    opportunitiesMatched: opportunities.items.length,
    opportunitiesSaved: opportunities.saved.length,
  };

  const next = nextAction({
    hasBasics: !!about.ageBand,
    activities: counts.activities,
    preferences: !!prefs,
    skills: skills.length,
    confirmed: counts.skillsConfirmed,
    careers: !!careers,
    roadmap: roadmap[0] ?? null,
    projectsStarted: counts.projectsActive + counts.projectsDone,
  });

  const journey = {
    hasBasics: !!about.ageBand,
    activities: counts.activities,
    preferences: !!prefs,
    skills: skills.length,
    confirmed: counts.skillsConfirmed,
    careers: !!careers,
    roadmap: roadmaps.length > 0,
    projectsStarted: counts.projectsActive + counts.projectsDone,
  };
  const current = roadmaps[0] ?? null;
  const focus = current ? roadmapFocus(current.roadmap, roadmapProgress(row, current)?.done ?? []) : null;

  return NextResponse.json({
    started: true,
    mode: aiMode(),
    about: { name: about.name, location: about.location, situation: about.situation, demo: about.demo, ageBand: about.ageBand },
    counts,
    skills: skills.slice(0, 8).map((s) => ({ id: s.id, name: s.name, confirmed: s.confirmed, confidenceScore: s.confidenceScore, type: s.type })),
    preferences: prefs ? leadingPreferences(prefs).slice(0, 3).map((d) => d.summary) : null,
    careers: careers
      ? careers.careers.paths.map((p) => ({ id: p.id, title: p.title, suitability: p.suitability?.total ?? null, why: briefly(p.whyFit) }))
      : null,
    careersMode: careers?.mode ?? null,
    roadmap,
    roadmapFocus: focus,
    next,
    completion: completionSteps(journey),
    encouragement: encouragement({ ...journey, roadmapDone: !!roadmap[0] && roadmap[0].done >= roadmap[0].total }),
    projects: (projects?.projects.projects ?? []).map((p) => ({ id: p.id, title: p.title, level: p.level, hours: p.hours, status: proof[p.id]?.status ?? "not-started" })),
    // Every catalogue listing is a sample until a real feed is connected; a listing without an application link is labelled as one.
    opportunities: opportunities.items.slice(0, 3).map((o) => ({
      id: o.id,
      type: o.type,
      typeLabel: typeInfo[o.type].label,
      title: o.title,
      org: o.org,
      location: o.location,
      format: o.format,
      reason: o.reasons[0]?.text ?? null,
      sample: !o.applyUrl,
    })),
  });
}

type NextInput = {
  hasBasics: boolean;
  activities: number;
  preferences: boolean;
  skills: number;
  confirmed: number;
  careers: boolean;
  roadmap: { total: number; done: number } | null;
  projectsStarted: number;
};

function nextAction(s: NextInput): { title: string; detail: string; href: string; cta: string } {
  if (!s.hasBasics) return { title: "Tell us a little about you", detail: "Your age range helps us suggest realistic next steps.", href: "/experience", cta: "Start" };
  if (!s.activities) return { title: "Pick the things you've done", detail: "Selling, designing, organising, helping: everyday activities reveal real skills.", href: "/experience?step=activities", cta: "Choose activities" };
  if (!s.preferences) return { title: "Answer eight quick questions", detail: "How you like to work helps order your career paths. It never counts as a skill.", href: "/preferences", cta: "Answer them" };
  if (!s.skills) return { title: "Discover your skills", detail: "See exactly what we'll look at, then find the skills in it, each with evidence.", href: "/skills", cta: "Discover my skills" };
  if (!s.confirmed) return { title: "Review your skills", detail: "Confirm, edit or remove each skill so your profile is accurate.", href: "/skills", cta: "Review skills" };
  if (!s.careers) return { title: "See where your skills can take you", detail: "Two or three career paths built on your skills, with the evidence behind each.", href: "/careers", cta: "See career paths" };
  if (!s.roadmap) return { title: "Make your roadmap", detail: "A 90-day plan to learn, build and demonstrate.", href: "/roadmap", cta: "Make my roadmap" };
  if (!s.projectsStarted) return { title: "Start a proof-of-work project", detail: "A small real project gives employers something to look at.", href: "/proof-of-work", cta: "See projects" };
  if (s.roadmap.done < s.roadmap.total) return { title: "Keep going with your roadmap", detail: `${s.roadmap.done} of ${s.roadmap.total} tasks done.`, href: "/roadmap", cta: "Open roadmap" };
  return { title: "Look at opportunities", detail: "Sample listings matched to your skills and paths.", href: "/opportunities", cta: "See opportunities" };
}
