import { NextResponse } from "next/server";
import { allProgressSchema } from "@/lib/roadmap/schema";
import { buildReport } from "@/lib/report/build";
import { applicationOf, profileSkills } from "@/lib/skills/schema";
import { hasProof, projectProofSchema } from "@/lib/proof/schema";
import { latestCareers } from "@/lib/server/careers-service";
import { latestInsights } from "@/lib/server/insights-service";
import { savedIds } from "@/lib/server/opportunities-service";
import { profileView } from "@/lib/server/profile-view";
import { roadmapsByPath } from "@/lib/server/roadmap-service";
import { findProfile } from "@/lib/server/session";
import { latestSkillAnalysis, skillReview } from "@/lib/server/skills-service";

/** The final career discovery report, assembled from the person's saved results. */
export async function GET() {
  const row = await findProfile();
  const view = await profileView(row);
  if (!row) {
    return NextResponse.json({
      report: buildReport({ ageBand: null, experience: view.experience, preferences: null, skills: [], insights: null, careers: null, roadmaps: [], progress: {}, proofDone: 0, savedOpportunities: 0 }),
    });
  }
  const [analysis, insights, careers, roadmaps] = await Promise.all([
    latestSkillAnalysis(row.id),
    latestInsights(row.id),
    latestCareers(row.id),
    roadmapsByPath(row.id),
  ]);
  const skills = profileSkills(analysis?.analysis ?? null, skillReview(row)).map((s) => ({
    id: s.id,
    name: s.name,
    category: s.category,
    type: s.type,
    level: s.level,
    confirmed: s.confirmed,
    hidden: s.hidden,
    transferableTo: s.transferableTo,
    explanation: s.explanation,
    application: applicationOf(s),
    confidence: s.confidence,
    confidenceScore: s.confidenceScore ?? null,
    sources: s.evidence.length ? [...new Set(s.evidence.map((e) => e.label))].slice(0, 3) : ["You added this yourself"],
  }));
  const progress = allProgressSchema.safeParse(row.roadmapProgress);
  const proof = projectProofSchema.safeParse(row.projectProof);
  const proofDone = proof.success ? Object.values(proof.data.items).filter((e) => e.status === "done" && hasProof(e)).length : 0;
  const report = buildReport({
    ageBand: view.about.ageBand,
    experience: view.experience,
    preferences: view.preferences?.result ?? null,
    skills,
    insights,
    careers,
    // A roadmap built on a since-disconnected account isn't presented as a current plan.
    roadmaps: roadmaps.filter((r) => !r.withdrawn),
    progress: progress.success ? progress.data : {},
    proofDone,
    savedOpportunities: savedIds(row).length,
  });
  return NextResponse.json({ report });
}
