import { NextResponse } from "next/server";
import { uploadRules, type UploadKind } from "@/lib/connect/files";
import { jsonError } from "@/lib/server/http";
import { findProfile, getOrCreateProfile } from "@/lib/server/session";
import { canShareEvidence } from "@/lib/about/schema";
import { profileAbout } from "@/lib/server/profile-view";
import { listUploads, saveUpload, UploadError } from "@/lib/server/uploads";

export async function GET() {
  const profile = await findProfile();
  return NextResponse.json({ uploads: profile ? await listUploads(profile.id) : [] });
}

export async function POST(request: Request) {
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > 5 * 1024 * 1024) return jsonError(413, "That file is too large. The limit is 4 MB.");

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return jsonError(400, "We couldn't read that upload. Please try again.");
  }
  const kind = form.get("kind");
  const file = form.get("file");
  if (typeof kind !== "string" || !(kind in uploadRules)) return jsonError(400, "Unknown upload type.");
  if (!(file instanceof File)) return jsonError(400, "Choose a file to upload.");

  const profile = await getOrCreateProfile();
  if (!canShareEvidence(profileAbout(profile))) {
    return jsonError(403, "Ask a parent or guardian to agree before you share files or links.");
  }
  try {
    const upload = await saveUpload(profile.id, kind as UploadKind, file);
    return NextResponse.json({ upload, uploads: await listUploads(profile.id) }, { status: 201 });
  } catch (error) {
    if (error instanceof UploadError) return jsonError(error.status, error.message);
    console.error("[uploads]", error);
    return jsonError(500, "The upload failed. Please try again.");
  }
}
