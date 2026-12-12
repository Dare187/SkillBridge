import { NextResponse } from "next/server";
import { jsonError } from "@/lib/server/http";
import { findProfile } from "@/lib/server/session";
import { deleteUpload, listUploadRows, listUploads, uploadContent } from "@/lib/server/uploads";

/** Open one of your own files. Only the owner's cookie can reach it; the type was checked on upload. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const profile = await findProfile();
  if (!profile) return jsonError(404, "That file wasn't found.");
  const meta = (await listUploadRows(profile.id)).find((u) => u.id === id);
  const content = meta ? await uploadContent(profile.id, id) : null;
  if (!meta || !content) return jsonError(404, "That file wasn't found.");
  return new NextResponse(new Uint8Array(content), {
    headers: {
      "Content-Type": meta.mimeType,
      "Content-Disposition": `inline; filename="${encodeURIComponent(meta.originalName)}"`,
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox",
      "Cache-Control": "private, no-store",
    },
  });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const profile = await findProfile();
  if (!profile || !(await deleteUpload(profile.id, id))) return jsonError(404, "That file wasn't found.");
  return NextResponse.json({ uploads: await listUploads(profile.id) });
}
