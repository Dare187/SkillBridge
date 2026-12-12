import { NextResponse } from "next/server";
import { jsonError } from "@/lib/server/http";
import { findProfile } from "@/lib/server/session";
import { deleteUpload, listUploads } from "@/lib/server/uploads";

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const profile = await findProfile();
  if (!profile || !(await deleteUpload(profile.id, id))) return jsonError(404, "That file wasn't found.");
  return NextResponse.json({ uploads: await listUploads(profile.id) });
}
