import { NextResponse } from "next/server";
import { isMinor } from "@/lib/about/schema";
import { ownSkillsSchema } from "@/lib/opportunities/own-skills";
import { jsonError, readJson } from "@/lib/server/http";
import { setOwnSkills } from "@/lib/server/learn-service";
import { opportunitiesFor } from "@/lib/server/opportunities-service";
import { profileAbout } from "@/lib/server/profile-view";
import { findProfile, getOrCreateProfile, updateProfile } from "@/lib/server/session";

/** Save the skills someone already has, and their age range, then match opportunities to them. */
export async function PUT(request: Request) {
  const { data, error } = await readJson(request, ownSkillsSchema);
  if (error) return error;
  const row = await getOrCreateProfile();
  const about = profileAbout(row);
  if (about.ageBand !== data.ageBand) {
    await updateProfile(row.id, { about: { ...about, ageBand: data.ageBand, guardianConsent: isMinor(data.ageBand) ? about.guardianConsent : null } });
  }
  await setOwnSkills(row, data.skills);
  const fresh = await findProfile();
  return fresh ? NextResponse.json(await opportunitiesFor(fresh)) : jsonError(500, "Something went wrong. Please try again.");
}
