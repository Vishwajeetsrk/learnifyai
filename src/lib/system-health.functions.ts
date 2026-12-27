import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

async function checkAdminRole(userId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: roles } = await supabaseAdmin
    .from("user_roles")
    .select("role")
    .eq("user_id", userId);
  const userRoles = (roles ?? []).map((r: any) => r.role);
  if (!userRoles.includes("super_admin") && !userRoles.includes("admin")) {
    throw new Error("Forbidden: Admin role required");
  }
}

export type IntegrationHealthState =
  | "CONNECTED"
  | "HEALTHY"
  | "DEGRADED"
  | "EXPIRED"
  | "MISCONFIGURED"
  | "DISABLED"
  | "NOT_CONFIGURED"
  | "FAILING"
  | "UNKNOWN";

export interface SystemDiagnosticIssue {
  id: string;
  severity: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  category: string;
  title: string;
  whatIsWrong: string;
  whyItMatters: string;
  affectedUsers: string;
  howToFix: string;
  suggestedAction: string;
  count: number;
}

export const getSystemHealth = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const userId = context.userId!;
    await checkAdminRole(userId);

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const results: Record<string, any> = {};
    const issues: SystemDiagnosticIssue[] = [];
    const nowIso = new Date().toISOString();

    // 1. Supabase connection health
    try {
      const start = Date.now();
      const { error: pingErr } = await supabaseAdmin
        .from("admin_audit_logs")
        .select("id")
        .limit(1);
      results.supabase = {
        status: pingErr ? "failing" : "healthy",
        state: pingErr ? ("FAILING" as IntegrationHealthState) : ("HEALTHY" as IntegrationHealthState),
        latency: Date.now() - start,
        lastCheck: nowIso,
        lastSuccess: pingErr ? null : nowIso,
        error: pingErr?.message || null,
        owner: "Platform Infrastructure",
      };
      if (pingErr) {
        issues.push({
          id: "supa-db-fail",
          severity: "CRITICAL",
          category: "Database",
          title: "Supabase database query error",
          whatIsWrong: pingErr.message,
          whyItMatters: "Core auth, courses, payments, and Career OS queries fail.",
          affectedUsers: "All users",
          howToFix: "Check SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and project health in Supabase.",
          suggestedAction: "Inspect Supabase project status",
          count: 1,
        });
      }
    } catch (e: any) {
      results.supabase = { status: "error", state: "FAILING", latency: null, error: e.message };
    }

    // 2. Database connection pool
    try {
      const { data: poolInfo } = await supabaseAdmin.rpc("pg_stat_activity" as any);
      const activeConns = Array.isArray(poolInfo)
        ? poolInfo.filter((r: any) => r.state === "active").length
        : 0;
      const idleConns = Array.isArray(poolInfo)
        ? poolInfo.filter((r: any) => r.state === "idle").length
        : 0;
      results.database = {
        status: "healthy",
        state: "HEALTHY",
        activeConnections: activeConns,
        idleConnections: idleConns,
        lastCheck: nowIso,
      };
    } catch {
      results.database = { status: "unknown", state: "UNKNOWN", note: "Cannot query pool stats", lastCheck: nowIso };
    }

    // 3. AI Provider status checks (LIVE network pings, never env-only)
    const providers = ["Groq", "Gemini", "OpenRouter"];
    let healthyAiProviders = 0;
    for (const name of providers) {
      const key =
        name === "Groq"
          ? process.env.GROQ_API_KEY
          : name === "Gemini"
            ? process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY
            : process.env.OPENROUTER_API_KEY;
      const url =
        name === "Groq"
          ? "https://api.groq.com/openai/v1/models"
          : name === "Gemini"
            ? `https://generativelanguage.googleapis.com/v1beta/models?key=${key}`
            : "https://openrouter.ai/api/v1/models";

      if (!key?.trim()) {
        results[name] = {
          status: "not_configured",
          state: "NOT_CONFIGURED",
          message: "API key not set",
          lastCheck: nowIso,
          owner: "AI Gateway",
        };
        continue;
      }

      try {
        const start = Date.now();
        const headers: Record<string, string> =
          name === "Gemini" ? {} : { Authorization: `Bearer ${key}` };
        const res = await fetch(url, {
          headers,
          signal: AbortSignal.timeout(5000),
        });
        const latency = Date.now() - start;
        if (res.ok) healthyAiProviders++;
        results[name] = {
          status: res.ok ? "healthy" : "error",
          state: res.ok ? "HEALTHY" : res.status === 401 ? "EXPIRED" : "FAILING",
          latency,
          statusCode: res.status,
          lastCheck: nowIso,
          lastSuccess: res.ok ? nowIso : null,
          error: res.ok ? null : `HTTP ${res.status}`,
          owner: "AI Gateway",
        };
        if (!res.ok) {
          issues.push({
            id: `ai-${name.toLowerCase()}-fail`,
            severity: "HIGH",
            category: "AI Gateway",
            title: `${name} AI provider returning HTTP ${res.status}`,
            whatIsWrong: `Live health ping to ${name} failed with HTTP ${res.status}.`,
            whyItMatters: "AI requests routed to this provider will fail over or degrade.",
            affectedUsers: "AI Tutor, Career Copilot, ATS & Roadmap users",
            howToFix: `Verify ${name.toUpperCase()}_API_KEY and quota limits on provider dashboard.`,
            suggestedAction: `Rotate or check ${name} API key`,
            count: 1,
          });
        }
      } catch (e: any) {
        results[name] = { status: "unreachable", state: "FAILING", error: e.message, lastCheck: nowIso };
      }
    }

    if (healthyAiProviders === 0) {
      issues.push({
        id: "ai-no-providers",
        severity: "CRITICAL",
        category: "AI Gateway",
        title: "No healthy AI providers online",
        whatIsWrong: "Zero configured AI providers (Gemini, Groq, OpenRouter) passed live health checks.",
        whyItMatters: "All AI Tutor, Career Coach, ATS, Resume, and Roadmap generation will fail.",
        affectedUsers: "All users",
        howToFix: "Configure at least one valid GEMINI_API_KEY, GROQ_API_KEY, or OPENROUTER_API_KEY.",
        suggestedAction: "Configure AI provider keys in environment",
        count: 1,
      });
    }

    // 4. Razorpay Live Auth Check (non-charging API call)
    const rzpKey = process.env.RAZORPAY_KEY_ID || process.env.VITE_RAZORPAY_KEY_ID;
    const rzpSecret = process.env.RAZORPAY_KEY_SECRET;
    const rzpWebhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!rzpKey || !rzpSecret) {
      results.razorpay = {
        status: "not_configured",
        state: "NOT_CONFIGURED",
        lastCheck: nowIso,
        message: "RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET missing",
        owner: "Payments",
      };
      issues.push({
        id: "rzp-missing-creds",
        severity: "CRITICAL",
        category: "Payments",
        title: "Razorpay server credentials not configured",
        whatIsWrong: "RAZORPAY_KEY_ID or RAZORPAY_KEY_SECRET missing.",
        whyItMatters: "Subscriptions and 1:1 coaching checkouts cannot verify payments.",
        affectedUsers: "Prospective subscribers & coaching clients",
        howToFix: "Set RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, and RAZORPAY_WEBHOOK_SECRET.",
        suggestedAction: "Add Razorpay credentials to server environment",
        count: 1,
      });
    } else {
      try {
        const start = Date.now();
        const rzpRes = await fetch("https://api.razorpay.com/v1/plans?count=1", {
          headers: {
            Authorization: `Basic ${Buffer.from(`${rzpKey}:${rzpSecret}`).toString("base64")}`,
          },
          signal: AbortSignal.timeout(5000),
        });
        const latency = Date.now() - start;
        results.razorpay = {
          status: rzpRes.ok ? "healthy" : "error",
          state: rzpRes.ok ? "HEALTHY" : "FAILING",
          latency,
          lastCheck: nowIso,
          lastSuccess: rzpRes.ok ? nowIso : null,
          mode: rzpKey.startsWith("rzp_live_") ? "LIVE" : "TEST",
          webhookSecretConfigured: Boolean(rzpWebhookSecret),
          error: rzpRes.ok ? null : `HTTP ${rzpRes.status}`,
          owner: "Payments",
        };
        if (!rzpWebhookSecret) {
          issues.push({
            id: "rzp-webhook-secret",
            severity: "HIGH",
            category: "Payments",
            title: "RAZORPAY_WEBHOOK_SECRET not set separately",
            whatIsWrong: "Dedicated webhook secret missing; falling back to Key Secret.",
            whyItMatters: "Razorpay subscription lifecycle webhooks require dedicated HMAC webhook secret.",
            affectedUsers: "Recurring billing subscribers",
            howToFix: "Set RAZORPAY_WEBHOOK_SECRET from Razorpay Dashboard -> Webhooks.",
            suggestedAction: "Configure dedicated Razorpay webhook secret",
            count: 1,
          });
        }
      } catch (e: any) {
        results.razorpay = { status: "unreachable", state: "FAILING", error: e.message, lastCheck: nowIso };
      }
    }

    // 5. Google Calendar & LinkedIn OAuth Config Audit
    let linkedInOverride: { clientId?: string; clientSecret?: string } = {};
    try {
      const { data: liSetting } = await supabaseAdmin
        .from("site_settings")
        .select("value")
        .eq("key", "system_linkedin_config")
        .maybeSingle();
      if (liSetting?.value) {
        linkedInOverride =
          typeof liSetting.value === "string" ? JSON.parse(liSetting.value) : liSetting.value;
      }
    } catch {
      // ignore
    }

    const hasGoogleOAuth = Boolean(process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim());
    const hasLinkedInOAuth = Boolean(
      (process.env.LINKEDIN_CLIENT_ID?.trim() || linkedInOverride.clientId?.trim()) &&
        (process.env.LINKEDIN_CLIENT_SECRET?.trim() || linkedInOverride.clientSecret?.trim()),
    );

    results.google_calendar = {
      status: hasGoogleOAuth ? "configured" : "not_configured",
      state: hasGoogleOAuth ? "CONNECTED" : "NOT_CONFIGURED",
      lastCheck: nowIso,
      note: hasGoogleOAuth ? "OAuth app configured; per-user tokens checked on demand." : "GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET not set (.ICS calendar export active).",
      owner: "Coaching & Scheduling",
    };

    results.linkedin = {
      status: hasLinkedInOAuth ? "configured" : "not_configured",
      state: hasLinkedInOAuth ? "CONNECTED" : "NOT_CONFIGURED",
      lastCheck: nowIso,
      note: hasLinkedInOAuth ? "OIDC / Posts API configured." : "LINKEDIN_CLIENT_ID / LINKEDIN_CLIENT_SECRET not set (local profile optimizer active).",
      owner: "Career Studio",
    };

    if (!hasGoogleOAuth) {
      issues.push({
        id: "gcal-not-configured",
        severity: "MEDIUM",
        category: "Integrations",
        title: "Google Calendar two-way OAuth not configured",
        whatIsWrong: "GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are not present on server.",
        whyItMatters: "Live Google Calendar free/busy reading cannot run; platform uses local DB booking conflict check + .ICS export.",
        affectedUsers: "1:1 Coaches & learners",
        howToFix: "Add Google Cloud OAuth credentials with calendar.events & calendar.readonly scopes.",
        suggestedAction: "Configure Google Calendar OAuth",
        count: 1,
      });
    }

    if (!hasLinkedInOAuth) {
      issues.push({
        id: "linkedin-not-configured",
        severity: "MEDIUM",
        category: "Integrations",
        title: "LinkedIn OAuth API not configured",
        whatIsWrong: "LINKEDIN_CLIENT_ID and LINKEDIN_CLIENT_SECRET are not set.",
        whyItMatters: "Users cannot authenticate via LinkedIn OIDC or publish directly via w_member_social Posts API.",
        affectedUsers: "Career Studio LinkedIn Optimizer users",
        howToFix: "Register LinkedIn Developer App with openid, profile, email, w_member_social scopes.",
        suggestedAction: "Configure LinkedIn OAuth",
        count: 1,
      });
    }

    // 6. Email Provider (Resend) Check
    const resendKey = process.env.RESEND_API_KEY?.trim();
    results.email = {
      status: resendKey ? "configured" : "not_configured",
      state: resendKey ? "HEALTHY" : "NOT_CONFIGURED",
      fromAddress: process.env.EMAIL_FROM || "support.learnifyai@gmail.com",
      lastCheck: nowIso,
      owner: "Communications",
    };
    if (!resendKey) {
      issues.push({
        id: "email-not-configured",
        severity: "HIGH",
        category: "Communications",
        title: "RESEND_API_KEY not configured",
        whatIsWrong: "Transactional email API key missing.",
        whyItMatters: "Invoices, certificates, AI quota alerts, and booking notices cannot be emailed.",
        affectedUsers: "All learners & admins",
        howToFix: "Set RESEND_API_KEY and verify domain sender in Resend.",
        suggestedAction: "Configure Resend API key",
        count: 1,
      });
    }

    // 7. Storage health & Video Scaling Readiness (Supabase buckets + Cloudflare R2 + Upload failures)
    const r2Configured = Boolean(
      process.env.R2_ACCOUNT_ID &&
        process.env.R2_ACCESS_KEY_ID &&
        process.env.R2_SECRET_ACCESS_KEY &&
        process.env.R2_BUCKET &&
        process.env.R2_PUBLIC_URL,
    );
    try {
      const { data: buckets } = await supabaseAdmin.storage.listBuckets();
      const mediaBucket = buckets?.find((b: any) => b.name === "media");
      const communityBucket = buckets?.find((b: any) => b.name === "community-uploads");
      const communityLimit = communityBucket?.file_size_limit ? Number(communityBucket.file_size_limit) : 50 * 1024 * 1024;
      results.storage = {
        status: mediaBucket ? "healthy" : "degraded",
        state: mediaBucket ? "HEALTHY" : "DEGRADED",
        buckets: buckets?.length ?? 0,
        r2Enabled: r2Configured,
        note: r2Configured
          ? "Cloudflare R2 connected (5 GB/file · 0 egress)"
          : `Supabase Storage (${Math.round(communityLimit / (1024 * 1024))} MB bucket cap · Auto-Compress <44 MB)`,
        lastCheck: nowIso,
        owner: "Storage & Video",
      };

      // Check upload diagnostics and pending creator storage upgrade requests
      const [{ data: diagSetting }, { data: reqSetting }] = await Promise.all([
        supabaseAdmin.from("site_settings").select("value").eq("key", "video_upload_diagnostics").maybeSingle(),
        supabaseAdmin.from("site_settings").select("value").eq("key", "creator_storage_requests").maybeSingle(),
      ]);

      const diagList: any[] = diagSetting?.value ? JSON.parse(String(diagSetting.value)) : [];
      const recentFailed = diagList.filter((d) => d.status === "failed");
      if (recentFailed.length > 0) {
        const latest = recentFailed[0];
        issues.push({
          id: "video-upload-failures",
          severity: "HIGH",
          category: "Video Storage",
          title: `${recentFailed.length} recent Creator video upload failure(s)`,
          whatIsWrong: `${latest.fileName}: ${latest.message}`,
          whyItMatters: "Creators cannot publish raw >50 MB video files when Supabase Free Tier cap is hit.",
          affectedUsers: `${new Set(recentFailed.map((f) => f.userEmail)).size} creator(s)`,
          howToFix: latest.howToFix || "Configure free Cloudflare R2 (10 GB free, zero egress) or keep Auto HD <44 MB enabled.",
          suggestedAction: "Inspect Video & Storage Scale Center below",
          count: recentFailed.length,
        });
      }

      const reqList: any[] = reqSetting?.value ? JSON.parse(String(reqSetting.value)) : [];
      const pendingReqs = reqList.filter((r) => r.status === "pending");
      if (pendingReqs.length > 0) {
        issues.push({
          id: "creator-storage-requests",
          severity: "MEDIUM",
          category: "Creator Quotas",
          title: `${pendingReqs.length} creator storage upgrade request(s) awaiting review`,
          whatIsWrong: `${pendingReqs[0].creatorName} requested ${Math.round(pendingReqs[0].requestedMb / 1024 * 10) / 10} GB.`,
          whyItMatters: "Creators needing more storage wait for approval or external video guidance.",
          affectedUsers: `${pendingReqs.length} creator(s)`,
          howToFix: "Approve or decline requests in the Storage & Video Scale Center below.",
          suggestedAction: "Review creator storage applications",
          count: pendingReqs.length,
        });
      }
    } catch (e: any) {
      results.storage = { status: "error", state: "FAILING", error: e.message, lastCheck: nowIso };
    }

    // 8. Auth & Data Quality Audit (Users missing usernames, expired integrations, reconciliation)
    try {
      const start = Date.now();
      const [{ count: totalProfiles }, { count: missingUsernameCount }] = await Promise.all([
        supabaseAdmin.from("profiles").select("*", { count: "exact", head: true }),
        supabaseAdmin
          .from("profiles")
          .select("*", { count: "exact", head: true })
          .or("username.is.null,username.eq."),
      ]);

      results.auth = {
        status: "healthy",
        state: "HEALTHY",
        latency: Date.now() - start,
        totalProfiles: totalProfiles ?? 0,
        lastCheck: nowIso,
        owner: "Authentication",
      };

      if ((missingUsernameCount ?? 0) > 0) {
        issues.push({
          id: "dq-missing-usernames",
          severity: "MEDIUM",
          category: "Data Quality",
          title: `${missingUsernameCount} user profile(s) missing public username`,
          whatIsWrong: "Profiles without a unique username cannot resolve /u/@username URLs cleanly.",
          whyItMatters: "Breaks consistent Career OS identity and public profile sharing.",
          affectedUsers: `${missingUsernameCount} registered learners`,
          howToFix: "Prompt users in Settings / Onboarding or auto-backfill sanitized handles.",
          suggestedAction: "Review profiles in Users Admin",
          count: missingUsernameCount ?? 0,
        });
      }
    } catch (e: any) {
      results.auth = { status: "error", state: "FAILING", error: e.message };
    }

    // 9. Cron jobs & Data Reconciliation
    try {
      const { data: cronJobs, error: cronErr } = await supabaseAdmin
        .from("cron_jobs" as any)
        .select("*")
        .limit(10);
      results.cron = !cronErr && cronJobs
        ? { status: "healthy", state: "HEALTHY", jobCount: cronJobs.length, jobs: cronJobs, lastCheck: nowIso }
        : { status: "unavailable", state: "UNKNOWN", note: "No cron_jobs table", lastCheck: nowIso };
    } catch {
      results.cron = { status: "unavailable", state: "UNKNOWN", note: "Cannot query cron jobs", lastCheck: nowIso };
    }

    // 10. Redis (Upstash) connectivity — never exposes credentials
    try {
      const { checkRedisHealth } = await import("@/lib/redis");
      const redis = await checkRedisHealth();
      results.redis = {
        status:
          redis.status === "connected" || redis.status === "in_memory_mode"
            ? "healthy"
            : redis.status === "missing_config"
              ? "not_configured"
              : redis.status === "auth_error"
                ? "error"
                : "unreachable",
        state:
          redis.status === "connected" || redis.status === "in_memory_mode"
            ? "HEALTHY"
            : redis.status === "missing_config"
              ? "NOT_CONFIGURED"
              : "FAILING",
        latency: redis.latencyMs,
        message: redis.message,
        lastCheck: nowIso,
      };
      if (redis.status === "unreachable" || redis.status === "auth_error") {
        issues.push({
          id: "redis-unreachable",
          severity: "MEDIUM",
          category: "Rate Limiting",
          title: `Upstash Redis ${redis.status === "auth_error" ? "token rejected" : "unreachable"} (in-memory fallback active)`,
          whatIsWrong: `${redis.message}. Distributed Redis ping failed while API routes automatically fail-safe to per-instance in-memory buckets.`,
          whyItMatters: "Rate limits work per container, not shared globally across edge/serverless workers.",
          affectedUsers: "AI & Auth API rate limiting",
          howToFix: "Enter working UPSTASH_REDIS_REST_URL & UPSTASH_REDIS_REST_TOKEN below, or switch explicitly to Built-In In-Memory mode.",
          suggestedAction: "Configure Redis or In-Memory Mode",
          count: 1,
        });
      }
    } catch {
      results.redis = { status: "unknown", state: "UNKNOWN", message: "Redis check failed" };
    }

    // 11. Registry Summaries (Plugins, Skills, Data Quality Counts)
    const skillsRegistry = [
      { id: "resume-analyzer", name: "ATS Resume Analyzer", version: "5.0", model: "gemini-2.5-flash", status: healthyAiProviders > 0 ? "HEALTHY" : "DEGRADED" },
      { id: "interview-evaluator", name: "Interview Evaluator", version: "5.0", model: "gemini-2.5-flash", status: healthyAiProviders > 0 ? "HEALTHY" : "DEGRADED" },
      { id: "roadmap-generator", name: "Roadmap Generator", version: "5.0", model: "qwen/qwen3.8-27b", status: healthyAiProviders > 0 ? "HEALTHY" : "DEGRADED" },
      { id: "portfolio-architect", name: "Portfolio Builder & Factory", version: "4.0", model: "groq/openai/gpt-oss-120b", status: "HEALTHY" },
      { id: "career-copilot", name: "10-Role AI Mentor Copilot", version: "5.0", model: "task-routed", status: healthyAiProviders > 0 ? "HEALTHY" : "DEGRADED" },
    ];

    const exportConnectors = [
      { id: "word-docx", name: "Microsoft Word Export (.docx)", type: "File Export", liveApi: false, status: "HEALTHY", note: "Generates .docx download locally; not a live Microsoft Graph Word API integration." },
      { id: "gcal-ics", name: "Calendar Invite Export (.ics)", type: "File Export", liveApi: false, status: "HEALTHY", note: "Generates standard RFC-5545 .ics calendar file; live OAuth sync requires GOOGLE_CLIENT_ID." },
      { id: "pdf-invoice", name: "GST / Payment Receipt PDF", type: "PDF Generator", liveApi: false, status: "HEALTHY", note: "jsPDF + autotable verified generation." },
    ];

    results.fixCenter = {
      counts: {
        critical: issues.filter((i) => i.severity === "CRITICAL").length,
        high: issues.filter((i) => i.severity === "HIGH").length,
        medium: issues.filter((i) => i.severity === "MEDIUM").length,
        low: issues.filter((i) => i.severity === "LOW").length,
      },
      issues,
    };
    results.skillsRegistry = skillsRegistry;
    results.exportConnectors = exportConnectors;

    return results;
  });

export const getQueueStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const userId = context.userId!;
    await checkAdminRole(userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { count: pendingEmails } = await supabaseAdmin
      .from("email_queue" as any)
      .select("*", { count: "exact", head: true })
      .eq("status", "pending");

    const yesterday = new Date(Date.now() - 86400000).toISOString();
    const { count: failedEmails } = await supabaseAdmin
      .from("email_queue" as any)
      .select("*", { count: "exact", head: true })
      .eq("status", "failed")
      .gte("created_at", yesterday);

    return {
      pendingEmails: pendingEmails ?? 0,
      failedEmails24h: failedEmails ?? 0,
    };
  });

function sanitizeUsernameCandidate(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 24);
}

/** 1-Click Fix Center action: backfill unique sanitized usernames for all profiles missing one. */
export const autoBackfillMissingUsernames = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const adminId = context.userId!;
    await checkAdminRole(adminId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: existingRows, error: fetchErr } = await supabaseAdmin
      .from("profiles")
      .select("id, full_name, email, username");
    if (fetchErr) throw new Error(fetchErr.message);

    const used = new Set<string>(
      (existingRows ?? [])
        .map((r: any) => String(r.username || "").trim().toLowerCase())
        .filter(Boolean),
    );

    const missing = (existingRows ?? []).filter(
      (r: any) => !r.username || String(r.username).trim() === "",
    );

    let updatedCount = 0;
    for (const row of missing as any[]) {
      const baseRaw =
        row.full_name?.trim() ||
        (row.email ? String(row.email).split("@")[0] : "") ||
        `learner_${String(row.id).slice(0, 6)}`;
      let base = sanitizeUsernameCandidate(baseRaw);
      if (base.length < 3) base = `learner_${String(row.id).slice(0, 6)}`;

      let candidate = base;
      let attempt = 1;
      while (used.has(candidate)) {
        const suffix = `_${String(row.id).slice(0, 4)}${attempt > 1 ? attempt : ""}`;
        candidate = `${base.slice(0, Math.max(3, 24 - suffix.length))}${suffix}`;
        attempt++;
      }
      used.add(candidate);

      const { error: upErr } = await supabaseAdmin
        .from("profiles")
        .update({ username: candidate })
        .eq("id", row.id);
      if (!upErr) updatedCount++;
    }

    await supabaseAdmin.from("admin_audit_logs" as any).insert({
      admin_id: adminId,
      action: "ADMIN_AUTO_BACKFILL_USERNAMES",
      target_type: "profiles",
      details: { missingFound: missing.length, updatedCount },
    });

    return { ok: true, missingFound: missing.length, updatedCount };
  });

/** Admin Fix Center action: save LinkedIn OAuth credentials into site_settings override. */
export const saveAdminLinkedInConfig = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        clientId: z.string().trim().min(3),
        clientSecret: z.string().trim().min(3),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const adminId = context.userId!;
    await checkAdminRole(adminId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    await (supabaseAdmin as any).from("site_settings").upsert(
      {
        key: "system_linkedin_config",
        value: JSON.stringify({
          clientId: data.clientId,
          clientSecret: data.clientSecret,
          updatedAt: new Date().toISOString(),
        }),
      },
      { onConflict: "key" },
    );

    await supabaseAdmin.from("admin_audit_logs" as any).insert({
      admin_id: adminId,
      action: "ADMIN_SAVE_LINKEDIN_CONFIG",
      target_type: "integrations",
      details: { configured: true },
    });

    return { ok: true };
  });

/** Admin Fix Center action: configure Upstash Redis REST credentials or switch explicitly to in-memory limiter. */
export const saveAdminRedisConfig = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        mode: z.enum(["upstash", "in_memory", "env"]),
        url: z.string().trim().optional(),
        token: z.string().trim().optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const adminId = context.userId!;
    await checkAdminRole(adminId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    if (data.mode === "upstash") {
      if (!data.url || !data.token) {
        throw new Error("Both Upstash REST URL and REST Token are required.");
      }
      const cleanUrl = data.url.replace(/\/+$/, "");
      const ping = await fetch(`${cleanUrl}/ping`, {
        headers: { Authorization: `Bearer ${data.token}` },
        signal: AbortSignal.timeout(5000),
      });
      if (!ping.ok) {
        throw new Error(`Upstash Redis ping failed with HTTP ${ping.status}. Verify URL & Token.`);
      }
      await (supabaseAdmin as any).from("site_settings").upsert(
        {
          key: "system_redis_config",
          value: JSON.stringify({ mode: "upstash", url: cleanUrl, token: data.token }),
        },
        { onConflict: "key" },
      );
    } else if (data.mode === "in_memory") {
      await (supabaseAdmin as any).from("site_settings").upsert(
        {
          key: "system_redis_config",
          value: JSON.stringify({ mode: "in_memory", disabled: true }),
        },
        { onConflict: "key" },
      );
    } else {
      await (supabaseAdmin as any)
        .from("site_settings")
        .delete()
        .eq("key", "system_redis_config");
    }

    await supabaseAdmin.from("admin_audit_logs" as any).insert({
      admin_id: adminId,
      action: "ADMIN_SAVE_REDIS_CONFIG",
      target_type: "integrations",
      details: { mode: data.mode },
    });

    return { ok: true, mode: data.mode };
  });
