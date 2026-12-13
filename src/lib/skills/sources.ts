import type { AgeBand } from "@/lib/about/schema";
import type { ImportedData, PlatformId } from "@/lib/integrations/types";
import { platformCatalog } from "@/lib/integrations/platforms";
import { activitySources, type ActivityAnswers } from "@/lib/activities/schema";
import { linkTypes, type PublicLink } from "@/lib/connect/links";
import { experienceSections } from "@/lib/experience/sections";
import type { Experience } from "@/lib/experience/schema";

export const sourceKinds = ["entry", "activity", "answer", "note", "document", "image", "link", "account"] as const;
export type SourceKind = (typeof sourceKinds)[number];

/**
 * One thing the person gave us that a skill can be traced back to.
 * `concrete` sources describe or show actual work (written stories, documents, screenshots);
 * work fetched from an authorised account connection (repositories, videos) also counts as concrete.
 * The rest (ticked cards, chip answers, short notes, links we can't open, profile bios) are self-reported.
 */
export type EvidenceSource = { id: string; kind: SourceKind; label: string; text: string; concrete: boolean };

export type DiscoveryInput = {
  ageBand: AgeBand | null;
  experience: Experience;
  activities: ActivityAnswers;
  links: PublicLink[];
  documents: Array<{ id: string; kind: "cv" | "portfolio"; name: string; text: string }>;
  images: Array<{ id: string; name: string }>;
  accounts: Array<{ platform: PlatformId; data: ImportedData }>;
  /** Examples the person added on the skills page to back up a skill. */
  addedEvidence?: Array<{ skillId: string; skillName: string; text: string }>;
};

export function collectSources(input: DiscoveryInput): EvidenceSource[] {
  const sources: EvidenceSource[] = [];

  for (const s of activitySources(input.activities)) {
    sources.push({ id: s.id, kind: s.kind, label: s.label, text: s.text, concrete: false });
  }
  for (const section of experienceSections) {
    for (const e of input.experience[section.key]) {
      const text = [e.title, e.organisation, e.period, e.description].filter(Boolean).join(" — ");
      sources.push({ id: `entry:${e.id}`, kind: "entry", label: `${section.title}: ${e.title}`, text, concrete: true });
    }
  }
  for (const d of input.documents) {
    sources.push({
      id: `doc:${d.id}`,
      kind: "document",
      label: d.kind === "cv" ? `Your CV (${d.name})` : `Portfolio file (${d.name})`,
      text: d.text,
      concrete: true,
    });
  }
  for (const img of input.images) {
    sources.push({ id: `image:${img.id}`, kind: "image", label: `Portfolio image (${img.name})`, text: "", concrete: true });
  }
  for (const l of input.links) {
    sources.push({ id: `link:${l.id}`, kind: "link", label: linkTypes[l.type].label, text: `${linkTypes[l.type].label}: ${l.url}`, concrete: false });
  }
  for (const { platform, data } of input.accounts) {
    const label = platformCatalog[platform].label;
    if (data.profile.bio) {
      sources.push({ id: `account:${platform}:profile`, kind: "account", label: `${label} profile bio (connected)`, text: data.profile.bio, concrete: false });
    }
    for (const item of data.items) {
      const what = item.kind === "repository" ? "repository" : item.kind === "video" ? "video" : "profile";
      sources.push({ id: `account:${platform}:${item.id}`, kind: "account", label: `${label} ${what}: ${item.title} (connected)`, text: item.text, concrete: true });
    }
  }
  (input.addedEvidence ?? []).forEach((e, i) => {
    // Their own written example of work, like a story, so it can show a skill was demonstrated.
    sources.push({ id: `added:${e.skillId}:${i}`, kind: "entry", label: `Example you added: ${e.skillName}`, text: e.text, concrete: true });
  });
  // Career interests are what the person wants, not what they can do, so they are never evidence.
  return sources;
}
