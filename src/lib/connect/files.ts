/** Upload rules shared by the browser (early feedback) and the server (enforced). */
export const uploadRules = {
  cv: {
    label: "CV",
    maxFiles: 1,
    maxBytes: 4 * 1024 * 1024,
    accept: ".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    types: ["pdf", "docx"],
    hint: "PDF or Word (.docx), up to 4 MB",
  },
  portfolio: {
    label: "Portfolio",
    maxFiles: 6,
    maxBytes: 4 * 1024 * 1024,
    accept: ".pdf,.docx,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp",
    types: ["pdf", "docx", "png", "jpg", "webp"],
    hint: "PDF, Word or screenshots (PNG, JPG, WebP), up to 4 MB each, 6 files",
  },
  // Proof for proof-of-work projects. Linked to a project from the projects page.
  proof: {
    label: "Proof",
    maxFiles: 12,
    maxBytes: 4 * 1024 * 1024,
    accept: ".pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp",
    types: ["pdf", "png", "jpg", "webp"],
    hint: "Photos, screenshots or a PDF, up to 4 MB each",
  },
} as const;

export type UploadKind = keyof typeof uploadRules;
export type FileType = "pdf" | "docx" | "png" | "jpg" | "webp";

export const mimeFor: Record<FileType, string> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  png: "image/png",
  jpg: "image/jpeg",
  webp: "image/webp",
};

/** Identify a file by its first bytes, not its name or the browser's claim. */
export function sniffFileType(bytes: Uint8Array): FileType | null {
  const startsWith = (sig: number[], offset = 0) => sig.every((b, i) => bytes[offset + i] === b);
  if (startsWith([0x25, 0x50, 0x44, 0x46, 0x2d])) return "pdf"; // %PDF-
  if (startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "png";
  if (startsWith([0xff, 0xd8, 0xff])) return "jpg";
  if (startsWith([0x52, 0x49, 0x46, 0x46]) && startsWith([0x57, 0x45, 0x42, 0x50], 8)) return "webp";
  if (startsWith([0x50, 0x4b, 0x03, 0x04])) return "docx"; // ZIP container; confirmed as Word when text is extracted
  return null;
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}
