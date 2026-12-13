import { NextResponse } from "next/server";
import { platformCatalog } from "@/lib/integrations/platforms";
import { platformIds } from "@/lib/integrations/types";
import { activityLabels, experienceGroups, preferencesSummary, profileCompleteness, skillsSummary } from "@/lib/profile/overview";
import { profileSkills } from "@/lib/skills/schema";
import { latestCareers } from "@/lib/server/careers-service";
import { connectionViews } from "@/lib/server/connections";
import { profileView } from "@/lib/server/profile-view";
import { completedProjects } from "@/lib/server/proof-service";
import { latestRoadmap } from "@/lib/server/roadmap-service";
import { findProfile } from "@/lib/server/session";
import { latestSkillAnalysis, skillReview } from "@/lib/server/skills-service";

/**
 * Everything My Profile shows beyond the basics, for the signed-in person only. Read from what is
 * already saved: nothing here runs the AI, and connection tokens never leave the server.
 */
export async function GET() {
  const row = await findProfile();
  if (!row) return NextResponse.json({ started: false });
  const [view, analysis, careers, roadmap, connections, finished] = await Promise.all([
    profileView(row),
    latestSkillAnalysis(row.id),
    latestCareers(row.id),
    latestRoadmap(row.id),
    connectionViews(row.id),
    completedProjects(row),
  ]);
  const skills = skillsSummary(analysis ? profileSkills(analysis.analysis, skillReview(row)) : []);
  const preferences = preferencesSummary(view.preferences?.result ?? null);
  const experience = experienceGroups(view.experience);
  const interests = view.experience.careerInterests;
  const accounts = platformIds.map((id) => {
    const c = connections.find((x) => x.platform === id);
    return { platform: id, label: platformCatalog[id].label, status: c?.status ?? "not_connected", displayName: c?.displayName ?? null, profileUrl: c?.profileUrl ?? null };
  });
  const a = view.about;
  const completeness = profileCompleteness({
    basics: !!a.ageBand,
    background: !!a.educationLevel || experience.length > 0,
    skillsConfirmed: skills.confirmed.length,
    preferences: !!preferences,
    interests: interests.areas.length > 0 || !!interests.notes,
    evidence: view.links.length > 0 || view.uploads.length > 0 || connections.some((c) => c.status === "connected"),
    proofDone: finished.length,
  });
  return NextResponse.json({
    started: true,
    skills,
    preferences,
    experience,
    activities: activityLabels(view.activities),
    interests,
    careers: {
      chosen: roadmap?.pathTitle ?? null,
      paths: careers?.careers.paths.map((p) => p.title) ?? [],
    },
    accounts,
    completeness,
  });
}
