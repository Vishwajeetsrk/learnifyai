import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const DRIVE_SCOPES = [
  "https://www.googleapis.com/auth/drive.file",
  "https://www.googleapis.com/auth/userinfo.email",
].join(" ");

const ROOT_FOLDER_NAME = "Learnify AI Courses";
const REGISTRY_KEY = "creator_drive_registry";
const OAUTH_CONFIG_KEY = "creator_drive_oauth_config";

export interface CreatorDriveOAuthOverride {
  clientId?: string;
  clientSecret?: string;
  redirectUri?: string;
  updatedAt?: string;
}

export interface CourseDriveFolderMeta {
  folderId: string;
  folderName: string;
  webViewLink?: string;
  updatedAt: string;
}

interface CreatorDrivePrivateRecord {
  userId: string;
  googleEmail: string;
  accessToken: string;
  refreshToken?: string;
  expiresAt: number;
  rootFolderId?: string;
  rootFolderName: string;
  courseFolders: Record<string, CourseDriveFolderMeta>;
  connectedAt: string;
  updatedAt: string;
}

export interface CreatorDriveRegistryEntry {
  userId: string;
  creatorEmail: string;
  creatorName: string;
  role: string;
  googleEmail: string;
  connected: boolean;
  suspended: boolean;
  rootFolderId?: string;
  folderCount: number;
  connectedAt?: string;
  updatedAt: string;
  lastError?: string;
}

export interface CreatorDriveStatusResult {
  eligible: boolean;
  role: string;
  suspended: boolean;
  configured: boolean;
  connected: boolean;
  googleEmail?: string;
  rootFolderId?: string;
  rootFolderName: string;
  courseFolders: Record<string, CourseDriveFolderMeta>;
  lastError?: string;
  configuredRedirectUri?: string;
  activeRedirectUri?: string;
}

export function normalizeDriveOrigin(origin?: string): string {
  const raw = (origin || process.env.VITE_PUBLIC_SITE_URL || "https://www.learnifyai.in")
    .trim()
    .replace(/\/+$/, "");
  // Canonicalize apex learnifyai.in -> www.learnifyai.in so Google Console only needs the canonical URI
  if (/^https?:\/\/learnifyai\.in$/i.test(raw)) {
    return "https://www.learnifyai.in";
  }
  return raw;
}

export function resolveDriveRedirectUri(origin?: string, customPinnedUri?: string): string {
  const pinned = (customPinnedUri || process.env.GOOGLE_DRIVE_REDIRECT_URI || "").trim().replace(/\/+$/, "");
  if (pinned) return pinned;
  return `${normalizeDriveOrigin(origin)}/api/google-drive/callback`;
}

async function readDriveOAuthOverride(supabaseAdmin?: any): Promise<CreatorDriveOAuthOverride> {
  if (!supabaseAdmin) return {};
  return await readSettingJson<CreatorDriveOAuthOverride>(supabaseAdmin, OAUTH_CONFIG_KEY, {});
}

async function resolveGoogleDriveOAuthConfig(supabaseAdmin?: any) {
  const override = await readDriveOAuthOverride(supabaseAdmin);
  const envClientId =
    process.env.GOOGLE_DRIVE_CLIENT_ID ||
    process.env.GOOGLE_CLIENT_ID ||
    process.env.SUPABASE_GOOGLE_CLIENT_ID ||
    "";
  const envClientSecret =
    process.env.GOOGLE_DRIVE_CLIENT_SECRET ||
    process.env.GOOGLE_CLIENT_SECRET ||
    process.env.SUPABASE_GOOGLE_CLIENT_SECRET ||
    "";
  const clientId = (override.clientId || envClientId).trim();
  const clientSecret = (override.clientSecret || envClientSecret).trim();
  const pinnedRedirectUri = (override.redirectUri || process.env.GOOGLE_DRIVE_REDIRECT_URI || "")
    .trim()
    .replace(/\/+$/, "");
  return {
    clientId,
    clientSecret,
    pinnedRedirectUri: pinnedRedirectUri || undefined,
    hasAdminOverride: Boolean(override.clientId || override.clientSecret || override.redirectUri),
    hasCustomSecret: Boolean(override.clientSecret?.trim()),
    configured: Boolean(clientId && clientSecret),
  };
}

function getStateSigningSecret(): string {
  return (
    process.env.GOOGLE_DRIVE_STATE_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.GOOGLE_CLIENT_SECRET ||
    "learnify-creator-drive-hmac-v1"
  );
}

export async function signDriveOAuthState(
  userId: string,
  returnTo = "/studio",
  redirectUri?: string,
): Promise<string> {
  const { createHmac, randomBytes } = await import("node:crypto");
  const payload = {
    userId,
    nonce: randomBytes(16).toString("hex"),
    exp: Date.now() + 10 * 60 * 1000,
    returnTo,
    redirectUri: redirectUri || undefined,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = createHmac("sha256", getStateSigningSecret()).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

export async function verifyDriveOAuthState(
  token: string,
): Promise<{ userId: string; returnTo: string; redirectUri?: string } | null> {
  const { createHmac, timingSafeEqual } = await import("node:crypto");
  const parts = String(token || "").split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = createHmac("sha256", getStateSigningSecret()).update(encoded).digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    if (!parsed?.userId || typeof parsed.exp !== "number" || Date.now() > parsed.exp) {
      return null;
    }
    return {
      userId: String(parsed.userId),
      returnTo: typeof parsed.returnTo === "string" && parsed.returnTo.startsWith("/") ? parsed.returnTo : "/studio",
      redirectUri: typeof parsed.redirectUri === "string" ? parsed.redirectUri : undefined,
    };
  } catch {
    return null;
  }
}

async function readSettingJson<T>(supabaseAdmin: any, key: string, fallback: T): Promise<T> {
  try {
    const { data } = await supabaseAdmin
      .from("site_settings")
      .select("value")
      .eq("key", key)
      .maybeSingle();
    if (!data?.value) return fallback;
    return typeof data.value === "string" ? (JSON.parse(data.value) as T) : (data.value as T);
  } catch {
    return fallback;
  }
}

async function writeSettingJson(supabaseAdmin: any, key: string, value: unknown): Promise<void> {
  await supabaseAdmin.from("site_settings").upsert(
    {
      key,
      value: JSON.stringify(value),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "key" },
  );
}

function privateKeyForUser(userId: string) {
  return `creator_drive_private_${userId}`;
}

async function getUserRoleSet(supabaseAdmin: any, userId: string): Promise<Set<string>> {
  const { data } = await supabaseAdmin.from("user_roles").select("role").eq("user_id", userId);
  return new Set((data || []).map((r: any) => String(r.role)));
}

function pickPrimaryRole(roles: Set<string>): { eligible: boolean; label: string; isAdmin: boolean } {
  const isAdmin = roles.has("super_admin") || roles.has("admin");
  if (roles.has("super_admin")) return { eligible: true, label: "super_admin", isAdmin: true };
  if (roles.has("admin")) return { eligible: true, label: "admin", isAdmin: true };
  if (roles.has("creator")) return { eligible: true, label: "creator", isAdmin: false };
  if (roles.has("coach")) return { eligible: true, label: "coach", isAdmin: false };
  return { eligible: false, label: "student", isAdmin: false };
}

async function getValidAccessToken(
  supabaseAdmin: any,
  userId: string,
  priv: CreatorDrivePrivateRecord,
): Promise<{ token: string; record: CreatorDrivePrivateRecord }> {
  if (priv.accessToken && priv.expiresAt > Date.now() + 90_000) {
    return { token: priv.accessToken, record: priv };
  }
  if (!priv.refreshToken) {
    throw new Error("Google Drive session expired. Please reconnect your Drive account.");
  }
  const { clientId, clientSecret, configured } = await resolveGoogleDriveOAuthConfig(supabaseAdmin);
  if (!configured) {
    throw new Error("Google Drive OAuth credentials are not configured on the server.");
  }
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: priv.refreshToken,
      grant_type: "refresh_token",
    }),
  });
  const json = (await res.json()) as any;
  if (!res.ok || !json.access_token) {
    throw new Error(json.error_description || json.error || "Failed to refresh Google Drive token.");
  }
  const updated: CreatorDrivePrivateRecord = {
    ...priv,
    accessToken: json.access_token,
    expiresAt: Date.now() + Number(json.expires_in || 3600) * 1000,
    updatedAt: new Date().toISOString(),
  };
  await writeSettingJson(supabaseAdmin, privateKeyForUser(userId), updated);
  return { token: updated.accessToken, record: updated };
}

async function driveJsonFetch(token: string, url: string, init: RequestInit = {}) {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
  });
  const text = await res.text();
  let body: any = {};
  try {
    body = text ? JSON.parse(text) : {};
  } catch {
    body = { raw: text };
  }
  if (!res.ok) {
    throw new Error(body?.error?.message || body?.error_description || `Google Drive API (${res.status})`);
  }
  return body;
}

async function ensureRootCoursesFolder(token: string, existingRootId?: string): Promise<string> {
  if (existingRootId) {
    try {
      const check = await driveJsonFetch(
        token,
        `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(existingRootId)}?fields=id,name,trashed`,
      );
      if (check?.id && !check.trashed) return String(check.id);
    } catch {
      // recreate if deleted or inaccessible
    }
  }
  const query = encodeURIComponent(
    `name='${ROOT_FOLDER_NAME}' and mimeType='application/vnd.google-apps.folder' and trashed=false`,
  );
  const found = await driveJsonFetch(
    token,
    `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name)&pageSize=1`,
  );
  if (found?.files?.[0]?.id) {
    return String(found.files[0].id);
  }
  const created = await driveJsonFetch(token, "https://www.googleapis.com/drive/v3/files?fields=id,name", {
    method: "POST",
    body: JSON.stringify({
      name: ROOT_FOLDER_NAME,
      mimeType: "application/vnd.google-apps.folder",
    }),
  });
  return String(created.id);
}

async function upsertRegistryEntry(
  supabaseAdmin: any,
  entry: Partial<CreatorDriveRegistryEntry> & { userId: string },
) {
  const list = await readSettingJson<CreatorDriveRegistryEntry[]>(supabaseAdmin, REGISTRY_KEY, []);
  const idx = list.findIndex((r) => r.userId === entry.userId);
  const now = new Date().toISOString();
  const base: CreatorDriveRegistryEntry =
    idx >= 0
      ? list[idx]
      : {
          userId: entry.userId,
          creatorEmail: "",
          creatorName: "",
          role: "creator",
          googleEmail: "",
          connected: false,
          suspended: false,
          folderCount: 0,
          updatedAt: now,
        };
  const next: CreatorDriveRegistryEntry = { ...base, ...entry, updatedAt: now };
  if (idx >= 0) list[idx] = next;
  else list.unshift(next);
  await writeSettingJson(supabaseAdmin, REGISTRY_KEY, list);
  return next;
}

export async function completeCreatorDriveOAuthFromCallback(opts: {
  sessionUserId: string;
  sessionUserEmail?: string;
  code: string;
  stateToken: string;
  callbackUrl: string;
}): Promise<{ returnTo: string; googleEmail: string }> {
  const verified = await verifyDriveOAuthState(opts.stateToken);
  if (!verified) {
    throw new Error("Invalid or expired OAuth state. Please try connecting Drive again.");
  }
  // Critical Security Isolation: bind state userId strictly to the logged-in session user
  if (verified.userId !== opts.sessionUserId) {
    throw new Error("Security mismatch: logged-in Learnify user does not match OAuth request owner.");
  }

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const roles = await getUserRoleSet(supabaseAdmin, opts.sessionUserId);
  const roleInfo = pickPrimaryRole(roles);
  if (!roleInfo.eligible) {
    throw new Error("Only Admin-approved Creators or Coaches can connect Google Drive.");
  }

  const existingRegistry = await readSettingJson<CreatorDriveRegistryEntry[]>(supabaseAdmin, REGISTRY_KEY, []);
  const regEntry = existingRegistry.find((r) => r.userId === opts.sessionUserId);
  if (regEntry?.suspended) {
    throw new Error("Your Creator Google Drive access is currently suspended by Admin.");
  }

  const { clientId, clientSecret, configured, pinnedRedirectUri } =
    await resolveGoogleDriveOAuthConfig(supabaseAdmin);
  if (!configured) {
    throw new Error("Google Drive OAuth credentials are not configured on the server.");
  }

  const tokenRedirectUri = verified.redirectUri || pinnedRedirectUri || opts.callbackUrl;
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code: opts.code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: tokenRedirectUri,
      grant_type: "authorization_code",
    }),
  });
  const tokenJson = (await tokenRes.json()) as any;
  if (!tokenRes.ok || !tokenJson.access_token) {
    throw new Error(tokenJson.error_description || tokenJson.error || "Google OAuth token exchange failed.");
  }

  const profileRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
    headers: { Authorization: `Bearer ${tokenJson.access_token}` },
  });
  const profileJson = (await profileRes.json()) as any;
  const googleEmail = String(profileJson?.email || "").trim();
  if (!googleEmail) {
    throw new Error("Could not verify your Google account email.");
  }

  const prevPriv = await readSettingJson<CreatorDrivePrivateRecord | null>(
    supabaseAdmin,
    privateKeyForUser(opts.sessionUserId),
    null,
  );
  const rootFolderId = await ensureRootCoursesFolder(
    tokenJson.access_token,
    prevPriv?.googleEmail === googleEmail ? prevPriv?.rootFolderId : undefined,
  );

  const now = new Date().toISOString();
  const nextPriv: CreatorDrivePrivateRecord = {
    userId: opts.sessionUserId,
    googleEmail,
    accessToken: tokenJson.access_token,
    refreshToken: tokenJson.refresh_token || prevPriv?.refreshToken,
    expiresAt: Date.now() + Number(tokenJson.expires_in || 3600) * 1000,
    rootFolderId,
    rootFolderName: ROOT_FOLDER_NAME,
    courseFolders: prevPriv?.googleEmail === googleEmail ? prevPriv?.courseFolders || {} : {},
    connectedAt: prevPriv?.connectedAt || now,
    updatedAt: now,
  };

  await writeSettingJson(supabaseAdmin, privateKeyForUser(opts.sessionUserId), nextPriv);

  const { data: userProfile } = await supabaseAdmin
    .from("profiles")
    .select("full_name, email")
    .eq("id", opts.sessionUserId)
    .maybeSingle();

  await upsertRegistryEntry(supabaseAdmin, {
    userId: opts.sessionUserId,
    creatorEmail: String(userProfile?.email || opts.sessionUserEmail || ""),
    creatorName: String(userProfile?.full_name || "Creator"),
    role: roleInfo.label,
    googleEmail,
    connected: true,
    suspended: false,
    rootFolderId,
    folderCount: Object.keys(nextPriv.courseFolders).length,
    connectedAt: nextPriv.connectedAt,
    lastError: undefined,
  });

  return { returnTo: verified.returnTo, googleEmail };
}

export const getMyCreatorDriveStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<CreatorDriveStatusResult> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const roles = await getUserRoleSet(supabaseAdmin, context.userId);
    const roleInfo = pickPrimaryRole(roles);
    const { configured, pinnedRedirectUri } = await resolveGoogleDriveOAuthConfig(supabaseAdmin);
    const registry = await readSettingJson<CreatorDriveRegistryEntry[]>(supabaseAdmin, REGISTRY_KEY, []);
    const reg = registry.find((r) => r.userId === context.userId);
    const priv = await readSettingJson<CreatorDrivePrivateRecord | null>(
      supabaseAdmin,
      privateKeyForUser(context.userId),
      null,
    );

    return {
      eligible: roleInfo.eligible,
      role: roleInfo.label,
      suspended: Boolean(reg?.suspended),
      configured,
      connected: Boolean(priv?.accessToken || priv?.refreshToken) && !reg?.suspended,
      googleEmail: priv?.googleEmail || reg?.googleEmail || undefined,
      rootFolderId: priv?.rootFolderId || reg?.rootFolderId,
      rootFolderName: ROOT_FOLDER_NAME,
      courseFolders: priv?.courseFolders || {},
      lastError: reg?.lastError,
      configuredRedirectUri: pinnedRedirectUri,
      activeRedirectUri: resolveDriveRedirectUri(undefined, pinnedRedirectUri),
    };
  });

export const beginCreatorDriveOAuth = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        origin: z.string().url().optional(),
        returnTo: z.string().optional(),
      })
      .parse(d),
  )
  .handler(async ({ context, data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const roles = await getUserRoleSet(supabaseAdmin, context.userId);
    const roleInfo = pickPrimaryRole(roles);
    if (!roleInfo.eligible) {
      throw new Error("Only Admin-approved Creators or Coaches can connect their Google Drive.");
    }
    const registry = await readSettingJson<CreatorDriveRegistryEntry[]>(supabaseAdmin, REGISTRY_KEY, []);
    const reg = registry.find((r) => r.userId === context.userId);
    if (reg?.suspended) {
      throw new Error("Your Creator Drive integration is suspended by Admin. Contact support to restore access.");
    }
    const { clientId, configured, pinnedRedirectUri } = await resolveGoogleDriveOAuthConfig(supabaseAdmin);
    if (!configured) {
      throw new Error(
        "Google Drive OAuth client keys (GOOGLE_DRIVE_CLIENT_ID & GOOGLE_DRIVE_CLIENT_SECRET) are missing. Configure them in Admin → System Health or environment variables.",
      );
    }

    const redirectUri = resolveDriveRedirectUri(data.origin, pinnedRedirectUri);
    const state = await signDriveOAuthState(context.userId, data.returnTo || "/studio", redirectUri);

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: DRIVE_SCOPES,
      access_type: "offline",
      prompt: "consent select_account",
      include_granted_scopes: "true",
      state,
    });

    return { url: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}` };
  });

async function syncFolderInternal(
  supabaseAdmin: any,
  ownerUserId: string,
  courseId: string,
  courseTitle: string,
): Promise<CourseDriveFolderMeta | null> {
  const priv = await readSettingJson<CreatorDrivePrivateRecord | null>(
    supabaseAdmin,
    privateKeyForUser(ownerUserId),
    null,
  );
  if (!priv) return null;

  const { token, record } = await getValidAccessToken(supabaseAdmin, ownerUserId, priv);
  const rootId = await ensureRootCoursesFolder(token, record.rootFolderId);
  const sanitizedTitle = courseTitle.replace(/[\\/:*?"<>|]/g, "-").trim().slice(0, 120) || "Untitled Course";

  const existingMeta = record.courseFolders?.[courseId];
  let folderId: string | undefined = existingMeta?.folderId;
  let webViewLink: string | undefined = existingMeta?.webViewLink;

  if (folderId) {
    try {
      const updated = await driveJsonFetch(
        token,
        `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(folderId)}?fields=id,name,webViewLink,trashed`,
      );
      if (updated?.id && !updated.trashed) {
        if (updated.name !== sanitizedTitle) {
          const renamed = await driveJsonFetch(
            token,
            `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(folderId)}?fields=id,name,webViewLink`,
            {
              method: "PATCH",
              body: JSON.stringify({ name: sanitizedTitle }),
            },
          );
          webViewLink = renamed.webViewLink || webViewLink;
        }
      } else {
        folderId = undefined;
      }
    } catch {
      folderId = undefined;
    }
  }

  if (!folderId) {
    const created = await driveJsonFetch(
      token,
      "https://www.googleapis.com/drive/v3/files?fields=id,name,webViewLink",
      {
        method: "POST",
        body: JSON.stringify({
          name: sanitizedTitle,
          mimeType: "application/vnd.google-apps.folder",
          parents: [rootId],
        }),
      },
    );
    folderId = String(created.id);
    webViewLink = created.webViewLink;
  }

  const nextMeta: CourseDriveFolderMeta = {
    folderId: folderId || "",
    folderName: sanitizedTitle,
    webViewLink,
    updatedAt: new Date().toISOString(),
  };

  const nextPriv: CreatorDrivePrivateRecord = {
    ...record,
    rootFolderId: rootId,
    courseFolders: {
      ...record.courseFolders,
      [courseId]: nextMeta,
    },
    updatedAt: new Date().toISOString(),
  };
  await writeSettingJson(supabaseAdmin, privateKeyForUser(ownerUserId), nextPriv);
  await upsertRegistryEntry(supabaseAdmin, {
    userId: ownerUserId,
    rootFolderId: rootId,
    folderCount: Object.keys(nextPriv.courseFolders).length,
    lastError: undefined,
  });

  return nextMeta;
}

export const completeCreatorDriveOAuth = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        code: z.string().min(5),
        stateToken: z.string().min(10),
        origin: z.string().url().optional(),
      })
      .parse(d),
  )
  .handler(async ({ context, data }) => {
    return await completeCreatorDriveOAuthFromCallback({
      sessionUserId: context.userId!,
      code: data.code,
      stateToken: data.stateToken,
      callbackUrl: resolveDriveRedirectUri(data.origin),
    });
  });

export const syncCreatorCourseDriveFolder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        courseId: z.string().min(1),
        courseTitle: z.string().min(1).max(150),
      })
      .parse(d),
  )
  .handler(async ({ context, data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const roles = await getUserRoleSet(supabaseAdmin, context.userId);
    const roleInfo = pickPrimaryRole(roles);
    if (!roleInfo.eligible) {
      throw new Error("Creator or Coach approval required.");
    }

    const { data: courseRow } = await supabaseAdmin
      .from("courses")
      .select("id, created_by")
      .eq("id", data.courseId)
      .maybeSingle();

    if (!courseRow) {
      throw new Error("Course not found.");
    }
    // Strictly isolate: only the course owner (using their own connected Drive) or Admin owning that course can sync
    if (String(courseRow.created_by) !== context.userId && !roleInfo.isAdmin) {
      throw new Error("Access denied: you can only create folders for your own courses.");
    }
    const targetOwnerId = String(courseRow.created_by || context.userId);
    if (targetOwnerId !== context.userId) {
      throw new Error("Cross-account isolation: creators can only sync folders into their own connected Google Drive.");
    }

    const registry = await readSettingJson<CreatorDriveRegistryEntry[]>(supabaseAdmin, REGISTRY_KEY, []);
    const reg = registry.find((r) => r.userId === context.userId);
    if (reg?.suspended) {
      throw new Error("Your Creator Drive access has been suspended by Admin.");
    }

    const folder = await syncFolderInternal(supabaseAdmin, context.userId, data.courseId, data.courseTitle);
    return { synced: Boolean(folder), folder };
  });

export const createCreatorDriveResumableSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        courseId: z.string().min(1),
        courseTitle: z.string().min(1),
        fileName: z.string().min(1),
        mimeType: z.string().default("video/mp4"),
        fileSize: z.number().int().positive(),
      })
      .parse(d),
  )
  .handler(async ({ context, data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const roles = await getUserRoleSet(supabaseAdmin, context.userId);
    const roleInfo = pickPrimaryRole(roles);
    if (!roleInfo.eligible) throw new Error("Creator or Coach role required.");

    const registry = await readSettingJson<CreatorDriveRegistryEntry[]>(supabaseAdmin, REGISTRY_KEY, []);
    const reg = registry.find((r) => r.userId === context.userId);
    if (reg?.suspended) throw new Error("Your Google Drive access is currently suspended by Admin.");

    const { data: courseRow } = await supabaseAdmin
      .from("courses")
      .select("id, created_by")
      .eq("id", data.courseId)
      .maybeSingle();
    if (!courseRow || String(courseRow.created_by) !== context.userId) {
      throw new Error("Access denied: you may only upload videos into your own course folder.");
    }

    const folder = await syncFolderInternal(supabaseAdmin, context.userId, data.courseId, data.courseTitle);
    if (!folder?.folderId) {
      throw new Error("Connect your Google Drive in Creator Studio first before uploading to Drive.");
    }

    const priv = await readSettingJson<CreatorDrivePrivateRecord | null>(
      supabaseAdmin,
      privateKeyForUser(context.userId),
      null,
    );
    if (!priv) throw new Error("Google Drive is not connected.");
    const { token } = await getValidAccessToken(supabaseAdmin, context.userId, priv);

    const initRes = await fetch(
      "https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name,webViewLink",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json; charset=UTF-8",
          "X-Upload-Content-Type": data.mimeType || "video/mp4",
          "X-Upload-Content-Length": String(data.fileSize),
        },
        body: JSON.stringify({
          name: data.fileName,
          parents: [folder.folderId],
        }),
      },
    );

    const uploadUrl = initRes.headers.get("Location");
    if (!initRes.ok || !uploadUrl) {
      const errText = await initRes.text().catch(() => "");
      throw new Error(`Could not initialize Google Drive upload (${initRes.status}): ${errText}`);
    }

    return {
      uploadUrl,
      folderId: folder.folderId,
      folderName: folder.folderName,
    };
  });

export const finalizeCreatorDriveVideoUpload = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ fileId: z.string().min(5) }).parse(d))
  .handler(async ({ context, data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const priv = await readSettingJson<CreatorDrivePrivateRecord | null>(
      supabaseAdmin,
      privateKeyForUser(context.userId),
      null,
    );
    if (!priv) throw new Error("Google Drive is not connected.");
    const { token } = await getValidAccessToken(supabaseAdmin, context.userId, priv);

    // Scoped strictly under drive.file to ONLY this file uploaded by this creator
    await driveJsonFetch(
      token,
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(data.fileId)}/permissions`,
      {
        method: "POST",
        body: JSON.stringify({
          role: "reader",
          type: "anyone",
        }),
      },
    );

    return {
      fileId: data.fileId,
      previewUrl: `https://drive.google.com/file/d/${data.fileId}/preview`,
    };
  });

export const disconnectMyCreatorDrive = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const priv = await readSettingJson<CreatorDrivePrivateRecord | null>(
      supabaseAdmin,
      privateKeyForUser(context.userId),
      null,
    );
    if (priv?.accessToken) {
      fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(priv.accessToken)}`, {
        method: "POST",
      }).catch(() => {});
    }
    await supabaseAdmin.from("site_settings").delete().eq("key", privateKeyForUser(context.userId));
    await upsertRegistryEntry(supabaseAdmin, {
      userId: context.userId,
      connected: false,
      googleEmail: "",
      rootFolderId: undefined,
      folderCount: 0,
    });
    return { disconnected: true };
  });

export const adminListCreatorDrives = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const roles = await getUserRoleSet(supabaseAdmin, context.userId);
    if (!roles.has("super_admin") && !roles.has("admin")) {
      throw new Error("Admin access required");
    }
    const cfg = await resolveGoogleDriveOAuthConfig(supabaseAdmin);
    const entries = await readSettingJson<CreatorDriveRegistryEntry[]>(supabaseAdmin, REGISTRY_KEY, []);
    const maskedClientId = cfg.clientId
      ? cfg.clientId.length > 18
        ? `${cfg.clientId.slice(0, 10)}...${cfg.clientId.slice(-14)}`
        : cfg.clientId
      : "";
    return {
      configured: cfg.configured,
      hasAdminOverride: cfg.hasAdminOverride,
      hasCustomSecret: cfg.hasCustomSecret,
      maskedClientId,
      pinnedRedirectUri: cfg.pinnedRedirectUri || "",
      activeRedirectUri: resolveDriveRedirectUri(undefined, cfg.pinnedRedirectUri),
      entries,
    };
  });

export const adminSaveCreatorDriveOAuthConfig = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        clientId: z.string().trim().max(300).optional(),
        clientSecret: z.string().trim().max(300).optional(),
        redirectUri: z.string().trim().max(500).optional(),
      })
      .parse(d),
  )
  .handler(async ({ context, data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const roles = await getUserRoleSet(supabaseAdmin, context.userId);
    if (!roles.has("super_admin") && !roles.has("admin")) {
      throw new Error("Admin access required");
    }

    const existing = await readDriveOAuthOverride(supabaseAdmin);
    const cleanedUri = (data.redirectUri || "").trim().replace(/\/+$/, "");
    if (cleanedUri && !/^https?:\/\/.+/i.test(cleanedUri)) {
      throw new Error("Redirect URI must start with https:// (or http://localhost...)");
    }

    const nextConfig: CreatorDriveOAuthOverride = {
      clientId: data.clientId !== undefined ? data.clientId : existing.clientId,
      clientSecret:
        data.clientSecret && data.clientSecret.trim().length > 0
          ? data.clientSecret.trim()
          : existing.clientSecret,
      redirectUri: data.redirectUri !== undefined ? cleanedUri : existing.redirectUri,
      updatedAt: new Date().toISOString(),
    };

    await writeSettingJson(supabaseAdmin, OAUTH_CONFIG_KEY, nextConfig);

    const { data: adminProfile } = await supabaseAdmin
      .from("profiles")
      .select("email")
      .eq("id", context.userId)
      .maybeSingle();

    await supabaseAdmin
      .from("admin_audit_logs")
      .insert({
        actor_id: context.userId,
        actor_email: (adminProfile as any)?.email || null,
        action: "creator_drive_oauth_config_updated",
        entity_type: "site_settings",
        entity_id: OAUTH_CONFIG_KEY,
        metadata: JSON.stringify({
          hasClientId: Boolean(nextConfig.clientId),
          hasClientSecret: Boolean(nextConfig.clientSecret),
          redirectUri: nextConfig.redirectUri || "auto",
        }),
      })
      .then(() => {});

    return { ok: true };
  });

export const adminSetCreatorDriveAccess = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        targetUserId: z.string().min(1),
        action: z.enum(["approve", "suspend", "revoke"]),
      })
      .parse(d),
  )
  .handler(async ({ context, data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const roles = await getUserRoleSet(supabaseAdmin, context.userId);
    if (!roles.has("super_admin") && !roles.has("admin")) {
      throw new Error("Admin access required");
    }

    const entries = await readSettingJson<CreatorDriveRegistryEntry[]>(supabaseAdmin, REGISTRY_KEY, []);
    const target = entries.find((e) => e.userId === data.targetUserId);

    if (data.action === "revoke") {
      const priv = await readSettingJson<CreatorDrivePrivateRecord | null>(
        supabaseAdmin,
        privateKeyForUser(data.targetUserId),
        null,
      );
      if (priv?.accessToken) {
        fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(priv.accessToken)}`, {
          method: "POST",
        }).catch(() => {});
      }
      await supabaseAdmin.from("site_settings").delete().eq("key", privateKeyForUser(data.targetUserId));
      await upsertRegistryEntry(supabaseAdmin, {
        userId: data.targetUserId,
        connected: false,
        suspended: true,
        googleEmail: "",
        rootFolderId: undefined,
        folderCount: 0,
      });
    } else {
      await upsertRegistryEntry(supabaseAdmin, {
        userId: data.targetUserId,
        suspended: data.action === "suspend",
      });
    }

    const { data: adminProfile } = await supabaseAdmin
      .from("profiles")
      .select("email")
      .eq("id", context.userId)
      .maybeSingle();

    await supabaseAdmin
      .from("admin_audit_logs")
      .insert({
        actor_id: context.userId,
        actor_email: (adminProfile as any)?.email || null,
        action: `creator_drive_${data.action}`,
        entity_type: "creator_drive",
        entity_id: data.targetUserId,
        metadata: JSON.stringify({ googleEmail: target?.googleEmail || null }),
      })
      .then(() => {});

    return { ok: true };
  });
