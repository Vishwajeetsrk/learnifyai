"use client";

import React, { useState, useMemo } from "react";
import {
  IndianRupee,
  TrendingUp,
  Wallet,
  Sparkles,
  BookOpen,
  Users,
  Code,
  ArrowUpRight,
  ShieldCheck,
  Target,
  Clock,
  CheckCircle2,
  Download,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface CreatorRevenueBentoProps {
  gross: number;
  month: number;
  available: number;
  paidOut: number;
  creatorCredits?: any[];
  creatorName?: string;
  userRole?: "admin" | "coach" | "creator" | "student";
  avatarUrl?: string;
  className?: string;
  onDownloadStatement?: () => void;
}

export function CreatorRevenueBento({
  gross,
  month,
  available,
  paidOut,
  creatorCredits = [],
  creatorName = "Creator",
  userRole = "creator",
  avatarUrl = "/assets/vishwajeet-profile.png",
  className = "",
  onDownloadStatement,
}: CreatorRevenueBentoProps) {
  const [currency, setCurrency] = useState<"INR" | "USD" | "EUR">("INR");

  const rate = currency === "INR" ? 1 : currency === "USD" ? 0.0116 : 0.0108;
  const symbol = currency === "INR" ? "₹" : currency === "USD" ? "$" : "€";

  const formatMoney = (val: number) => {
    const c = val * rate;
    return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(c);
  };

  // Calculate genuine revenue streams strictly from actual creatorCredits rows
  const { courseRoyalties, mentorshipEarnings, assetEarnings } = useMemo(() => {
    if (!creatorCredits || creatorCredits.length === 0) {
      return {
        courseRoyalties: gross,
        mentorshipEarnings: 0,
        assetEarnings: 0,
      };
    }
    let coursesSum = 0;
    let mentorSum = 0;
    let assetSum = 0;
    for (const tx of creatorCredits) {
      const amt = Number(tx?.amount_inr || 0);
      const desc = String(tx?.description || "").toLowerCase();
      if (desc.includes("session") || desc.includes("mentor") || desc.includes("coaching")) {
        mentorSum += amt;
      } else if (desc.includes("asset") || desc.includes("template") || desc.includes("project")) {
        assetSum += amt;
      } else {
        coursesSum += amt;
      }
    }
    return {
      courseRoyalties: coursesSum,
      mentorshipEarnings: mentorSum,
      assetEarnings: assetSum,
    };
  }, [creatorCredits, gross]);

  const totalVolume = courseRoyalties + mentorshipEarnings + assetEarnings;
  const coursePct = totalVolume > 0 ? Math.round((courseRoyalties / totalVolume) * 100) : 0;
  const mentorPct = totalVolume > 0 ? Math.round((mentorshipEarnings / totalVolume) * 100) : 0;
  const assetPct = totalVolume > 0 ? Math.max(0, 100 - coursePct - mentorPct) : 0;
  const canWithdraw = available >= 100;

  const roleHeadline =
    userRole === "admin"
      ? "Platform & Partner Revenue Matrix"
      : userRole === "coach"
        ? "Coach Mentorship & Sessions Ledger"
        : "Creator Revenue & Royalties Ledger";

  const roleSubtitle =
    userRole === "admin"
      ? "Real-time partner settlements, course sales, coaching sessions, and Razorpay payouts."
      : userRole === "coach"
        ? "Live 1-on-1 coaching session earnings settled via Razorpay UPI & Bank Transfer."
        : "Live course enrollments and digital asset earnings settled via Razorpay UPI & IMPS.";

  return (
    <div
      className={cn(
        "rounded-3xl border border-[#DDE8DC]/20 bg-gradient-to-br from-[#0F2417] via-[#122D1C] to-[#0A170F] text-[#FFFCF8] p-4 sm:p-7 shadow-2xl relative overflow-hidden font-sans",
        className
      )}
    >
      {/* Background Ambient Glow in Learnify Signature Palette */}
      <div className="absolute -top-32 -left-32 w-80 h-80 bg-[#347A3D]/25 rounded-full blur-[110px] pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-80 h-80 bg-[#FF8A45]/15 rounded-full blur-[110px] pointer-events-none" />

      {/* Top Header */}
      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#245F30] to-[#347A3D] border border-[#DDE8DC]/20 flex items-center justify-center shadow-lg">
              <Sparkles className="h-4 w-4 text-[#FF8A45]" />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold font-display tracking-tight text-white">
              {roleHeadline}
            </h2>
            <Badge className="bg-[#347A3D]/30 border border-[#347A3D]/60 text-[#B8F2C0] text-[10px] uppercase tracking-wider">
              {userRole} View
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-[#DDE8DC]/75 mt-1 max-w-2xl">
            {roleSubtitle}
          </p>
        </div>

        {/* Currency, Export & Identity */}
        <div className="flex flex-wrap items-center gap-2.5">
          {onDownloadStatement && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={onDownloadStatement}
              className="h-8 text-xs border-[#347A3D]/60 bg-[#347A3D]/25 hover:bg-[#347A3D]/45 text-white gap-1.5"
            >
              <Download className="h-3.5 w-3.5 text-[#FF8A45]" />
              Download Statement
            </Button>
          )}
          <div className="flex items-center p-1 rounded-xl bg-black/25 border border-white/10">
            {(["INR", "USD", "EUR"] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCurrency(c)}
                className={cn(
                  "px-2.5 py-1 text-xs font-mono font-medium rounded-lg transition-all cursor-pointer",
                  currency === c ? "bg-[#347A3D] text-white font-bold shadow-xs" : "text-zinc-300 hover:text-white"
                )}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-black/25 border border-white/10">
            <div className="w-6 h-6 rounded-full bg-[#347A3D]/40 border border-[#FF8A45]/60 flex items-center justify-center text-[10px] font-bold text-white shrink-0">
              {(creatorName || "C").charAt(0).toUpperCase()}
            </div>
            <span className="text-xs font-medium text-zinc-100 truncate max-w-[140px]">{creatorName}</span>
            <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
          </div>
        </div>
      </div>

      {/* Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mt-6 relative z-10">
        {/* Stream Breakdown (7 cols) */}
        <div className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#0A1910]/80 p-5 sm:p-6 backdrop-blur-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold tracking-wider uppercase text-[#DDE8DC]/75 flex items-center gap-1.5">
                <BookOpen className="h-3.5 w-3.5 text-[#FF8A45]" />
                Revenue Streams Breakdown
              </span>
              <span className="text-xs font-mono text-emerald-300 font-semibold flex items-center gap-1">
                {creatorCredits.length > 0 ? `${creatorCredits.length} verified credit${creatorCredits.length === 1 ? "" : "s"}` : "No credits yet"}
              </span>
            </div>

            <div className="mt-4 flex items-baseline gap-3">
              <span className="text-3xl sm:text-4xl font-extralight font-display text-white">
                {formatMoney(gross)}
              </span>
              <span className="text-xs text-[#DDE8DC]/70 font-medium">Total Credited Earnings</span>
            </div>

            {/* Visual Stream Bar */}
            <div className="mt-5 h-3 w-full rounded-full bg-white/5 overflow-hidden flex p-0.5 gap-1">
              {totalVolume > 0 ? (
                <>
                  {coursePct > 0 && <div style={{ width: `${coursePct}%` }} className="h-full rounded-full bg-[#347A3D]" title={`Course Sales ${coursePct}%`} />}
                  {mentorPct > 0 && <div style={{ width: `${mentorPct}%` }} className="h-full rounded-full bg-[#FF8A45]" title={`Mentorship ${mentorPct}%`} />}
                  {assetPct > 0 && <div style={{ width: `${assetPct}%` }} className="h-full rounded-full bg-emerald-400" title={`Assets ${assetPct}%`} />}
                </>
              ) : (
                <div className="h-full w-full rounded-full bg-white/10" />
              )}
            </div>

            {/* Role-filtered Channels List */}
            <div className="mt-5 space-y-3">
              {(userRole === "admin" || userRole === "creator") && (
                <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-[#347A3D]/25 border border-[#347A3D]/40 flex items-center justify-center text-emerald-300">
                      <BookOpen className="h-4 w-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-white">Course Royalties (70%–80% share)</h4>
                      <p className="text-[10px] text-zinc-400">Verified paid enrollments</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-bold font-mono text-white">{formatMoney(courseRoyalties)}</span>
                    <p className="text-[10px] text-emerald-300 font-mono">{coursePct}%</p>
                  </div>
                </div>
              )}

              {(userRole === "admin" || userRole === "coach") && (
                <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-[#FF8A45]/20 border border-[#FF8A45]/40 flex items-center justify-center text-[#FF8A45]">
                      <Users className="h-4 w-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-white">1-on-1 Coaching Sessions</h4>
                      <p className="text-[10px] text-zinc-400">Completed mentorship sessions</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-bold font-mono text-white">{formatMoney(mentorshipEarnings)}</span>
                    <p className="text-[10px] text-[#FF8A45] font-mono">{mentorPct}%</p>
                  </div>
                </div>
              )}

              {(userRole === "admin" || userRole === "creator") && (
                <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-300">
                      <Code className="h-4 w-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-white">Project Templates &amp; Assets</h4>
                      <p className="text-[10px] text-zinc-400">Digital code kits &amp; resources</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-bold font-mono text-white">{formatMoney(assetEarnings)}</span>
                    <p className="text-[10px] text-emerald-300 font-mono">{assetPct}%</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-xs text-zinc-300">
            <span className="flex items-center gap-1.5 text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Razorpay Bank &amp; UPI Settlement Ready
            </span>
            <span className="font-mono text-[#FF8A45]">IMPS / NEFT / UPI</span>
          </div>
        </div>

        {/* Live Balances & Withdrawal Summary (5 cols — 100% real data, zero fake targets) */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="rounded-2xl border border-white/10 bg-[#0A1910]/80 p-5 backdrop-blur-xl">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold tracking-wider uppercase text-[#DDE8DC]/75 flex items-center gap-1.5">
                <Wallet className="h-3.5 w-3.5 text-emerald-400" />
                Available for Withdrawal
              </span>
              <Badge variant="outline" className="text-[10px] border-emerald-400/40 text-emerald-300">
                Real Balance
              </Badge>
            </div>
            <div className="mt-2.5 text-3xl font-light font-display text-white">
              {formatMoney(available)}
            </div>
            <p className="text-[11px] text-zinc-400 mt-1">
              Total Earned {formatMoney(gross)} minus Paid Out {formatMoney(paidOut)}
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0A1910]/80 p-5 backdrop-blur-xl">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold tracking-wider uppercase text-[#DDE8DC]/75 flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[#FF8A45]" />
                This Month Earned
              </span>
              <span className="text-[#FF8A45] font-mono text-xs font-semibold">Live</span>
            </div>
            <div className="mt-2.5 text-2xl font-light font-display text-white">
              {formatMoney(month)}
            </div>
            <p className="text-[11px] text-zinc-400 mt-1">
              Settled payouts completed: {formatMoney(paidOut)}
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0A1910]/80 p-4 backdrop-blur-xl flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#347A3D]/25 flex items-center justify-center text-emerald-300 shrink-0">
                <CheckCircle2 className="h-4 w-4" />
              </div>
              <div>
                <h4 className="text-xs font-semibold text-white">Payout Clearing SLA</h4>
                <p className="text-[10px] text-zinc-400">Razorpay Payouts: Instant UPI / IMPS (Min ₹100)</p>
              </div>
            </div>
            <Badge
              variant="outline"
              className={cn(
                "text-[10px]",
                canWithdraw
                  ? "border-emerald-500/30 text-emerald-300 bg-emerald-500/10"
                  : "border-[#FF8A45]/40 text-[#FF8A45] bg-[#FF8A45]/10",
              )}
            >
              {canWithdraw ? "Ready to Withdraw" : `₹${Math.max(1, Math.ceil(100 - available))} more to withdraw`}
            </Badge>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CreatorRevenueBento;
