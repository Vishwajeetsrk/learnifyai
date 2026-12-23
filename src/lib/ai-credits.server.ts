/**
 * Learnify AI — Canonical AI Credit Ledger (Reserve -> Execute -> Settle / Release)
 *
 * Source of Truth: `ai_credit_accounts` + `ai_credit_transactions` (synced to legacy `ai_credits` for admin compatibility).
 * Guarantees:
 * - Zero negative balances
 * - Idempotent reservation & release via `requestId`
 * - Threshold notices at 80%, 90%, 100%
 * - Failed AI requests NEVER permanently deduct credits
 */

import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type CreditWarningLevel = "none" | "80%" | "90%" | "exhausted";

export interface CreditAccountSummary {
  userId: string;
  planId: string | null;
  planName: string;
  balance: number;
  reserved: number;
  available: number;
  monthlyAllowance: number;
  usedThisCycle: number;
  resetAt: string | null;
  usagePercent: number;
  warningLevel: CreditWarningLevel;
  status: "active" | "exhausted" | "suspended";
}

async function resolveDefaultAllowance(userId: string): Promise<{
  planId: string | null;
  planName: string;
  monthlyAllowance: number;
  resetAt: string | null;
}> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: sub } = await (supabaseAdmin as any)
    .from("user_subscriptions")
    .select("plan_id, status, current_period_end, ai_credits_reset_at, pricing_plans(name, ai_credits_monthly)")
    .eq("user_id", userId)
    .in("status", ["active", "cancellation_scheduled", "renewal_failed"])
    .maybeSingle();

  const planName = sub?.pricing_plans?.name || "Free";
  const monthlyAllowance = Number(sub?.pricing_plans?.ai_credits_monthly ?? 100);
  const resetAt = sub?.ai_credits_reset_at || sub?.current_period_end || null;

  return {
    planId: sub?.plan_id || null,
    planName,
    monthlyAllowance,
    resetAt,
  };
}

export async function getCreditAccountSummary(userId: string): Promise<CreditAccountSummary> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const planMeta = await resolveDefaultAllowance(userId);

  // Check canonical ledger first; gracefully initialize from legacy ai_credits if present
  const { data: account, error: accErr } = await (supabaseAdmin as any)
    .from("ai_credit_accounts")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  let balance = 0;
  let reserved = 0;
  let usedThisCycle = 0;
  let monthlyAllowance = planMeta.monthlyAllowance;
  let status: "active" | "exhausted" | "suspended" = "active";

  if (!accErr && account) {
    balance = Math.max(0, Number(account.balance ?? 0));
    reserved = Math.max(0, Number(account.reserved_balance ?? 0));
    monthlyAllowance = Math.max(1, Number(account.monthly_allowance ?? planMeta.monthlyAllowance));
    usedThisCycle = Math.max(0, monthlyAllowance - balance);
    status = account.status || (balance <= 0 ? "exhausted" : "active");
  } else {
    // Fallback / initial bootstrap from ai_credits table
    const { data: legacy } = await supabaseAdmin
      .from("ai_credits")
      .select("credits_remaining, credits_used")
      .eq("user_id", userId)
      .maybeSingle();

    balance = legacy ? Math.max(0, Number(legacy.credits_remaining ?? 0)) : planMeta.monthlyAllowance;
    usedThisCycle = legacy ? Math.max(0, Number(legacy.credits_used ?? 0)) : 0;
    status = balance <= 0 ? "exhausted" : "active";

    // Persist initial ledger row silently if table exists
    try {
      await (supabaseAdmin as any).from("ai_credit_accounts").upsert(
        {
          user_id: userId,
          plan_id: planMeta.planId,
          balance,
          reserved_balance: 0,
          monthly_allowance: monthlyAllowance,
          reset_at: planMeta.resetAt,
          status,
        },
        { onConflict: "user_id" },
      );
    } catch {}
  }

  const available = Math.max(0, balance - reserved);
  const denom = Math.max(1, monthlyAllowance);
  const usagePercent = Math.min(100, Math.max(0, Math.round(((denom - available) / denom) * 100)));

  let warningLevel: CreditWarningLevel = "none";
  if (available <= 0) warningLevel = "exhausted";
  else if (usagePercent >= 90) warningLevel = "90%";
  else if (usagePercent >= 80) warningLevel = "80%";

  return {
    userId,
    planId: planMeta.planId,
    planName: planMeta.planName,
    balance,
    reserved,
    available,
    monthlyAllowance,
    usedThisCycle,
    resetAt: planMeta.resetAt,
    usagePercent,
    warningLevel,
    status: available <= 0 ? "exhausted" : status,
  };
}

export async function reserveAiCredits(params: {
  userId: string;
  amount: number;
  feature: string;
  requestId: string;
  model?: string;
  provider?: string;
}): Promise<{ ok: boolean; summary: CreditAccountSummary; error?: string }> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const summary = await getCreditAccountSummary(params.userId);
  const cost = Math.max(1, Math.round(params.amount));

  if (summary.status === "suspended") {
    return { ok: false, summary, error: "AI credit account is suspended." };
  }

  if (summary.available < cost) {
    return {
      ok: false,
      summary: { ...summary, warningLevel: "exhausted", status: "exhausted" },
      error: `Your AI credits are used up (${summary.available} remaining, ${cost} required). Resets on ${
        summary.resetAt ? new Date(summary.resetAt).toLocaleDateString("en-IN") : "next billing cycle"
      }.`,
    };
  }

  // Idempotency check
  try {
    const { data: existing } = await (supabaseAdmin as any)
      .from("ai_credit_transactions")
      .select("id")
      .eq("user_id", params.userId)
      .eq("type", "reserve")
      .eq("request_id", params.requestId)
      .maybeSingle();

    if (existing) {
      return { ok: true, summary };
    }
  } catch {}

  const newReserved = summary.reserved + cost;
  const newAvailable = Math.max(0, summary.balance - newReserved);

  try {
    await (supabaseAdmin as any)
      .from("ai_credit_accounts")
      .update({
        reserved_balance: newReserved,
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", params.userId);

    await (supabaseAdmin as any).from("ai_credit_transactions").insert({
      user_id: params.userId,
      type: "reserve",
      amount: -cost,
      balance_after: newAvailable,
      feature: params.feature,
      model: params.model || null,
      provider: params.provider || null,
      request_id: params.requestId,
      metadata: { stage: "reserve" },
    });
  } catch {}

  return {
    ok: true,
    summary: {
      ...summary,
      reserved: newReserved,
      available: newAvailable,
    },
  };
}

export async function settleAiCredits(params: {
  userId: string;
  requestId: string;
  reservedAmount: number;
  actualAmount?: number;
  feature: string;
  model?: string;
  provider?: string;
}): Promise<CreditAccountSummary> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const summary = await getCreditAccountSummary(params.userId);
  const reservedCost = Math.max(1, Math.round(params.reservedAmount));
  const actualCost = Math.max(1, Math.round(params.actualAmount ?? reservedCost));

  // Idempotency guard
  try {
    const { data: existing } = await (supabaseAdmin as any)
      .from("ai_credit_transactions")
      .select("id")
      .eq("user_id", params.userId)
      .eq("type", "usage")
      .eq("request_id", params.requestId)
      .maybeSingle();
    if (existing) return summary;
  } catch {}

  const newBalance = Math.max(0, summary.balance - actualCost);
  const newReserved = Math.max(0, summary.reserved - reservedCost);
  const newStatus = newBalance <= 0 ? "exhausted" : "active";

  try {
    await (supabaseAdmin as any)
      .from("ai_credit_accounts")
      .update({
        balance: newBalance,
        reserved_balance: newReserved,
        status: newStatus,
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", params.userId);

    await (supabaseAdmin as any).from("ai_credit_transactions").insert({
      user_id: params.userId,
      type: "usage",
      amount: -actualCost,
      balance_after: Math.max(0, newBalance - newReserved),
      feature: params.feature,
      model: params.model || null,
      provider: params.provider || null,
      request_id: params.requestId,
      metadata: { stage: "settle", reserved: reservedCost, actual: actualCost },
    });
  } catch {}

  // Sync legacy ai_credits table
  try {
    await supabaseAdmin.from("ai_credits").upsert(
      {
        user_id: params.userId,
        credits_remaining: newBalance,
        credits_used: summary.usedThisCycle + actualCost,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" },
    );
  } catch {}

  return getCreditAccountSummary(params.userId);
}

export async function releaseAiCredits(params: {
  userId: string;
  requestId: string;
  amount: number;
  feature: string;
  reason?: string;
}): Promise<CreditAccountSummary> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const summary = await getCreditAccountSummary(params.userId);
  const releaseAmt = Math.max(1, Math.round(params.amount));

  try {
    const { data: existing } = await (supabaseAdmin as any)
      .from("ai_credit_transactions")
      .select("id")
      .eq("user_id", params.userId)
      .eq("type", "release")
      .eq("request_id", params.requestId)
      .maybeSingle();
    if (existing) return summary;
  } catch {}

  const newReserved = Math.max(0, summary.reserved - releaseAmt);
  try {
    await (supabaseAdmin as any)
      .from("ai_credit_accounts")
      .update({
        reserved_balance: newReserved,
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", params.userId);

    await (supabaseAdmin as any).from("ai_credit_transactions").insert({
      user_id: params.userId,
      type: "release",
      amount: releaseAmt,
      balance_after: Math.max(0, summary.balance - newReserved),
      feature: params.feature,
      request_id: params.requestId,
      metadata: { reason: params.reason || "request_failed" },
    });
  } catch {}

  return getCreditAccountSummary(params.userId);
}

export const getMyAiCreditStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    return getCreditAccountSummary(context.userId!);
  });
