import React, { useState, useEffect, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  Flame,
  CheckCircle2,
  Sparkles,
  Trophy,
  Zap,
  Calendar,
  Lock,
  ChevronRight,
  TrendingUp,
} from "lucide-react";
import confetti from "canvas-confetti";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { claimDailyStreak, getDailyStreakStatus } from "@/lib/gamification.functions";

export interface DailyStreakCheckInProps {
  currentStreak: number;
  highestStreak?: number;
  xp?: number;
  onCheckInSuccess?: (newStreak: number, newXp: number) => void;
  className?: string;
  variant?: "card" | "banner" | "compact";
}

// Days of the week labels
const DAYS_OF_WEEK = ["M", "T", "W", "T", "F", "S", "S"];

// Native Web Audio chime for celebratory feedback
function playChime() {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc1.type = "sine";
    osc2.type = "triangle";

    osc1.frequency.setValueAtTime(523.25, now); // C5
    osc1.frequency.exponentialRampToValueAtTime(659.25, now + 0.1); // E5
    osc1.frequency.exponentialRampToValueAtTime(783.99, now + 0.25); // G5

    osc2.frequency.setValueAtTime(261.63, now); // C4
    osc2.frequency.exponentialRampToValueAtTime(392.0, now + 0.2); // G4

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.6);
    osc2.stop(now + 0.6);
  } catch {
    // Audio context may be restricted by autoplay policy
  }
}

export function DailyStreakCheckIn({
  currentStreak = 1,
  highestStreak = 1,
  xp = 0,
  onCheckInSuccess,
  className = "",
  variant = "card",
}: DailyStreakCheckInProps) {
  const [hasCheckedIn, setHasCheckedIn] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [streakCount, setStreakCount] = useState<number>(currentStreak);
  const [bestStreak, setBestStreak] = useState<number>(highestStreak);
  const [localXp, setLocalXp] = useState<number>(xp);
  const [weekCheckIns, setWeekCheckIns] = useState<string[]>([]);
  const [flamePulsing, setFlamePulsing] = useState<boolean>(false);

  const qc = useQueryClient();
  const claimStreakFn = useServerFn(claimDailyStreak);
  const getStatusFn = useServerFn(getDailyStreakStatus);

  const userTimezone = useMemo(
    () =>
      typeof Intl !== "undefined"
        ? Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata"
        : "Asia/Kolkata",
    [],
  );

  const todayStr = useMemo(() => {
    try {
      return new Intl.DateTimeFormat("en-CA", {
        timeZone: userTimezone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(new Date());
    } catch {
      return new Date().toISOString().slice(0, 10);
    }
  }, [userTimezone]);

  const todayKey = useMemo(() => `learnify_checkin_${todayStr}`, [todayStr]);

  // Compute Monday..Sunday YYYY-MM-DD dates in the user's local timezone
  const weekDates = useMemo(() => {
    const baseMs = Date.parse(`${todayStr}T00:00:00Z`);
    const dow = new Date(baseMs).getUTCDay(); // 0=Sun..6=Sat
    const mondayOffset = dow === 0 ? 6 : dow - 1;
    return Array.from({ length: 7 }, (_, i) =>
      new Date(baseMs + (i - mondayOffset) * 86400000).toISOString().slice(0, 10),
    );
  }, [todayStr]);

  const todayDayIndex = useMemo(() => {
    const idx = weekDates.indexOf(todayStr);
    return idx >= 0 ? idx : 0;
  }, [weekDates, todayStr]);

  useEffect(() => {
    setStreakCount(currentStreak);
  }, [currentStreak]);

  useEffect(() => {
    setBestStreak(highestStreak);
  }, [highestStreak]);

  useEffect(() => {
    setLocalXp(xp);
  }, [xp]);

  useEffect(() => {
    if (localStorage.getItem(todayKey) === "true") {
      setHasCheckedIn(true);
    }

    // Server-verified check-in status (source of truth across tabs/devices)
    getStatusFn({ data: { timezone: userTimezone, clientDate: todayStr } })
      .then((status) => {
        const checked = Boolean(status?.hasCheckedInToday);
        setHasCheckedIn(checked);
        if (checked) {
          localStorage.setItem(todayKey, "true");
        } else {
          localStorage.removeItem(todayKey);
        }
        if (typeof status?.currentStreak === "number") {
          setStreakCount(status.currentStreak);
        }
        if (typeof status?.highestStreak === "number") {
          setBestStreak(status.highestStreak);
        }
        if (typeof status?.xp === "number") {
          setLocalXp(status.xp);
        }
        if (Array.isArray(status?.weekCheckIns)) {
          setWeekCheckIns(status.weekCheckIns);
        }
      })
      .catch(() => {
        // Fallback gracefully to local state
      });
  }, [getStatusFn, todayKey, todayStr, userTimezone]);

  const handleClaim = useCallback(async () => {
    if (hasCheckedIn || isSubmitting) return;

    setIsSubmitting(true);
    setFlamePulsing(true);
    playChime();

    try {
      const res = await claimStreakFn({ data: { timezone: userTimezone, clientDate: todayStr } });

      if (res && res.success) {
        confetti({
          particleCount: 85,
          spread: 80,
          origin: { y: 0.65 },
          colors: ["#1D4ED8", "#1E40AF", "#FF8A45", "#FBBF24", "#10B981"],
        });

        localStorage.setItem(todayKey, "true");
        setHasCheckedIn(true);
        setStreakCount(res.streak);
        setBestStreak((prev) => Math.max(prev, res.highestStreak ?? res.streak));
        setLocalXp(res.xp);
        setWeekCheckIns((prev) => (prev.includes(todayStr) ? prev : [...prev, todayStr]));

        // Refresh global profile/dashboard/leaderboard/streak queries immediately
        qc.invalidateQueries({ queryKey: ["my-profile-dash"] });
        qc.invalidateQueries({ queryKey: ["my-weekly-activity"] });
        qc.invalidateQueries({ queryKey: ["user-profile"] });
        qc.invalidateQueries({ queryKey: ["profile"] });
        qc.invalidateQueries({ queryKey: ["leaderboard"] });
        qc.invalidateQueries({ queryKey: ["xp-log"] });

        if (res.alreadyClaimed) {
          toast.info("Streak already active for today! Come back tomorrow.");
        } else if (res.isMilestone) {
          toast.success(`🎉 Milestone Reached: ${res.streak}-Day Streak!`, {
            description: `+${res.awardedXp} XP awarded (including +${res.milestoneBonus} milestone bonus)!`,
          });
        } else {
          toast.success(`🔥 Day ${res.streak} Streak Maintained!`, {
            description: `+${res.awardedXp} XP awarded. Come back tomorrow to continue your streak!`,
          });
        }

        onCheckInSuccess?.(res.streak, res.xp);
      } else {
        toast.error("Could not record check-in. Please try again.");
      }
    } catch {
      toast.error("Could not record check-in. Please try again.");
    } finally {
      setIsSubmitting(false);
      setTimeout(() => setFlamePulsing(false), 1200);
    }
  }, [hasCheckedIn, isSubmitting, claimStreakFn, todayKey, todayStr, userTimezone, qc, onCheckInSuccess]);

  // Next streak milestone calculation + exact bonus XP
  const { nextMilestone, nextMilestoneBonus } = useMemo(() => {
    if (streakCount < 7) return { nextMilestone: 7, nextMilestoneBonus: 50 };
    if (streakCount < 14) return { nextMilestone: 14, nextMilestoneBonus: 100 };
    if (streakCount < 30) return { nextMilestone: 30, nextMilestoneBonus: 250 };
    if (streakCount < 60) return { nextMilestone: 60, nextMilestoneBonus: 500 };
    if (streakCount < 100) return { nextMilestone: 100, nextMilestoneBonus: 1000 };
    return { nextMilestone: streakCount + 7, nextMilestoneBonus: 100 };
  }, [streakCount]);

  const milestoneProgress = Math.min(100, Math.round((streakCount / nextMilestone) * 100));

  // Compact Variant (for topbar or slim widgets)
  if (variant === "compact") {
    return (
      <div
        className={cn(
          "flex items-center justify-between p-3 rounded-2xl border bg-card/80 backdrop-blur-md shadow-sm transition",
          className
        )}
      >
        <div className="flex items-center gap-3">
          <div className="relative w-10 h-10 shrink-0 rounded-xl bg-gradient-to-br from-orange-500/20 via-red-500/15 to-amber-500/10 border border-orange-500/30 flex items-center justify-center">
            <Flame
              className={cn(
                "h-5 w-5 text-orange-500 fill-orange-500 transition-transform duration-300",
                flamePulsing ? "scale-125 text-amber-400" : "animate-pulse"
              )}
            />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-sm text-foreground">{streakCount} Day Streak</span>
              {hasCheckedIn && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />}
            </div>
            <p className="text-[11px] text-muted-foreground">
              {hasCheckedIn ? "Checked in today (+10 XP)" : "Check in to keep streak"}
            </p>
          </div>
        </div>

        <Button
          size="sm"
          disabled={hasCheckedIn || isSubmitting}
          onClick={handleClaim}
          className={cn(
            "h-8 text-xs font-semibold rounded-xl transition",
            hasCheckedIn
              ? "bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 hover:bg-emerald-500/20 cursor-default"
              : "bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white shadow-sm active:scale-95 cursor-pointer"
          )}
        >
          {hasCheckedIn ? "Maintained" : "Check In"}
        </Button>
      </div>
    );
  }

  // Full Interactive Card Variant (Primary for Dashboard)
  return (
    <Card
      className={cn(
        "relative overflow-hidden rounded-3xl border border-border/80 bg-gradient-to-br from-card via-card/95 to-background shadow-card p-5 sm:p-6 transition-all duration-300",
        className
      )}
    >
      {/* Dynamic ambient fire glow in background */}
      <div
        className={cn(
          "pointer-events-none absolute -top-16 -right-16 h-52 w-52 rounded-full transition-opacity duration-700 blur-3xl",
          hasCheckedIn
            ? "bg-gradient-to-br from-emerald-500/15 via-teal-500/10 to-transparent opacity-70"
            : "bg-gradient-to-br from-orange-500/20 via-red-500/15 to-transparent opacity-80"
        )}
      />

      <div className="relative z-10 flex flex-col gap-4">
        {/* Header: Title & Status Badge */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h3 className="font-display font-bold text-sm sm:text-base text-foreground tracking-tight whitespace-nowrap">
              Daily Streak Check-In
            </h3>
          </div>

          {hasCheckedIn ? (
            <Badge className="bg-[#1D4ED8]/15 text-[#1D4ED8] dark:text-[#38BDF8] border border-[#1D4ED8]/30 text-[11px] font-semibold py-0.5 px-2.5 whitespace-nowrap shrink-0">
              <CheckCircle2 className="h-3 w-3 mr-1 text-[#00A6FB]" />
              Completed Today
            </Badge>
          ) : (
            <Badge className="bg-[#FF8A45]/15 text-orange-700 dark:text-orange-300 border border-[#FF8A45]/35 text-[11px] font-semibold py-0.5 px-2.5 whitespace-nowrap shrink-0 animate-pulse">
              <Sparkles className="h-3 w-3 mr-1 text-[#FF8A45]" />
              +10 XP Ready
            </Badge>
          )}
        </div>

        {/* ── Centerpiece: Interactive Flame Reactor & Days Ring ── */}
        <div className="flex flex-col sm:flex-row items-center gap-4 p-3.5 sm:p-4 rounded-2xl bg-muted/20 border border-border/60">
          {/* Animated Living Flame Orb */}
          <button
            type="button"
            onClick={!hasCheckedIn ? handleClaim : undefined}
            disabled={hasCheckedIn || isSubmitting}
            title={hasCheckedIn ? "Streak locked for today!" : "Click to check in now"}
            className={cn(
              "group relative shrink-0 w-20 h-20 rounded-2xl flex flex-col items-center justify-center p-2 transition-all duration-300 shadow-sm",
              hasCheckedIn
                ? "bg-gradient-to-b from-[#1D4ED8]/15 via-[#1D4ED8]/5 to-transparent border border-[#1D4ED8]/35 cursor-default"
                : "bg-gradient-to-b from-[#FF8A45]/20 via-orange-500/10 to-amber-500/5 border border-[#FF8A45]/45 cursor-pointer hover:scale-105 active:scale-95"
            )}
          >
            {/* Pulsing Aura Rings */}
            <span
              className={cn(
                "absolute inset-0 rounded-2xl transition-opacity",
                hasCheckedIn
                  ? "bg-[#1D4ED8]/10 opacity-50"
                  : "bg-[#FF8A45]/15 group-hover:opacity-100 opacity-60 animate-pulse"
              )}
            />

            {/* Flame Icon with Dynamic Multi-layer SVG */}
            <div className="relative z-10 flex flex-col items-center">
              <Flame
                className={cn(
                  "h-8 w-8 transition-all duration-300 drop-shadow-md",
                  hasCheckedIn
                    ? "text-[#1D4ED8] fill-[#1D4ED8]/80 scale-100"
                    : "text-[#FF8A45] fill-[#FF8A45] group-hover:scale-110",
                  flamePulsing && "scale-125 text-amber-400 fill-amber-400"
                )}
              />
              <span className="font-display font-extrabold text-xs mt-1 text-foreground whitespace-nowrap">
                {streakCount} {streakCount === 1 ? "Day" : "Days"}
              </span>
            </div>
          </button>

          {/* Interactive 7-Day Week Calendar */}
          <div className="flex-1 w-full min-w-0 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
              <span className="text-muted-foreground font-medium flex items-center gap-1.5 whitespace-nowrap">
                <Calendar className="h-3.5 w-3.5 text-[#1D4ED8] shrink-0" />
                <span>This Week's Track</span>
              </span>
              <span className="text-[11px] font-mono text-muted-foreground whitespace-nowrap">
                {hasCheckedIn ? "Streak Active" : "Check-in ready"}
              </span>
            </div>

            {/* 7 Days of the Week Bubbles */}
            <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
              {DAYS_OF_WEEK.map((dayLabel, idx) => {
                const dateForDay = weekDates[idx];
                const isPast = idx < todayDayIndex;
                const isToday = idx === todayDayIndex;

                // Use real persisted dates from server when available, falling back cleanly for in-memory preview
                const isMarkedDone =
                  weekCheckIns.includes(dateForDay) ||
                  (isToday && hasCheckedIn) ||
                  (weekCheckIns.length === 0 &&
                    isPast &&
                    todayDayIndex - idx <= (hasCheckedIn ? streakCount - 1 : streakCount));

                return (
                  <div
                    key={idx}
                    className="flex flex-col items-center gap-1"
                    title={`${dayLabel} (${dateForDay}) — ${isToday ? (hasCheckedIn ? "Completed Today" : "Check In Today") : isMarkedDone ? "Completed" : isPast ? "Missed" : "Upcoming"}`}
                  >
                    <div
                      className={cn(
                        "w-full aspect-square rounded-xl flex items-center justify-center text-xs font-bold transition-all duration-200 border",
                        isMarkedDone
                          ? "bg-[#1D4ED8]/15 text-[#1D4ED8] dark:text-[#38BDF8] border-[#1D4ED8]/40 shadow-sm"
                          : isToday
                            ? "bg-[#FF8A45]/20 text-[#FF8A45] border-[#FF8A45]/60 ring-2 ring-[#FF8A45]/30 animate-pulse"
                            : "bg-muted/40 text-muted-foreground/50 border-border/40"
                      )}
                    >
                      {isMarkedDone ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#00A6FB]" />
                      ) : isToday ? (
                        <Flame className="h-3.5 w-3.5 text-[#FF8A45] fill-[#FF8A45]" />
                      ) : (
                        <span className="text-[11px] opacity-40 font-mono">·</span>
                      )}
                    </div>
                    <span
                      className={cn(
                        "text-[10px] font-mono",
                        isToday ? "font-bold text-foreground" : "text-muted-foreground"
                      )}
                    >
                      {dayLabel}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Milestone Progress Bar */}
        <div className="space-y-1.5 pt-1">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-muted-foreground flex items-center gap-1.5 text-[11px]">
              <TrendingUp className="h-3.5 w-3.5 text-[#FF8A45] shrink-0" />
              <span>Next Reward: {nextMilestone}-Day Milestone (+{nextMilestoneBonus} Bonus XP)</span>
            </span>
            <span className="text-[11px] font-mono font-semibold text-foreground whitespace-nowrap shrink-0">
              {streakCount}/{nextMilestone} Days
            </span>
          </div>

          <div className="h-2 w-full bg-muted/60 rounded-full overflow-hidden p-0.5 border border-border/50">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#FF8A45] via-amber-400 to-[#1D4ED8] transition-all duration-700"
              style={{ width: `${milestoneProgress}%` }}
            />
          </div>
        </div>

        {/* Action Button & Best Streak Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border/50">
          <Button
            onClick={handleClaim}
            disabled={hasCheckedIn || isSubmitting}
            size="sm"
            className={cn(
              "rounded-xl font-semibold px-4 h-9 text-xs transition-all duration-300 shadow-sm",
              hasCheckedIn
                ? "bg-[#1D4ED8]/15 text-[#1D4ED8] dark:text-[#38BDF8] border border-[#1D4ED8]/30 hover:bg-[#1D4ED8]/20 cursor-default"
                : "bg-gradient-to-r from-[#FF8A45] via-amber-500 to-orange-600 hover:from-orange-600 hover:to-[#FF8A45] text-white shadow-orange-500/20 active:scale-95 cursor-pointer"
            )}
          >
            {hasCheckedIn ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5 mr-1.5 text-[#00A6FB]" />
                Streak Maintained Today
              </>
            ) : (
              <>
                <Zap className="h-3.5 w-3.5 mr-1.5 fill-current" />
                Claim Daily Check-In (+10 XP)
              </>
            )}
          </Button>

          {(bestStreak > 1 || localXp > 0) && (
            <div className="flex items-center gap-3 text-xs text-muted-foreground font-medium">
              {localXp > 0 && (
                <span className="font-mono text-foreground font-semibold">{localXp.toLocaleString()} XP</span>
              )}
              {bestStreak > 1 && (
                <span className="flex items-center gap-1.5">
                  <Trophy className="h-3.5 w-3.5 text-amber-500" />
                  <span>Best: {bestStreak} Days</span>
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
