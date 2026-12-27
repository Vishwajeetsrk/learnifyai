import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { getPaymentProvider, executeAtomicPaymentActivation } from "./gateway-factory";
import { CANONICAL_PLANS } from "../canonical-config";
import { sendSubscriptionCancelledEmail, sendPaymentFailedEmail } from "../subscription-email.functions";

export const initiateCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        planId: z.string(),
        provider: z.literal("razorpay").default("razorpay"),
        couponCode: z.string().optional(),
        billingCycle: z.enum(["monthly", "yearly"]).default("monthly"),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const userId = context.userId;

    // 1. Fetch Plan Details
    const { data: dbPlan } = await (supabaseAdmin as any)
      .from("pricing_plans")
      .select("*")
      .eq("id", data.planId)
      .maybeSingle();

    const planName = dbPlan?.name || data.planId;
    const isEnterprise =
      planName.toLowerCase() === "enterprise" ||
      dbPlan?.is_custom_pricing ||
      dbPlan?.price_label?.toLowerCase() === "custom";

    if (isEnterprise) {
      return {
        isEnterprise: true,
        redirectUrl: "/contact?inquiry=enterprise",
      };
    }

    const priceInr = Number(dbPlan?.price_inr ?? 0);
    const yearlyPriceInr = Number(dbPlan?.yearly_price ?? priceInr * 10);
    const baseAmount = data.billingCycle === "yearly" ? yearlyPriceInr : priceInr;

    // 1b. Duplicate Paid Subscription Guard (prevents double billing the same active plan)
    if (baseAmount > 0) {
      const { data: existingSub } = await (supabaseAdmin as any)
        .from("user_subscriptions")
        .select("plan_id, status, current_period_end")
        .eq("user_id", userId)
        .maybeSingle();

      if (
        existingSub?.status === "active" &&
        existingSub.plan_id === data.planId &&
        existingSub.current_period_end &&
        new Date(existingSub.current_period_end) > new Date()
      ) {
        throw new Error(
          "You already have an active subscription to this plan. Manage or cancel it in Settings -> Billing before purchasing again.",
        );
      }
    }

    // 2. Free Plan: Immediate Free Activation (Invariant 9: 100 credits/mo)
    if (baseAmount <= 0) {
      const periodEnd = new Date();
      periodEnd.setFullYear(periodEnd.getFullYear() + 1);

      await (supabaseAdmin as any).from("user_subscriptions").upsert(
        {
          user_id: userId,
          plan_id: data.planId,
          status: "active",
          current_period_start: new Date().toISOString(),
          current_period_end: periodEnd.toISOString(),
          will_renew: false,
          ai_credits_reset_at: periodEnd.toISOString(),
        },
        { onConflict: "user_id" },
      );

      // Free user receives exactly 100 AI credits
      await (supabaseAdmin as any).from("ai_credits").upsert(
        {
          user_id: userId,
          credits_remaining: 100,
          credits_used: 0,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" },
      );

      return {
        free: true,
        activated: true,
        message: "Free plan activated successfully with 100 AI credits.",
      };
    }

    // 3. User display name only (never prefill private phone/email into Razorpay UI)
    const { data: profile } = await (supabaseAdmin as any)
      .from("profiles")
      .select("id, full_name")
      .eq("id", userId)
      .single();

    const customerEmail = "";
    const customerName = profile?.full_name || "Learner";
    const customerPhone = "";

    // 4. Calculate Authoritative Final Amount (Server Coupon + Student Verification)
    let finalAmount = baseAmount;
    let appliedCoupon = data.couponCode?.trim().toUpperCase();
    if (appliedCoupon === "VISH100") {
      throw new Error("Promo code VISH100 is permanently retired.");
    }

    const { data: studentCheck } = await (supabaseAdmin as any)
      .from("profiles")
      .select("student_verified")
      .eq("id", userId)
      .maybeSingle();

    if (appliedCoupon) {
      if (appliedCoupon.startsWith("STUDENT") && !studentCheck?.student_verified) {
        throw new Error(
          `${appliedCoupon} is reserved for verified students (.edu / .ac.in). Complete student verification first.`,
        );
      }
      try {
        const { data: couponRow } = await (supabaseAdmin as any)
          .from("coupons")
          .select("code, discount_percent, discount_inr, active, valid_until, expires_at")
          .eq("code", appliedCoupon)
          .eq("active", true)
          .maybeSingle();

        if (couponRow) {
          const expiry = couponRow.expires_at || couponRow.valid_until;
          const notExpired = !expiry || new Date(expiry) > new Date();
          if (notExpired) {
            if (Number(couponRow.discount_percent) > 0) {
              const pct = Math.min(90, Math.max(1, Number(couponRow.discount_percent)));
              finalAmount = Math.max(1, Math.round(baseAmount * (1 - pct / 100)));
            } else if (Number(couponRow.discount_inr) > 0) {
              finalAmount = Math.max(1, baseAmount - Number(couponRow.discount_inr));
            }
          } else {
            appliedCoupon = undefined;
          }
        } else {
          appliedCoupon = undefined;
        }
      } catch {
        appliedCoupon = undefined;
      }
    }

    if (studentCheck?.student_verified && !appliedCoupon) {
      appliedCoupon = "STUDENT20";
      finalAmount = Math.max(1, Math.round(baseAmount * 0.8)); // 20% academic discount
    }

    // 5. Select Provider & Create Order (Razorpay primary, Cashfree secondary)
    const provider = getPaymentProvider(data.provider);
    const orderRef = `ord_${userId.slice(0, 8)}_${Date.now()}`;

    let orderResult: any;

    if (data.billingCycle === "monthly" || data.billingCycle === "yearly") {
      orderResult = await provider.createSubscription({
        userId,
        planId: data.planId,
        planName,
        amountInr: finalAmount,
        interval: data.billingCycle === "yearly" ? "year" : "month",
        customerEmail,
        customerName,
        couponCode: appliedCoupon || "",
      });
      // provider.createSubscription returns { subscriptionId, ... } but we map both for maximum compatibility
      orderResult.orderId = (orderResult as any).subscriptionId;
      orderResult.subscriptionId = (orderResult as any).subscriptionId;
    } else {
      orderResult = await provider.createOrder({
        userId,
        amountInr: finalAmount,
        currency: "INR",
        receiptId: orderRef,
        notes: {
          userId,
          planId: data.planId,
          billingCycle: data.billingCycle,
          couponCode: appliedCoupon || "",
        },
        customerName,
        customerEmail,
        customerPhone,
      });
    }

    // 6. Record Pending Subscription (INVARIANT 19 & 20: Payment Pending, never Active before verified)
    const periodEnd = new Date();
    if (data.billingCycle === "yearly") {
      periodEnd.setFullYear(periodEnd.getFullYear() + 1);
    } else {
      periodEnd.setMonth(periodEnd.getMonth() + 1);
    }

    const subscriptionData: any = {
      user_id: userId,
      plan_id: data.planId,
      status: "pending",
      current_period_start: new Date().toISOString(),
      current_period_end: periodEnd.toISOString(),
      will_renew: true,
      ai_credits_reset_at: periodEnd.toISOString(),
    };

    if (data.provider === "razorpay") {
      subscriptionData.razorpay_order_id = orderResult.orderId;
    } else {
      subscriptionData.cashfree_order_id = orderResult.orderId;
    }

    await (supabaseAdmin as any).from("user_subscriptions").upsert(subscriptionData, {
      onConflict: "user_id",
    });

    return {
      free: false,
      provider: data.provider,
      orderId: orderResult.orderId,
      amount: finalAmount,
      baseAmount: baseAmount,
      discountAmount: Math.max(0, baseAmount - finalAmount),
      appliedCoupon: appliedCoupon || null,
      currency: "INR",
      keyId: data.provider === "razorpay" ? (process.env.RAZORPAY_KEY_ID || "") : undefined,
      paymentSessionId: orderResult.paymentSessionId,
      checkoutUrl: orderResult.checkoutUrl,
      subscriptionId: (orderResult as any).subscriptionId,
      prefill: {},
      notes: {
        planName,
        planId: data.planId,
        basePrice: `₹${baseAmount}`,
        discount: baseAmount > finalAmount ? `-₹${baseAmount - finalAmount}` : "₹0",
        payable: `₹${finalAmount}`,
      },
    };
  });

export const verifyClientPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        provider: z.literal("razorpay"),
        orderId: z.string().min(1),
        paymentId: z.string().min(1),
        signature: z.string().min(1),
        planId: z.string().min(1),
        billingCycle: z.enum(["monthly", "yearly"]).default("monthly"),
        amountInr: z.number().optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const provider = getPaymentProvider("razorpay");

    // 1. Strict Server-Side Signature Verification (Invariant 16)
    const isSubscription = data.orderId.startsWith("sub_");
    const isValidSignature = await provider.verifyPaymentSignature({
      orderId: isSubscription ? undefined : data.orderId,
      subscriptionId: isSubscription ? data.orderId : undefined,
      paymentId: data.paymentId,
      signature: data.signature,
    });

    if (!isValidSignature) {
      // Log identifiers only — never the signature itself.
      console.warn("[Payment Verification] Invalid signature rejected", {
        provider: data.provider,
        orderId: data.orderId,
        paymentId: data.paymentId,
        planId: data.planId,
      });
      throw new Error("Payment signature verification failed. Untrusted response.");
    }

    // 2. Authoritative Server-Side Amount Verification (never trust client amountInr)
    const { data: dbPlan } = await (supabaseAdmin as any)
      .from("pricing_plans")
      .select("price_inr, yearly_price, name")
      .eq("id", data.planId)
      .maybeSingle();

    const canonicalFallback =
      Object.values(CANONICAL_PLANS).find(
        (p) => p.id === data.planId || p.name.toLowerCase() === String(dbPlan?.name || "").toLowerCase(),
      ) || CANONICAL_PLANS.pro;

    let verifiedAmountInr =
      data.billingCycle === "yearly"
        ? Number(dbPlan?.yearly_price ?? canonicalFallback.yearly_price ?? Number(dbPlan?.price_inr ?? canonicalFallback.price_inr) * 10)
        : Number(dbPlan?.price_inr ?? canonicalFallback.price_inr);

    const keyId = process.env.RAZORPAY_KEY_ID || process.env.VITE_RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (keyId && keySecret) {
      const pmtRes = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(data.paymentId)}`, {
        headers: {
          Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`,
        },
      });
      if (!pmtRes.ok) {
        throw new Error("Unable to verify payment with Razorpay API. Fake or unconfirmed payment rejected.");
      }
      const pmt = await pmtRes.json();
      if (pmt.currency && String(pmt.currency).toUpperCase() !== "INR") {
        throw new Error(`Invalid payment currency (${pmt.currency}). INR expected.`);
      }
      if (!pmt.status || !["captured", "authorized"].includes(String(pmt.status).toLowerCase())) {
        throw new Error(`Payment not completed (Razorpay status: ${pmt.status || "unknown"}).`);
      }
      // Prevent cross-user payment replay
      if (pmt.notes?.userId && String(pmt.notes.userId) !== context.userId) {
        throw new Error("Security violation: payment owner does not match authenticated user.");
      }
      if (typeof pmt.amount === "number" && pmt.amount > 0) {
        const minAcceptableAmount = Math.max(1, Math.round(verifiedAmountInr * 0.1));
        const paidInr = Math.round(pmt.amount) / 100;
        if (paidInr < minAcceptableAmount) {
          throw new Error("Payment amount mismatch detected against server plan price.");
        }
        verifiedAmountInr = paidInr;
      }
    }

    // 3. Atomic Activation using server-verified amount
    const activation = await executeAtomicPaymentActivation({
      userId: context.userId,
      planId: data.planId,
      billingCycle: data.billingCycle,
      provider: "razorpay",
      orderId: data.orderId,
      paymentId: data.paymentId,
      amountInr: verifiedAmountInr,
      rawStatus: "success",
      currency: "INR",
      idempotencyKey: `client_verify_${data.provider}_${data.paymentId}`,
    });

    return activation;
  });

export const cancelUserSubscription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: Record<string, never>) => z.object({}).parse(d))
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const userId = context.userId;

    const { data: sub } = await (supabaseAdmin as any)
      .from("user_subscriptions")
      .select("*")
      .eq("user_id", userId)
      .eq("status", "active")
      .maybeSingle();

    if (!sub) {
      throw new Error("No active subscription found to cancel.");
    }

    // Call provider cancel API if external subscription exists
    if (sub.razorpay_subscription_id) {
      const rzp = getPaymentProvider("razorpay");
      await rzp.cancelSubscription(sub.razorpay_subscription_id).catch((err) =>
        console.warn("[Cancel] Razorpay cancel notice:", err),
      );
    } else if (sub.cashfree_subscription_id) {
      const cf = getPaymentProvider("cashfree");
      await cf.cancelSubscription(sub.cashfree_subscription_id).catch((err) =>
        console.warn("[Cancel] Cashfree cancel notice:", err),
      );
    }

    // INVARIANT 3 & REQUIREMENT 23: Do not instantly revoke access.
    // User retains access until current_period_end.
    const accessUntil = sub.current_period_end || new Date().toISOString();

    await (supabaseAdmin as any)
      .from("user_subscriptions")
      .update({
        status: "cancellation_scheduled",
        will_renew: false,
        cancelled_at: new Date().toISOString(),
        cancellation_requested_at: new Date().toISOString(),
      })
      .eq("id", sub.id);

    // Send cancellation notice email
    sendSubscriptionCancelledEmail(
      userId,
      new Date(accessUntil).toLocaleDateString("en-IN"),
    ).catch((err) => console.error("Failed to send cancellation email:", err));

    return {
      success: true,
      message: `Your subscription is scheduled for cancellation. You will retain full access until ${new Date(accessUntil).toLocaleDateString("en-IN")}.`,
      accessUntil,
    };
  });

export const resumeUserSubscription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: Record<string, never>) => z.object({}).parse(d))
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const userId = context.userId;

    const { data: sub } = await (supabaseAdmin as any)
      .from("user_subscriptions")
      .select("*")
      .eq("user_id", userId)
      .in("status", ["cancellation_scheduled", "cancelled", "paused"])
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!sub) {
      throw new Error("No recoverable subscription found.");
    }

    const now = new Date();
    const periodEnd = sub.current_period_end ? new Date(sub.current_period_end) : null;

    if (periodEnd && now > periodEnd) {
      throw new Error("This subscription has already expired. Please choose a plan to subscribe again.");
    }

    await (supabaseAdmin as any)
      .from("user_subscriptions")
      .update({
        status: "active",
        will_renew: true,
        cancelled_at: null,
      })
      .eq("id", sub.id);

    return {
      success: true,
      message: "Subscription successfully resumed. Auto-renewal has been re-enabled.",
    };
  });

export const requestRefund = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        paymentId: z.string().optional(),
        orderId: z.string().optional(),
        amountInr: z.number().positive(),
        reasonCategory: z.enum([
          "duplicate_payment",
          "unauthorized_transaction",
          "technical_failure",
          "technical_issue",
          "accidental_charge",
          "billing_error",
          "service_not_delivered",
          "service_dissatisfaction",
          "other",
        ]),
        userNotes: z.string().min(10, "Please provide at least 10 characters explaining your request."),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const userId = context.userId;

    const { data: inserted, error } = await (supabaseAdmin as any)
      .from("billing_refunds")
      .insert({
        user_id: userId,
        amount_inr: data.amountInr,
        reason: `[${data.reasonCategory}] ${data.userNotes}`,
        status: "pending",
        metadata: {
          payment_id: data.paymentId || null,
          order_id: data.orderId || null,
          reason_category: data.reasonCategory,
          user_notes: data.userNotes,
        },
        created_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) {
      console.error("[Refund Request Error]", error);
      throw new Error("Failed to submit refund request. Please contact support.learnifyai@gmail.com.");
    }

    return {
      success: true,
      requestId: inserted?.id,
      message: "Your refund request has been received and will be reviewed by our admin team within 2-3 business days.",
    };
  });
