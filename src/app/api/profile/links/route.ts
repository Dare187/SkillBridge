import { NextResponse } from "next/server";
import { linksSchema } from "@/lib/connect/links";
import { canShareEvidence } from "@/lib/about/schema";
import { jsonError, readJson } from "@/lib/server/http";
import { profileAbout } from "@/lib/server/profile-view";
import { getOrCreateProfile, updateProfile } from "@/lib/server/session";

export async function PUT(request: Request) {
  const { data, error } = await readJson(request, linksSchema);
  if (error) return error;
  const profile = await getOrCreateProfile();
  // Removing links is always allowed; adding needs a guardian's agreement for under-18s.
  const existing = (profile.links as { links?: unknown[] } | null)?.links?.length ?? 0;
  if (data.links.length > existing && !canShareEvidence(profileAbout(profile))) {
    return jsonError(403, "Ask a parent or guardian to agree before you share files or links.");
  }
  await updateProfile(profile.id, { links: data });
  return NextResponse.json({ links: data.links });
}
