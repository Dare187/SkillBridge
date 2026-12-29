import { beforeEach, describe, expect, it, vi } from "vitest";

vi.stubEnv("PGLITE_DATA_DIR", "memory://");
vi.stubEnv("DATABASE_URL", "");
const sendMail = vi.fn(async (message: { to: string; text: string }) => message);
vi.mock("nodemailer", () => ({ default: { createTransport: () => ({ sendMail }) } }));

const { getDb, schema } = await import("@/lib/db");
const { eq } = await import("drizzle-orm");
const acc = await import("./accounts");
const { createReset, emailReset, resetPassword } = await import("./password-reset");
const { emailEnabled, siteUrl } = await import("./email");
const db = await getDb();

const EMAIL = "ada@example.com";
let user: Awaited<ReturnType<typeof acc.createAccount>>;

beforeEach(async () => {
  sendMail.mockClear();
  await db.delete(schema.profiles);
  user = await acc.createAccount({ email: EMAIL, password: "old password", name: "", under18: false, guardianName: "", guardianConfirmed: false, guestProfileId: null });
});

describe("password reset", () => {
  it("changes the password once, signs out every browser and stores no usable token", async () => {
    const session = await acc.createSession(user.id);
    const { token } = (await createReset("ADA@example.com"))!;
    expect(JSON.stringify(await db.select().from(schema.passwordResets))).not.toContain(token);
    expect(await resetPassword(token, "new password")).toBe(true);
    expect(await acc.userForSession(session.token)).toBeNull();
    await expect(acc.verifyLogin(EMAIL, "old password")).rejects.toMatchObject({ code: "invalid_login" });
    expect((await acc.verifyLogin(EMAIL, "new password")).id).toBe(user.id);
    expect(await resetPassword(token, "third password")).toBe(false);
  });

  it("lifts the pause after too many wrong passwords", async () => {
    for (let i = 0; i < 5; i++) await acc.verifyLogin(EMAIL, "wrong").catch(() => {});
    await expect(acc.verifyLogin(EMAIL, "old password")).rejects.toMatchObject({ code: "locked" });
    await resetPassword((await createReset(EMAIL))!.token, "new password");
    expect((await acc.verifyLogin(EMAIL, "new password")).id).toBe(user.id);
  });

  it("refuses expired and made-up links, and cancels older links once one is used", async () => {
    const old = (await createReset(EMAIL))!;
    const newer = (await createReset(EMAIL))!;
    expect(await resetPassword("x".repeat(43), "new password")).toBe(false);
    expect(await resetPassword(newer.token, "new password")).toBe(true);
    expect(await resetPassword(old.token, "other password")).toBe(false);
    const late = (await createReset(EMAIL))!;
    await db.update(schema.passwordResets).set({ expiresAt: new Date(Date.now() - 1000).toISOString() }).where(eq(schema.passwordResets.userId, user.id));
    expect(await resetPassword(late.token, "other password")).toBe(false);
  });

  it("limits links per hour and does nothing for unknown emails", async () => {
    expect(await createReset("nobody@example.com")).toBeNull();
    for (let i = 0; i < 3; i++) expect(await createReset(EMAIL)).not.toBeNull();
    expect(await createReset(EMAIL)).toBeNull();
  });

  it("emails a link to the site's own address only", async () => {
    vi.stubEnv("SKILLBRIDGE_BASE_URL", "https://skillbridge.example");
    await emailReset("nobody@example.com");
    expect(sendMail).not.toHaveBeenCalled();
    await emailReset(EMAIL);
    const message = sendMail.mock.calls[0][0];
    expect(message.to).toBe(EMAIL);
    const token = /https:\/\/skillbridge\.example\/reset-password#(\S+)/.exec(message.text)![1];
    expect(await resetPassword(token, "new password")).toBe(true);
  });

  it("is off without mail settings, and previews link to themselves", () => {
    expect(emailEnabled()).toBe(false);
    vi.stubEnv("SMTP_USER", "a@example.com");
    vi.stubEnv("SMTP_PASS", "secret");
    expect(emailEnabled()).toBe(true);
    vi.stubEnv("VERCEL_ENV", "preview");
    vi.stubEnv("VERCEL_BRANCH_URL", "branch.vercel.app");
    expect(siteUrl()).toBe("https://branch.vercel.app");
  });
});
