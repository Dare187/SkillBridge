import "server-only";
import nodemailer from "nodemailer";
import { baseUrl } from "@/lib/integrations/registry";

/**
 * Email over SMTP, so any provider works (a Gmail account with an app password is enough to start).
 * Needs SMTP_USER and SMTP_PASS. SMTP_HOST, SMTP_PORT and EMAIL_FROM are optional.
 */
const env = (key: string) => process.env[key]?.trim() ?? "";

/**
 * The address to put in emailed links. Never taken from the request: a forged Host header could otherwise
 * send someone's reset link to another website. Vercel sets the VERCEL_ values itself.
 */
export function siteUrl(): string | null {
  if (env("VERCEL_ENV") === "preview" && env("VERCEL_BRANCH_URL")) return `https://${env("VERCEL_BRANCH_URL")}`;
  return baseUrl() ?? (env("VERCEL_PROJECT_PRODUCTION_URL") ? `https://${env("VERCEL_PROJECT_PRODUCTION_URL")}` : null);
}

export const emailEnabled = () => !!env("SMTP_USER") && !!env("SMTP_PASS") && !!siteUrl();

export async function sendEmail(message: { to: string; subject: string; text: string }) {
  const port = Number(env("SMTP_PORT")) || 465;
  const transport = nodemailer.createTransport({
    host: env("SMTP_HOST") || "smtp.gmail.com",
    port,
    secure: port === 465,
    // On other ports, refuse to send the password or the email without encryption.
    requireTLS: port !== 465,
    auth: { user: env("SMTP_USER"), pass: env("SMTP_PASS") },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
  await transport.sendMail({ from: env("EMAIL_FROM") || `SkillBridge <${env("SMTP_USER")}>`, ...message });
}
