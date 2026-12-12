import type { PlatformId, PlatformInfo, PlatformStatus } from "./types";

/**
 * What each platform offers SkillBridge today, from the official API research (12 Dec 2026).
 * OAuth is built only where an official, open route exists (GitHub, YouTube). The rest show an honest
 * status and point to public links and uploads instead. Nothing here is ever shown as connected
 * unless a real authorisation succeeded.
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
  linkedin: {
    id: "linkedin",
    label: "LinkedIn",
    baseStatus: "limited",
    reads: [],
    neverReads: [],
    note: "LinkedIn's open sign-in only shares your name, photo and email, not your experience or skills.",
    fallback: "Download your profile as a PDF (More → Save to PDF on your LinkedIn profile) and upload it as your CV, or add your profile link.",
  },
  instagram: {
    id: "instagram",
    label: "Instagram",
    baseStatus: "approval_required",
    reads: [],
    neverReads: [],
    note: "Instagram only allows connections to business or creator accounts, after Meta reviews and approves SkillBridge.",
    fallback: "Upload screenshots of posts that show your work, or add your profile link.",
  },
  tiktok: {
    id: "tiktok",
    label: "TikTok",
    baseStatus: "approval_required",
    reads: [],
    neverReads: [],
    note: "TikTok must review and approve SkillBridge before people can connect.",
    fallback: "Add links to your public videos and say what you did in each, or upload screenshots.",
  },
  facebook: {
    id: "facebook",
    label: "Facebook",
    baseStatus: "approval_required",
    reads: [],
    neverReads: [],
    note: "Facebook doesn't allow apps like SkillBridge to read posts without Meta's approval.",
    fallback: "Add a link to a public page or post, or upload screenshots of work you've done.",
  },
  behance: {
    id: "behance",
    label: "Behance",
    baseStatus: "unavailable",
    reads: [],
    neverReads: [],
    note: "Behance isn't giving new apps API access.",
    fallback: "Add your Behance link and upload two to five project images.",
  },
};

export const statusLabels: Record<PlatformStatus, string> = {
  available: "Available",
  not_configured: "Not set up yet",
  approval_required: "Approval required",
  limited: "Limited",
  unavailable: "Not available",
};
