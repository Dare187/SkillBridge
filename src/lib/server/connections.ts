import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { and, eq, lt } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import type { ConnectionRow } from "@/lib/db/schema";
import { decrypt, encrypt, randomToken, sha256 } from "@/lib/integrations/crypto";
import { IntegrationError, logIntegrationError } from "@/lib/integrations/http";
import { integrations, platformInfo, redirectUri } from "@/lib/integrations/registry";
import type { TokenSet } from "@/lib/integrations/service";
import type { ConnectionView, ImportedData, PlatformId } from "@/lib/integrations/types";

const STATE_TTL_MS = 10 * 60 * 1000;
const REFRESH_MARGIN_MS = 60 * 1000;

const now = () => new Date().toISOString();
const pkceChallenge = (verifier: string) => createHash("sha256").update(verifier).digest("base64url");

/**
 * Start an OAuth flow: a single-use random state (stored hashed, tied to this profile and platform,
 * valid for 10 minutes) plus a PKCE verifier (stored encrypted). Returns the platform's consent URL.
 */
export function beginConnection(profileId: string, platform: PlatformId): string {
  const integration = integrations[platform];
  if (!integration || platformInfo(platform).status !== "available") {
    throw new IntegrationError("failed", `${platform} is not available`);
  }
  const db = getDb();
  db.delete(schema.oauthStates).where(lt(schema.oauthStates.createdAt, new Date(Date.now() - STATE_TTL_MS).toISOString())).run();

  // Only the latest attempt per platform is valid.
  db.delete(schema.oauthStates)
    .where(and(eq(schema.oauthStates.profileId, profileId), eq(schema.oauthStates.platform, platform)))
    .run();
  const state = randomToken();
  const verifier = randomToken(48);
  db.insert(schema.oauthStates)
    .values({ stateHash: sha256(state), profileId, platform, codeVerifierEnc: encrypt(verifier), createdAt: now() })
    .run();
  return integration.authorizeUrl({ state, redirectUri: redirectUri(platform), codeChallenge: pkceChallenge(verifier) });
}

/** Validate and consume a returned state. It must exist, be fresh, and match this profile and platform. */
function consumeState(profileId: string, platform: PlatformId, state: string | null): string {
  if (!state || state.length > 200) throw new IntegrationError("invalid_state", "missing state");
  const db = getDb();
  const hash = sha256(state);
  const row = db.select().from(schema.oauthStates).where(eq(schema.oauthStates.stateHash, hash)).get();
  // Single use: delete before checking, so a replay always fails.
  db.delete(schema.oauthStates).where(eq(schema.oauthStates.stateHash, hash)).run();
  if (!row) throw new IntegrationError("invalid_state", "unknown state");
  if (row.profileId !== profileId || row.platform !== platform) throw new IntegrationError("invalid_state", "state mismatch");
  if (Date.now() - Date.parse(row.createdAt) > STATE_TTL_MS) throw new IntegrationError("invalid_state", "state expired");
  return decrypt(row.codeVerifierEnc);
}

function getRow(profileId: string, platform: PlatformId) {
  return getDb()
    .select()
    .from(schema.connections)
    .where(and(eq(schema.connections.profileId, profileId), eq(schema.connections.platform, platform)))
    .get();
}

function saveTokens(id: string, tokens: TokenSet) {
  getDb()
    .update(schema.connections)
    .set({
      accessTokenEnc: encrypt(tokens.accessToken),
      refreshTokenEnc: tokens.refreshToken ? encrypt(tokens.refreshToken) : null,
      expiresAt: tokens.expiresAt,
      scopes: tokens.scopes.join(" "),
      updatedAt: now(),
    })
    .where(eq(schema.connections.id, id))
    .run();
}

/**
 * Finish an OAuth flow from the platform's callback. Handles a denied consent, validates state,
 * exchanges the code, stores encrypted tokens and imports the data. Nothing is marked connected
 * unless the platform actually issued a token.
 */
export async function completeConnection(
  profileId: string,
  platform: PlatformId,
  params: URLSearchParams,
): Promise<{ importError: IntegrationError | null }> {
  const integration = integrations[platform];
  if (!integration) throw new IntegrationError("failed", "no integration");

  const error = params.get("error");
  // Validate state even for errors, so the stored state is consumed.
  const verifier = consumeState(profileId, platform, params.get("state"));
  if (error) throw new IntegrationError(error === "access_denied" ? "denied" : "failed", `provider error: ${error.slice(0, 40)}`);
  const code = params.get("code");
  if (!code || code.length > 2000) throw new IntegrationError("failed", "missing code");

  const tokens = await integration.exchangeCode({ code, redirectUri: redirectUri(platform), codeVerifier: verifier });

  const existing = getRow(profileId, platform);
  const id = existing?.id ?? randomUUID();
  if (!existing) {
    getDb()
      .insert(schema.connections)
      .values({ id, profileId, platform, status: "connected", connectedAt: now(), updatedAt: now() })
      .run();
  }
  saveTokens(id, tokens);
  // The account is connected even if the first import fails; the person can retry the import.
  try {
    await importConnection(profileId, platform);
    return { importError: null };
  } catch (error) {
    return { importError: error instanceof IntegrationError ? error : new IntegrationError("failed", "import") };
  }
}

/** A usable access token, refreshing it first if it has expired and the platform supports refresh. */
async function accessToken(row: ConnectionRow): Promise<string> {
  const integration = integrations[row.platform as PlatformId]!;
  if (!row.accessTokenEnc) throw new IntegrationError("revoked", "no token");
  const expired = row.expiresAt && Date.parse(row.expiresAt) - REFRESH_MARGIN_MS < Date.now();
  if (!expired) return decrypt(row.accessTokenEnc);
  if (!integration.refresh || !row.refreshTokenEnc) throw new IntegrationError("revoked", "expired without refresh token");
  const tokens = await integration.refresh(decrypt(row.refreshTokenEnc));
  saveTokens(row.id, tokens);
  return tokens.accessToken;
}

function markProblem(row: ConnectionRow, error: unknown) {
  const ie = error instanceof IntegrationError ? error : new IntegrationError("failed", String(error));
  getDb()
    .update(schema.connections)
    .set({ status: ie.code === "revoked" || ie.code === "denied" ? "needs_reconnect" : "error", lastError: ie.userMessage, updatedAt: now() })
    .where(eq(schema.connections.id, row.id))
    .run();
}

/** Fetch fresh data from a connected account. Failures are recorded on that connection only. */
export async function importConnection(profileId: string, platform: PlatformId): Promise<void> {
  const row = getRow(profileId, platform);
  const integration = integrations[platform];
  if (!row || !integration) throw new IntegrationError("failed", "not connected");
  try {
    const token = await accessToken(row);
    const { externalId, data } = await integration.importData(token);
    getDb()
      .update(schema.connections)
      .set({
        externalId,
        displayName: data.profile.displayName,
        profileUrl: data.profile.url,
        imported: data,
        importedAt: now(),
        status: "connected",
        lastError: null,
        updatedAt: now(),
      })
      .where(eq(schema.connections.id, row.id))
      .run();
  } catch (error) {
    logIntegrationError(platform, error);
    markProblem(row, error);
    throw error;
  }
}

/**
 * Disconnect: revoke access at the platform (best effort), then delete the tokens and every piece
 * of imported data. Local deletion happens even if the platform can't be reached.
 */
export async function disconnect(profileId: string, platform: PlatformId): Promise<{ revoked: boolean }> {
  const row = getRow(profileId, platform);
  if (!row) return { revoked: true };
  let revoked = false;
  const integration = integrations[platform];
  if (integration && row.accessTokenEnc) {
    try {
      await integration.revoke({ accessToken: decrypt(row.accessTokenEnc), refreshToken: row.refreshTokenEnc ? decrypt(row.refreshTokenEnc) : null });
      revoked = true;
    } catch (error) {
      logIntegrationError(platform, error);
    }
  }
  getDb().delete(schema.connections).where(eq(schema.connections.id, row.id)).run();
  // Imported details also live on as evidence quotes in saved analyses: remove those too.
  stripAccountEvidence(profileId, platform);
  return { revoked };
}

/**
 * Remove evidence that came from a platform from every saved skills analysis, and drop skills left
 * with no evidence. Used on disconnect, and for platforms whose data may only be kept for a while.
 */
export function stripAccountEvidence(profileId: string, platform: PlatformId, onlyBefore?: string) {
  const prefix = `account:${platform}:`;
  const rows = getDb()
    .select()
    .from(schema.analyses)
    .where(and(eq(schema.analyses.profileId, profileId), eq(schema.analyses.kind, "skills")))
    .all();
  for (const row of rows) {
    if (onlyBefore && row.createdAt >= onlyBefore) continue;
    const data = row.data as { analysis?: { skills?: Array<{ evidence: Array<{ sourceId: string }> }> } };
    const skills = data.analysis?.skills;
    if (!skills?.some((s) => s.evidence.some((e) => e.sourceId.startsWith(prefix)))) continue;
    const kept = skills
      .map((s) => ({ ...s, evidence: s.evidence.filter((e) => !e.sourceId.startsWith(prefix)) }))
      .filter((s) => s.evidence.length > 0);
    // An analysis with nothing left is deleted; the person can simply run it again.
    if (kept.length === 0) getDb().delete(schema.analyses).where(eq(schema.analyses.id, row.id)).run();
    else getDb().update(schema.analyses).set({ data: { ...data, analysis: { ...data.analysis, skills: kept } } }).where(eq(schema.analyses.id, row.id)).run();
  }
}

/** Imported data, honouring each platform's retention limit (expired data is deleted, not used). */
function freshImport(row: ConnectionRow): ImportedData | null {
  const days = integrations[row.platform as PlatformId]?.retentionDays;
  if (days && row.importedAt && Date.now() - Date.parse(row.importedAt) > days * 86_400_000) {
    getDb().update(schema.connections).set({ imported: null, importedAt: null, updatedAt: now() }).where(eq(schema.connections.id, row.id)).run();
    return null;
  }
  return (row.imported as ImportedData | null) ?? null;
}

export function connectionRows(profileId: string) {
  return getDb().select().from(schema.connections).where(eq(schema.connections.profileId, profileId)).all();
}

/** Imported items for skill discovery, from healthy connections only. */
export function connectionEvidence(profileId: string) {
  return connectionRows(profileId)
    .filter((r) => r.status === "connected")
    .map((r) => ({ platform: r.platform as PlatformId, data: freshImport(r) }))
    .filter((c): c is { platform: PlatformId; data: ImportedData } => !!c.data);
}

/** What the browser may see: no tokens, ever. */
export function connectionViews(profileId: string): ConnectionView[] {
  return connectionRows(profileId).map((r) => {
    const data = freshImport(r);
    return {
      platform: r.platform as PlatformId,
      status: r.status as ConnectionView["status"],
      displayName: r.displayName,
      profileUrl: r.profileUrl,
      connectedAt: r.connectedAt,
      importedAt: data ? r.importedAt : null,
      itemCount: data?.items.length ?? 0,
      notes: data?.notes ?? [],
      lastError: r.lastError,
    };
  });
}
