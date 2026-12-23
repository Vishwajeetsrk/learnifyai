import React from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  Sparkles,
  Target,
  BookOpen,
  Briefcase,
  FileText,
  Video,
  Share2,
  Compass,
  ArrowRight,
  CheckCircle2,
  Zap,
  ShieldCheck,
  AlertTriangle,
  Info,
  Coins,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { getCanonicalCareerOverview } from "@/lib/career-os.functions";
import { MENTORS } from "@/components/coaches/mentorData";

interface CareerOsOverviewProps {
  userName?: string;
  onSelectTab: (tabId: string) => void;
  targetRole?: string;
}

export function CareerOsOverview({
  userName,
  onSelectTab,
  targetRole: fallbackTargetRole,
}: CareerOsOverviewProps) {
  const fetchOverview = useServerFn(getCanonicalCareerOverview);

  const { data: overview, isLoading } = useQuery({
    queryKey: ["canonical-career-overview"],
    queryFn: () => fetchOverview({}),
    staleTime: 30_000,
  });

  const metrics = overview?.metrics;
  const nextAction = overview?.nextAction;
  const displayName = overview?.user?.fullName || userName || "Learner";
  const targetRole = overview?.user?.targetRole || fallbackTargetRole || null;

  const readinessScore = metrics?.readinessScore ?? null;
  const atsScore = metrics?.latestAtsScore ?? null;
  const mentorsCount = metrics?.activeMentorsCount ?? MENTORS.length;
  const openJobsCount = metrics?.openJobsCount ?? 0;
  const confirmedSkillsCount = metrics?.confirmedSkillsCount ?? 0;

  const OS_PILLARS = [
    {
      id: "agents",
      title: "AI Career Copilot",
      tagline: `${mentorsCount} Configured AI Mentors`,
      description: "Conversational mentor sessions with persistent history, roadmaps, and code execution.",
      icon: Sparkles,
      color: "text-[#1D4ED8] dark:text-[#38BDF8]",
      bg: "bg-[#1D4ED8]/10",
      border: "border-[#1D4ED8]/20",
      badge: `${mentorsCount} Mentors`,
      actionText: "Open Messenger",
    },
    {
      id: "skillgap",
      title: "Skill Gap Analysis",
      tagline: "Evidence-Based Matrix",
      description: "Confirm your real skills, review AI-detected skills, and measure gaps against a target role.",
      icon: Target,
      color: "text-[#00A6FB] dark:text-[#38BDF8]",
      bg: "bg-[#00A6FB]/10",
      border: "border-[#00A6FB]/20",
      badge: readinessScore !== null ? `${readinessScore}% Readiness` : "Needs Skills",
      actionText: "Review Gaps",
    },
    {
      id: "guides",
      title: "Career Roadmaps",
      tagline: "Personalized Milestone Plans",
      description: "Structured roadmaps generated from your actual confirmed skills, target role, and timeline.",
      icon: BookOpen,
      color: "text-indigo-600 dark:text-indigo-400",
      bg: "bg-indigo-500/10",
      border: "border-indigo-500/20",
      badge: metrics?.roadmapsCount ? `${metrics.roadmapsCount} Saved` : "Create Plan",
      actionText: "Open Roadmaps",
    },
    {
      id: "job-board",
      title: "Jobs & Opportunities",
      tagline: "Skill-Matched Listings",
      description: "Browse curated job records matched strictly against your confirmed profile and skills.",
      icon: Briefcase,
      color: "text-amber-600 dark:text-amber-400",
      bg: "bg-amber-500/10",
      border: "border-amber-500/20",
      badge: openJobsCount > 0 ? `${openJobsCount} Listed` : "Sync Feed",
      actionText: "Browse Jobs",
    },
    {
      id: "resume",
      title: "Resume Builder",
      tagline: "Canonical Document Studio",
      description: "Maintain one canonical versioned resume with diff-reviewed AI edits and PDF/DOCX export.",
      icon: FileText,
      color: "text-blue-600 dark:text-blue-400",
      bg: "bg-blue-500/10",
      border: "border-blue-500/20",
      badge: atsScore !== null ? `ATS ${atsScore}/100` : "No Scan Yet",
      actionText: "Edit Resume",
    },
    {
      id: "interview",
      title: "Mock Interview Studio",
      tagline: "Rubric-Scored Practice",
      description: "Verified camera/mic checks with structured technical and behavioral scoring rubrics.",
      icon: Video,
      color: "text-violet-600 dark:text-violet-400",
      bg: "bg-violet-500/10",
      border: "border-violet-500/20",
      badge: metrics?.completedInterviews ? `${metrics.completedInterviews} Completed` : "Practice Ready",
      actionText: "Start Practice",
    },
    {
      id: "linkedin",
      title: "LinkedIn Optimizer",
      tagline: "Profile & Draft Studio",
      description: "Optimize profile copy and manage draft posts safely with explicit approval controls.",
      icon: Share2,
      color: "text-sky-600 dark:text-sky-400",
      bg: "bg-sky-500/10",
      border: "border-sky-500/20",
      badge: "OAuth / Drafts",
      actionText: "Optimize Profile",
    },
    {
      id: "coaching",
      title: "1:1 Human Coaching",
      tagline: "Verified Mentors & Availability",
      description: "Book dedicated coaching sessions with verified availability and Razorpay receipts.",
      icon: Compass,
      color: "text-rose-600 dark:text-rose-400",
      bg: "bg-rose-500/10",
      border: "border-rose-500/20",
      badge: "Razorpay Verified",
      actionText: "Book Session",
    },
  ];

  return (
    <div className="space-y-6 sm:space-y-8 pt-2 pb-12">
      {/* Credit Threshold Notice Banner */}
      {metrics && metrics.creditWarningLevel !== "none" && (
        <div
          className={cn(
            "p-3.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs",
            metrics.creditWarningLevel === "exhausted"
              ? "bg-red-500/10 border-red-500/30 text-red-700 dark:text-red-300"
              : "bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-300",
          )}
        >
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              {metrics.creditWarningLevel === "exhausted"
                ? "Your AI credits are used up (0 remaining)."
                : `${metrics.creditsAvailable.toLocaleString("en-IN")} AI credits remaining (${metrics.creditUsagePercent}% of monthly allowance used).`}
            </span>
          </div>
          <Button size="sm" variant="outline" className="h-7 text-xs shrink-0" onClick={() => onSelectTab("coaching")}>
            View Plans &amp; Credits
          </Button>
        </div>
      )}

      {/* 1. Hero Next Best Action Card (Calculated from Real User State) */}
      <div className="rounded-3xl border border-[#1D4ED8]/30 bg-gradient-to-br from-[#0A1128] via-[#10234d] to-[#0A1128] p-5 sm:p-7 text-white shadow-xl relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(0,166,251,0.18),transparent_70%)] pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-[#00A6FB]/15 text-[#7dd3fc] border border-[#00A6FB]/30">
              <Sparkles className="w-3.5 h-3.5 text-[#00A6FB]" />
              <span>Career OS · {displayName}</span>
            </div>
            <h2 className="text-xl sm:text-2xl lg:text-3xl font-display font-bold tracking-tight text-white">
              {isLoading
                ? "Loading your Career OS profile..."
                : nextAction?.title || "Set up your Canonical Career Profile"}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {targetRole ? (
                <>
                  Target Role: <strong className="text-[#38BDF8]">{targetRole}</strong> ·{" "}
                </>
              ) : null}
              {nextAction?.description ||
                "Upload your resume and confirm your skills to unlock real ATS scores, skill readiness, and role matching."}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <Button
              onClick={() => onSelectTab(nextAction?.tabId || "resume")}
              className="h-11 sm:h-12 px-6 rounded-2xl bg-[#1D4ED8] hover:bg-[#1e40af] text-white font-bold text-sm shadow-lg shadow-blue-950/50 cursor-pointer flex items-center justify-center gap-2"
            >
              <ArrowRight className="w-4 h-4" />
              <span>{nextAction?.ctaLabel || "Get Started"}</span>
            </Button>
            <Button
              variant="outline"
              onClick={() => onSelectTab("agents")}
              className="h-11 sm:h-12 px-5 rounded-2xl border-white/20 bg-white/5 hover:bg-white/15 text-white font-semibold text-sm cursor-pointer flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4 text-[#00A6FB]" />
              <span>Ask AI Mentor</span>
            </Button>
          </div>
        </div>
      </div>

      {/* 2. Honest Metric Overview Strip (Zero Fake Numbers) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div
          onClick={() => onSelectTab("skillgap")}
          className="p-4 rounded-2xl border border-border/80 bg-card hover:border-primary/40 transition-all cursor-pointer shadow-2xs group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
              Skill Readiness
            </span>
            <Target className="w-4 h-4 text-primary group-hover:scale-110 transition-transform" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-foreground mt-2">
            {isLoading ? "—" : readinessScore !== null ? `${readinessScore}%` : "No data yet"}
          </div>
          <p className="text-[11px] text-muted-foreground mt-1 flex items-center gap-1">
            {readinessScore !== null ? (
              <>
                <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0" />
                <span className="truncate">{confirmedSkillsCount} confirmed skill(s)</span>
              </>
            ) : (
              <>
                <Info className="w-3 h-3 text-primary shrink-0" />
                <span className="truncate">Confirm skills to calculate</span>
              </>
            )}
          </p>
        </div>

        <div
          onClick={() => onSelectTab("ats")}
          className="p-4 rounded-2xl border border-border/80 bg-card hover:border-primary/40 transition-all cursor-pointer shadow-2xs group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
              Latest ATS Scan
            </span>
            <FileText className="w-4 h-4 text-indigo-600 group-hover:scale-110 transition-transform" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-foreground mt-2">
            {isLoading ? "—" : atsScore !== null ? `${atsScore}/100` : "Not scanned"}
          </div>
          <p className="text-[11px] text-muted-foreground mt-1 flex items-center gap-1">
            <ShieldCheck className="w-3 h-3 text-indigo-500 shrink-0" />
            <span className="truncate">
              {atsScore !== null
                ? `Grade ${metrics?.latestAtsGrade || "Analyzed"}`
                : "Upload resume to scan"}
            </span>
          </p>
        </div>

        <div
          onClick={() => onSelectTab("agents")}
          className="p-4 rounded-2xl border border-border/80 bg-card hover:border-primary/40 transition-all cursor-pointer shadow-2xs group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
              AI Mentors &amp; Credits
            </span>
            <Coins className="w-4 h-4 text-[#00A6FB] group-hover:scale-110 transition-transform" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-foreground mt-2">
            {isLoading ? "—" : `${mentorsCount} Roles`}
          </div>
          <p className="text-[11px] text-muted-foreground mt-1 flex items-center gap-1">
            <Zap className="w-3 h-3 text-[#00A6FB] shrink-0" />
            <span className="truncate">
              {metrics ? `${metrics.creditsAvailable.toLocaleString("en-IN")} AI credits left` : "Checking ledger..."}
            </span>
          </p>
        </div>

        <div
          onClick={() => onSelectTab("job-board")}
          className="p-4 rounded-2xl border border-border/80 bg-card hover:border-primary/40 transition-all cursor-pointer shadow-2xs group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
              Jobs Directory
            </span>
            <Briefcase className="w-4 h-4 text-amber-600 group-hover:scale-110 transition-transform" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-foreground mt-2">
            {isLoading ? "—" : openJobsCount > 0 ? `${openJobsCount} Open` : "Curated Feed"}
          </div>
          <p className="text-[11px] text-muted-foreground mt-1 flex items-center gap-1">
            <Info className="w-3 h-3 text-amber-500 shrink-0" />
            <span className="truncate">
              {confirmedSkillsCount > 0 ? "Ready for skill matching" : "Add skills to match"}
            </span>
          </p>
        </div>
      </div>

      {/* Transparency / Provenance Explainer */}
      {metrics?.readinessComponents && (
        <div className="p-3.5 rounded-2xl border bg-muted/30 text-xs text-muted-foreground flex items-start gap-2.5">
          <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold text-foreground">How Readiness ({readinessScore}%) is calculated: </span>
            {metrics.readinessFormula} (Skills {metrics.readinessComponents.skillComponent}/50 · ATS{" "}
            {metrics.readinessComponents.atsComponent}/20 · Roadmap {metrics.readinessComponents.roadmapComponent}/15 · Proof{" "}
            {metrics.readinessComponents.evidenceComponent}/15)
          </div>
        </div>
      )}

      {/* 3. Career OS Core Pillars Grid */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg sm:text-xl font-display font-bold text-foreground">
              Career OS Subsystems
            </h3>
            <p className="text-xs text-muted-foreground">
              All modules read from your canonical Career Profile — no re-entering information.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {OS_PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <Card
                key={pillar.id}
                onClick={() => onSelectTab(pillar.id)}
                className="p-5 rounded-2xl border border-border/80 bg-card hover:border-primary/50 hover:shadow-lg hover:-translate-y-0.5 transition-all cursor-pointer flex flex-col justify-between group"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className={cn("p-2.5 rounded-xl border flex items-center justify-center shrink-0", pillar.bg, pillar.border, pillar.color)}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <Badge variant="outline" className={cn("text-[10px] font-semibold py-0.5 px-2", pillar.border, pillar.color)}>
                      {pillar.badge}
                    </Badge>
                  </div>

                  <div>
                    <h4 className="font-bold text-base text-foreground group-hover:text-primary transition-colors">
                      {pillar.title}
                    </h4>
                    <p className="text-[11px] font-medium text-muted-foreground mt-0.5">
                      {pillar.tagline}
                    </p>
                  </div>

                  <p className="text-xs text-muted-foreground/90 line-clamp-2 leading-relaxed">
                    {pillar.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-border/40 flex items-center justify-between text-xs font-semibold text-primary">
                  <span>{pillar.actionText}</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
