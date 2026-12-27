import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  X,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  Check,
  RotateCcw,
  HelpCircle,
  Target,
  Lightbulb,
  Rocket,
  Star,
  Award,
  Users,
  GraduationCap,
  Shield,
  Compass,
  Zap,
  Eye,
  MousePointerClick,
  FolderOpen,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/hooks/use-auth";
import { completeOnboardingStep, getOnboardingProgress } from "@/lib/onboarding.functions";
import { cn } from "@/lib/utils";

// ═══════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════

type TourPlacement = "top" | "bottom" | "left" | "right";

interface TourStep {
  id: string;
  target: string;
  title: string;
  content: string;
  placement?: TourPlacement;
  icon?: LucideIcon;
  action?: "click" | "scroll" | "type" | "hover";
  highlightPadding?: number;
  disableBackdrop?: boolean;
  role?: "student" | "creator" | "admin";
  mandatory?: boolean;
  skippable?: boolean;
}

interface Tour {
  id: string;
  name: string;
  description: string;
  steps: TourStep[];
  role?: "student" | "creator" | "admin";
  category: "onboarding" | "features" | "advanced" | "role";
}

interface Hotspot {
  id: string;
  target: string;
  title: string;
  content: string;
  icon?: LucideIcon;
  color?: string;
  role?: "student" | "creator" | "admin";
  dismissed?: boolean;
}

interface Tooltip {
  id: string;
  target: string;
  content: string;
  placement?: TourPlacement;
  icon?: LucideIcon;
  dismissable?: boolean;
}

interface TourContextValue {
  isActive: boolean;
  currentTour: Tour | null;
  currentStepIndex: number;
  completedTours: string[];
  startTour: (tour: Tour) => void;
  stopTour: () => void;
  nextStep: () => void;
  prevStep: () => void;
  skipStep: () => void;
  completeTour: () => void;
  isTourCompleted: (tourId: string) => boolean;
  showHotspot: (hotspot: Hotspot) => void;
  hideHotspot: () => void;
  showTooltip: (tooltip: Tooltip) => void;
  hideTooltip: () => void;
  activeHotspot: Hotspot | null;
  activeTooltip: Tooltip | null;
  dismissHotspot: (id: string) => void;
  getProgress: () => number;
}

// ═══════════════════════════════════════════════════════════════
// TOUR DEFINITIONS — Role-specific tours
// ═══════════════════════════════════════════════════════════════

// eslint-disable-next-line react-refresh/only-export-components
export const STUDENT_TOUR: Tour = {
  id: "student-onboarding",
  name: "Welcome to Learnify",
  description: "Your learning journey starts here",
  role: "student",
  category: "onboarding",
  steps: [
    {
      id: "dashboard",
      target: '[data-tour="nav-dashboard"]',
      title: "Your Dashboard",
      content:
        "This is your command center. Track progress, view courses, and see achievements — all in one place.",
      icon: Target,
      placement: "right",
    },
    {
      id: "courses",
      target: '[data-tour="nav-courses"]',
      title: "Browse Courses",
      content:
        "Explore hundreds of courses across programming, AI, design, and more. Each course has interactive exercises and AI tutoring.",
      icon: GraduationCap,
      placement: "right",
    },
    {
      id: "ai-chat",
      target: '[data-tour="nav-ai"]',
      title: "AI Assistant",
      content:
        "Get instant help from our AI tutor. Ask questions, get code explanations, or brainstorm ideas — available 24/7.",
      icon: Sparkles,
      placement: "right",
    },
    {
      id: "leaderboard",
      target: '[data-tour="nav-community-hub"]',
      title: "Leaderboard & Community",
      content:
        "Compete on weekly XP leaderboards, post code discussions, and unlock milestone badges.",
      icon: Award,
      placement: "right",
    },
    {
      id: "community",
      target: '[data-tour="nav-career-studio"]',
      title: "Career Studio OS",
      content:
        "Build your canonical career profile, inspect skill gaps, scan resumes, and practice mock interviews.",
      icon: Users,
      placement: "right",
    },
    {
      id: "profile",
      target: '[data-tour="nav-settings"]',
      title: "Account, Privacy & Billing",
      content:
        "Manage profile visibility, cookie preferences, subscriptions, 18% GST invoices, and XP streaks.",
      icon: Star,
      placement: "right",
    },
  ],
};

// eslint-disable-next-line react-refresh/only-export-components
export const CREATOR_TOUR: Tour = {
  id: "creator-onboarding",
  name: "Creator Toolkit",
  description: "Everything you need to create and sell courses",
  role: "creator",
  category: "role",
  steps: [
    {
      id: "creator-dashboard",
      target: '[data-tour="nav-creator"]',
      title: "Creator Hub",
      content: "View your course enrollments, subscribers, comments, and Razorpay earnings at a glance.",
      icon: Target,
      placement: "right",
    },
    {
      id: "courses-manage",
      target: '[data-tour="nav-studio"]',
      title: "Creator Studio & Google Drive",
      content:
        "Build courses, sync isolated Learnify AI Courses Drive folders, upload HD lessons, and publish MCQs.",
      icon: GraduationCap,
      placement: "right",
    },
    {
      id: "coaching",
      target: '[data-tour="nav-coaching"]',
      title: "Coaching Console",
      content: "Offer 1-on-1 coaching sessions, build client learning roadmaps, and set Meet/Zoom availability.",
      icon: Compass,
      placement: "right",
    },
    {
      id: "earnings",
      target: '[data-tour="nav-wallet"]',
      title: "Earnings & Payout Wallet",
      content: "Track course/coaching commissions (70%–80% split) and manage verified bank/UPI payouts.",
      icon: Zap,
      placement: "right",
    },
  ],
};

// eslint-disable-next-line react-refresh/only-export-components
export const ADMIN_TOUR: Tour = {
  id: "admin-onboarding",
  name: "Admin Command Center",
  description: "Manage the entire platform",
  role: "admin",
  category: "role",
  steps: [
    {
      id: "admin-overview",
      target: '[data-tour="nav-admin"]',
      title: "Admin Dashboard & Health",
      content:
        "Monitor AI Gateway health, Razorpay webhooks, Creator Drive access control, and platform telemetry.",
      icon: Shield,
      placement: "right",
    },
    {
      id: "content-manager",
      target: '[data-tour="nav-admin"]',
      title: "Content Manager",
      content:
        "Edit pricing plans, FAQs, legal docs, certificate templates, navigation menus, blog posts, and demos in one place.",
      icon: Eye,
      placement: "right",
    },
    {
      id: "wcms",
      target: '[data-tour="nav-admin"]',
      title: "Certificates & Invoices",
      content:
        "Customize 6 Guilloche certificate editions, inspect GST invoices (SAC 998431), and approve user reviews.",
      icon: Rocket,
      placement: "right",
    },
  ],
};

// eslint-disable-next-line react-refresh/only-export-components
export const FEATURES_TOUR: Tour = {
  id: "features-tour",
  name: "Platform Features",
  description: "Discover what you can do",
  category: "features",
  steps: [
    {
      id: "playground",
      target: '[data-tour="nav-projects"]',
      title: "Template Mastery & Projects",
      content:
        "Explore interactive full-stack websites, preview live builds, and practice real architectures.",
      icon: Rocket,
      placement: "right",
    },
    {
      id: "ai-tools",
      target: '[data-tour="nav-ai-tools"]',
      title: "AI Tools",
      content:
        "Explainers, AI debugging, code review, interview prep, and learning path tools metered transparently.",
      icon: Sparkles,
      placement: "right",
    },
    {
      id: "certificates",
      target: '[data-tour="nav-certificates"]',
      title: "Certificates",
      content:
        "Earn QR-verified credentials upon >= 70% assessment mastery and share straight to LinkedIn.",
      icon: Award,
      placement: "right",
    },
    {
      id: "achievements",
      target: '[data-tour="nav-dashboard"]',
      title: "Streaks & Daily XP",
      content: "Keep your 7-day learning streak active and climb from Bronze to Diamond.",
      icon: Star,
      placement: "right",
    },
  ],
};

// eslint-disable-next-line react-refresh/only-export-components
export const AI_TOOLS_TOUR: Tour = {
  id: "ai-tools-tour",
  name: "AI Tools",
  description: "Master AI-powered learning tools",
  category: "features",
  steps: [
    {
      id: "ai-tutor",
      target: '[data-tour="nav-ai"]',
      title: "AI Tutor",
      content:
        "Ask questions, get code explanations, generate notes, and practice interactively — backed by atomic credits.",
      icon: Sparkles,
      placement: "right",
    },
    {
      id: "resume-builder",
      target: '[data-tour="nav-career-studio"]',
      title: "Resume Builder & ATS",
      content:
        "Build ATS-friendly resumes and analyze keyword alignment inside Career Studio.",
      icon: Rocket,
      placement: "right",
    },
    {
      id: "mock-interview",
      target: '[data-tour="nav-coaching"]',
      title: "AI Mentors & Mock Interviews",
      content:
        "Practice realistic STAR technical & behavioral interviews with mentor feedback and scoring.",
      icon: Star,
      placement: "right",
    },
    {
      id: "portfolio-builder",
      target: '[data-tour="nav-projects"]',
      title: "Portfolio & Template Showcase",
      content:
        "Ship clean production websites and showcase your projects across Learnify AI.",
      icon: FolderOpen,
      placement: "right",
    },
  ],
};

// eslint-disable-next-line react-refresh/only-export-components
export const CERTIFICATES_TOUR: Tour = {
  id: "certificates-tour",
  name: "Certificates",
  description: "Earn and share verified credentials",
  category: "features",
  steps: [
    {
      id: "cert-generate",
      target: '[data-tour="nav-certificates"]',
      title: "Earn Certificates",
      content:
        "Complete courses and pass assessments to earn verified certificates with unique IDs and QR codes.",
      icon: Award,
      placement: "right",
    },
    {
      id: "cert-share",
      target: '[data-tour="nav-certificates"]',
      title: "Share on LinkedIn",
      content:
        "One-click sharing to LinkedIn, resumes, and portfolios. Boost your professional profile.",
      icon: Users,
      placement: "right",
    },
    {
      id: "cert-verify",
      target: '[data-tour="nav-certificates"]',
      title: "Verify Certificates",
      content:
        "Every certificate includes a unique verification URL and QR code for instant validation.",
      icon: Shield,
      placement: "right",
    },
  ],
};

export const COURSE_GUIDE_TOUR: Tour = {
  id: "course-learning-guide",
  name: "Course Learning Guide",
  description: "Navigate lessons, interactive notes, AI labs, and certificates on this screen",
  category: "features",
  steps: [
    {
      id: "course-header",
      target: '[data-tour="course-header"]',
      title: "Course Overview & Study Pace",
      content:
        "Review your course level, total hours, and recommended daily pacing before starting lessons.",
      icon: GraduationCap,
      placement: "bottom",
    },
    {
      id: "course-player",
      target: '[data-tour="course-player"]',
      title: "Interactive Lesson Stage",
      content:
        "Watch HD lectures, interactive Watch & Code sessions, and earn auto-completed lesson progress.",
      icon: Eye,
      placement: "bottom",
    },
    {
      id: "lesson-tabs",
      target: '[data-tour="lesson-tabs"]',
      title: "Interactive Notes, Visuals & Ask AI",
      content:
        "Switch between formatted Study Notes, AI Summaries, Doubts, and Visual Concept Diagrams.",
      icon: Sparkles,
      placement: "top",
    },
    {
      id: "course-syllabus",
      target: '[data-tour="course-syllabus"]',
      title: "Structured Syllabus & Progress",
      content:
        "Jump between modules and lessons anytime. Completed lessons unlock your final quiz & certificate.",
      icon: FolderOpen,
      placement: "left",
    },
    {
      id: "course-cert",
      target: '[data-tour="cert-template-card"], [data-tour="course-details"]',
      title: "Verified Credential & Details",
      content:
        "Preview and customize your QR-verifiable certificate template or check curriculum progress.",
      icon: Award,
      placement: "left",
    },
  ],
};

// eslint-disable-next-line react-refresh/only-export-components
export const ALL_TOURS: Tour[] = [
  STUDENT_TOUR,
  COURSE_GUIDE_TOUR,
  CREATOR_TOUR,
  ADMIN_TOUR,
  FEATURES_TOUR,
  AI_TOOLS_TOUR,
  CERTIFICATES_TOUR,
];

// ═══════════════════════════════════════════════════════════════
// TOUR CONTEXT
// ═══════════════════════════════════════════════════════════════

const TourContext = createContext<TourContextValue | undefined>(undefined);

// eslint-disable-next-line react-refresh/only-export-components
export function useTour() {
  const ctx = useContext(TourContext);
  if (!ctx) throw new Error("useTour must be used within TourProvider");
  return ctx;
}

// ═══════════════════════════════════════════════════════════════
// TOUR PROVIDER
// ═══════════════════════════════════════════════════════════════

export function TourProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const completeStepFn = useServerFn(completeOnboardingStep);
  const getProgressFn = useServerFn(getOnboardingProgress);

  const [isActive, setIsActive] = useState(false);
  const [currentTour, setCurrentTour] = useState<Tour | null>(null);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [completedTours, setCompletedTours] = useState<string[]>([]);
  const [activeHotspot, setActiveHotspot] = useState<Hotspot | null>(null);
  const [activeTooltip, setActiveTooltip] = useState<Tooltip | null>(null);
  const [dismissedHotspots, setDismissedHotspots] = useState<Set<string>>(new Set());

  // Load completed tours from DB
  /* eslint-disable react-hooks/exhaustive-deps -- getProgressFn is a stable server fn */
  useEffect(() => {
    if (!user) return;
    getProgressFn()
      .then((progress) => {
        if (progress?.completed_steps?.includes("product_tour")) {
          setCompletedTours((prev) => [...new Set([...prev, "student-onboarding"])]);
        }
      })
      .catch(() => {});
  }, [user]);
  /* eslint-enable react-hooks/exhaustive-deps */

  const getProgress = useCallback(() => {
    if (!currentTour) return 0;
    return Math.round(((currentStepIndex + 1) / currentTour.steps.length) * 100);
  }, [currentTour, currentStepIndex]);

  const startTour = useCallback((tour: Tour) => {
    // Screen-awareness: filter to visible steps on the active screen when any exist
    let resolvedSteps = tour.steps;
    if (typeof document !== "undefined") {
      const matched = tour.steps.filter((st) => Boolean(findVisibleTourElement(st.target)));
      if (matched.length > 0) {
        resolvedSteps = matched;
      } else {
        toast.info(`Switch to the relevant section or sidebar to highlight steps of "${tour.name}".`);
      }
    }
    setCurrentTour({ ...tour, steps: resolvedSteps });
    setCurrentStepIndex(0);
    setIsActive(true);
    setActiveHotspot(null);
    setActiveTooltip(null);
  }, []);

  const stopTour = useCallback(() => {
    setIsActive(false);
    setCurrentTour(null);
    setCurrentStepIndex(0);
  }, []);

  const nextStep = useCallback(() => {
    if (!currentTour) return;
    if (currentStepIndex < currentTour.steps.length - 1) {
      setCurrentStepIndex((prev) => prev + 1);
    } else {
      completeTour();
    }
  }, [currentTour, currentStepIndex]); // eslint-disable-line react-hooks/exhaustive-deps -- completeTour is stable

  const prevStep = useCallback(() => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex((prev) => prev - 1);
    }
  }, [currentStepIndex]);

  const skipStep = useCallback(() => {
    if (!currentTour) return;
    const step = currentTour.steps[currentStepIndex];
    if (step.skippable !== false) {
      nextStep();
    }
  }, [currentTour, currentStepIndex, nextStep]);

  const completeTour = useCallback(async () => {
    if (!currentTour) return;
    setCompletedTours((prev) => [...new Set([...prev, currentTour.id])]);
    try {
      await completeStepFn({ data: { step: "product_tour" } });
      qc.invalidateQueries({ queryKey: ["onboarding-progress"] });
    } catch {
      // Non-blocking — tour completion is saved locally regardless
    }
    toast.success(`${currentTour.name} completed!`);
    stopTour();
  }, [currentTour, completeStepFn, qc, stopTour]);

  const isTourCompleted = useCallback(
    (tourId: string) => completedTours.includes(tourId),
    [completedTours],
  );

  const showHotspot = useCallback(
    (hotspot: Hotspot) => {
      if (dismissedHotspots.has(hotspot.id)) return;
      setActiveHotspot(hotspot);
      setActiveTooltip(null);
    },
    [dismissedHotspots],
  );

  const hideHotspot = useCallback(() => {
    setActiveHotspot(null);
  }, []);

  const showTooltip = useCallback((tooltip: Tooltip) => {
    setActiveTooltip(tooltip);
    setActiveHotspot(null);
  }, []);

  const hideTooltip = useCallback(() => {
    setActiveTooltip(null);
  }, []);

  const dismissHotspot = useCallback((id: string) => {
    setDismissedHotspots((prev) => new Set([...prev, id]));
    setActiveHotspot(null);
  }, []);

  return (
    <TourContext.Provider
      value={{
        isActive,
        currentTour,
        currentStepIndex,
        completedTours,
        startTour,
        stopTour,
        nextStep,
        prevStep,
        skipStep,
        completeTour,
        isTourCompleted,
        showHotspot,
        hideHotspot,
        showTooltip,
        hideTooltip,
        activeHotspot,
        activeTooltip,
        dismissHotspot,
        getProgress,
      }}
    >
      {children}
      {isActive && currentTour && <TourOverlay />}
      {activeHotspot && <HotspotPopup hotspot={activeHotspot} />}
      {activeTooltip && <TooltipPopup tooltip={activeTooltip} />}
    </TourContext.Provider>
  );
}

// ═══════════════════════════════════════════════════════════════
// TOUR OVERLAY — Step-by-step with spotlight
// ═══════════════════════════════════════════════════════════════

function findVisibleTourElement(selectorList: string): Element | null {
  const selectors = selectorList
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  for (const sel of selectors) {
    try {
      const els = document.querySelectorAll(sel);
      for (const el of Array.from(els)) {
        const rect = el.getBoundingClientRect();
        const style = window.getComputedStyle(el);
        if (
          rect.width > 0 &&
          rect.height > 0 &&
          style.display !== "none" &&
          style.visibility !== "hidden" &&
          style.opacity !== "0"
        ) {
          return el;
        }
      }
    } catch {
      // ignore invalid selector
    }
  }
  return null;
}

function TourOverlay() {
  const { currentTour, currentStepIndex, nextStep, prevStep, skipStep, stopTour, getProgress } =
    useTour();

  const [highlightRect, setHighlightRect] = useState<DOMRect | null>(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });
  const [targetFound, setTargetFound] = useState(true);
  const step = currentTour?.steps[currentStepIndex];
  const totalSteps = currentTour?.steps.length ?? 0;
  const progress = getProgress();
  const tooltipRef = useRef<HTMLDivElement>(null);

  // Find visible target element, scroll into view once, and keep spotlight locked on scroll/resize
  useEffect(() => {
    if (!step) return;
    let retries = 0;
    const MAX_RETRIES = 6;
    let cancelled = false;
    let scrolled = false;
    let activeEl: Element | null = null;

    const updateRect = () => {
      if (cancelled || !activeEl) return;
      const rect = activeEl.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      setHighlightRect(rect);

      const placement = step.placement ?? "bottom";
      const gap = 14;
      let x = 0;
      let y = 0;
      switch (placement) {
        case "top":
          x = rect.left + rect.width / 2;
          y = rect.top - gap;
          break;
        case "bottom":
          x = rect.left + rect.width / 2;
          y = rect.bottom + gap;
          break;
        case "left":
          x = rect.left - gap;
          y = rect.top + rect.height / 2;
          break;
        case "right":
          x = rect.right + gap;
          y = rect.top + rect.height / 2;
          break;
      }
      setTooltipPos({ x, y });
    };

    const findTarget = () => {
      if (cancelled) return;
      const el = findVisibleTourElement(step.target);
      if (el) {
        activeEl = el;
        setTargetFound(true);
        if (!scrolled) {
          scrolled = true;
          el.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" });
          setTimeout(updateRect, 260);
        }
        updateRect();
      } else {
        retries++;
        if (retries >= MAX_RETRIES) {
          setTargetFound(false);
          setHighlightRect(null);
          return;
        }
        setTimeout(findTarget, 180);
      }
    };

    findTarget();
    window.addEventListener("scroll", updateRect, true);
    window.addEventListener("resize", updateRect);
    return () => {
      cancelled = true;
      window.removeEventListener("scroll", updateRect, true);
      window.removeEventListener("resize", updateRect);
    };
  }, [step, currentStepIndex]);

  if (!step || !currentTour) return null;

  const Icon = step.icon ?? Sparkles;
  const placement = step.placement ?? "bottom";

  return createPortal(
    <div className="fixed inset-0 z-[9999]" onClick={(e) => e.stopPropagation()}>
      {/* Backdrop */}
      {!step.disableBackdrop && <div className="absolute inset-0 bg-black/50 transition-opacity" />}

      {/* Spotlight cutout + Animated Guided Cursor */}
      {highlightRect && !step.disableBackdrop && (
        <>
          <div
            className="absolute rounded-xl ring-4 ring-[#00A6FB] shadow-[0_0_0_9999px_rgba(0,0,0,0.5),0_0_24px_rgba(0,166,251,0.55)] transition-all duration-300 pointer-events-none"
            style={{
              top: highlightRect.top - (step.highlightPadding ?? 8),
              left: highlightRect.left - (step.highlightPadding ?? 8),
              width: highlightRect.width + (step.highlightPadding ?? 8) * 2,
              height: highlightRect.height + (step.highlightPadding ?? 8) * 2,
            }}
          />
          <div
            className="absolute z-[10001] pointer-events-none transition-all duration-500 ease-out"
            style={{
              top: highlightRect.top + highlightRect.height * 0.55,
              left: highlightRect.left + highlightRect.width - 10,
            }}
          >
            <span className="relative flex h-7 w-7 items-center justify-center">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#00A6FB]/60 opacity-75" />
              <svg
                viewBox="0 0 24 24"
                className="relative h-5 w-5 drop-shadow-[0_3px_8px_rgba(10,17,40,0.65)]"
                fill="#00A6FB"
                stroke="#FFFFFF"
                strokeWidth="1.8"
              >
                <path d="M4 3l7.2 17 2.4-6.4L20 11.2 4 3z" />
              </svg>
            </span>
          </div>
        </>
      )}

      {/* Tooltip */}
      <div
        ref={tooltipRef}
        className={cn(
          "absolute z-[10000] w-[calc(100vw-2rem)] max-w-[340px] bg-card border rounded-2xl shadow-2xl p-4 sm:p-5 animate-in fade-in-0 zoom-in-95",
          placement === "top" && "bottom-auto",
          placement === "bottom" && "top-auto",
          placement === "left" && "right-auto",
          placement === "right" && "left-auto",
          !targetFound && "!fixed !left-1/2 !top-1/2 !-translate-x-1/2 !-translate-y-1/2",
        )}
        style={
          targetFound
            ? {
                top: Math.max(
                  16,
                  Math.min(
                    placement === "bottom"
                      ? tooltipPos.y + 12
                      : placement === "top"
                        ? tooltipPos.y - 320
                        : tooltipPos.y - 100,
                    window.innerHeight - 340,
                  ),
                ),
                left: Math.max(
                  16,
                  Math.min(
                    placement === "right"
                      ? tooltipPos.x + 12
                      : placement === "left"
                        ? tooltipPos.x - 356
                        : tooltipPos.x - 170,
                    window.innerWidth - 356,
                  ),
                ),
              }
            : {}
        }
      >
        {/* Progress bar */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-semibold uppercase text-primary tracking-wider">
              Step {currentStepIndex + 1} of {totalSteps}
            </span>
            <span className="text-[10px] text-muted-foreground">{Math.round(progress)}%</span>
          </div>
          <Progress value={progress} className="h-1.5" />
        </div>

        {/* Step content */}
        <div className="flex items-start gap-3 mb-4">
          <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
            <Icon className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h3 className="font-semibold text-sm">{step.title}</h3>
            <p className="text-sm text-muted-foreground mt-1 leading-relaxed">{step.content}</p>
          </div>
        </div>

        {/* Target not found hint */}
        {!targetFound && (
          <div className="flex items-center gap-2 mb-4 p-2 rounded-lg bg-amber-500/10 text-xs text-amber-600 border border-amber-500/20">
            <HelpCircle className="h-3.5 w-3.5 shrink-0" />
            <span>
              This step is on another page. Navigate there and the tour will continue, or skip this
              step.
            </span>
          </div>
        )}

        {/* Action hint */}
        {step.action && targetFound && (
          <div className="flex items-center gap-2 mb-4 p-2 rounded-lg bg-muted/50 text-xs text-muted-foreground">
            {step.action === "click" && <MousePointerClick className="h-3.5 w-3.5" />}
            {step.action === "hover" && <Eye className="h-3.5 w-3.5" />}
            {step.action === "scroll" && <ChevronRight className="h-3.5 w-3.5" />}
            {step.action === "type" && <HelpCircle className="h-3.5 w-3.5" />}
            <span>
              {step.action === "click" && "Click the highlighted element to continue"}
              {step.action === "hover" && "Hover over the highlighted element"}
              {step.action === "scroll" && "Scroll to explore this section"}
              {step.action === "type" && "Try typing in the highlighted field"}
            </span>
          </div>
        )}

        {/* Buttons */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 sm:gap-2">
            {currentStepIndex > 0 && (
              <Button variant="ghost" size="sm" onClick={prevStep} className="text-xs sm:text-sm">
                <ChevronLeft className="h-3.5 w-3.5 mr-1" /> Back
              </Button>
            )}
            {step.skippable !== false && (
              <Button
                variant="ghost"
                size="sm"
                onClick={skipStep}
                className="text-muted-foreground text-xs sm:text-sm"
              >
                Skip
              </Button>
            )}
          </div>
          <div className="flex items-center gap-1 sm:gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 shrink-0"
              onClick={stopTour}
              title="End tour"
            >
              <X className="h-3.5 w-3.5" />
            </Button>
            <Button size="sm" onClick={nextStep} className="text-xs sm:text-sm">
              {currentStepIndex === totalSteps - 1 ? (
                <>
                  <Check className="h-3.5 w-3.5 mr-1" /> Finish
                </>
              ) : (
                <>
                  Next <ChevronRight className="h-3.5 w-3.5 ml-1" />
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Step dots */}
        <div className="flex justify-center gap-1 sm:gap-1.5 mt-3 sm:mt-4">
          {currentTour.steps.map((_, i) => (
            <div
              key={i}
              className={cn(
                "h-1 sm:h-1.5 rounded-full transition-all",
                i === currentStepIndex
                  ? "w-4 sm:w-6 bg-primary"
                  : i < currentStepIndex
                    ? "w-1 sm:w-1.5 bg-primary/50"
                    : "w-1.5 bg-muted",
              )}
            />
          ))}
        </div>
      </div>
    </div>,
    document.body,
  );
}

// ═══════════════════════════════════════════════════════════════
// HOTSPOT POPUP — Interactive hotspots
// ═══════════════════════════════════════════════════════════════

function HotspotPopup({ hotspot }: { hotspot: Hotspot }) {
  const { dismissHotspot } = useTour();
  const [rect, setRect] = useState<DOMRect | null>(null);

  useEffect(() => {
    const el = document.querySelector(hotspot.target);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      setRect(el.getBoundingClientRect());
    }
  }, [hotspot.target]);

  if (!rect) return null;

  const Icon = hotspot.icon ?? Lightbulb;

  return createPortal(
    <div className="fixed inset-0 z-[9998]">
      {/* Pulsing hotspot indicator */}
      <div className="absolute animate-ping" style={{ top: rect.top - 8, left: rect.left - 8 }}>
        <div
          className="h-6 w-6 rounded-full flex items-center justify-center"
          style={{ backgroundColor: hotspot.color ?? "#6366f1" }}
        >
          <div className="h-2 w-2 rounded-full bg-white" />
        </div>
      </div>

      {/* Hotspot card */}
      <div
        className="absolute z-[9999] w-[280px] bg-card border rounded-xl shadow-xl p-4 animate-in fade-in-0 zoom-in-95"
        style={{ top: rect.bottom + 12, left: rect.left - 40 }}
      >
        <div className="flex items-start gap-3">
          <div
            className="h-8 w-8 rounded-lg flex items-center justify-center shrink-0"
            style={{ backgroundColor: (hotspot.color ?? "#6366f1") + "20" }}
          >
            <Icon className="h-4 w-4" style={{ color: hotspot.color ?? "#6366f1" }} />
          </div>
          <div className="min-w-0 flex-1">
            <h4 className="font-medium text-sm">{hotspot.title}</h4>
            <p className="text-xs text-muted-foreground mt-1">{hotspot.content}</p>
          </div>
        </div>
        <div className="flex justify-end mt-3">
          <Button
            size="sm"
            variant="ghost"
            className="h-6 text-xs"
            onClick={() => dismissHotspot(hotspot.id)}
          >
            Got it
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

// ═══════════════════════════════════════════════════════════════
// TOOLTIP POPUP — Simple contextual tooltips
// ═══════════════════════════════════════════════════════════════

function TooltipPopup({ tooltip }: { tooltip: Tooltip }) {
  const { hideTooltip } = useTour();
  const [rect, setRect] = useState<DOMRect | null>(null);

  useEffect(() => {
    const el = document.querySelector(tooltip.target);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      setRect(el.getBoundingClientRect());
    }
  }, [tooltip.target]);

  if (!rect) return null;

  const placement = tooltip.placement ?? "bottom";
  const Icon = tooltip.icon ?? HelpCircle;

  return createPortal(
    <div className="fixed inset-0 z-[9998]" onClick={hideTooltip}>
      <div
        className="absolute z-[9999] w-[260px] bg-card border rounded-xl shadow-xl p-3 animate-in fade-in-0 zoom-in-95"
        style={{
          top: Math.max(
            16,
            Math.min(
              placement === "bottom"
                ? rect.bottom + 8
                : placement === "top"
                  ? rect.top - 120
                  : rect.top,
              window.innerHeight - 120,
            ),
          ),
          left: Math.max(16, Math.min(rect.left - 30, window.innerWidth - 276)),
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-2">
          <Icon className="h-4 w-4 text-primary mt-0.5 shrink-0" />
          <p className="text-xs text-muted-foreground leading-relaxed flex-1">{tooltip.content}</p>
          {tooltip.dismissable !== false && (
            <button onClick={hideTooltip} className="text-muted-foreground hover:text-foreground">
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

// ═══════════════════════════════════════════════════════════════
// TOUR TRIGGER BUTTON — Floating button to start tours
// ═══════════════════════════════════════════════════════════════

export function TourTrigger() {
  const { isActive, startTour, completedTours, isTourCompleted } = useTour();
  const [open, setOpen] = useState(false);
  const [showButton, setShowButton] = useState(false);
  const { isCreator, isAdmin } = useAuth();
  const pathname = typeof window !== "undefined" ? window.location.pathname : "";

  // Show the tour button when user clicks "?" help or when explicitly triggered via window event
  useEffect(() => {
    const handler = () => setShowButton(true);
    window.addEventListener("show-tour-trigger", handler);
    // Auto-show on first visit if tours are incomplete
    const timer = setTimeout(() => {
      const hasCompletedAny = completedTours.length > 0;
      if (!hasCompletedAny && !isActive) {
        setShowButton(true);
      }
    }, 10000);
    return () => {
      window.removeEventListener("show-tour-trigger", handler);
      clearTimeout(timer);
    };
  }, [completedTours, isActive]);

  if (isActive) return null;
  if (pathname === "/onboarding" || pathname.endsWith("/onboarding")) return null;
  if (!showButton) return null;

  const availableTours = ALL_TOURS.filter((t) => {
    if (t.role === "admin" && !isAdmin) return false;
    if (t.role === "creator" && !isCreator && !isAdmin) return false;
    return !isTourCompleted(t.id);
  });

  return (
    <div className="fixed bottom-6 right-6 z-[9990]">
      {open && (
        <div className="absolute bottom-16 right-0 w-[280px] bg-card border rounded-xl shadow-2xl p-4 mb-2 animate-in fade-in-0 slide-in-from-bottom-2">
          <h3 className="font-semibold text-sm mb-3">Available Tours</h3>
          <div className="space-y-2">
            {ALL_TOURS.map((tour) => {
              const completed = isTourCompleted(tour.id);
              const available = availableTours.includes(tour);
              return (
                <button
                  key={tour.id}
                  className={cn(
                    "w-full text-left p-2.5 rounded-lg border transition-colors text-sm",
                    completed
                      ? "bg-emerald-500/5 border-emerald-500/20 text-emerald-600"
                      : available
                        ? "hover:bg-muted/50 cursor-pointer"
                        : "opacity-50 cursor-not-allowed",
                  )}
                  onClick={() => {
                    if (available) {
                      startTour(tour);
                      setOpen(false);
                    }
                  }}
                  disabled={!available}
                >
                  <div className="flex items-center gap-2">
                    {completed ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Rocket className="h-3.5 w-3.5" />
                    )}
                    <span className="font-medium">{tour.name}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5 ml-5">{tour.description}</p>
                </button>
              );
            })}
          </div>
        </div>
      )}
      <div className="flex gap-2 items-end">
        <Button
          size="icon"
          variant="outline"
          className="h-8 w-8 rounded-full shadow-md hover:shadow-lg transition-shadow bg-background/80 backdrop-blur"
          onClick={() => setShowButton(false)}
          title="Dismiss tour button"
        >
          <X className="h-3.5 w-3.5" />
        </Button>
        <Button
          size="icon"
          className="h-12 w-12 rounded-full shadow-lg hover:shadow-xl transition-shadow"
          onClick={() => setOpen(!open)}
        >
          <HelpCircle className="h-5 w-5" />
        </Button>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// HOTSPOT WRAPPER — Attach hotspots to elements
// ═══════════════════════════════════════════════════════════════

export function Hotspot({
  id,
  target,
  title,
  content,
  icon,
  color,
  role,
  children,
}: {
  id: string;
  target: string;
  title: string;
  content: string;
  icon?: LucideIcon;
  color?: string;
  role?: "student" | "creator" | "admin";
  children: ReactNode;
}) {
  const { showHotspot } = useTour();
  const { isCreator, isAdmin } = useAuth();
  const shown = useRef(false);

  useEffect(() => {
    if (shown.current) return;
    if (role === "admin" && !isAdmin) return;
    if (role === "creator" && !isCreator && !isAdmin) return;

    const timer = setTimeout(() => {
      shown.current = true;
      showHotspot({ id, target, title, content, icon, color, role });
    }, 2000);

    return () => clearTimeout(timer);
  }, [id, target, title, content, icon, color, role, isAdmin, isCreator, showHotspot]);

  return <>{children}</>;
}

// ═══════════════════════════════════════════════════════════════
// TOUR CHECKLIST — Shows all tours and completion status
// ═══════════════════════════════════════════════════════════════

export function TourChecklist() {
  const { startTour, isTourCompleted } = useTour();
  const { isCreator, isAdmin } = useAuth();
  const [cursorSpot, setCursorSpot] = useState<{ id: string; x: number; y: number } | null>(null);

  const visibleTours = ALL_TOURS.filter((tour) => {
    if (tour.role === "admin" && !isAdmin) return false;
    if (tour.role === "creator" && !isCreator && !isAdmin) return false;
    return true;
  });

  const completedCount = visibleTours.filter((t) => isTourCompleted(t.id)).length;

  return (
    <div className="rounded-2xl border border-[#1D4ED8]/20 bg-card/95 backdrop-blur-xs p-4 sm:p-6 space-y-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8] dark:text-[#00A6FB] mb-0.5">
            <MousePointerClick className="h-3.5 w-3.5" />
            <span>Interactive Cursor Walkthroughs</span>
          </div>
          <h3 className="font-display font-bold text-base sm:text-lg text-foreground tracking-tight">
            Available Tours
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Hover any card and click Start — an animated spotlight cursor highlights every sidebar tool step by step.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge
            variant={completedCount === visibleTours.length ? "default" : "secondary"}
            className="text-xs font-bold"
          >
            {completedCount}/{visibleTours.length} Completed
          </Badge>
        </div>
      </div>

      <Progress value={(completedCount / Math.max(1, visibleTours.length)) * 100} className="h-2" />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {visibleTours.map((tour) => {
          const completed = isTourCompleted(tour.id);
          const FirstIcon = tour.steps[0]?.icon ?? Rocket;
          const isHovered = cursorSpot?.id === tour.id;

          return (
            <div
              key={tour.id}
              onMouseMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                setCursorSpot({
                  id: tour.id,
                  x: e.clientX - rect.left,
                  y: e.clientY - rect.top,
                });
              }}
              onMouseLeave={() => setCursorSpot(null)}
              className={cn(
                "group relative overflow-hidden rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-all duration-200 cursor-pointer",
                completed
                  ? "bg-emerald-500/5 border-emerald-500/30 hover:border-emerald-500/50"
                  : "bg-background/70 border-border/80 hover:border-[#00A6FB]/60 hover:shadow-md hover:-translate-y-0.5",
              )}
              onClick={() => startTour(tour)}
            >
              {/* Live Cursor Spotlight Glow */}
              {isHovered && cursorSpot && (
                <div
                  className="pointer-events-none absolute -inset-px opacity-80 transition-opacity duration-200"
                  style={{
                    background: `radial-gradient(220px circle at ${cursorSpot.x}px ${cursorSpot.y}px, rgba(0, 166, 251, 0.16), transparent 65%)`,
                  }}
                />
              )}

              <div className="relative space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div
                    className={cn(
                      "h-10 w-10 rounded-xl flex items-center justify-center shrink-0 border transition-transform duration-200 group-hover:scale-105",
                      completed
                        ? "bg-emerald-500/12 border-emerald-500/30 text-emerald-600 dark:text-emerald-400"
                        : "bg-[#1D4ED8]/10 border-[#1D4ED8]/25 text-[#1D4ED8] dark:text-[#00A6FB]",
                    )}
                  >
                    {completed ? <Check className="h-5 w-5" /> : <FirstIcon className="h-5 w-5" />}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {tour.role && (
                      <Badge variant="outline" className="text-[9px] uppercase tracking-wider font-bold">
                        {tour.role}
                      </Badge>
                    )}
                    <Badge variant="secondary" className="text-[10px] font-mono">
                      {tour.steps.length} steps
                    </Badge>
                  </div>
                </div>

                <div>
                  <h4 className="text-sm font-display font-bold text-foreground group-hover:text-[#1D4ED8] dark:group-hover:text-[#00A6FB] transition-colors">
                    {tour.name}
                  </h4>
                  <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed line-clamp-2">
                    {tour.description}
                  </p>
                </div>

                {/* Step chips preview */}
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {tour.steps.slice(0, 3).map((st) => (
                    <span
                      key={st.id}
                      className="text-[10px] px-1.5 py-0.5 rounded bg-muted/70 text-muted-foreground border border-border/50 truncate max-w-[110px]"
                    >
                      {st.title}
                    </span>
                  ))}
                  {tour.steps.length > 3 && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted/70 text-muted-foreground">
                      +{tour.steps.length - 3} more
                    </span>
                  )}
                </div>
              </div>

              <div className="relative pt-2 border-t border-border/50 flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1">
                  <MousePointerClick className="h-3.5 w-3.5 text-[#00A6FB]" />
                  {completed ? "Completed · Replay" : "Guided Spotlight"}
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant={completed ? "outline" : "default"}
                  onClick={(e) => {
                    e.stopPropagation();
                    startTour(tour);
                  }}
                  className={cn(
                    "h-7 text-xs font-semibold px-3 rounded-lg",
                    !completed && "bg-[#1D4ED8] hover:bg-[#1E40AF] text-white",
                  )}
                >
                  {completed ? "Replay" : "Start Tour"}
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
