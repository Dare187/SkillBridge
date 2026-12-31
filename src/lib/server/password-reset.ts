import "server-only";
import { and, count, eq, gt, lt } from "drizzle-orm";
import { hashPassword } from "@/lib/auth/password";
import { getDb, schema } from "@/lib/db";
import { randomToken, sha256 } from "@/lib/integrations/crypto";
import { findUserByEmail } from "./accounts";
import { sendEmail, siteUrl } from "./email";

/** Password reset links: random, single use, one hour, and only a SHA-256 of each is stored. */
export const RESET_MINUTES = 60;
const MAX_PER_HOUR = 3;

const iso = (ms: number) => new Date(ms).toISOString();

/** A new link token for an account, or null when there is no such account or it has asked too often. */
export async function createReset(email: string): Promise<{ token: string; email: string } | null> {
  const user = await findUserByEmail(email);
  if (!user) return null;
  const db = await getDb();
  const now = Date.now();
  await db.delete(schema.passwordResets).where(lt(schema.passwordResets.createdAt, iso(now - 86_400_000)));
  const [{ n }] = await db
    .select({ n: count() })
    .from(schema.passwordResets)
    .where(and(eq(schema.passwordResets.userId, user.id), gt(schema.passwordResets.createdAt, iso(now - 3_600_000))));
  if (Number(n) >= MAX_PER_HOUR) return null;
  const token = randomToken(32);
  await db.insert(schema.passwordResets).values({ tokenHash: sha256(token), userId: user.id, createdAt: iso(now), expiresAt: iso(now + RESET_MINUTES * 60_000) });
  return { token, email: user.email };
}

/** The token goes after a #, which browsers never send to a server, so it stays out of logs. */
export const resetLink = (site: string, token: string) => `${site}/reset-password#${token}`;

/** Email a reset link if the account exists. Says nothing to the caller either way. */
export async function emailReset(email: string) {
  const site = siteUrl();
  const reset = site ? await createReset(email) : null;
  if (!site || !reset) return;
  await sendEmail({
    to: reset.email,
    subject: "Reset your SkillBridge password",
    text: [
      "Hello,",
      "Someone asked to reset the password for your SkillBridge account. To choose a new one, open this link within an hour:",
      resetLink(site, reset.token),
      "If this wasn't you, ignore this email. Your password stays the same.",
      "SkillBridge",
    ].join("\n\n"),
  });
}

/**
 * Set a new password from a link. Uses the link up, cancels the account's other links, signs out every
 * browser and lifts any pause from wrong passwords. False when the link is unknown, used or too old.
 */
export async function resetPassword(token: string, password: string): Promise<boolean> {
  const passwordHash = await hashPassword(password);
  const db = await getDb();
  return db.transaction(async (tx) => {
    const now = iso(Date.now());
    // Deleting it first means that two requests with the same link can't both succeed.
    const [used] = await tx
      .delete(schema.passwordResets)
      .where(and(eq(schema.passwordResets.tokenHash, sha256(token)), gt(schema.passwordResets.expiresAt, now)))
      .returning({ userId: schema.passwordResets.userId });
    if (!used) return false;
    await tx.update(schema.users).set({ passwordHash, failedLogins: 0, lockedUntil: null, updatedAt: now }).where(eq(schema.users.id, used.userId));
    await tx.delete(schema.passwordResets).where(eq(schema.passwordResets.userId, used.userId));
    await tx.delete(schema.authSessions).where(eq(schema.authSessions.userId, used.userId));
    return true;
  });
}
