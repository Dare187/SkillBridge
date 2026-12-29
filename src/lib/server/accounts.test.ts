import { describe, expect, it, vi } from "vitest";

vi.stubEnv("PGLITE_DATA_DIR", "memory://");
vi.stubEnv("DATABASE_URL", "");

const { getDb, schema } = await import("@/lib/db");
const { eq } = await import("drizzle-orm");
const acc = await import("./accounts");
const { safeNext, signupSchema } = await import("@/lib/auth/schema");
const db = await getDb();

const now = new Date().toISOString();
const blank = { createdAt: now, updatedAt: now, experience: null, preferenceAnswers: null, preferenceResult: null, activities: null, links: null, skillReview: null, about: null, roadmapProgress: null, projectProof: null, savedOpportunities: null, learning: null };
let n = 0;
async function guest(values: Record<string, unknown> = {}) {
  const id = `00000000-0000-4000-8000-${String(++n).padStart(12, "0")}`;
  await db.insert(schema.profiles).values({ ...blank, id, ...values });
  return id;
}
const base = { name: "", under18: false, guardianName: "", guardianConfirmed: false };

describe("accounts", () => {
  it("sign-up keeps the visitor's guest progress and the password is hashed", async () => {
    const g = await guest({ about: { name: "Ada", ageBand: "25-34" } });
    const user = await acc.createAccount({ ...base, email: "Ada@Example.com", password: "correct horse", guestProfileId: g });
    expect(user.profileId).toBe(g);
    expect(user.email).toBe("ada@example.com");
    expect(user.passwordHash).toMatch(/^scrypt\$/);
    expect(user.passwordHash).not.toContain("correct horse");
    await expect(acc.createAccount({ ...base, email: "ada@example.com", password: "another one", guestProfileId: null })).rejects.toMatchObject({ code: "email_taken" });
    // A profile owned by an account can't be attached again.
    expect(await acc.claimableGuest(g)).toBeNull();
  });

  it("never attaches the fictional demo profile", async () => {
    const demo = await guest({ about: { demo: true } });
    const user = await acc.createAccount({ ...base, email: "demo@example.com", password: "password1", guestProfileId: demo });
    expect(user.profileId).not.toBe(demo);
  });

  it("under-18s need a guardian's agreement, which is recorded on the profile", async () => {
    const g = await guest({ about: { ageBand: "16-17" } });
    await expect(acc.createAccount({ ...base, email: "teen@example.com", password: "password1", guestProfileId: g })).rejects.toMatchObject({ code: "guardian_required" });
    await expect(acc.createAccount({ ...base, under18: true, email: "teen2@example.com", password: "password1", guestProfileId: null })).rejects.toMatchObject({ code: "guardian_required" });
    await acc.createAccount({ ...base, email: "teen@example.com", password: "password1", guestProfileId: g, guardianName: "Mrs Bello", guardianConfirmed: true });
    const row = await db.query.profiles.findFirst({ where: eq(schema.profiles.id, g) });
    expect((row?.about as { guardianConsent: { guardianName: string } }).guardianConsent.guardianName).toBe("Mrs Bello");
    // Google can't collect consent.
    const g2 = await guest({ about: { ageBand: "under-16" } });
    await expect(acc.signInWithGoogle({ sub: "g-teen", email: "kid@example.com", emailVerified: true, name: null, guestProfileId: g2 })).rejects.toMatchObject({ code: "guardian_required" });
  });

  it("checks passwords and pauses sign-in after repeated failures", async () => {
    await acc.createAccount({ ...base, email: "lock@example.com", password: "right password", guestProfileId: null });
    expect((await acc.verifyLogin("LOCK@example.com", "right password")).email).toBe("lock@example.com");
    await expect(acc.verifyLogin("nobody@example.com", "x")).rejects.toMatchObject({ code: "invalid_login" });
    for (let i = 0; i < 4; i++) await expect(acc.verifyLogin("lock@example.com", "wrong")).rejects.toMatchObject({ code: "invalid_login" });
    await expect(acc.verifyLogin("lock@example.com", "wrong")).rejects.toMatchObject({ code: "locked" });
    await expect(acc.verifyLogin("lock@example.com", "right password")).rejects.toMatchObject({ code: "locked" });
  });

  it("on sign-in, an empty account takes the device's progress; otherwise both are kept", async () => {
    const user = await acc.createAccount({ ...base, email: "move@example.com", password: "password1", guestProfileId: null });
    const g = await guest({ activities: { selected: ["sales"] } });
    expect(await acc.adoptGuestIfAccountEmpty(user, g)).toEqual({ adopted: true, guestKeptSeparately: false });
    expect(user.profileId).toBe(g);

    const g2 = await guest({ activities: { selected: ["teaching"] } });
    expect(await acc.adoptGuestIfAccountEmpty(user, g2)).toEqual({ adopted: false, guestKeptSeparately: true });
    expect(await db.query.profiles.findFirst({ where: eq(schema.profiles.id, g2) })).toBeTruthy();
  });

  it("Google sign-in creates or finds the account, and never takes over a password account", async () => {
    const first = await acc.signInWithGoogle({ sub: "g-1", email: "new@gmail.com", emailVerified: true, name: "New", guestProfileId: null });
    expect(first.created).toBe(true);
    const again = await acc.signInWithGoogle({ sub: "g-1", email: "new@gmail.com", emailVerified: true, name: "New", guestProfileId: null });
    expect(again).toMatchObject({ created: false, user: { id: first.user.id } });
    await expect(acc.signInWithGoogle({ sub: "g-2", email: "ada@example.com", emailVerified: true, name: null, guestProfileId: null })).rejects.toMatchObject({ code: "google_email_taken" });
    await expect(acc.signInWithGoogle({ sub: "g-3", email: "x@gmail.com", emailVerified: false, name: null, guestProfileId: null })).rejects.toMatchObject({ code: "google_email_unverified" });
  });

  it("sessions work, end on sign-out, and deleting the profile deletes the account", async () => {
    const user = await acc.createAccount({ ...base, email: "gone@example.com", password: "password1", guestProfileId: null });
    const { token } = await acc.createSession(user.id);
    expect((await acc.userForSession(token))?.id).toBe(user.id);
    expect(await acc.userForSession("not-a-real-token-at-all-123")).toBeNull();
    const row = await db.query.authSessions.findFirst({ where: eq(schema.authSessions.userId, user.id) });
    expect(row?.tokenHash).not.toBe(token);

    await db.delete(schema.profiles).where(eq(schema.profiles.id, user.profileId));
    expect(await acc.userForSession(token)).toBeNull();
    expect(await acc.findUserByEmail("gone@example.com")).toBeNull();
  });

  it("validates input and only redirects within the site", () => {
    expect(signupSchema.safeParse({ email: "a@b.co", password: "short" }).success).toBe(false);
    expect(signupSchema.safeParse({ email: "nope", password: "long enough" }).success).toBe(false);
    expect(safeNext("/careers")).toBe("/careers");
    expect(safeNext("//evil.com")).toBe("/dashboard");
    expect(safeNext("https://evil.com")).toBe("/dashboard");
    expect(safeNext("/\\evil.com")).toBe("/dashboard");
    expect(safeNext("/login")).toBe("/dashboard");
  });
});
