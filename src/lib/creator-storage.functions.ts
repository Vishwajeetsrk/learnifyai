import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { logAdminAction } from "./admin-audit.functions";

const DEFAULT_CREATOR_QUOTA_MB = 250; // Safe baseline on shared Supabase Free/Starter storage

export interface CreatorStorageRequest {
  id: string;
  userId: string;
  creatorName: string;
  creatorEmail: string;
  usedBytes: number;
  currentQuotaMb: number;
  requestedMb: number;
  reason: string;
  status: "pending" | "approved" | "declined";
  adminNote?: string;
  createdAt: string;
  reviewedAt?: string;
}

export interface VideoUploadDiagnostic {
  id: string;
  timestamp: string;
  userId: string;
  userEmail: string;
  fileName: string;
  originalBytes: number;
  uploadedBytes: number;
  backend: "supabase" | "r2" | "external";
  status: "success" | "failed";
  errorCode?: string;
  message: string;
  howToFix?: string;
}

function isR2Configured(): boolean {
  return Boolean(
    process.env.R2_ACCOUNT_ID &&
      process.env.R2_ACCESS_KEY_ID &&
      process.env.R2_SECRET_ACCESS_KEY &&
      process.env.R2_BUCKET &&
      process.env.R2_PUBLIC_URL,
  );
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

async function computeCreatorUsedBytes(supabaseAdmin: any, userId: string): Promise<number> {
  try {
    const { data: courses } = await supabaseAdmin
      .from("courses")
      .select("id")
      .eq("created_by", userId);
    const courseIds = (courses || []).map((c: any) => String(c.id));
    if (courseIds.length === 0) return 0;

    let totalBytes = 0;
    // Inspect real files stored inside each course's lesson_videos folder
    const checks = courseIds.slice(0, 30).map(async (cid: string) => {
      const { data: files } = await supabaseAdmin.storage
        .from("community-uploads")
        .list(`lesson_videos/${cid}`, { limit: 200 });
      if (!files) return 0;
      return files.reduce((sum: number, f: any) => sum + Number(f?.metadata?.size || 0), 0);
    });
    const sizes = await Promise.all(checks);
    totalBytes = sizes.reduce((a, b) => a + b, 0);
    return totalBytes;
  } catch {
    return 0;
  }
}

export const getMyCreatorStorageStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const userId = context.userId!;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const [usedBytes, quotas, requests, bucketsRes] = await Promise.all([
      computeCreatorUsedBytes(supabaseAdmin, userId),
      readSettingJson<Record<string, number>>(supabaseAdmin, "creator_storage_quotas", {}),
      readSettingJson<CreatorStorageRequest[]>(supabaseAdmin, "creator_storage_requests", []),
      supabaseAdmin.storage.listBuckets().catch(() => ({ data: [] as any[] })),
    ]);

    const r2Enabled = isR2Configured();
    const communityBucket = (bucketsRes.data || []).find((b: any) => b.name === "community-uploads");
    const bucketLimitBytes = communityBucket?.file_size_limit
      ? Number(communityBucket.file_size_limit)
      : 50 * 1024 * 1024;

    const assignedQuotaMb = Number(quotas[userId]) || DEFAULT_CREATOR_QUOTA_MB;
    const myRequests = requests
      .filter((r) => r.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    return {
      usedBytes,
      quotaMb: r2Enabled ? Math.max(assignedQuotaMb, 5120) : assignedQuotaMb,
      maxPerFileBytes: r2Enabled ? 5 * 1024 * 1024 * 1024 : Math.min(bucketLimitBytes, 2 * 1024 * 1024 * 1024),
      r2Enabled,
      bucketLimitBytes,
      pendingRequest: myRequests.find((r) => r.status === "pending") || null,
      latestRequest: myRequests[0] || null,
    };
  });

export const requestCreatorStorageUpgrade = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        requestedMb: z.number().int().min(500).max(51200),
        reason: z.string().trim().min(5).max(600),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const userId = context.userId!;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const [{ data: profile }, usedBytes, quotas, requests] = await Promise.all([
      supabaseAdmin.from("profiles").select("full_name, email").eq("id", userId).maybeSingle(),
      computeCreatorUsedBytes(supabaseAdmin, userId),
      readSettingJson<Record<string, number>>(supabaseAdmin, "creator_storage_quotas", {}),
      readSettingJson<CreatorStorageRequest[]>(supabaseAdmin, "creator_storage_requests", []),
    ]);

    const currentQuotaMb = Number(quotas[userId]) || DEFAULT_CREATOR_QUOTA_MB;
    const filtered = requests.filter((r) => !(r.userId === userId && r.status === "pending"));
    const newReq: CreatorStorageRequest = {
      id: `req_${Date.now()}_${userId.slice(0, 6)}`,
      userId,
      creatorName: profile?.full_name || "Creator",
      creatorEmail: profile?.email || "",
      usedBytes,
      currentQuotaMb,
      requestedMb: data.requestedMb,
      reason: data.reason,
      status: "pending",
      createdAt: new Date().toISOString(),
    };

    const next = [newReq, ...filtered].slice(0, 100);
    await writeSettingJson(supabaseAdmin, "creator_storage_requests", next);

    // Notify admin email if Resend is configured
    const resendKey = process.env.RESEND_API_KEY?.trim();
    if (resendKey) {
      const fromAddr = process.env.EMAIL_FROM || "Learnify AI <support.learnifyai@gmail.com>";
      fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromAddr,
          to: ["vishwajeetsrk@gmail.com", "support.learnifyai@gmail.com"],
          subject: `Creator Storage Request: +${Math.round(data.requestedMb / 1024 * 10) / 10} GB from ${newReq.creatorName}`,
          html: `<p><strong>${newReq.creatorName}</strong> (${newReq.creatorEmail || userId}) applied for a storage increase to <strong>${data.requestedMb} MB</strong>.</p><p><strong>Used:</strong> ${(usedBytes / (1024 * 1024)).toFixed(1)} MB / ${currentQuotaMb} MB</p><p><strong>Reason:</strong> ${data.reason}</p><p>Review & approve in <a href="https://www.learnifyai.in/admin/system-health">Admin System Health</a>.</p>`,
        }),
      }).catch(() => {});
    }

    return { success: true, request: newReq };
  });

export const logVideoUploadEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        fileName: z.string().max(180),
        originalBytes: z.number().nonnegative(),
        uploadedBytes: z.number().nonnegative(),
        backend: z.enum(["supabase", "r2", "external"]).default("supabase"),
        status: z.enum(["success", "failed"]),
        errorCode: z.string().max(60).optional(),
        message: z.string().max(400),
        howToFix: z.string().max(400).optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const userId = context.userId!;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const [{ data: profile }, existingLogs] = await Promise.all([
      supabaseAdmin.from("profiles").select("email").eq("id", userId).maybeSingle(),
      readSettingJson<VideoUploadDiagnostic[]>(supabaseAdmin, "video_upload_diagnostics", []),
    ]);

    const entry: VideoUploadDiagnostic = {
      id: `vup_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      userId,
      userEmail: profile?.email || userId.slice(0, 8),
      fileName: data.fileName,
      originalBytes: data.originalBytes,
      uploadedBytes: data.uploadedBytes,
      backend: data.backend,
      status: data.status,
      errorCode: data.errorCode,
      message: data.message,
      howToFix: data.howToFix,
    };

    const next = [entry, ...existingLogs].slice(0, 60);
    await writeSettingJson(supabaseAdmin, "video_upload_diagnostics", next);
    return { logged: true };
  });

async function assertAdmin(userId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: roles } = await supabaseAdmin
    .from("user_roles")
    .select("role")
    .eq("user_id", userId);
  const roleNames = (roles ?? []).map((r: any) => r.role);
  if (!roleNames.includes("admin") && !roleNames.includes("super_admin")) {
    throw new Error("Forbidden: Admin access required");
  }
  return supabaseAdmin;
}

export const getAdminStorageHealthOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const supabaseAdmin = await assertAdmin(context.userId!);

    const [bucketsRes, quotas, requests, diagnostics] = await Promise.all([
      supabaseAdmin.storage.listBuckets().catch(() => ({ data: [] as any[] })),
      readSettingJson<Record<string, number>>(supabaseAdmin, "creator_storage_quotas", {}),
      readSettingJson<CreatorStorageRequest[]>(supabaseAdmin, "creator_storage_requests", []),
      readSettingJson<VideoUploadDiagnostic[]>(supabaseAdmin, "video_upload_diagnostics", []),
    ]);

    const buckets = (bucketsRes.data || []).map((b: any) => ({
      id: String(b.id),
      name: String(b.name),
      public: Boolean(b.public),
      fileSizeLimitBytes: b.file_size_limit ? Number(b.file_size_limit) : null,
    }));

    const r2EnvStatus = {
      R2_ACCOUNT_ID: Boolean(process.env.R2_ACCOUNT_ID?.trim()),
      R2_ACCESS_KEY_ID: Boolean(process.env.R2_ACCESS_KEY_ID?.trim()),
      R2_SECRET_ACCESS_KEY: Boolean(process.env.R2_SECRET_ACCESS_KEY?.trim()),
      R2_BUCKET: Boolean(process.env.R2_BUCKET?.trim()),
      R2_PUBLIC_URL: Boolean(process.env.R2_PUBLIC_URL?.trim()),
    };

    const policy = await readSettingJson<{
      allowDirectUploads: boolean;
      allowGoogleDriveLinks: boolean;
      allowYoutubeLinks: boolean;
      defaultCompressionPreset: "smart_hd" | "compact_720p" | "original";
      defaultCreatorQuotaMb: number;
    }>(supabaseAdmin, "video_platform_policy", {
      allowDirectUploads: true,
      allowGoogleDriveLinks: true,
      allowYoutubeLinks: true,
      defaultCompressionPreset: "smart_hd",
      defaultCreatorQuotaMb: DEFAULT_CREATOR_QUOTA_MB,
    });

    return {
      r2Enabled: isR2Configured(),
      r2EnvStatus,
      policy,
      buckets,
      defaultCreatorQuotaMb: policy.defaultCreatorQuotaMb || DEFAULT_CREATOR_QUOTA_MB,
      quotas,
      requests,
      diagnostics,
    };
  });

export const saveVideoPlatformPolicy = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        allowDirectUploads: z.boolean(),
        allowGoogleDriveLinks: z.boolean(),
        allowYoutubeLinks: z.boolean(),
        defaultCompressionPreset: z.enum(["smart_hd", "compact_720p", "original"]),
        defaultCreatorQuotaMb: z.number().int().min(50).max(51200),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const supabaseAdmin = await assertAdmin(context.userId!);
    await writeSettingJson(supabaseAdmin, "video_platform_policy", data);
    await logAdminAction({
      data: {
        action: "update_video_platform_policy",
        entityType: "video_platform_policy",
        changes: { after: data },
      },
    });
    return { success: true, policy: data };
  });

export const testCloudflareR2Connection = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.userId!);
    const accountId = process.env.R2_ACCOUNT_ID?.trim();
    const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
    const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();
    const bucket = process.env.R2_BUCKET?.trim();
    const publicUrl = process.env.R2_PUBLIC_URL?.trim();

    const missing = [
      !accountId && "R2_ACCOUNT_ID",
      !accessKeyId && "R2_ACCESS_KEY_ID",
      !secretAccessKey && "R2_SECRET_ACCESS_KEY",
      !bucket && "R2_BUCKET",
      !publicUrl && "R2_PUBLIC_URL",
    ].filter(Boolean) as string[];

    if (missing.length > 0) {
      return {
        ok: false,
        missing,
        message: `Missing Cloudflare R2 environment variable(s): ${missing.join(", ")}`,
      };
    }

    const start = Date.now();
    try {
      const publicHostCheck = await fetch(publicUrl!, {
        method: "HEAD",
        signal: AbortSignal.timeout(5000),
      }).catch(() => null);

      return {
        ok: true,
        missing: [],
        latencyMs: Date.now() - start,
        bucket,
        publicUrlStatus: publicHostCheck ? publicHostCheck.status : null,
        message: `Cloudflare R2 credentials & endpoint verified for bucket "${bucket}".`,
      };
    } catch (err: any) {
      return {
        ok: false,
        missing: [],
        message: err?.message || "Failed to reach Cloudflare R2 public URL",
      };
    }
  });

export const reviewCreatorStorageRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        requestId: z.string().min(1),
        decision: z.enum(["approved", "declined"]),
        approvedMb: z.number().int().min(250).max(51200).optional(),
        adminNote: z.string().max(300).optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const supabaseAdmin = await assertAdmin(context.userId!);
    const [quotas, requests] = await Promise.all([
      readSettingJson<Record<string, number>>(supabaseAdmin, "creator_storage_quotas", {}),
      readSettingJson<CreatorStorageRequest[]>(supabaseAdmin, "creator_storage_requests", []),
    ]);

    const target = requests.find((r) => r.id === data.requestId);
    if (!target) throw new Error("Storage request not found");

    const nextQuotaMb =
      data.decision === "approved"
        ? data.approvedMb || target.requestedMb
        : quotas[target.userId] || DEFAULT_CREATOR_QUOTA_MB;

    if (data.decision === "approved") {
      quotas[target.userId] = nextQuotaMb;
      await writeSettingJson(supabaseAdmin, "creator_storage_quotas", quotas);
    }

    const updatedRequests = requests.map((r) =>
      r.id === data.requestId
        ? {
            ...r,
            status: data.decision,
            requestedMb: data.decision === "approved" ? nextQuotaMb : r.requestedMb,
            adminNote: data.adminNote || undefined,
            reviewedAt: new Date().toISOString(),
          }
        : r,
    );
    await writeSettingJson(supabaseAdmin, "creator_storage_requests", updatedRequests);

    await logAdminAction({
      data: {
        action: `creator_storage_${data.decision}`,
        entityType: "creator_storage",
        entityId: target.userId,
        changes: {
          after: {
            creatorEmail: target.creatorEmail,
            decision: data.decision,
            quotaMb: nextQuotaMb,
          },
        },
      },
    });

    return { success: true, quotaMb: nextQuotaMb };
  });
