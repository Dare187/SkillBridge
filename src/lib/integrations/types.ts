/** Shared shapes for account integrations. Safe to import from client code (no secrets). */

export const platformIds = ["github", "youtube", "linkedin", "instagram", "tiktok", "facebook", "behance"] as const;
export type PlatformId = (typeof platformIds)[number];

/**
 * available: official OAuth is built and configured here.
 * not_configured: built, but this server has no app credentials yet.
 * approval_required: the platform must review/approve SkillBridge before real users can connect.
 * limited: an official login exists but gives nothing useful for skills.
 * unavailable: no official API is open to new apps.
 */
export type PlatformStatus = "available" | "not_configured" | "approval_required" | "limited" | "unavailable";

export type PlatformInfo = {
  id: PlatformId;
  label: string;
  status: PlatformStatus;
  /** Plain-language summary shown before the person approves. */
  reads: string[];
  neverReads: string[];
  /** Why it isn't connectable, for non-available platforms. */
  note?: string;
  /** What to do instead. */
  fallback: string;
};

/** Normalised item imported from a connected account. Only fields useful for skill discovery. */
export type ImportedItem = {
  id: string;
  kind: "repository" | "video" | "profile";
  title: string;
  url: string | null;
  /** Text the analysis may quote: descriptions, READMEs, languages. Never engagement numbers. */
  text: string;
};

export type ImportedData = {
  profile: { displayName: string | null; url: string | null; bio: string | null };
  items: ImportedItem[];
  /** Missing pieces we couldn't read, explained to the person (e.g. "No YouTube channel on this account"). */
  notes: string[];
};

export type ConnectionView = {
  platform: PlatformId;
  status: "connected" | "needs_reconnect" | "error";
  displayName: string | null;
  profileUrl: string | null;
  connectedAt: string;
  importedAt: string | null;
  itemCount: number;
  notes: string[];
  lastError: string | null;
};
