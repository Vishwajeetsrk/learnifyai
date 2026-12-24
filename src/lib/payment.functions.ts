import { createServerFn } from "@tanstack/react-start";
import crypto from "node:crypto";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const CASHFREE_API_VERSION = "2023-08-01";
function getCashfreeApi() {
  const appId = process.env.CASHFREE_APP_ID || "";
  return appId.startsWith("TEST") || appId.includes("sandbox")
    ? "https://sandbox.cashfree.com/pg"
    : "https://api.cashfree.com/pg";
}

async function checkWalletTopupPermission(userId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: roles } = await supabaseAdmin
    .from("user_roles")
    .select("role")
    .eq("user_id", userId);
  const userRoles = (roles ?? []).map((r: any) => r.role);
  const allowed = ["creator", "coach", "admin", "super_admin"];
  const hasPermission = userRoles.some((r: any) => allowed.includes(r));
  if (!hasPermission) {
    throw new Error("Only creators, coaches, and admins can top up their wallet.");
  }
}

  // Enforced: Razorpay exclusive gateway — Cashfree is permanently disabled in production
  const throwDisabled = () => {
    throw new Error("Cashfree gateway is disabled. Learnify AI processes all payments exclusively via Razorpay.");
  };

export const createCashfreeOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: { amountInr: number; email?: string }) =>
    z.object({ amountInr: z.number(), email: z.string().optional() }).parse(d),
  )
  .handler(async () => {
    throwDisabled();
    return { payment_session_id: "", order_id: "", order_amount: 0 };
  });

export const verifyCashfreePayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: { amountInr: number; method: string; cashfree_order_id: string }) =>
    z
      .object({
        amountInr: z.number(),
        method: z.string(),
        cashfree_order_id: z.string(),
      })
      .parse(d),
  )
  .handler(async () => {
    throwDisabled();
    return { success: false, already_processed: false };
  });

export const processCashfreePayout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: { amountInr: number; method: string; destination: string }) =>
    z.object({ amountInr: z.number(), method: z.string(), destination: z.string() }).parse(d),
  )
  .handler(async ({ data, context }) => {
    if (!context.userId) throw new Error("Unauthorized");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Check wallet balance
    const { data: txs } = await supabaseAdmin
      .from("wallet_transactions")
      .select("amount_inr, type, status")
      .eq("user_id", context.userId);
    const completed = (txs ?? []).filter((t) => t.status === "completed");
    const balance = completed.reduce(
      (s, t) => s + (t.type === "credit" ? Number(t.amount_inr) : -Number(t.amount_inr)),
      0,
    );
    if (data.amountInr > balance) throw new Error("Insufficient wallet balance");
    if (data.amountInr < 500) throw new Error("Minimum withdrawal amount is ₹500");

    const { error: txErr } = await supabaseAdmin.from("wallet_transactions").insert({
      user_id: context.userId,
      amount_inr: data.amountInr,
      type: "debit",
      status: "completed",
      description: `Withdrawal queued · ${data.method}`,
    });
    if (txErr) throw new Error(txErr.message);

    const { error: wdErr } = await (supabaseAdmin as any).from("creator_withdrawals").insert({
      user_id: context.userId,
      amount_inr: data.amountInr,
      method: data.method,
      destination: { details: data.destination },
      status: "pending",
      is_batched: true,
    });
    if (wdErr) throw new Error(wdErr.message);

    return {
      success: true,
      pending: true,
      note: "Withdrawal queued for manual RazorpayX/Bank batch settlement (5–7 business days).",
    };
  });

export const processPendingPayouts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const appId = process.env.CASHFREE_APP_ID;
    const secretKey = process.env.CASHFREE_SECRET_KEY;
    if (!appId || !secretKey) throw new Error("Cashfree credentials not configured");

    // Fetch all pending batched withdrawals
    const { data: pending } = await (supabaseAdmin as any)
      .from("creator_withdrawals")
      .select("*")
      .eq("status", "pending")
      .eq("is_batched", true)
      .order("created_at", { ascending: true });

    if (!pending || pending.length === 0) return { processed: 0, note: "No pending payouts." };

    let processed = 0;
    let failed = 0;

    for (const wd of pending) {
      const dest = wd.destination as any;
      const transferId = `wtd_${wd.user_id.slice(0, 8)}_${Date.now()}_${processed}`;

      try {
        const payoutRes = await fetch("https://api.cashfree.com/payouts/transfers", {
          method: "POST",
          headers: {
            "x-api-version": "2024-01-01",
            "x-client-id": appId,
            "x-client-secret": secretKey,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            transfer_id: transferId,
            transfer_amount: wd.amount_inr,
            transfer_currency: "INR",
            transfer_mode: wd.method === "upi" ? "upi" : "banktransfer",
            transfer_details: {
              ...(wd.method === "upi"
                ? { upi: { upi_id: dest?.details } }
                : (() => {
                    const parts = (dest?.details || "").split(" · ");
                    const name = parts[0] || "Recipient";
                    const account_number = parts[1] || "";
                    const ifsc = parts[2] || "";
                    return {
                      bank_account: {
                        account_number,
                        ifsc,
                        name,
                      },
                    };
                  })()),
            },
          }),
        });

        if (!payoutRes.ok) {
          const errText = await payoutRes.text();
          console.error(`Cashfree payout failed for ${wd.id}:`, errText);
          failed++;
          continue;
        }

        await supabaseAdmin
          .from("creator_withdrawals")
          .update({
            status: "paid",
            processed_at: new Date().toISOString(),
            processed_by: context.userId,
          })
          .eq("id", wd.id);

        processed++;
      } catch (e) {
        console.error(`Payout error for ${wd.id}:`, e);
        failed++;
      }
    }

    return {
      processed,
      failed,
      note: `Batch processed: ${processed} paid, ${failed} failed.`,
    };
  });

export const createRazorpayWalletOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: { amountInr: number; email?: string }) =>
    z.object({ amountInr: z.number(), email: z.string().optional() }).parse(d)
  )
  .handler(async ({ data: { amountInr, email }, context }) => {
    if (!context.userId) throw new Error("Unauthorized");
    
    const keyId = process.env.RAZORPAY_KEY_ID || process.env.VITE_RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) throw new Error("Razorpay credentials missing");

    const amountInPaise = Math.round(amountInr * 100);
    if (!Number.isFinite(amountInPaise) || amountInPaise < 100) {
      throw new Error(
        "Order amount must be at least ₹1.00 for Razorpay checkout. For free or 100%-discounted items, complete enrollment directly without a payment order.",
      );
    }
    const receipt = `rcpt_${context.userId.slice(0, 8)}_${Date.now()}`;

    const res = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: amountInPaise,
        currency: "INR",
        receipt,
        notes: { userId: context.userId, type: "wallet_topup" },
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`Razorpay order failed: ${err}`);
    }

    const data = await res.json();
    return { order_id: data.id, order_amount: amountInr, key_id: keyId };
  });

export const verifyRazorpayWalletPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: { amountInr: number; method: string; razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) =>
    z.object({
      amountInr: z.number(),
      method: z.string(),
      razorpay_order_id: z.string(),
      razorpay_payment_id: z.string(),
      razorpay_signature: z.string(),
    }).parse(d)
  )
  .handler(async ({ data, context }) => {
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) throw new Error("Razorpay credentials missing");

    const hmac = crypto.createHmac("sha256", keySecret);
    hmac.update(`${data.razorpay_order_id}|${data.razorpay_payment_id}`);
    const generatedSignature = hmac.digest("hex");

    if (generatedSignature !== data.razorpay_signature) {
      throw new Error("Security Error: Razorpay signature mismatch.");
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: existingTx } = await (supabaseAdmin as any)
      .from("wallet_transactions")
      .select("id")
      .eq("description", `Top-up via ${data.method} (Razorpay: ${data.razorpay_order_id})`)
      .maybeSingle();

    if (existingTx) return { success: true, already_processed: true };

    const { error } = await (supabaseAdmin as any).from("wallet_transactions").insert({
      user_id: context.userId,
      amount_inr: data.amountInr,
      type: "credit",
      status: "completed",
      description: `Top-up via ${data.method} (Razorpay: ${data.razorpay_order_id})`,
    });
    if (error) throw new Error(error.message);
    return { success: true };
  });
