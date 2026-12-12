import "server-only";
import type { ImportedData, PlatformId } from "./types";

export type TokenSet = {
  accessToken: string;
  refreshToken: string | null;
  /** ISO time, or null if the token doesn't expire. */
  expiresAt: string | null;
  scopes: string[];
};

/** One platform's OAuth integration. Each lives in its own module so a failure in one can't affect the others. */
export interface OAuthIntegration {
  id: PlatformId;
  configured(): boolean;
  authorizeUrl(args: { state: string; redirectUri: string; codeChallenge: string }): string;
  exchangeCode(args: { code: string; redirectUri: string; codeVerifier: string }): Promise<TokenSet>;
  /** Present only where the platform supports refresh tokens. */
  refresh?(refreshToken: string): Promise<TokenSet>;
  /** Fetch and normalise only what skill discovery needs. */
  importData(accessToken: string): Promise<{ externalId: string; data: ImportedData }>;
  /** Revoke SkillBridge's access at the platform. Best effort: local data is deleted regardless. */
  revoke(tokens: { accessToken: string; refreshToken: string | null }): Promise<void>;
  /** Imported data must be refreshed or deleted after this many days (platform policy), if any. */
  retentionDays?: number;
}
