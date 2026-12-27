import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getRequest } from "@tanstack/react-start/server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { sendEmail } from "@/lib/welcome-email.functions";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

async function checkAdminRole(userId: string) {
  const { data: roles } = await supabaseAdmin
    .from("user_roles")
    .select("role")
    .eq("user_id", userId);
  const userRoles = (roles ?? []).map((r: any) => r.role);
  if (!userRoles.includes("super_admin") && !userRoles.includes("admin")) {
    throw new Error("Forbidden: Admin role required");
  }
  return userRoles;
}

const ADMIN_EMAIL = "vishwajeetsrk@gmail.com";
const FEEDBACK_SETTINGS_KEY = "user_feedback_reviews_store";

export type FeedbackRecord = {
  id: string;
  user_id: string | null;
  user_name: string;
  user_email?: string | null;
  user_role: string;
  user_avatar: string | null;
  category: "suggestion" | "bug" | "feature_request" | "feedback" | "other";
  rating: number | null;
  subject: string;
  message: string;
  screenshot_url: string | null;
  page_url: string | null;
  status: "pending" | "approved" | "rejected";
  admin_note?: string | null;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  created_at: string;
};

export type PublicFeedbackItem = Omit<FeedbackRecord, "user_email" | "user_id" | "admin_note" | "reviewed_by">;

function isMissingTableError(error: any): boolean {
  const msg = String(error?.message || error?.code || "").toLowerCase();
  return msg.includes("42p01") || msg.includes("pgrst205") || msg.includes("does not exist") || msg.includes("could not find the table");
}

async function readFallbackStore(): Promise<FeedbackRecord[]> {
  const { data } = await (supabaseAdmin as any)
    .from("site_settings")
    .select("value")
    .eq("key", FEEDBACK_SETTINGS_KEY)
    .maybeSingle();
  if (!data?.value) return [];
  try {
    const parsed = typeof data.value === "string" ? JSON.parse(data.value) : data.value;
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeFallbackStore(items: FeedbackRecord[]): Promise<void> {
  await (supabaseAdmin as any)
    .from("site_settings")
    .upsert({ key: FEEDBACK_SETTINGS_KEY, value: JSON.stringify(items) }, { onConflict: "key" });
}

export const submitUserFeedback = createServerFn({ method: "POST" })
  .validator((d: unknown) =>
    z
      .object({
        category: z.enum(["suggestion", "bug", "feature_request", "feedback", "other"]).default("suggestion"),
        subject: z.string().min(1).max(200),
        message: z.string().min(1).max(5000),
        rating: z.number().int().min(1).max(5).optional().nullable(),
        userRole: z.string().max(100).optional().nullable(),
        screenshotDataUrl: z.string().optional().nullable(),
        currentUrl: z.string().optional().nullable(),
        userEmail: z.string().email().optional().nullable(),
        userName: z.string().optional().nullable(),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    // 1. Resolve user from cookie token if available + fetch real profile avatar/name
    let resolvedUserId: string | null = null;
    let resolvedEmail = data.userEmail || null;
    let resolvedName = data.userName || "Learner";
    let resolvedAvatar: string | null = null;
    let resolvedRole = data.userRole?.trim() || "Learner";

    const request = getRequest();
    if (request?.headers) {
      const cookieHeader = request.headers.get("cookie") || "";
      const cookiesMap: Record<string, string> = {};
      cookieHeader.split(";").forEach((c) => {
        const eq = c.indexOf("=");
        if (eq > -1) cookiesMap[c.substring(0, eq).trim()] = c.substring(eq + 1).trim();
      });
      const token =
        cookiesMap["sb-access-token"] ||
        cookiesMap["supabase-auth-token"] ||
        cookiesMap["sb-auth-token"] ||
        Object.keys(cookiesMap).find((k) => k.startsWith("sb-") && k.endsWith("-auth-token"));
      if (token) {
        try {
          const { data: authData } = await supabaseAdmin.auth.getUser(token);
          if (authData?.user) {
            resolvedUserId = authData.user.id;
            resolvedEmail = resolvedEmail || authData.user.email || null;
            const { data: profileRow } = await (supabaseAdmin as any)
              .from("profiles")
              .select("full_name, avatar_url")
              .eq("id", authData.user.id)
              .maybeSingle();
            resolvedName =
              profileRow?.full_name ||
              authData.user.user_metadata?.full_name ||
              resolvedName;
            resolvedAvatar =
              profileRow?.avatar_url ||
              authData.user.user_metadata?.avatar_url ||
              null;
          }
        } catch {
          // ignore
        }
      }
    }

    // 2. Upload screenshot to Supabase Storage if present as base64/dataURL
    let publicScreenshotUrl: string | null = null;
    if (data.screenshotDataUrl && data.screenshotDataUrl.startsWith("data:")) {
      try {
        const match = data.screenshotDataUrl.match(/^data:([a-zA-Z0-9]+\/[a-zA-Z0-9-.+]+);base64,(.+)$/);
        if (match) {
          const mime = match[1];
          const base64Data = match[2];
          const buffer = Buffer.from(base64Data, "base64");
          const ext = mime.split("/")[1] || "png";
          const filename = `feedback/${Date.now()}_${Math.random().toString(36).substring(2, 8)}.${ext}`;

          const { data: uploadRes, error: uploadErr } = await supabaseAdmin.storage
            .from("feedback")
            .upload(filename, buffer, { contentType: mime, upsert: true });

          if (!uploadErr && uploadRes) {
            const { data: publicUrlData } = supabaseAdmin.storage.from("feedback").getPublicUrl(filename);
            publicScreenshotUrl = publicUrlData?.publicUrl || null;
          }
        }
      } catch (err) {
        console.error("[submitUserFeedback] Storage upload fallback:", err);
      }
    } else if (data.screenshotDataUrl && data.screenshotDataUrl.startsWith("http")) {
      publicScreenshotUrl = data.screenshotDataUrl;
    }

    // 3. Persist feedback with status='pending' for Admin Approval before public display
    const newRecord: FeedbackRecord = {
      id: crypto.randomUUID(),
      user_id: resolvedUserId,
      user_name: resolvedName,
      user_email: resolvedEmail,
      user_role: resolvedRole,
      user_avatar: resolvedAvatar,
      category: data.category,
      rating: data.rating ?? null,
      subject: data.subject.trim(),
      message: data.message.trim(),
      screenshot_url: publicScreenshotUrl,
      page_url: data.currentUrl || null,
      status: "pending",
      admin_note: null,
      reviewed_by: null,
      reviewed_at: null,
      created_at: new Date().toISOString(),
    };

    const { error: insertErr } = await (supabaseAdmin as any)
      .from("user_feedback_reviews")
      .insert(newRecord);

    if (insertErr && isMissingTableError(insertErr)) {
      const existing = await readFallbackStore();
      await writeFallbackStore([newRecord, ...existing]);
    } else if (insertErr) {
      console.error("[submitUserFeedback] Table insert error, falling back to settings:", insertErr);
      const existing = await readFallbackStore();
      await writeFallbackStore([newRecord, ...existing]);
    }

    // 4. Record in audit logs
    try {
      await supabaseAdmin.from("admin_audit_logs" as any).insert({
        admin_id: resolvedUserId || "00000000-0000-0000-0000-000000000000",
        action: `USER_FEEDBACK_${data.category.toUpperCase()}`,
        target_type: "user_feedback",
        target_id: newRecord.id,
        details: {
          category: data.category,
          rating: data.rating ?? null,
          subject: data.subject,
          message: data.message,
          screenshotUrl: publicScreenshotUrl,
          currentUrl: data.currentUrl,
          userEmail: resolvedEmail,
          userName: resolvedName,
          status: "pending",
          timestamp: new Date().toISOString(),
        },
      });
    } catch (e) {
      console.error("[submitUserFeedback] Audit log failed:", e);
    }

    // 4. Send Email Notification directly to Super Admin Vishwajeetsrk@gmail.com
    const categoryLabels: Record<string, string> = {
      suggestion: "💡 Suggestion / Idea",
      bug: "🐛 Bug Report",
      feature_request: "⚡ Feature Request",
      feedback: "💬 General Feedback",
      other: "📌 Other",
    };

    const emailSubject = `[Learnify Feedback] ${categoryLabels[data.category] || data.category}: ${data.subject}`;

    const emailHtml = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 620px; margin: 0 auto; padding: 20px; background: #f8fafc;">
  <div style="background: white; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.05);">
    <div style="background: linear-gradient(135deg, #0A1128 0%, #1D4ED8 100%); padding: 20px 24px; color: white;">
      <h2 style="margin: 0; font-size: 18px; font-weight: 700;">New User Feedback Received</h2>
      <p style="margin: 4px 0 0; font-size: 13px; opacity: 0.9;">Direct Learner Feedback &amp; Screenshot Submission</p>
    </div>
    <div style="padding: 24px; color: #334155; font-size: 13px;">
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
        <tr style="border-bottom: 1px solid #f1f5f9;">
          <td style="padding: 8px 0; color: #64748b; font-weight: 600; width: 130px;">Category</td>
          <td style="padding: 8px 0; color: #0f172a; font-weight: 700;">${categoryLabels[data.category] || data.category}</td>
        </tr>
        <tr style="border-bottom: 1px solid #f1f5f9;">
          <td style="padding: 8px 0; color: #64748b; font-weight: 600;">Subject</td>
          <td style="padding: 8px 0; color: #0f172a; font-weight: 600;">${data.subject}</td>
        </tr>
        <tr style="border-bottom: 1px solid #f1f5f9;">
          <td style="padding: 8px 0; color: #64748b; font-weight: 600;">User Info</td>
          <td style="padding: 8px 0; color: #0f172a;">${resolvedName || "Learner"} (${resolvedEmail || "Not provided"})</td>
        </tr>
        ${data.currentUrl ? `
        <tr style="border-bottom: 1px solid #f1f5f9;">
          <td style="padding: 8px 0; color: #64748b; font-weight: 600;">Page URL</td>
          <td style="padding: 8px 0; color: #2563eb;"><a href="${data.currentUrl}" style="color: #2563eb; text-decoration: underline;">${data.currentUrl}</a></td>
        </tr>` : ""}
      </table>

      <div style="margin-bottom: 24px;">
        <div style="font-size: 12px; font-weight: 700; color: #475569; text-transform: uppercase; margin-bottom: 8px;">User Message:</div>
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px; white-space: pre-wrap; line-height: 1.6; font-size: 14px; color: #1e293b;">
${data.message}
        </div>
      </div>

      ${publicScreenshotUrl ? `
      <div style="margin-bottom: 24px;">
        <div style="font-size: 12px; font-weight: 700; color: #475569; text-transform: uppercase; margin-bottom: 8px;">Attached Screenshot:</div>
        <div style="border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden; background: #0f172a;">
          <a href="${publicScreenshotUrl}" target="_blank">
            <img src="${publicScreenshotUrl}" alt="User Screenshot" style="width: 100%; height: auto; display: block;" />
          </a>
        </div>
        <div style="font-size: 11px; color: #64748b; margin-top: 6px;">
          <a href="${publicScreenshotUrl}" target="_blank" style="color: #1D4ED8; font-weight: 600;">Open full size screenshot &rarr;</a>
        </div>
      </div>` : ""}

      <div style="text-align: center; margin-top: 24px;">
        <a href="https://www.learnifyai.in/admin" style="display: inline-block; background: #1D4ED8; color: white; padding: 10px 20px; border-radius: 8px; font-size: 13px; font-weight: 600; text-decoration: none;">
          Open Admin Dashboard
        </a>
      </div>
    </div>
    <div style="background: #f1f5f9; padding: 12px 24px; text-align: center; font-size: 11px; color: #64748b; border-top: 1px solid #e2e8f0;">
      Delivered to ${ADMIN_EMAIL} &bull; Learnify AI Customer Feedback Loop
    </div>
  </div>
</body>
</html>
    `;

    try {
      await sendEmail({
        to: ADMIN_EMAIL,
        subject: emailSubject,
        html: emailHtml,
      });
    } catch (err) {
      console.error("[submitUserFeedback] Email alert failed:", err);
    }

    return { success: true, id: newRecord.id };
  });

/** Public endpoint: returns ONLY admin-approved user feedback with private fields stripped. */
export const getApprovedPublicFeedback = createServerFn({ method: "GET" }).handler(
  async (): Promise<PublicFeedbackItem[]> => {
    const { data, error } = await (supabaseAdmin as any)
      .from("user_feedback_reviews")
      .select("id, user_name, user_role, user_avatar, category, rating, subject, message, screenshot_url, page_url, status, reviewed_at, created_at")
      .eq("status", "approved")
      .order("reviewed_at", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false });

    if (!error && Array.isArray(data)) {
      return data as PublicFeedbackItem[];
    }

    const fallback = await readFallbackStore();
    return fallback
      .filter((item) => item.status === "approved")
      .map(({ user_email: _e, user_id: _u, admin_note: _n, reviewed_by: _rb, ...pub }) => pub);
  },
);

/** Admin endpoint: lists all user feedback submissions for review & approval. */
export const getAdminFeedbackList = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<FeedbackRecord[]> => {
    await checkAdminRole(context.userId!);

    const { data, error } = await (supabaseAdmin as any)
      .from("user_feedback_reviews")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error && Array.isArray(data)) {
      const fallback = await readFallbackStore();
      if (fallback.length === 0) return data as FeedbackRecord[];
      const seen = new Set(data.map((r: any) => r.id));
      return [...(data as FeedbackRecord[]), ...fallback.filter((f) => !seen.has(f.id))];
    }

    return await readFallbackStore();
  });

/** Admin endpoint: approve, reject, reset, or delete user feedback (auto-updates live site when approved). */
export const moderateFeedbackSubmission = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        id: z.string().min(1),
        action: z.enum(["approve", "reject", "pending", "delete"]),
        adminNote: z.string().max(500).optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const adminId = context.userId!;
    await checkAdminRole(adminId);

    const statusMap: Record<string, "approved" | "rejected" | "pending"> = {
      approve: "approved",
      reject: "rejected",
      pending: "pending",
    };

    if (data.action === "delete") {
      await (supabaseAdmin as any).from("user_feedback_reviews").delete().eq("id", data.id);
      const fallback = await readFallbackStore();
      if (fallback.some((r) => r.id === data.id)) {
        await writeFallbackStore(fallback.filter((r) => r.id !== data.id));
      }
    } else {
      const nextStatus = statusMap[data.action];
      const now = new Date().toISOString();
      const { error } = await (supabaseAdmin as any)
        .from("user_feedback_reviews")
        .update({
          status: nextStatus,
          admin_note: data.adminNote ?? null,
          reviewed_by: adminId,
          reviewed_at: now,
        })
        .eq("id", data.id);

      const fallback = await readFallbackStore();
      if (fallback.some((r) => r.id === data.id) || isMissingTableError(error)) {
        const updated = fallback.map((r) =>
          r.id === data.id
            ? {
                ...r,
                status: nextStatus,
                admin_note: data.adminNote ?? r.admin_note ?? null,
                reviewed_by: adminId,
                reviewed_at: now,
              }
            : r,
        );
        await writeFallbackStore(updated);
      } else if (error) {
        throw new Error(error.message || "Failed to moderate feedback");
      }
    }

    await supabaseAdmin.from("admin_audit_logs" as any).insert({
      admin_id: adminId,
      action: `ADMIN_FEEDBACK_${data.action.toUpperCase()}`,
      target_type: "user_feedback_reviews",
      target_id: data.id,
      details: { action: data.action, adminNote: data.adminNote ?? null },
    });

    return { success: true };
  });

const CONTACT_INBOX_KEY = "contact_messages_inbox";
const SUPPORT_EMAIL = "support.learnifyai@gmail.com";

export type ContactMessageRecord = {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: "unread" | "replied" | "resolved";
  created_at: string;
};

async function readContactInbox(): Promise<ContactMessageRecord[]> {
  const { data } = await (supabaseAdmin as any)
    .from("site_settings")
    .select("value")
    .eq("key", CONTACT_INBOX_KEY)
    .maybeSingle();
  if (!data?.value) return [];
  try {
    const parsed = typeof data.value === "string" ? JSON.parse(data.value) : data.value;
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeContactInbox(items: ContactMessageRecord[]): Promise<void> {
  await (supabaseAdmin as any)
    .from("site_settings")
    .upsert({ key: CONTACT_INBOX_KEY, value: JSON.stringify(items.slice(0, 500)) }, { onConflict: "key" });
}

/** Public contact form submission -> persisted in inbox + immediate email to Vishwajeet & Support */
export const submitContactMessage = createServerFn({ method: "POST" })
  .validator((d: unknown) =>
    z
      .object({
        name: z.string().trim().min(1).max(120),
        email: z.string().trim().email().max(200),
        subject: z.string().trim().max(200).optional(),
        message: z.string().trim().min(3).max(5000),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const record: ContactMessageRecord = {
      id: crypto.randomUUID(),
      name: data.name,
      email: data.email,
      subject: data.subject?.trim() || "General Inquiry via Contact Page",
      message: data.message,
      status: "unread",
      created_at: new Date().toISOString(),
    };

    const existing = await readContactInbox();
    await writeContactInbox([record, ...existing]);

    const safeText = (s: string) =>
      s.replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch] || ch));

    const html = `
<!DOCTYPE html>
<html><body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:600px;margin:0 auto;padding:20px;background:#f8fafc;">
  <div style="background:#fff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
    <div style="background:linear-gradient(135deg,#0A1128,#1D4ED8);color:#fff;padding:20px 24px;">
      <h2 style="margin:0;font-size:18px;">New Contact Inquiry — Learnify AI</h2>
      <p style="margin:4px 0 0;font-size:12px;opacity:.85;">Submitted on learnifyai.in/contact</p>
    </div>
    <div style="padding:24px;color:#0f172a;font-size:14px;">
      <p style="margin:0 0 8px;"><strong>From:</strong> ${safeText(record.name)} &lt;${safeText(record.email)}&gt;</p>
      <p style="margin:0 0 16px;"><strong>Subject:</strong> ${safeText(record.subject)}</p>
      <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:16px;white-space:pre-wrap;line-height:1.6;">${safeText(record.message)}</div>
      <div style="margin-top:20px;">
        <a href="mailto:${safeText(record.email)}?subject=Re:%20${encodeURIComponent(record.subject)}" style="display:inline-block;background:#1D4ED8;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:600;font-size:13px;">Reply to ${safeText(record.name)}</a>
      </div>
    </div>
  </div>
</body></html>`;

    try {
      await Promise.allSettled([
        sendEmail({
          to: ADMIN_EMAIL,
          subject: `[Learnify Contact] ${record.subject} — ${record.name}`,
          html,
        }),
        sendEmail({
          to: SUPPORT_EMAIL,
          subject: `[Learnify Contact] ${record.subject} — ${record.name}`,
          html,
        }),
      ]);
    } catch (err) {
      console.error("[submitContactMessage] email notify error:", err);
    }

    return { ok: true, id: record.id };
  });

export const getAdminContactMessages = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<ContactMessageRecord[]> => {
    await checkAdminRole(context.userId!);
    return await readContactInbox();
  });

export const updateContactMessageStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        id: z.string().min(1),
        status: z.enum(["unread", "replied", "resolved", "delete"]),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await checkAdminRole(context.userId!);
    const list = await readContactInbox();
    const nextStatus = data.status;
    const updated: ContactMessageRecord[] =
      nextStatus === "delete"
        ? list.filter((m) => m.id !== data.id)
        : list.map((m) => (m.id === data.id ? { ...m, status: nextStatus } : m));
    await writeContactInbox(updated);
    return { ok: true };
  });
