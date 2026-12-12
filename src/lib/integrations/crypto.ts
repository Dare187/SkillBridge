import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

/**
 * Tokens are encrypted at rest with AES-256-GCM. The key comes from SKILLBRIDGE_TOKEN_KEY
 * (32 random bytes, base64), e.g. `openssl rand -base64 32`. Without a valid key,
 * account connections stay disabled rather than storing tokens in plain text.
 */
function key(): Buffer | null {
  const raw = process.env.SKILLBRIDGE_TOKEN_KEY?.trim();
  if (!raw) return null;
  const buf = Buffer.from(raw, "base64");
  return buf.length === 32 ? buf : null;
}

export const tokenKeyConfigured = () => key() !== null;

export function encrypt(plain: string): string {
  const k = key();
  if (!k) throw new Error("SKILLBRIDGE_TOKEN_KEY is not configured");
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", k, iv);
  const data = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return ["v1", iv.toString("base64url"), cipher.getAuthTag().toString("base64url"), data.toString("base64url")].join(".");
}

export function decrypt(value: string): string {
  const k = key();
  if (!k) throw new Error("SKILLBRIDGE_TOKEN_KEY is not configured");
  const [version, iv, tag, data] = value.split(".");
  if (version !== "v1" || !iv || !tag || !data) throw new Error("Unrecognised token format");
  const decipher = createDecipheriv("aes-256-gcm", k, Buffer.from(iv, "base64url"));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(data, "base64url")), decipher.final()]).toString("utf8");
}

export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
export const randomToken = (bytes = 32) => randomBytes(bytes).toString("base64url");
