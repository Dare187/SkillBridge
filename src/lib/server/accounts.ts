import "server-only";
import { randomUUID } from "node:crypto";
import { count, eq, lt } from "drizzle-orm";
import { aboutSchema, isMinor } from "@/lib/about/schema";
import { burnPasswordCheck, hashPassword, verifyPassword } from "@/lib/auth/password";
import { getDb, schema } from "@/lib/db";
import type { ProfileRow, UserRow } from "@/lib/db/schema";
import { randomToken, sha256 } from "@/lib/integrations/crypto";

/**
 * Accounts, without cookies (the cookie layer is in session.ts, so this file can be tested directly).
 *
 * The profile stays the unit of data. An account owns one profile; signing up attaches the visitor's
 * current guest profile so nothing they already did is lost.
 */

export const SESSION_DAYS = 30;
const MAX_FAILED = 5;
const LOCK_MINUTES = 15;

export type AuthErrorCode = "email_taken" | "invalid_login" | "locked" | "guardian_required" | "google_email_unverified" | "google_email_taken";

const messages: Record<AuthErrorCode, string> = {
  email_taken: "An account with this email already exists. Sign in instead.",
  invalid_login: "That email and password don't match an account.",
  locked: `Too many attempts. For your safety, sign-in is paused for ${LOCK_MINUTES} minutes.`,
  guardian_required: "Because you're under 18, a parent or guardian needs to agree before you create an account.",
  google_email_unverified: "Google hasn't verified that email address, so we can't use it to sign in.",
  google_email_taken: "An account with this email already uses a password. Sign in with your email and password.",
};

export class AuthError extends Error {
  constructor(
    public readonly code: AuthErrorCode,
    public readonly status = 400,
  ) {
    super(messages[code]);
  }
}

export type PublicUser = { email: string; name: string | null; hasPassword: boolean; google: boolean };
export const publicUser = (u: UserRow): PublicUser => ({ email: u.email, name: u.name, hasPassword: !!u.passwordHash, google: !!u.googleSub });

const nowIso = () => new Date().toISOString();

function emptyProfileRow(id: string = randomUUID()) {
  const now = nowIso();
  return { id, createdAt: now, updatedAt: now, experience: null, preferenceAnswers: null, preferenceResult: null, activities: null, links: null, skillReview: null, about: null, roadmapProgress: null, projectProof: null, savedOpportunities: null, learning: null };
}

const isDemo = (row: ProfileRow) => (row.about as { demo?: boolean } | null)?.demo === true;

/** A profile that may be attached to an account: it exists, isn't the fictional demo and no account owns it. */
export async function claimableGuest(profileId: string | null | undefined): Promise<ProfileRow | null> {
  if (!profileId) return null;
  const db = await getDb();
  const row = await db.query.profiles.findFirst({ where: eq(schema.profiles.id, profileId) });
  if (!row || isDemo(row)) return null;
  const owner = await db.query.users.findFirst({ where: eq(schema.users.profileId, profileId), columns: { id: true } });
  return owner ? null : row;
}

/** Whether a profile holds anything the person did (answers, files, connections or results). */
export async function hasProgress(row: ProfileRow): Promise<boolean> {
  const fields = [row.experience, row.preferenceAnswers, row.activities, row.links, row.skillReview, row.about, row.roadmapProgress, row.projectProof, row.savedOpportunities, row.learning];
  if (fields.some((f) => f !== null && f !== undefined)) return true;
  const db = await getDb();
  for (const table of [schema.uploads, schema.connections, schema.analyses] as const) {
    const [{ n }] = await db.select({ n: count() }).from(table).where(eq(table.profileId, row.id));
    if (Number(n) > 0) return true;
  }
  return false;
}

export async function findUserByEmail(email: string) {
  return (await (await getDb()).query.users.findFirst({ where: eq(schema.users.email, email.toLowerCase()) })) ?? null;
}

/**
 * Create an email + password account. The guest profile (if any) becomes the account's profile, so
 * progress made before signing up is kept. Under-18s need a guardian's agreement, recorded on the profile.
 */
export async function createAccount(input: {
  email: string;
  password: string;
  name: string;
  under18: boolean;
  guardianName: string;
  guardianConfirmed: boolean;
  guestProfileId: string | null;
}): Promise<UserRow> {
  const db = await getDb();
  const email = input.email.toLowerCase();
  if (await findUserByEmail(email)) throw new AuthError("email_taken", 409);

  const guest = await claimableGuest(input.guestProfileId);
  const about = aboutSchema.safeParse(guest?.about ?? {});
  const existingAbout = about.success ? about.data : aboutSchema.parse({});
  const minor = input.under18 || isMinor(existingAbout.ageBand);
  const needsGuardian = minor && !existingAbout.guardianConsent?.confirmed;
  if (needsGuardian && (!input.guardianConfirmed || input.guardianName.trim().length < 2)) throw new AuthError("guardian_required", 422);

  const passwordHash = await hashPassword(input.password);
  const now = nowIso();
  const user: UserRow = {
    id: randomUUID(),
    profileId: guest?.id ?? randomUUID(),
    email,
    name: input.name.trim() || null,
    passwordHash,
    googleSub: null,
    failedLogins: 0,
    lockedUntil: null,
    createdAt: now,
    updatedAt: now,
  };

  await db.transaction(async (tx) => {
    if (!guest) await tx.insert(schema.profiles).values(emptyProfileRow(user.profileId));
    const nextAbout = { ...existingAbout };
    if (needsGuardian) nextAbout.guardianConsent = { guardianName: input.guardianName.trim(), confirmed: true, at: now };
    if (!nextAbout.name && user.name) nextAbout.name = user.name;
    if (needsGuardian || nextAbout.name !== existingAbout.name) {
      await tx.update(schema.profiles).set({ about: nextAbout, updatedAt: now }).where(eq(schema.profiles.id, user.profileId));
    }
    await tx.insert(schema.users).values(user);
  });
  return user;
}

/** Check an email and password. Repeated failures pause sign-in for that account for a while. */
export async function verifyLogin(emailRaw: string, password: string): Promise<UserRow> {
  const db = await getDb();
  const user = await findUserByEmail(emailRaw);
  if (!user || !user.passwordHash) {
    await burnPasswordCheck(password);
    throw new AuthError("invalid_login", 401);
  }
  if (user.lockedUntil && user.lockedUntil > nowIso()) throw new AuthError("locked", 429);

  if (!(await verifyPassword(password, user.passwordHash))) {
    const failed = user.failedLogins + 1;
    const lock = failed >= MAX_FAILED;
    await db
      .update(schema.users)
      .set({ failedLogins: lock ? 0 : failed, lockedUntil: lock ? new Date(Date.now() + LOCK_MINUTES * 60_000).toISOString() : user.lockedUntil, updatedAt: nowIso() })
      .where(eq(schema.users.id, user.id));
    throw new AuthError(lock ? "locked" : "invalid_login", lock ? 429 : 401);
  }
  if (user.failedLogins || user.lockedUntil) {
    await db.update(schema.users).set({ failedLogins: 0, lockedUntil: null, updatedAt: nowIso() }).where(eq(schema.users.id, user.id));
  }
  return user;
}

/**
 * After signing in: if the account has nothing yet but this device has guest progress, the account takes
 * the device's progress. Otherwise the account's own progress opens, and the device's guest progress is left
 * untouched (it comes back after signing out). Nothing with progress is ever deleted here.
 */
export async function adoptGuestIfAccountEmpty(user: UserRow, guestProfileId: string | null): Promise<{ adopted: boolean; guestKeptSeparately: boolean }> {
  const guest = await claimableGuest(guestProfileId);
  if (!guest || guest.id === user.profileId || !(await hasProgress(guest))) return { adopted: false, guestKeptSeparately: false };

  const db = await getDb();
  const own = await db.query.profiles.findFirst({ where: eq(schema.profiles.id, user.profileId) });
  if (own && (await hasProgress(own))) return { adopted: false, guestKeptSeparately: true };

  await db.transaction(async (tx) => {
    await tx.update(schema.users).set({ profileId: guest.id, updatedAt: nowIso() }).where(eq(schema.users.id, user.id));
    if (own) await tx.delete(schema.profiles).where(eq(schema.profiles.id, own.id));
  });
  user.profileId = guest.id;
  return { adopted: true, guestKeptSeparately: false };
}

/**
 * Sign in with Google. Matched by Google's account id first. A new email creates an account (with the guest
 * profile attached). An existing password account with the same email is not linked automatically: anyone
 * could have typed that email when signing up, so we never hand that account to a Google sign-in.
 */
export async function signInWithGoogle(input: { sub: string; email: string; emailVerified: boolean; name: string | null; guestProfileId: string | null }) {
  const db = await getDb();
  const bySub = await db.query.users.findFirst({ where: eq(schema.users.googleSub, input.sub) });
  if (bySub) return { user: bySub, created: false };

  if (!input.emailVerified) throw new AuthError("google_email_unverified", 400);
  const email = input.email.toLowerCase();
  const byEmail = await findUserByEmail(email);
  if (byEmail) throw new AuthError("google_email_taken", 409);

  const guest = await claimableGuest(input.guestProfileId);
  // Google can't collect a guardian's agreement, so an under-18 without one signs up with the email form.
  const about = aboutSchema.safeParse(guest?.about ?? {});
  if (about.success && isMinor(about.data.ageBand) && !about.data.guardianConsent?.confirmed) throw new AuthError("guardian_required", 422);
  const now = nowIso();
  const user: UserRow = {
    id: randomUUID(),
    profileId: guest?.id ?? randomUUID(),
    email,
    name: input.name?.trim().slice(0, 60) || null,
    passwordHash: null,
    googleSub: input.sub,
    failedLogins: 0,
    lockedUntil: null,
    createdAt: now,
    updatedAt: now,
  };
  await db.transaction(async (tx) => {
    if (!guest) await tx.insert(schema.profiles).values(emptyProfileRow(user.profileId));
    await tx.insert(schema.users).values(user);
  });
  return { user, created: true };
}

// --- Sessions ---------------------------------------------------------------------------------

export async function createSession(userId: string): Promise<{ token: string; expiresAt: Date }> {
  const db = await getDb();
  const token = randomToken(32);
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  // Tidy up expired sessions now and then; there is no background job.
  await db.delete(schema.authSessions).where(lt(schema.authSessions.expiresAt, nowIso()));
  await db.insert(schema.authSessions).values({ tokenHash: sha256(token), userId, createdAt: nowIso(), expiresAt: expiresAt.toISOString() });
  return { token, expiresAt };
}

export async function userForSession(token: string | null | undefined): Promise<UserRow | null> {
  if (!token || token.length < 20 || token.length > 100) return null;
  const db = await getDb();
  const session = await db.query.authSessions.findFirst({ where: eq(schema.authSessions.tokenHash, sha256(token)) });
  if (!session || session.expiresAt <= nowIso()) return null;
  return (await db.query.users.findFirst({ where: eq(schema.users.id, session.userId) })) ?? null;
}

export async function deleteSession(token: string | null | undefined) {
  if (!token) return;
  await (await getDb()).delete(schema.authSessions).where(eq(schema.authSessions.tokenHash, sha256(token)));
}

/** Whether an account owns this profile (then it opens only for a signed-in browser). */
export async function profileIsOwned(profileId: string) {
  const row = await (await getDb()).query.users.findFirst({ where: eq(schema.users.profileId, profileId), columns: { id: true } });
  return !!row;
}
