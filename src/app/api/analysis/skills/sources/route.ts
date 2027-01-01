import { NextResponse } from "next/server";
import { canShareEvidence, isMinor } from "@/lib/about/schema";
import { aiMode, AI_MODEL } from "@/lib/ai/client";
import { collectSources } from "@/lib/skills/sources";
import { discoveryInput, latestSkillAnalysis, skillsEngine } from "@/lib/server/skills-service";
import { profileAbout, profileView } from "@/lib/server/profile-view";
import { findProfile } from "@/lib/server/session";

export type SourceGroup = { key: string; label: string; items: string[]; note: string };

/**
 * Exactly what the skills analysis will read, grouped for the person to see before and while it runs.
 * Nothing here is invented: each group is built from the same sources the analysis receives.
 */
export async function GET() {
  const row = await findProfile();
  const mode = aiMode();
  // Once there's a result, this describes what made it; before that, what will be used.
  const last = row ? await latestSkillAnalysis(row.id) : null;
  const cloudflare = last ? last.engine === "cloudflare" : !!row && skillsEngine(profileAbout(row)) === "cloudflare";
  const engine = cloudflare ? { kind: "cloudflare", label: "AI model on Cloudflare" } : mode === "live" ? { kind: "ai", label: `AI model (${AI_MODEL}) on our server` } : { kind: "rules", label: "Prepared demo rules (no AI is called)" };
  if (!row) return NextResponse.json({ groups: [], engine, excluded: [] });

  const input = await discoveryInput(row);
  const sources = collectSources(input);
  const view = await profileView(row);
  const by = (kinds: string[]) => sources.filter((s) => kinds.includes(s.kind));
  const groups: SourceGroup[] = [
    { key: "activities", label: "Activities you selected", items: by(["activity"]).map((s) => s.text.replace(/\.$/, "")), note: "Self-reported: you told us you've done these." },
    { key: "answers", label: "Your follow-up answers and notes", items: by(["answer", "note"]).map((s) => s.text), note: "Used to tell knowing about something from doing it." },
    { key: "stories", label: "Stories in your own words", items: by(["entry"]).map((s) => s.label), note: "Concrete detail here can show a skill." },
    { key: "files", label: "CV, portfolio and screenshots", items: by(["document", "image"]).map((s) => s.label), note: cloudflare ? "The text is read by the AI. Images aren't looked at." : mode === "live" ? "Read on our server." : "Demo rules read document text; images are not looked at." },
    { key: "links", label: "Profile and project links", items: by(["link"]).map((s) => s.label), note: "We don't open links or scrape accounts. A link counts as self-reported." },
    { key: "accounts", label: "Accounts you connected", items: by(["account"]).map((s) => s.label), note: "Only information you authorised. Followers, likes and views are never used." },
  ].filter((g) => g.items.length);

  const excluded: string[] = [];
  if (view.preferences) excluded.push("Your work preferences: used to rank career paths later, never as proof of a skill.");
  if (view.experience.careerInterests.areas.length) excluded.push("Your career interests: what you want, not what you can do.");
  if (isMinor(view.about.ageBand) && !canShareEvidence(view.about)) excluded.push("Files, links and accounts: left out until a parent or guardian agrees.");
  return NextResponse.json({ groups, engine, excluded });
}
