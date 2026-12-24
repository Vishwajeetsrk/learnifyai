import { createServerFn } from "@tanstack/react-start";
import { format } from "date-fns";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

async function sendEmail(data: {
  to: string;
  subject: string;
  html: string;
}): Promise<{ ok: boolean; error?: string }> {
  const RESEND_API_KEY = process.env.RESEND_API_KEY;
  const EMAIL_FROM = process.env.EMAIL_FROM || "Learnify AI Coaching <support.learnifyai@gmail.com>";

  if (RESEND_API_KEY) {
    try {
      const resp = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: EMAIL_FROM,
          to: [data.to],
          subject: data.subject,
          html: data.html,
        }),
      });
      if (resp.ok) return { ok: true };
      const err = await resp.text();
      console.error("Resend coaching email failed:", err);
    } catch (e: any) {
      console.error("Resend coaching email error:", e?.message);
    }
  }

  try {
    const { default: nodemailer } = await import("nodemailer");
    const transporter = nodemailer.createTransport({
      host: "smtp.resend.com",
      port: 587,
      secure: false,
      auth: { user: "resend", pass: RESEND_API_KEY || "dummy" },
    });
    await transporter.sendMail({
      from: EMAIL_FROM,
      to: data.to,
      subject: data.subject,
      html: data.html,
    });
    return { ok: true };
  } catch (e: any) {
    console.error("SMTP coaching email error:", e?.message);
    return { ok: false, error: e?.message };
  }
}

const BASE_URL = process.env.VITE_APP_URL || "https://www.learnifyai.in";

function coachingEmailWrapper(content: string, previewText: string): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${previewText}</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 620px; margin: 0 auto; padding: 24px 12px; background-color: #F8FAF9; color: #1E293B;">
  <div style="background-color: #FFFFFF; border-radius: 16px; border: 1px solid #E2E8F0; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.05);">
    
    <!-- Header with Learnify AI Brand Navy & Electric Blue -->
    <div style="background: linear-gradient(135deg, #0A1128 0%, #1D4ED8 60%, #00A6FB 100%); padding: 28px 24px; text-align: center; color: white;">
      <h1 style="margin: 0; font-size: 24px; font-weight: 800; letter-spacing: -0.02em;">Learnify AI</h1>
      <p style="margin: 6px 0 0; font-size: 13px; color: #dbeafe; letter-spacing: 0.05em; text-transform: uppercase; font-weight: 600;">
        Coaching &amp; Mentorship Studio
      </p>
    </div>

    <!-- Main Body Content -->
    <div style="padding: 28px 24px;">
      ${content}
    </div>

    <!-- Footer -->
    <div style="background-color: #F8FAF9; border-top: 1px solid #E2E8F0; padding: 20px 24px; text-align: center; font-size: 12px; color: #64748B;">
      <p style="margin: 0 0 8px;">
        Need to reschedule or have questions? Contact us at
        <a href="mailto:support.learnifyai@gmail.com" style="color: #1D4ED8; font-weight: 600; text-decoration: none;">support.learnifyai@gmail.com</a>
      </p>
      <p style="margin: 0; color: #94A3B8;">
        &copy; ${new Date().getFullYear()} Learnify AI. All rights reserved. &bull; 
        <a href="${BASE_URL}/coaching" style="color: #64748B; text-decoration: underline;">Coaching Portal</a>
      </p>
    </div>

  </div>
</body>
</html>`;
}

function buildGcalUrl(opts: {
  title: string;
  start: Date;
  end: Date;
  details: string;
  location: string;
}): string {
  const startFmt = opts.start.toISOString().replace(/-|:|\.\d\d\d/g, "");
  const endFmt = opts.end.toISOString().replace(/-|:|\.\d\d\d/g, "");
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
    opts.title,
  )}&dates=${startFmt}/${endFmt}&details=${encodeURIComponent(
    opts.details,
  )}&location=${encodeURIComponent(opts.location)}`;
}

export const dispatchCoachingBookingNotices = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        learnerName: z.string().min(1),
        learnerEmail: z.string().email(),
        coachName: z.string().min(1),
        coachRole: z.string().optional().default("Staff AI & Engineering Mentor"),
        sessionTitle: z.string().min(1),
        agenda: z.string().optional().default("1:1 Career, Portfolio & Architecture Coaching"),
        startTime: z.string(), // ISO string
        endTime: z.string(),   // ISO string
        duration: z.number().default(45),
        price: z.number().default(999),
        orderId: z.string().default(`COACH-${Date.now()}`),
        platform: z.string().default("Zoom"),
        meetingLink: z.string().default("https://meet.google.com/lnf-dist-sys"),
        paymentMethod: z.string().optional().default("UPI / Cards / Instant Gateway"),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const startDate = new Date(data.startTime);
    const endDate = new Date(data.endTime);
    const dateFormatted = format(startDate, "EEEE, MMMM d, yyyy");
    const timeFormatted = `${format(startDate, "h:mm a")} - ${format(endDate, "h:mm a")} (IST)`;

    const gcalUrl = buildGcalUrl({
      title: `${data.sessionTitle} with ${data.coachName}`,
      start: startDate,
      end: endDate,
      details: `${data.agenda}\n\nJoin Video Call (${data.platform}): ${data.meetingLink}\nOrder ID: ${data.orderId}\nLearner: ${data.learnerName} (${data.learnerEmail})`,
      location: data.meetingLink,
    });

    // 1. Learner Confirmation Email HTML
    const learnerHtml = coachingEmailWrapper(
      `
      <div style="text-align: center; margin-bottom: 24px;">
        <div style="display: inline-block; width: 48px; height: 48px; line-height: 48px; border-radius: 50%; background-color: #E8F5E9; color: #2E7D32; font-size: 24px; margin-bottom: 12px;">
          ✓
        </div>
        <h2 style="margin: 0; font-size: 20px; font-weight: 700; color: #0F172A;">Your 1:1 Session is Confirmed!</h2>
        <p style="margin: 6px 0 0; font-size: 14px; color: #64748B;">
          Hi ${data.learnerName}, your mentorship session with <strong>${data.coachName}</strong> is locked in.
        </p>
      </div>

      <!-- Session Details Card -->
      <div style="background-color: #F1F5F9; border-radius: 12px; padding: 20px; margin-bottom: 24px; border: 1px solid #E2E8F0;">
        <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
          <tr>
            <td style="padding: 6px 0; color: #64748B; width: 35%;">Mentor:</td>
            <td style="padding: 6px 0; font-weight: 600; color: #0F172A;">${data.coachName} <span style="font-size: 12px; color: #64748B; font-weight: normal;">(${data.coachRole})</span></td>
          </tr>
          <tr>
            <td style="padding: 6px 0; color: #64748B;">Date:</td>
            <td style="padding: 6px 0; font-weight: 600; color: #0F172A;">${dateFormatted}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; color: #64748B;">Time:</td>
            <td style="padding: 6px 0; font-weight: 600; color: #0F172A;">${timeFormatted}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; color: #64748B;">Duration:</td>
            <td style="padding: 6px 0; font-weight: 600; color: #0F172A;">${data.duration} Minutes</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; color: #64748B;">Platform:</td>
            <td style="padding: 6px 0; font-weight: 600; color: #0F172A;">
              <span style="display: inline-block; padding: 2px 8px; border-radius: 4px; background: #E0E7FF; color: #3730A3; font-size: 12px; font-weight: 600;">
                ${data.platform}
              </span>
            </td>
          </tr>
          <tr>
            <td style="padding: 6px 0; color: #64748B;">Topic/Agenda:</td>
            <td style="padding: 6px 0; color: #334155;">${data.agenda}</td>
          </tr>
        </table>
      </div>

      <!-- Action Buttons -->
      <div style="text-align: center; margin: 28px 0 24px;">
        <a href="${data.meetingLink}" target="_blank" style="display: inline-block; background-color: #1D4ED8; color: #FFFFFF; font-weight: 600; font-size: 15px; padding: 14px 28px; border-radius: 8px; text-decoration: none; box-shadow: 0 2px 6px rgba(29,78,216,0.3);">
          Join ${data.platform} Meeting Call &rarr;
        </a>
        <div style="margin-top: 14px;">
          <a href="${gcalUrl}" target="_blank" style="display: inline-block; color: #2563EB; font-size: 13px; font-weight: 600; text-decoration: none; padding: 6px 12px; border: 1px solid #BFDBFE; border-radius: 6px; background-color: #EFF6FF;">
            📅 Add to Google Calendar
          </a>
        </div>
      </div>

      <!-- Receipt Summary -->
      <div style="border-top: 1px dashed #CBD5E1; padding-top: 16px; margin-top: 24px; font-size: 13px; color: #64748B;">
        <table style="width: 100%;">
          <tr>
            <td>Session Fee (Paid):</td>
            <td style="text-align: right; font-weight: 700; color: #0F172A; font-size: 15px;">₹${data.price.toLocaleString("en-IN")}</td>
          </tr>
          <tr>
            <td>Payment Reference:</td>
            <td style="text-align: right; font-family: monospace; color: #334155;">${data.orderId}</td>
          </tr>
          <tr>
            <td>Status:</td>
            <td style="text-align: right; color: #16A34A; font-weight: 600;">Confirmed &amp; Paid</td>
          </tr>
        </table>
      </div>
      `,
      `Session Confirmed with ${data.coachName} for ${dateFormatted}`,
    );

    // 2. Admin / Coach Notice Email HTML
    const adminHtml = coachingEmailWrapper(
      `
      <div style="margin-bottom: 20px;">
        <div style="display: inline-block; padding: 4px 10px; border-radius: 9999px; background-color: #EFF6FF; color: #1D4ED8; font-size: 12px; font-weight: 700; margin-bottom: 8px;">
          🔔 NEW BOOKING RECEIVED
        </div>
        <h2 style="margin: 0; font-size: 18px; font-weight: 700; color: #0F172A;">
          ${data.learnerName} booked a 1:1 session (₹${data.price.toLocaleString("en-IN")})
        </h2>
      </div>

      <div style="background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 12px; padding: 16px; margin-bottom: 20px; font-size: 13px;">
        <p style="margin: 0 0 6px;"><strong>Learner:</strong> ${data.learnerName} (<a href="mailto:${data.learnerEmail}" style="color: #2563EB;">${data.learnerEmail}</a>)</p>
        <p style="margin: 0 0 6px;"><strong>Assigned Coach:</strong> ${data.coachName}</p>
        <p style="margin: 0 0 6px;"><strong>Date &amp; Time:</strong> ${dateFormatted} at ${timeFormatted}</p>
        <p style="margin: 0 0 6px;"><strong>Duration:</strong> ${data.duration} mins</p>
        <p style="margin: 0 0 6px;"><strong>Platform:</strong> ${data.platform}</p>
        <p style="margin: 0 0 6px;"><strong>Meeting Link:</strong> <a href="${data.meetingLink}" style="color: #1D4ED8; font-weight: 600;">${data.meetingLink}</a></p>
        <p style="margin: 0 0 6px;"><strong>Notes/Agenda:</strong> ${data.agenda}</p>
        <p style="margin: 0;"><strong>Amount Paid:</strong> ₹${data.price.toLocaleString("en-IN")} (Ref: ${data.orderId})</p>
      </div>

      <div style="text-align: center; margin: 20px 0;">
        <a href="${gcalUrl}" target="_blank" style="display: inline-block; background-color: #0F172A; color: #FFFFFF; font-size: 13px; font-weight: 600; padding: 10px 20px; border-radius: 6px; text-decoration: none;">
          Add to Coach Google Calendar
        </a>
      </div>
      `,
      `New Coaching Session Booked by ${data.learnerName}`,
    );

    // Dispatch learner confirmation
    const learnerRes = await sendEmail({
      to: data.learnerEmail,
      subject: `Session Confirmed: ${data.sessionTitle} with ${data.coachName} (${data.platform})`,
      html: learnerHtml,
    });

    // Dispatch admin/coach notice to support.learnifyai@gmail.com
    const adminRes = await sendEmail({
      to: "support.learnifyai@gmail.com",
      subject: `[New Coaching Booking] ${data.learnerName} - ₹${data.price} (${data.platform})`,
      html: adminHtml,
    });

    return {
      success: true,
      learnerEmailDelivered: learnerRes.ok,
      adminEmailDelivered: adminRes.ok,
      orderId: data.orderId,
      meetingLink: data.meetingLink,
      gcalUrl,
    };
  });

const CoachingOrderSchema = z.object({
  coachId: z.string().optional(),
  amountInr: z.number().min(1),
  sessionTitle: z.string(),
  coachName: z.string(),
  coachRole: z.string(),
  learnerEmail: z.string().email(),
  learnerName: z.string(),
  startTime: z.string(),
  duration: z.number().int().min(15).max(180),
  platform: z.string(),
});

export const createCoachingRazorpayOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => CoachingOrderSchema.parse(d))
  .handler(async ({ data, context }) => {
    const keyId = process.env.RAZORPAY_KEY_ID || process.env.VITE_RAZORPAY_KEY_ID || "";
    const keySecret = process.env.RAZORPAY_KEY_SECRET || "";
    if (!keyId || !keySecret) {
      throw new Error("Razorpay is not configured on the server. Unable to initiate checkout.");
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // 1. Server-side double-booking conflict check for the requested time slot
    const requestedStart = new Date(data.startTime);
    if (Number.isNaN(requestedStart.getTime())) {
      throw new Error("Invalid session start time.");
    }
    const requestedEnd = new Date(requestedStart.getTime() + data.duration * 60_000);
    const { data: conflicting } = await (supabaseAdmin as any)
      .from("coach_bookings")
      .select("id, scheduled_at, duration_mins")
      .eq("coach_id", data.coachId || "primary-coach")
      .neq("status", "cancelled")
      .gte("scheduled_at", new Date(requestedStart.getTime() - 180 * 60_000).toISOString())
      .lte("scheduled_at", requestedEnd.toISOString());

    const hasConflict = (conflicting || []).some((bk: any) => {
      const bStart = new Date(bk.scheduled_at).getTime();
      const bEnd = bStart + Number(bk.duration_mins || 45) * 60_000;
      return requestedStart.getTime() < bEnd && requestedEnd.getTime() > bStart;
    });

    if (hasConflict) {
      throw new Error("This time slot is already booked. Please select another available time.");
    }

    // 2. Server-side rate lookup: never blindly trust client-supplied price when coach pricing exists
    let authoritativeAmountInr = data.amountInr;
    try {
      const { data: setting } = await supabaseAdmin
        .from("site_settings")
        .select("value")
        .eq("key", "primary_coach_profile")
        .maybeSingle();
      if (setting?.value) {
        const parsed = JSON.parse(setting.value);
        const serverDurPrice = Number(parsed?.durationPrices?.[String(data.duration)] ?? parsed?.durationPrices?.[data.duration]);
        if (serverDurPrice > 0) {
          authoritativeAmountInr = serverDurPrice;
        }
      }
    } catch {}

    const amountInPaise = Math.round(authoritativeAmountInr * 100);
    if (!Number.isFinite(amountInPaise) || amountInPaise < 100) {
      throw new Error("Razorpay checkout requires a minimum amount of ₹1.00. Free sessions can be confirmed directly.");
    }
    const receipt = `coach_${context.userId.slice(0, 6)}_${Date.now().toString(36)}`;

    const basicAuth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    const res = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${basicAuth}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: amountInPaise,
        currency: "INR",
        receipt,
        notes: {
          userId: context.userId,
          coachId: data.coachId || "primary-coach",
          sessionTitle: data.sessionTitle,
          coachName: data.coachName,
          coachRole: data.coachRole,
          learnerEmail: data.learnerEmail,
          learnerName: data.learnerName,
          startTime: data.startTime,
          duration: `${data.duration} mins`,
          platform: data.platform,
          sac: "998431",
        },
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Razorpay order creation failed: ${errText.slice(0, 200)}`);
    }

    const order = await res.json();
    return {
      orderId: order.id,
      amount: authoritativeAmountInr,
      currency: "INR",
      keyId,
      receipt,
    };
  });

const VerifyCoachingPaymentSchema = z.object({
  orderId: z.string().min(5),
  paymentId: z.string().min(5),
  signature: z.string().min(10),
  coachId: z.string().optional().default("primary-coach"),
  booking: z.object({
    learnerName: z.string().min(1),
    learnerEmail: z.string().email(),
    coachName: z.string().min(1),
    coachRole: z.string().min(1),
    title: z.string().min(1),
    agenda: z.string().optional(),
    startTime: z.string(),
    endTime: z.string(),
    duration: z.number().int().min(15).max(180),
    price: z.number().min(1),
    platform: z.string(),
    meetingLink: z.string(),
  }),
});

export const verifyCoachingRazorpayPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => VerifyCoachingPaymentSchema.parse(d))
  .handler(async ({ data, context }) => {
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) {
      throw new Error("Razorpay Key Secret is not configured on the server. Cannot verify payment.");
    }

    const crypto = await import("node:crypto");
    const expectedSignature = crypto
      .createHmac("sha256", keySecret)
      .update(`${data.orderId}|${data.paymentId}`)
      .digest("hex");

    const sigBuf = Buffer.from(data.signature, "hex");
    const expBuf = Buffer.from(expectedSignature, "hex");
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      console.warn("[Coaching Verification] Invalid Razorpay signature", {
        userId: context.userId,
        orderId: data.orderId,
        paymentId: data.paymentId,
      });
      throw new Error("Razorpay payment signature verification failed.");
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Re-check double booking right before finalizing confirmed booking
    const requestedStart = new Date(data.booking.startTime);
    const requestedEnd = new Date(requestedStart.getTime() + data.booking.duration * 60_000);
    const { data: conflicting } = await (supabaseAdmin as any)
      .from("coach_bookings")
      .select("id, scheduled_at, duration_mins")
      .eq("coach_id", data.coachId)
      .neq("status", "cancelled")
      .gte("scheduled_at", new Date(requestedStart.getTime() - 180 * 60_000).toISOString())
      .lte("scheduled_at", requestedEnd.toISOString());

    const hasConflict = (conflicting || []).some((bk: any) => {
      const bStart = new Date(bk.scheduled_at).getTime();
      const bEnd = bStart + Number(bk.duration_mins || 45) * 60_000;
      return requestedStart.getTime() < bEnd && requestedEnd.getTime() > bStart;
    });

    if (hasConflict) {
      throw new Error("Slot was booked concurrently. Please contact support for immediate refund or reschedule.");
    }

    // Persist verified booking server-side scoped to context.userId
    const { data: savedBooking, error: saveErr } = await (supabaseAdmin as any)
      .from("coach_bookings")
      .insert({
        coach_id: data.coachId,
        user_id: context.userId,
        student_name: data.booking.learnerName,
        student_email: data.booking.learnerEmail,
        student_notes: data.booking.agenda || "",
        tier_id: `dur_${data.booking.duration}`,
        tier_name: data.booking.title,
        duration_mins: data.booking.duration,
        price_inr: data.booking.price,
        meeting_provider: data.booking.platform.toLowerCase().includes("zoom")
          ? "zoom"
          : data.booking.platform.toLowerCase().includes("teams")
            ? "microsoft"
            : "google_meet",
        meeting_url: data.booking.meetingLink,
        scheduled_at: data.booking.startTime,
        status: "confirmed",
      })
      .select("id")
      .single();

    if (saveErr) {
      console.error("[Coaching Verification] Failed to persist verified booking:", saveErr.message);
    }

    // Dispatch real email notice automatically
    await dispatchCoachingBookingNotices({
      data: {
        learnerName: data.booking.learnerName,
        learnerEmail: data.booking.learnerEmail,
        coachName: data.booking.coachName,
        coachRole: data.booking.coachRole,
        sessionTitle: data.booking.title,
        agenda: data.booking.agenda || "1:1 Technical & Career Advisory",
        startTime: data.booking.startTime,
        endTime: data.booking.endTime,
        duration: data.booking.duration,
        price: data.booking.price,
        orderId: data.paymentId || data.orderId,
        platform: data.booking.platform,
        meetingLink: data.booking.meetingLink,
        paymentMethod: "RAZORPAY",
      },
    });

    return {
      success: true,
      bookingId: savedBooking?.id || data.orderId,
      orderId: data.orderId,
      paymentId: data.paymentId,
    };
  });
