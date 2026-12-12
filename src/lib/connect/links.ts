import { z } from "zod";

export const linkTypes = {
  github: { label: "GitHub profile", hosts: ["github.com"], example: "https://github.com/your-username" },
  linkedin: { label: "LinkedIn profile", hosts: ["linkedin.com"], example: "https://www.linkedin.com/in/your-name" },
  behance: { label: "Behance portfolio", hosts: ["behance.net"], example: "https://www.behance.net/your-name" },
  website: { label: "Personal portfolio website", hosts: [], example: "https://yourname.com" },
  other: { label: "Other public portfolio", hosts: [], example: "https://…" },
} as const;

export type LinkType = keyof typeof linkTypes;
export const MAX_LINKS = 8;

const PRIVATE_HOST = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|0\.0\.0\.0|\[?::1\]?$)|\.local$|\.internal$/i;

/** Returns a normalised URL string, or an error message explaining what's wrong. */
export function validatePublicLink(type: LinkType, raw: string): { url: string } | { error: string } {
  let input = raw.trim();
  if (!input) return { error: "Enter a link" };
  if (!/^https?:\/\//i.test(input)) input = `https://${input}`;

  let url: URL;
  try {
    url = new URL(input);
  } catch {
    return { error: "That doesn't look like a web address" };
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return { error: "Use a web address starting with https://" };
  if (url.username || url.password) return { error: "Links can't include a username or password" };
  const host = url.hostname.toLowerCase();
  if (!host.includes(".") || PRIVATE_HOST.test(host) || /^\d+\.\d+\.\d+\.\d+$/.test(host)) {
    return { error: "Use a public web address" };
  }

  const allowed = linkTypes[type].hosts as readonly string[];
  if (allowed.length && !allowed.some((h) => host === h || host.endsWith(`.${h}`))) {
    return { error: `This should be a ${allowed[0]} link, e.g. ${linkTypes[type].example}` };
  }
  const path = url.pathname.replace(/\/+$/, "");
  if (type === "github" && !/^\/[A-Za-z0-9-]{1,39}(\/[\w.-]+)?$/.test(path)) return { error: "Use your GitHub profile or repository link" };
  if (type === "linkedin" && !/^\/(in|pub)\/[^/]+/.test(path)) return { error: "Use your LinkedIn profile link (linkedin.com/in/…)" };
  if (type === "behance" && path.length < 2) return { error: "Use your Behance profile link" };

  url.hash = "";
  return { url: url.toString().slice(0, 500) };
}

export const linkSchema = z
  .object({
    id: z.string().min(1).max(64),
    type: z.enum(Object.keys(linkTypes) as [LinkType, ...LinkType[]]),
    url: z.string().max(600),
  })
  .transform((link, ctx) => {
    const result = validatePublicLink(link.type, link.url);
    if ("error" in result) {
      ctx.addIssue({ code: "custom", path: ["url"], message: result.error });
      return z.NEVER;
    }
    return { ...link, url: result.url };
  });

export const linksSchema = z.object({ links: z.array(linkSchema).max(MAX_LINKS, `Add up to ${MAX_LINKS} links`) });
export type PublicLink = z.output<typeof linkSchema>;

/**
 * Social platforms shown in "Connect social media accounts". None has an official, configured
 * integration yet, so each shows an honest "Coming soon" status and offers a public link instead.
 * Never ask for passwords and never mark an account connected without a real authorised connection.
 */
export const socialPlatforms = [
  { id: "linkedin", label: "LinkedIn", linkType: "linkedin" },
  { id: "instagram", label: "Instagram", linkType: "other" },
  { id: "tiktok", label: "TikTok", linkType: "other" },
  { id: "facebook", label: "Facebook", linkType: "other" },
  { id: "github", label: "GitHub", linkType: "github" },
  { id: "youtube", label: "YouTube", linkType: "other" },
] as const satisfies ReadonlyArray<{ id: string; label: string; linkType: LinkType }>;
