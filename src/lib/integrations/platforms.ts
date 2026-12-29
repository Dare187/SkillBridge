import type { PlatformId, PlatformInfo, PlatformStatus } from "./types";

/**
 * What each platform offers SkillBridge today, from the official API research (12 Dec 2026).
 * Only platforms with an official, open OAuth route are listed (GitHub, YouTube). Platforms that need
 * Meta/TikTok approval or offer no useful API (LinkedIn, Instagram, TikTok, Facebook, Behance) are not
 * offered as connections: people add those as public links or uploads instead. Nothing here is ever
 * shown as connected unless a real authorisation succeeded.
 */
export const platformCatalog: Record<PlatformId, Omit<PlatformInfo, "status"> & { baseStatus: PlatformStatus }> = {
  github: {
    id: "github",
    label: "GitHub",
    baseStatus: "available",
    reads: [
      "Your public profile: name, username and bio",
      "Your public repositories: names, descriptions, languages and README files",
      "How many commits you made to each repository",
    ],
    neverReads: ["Private repositories", "Your password", "Stars, forks or follower counts", "Anything it could change: access is read-only"],
    fallback: "Add your GitHub profile link instead.",
  },
  youtube: {
    id: "youtube",
    label: "YouTube",
    baseStatus: "available",
    reads: ["Your channel name and description", "The titles and descriptions of your public videos"],
    neverReads: [
      "Your password",
      "View, like or subscriber counts (these don't show skill)",
      "Private videos, comments or watch history",
      "Anything it could change: access is read-only",
    ],
    note: "Imported YouTube details are refreshed or deleted after 30 days, as YouTube requires.",
    fallback: "Add links to your public videos instead.",
  },
};

export const statusLabels: Record<PlatformStatus, string> = {
  available: "Available",
  not_configured: "Not switched on",
};

/**
 * Platforms SkillBridge does not connect to directly, and why, in plain language. People add these as
 * public links instead: SkillBridge stores the link, never signs in to them and never reads their pages.
 */
export type OtherPlatform = { id: string; label: string; reason: string; linkType: "linkedin" | "instagram" | "tiktok" | "facebook" | "behance" };
export const otherPlatforms: OtherPlatform[] = [
  {
    id: "linkedin",
    label: "LinkedIn",
    linkType: "linkedin",
    reason: "LinkedIn only shares your name, email address and photo with apps like SkillBridge. Your experience needs partner approval from LinkedIn, which SkillBridge doesn't have.",
  },
  {
    id: "instagram",
    label: "Instagram",
    linkType: "instagram",
    reason: "Instagram only allows business and creator accounts to connect, and only after Meta reviews and approves the app. SkillBridge hasn't been approved.",
  },
  {
    id: "tiktok",
    label: "TikTok",
    linkType: "tiktok",
    reason: "TikTok must review and approve an app before it can read anyone's videos. SkillBridge hasn't been approved.",
  },
  {
    id: "facebook",
    label: "Facebook",
    linkType: "facebook",
    reason: "Reading your posts or pages needs Meta to review and approve the app. SkillBridge hasn't been approved.",
  },
  {
    id: "behance",
    label: "Behance",
    linkType: "behance",
    reason: "Behance no longer gives new apps access to its API, so it can't be connected.",
  },
];
