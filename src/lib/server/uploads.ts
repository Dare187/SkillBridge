import "server-only";
import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { and, asc, eq } from "drizzle-orm";
import { getDb, schema, uploadsDir } from "@/lib/db";
import { zipLooksSafe } from "@/lib/connect/zip-guard";
import { mimeFor, sniffFileType, uploadRules, type FileType, type UploadKind } from "@/lib/connect/files";

const MAX_TEXT = 20_000;

export class UploadError extends Error {
  constructor(message: string, public readonly status = 422) {
    super(message);
  }
}

export type UploadView = {
  id: string;
  kind: UploadKind;
  name: string;
  sizeBytes: number;
  mimeType: string;
  hasText: boolean;
  createdAt: string;
};

function toView(row: typeof schema.uploads.$inferSelect): UploadView {
  return {
    id: row.id,
    kind: row.kind as UploadKind,
    name: row.originalName,
    sizeBytes: row.sizeBytes,
    mimeType: row.mimeType,
    hasText: !!row.extractedText,
    createdAt: row.createdAt,
  };
}

export function listUploadRows(profileId: string) {
  return getDb().select().from(schema.uploads).where(eq(schema.uploads.profileId, profileId)).orderBy(asc(schema.uploads.createdAt)).all();
}

export function listUploads(profileId: string): UploadView[] {
  return listUploadRows(profileId).map(toView);
}

async function extractText(type: FileType, bytes: Uint8Array): Promise<string | null> {
  if (type === "docx") {
    if (!zipLooksSafe(bytes)) throw new UploadError("That file isn't a valid Word document.");
    const mammoth = await import("mammoth");
    try {
      const { value } = await mammoth.extractRawText({ buffer: Buffer.from(bytes) });
      return value;
    } catch {
      throw new UploadError("That file isn't a valid Word document.");
    }
  }
  if (type === "pdf") {
    const { extractText: pdfText, getDocumentProxy } = await import("unpdf");
    try {
      const pdf = await getDocumentProxy(new Uint8Array(bytes));
      const { text } = await pdfText(pdf, { mergePages: true });
      return text;
    } catch {
      throw new UploadError("We couldn't read that PDF. It may be damaged or password-protected.");
    }
  }
  return null;
}

/** A safe display name: no path parts, no control characters, limited length. */
function cleanName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? "file";
  return base.replace(/[\u0000-\u001f\u007f<>:"|?*]/g, "").slice(0, 120) || "file";
}

export async function saveUpload(profileId: string, kind: UploadKind, file: File): Promise<UploadView> {
  const rules = uploadRules[kind];
  if (file.size === 0) throw new UploadError("That file is empty.");
  if (file.size > rules.maxBytes) throw new UploadError(`That file is too large. The limit is ${rules.maxBytes / 1024 / 1024} MB.`, 413);

  const existing = listUploadRows(profileId).filter((u) => u.kind === kind);
  // A CV is replaced; portfolio files accumulate up to the limit.
  if (rules.maxFiles > 1 && existing.length >= rules.maxFiles) {
    throw new UploadError(`You can upload up to ${rules.maxFiles} ${rules.label.toLowerCase()} files. Remove one first.`, 409);
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniffFileType(bytes);
  if (!type || !(rules.types as readonly string[]).includes(type)) {
    throw new UploadError(`That file type isn't supported here. Use ${rules.hint.split(",")[0]}.`, 415);
  }

  const text = await extractText(type, bytes);
  const id = randomUUID();
  const dir = path.join(/*turbopackIgnore: true*/ uploadsDir(), profileId);
  await fs.mkdir(dir, { recursive: true, mode: 0o700 });
  const storagePath = path.join(/*turbopackIgnore: true*/ dir, `${id}.${type}`);
  await fs.writeFile(storagePath, bytes, { mode: 0o600 });

  const row = {
    id,
    profileId,
    kind,
    originalName: cleanName(file.name),
    mimeType: mimeFor[type],
    sizeBytes: bytes.byteLength,
    storagePath,
    extractedText: text ? text.replace(/\s+\n/g, "\n").trim().slice(0, MAX_TEXT) || null : null,
    createdAt: new Date().toISOString(),
  };
  getDb().insert(schema.uploads).values(row).run();

  if (rules.maxFiles === 1) for (const old of existing) await deleteUpload(profileId, old.id);
  return toView(row);
}

export async function deleteUpload(profileId: string, id: string): Promise<boolean> {
  const row = getDb()
    .select()
    .from(schema.uploads)
    .where(and(eq(schema.uploads.profileId, profileId), eq(schema.uploads.id, id)))
    .get();
  if (!row) return false;
  getDb().delete(schema.uploads).where(eq(schema.uploads.id, id)).run();
  await fs.rm(row.storagePath, { force: true });
  return true;
}
