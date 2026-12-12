import { NextResponse } from "next/server";
import { z } from "zod";
import { ageBands, aboutSchema, guardianConsentSchema, isMinor } from "@/lib/about/schema";
import { readJson } from "@/lib/server/http";
import { getOrCreateProfile, updateProfile } from "@/lib/server/session";
import { profileAbout } from "@/lib/server/profile-view";

const updateSchema = z.union([
  z.object({ ageBand: z.enum(ageBands.map((a) => a.id) as [string, ...string[]]) }),
  z.object({ guardianConsent: guardianConsentSchema }),
  z.object({ guardianConsent: z.null() }),
]);

/** Save the age band, or record / withdraw guardian consent. */
export async function PUT(request: Request) {
  const { data, error } = await readJson(request, updateSchema);
  if (error) return error;
  const profile = await getOrCreateProfile();
  const about = profileAbout(profile);

  if ("ageBand" in data) {
    about.ageBand = data.ageBand as typeof about.ageBand;
    // Consent only applies to minors; drop it when the age band changes to an adult one.
    if (!isMinor(about.ageBand)) about.guardianConsent = null;
  } else {
    about.guardianConsent = data.guardianConsent ? { ...data.guardianConsent, at: new Date().toISOString() } : null;
  }

  const saved = aboutSchema.parse(about);
  await updateProfile(profile.id, { about: saved });
  return NextResponse.json({ about: saved });
}
