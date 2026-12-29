import { z } from "zod";

/** Shared by the sign-in and sign-up forms and their API routes. */

export const PASSWORD_MIN = 8;

const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, "That email address is too long")
  .pipe(z.email({ error: "Enter a valid email address" }));

const newPassword = z.string().min(PASSWORD_MIN, `Use at least ${PASSWORD_MIN} characters`).max(200, "That password is too long");

export const resetSchema = z.object({ token: z.string().min(20).max(100), password: newPassword });

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password").max(200),
});

export const forgotSchema = z.object({ email });

export const signupSchema = z.object({
  name: z.string().trim().max(60, "Keep your name under 60 characters").optional().default(""),
  email,
  password: newPassword,
  /** Under-18s need a parent or guardian to agree (Nigeria Data Protection Act 2023). */
  under18: z.boolean().optional().default(false),
  guardianName: z.string().trim().max(80).optional().default(""),
  guardianConfirmed: z.boolean().optional().default(false),
});

export type SignupInput = z.input<typeof signupSchema>;

/** Only same-site paths are allowed after signing in, so a link can't send someone to another website. */
export function safeNext(value: string | null | undefined, fallback = "/start"): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\") || value.startsWith("/api/")) return fallback;
  if (/^\/(login|signup|forgot-password|reset-password)(\/|\?|$)/.test(value)) return fallback;
  return value;
}
