import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const WAITLIST_KEY = "mobile_app_waitlist";
const ADMIN_WAITLIST_EMAIL = "vishwajeetsrk@gmail.com";

export interface MobileWaitlistEntry {
  email: string;
  source: string;
  joinedAt: string;
  platformInterest?: string;
}

export interface FeatureTelemetryMetric {
  id: string;
  label: string;
  category: string;
  count: number;
  detail: string;
}

async function dispatchEmail(to: string[], subject: string, html: string) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM || "Learnify AI <support.learnifyai@gmail.com>";
  if (!apiKey) return;

  try {
    const resp = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to, subject, html }),
    });
    if (resp.ok) return;
  } catch {
    // fallback below
  }

  try {
    const { default: nodemailer } = await import("nodemailer");
    const transporter = nodemailer.createTransport({
      host: "smtp.resend.com",
      port: 587,
      secure: false,
      auth: { user: "resend", pass: apiKey },
    });
    await transporter.sendMail({ from, to: to.join(","), subject, html });
  } catch {
    // non-blocking email delivery
  }
}

export const joinMobileAppWaitlist = createServerFn({ method: "POST" })
  .validator((d: unknown) =>
    z
      .object({
        email: z.string().trim().email("Please enter a valid email address"),
        source: z.string().trim().max(80).optional(),
        platformInterest: z.string().trim().max(40).optional(),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const normalizedEmail = data.email.toLowerCase();

    const { data: row } = await supabaseAdmin
      .from("site_settings")
      .select("value")
      .eq("key", WAITLIST_KEY)
      .maybeSingle();

    let list: MobileWaitlistEntry[] = [];
    if (row?.value) {
      try {
        const parsed = typeof row.value === "string" ? JSON.parse(row.value) : row.value;
        if (Array.isArray(parsed)) list = parsed;
      } catch {
        list = [];
      }
    }

    const existing = list.find((e) => e.email.toLowerCase() === normalizedEmail);
    const now = new Date().toISOString();
    const alreadyJoined = Boolean(existing);

    if (!existing) {
      list.unshift({
        email: normalizedEmail,
        source: data.source || "mobile_app_banner",
        platformInterest: data.platformInterest || "Android & iOS",
        joinedAt: now,
      });

      await supabaseAdmin.from("site_settings").upsert(
        {
          key: WAITLIST_KEY,
          value: JSON.stringify(list),
          updated_at: now,
        },
        { onConflict: "key" },
      );

      // Email Admin immediately with real waitlist subscriber details
      await dispatchEmail(
        [ADMIN_WAITLIST_EMAIL],
        `[Learnify AI Waitlist #${list.length}] Mobile App Early Access Signup: ${normalizedEmail}`,
        `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 560px; margin: 0 auto; padding: 20px; border: 1px solid #dbeafe; border-radius: 14px;">
            <div style="background: #0A1128; color: #fff; padding: 16px 20px; border-radius: 10px 10px 0 0;">
              <h2 style="margin:0; font-size: 16px;">New Mobile App Waitlist Subscriber</h2>
              <p style="margin:4px 0 0; font-size: 12px; opacity: 0.85;">Total Subscribers: ${list.length}</p>
            </div>
            <div style="padding: 18px 20px; background: #ffffff; font-size: 13px; color: #0f172a;">
              <p><strong>Email:</strong> ${normalizedEmail}</p>
              <p><strong>Platform Interest:</strong> ${data.platformInterest || "Android & iOS"}</p>
              <p><strong>Source:</strong> ${data.source || "mobile_app_banner"}</p>
              <p><strong>Joined At:</strong> ${now}</p>
              <p style="margin-top: 16px; font-size: 12px; color: #475569;">
                View full waitlist &amp; live feature demand telemetry inside Admin Command Center → System Health.
              </p>
            </div>
          </div>
        `,
      );

      // Send subscriber confirmation
      await dispatchEmail(
        [normalizedEmail],
        "You're on the Learnify AI Mobile App Early Access VIP List!",
        `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 560px; margin: 0 auto; padding: 20px; border: 1px solid #dbeafe; border-radius: 14px;">
            <h2 style="color: #0A1128; margin-top: 0;">Early Access Confirmed!</h2>
            <p style="font-size: 14px; color: #334155; line-height: 1.6;">
              Thanks for joining the <strong>Learnify AI Mobile App</strong> waitlist! We've noted your email
              (<strong>${normalizedEmail}</strong>) and will notify you the moment our Android &amp; iOS release opens.
            </p>
            <p style="font-size: 13px; color: #475569;">
              In the meantime, enjoy full AI Tutor, Career Studio, Certificates, and Courses on
              <a href="https://www.learnifyai.in" style="color: #1D4ED8; font-weight: 600;">www.learnifyai.in</a>.
            </p>
          </div>
        `,
      );
    }

    return {
      ok: true,
      alreadyJoined,
      totalSubscribers: list.length,
    };
  });

async function safeCount(promise: PromiseLike<{ count: number | null }>): Promise<number> {
  try {
    const res = await promise;
    return Number(res?.count ?? 0);
  } catch {
    return 0;
  }
}

export const getAdminFeatureTelemetryAndWaitlist = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: roleRows } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId);
    const roles = new Set((roleRows || []).map((r: any) => String(r.role)));
    if (!roles.has("super_admin") && !roles.has("admin")) {
      throw new Error("Admin access required");
    }

    const [
      enrollmentsCount,
      lessonViewsCount,
      chatsCount,
      aiOutputsCount,
      aiEvalCount,
      playgroundRunsCount,
      mcqCount,
      certsCount,
      postsCount,
      coachingCount,
      usersCount,
      waitlistRow,
      usageRowsRes,
    ] = await Promise.all([
      safeCount(supabaseAdmin.from("enrollments").select("id", { count: "exact", head: true })),
      safeCount(supabaseAdmin.from("lesson_views").select("id", { count: "exact", head: true })),
      safeCount(supabaseAdmin.from("chat_conversations").select("id", { count: "exact", head: true })),
      safeCount(supabaseAdmin.from("ai_outputs").select("id", { count: "exact", head: true })),
      safeCount(supabaseAdmin.from("ai_evaluations").select("id", { count: "exact", head: true })),
      safeCount(supabaseAdmin.from("playground_runs").select("id", { count: "exact", head: true })),
      safeCount(supabaseAdmin.from("mcq_attempts").select("id", { count: "exact", head: true })),
      safeCount(supabaseAdmin.from("certificates").select("id", { count: "exact", head: true })),
      safeCount(supabaseAdmin.from("posts").select("id", { count: "exact", head: true })),
      safeCount(supabaseAdmin.from("coaching_bookings").select("id", { count: "exact", head: true })),
      safeCount(supabaseAdmin.from("profiles").select("id", { count: "exact", head: true })),
      supabaseAdmin.from("site_settings").select("value").eq("key", WAITLIST_KEY).maybeSingle(),
      supabaseAdmin.from("onboarding_daily_usage").select("features_used, ai_requests_count").limit(1000),
    ]);

    let waitlist: MobileWaitlistEntry[] = [];
    if (waitlistRow?.data?.value) {
      try {
        const parsed =
          typeof waitlistRow.data.value === "string"
            ? JSON.parse(waitlistRow.data.value)
            : waitlistRow.data.value;
        if (Array.isArray(parsed)) waitlist = parsed;
      } catch {
        waitlist = [];
      }
    }

    // Aggregate per-feature hits recorded in onboarding_daily_usage.features_used
    const featureHitMap = new Map<string, number>();
    let totalAiReqLogged = 0;
    for (const r of usageRowsRes?.data || []) {
      totalAiReqLogged += Number((r as any).ai_requests_count || 0);
      const arr = Array.isArray((r as any).features_used) ? (r as any).features_used : [];
      for (const f of arr) {
        const key = String(f || "").trim();
        if (key) featureHitMap.set(key, (featureHitMap.get(key) || 0) + 1);
      }
    }

    const featureRankings: FeatureTelemetryMetric[] = [
      {
        id: "lesson_views",
        label: "Video Lessons & Notes",
        category: "Courses",
        count: lessonViewsCount,
        detail: `${enrollmentsCount} total course enrollments`,
      },
      {
        id: "ai_tutor",
        label: "AI Tutor & Mentor Chats",
        category: "AI Learning",
        count: chatsCount,
        detail: `${totalAiReqLogged} tracked AI requests`,
      },
      {
        id: "ai_studio_tools",
        label: "AI Career & Study Outputs",
        category: "AI Tools",
        count: aiOutputsCount,
        detail: "Explainers, cheat sheets, roadmaps & career outputs",
      },
      {
        id: "playground",
        label: "Code Playground & IDE Runs",
        category: "Practice",
        count: playgroundRunsCount,
        detail: "In-browser code executions",
      },
      {
        id: "quizzes",
        label: "Quizzes & Assessments",
        category: "Learning",
        count: mcqCount,
        detail: `${certsCount} verified certificates earned`,
      },
      {
        id: "ai_eval",
        label: "Mock Interview & AI Grading",
        category: "Career OS",
        count: aiEvalCount,
        detail: "Speech & rubric evaluations",
      },
      {
        id: "community",
        label: "Community Hub Posts",
        category: "Community",
        count: postsCount,
        detail: "Discussions, polls & showcase updates",
      },
      {
        id: "coaching",
        label: "1:1 Coaching Bookings",
        category: "Coaching",
        count: coachingCount,
        detail: "Scheduled mentor sessions",
      },
    ].sort((a, b) => b.count - a.count);

    const customTags = Array.from(featureHitMap.entries())
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 12);

    return {
      waitlist,
      totalWaitlist: waitlist.length,
      totalUsers: usersCount,
      featureRankings,
      customTags,
      adminInbox: ADMIN_WAITLIST_EMAIL,
    };
  });
