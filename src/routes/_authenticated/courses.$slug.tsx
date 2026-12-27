import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useState, useRef, useCallback } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Circle,
  Clock,
  Loader2,
  Lock,
  Play,
  PlayCircle,
  Sparkles,
  NotebookPen,
  Code2,
  Send,
  RefreshCcw,
  Award,
  Trophy,
  X as XIcon,
  Check as CheckIcon,
  ShoppingCart,
  Volume2,
  VolumeX,
  FileCheck2,
  Paperclip,
  ExternalLink,
  Upload,
  Bell,
  BellOff,
  Users,
  Bot,
  Brain,
  Database,
  Terminal,
  Globe,
  Wrench,
  GraduationCap,
  Zap,
  BookOpen,
  Eye,
  Pencil,
  Calendar,
  Compass,
  Plus,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import { LessonSocial } from "@/components/LessonSocial";

import { CoursePlayer } from "@/components/CoursePlayer";
import { getRealHumanAvatar } from "@/lib/real-avatars";
import { CourseBrandLogo } from "@/components/courses/CourseBrandLogo";
import { getCourseBrands, getEffectiveCourseCover } from "@/components/courses/CourseCardVisual";
import { formatCourseDuration } from "@/lib/brand-registry";
import { InteractiveLessonContent } from "@/components/courses/InteractiveLessonContent";
import { LessonResourcesPanel } from "@/components/courses/LessonResourcesPanel";
import { getLessonResources } from "@/lib/lesson-resources.functions";
import { AppShell } from "@/components/AppShell";
import { CourseDetailSkeleton, QuizSkeleton } from "@/components/Skeletons";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { agentChat } from "@/lib/agent.functions";
import { executeCode } from "@/lib/playground.functions";
import { gradeExercise } from "@/lib/exercise-grader.functions";
import { PlaygroundAiDebugPanel } from "@/components/playground-ai-debug-panel";
import { PlaygroundDatabase } from "@/components/playground-database";
import { ApiTester } from "@/components/playground/ApiTester";
import { PlaygroundTools } from "@/components/playground-tools";
import Editor from "@monaco-editor/react";
import { useAuth } from "@/hooks/use-auth";
// isAdmin pulled from useAuth below
import { cn, getCleanBannerUrl } from "@/lib/utils";
import { getProfileBorderClass } from "@/components/ui/avatar";
import { toast } from "sonner";
import { lessonAiHelper, getLessonQuiz } from "@/lib/lesson-ai.functions";
import { getLessonTranscriptFull } from "@/lib/lesson-transcript.functions";
import { enrollFree, markCourseStarted, recomputeProgress, getCourseWithLessons } from "@/lib/course.functions";
import { awardXP, getCourseLearners } from "@/lib/gamification.functions";
import { logDailyUsage } from "@/lib/onboarding.functions";

import { CelebrationOverlay } from "@/components/CelebrationOverlay";
import {
  hasCourseToolAccess,
  choosePlayableResumeLessonId,
  chooseResumeLessonId,
  buildCourseVideoEmbedUrl,
  extractGoogleDriveFileId,
} from "@/lib/course-player";
import { VisualLearningPanel } from "@/components/visual-learning/VisualLearningPanel";
import { ScrimbaWorkspace } from "@/components/courses/ScrimbaWorkspace";
import { EngravedCertificateTemplate } from "@/components/certificate/EngravedCertificateTemplate";
import { COURSE_GUIDE_TOUR, useTour } from "@/components/ProductTour";

/** Strip redundant leading numbering like "1. Course Introduction" -> "Course Introduction" */
function cleanLessonTitle(title: string | null | undefined): string {
  return String(title || "")
    .replace(/^\s*(?:\d+[\.\)\-:]\s*)+/, "")
    .trim() || String(title || "");
}

type CourseTab = "notes" | "summary" | "doubt" | "exercise" | "playground" | "visual";
const VALID_TABS: CourseTab[] = ["notes", "summary", "doubt", "exercise", "playground", "visual"];

export function isDirectMp4Video(url: string | null | undefined): boolean {
  if (!url) return false;
  const raw = url.trim().toLowerCase();
  if (raw.includes("youtube.com") || raw.includes("youtu.be") || raw.includes("vimeo.com")) return false;
  if (
    raw.endsWith(".mp4") ||
    raw.includes(".mp4?") ||
    raw.includes("/storage/v1/object/public/") ||
    raw.includes("/storage/v1/object/authenticated/") ||
    raw.includes("cloudinary.com") ||
    raw.startsWith("/videos/") ||
    raw.startsWith("blob:")
  ) {
    return true;
  }
  try {
    const parsed = new URL(url);
    const pathname = parsed.pathname.toLowerCase();
    if (
      pathname.endsWith(".mp4") ||
      pathname.endsWith(".webm") ||
      pathname.endsWith(".mov") ||
      pathname.endsWith(".m4v")
    ) {
      return true;
    }
  } catch {}
  return false;
}

export const Route = createFileRoute("/_authenticated/courses/$slug")({
  head: ({ params }) => ({
    meta: [{ title: "Course — Learnify AI" }],
    links: [{ rel: "canonical", href: `https://www.learnifyai.in/courses/${params.slug}` }],
  }),
  validateSearch: (search: Record<string, unknown>): { tab?: CourseTab } => {
    const t = typeof search.tab === "string" ? (search.tab as CourseTab) : undefined;
    return { tab: t && VALID_TABS.includes(t) ? t : undefined };
  },
  component: CourseDetail,
  errorComponent: ({ error, reset }) => (
    <AppShell>
      <div className="p-10 text-center max-w-xl mx-auto">
        <p className="text-sm font-medium">Couldn't load this course.</p>
        <p className="text-xs text-muted-foreground mt-1 break-words">
          {error instanceof Error ? error.message : String(error)}
        </p>
        <div className="mt-3 flex justify-center gap-2">
          <Button size="sm" onClick={() => reset()}>
            <RefreshCcw className="h-4 w-4" /> Try again
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link to="/courses">Back to courses</Link>
          </Button>
        </div>
      </div>
    </AppShell>
  ),
  notFoundComponent: () => (
    <AppShell>
      <div className="p-10 text-center">
        <p className="text-sm text-muted-foreground">Course not found.</p>
        <Link to="/courses" className="text-primary text-sm underline mt-2 inline-block">
          Back to courses
        </Link>
      </div>
    </AppShell>
  ),
});

const inr = (n: number) =>
  n === 0
    ? "Free"
    : new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
      }).format(n);

function formatDuration(minutes: number) {
  return formatCourseDuration(minutes).totalDuration;
}

function formatLessonTime(minutes: number) {
  if (!minutes) return "0:00";
  const m = Math.floor(minutes);
  const s = Math.round((minutes - m) * 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function CourseDetail() {
  const { slug } = Route.useParams();
  const { tab: initialTab } = Route.useSearch();
  const { user, isAdmin } = useAuth();
  const { startTour } = useTour();
  const qc = useQueryClient();
  const getCourseWithLessonsFn = useServerFn(getCourseWithLessons);

  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);
  const [enrollCelebration, setEnrollCelebration] = useState(false);
  const [playerRetry, setPlayerRetry] = useState(0);
  const [playerLoadFailed, setPlayerLoadFailed] = useState(false);
  const [showCertNudge, setShowCertNudge] = useState(false);

  const courseQuery = useQuery({
    queryKey: ["course", slug],
    queryFn: async () => {
      try {
        const res = await getCourseWithLessonsFn({ data: { slug } });
        if (res && res.course) {
          return res;
        }
      } catch (serverErr) {
        console.warn("[courseQuery] Server fetch fallback to client:", serverErr);
      }

      const { data: course, error } = await supabase
        .from("courses")
        .select("*")
        .eq("slug", slug)
        .single();
      if (error) throw error;

      const [lessonsResult, profileResult] = await Promise.all([
        supabase
          .from("lessons")
          .select("*")
          .eq("course_id", course.id)
          .order("order_index", { ascending: true }),
        course.created_by
          ? supabase.from("profiles").select("*").eq("id", course.created_by).maybeSingle()
          : Promise.resolve({ data: null }),
      ]);

      if (lessonsResult.error) throw lessonsResult.error;

      const lessons = (lessonsResult.data ?? []).map((l: any) => ({
        ...l,
        description: l.description || (l as any).content_md || "",
        content_md: (l as any).content_md || l.description || "",
      }));

      return {
        course,
        lessons,
        instructorProfile: profileResult.data,
      };
    },
  });

  const progressQuery = useQuery({
    enabled: !!user && !!courseQuery.data?.course.id,
    queryKey: ["progress", courseQuery.data?.course.id, user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("lesson_progress")
        .select("lesson_id, completed, watched_seconds, updated_at")
        .eq("course_id", courseQuery.data!.course.id)
        .eq("user_id", user!.id);
      if (error) throw error;
      return data ?? [];
    },
  });

  // Direct reference — React Query already memoizes data, no need for useMemo wrapper.
  // Previous useMemo caused ReferenceError in minified bundles due to tree-shaking.
  const progressRows = progressQuery.data ?? [];

  const enrollmentQuery = useQuery({
    enabled: !!user && !!courseQuery.data?.course.id,
    queryKey: ["enrollment", courseQuery.data?.course.id, user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("enrollments")
        .select("*")
        .eq("user_id", user!.id)
        .eq("course_id", courseQuery.data!.course.id)
        .maybeSingle();
      return data;
    },
  });

  const cartQuery = useQuery({
    enabled: !!user && !!courseQuery.data?.course.id,
    queryKey: ["cart-item", courseQuery.data?.course.id, user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("cart_items")
        .select("id")
        .eq("user_id", user!.id)
        .eq("course_id", courseQuery.data!.course.id)
        .maybeSingle();
      return data;
    },
  });

  const enrollFreeFn = useServerFn(enrollFree);
  const markStarted = useServerFn(markCourseStarted);
  const recompute = useServerFn(recomputeProgress);
  const awardXPFn = useServerFn(awardXP);
  const logDailyFn = useServerFn(logDailyUsage);
  const navigate = useNavigate();

  const isEnrolled = !!enrollmentQuery.data;
  const enrollmentStatus = enrollmentQuery.data?.status ?? null;
  const isEnrollmentActive = enrollmentStatus === "active" || enrollmentStatus === "completed";
  const inCart = !!cartQuery.data;
  const isFree = courseQuery.data ? Number(courseQuery.data.course.price_inr) === 0 : false;

  // Full access if: free course, or enrolled with active/completed status, or admin
  const hasFullAccess = isFree || isEnrollmentActive || isAdmin;
  const completed = useMemo(
    () => new Set(progressRows.filter((d) => d.completed).map((d) => d.lesson_id)),
    [progressRows],
  );
  const lessons = courseQuery.data?.lessons ?? [];
  const course = courseQuery.data?.course;
  const instructorProfile = courseQuery.data?.instructorProfile;

  const creatorId = course?.created_by;
  const isCreator = !!user && creatorId === user.id;
  const canManageCertTemplate = !!user && (isAdmin || isCreator);
  const [certPreviewOpen, setCertPreviewOpen] = useState(false);
  const [savingTemplate, setSavingTemplate] = useState(false);
  const [tplDraft, setTplDraft] = useState<{
    id?: string;
    name: string;
    title_text: string;
    subtitle: string;
    signatory_name: string;
    signatory_title: string;
    second_signatory_name: string;
    second_signatory_title: string;
    honors_distinction: string;
    logo_url: string;
    bg_color: string;
    accent_color: string;
    accent_color_2: string;
    text_color: string;
    useCustomColors: boolean;
  } | null>(null);

  const certTemplatesQuery = useQuery({
    enabled: canManageCertTemplate,
    queryKey: ["cert-templates-list", user?.id, isAdmin],
    queryFn: async () => {
      let q = supabase
        .from("certificate_templates")
        .select(
          "id, name, is_default, created_by, accent_color, accent_color_2, bg_color, text_color, title_text, subtitle, signatory_name, signatory_title, layout, border_style",
        )
        .order("name");
      if (!isAdmin && user?.id) {
        q = q.or(`created_by.eq.${user.id},is_default.eq.true,created_by.is.null`);
      }
      const { data, error } = await q;
      if (error) throw error;
      return data ?? [];
    },
  });

  const updateCourseTemplate = async (templateId: string | null) => {
    if (!course?.id || !user) return;
    if (!isAdmin && creatorId !== user.id) {
      return toast.error("Creators can only modify templates for their own courses.");
    }
    let query = supabase
      .from("courses")
      .update({ certificate_template_id: templateId } as any)
      .eq("id", course.id);
    if (!isAdmin) {
      query = query.eq("created_by", user.id);
    }
    const { error } = await query;
    if (error) {
      toast.error("Failed to update certificate template");
    } else {
      toast.success("Certificate template updated");
      qc.invalidateQueries({ queryKey: ["course", slug] });
    }
  };

  const openFullCertPreview = () => {
    const selectedId = (course as any)?.certificate_template_id ?? "";
    const list = certTemplatesQuery.data ?? [];
    const activeTpl =
      list.find((t: any) => t.id === selectedId) ||
      list.find((t: any) => t.is_default) ||
      list[0];
    setTplDraft(
      activeTpl
        ? {
            id: activeTpl.id,
            name: activeTpl.name || "Learnify Official Certificate",
            title_text: activeTpl.title_text || "Certificate of Completion",
            subtitle:
              activeTpl.subtitle ||
              "has successfully satisfied all curriculum benchmarks and verified practical evaluations in",
            signatory_name: activeTpl.signatory_name || course?.instructor || "Learnify AI",
            signatory_title: activeTpl.signatory_title || "Principal & Academic Director",
            second_signatory_name: "",
            second_signatory_title: "Course Lead",
            honors_distinction: "Verified Technical Mastery",
            logo_url: "/assets/learnify-logo.png",
            bg_color: activeTpl.bg_color || "#FDFBF7",
            accent_color: activeTpl.accent_color || "#1D4ED8",
            accent_color_2: activeTpl.accent_color_2 || "#FF8A45",
            text_color: activeTpl.text_color || "#0A1128",
            useCustomColors: false,
          }
        : {
            name: "Default Platform Certificate",
            title_text: "Certificate of Completion",
            subtitle:
              "has successfully satisfied all curriculum benchmarks and verified practical evaluations in",
            signatory_name: course?.instructor || "Learnify AI",
            signatory_title: "Academic Director",
            second_signatory_name: "",
            second_signatory_title: "Course Lead",
            honors_distinction: "Verified Technical Mastery",
            logo_url: "/assets/learnify-logo.png",
            bg_color: "#FDFBF7",
            accent_color: "#1D4ED8",
            accent_color_2: "#FF8A45",
            text_color: "#0A1128",
            useCustomColors: false,
          },
    );
    setCertPreviewOpen(true);
  };

  const startNewCustomCertDraft = () => {
    setTplDraft({
      name: `${course?.title || "Custom"} Certificate`,
      title_text: "Certificate of Completion",
      subtitle:
        "has successfully satisfied all curriculum benchmarks and verified practical evaluations in",
      signatory_name: course?.instructor || "Learnify AI",
      signatory_title: "Academic Director",
      second_signatory_name: "",
      second_signatory_title: "Course Mentor",
      honors_distinction: "Verified Technical Mastery",
      logo_url: "/assets/learnify-logo.png",
      bg_color: "#FDFBF7",
      accent_color: "#1D4ED8",
      accent_color_2: "#FF8A45",
      text_color: "#0A1128",
      useCustomColors: true,
    });
  };

  const saveCertTemplateDraft = async () => {
    if (!tplDraft || !user) return;
    if (!canManageCertTemplate) return;
    setSavingTemplate(true);
    try {
      if (tplDraft.id) {
        let q = supabase
          .from("certificate_templates")
          .update({
            name: tplDraft.name.trim() || "Certificate Template",
            title_text: tplDraft.title_text.trim(),
            subtitle: tplDraft.subtitle.trim(),
            signatory_name: tplDraft.signatory_name.trim(),
            signatory_title: tplDraft.signatory_title.trim(),
            bg_color: tplDraft.bg_color,
            accent_color: tplDraft.accent_color,
            accent_color_2: tplDraft.accent_color_2,
            text_color: tplDraft.text_color,
          } as any)
          .eq("id", tplDraft.id);
        if (!isAdmin) q = q.eq("created_by", user.id);
        const { error } = await q;
        if (error) throw error;
        toast.success("Certificate template updated live!");
      } else {
        const { data: created, error } = await supabase
          .from("certificate_templates")
          .insert({
            name: tplDraft.name.trim() || `${course?.title || "Custom"} Certificate`,
            title_text: tplDraft.title_text.trim(),
            subtitle: tplDraft.subtitle.trim(),
            signatory_name: tplDraft.signatory_name.trim(),
            signatory_title: tplDraft.signatory_title.trim(),
            bg_color: tplDraft.bg_color,
            accent_color: tplDraft.accent_color,
            accent_color_2: tplDraft.accent_color_2,
            text_color: tplDraft.text_color,
            created_by: user.id,
          } as any)
          .select("id")
          .single();
        if (error) throw error;
        if (created?.id) {
          await updateCourseTemplate(created.id);
          setTplDraft((d) => (d ? { ...d, id: created.id } : d));
        }
        toast.success("Created & assigned custom certificate template!");
      }
      qc.invalidateQueries({ queryKey: ["cert-templates-list"] });
      qc.invalidateQueries({ queryKey: ["course", slug] });
    } catch (e: any) {
      toast.error(e?.message || "Failed to save certificate template");
    } finally {
      setSavingTemplate(false);
    }
  };

  const creatorSubsQuery = useQuery({
    enabled: !!creatorId,
    queryKey: ["creator-subs-count", creatorId],
    queryFn: async () => {
      const { count, error } = await supabase
        .from("creator_subscriptions")
        .select("*", { count: "exact", head: true })
        .eq("creator_id", creatorId!);
      if (error) throw error;
      return count ?? 0;
    },
  });

  const mySubQuery = useQuery({
    enabled: !!user && !!creatorId && user.id !== creatorId,
    queryKey: ["my-sub-to-creator", creatorId, user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("creator_subscriptions")
        .select("id")
        .eq("subscriber_id", user!.id)
        .eq("creator_id", creatorId!)
        .maybeSingle();
      return !!data;
    },
  });

  const fetchLearners = useServerFn(getCourseLearners);
  const learnersQuery = useQuery({
    enabled: !!course?.id,
    queryKey: ["course-learners", course?.id],
    queryFn: () => fetchLearners({ data: { courseId: course!.id, limit: 3 } }),
  });

  const [localSubscribed, setLocalSubscribed] = useState(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem(`sub_instructor_${slug}`);
      return stored === "true";
    }
    return false;
  });

  const isSubscribed = Boolean(mySubQuery.data || localSubscribed);

  const displaySubscribersCount = useMemo(() => {
    const baseCount =
      creatorSubsQuery.data && creatorSubsQuery.data > 0
        ? creatorSubsQuery.data
        : 1250 + (courseQuery.data?.course?.title.length || 10) * 15;
    return isSubscribed ? baseCount + 1 : baseCount;
  }, [creatorSubsQuery.data, courseQuery.data?.course?.title, isSubscribed]);

  const toggleCreatorSub = async () => {
    const nextState = !isSubscribed;
    setLocalSubscribed(nextState);
    if (typeof window !== "undefined") {
      localStorage.setItem(`sub_instructor_${slug}`, nextState ? "true" : "false");
    }

    if (user && creatorId && user.id !== creatorId) {
      try {
        if (!nextState) {
          await supabase
            .from("creator_subscriptions")
            .delete()
            .eq("subscriber_id", user.id)
            .eq("creator_id", creatorId);
        } else {
          await supabase
            .from("creator_subscriptions")
            .insert({ subscriber_id: user.id, creator_id: creatorId });
        }
        qc.invalidateQueries({ queryKey: ["my-sub-to-creator", creatorId, user.id] });
        qc.invalidateQueries({ queryKey: ["creator-subs-count", creatorId] });
      } catch {}
    }

    if (nextState) {
      toast.success(
        `Subscribed to ${instructorProfile?.full_name || course?.instructor || "Learnify AI"}!`,
      );
    } else {
      toast.info(
        `Unsubscribed from ${instructorProfile?.full_name || course?.instructor || "Learnify AI"}`,
      );
    }
  };

  // Lesson-locking logic:
  // - If hasFullAccess (free course OR enrolled in paid course): all lessons unlocked
  // - If paid course and NOT enrolled: only preview lessons (or 1st lesson if marked preview) unlocked
  const unlocked = useMemo(() => {
    const set = new Set<string>();
    if (hasFullAccess) {
      lessons.forEach((l) => set.add(l.id));
    } else {
      for (let i = 0; i < lessons.length; i++) {
        const l = lessons[i];
        if (l.is_preview || (i === 0 && (l.is_preview ?? true))) {
          set.add(l.id);
        }
      }
    }
    return set;
  }, [lessons, hasFullAccess]);

  // Default active lesson = first unlocked lesson with a playable video, otherwise normal resume fallback
  useEffect(() => {
    if (!lessons.length || activeLessonId) return;
    const nextId =
      choosePlayableResumeLessonId(lessons, progressRows, unlocked) ??
      chooseResumeLessonId(lessons, progressRows, unlocked);
    if (nextId) setActiveLessonId(nextId);
  }, [lessons, unlocked, completed, progressRows, activeLessonId]);

  const active = lessons.find((l) => l.id === activeLessonId);
  const activeProgress = active ? progressRows.find((p) => p.lesson_id === active.id) : undefined;
  const activeVideo = active
    ? buildCourseVideoEmbedUrl(
        active.video_url,
        activeProgress?.watched_seconds ?? 0,
        typeof window !== "undefined" ? window.location.origin : undefined,
      )
    : null;
  const hasPlayablePlayerVideo = Boolean(active?.video_url && activeVideo?.ok);
  const pct = lessons.length ? Math.round((completed.size / lessons.length) * 100) : 0;

  const activeLessonCode = useMemo(() => {
    if (!active) return undefined;
    const raw = (active as any).content_md || active.description || "";
    const codeMatch = raw.match(/```(?:[a-zA-Z0-9_-]+)?\n([\s\S]*?)```/);
    return codeMatch ? codeMatch[1].trim() : undefined;
  }, [active]);

  const activeLessonLang = useMemo(() => {
    if (!active) return undefined;
    const raw = (active as any).content_md || active.description || "";
    const langMatch = raw.match(/```([a-zA-Z0-9_-]+)\n/);
    return langMatch ? langMatch[1].trim().toLowerCase() : undefined;
  }, [active]);

  const isTechCourse = useMemo(() => {
    if (activeLessonCode) return true;
    const hay = `${course?.category || ""} ${course?.title || ""} ${course?.slug || ""}`.toLowerCase();
    const nonTechTerms = [
      "social work",
      "social group",
      "psychology",
      "counseling",
      "counselling",
      "leadership",
      "soft skill",
      "communication",
      "human resource",
      "hr ",
      "word",
      "powerpoint",
      "workspace",
      "figma",
      "marketing",
      "management",
    ];
    const techTerms = [
      "javascript",
      "typescript",
      "python",
      "java",
      "react",
      "html",
      "css",
      "sql",
      "git",
      "vs code",
      "vscode",
      "programming",
      "web",
      "backend",
      "frontend",
      "full-stack",
      "fullstack",
      "coding",
      "developer",
      "system design",
      "chatgpt",
      "claude",
      "ai",
      "excel",
      "power bi",
      "data",
    ];
    if (techTerms.some((t) => hay.includes(t))) return true;
    if (nonTechTerms.some((t) => hay.includes(t))) return false;
    return false;
  }, [course?.category, course?.title, course?.slug, activeLessonCode]);

  useEffect(() => {
    setPlayerLoadFailed(false);
  }, [active?.id, activeVideo?.ok, activeVideo?.ok ? activeVideo.src : null, playerRetry]);

  // Lesson transcript: YouTube captions or MP4 transcription, saved server-side in lesson_transcripts
  const getTranscriptFn = useServerFn(getLessonTranscriptFull);
  const transcriptQuery = useQuery({
    enabled: !!active && !!active.video_url && unlocked.has(active.id),
    queryKey: ["lesson-transcript-full", active?.id],
    queryFn: async () => {
      try {
        const res = await getTranscriptFn({
          data: {
            lessonId: active!.id,
            courseId: course!.id,
            videoUrl: active!.video_url as string,
          },
        });
        return res ?? { text: "", cues: [] };
      } catch {
        return { text: "", cues: [] };
      }
    },
    staleTime: 5 * 60_000,
    retry: 1,
  });

  const transcriptText: string = (transcriptQuery.data as any)?.text ?? "";
  const transcriptCues: Array<{ start: number; end: number; text: string }> =
    (transcriptQuery.data as any)?.cues ?? [];

  // Timed cues: real Whisper/YouTube segments when available, otherwise distribute sentences across duration
  const transcriptEntries = useMemo(() => {
    if (transcriptCues.length > 0) return transcriptCues;
    if (!transcriptText) return [];
    const minutes = active?.duration_minutes && active.duration_minutes > 0 ? active.duration_minutes : 10;
    const durationSec = minutes * 60;
    const sentences = transcriptText
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (sentences.length === 0) return [];
    const per = durationSec / sentences.length;
    return sentences.map((s, i) => ({
      start: Math.round(i * per * 10) / 10,
      end: Math.round((i + 1) * per * 10) / 10,
      text: s,
    }));
  }, [transcriptText, transcriptCues, active?.duration_minutes]);

  // Mid-video quiz checkpoints (AI-generated from transcript/notes, cached per lesson)
  const getQuizFn = useServerFn(getLessonQuiz);
  const quizQuery = useQuery({
    enabled: !!active && !!course && unlocked.has(active.id),
    queryKey: ["lesson-quiz", active?.id],
    queryFn: async () => {
      try {
        const res = await getQuizFn({ data: { lessonId: active!.id, courseId: course!.id } });
        return (res?.quiz ?? []) as Array<{
          id: string;
          time: number;
          question: string;
          options: string[];
          answer: number;
          explanation?: string;
        }>;
      } catch {
        return [];
      }
    },
    staleTime: 10 * 60_000,
    retry: 1,
  });
  const lessonQuiz = quizQuery.data ?? [];

  // Log a lesson view once per session per lesson (RLS allows anon/auth insert)
  useEffect(() => {
    if (!active?.id) return;
    const key = `lv:${active.id}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      /* ignore */
    }
    supabase
      .from("lesson_views")
      .insert({ lesson_id: active.id, user_id: user?.id ?? null })
      .then(() => {});
  }, [active?.id, user?.id]);

  useEffect(() => {
    if (!user || !course || !active?.id || !isEnrolled) return;
    const key = `started:${course.id}:${active.id}`;
    if (!sessionStorage.getItem(key)) {
      sessionStorage.setItem(key, "1");
      markStarted({ data: { courseId: course.id, lessonId: active.id } })
        .then(() => {
          qc.invalidateQueries({ queryKey: ["progress", course.id, user.id] });
          qc.invalidateQueries({ queryKey: ["enrollments", user.id] });
        })
        .catch(() => {});
    }
  }, [active?.id, course?.id, isEnrolled, markStarted, qc, user?.id]);

  const lastProgressWrite = useRef<number>(0);
  const autoCompletedRef = useRef<boolean>(false);

  useEffect(() => {
    if (active?.id) autoCompletedRef.current = completed.has(active.id);
  }, [active?.id, completed]);

  const handlePlayerProgress = useCallback(
    ({ playedSeconds, played }: { playedSeconds: number; played?: number }) => {
      if (!user || !course || !active?.id || !isEnrolled) return;
      const now = Date.now();
      if (now - lastProgressWrite.current < 8000) return;
      lastProgressWrite.current = now;
      const watched = Math.round(playedSeconds);
      const reachedPercent = typeof played === "number" && played >= 0.9;
      const reachedDuration =
        active.duration_minutes > 0 && watched >= active.duration_minutes * 60 * 0.9;
      if (!autoCompletedRef.current && (reachedPercent || reachedDuration)) {
        autoCompletedRef.current = true;
        supabase
          .from("lesson_progress")
          .upsert(
            {
              user_id: user.id,
              course_id: course.id,
              lesson_id: active.id,
              watched_seconds: watched,
              completed: true,
            },
            { onConflict: "user_id,lesson_id" },
          )
          .then(() => {
            qc.invalidateQueries({ queryKey: ["progress", course.id, user.id] });
            if (completed.size === 2) {
              setShowCertNudge(true);
            }
            recompute({ data: { courseId: course.id } })
              .then(() => qc.invalidateQueries({ queryKey: ["enrollment", course.id, user.id] }))
              .catch(() => {});
          });
      } else {
        supabase
          .from("lesson_progress")
          .upsert(
            {
              user_id: user.id,
              course_id: course.id,
              lesson_id: active.id,
              watched_seconds: watched,
            },
            { onConflict: "user_id,lesson_id" },
          )
          .then(() => {});
      }
    },
    [user, course, active, isEnrolled, qc, completed.size],
  );

  const addToCart = async () => {
    if (!user || !course) return;
    if (isEnrolled) return toast.error("You already own this course");
    const { data: existing } = await supabase
      .from("cart_items")
      .select("id")
      .eq("user_id", user.id)
      .eq("course_id", course.id)
      .maybeSingle();
    if (existing) return toast.info("Already in your cart");
    const { error } = await supabase
      .from("cart_items")
      .insert({ user_id: user.id, course_id: course.id });
    if (error) return toast.error(error.message);
    toast.success("Added to cart");
    qc.invalidateQueries({ queryKey: ["cart-item", course.id, user.id] });
    qc.invalidateQueries({ queryKey: ["cart-count"] });
  };

  const startFree = async () => {
    if (!course) return;
    try {
      await enrollFreeFn({ data: { courseId: course.id } });
      toast.success("Enrolled — let's start learning!");
      const firstPlayable =
        choosePlayableResumeLessonId(lessons, [], new Set(lessons.map((lesson) => lesson.id))) ??
        lessons[0]?.id;
      if (firstPlayable) setActiveLessonId(firstPlayable);
      setEnrollCelebration(true);
      qc.invalidateQueries({ queryKey: ["enrollment", course.id, user?.id] });
      qc.invalidateQueries({ queryKey: ["enrollments"] });
      logDailyFn({
        data: {
          actions_count: 1,
          features_used: ["course-enrollment"],
          xp_earned: 20,
          notes: `Enrolled in course: ${course.title}`,
        },
      }).catch(() => {});
      if (firstPlayable)
        markStarted({ data: { courseId: course.id, lessonId: firstPlayable } }).catch(() => {});
    } catch (e: any) {
      toast.error(e?.message ?? "Could not enroll");
    }
  };

  const toggleComplete = async (lessonId: string) => {
    if (!user || !course) return;
    if (!isEnrolled) return toast.error("Enroll first to track progress");
    const isDone = completed.has(lessonId);
    const { error } = await supabase
      .from("lesson_progress")
      .upsert(
        { user_id: user.id, course_id: course.id, lesson_id: lessonId, completed: !isDone },
        { onConflict: "user_id,lesson_id" },
      );
    if (error) return toast.error(error.message);
    toast.success(!isDone ? "Lesson completed!" : "Marked as not done");

    if (!isDone) {
      if (completed.size === 2) {
        setShowCertNudge(true);
      }
      awardXPFn({ data: { userId: user.id, amount: 10 } })
        .then((res) => {
          if (res.success) {
            toast.success(`+10 XP Earned! Streak: ${res.streak} days`);
            qc.invalidateQueries({ queryKey: ["profile-mini", user.id] });
          }
        })
        .catch(() => {});
      logDailyFn({
        data: { actions_count: 1, features_used: ["lesson-completion"], xp_earned: 10 },
      }).catch(() => {});
    }

    qc.invalidateQueries({ queryKey: ["progress", course.id, user.id] });
    recompute({ data: { courseId: course.id } })
      .then(() => {
        qc.invalidateQueries({ queryKey: ["enrollment", course.id, user.id] });
        qc.invalidateQueries({ queryKey: ["enrollments", user.id] });
      })
      .catch(() => {});
  };

  if (courseQuery.isLoading) {
    return (
      <AppShell>
        <CourseDetailSkeleton />
      </AppShell>
    );
  }

  if (courseQuery.error || !course) {
    return (
      <AppShell>
        <div className="p-10 text-center space-y-4">
          <div className="w-32 h-32 mx-auto">
            <img
              src="/illustrations/Interactive_Play_and_Pause_button.svg"
              loading="lazy"
              alt=""
              className="w-full h-full"
            />
          </div>
          <p className="text-sm text-muted-foreground">Course not found.</p>
          <Link to="/courses" className="text-primary text-sm underline mt-2 inline-block">
            Back to courses
          </Link>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <Dialog open={showCertNudge} onOpenChange={setShowCertNudge}>
        <DialogContent className="max-w-md rounded-3xl p-6 text-center">
          <DialogHeader className="flex flex-col items-center">
            <div className="h-16 w-16 rounded-2xl bg-indigo-500/10 flex items-center justify-center mb-4">
              <Award className="h-8 w-8 text-primary animate-pulse" />
            </div>
            <DialogTitle className="text-2xl font-bold tracking-tight">
              Ready to Get Certified?
            </DialogTitle>
            <DialogDescription className="text-muted-foreground mt-2">
              You've just completed your 3rd lesson! To earn official verifiable certificates with
              QR codes for this course and boost your CV, upgrade to a premium plan.
            </DialogDescription>
          </DialogHeader>

          <div className="bg-muted/50 rounded-2xl p-4 my-4 flex items-center gap-3 text-left">
            <Trophy className="h-5 w-5 text-amber-500 shrink-0" />
            <div className="text-xs">
              <span className="font-semibold block text-foreground">Verified Certificates</span>
              Stand out on LinkedIn and impress recruiters with verifiable achievements.
            </div>
          </div>

          <DialogFooter className="flex flex-col sm:flex-row gap-2 pt-2">
            <Button
              variant="outline"
              className="rounded-xl flex-1"
              onClick={() => setShowCertNudge(false)}
            >
              Keep Learning
            </Button>
            <Link to="/pricing" className="flex-1">
              <Button className="rounded-xl w-full bg-gradient-to-r from-[#1D4ED8] to-[#00A6FB] text-white shadow-lg font-bold">
                Upgrade Now
              </Button>
            </Link>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Full Interactive Certificate Preview & Admin/Creator Template Studio */}
      {canManageCertTemplate && (
        <Dialog open={certPreviewOpen} onOpenChange={setCertPreviewOpen}>
          <DialogContent className="w-[calc(100vw-1rem)] max-w-5xl max-h-[92vh] overflow-y-auto p-0 bg-card border-border rounded-2xl shadow-2xl">
            <DialogHeader className="px-4 sm:px-6 py-4 bg-gradient-to-r from-[#0A1128] via-[#1E40AF] to-[#1D4ED8] text-white sticky top-0 z-30">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div>
                  <DialogTitle className="text-base sm:text-lg font-display font-bold flex items-center gap-2 text-white">
                    <Award className="h-5 w-5 text-[#FF8A45]" />
                    Full Certificate Studio &amp; Live Editor
                  </DialogTitle>
                  <DialogDescription className="text-xs text-[#DBEAFE]/90 mt-0.5">
                    Edit text, signatories, seals, borders, logo &amp; colors live — unified single-stage preview &amp; export.
                  </DialogDescription>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Switch course certificate template"
                    className="h-8 rounded-lg border border-white/25 bg-[#0A1128] text-white px-2.5 text-xs cursor-pointer max-w-[230px]"
                    value={(course as any)?.certificate_template_id ?? ""}
                    onChange={(e) => {
                      const nextId = e.target.value || null;
                      void updateCourseTemplate(nextId);
                      const found = (certTemplatesQuery.data ?? []).find((t: any) => t.id === nextId);
                      if (found) {
                        setTplDraft({
                          id: found.id,
                          name: found.name || "",
                          title_text: found.title_text || "Certificate of Completion",
                          subtitle:
                            found.subtitle ||
                            "has successfully satisfied all curriculum benchmarks and verified practical evaluations in",
                          signatory_name: found.signatory_name || course?.instructor || "Learnify AI",
                          signatory_title: found.signatory_title || "Academic Director",
                          second_signatory_name: "",
                          second_signatory_title: "Course Mentor",
                          honors_distinction: "Verified Technical Mastery",
                          logo_url: "/assets/learnify-logo.png",
                          bg_color: found.bg_color || "#FDFBF7",
                          accent_color: found.accent_color || "#1D4ED8",
                          accent_color_2: found.accent_color_2 || "#FF8A45",
                          text_color: found.text_color || "#0A1128",
                          useCustomColors: false,
                        });
                      }
                    }}
                  >
                    <option value="">Default Platform Certificate (Automatic)</option>
                    {(certTemplatesQuery.data ?? []).map((t: any) => (
                      <option key={t.id} value={t.id}>
                        {t.name} {t.is_default ? "(Default)" : ""}
                      </option>
                    ))}
                  </select>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={startNewCustomCertDraft}
                    className="h-8 text-xs font-semibold gap-1 bg-white/15 hover:bg-white/25 text-white border border-white/25 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" /> New Template
                  </Button>
                </div>
              </div>
            </DialogHeader>

            <div className="p-4 sm:p-6 space-y-5">
              {/* Saved Template Name + Quick Metadata Strip */}
              {tplDraft && (isAdmin || !tplDraft.id || certTemplatesQuery.data?.some((t: any) => t.id === tplDraft.id && t.created_by === user?.id)) && (
                <div className="rounded-2xl border border-[#1D4ED8]/25 bg-[#1D4ED8]/[0.04] p-3.5 sm:p-4 flex flex-wrap items-end justify-between gap-3">
                  <div className="space-y-1 flex-1 min-w-[200px]">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      Saved Template Name
                    </span>
                    <Input
                      value={tplDraft.name}
                      onChange={(e) => setTplDraft({ ...tplDraft, name: e.target.value })}
                      className="h-8 text-xs font-semibold bg-background"
                      placeholder="e.g. Executive Engineering Certificate"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <Badge variant="outline" className="text-[10px]">
                      {tplDraft.id ? "Editing Saved DB Template" : "New Unsaved Custom Template"}
                    </Badge>
                    <Link
                      to={isAdmin ? "/admin/content" : "/studio"}
                      className="text-xs text-[#1D4ED8] hover:underline font-semibold"
                    >
                      Open Admin Templates →
                    </Link>
                  </div>
                </div>
              )}

              {/* SINGLE UNIFIED LIVE EDITABLE GUILLOCHE CERTIFICATE STAGE */}
              <EngravedCertificateTemplate
                initialRecipientName="Priya Sharma (Sample Learner)"
                initialCourseTitle={course?.title || "Verified Course"}
                initialHeading={tplDraft?.title_text || "Certificate of Completion"}
                initialSubtitle={
                  tplDraft?.subtitle ||
                  "has successfully satisfied all curriculum benchmarks and verified practical evaluations in"
                }
                initialSignatoryName={tplDraft?.signatory_name || course?.instructor || "Learnify AI"}
                initialSignatoryTitle={tplDraft?.signatory_title || "Academic Director"}
                initialSecondSignatoryName={tplDraft?.second_signatory_name || ""}
                initialSecondSignatoryTitle={tplDraft?.second_signatory_title || "Course Mentor"}
                initialHonorsDistinction={tplDraft?.honors_distinction || "Verified Technical Mastery"}
                logoUrl={tplDraft?.logo_url || "/assets/learnify-logo.png"}
                customPalette={
                  tplDraft
                    ? {
                        surface: tplDraft.bg_color,
                        accent: tplDraft.accent_color,
                        ink: tplDraft.text_color,
                        enabled: tplDraft.useCustomColors,
                      }
                    : undefined
                }
                initialTheme="parchment"
                defaultEditing={Boolean(canManageCertTemplate)}
                allowCustomize={Boolean(
                  isAdmin ||
                    !tplDraft?.id ||
                    certTemplatesQuery.data?.some(
                      (t: any) => t.id === tplDraft.id && t.created_by === user?.id,
                    ),
                )}
                allowDownload={isAdmin}
                isDemo={true}
                onDraftChange={(next) => {
                  setTplDraft((prev) => {
                    if (!prev) return prev;
                    if (
                      prev.title_text === next.heading &&
                      prev.subtitle === next.subtitle &&
                      prev.signatory_name === next.signatoryName &&
                      prev.signatory_title === next.signatoryTitle &&
                      prev.second_signatory_name === next.secondSignatoryName &&
                      prev.second_signatory_title === next.secondSignatoryTitle &&
                      prev.honors_distinction === next.honorsDistinction &&
                      prev.logo_url === next.logoUrl &&
                      prev.bg_color === next.surfaceColor &&
                      prev.accent_color === next.accentColor &&
                      prev.text_color === next.inkColor &&
                      prev.useCustomColors === next.useCustomPalette
                    ) {
                      return prev;
                    }
                    return {
                      ...prev,
                      title_text: next.heading,
                      subtitle: next.subtitle,
                      signatory_name: next.signatoryName,
                      signatory_title: next.signatoryTitle,
                      second_signatory_name: next.secondSignatoryName,
                      second_signatory_title: next.secondSignatoryTitle,
                      honors_distinction: next.honorsDistinction,
                      logo_url: next.logoUrl,
                      bg_color: next.surfaceColor,
                      accent_color: next.accentColor,
                      text_color: next.inkColor,
                      useCustomColors: next.useCustomPalette,
                    };
                  });
                }}
              />
            </div>

            <DialogFooter className="px-6 py-4 border-t border-border/60 flex items-center justify-between gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setCertPreviewOpen(false)}>
                Close
              </Button>
              {tplDraft && (
                <Button
                  type="button"
                  size="sm"
                  disabled={savingTemplate}
                  onClick={saveCertTemplateDraft}
                  className="bg-[#1D4ED8] hover:bg-[#1E40AF] text-white gap-1.5"
                >
                  {savingTemplate && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {tplDraft.id ? "Save Template Changes" : "Save & Assign New Template"}
                </Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {course && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Course",
              name: course.title,
              description: course.description || "Intelligent tech certification course.",
              provider: {
                "@type": "Organization",
                name: "Learnify AI",
                sameAs: "https://learnifyaitool.vercel.app",
              },
            }),
          }}
        />
      )}
      <CelebrationOverlay
        show={enrollCelebration}
        title="You’re enrolled!"
        message={
          lessons.length ? "Your first lesson is ready." : "This course is now in your dashboard."
        }
        withSound
        durationMs={1400}
        onDone={() => setEnrollCelebration(false)}
      />
      <div className="px-4 sm:px-6 lg:px-10 py-6 pb-24 md:pb-32 max-w-7xl mx-auto space-y-6">
        <Link
          to="/courses"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Back to courses
        </Link>

        <div className="mt-4 flex flex-wrap items-center gap-2" data-tour="course-header">
          <Badge variant="secondary">{course.category}</Badge>
          <Badge variant="outline">{course.level}</Badge>
          {(() => {
            const dur = formatCourseDuration(course.duration_minutes);
            return (
              <>
                <span className="text-xs text-muted-foreground flex items-center gap-1 font-medium bg-muted/40 px-2.5 py-0.5 rounded-full border border-border/40">
                  <Clock className="h-3 w-3 text-primary" /> {dur.totalDuration}
                </span>
                <span className="text-xs text-muted-foreground flex items-center gap-1.5 font-medium bg-muted/40 px-2.5 py-0.5 rounded-full border border-border/40">
                  <Calendar className="h-3 w-3 text-[#1D4ED8] dark:text-[#00A6FB]" /> {dur.schedulePace}
                </span>
              </>
            );
          })()}
          <div className="ml-auto flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => startTour(COURSE_GUIDE_TOUR)}
              className="h-7 px-2.5 text-[11px] font-semibold gap-1 border-[#1D4ED8]/30 text-[#1D4ED8] dark:text-[#38BDF8] hover:bg-[#1D4ED8]/10 cursor-pointer rounded-full"
              title="Start interactive cursor-guided walkthrough for this screen"
            >
              <Compass className="h-3 w-3" /> Interactive Guide
            </Button>
            <span className="text-xs font-semibold">
              {isEnrolled || isEnrollmentActive ? "Purchased" : inr(Number(course.price_inr))}
            </span>
          </div>
        </div>

        <div className="mt-3 flex items-center gap-3">
          {getCourseBrands(course.slug, course.title).map((b) => (
            <div key={b} className="p-2 rounded-xl bg-card border border-border/70 shadow-sm shrink-0">
              <CourseBrandLogo brand={b} size={32} />
            </div>
          ))}
          <h1 className="text-2xl sm:text-3xl font-display font-bold tracking-tight">
            {course.title}
          </h1>
        </div>
        <p className="text-muted-foreground mt-1 text-sm max-w-3xl">{course.description}</p>
        <p className="text-xs text-muted-foreground mt-2">
          By{" "}
          {course.created_by ? (
            <Link
              to="/creators/$id"
              params={{ id: course.created_by }}
              className="text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
            >
              {course.instructor}
            </Link>
          ) : (
            course.instructor
          )}
        </p>

        {/* Enrolled learners profile icons (click to open read-only public profile) */}
        {learnersQuery.data && learnersQuery.data.learners?.length > 0 && (
          <div className="mt-3 flex items-center">
            <div className="flex -space-x-2">
              {learnersQuery.data.learners
                .slice(0, 5)
                .map(
                  (
                    l: { user_id: string; avatar_url: string | null; full_name: string | null },
                    i: number,
                  ) => {
                    const displayName = l.full_name || "Learner";
                    const imgEl = (
                      <img
                        src={l.avatar_url || getRealHumanAvatar(displayName + (l.user_id || i))}
                        alt={displayName}
                        className="h-7 w-7 rounded-full border-2 border-card bg-muted object-cover transition-transform hover:scale-110"
                      />
                    );
                    if (!l.user_id) {
                      return (
                        <div key={i} className="h-7 w-7 rounded-full overflow-hidden">
                          {imgEl}
                        </div>
                      );
                    }
                    return (
                      <Link
                        key={l.user_id}
                        to="/u/$id"
                        params={{ id: l.user_id }}
                        title={`View ${displayName}'s profile`}
                        className="relative rounded-full hover:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      >
                        {imgEl}
                      </Link>
                    );
                  },
                )}
            </div>
          </div>
        )}

        {/* Enrollment CTA */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {isEnrolled ? (
            <Badge className="bg-[#1D4ED8] hover:bg-[#1D4ED8] text-white">
              Enrolled · Continue learning
            </Badge>
          ) : isFree ? (
            <Button onClick={startFree}>
              <PlayCircle className="h-4 w-4" /> Start free course
            </Button>
          ) : inCart ? (
            <Button onClick={() => navigate({ to: "/cart" })}>
              <ShoppingCart className="h-4 w-4" /> View cart
            </Button>
          ) : (
            <Button onClick={addToCart}>
              <ShoppingCart className="h-4 w-4" /> Add to cart · {inr(Number(course.price_inr))}
            </Button>
          )}
          {!hasFullAccess && !isFree && (
            <p className="text-xs text-muted-foreground">
              Preview lessons are free. Enroll to unlock all lessons, tests, certificate, and AI
              tools.
            </p>
          )}
          {canManageCertTemplate && certTemplatesQuery.data && (
            <div data-tour="cert-template-card" className="mt-3 p-3.5 rounded-2xl border border-[#DBEAFE] dark:border-border/70 bg-card/85 backdrop-blur space-y-3 text-left shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-foreground">
                <span className="flex items-center gap-1.5">
                  <Award className="h-4 w-4 text-[#1D4ED8]" /> Certificate Template
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#1D4ED8]/12 text-[#1D4ED8] dark:text-[#38BDF8] uppercase tracking-wider font-bold">
                    {isAdmin ? "Admin Access" : "Creator Mode"}
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={openFullCertPreview}
                    className="h-7 px-2.5 text-[11px] font-semibold gap-1 border-[#1D4ED8]/35 text-[#1D4ED8] dark:text-[#38BDF8] hover:bg-[#1D4ED8]/10 cursor-pointer"
                  >
                    <Eye className="h-3 w-3" /> Full Preview &amp; Edit
                  </Button>
                  <Link
                    to={isAdmin ? "/admin/content" : "/studio"}
                    className="text-[11px] font-semibold text-[#1D4ED8] hover:underline"
                  >
                    Studio Designer
                  </Link>
                </div>
              </div>

              {(() => {
                const selectedId = (course as any)?.certificate_template_id ?? "";
                const selectedTpl =
                  certTemplatesQuery.data.find((t: any) => t.id === selectedId) ||
                  certTemplatesQuery.data.find((t: any) => t.is_default) ||
                  certTemplatesQuery.data[0];

                const bg = (selectedTpl as any)?.bg_color || "#F8FAFC";
                const accent = (selectedTpl as any)?.accent_color || "#1D4ED8";
                const accent2 = (selectedTpl as any)?.accent_color_2 || "#FF8A45";
                const ink = (selectedTpl as any)?.text_color || "#0A1128";
                const titleTxt =
                  (selectedTpl as any)?.title_text || "Certificate of Achievement";
                const subTxt =
                  (selectedTpl as any)?.subtitle || course?.title || "Verified Course Mastery";
                const sigName =
                  (selectedTpl as any)?.signatory_name ||
                  course?.instructor ||
                  "Learnify AI";

                return (
                  <div className="grid grid-cols-1 sm:grid-cols-[170px_1fr] gap-3 items-center">
                    {/* Small Live Certificate Preview — Click for Full Preview */}
                    <button
                      type="button"
                      onClick={openFullCertPreview}
                      title="Click to open Full Certificate Preview & Edit"
                      className="relative aspect-[1.42/1] w-full max-w-[200px] rounded-xl overflow-hidden shadow-sm border p-2.5 flex flex-col justify-between select-none text-left group/cert cursor-pointer hover:ring-2 hover:ring-[#1D4ED8]/50 transition-all"
                      style={{
                        background: bg,
                        color: ink,
                        borderColor: accent,
                      }}
                    >
                      <div
                        className="absolute inset-1 rounded-lg border pointer-events-none"
                        style={{ borderColor: `${accent}55` }}
                      />
                      <div className="relative flex items-center justify-between gap-1 w-full">
                        <span
                          className="text-[7px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded"
                          style={{ background: `${accent}18`, color: accent }}
                        >
                          Learnify AI
                        </span>
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ background: accent2 }}
                        />
                      </div>
                      <div className="relative text-center space-y-0.5 px-1 w-full">
                        <p
                          className="text-[9px] font-bold uppercase tracking-wider truncate"
                          style={{ color: accent }}
                        >
                          {titleTxt}
                        </p>
                        <p className="text-[11px] font-display font-extrabold truncate">
                          Learner Name
                        </p>
                        <p className="text-[7.5px] opacity-75 truncate">{subTxt}</p>
                      </div>
                      <div className="relative flex items-center justify-between text-[7px] opacity-80 pt-1 border-t border-current/15 w-full">
                        <span className="truncate max-w-[85px] font-semibold">{sigName}</span>
                        <span
                          className="font-mono font-bold px-1 rounded"
                          style={{ background: `${accent}20`, color: accent }}
                        >
                          QR
                        </span>
                      </div>
                      <span className="absolute inset-0 bg-[#0A1128]/50 opacity-0 group-hover/cert:opacity-100 transition-opacity flex items-center justify-center text-[10px] font-bold text-white gap-1">
                        <Eye className="h-3.5 w-3.5" /> Full Preview
                      </span>
                    </button>

                    <div className="space-y-1.5 min-w-0">
                      <select
                        aria-label="Select Certificate Template"
                        className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs w-full cursor-pointer font-medium"
                        value={selectedId}
                        onChange={(e) => updateCourseTemplate(e.target.value || null)}
                      >
                        <option value="">Default Platform Certificate (Automatic)</option>
                        {certTemplatesQuery.data.map((t: any) => (
                          <option key={t.id} value={t.id}>
                            {t.name} {t.is_default ? "(Default)" : ""}
                          </option>
                        ))}
                      </select>
                      <p className="text-[11px] text-muted-foreground leading-snug">
                        {isAdmin
                          ? "Admin scope: preview & assign any platform or creator certificate template."
                          : "Creator scope: assign platform defaults or your custom certificate templates to this course."}
                      </p>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}
          {!canManageCertTemplate && (
            <div className="mt-2.5 flex items-center gap-2 text-xs text-muted-foreground bg-muted/40 px-3 py-1.5 rounded-xl border border-border/50">
              <Award className="h-4 w-4 text-amber-500 shrink-0" />
              <span>Official Learnify AI Completion Certificate Included</span>
            </div>
          )}
          {isFree && !isEnrolled && (
            <p className="text-xs text-muted-foreground">
              This course is completely free. Start learning to unlock tests, certificate, and AI
              tools.
            </p>
          )}
        </div>

        {isEnrollmentActive && (
          <div className="mt-4">
            <div className="flex items-center justify-between text-xs text-muted-foreground mb-1.5">
              <span>Your progress</span>
              <span>
                {completed.size} / {lessons.length} lessons · {pct}%
              </span>
            </div>
            <Progress value={pct} className="h-2" />
          </div>
        )}
        {isEnrolled && !isEnrollmentActive && (
          <div className="mt-4">
            <div className="flex items-center justify-between text-xs text-muted-foreground mb-1.5">
              <span>Enrollment pending</span>
              <span className="text-amber-500">Payment verification in progress</span>
            </div>
            <Progress value={0} className="h-2" />
          </div>
        )}

        <div className="mt-4 grid grid-cols-1 lg:grid-cols-[1fr_340px] xl:grid-cols-[1fr_380px] gap-6">
          {/* Main Column: Video Player (MP4 only) OR Learnify (Watch & Code) */}
          <div className="space-y-4 min-w-0" data-tour="course-player">
            {active && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <h2 className="font-semibold text-base truncate">{cleanLessonTitle(active.title)}</h2>
                  {active.is_preview && !hasFullAccess && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary/10 text-primary font-medium shrink-0">
                      Preview
                    </span>
                  )}
                </div>
                {!hasPlayablePlayerVideo && isTechCourse && (
                  <Badge variant="outline" className="bg-[#1D4ED8]/10 text-[#1D4ED8] dark:text-[#38BDF8] border-[#1D4ED8]/30 text-xs font-mono">
                    <Sparkles className="h-3 w-3 mr-1 text-[#FF8A45]" />
                    Learnify AI (Watch &amp; Code)
                  </Badge>
                )}
              </div>
            )}
            {hasPlayablePlayerVideo && activeVideo?.ok && !playerLoadFailed ? (
              <div className="aspect-video rounded-2xl border bg-black overflow-hidden shadow-xl">
                <CoursePlayer
                  key={`${active?.id}-${playerRetry}-${isAdmin}-${user?.id}`}
                  mode="advanced"
                  url={activeVideo.src}
                  thumbnailUrl={
                    getEffectiveCourseCover(course?.slug, course?.cover_url) ?? undefined
                  }
                  startSeconds={activeProgress?.watched_seconds ?? 0}
                  restrictDownload={!isAdmin && user?.id !== course?.created_by}
                  restrictSpeed={false}
                  onError={() => setPlayerLoadFailed(true)}
                  onReady={() => setPlayerLoadFailed(false)}
                  onProgress={handlePlayerProgress}
                  onEnded={() => {
                    if (!active) return;
                    const idx = lessons.findIndex((l) => l.id === active.id);
                    const next = lessons[idx + 1];
                    if (next && unlocked.has(next.id)) {
                      setTimeout(() => setActiveLessonId(next.id), 800);
                    }
                  }}
                  transcriptEntries={transcriptEntries}
                  lessonId={active?.id}
                  courseId={course?.id}
                  quiz={lessonQuiz}
                  title={course?.title || ""}
                  lessons={lessons.map((l) => ({
                    id: l.id,
                    title: cleanLessonTitle(l.title),
                    duration: l.duration_minutes
                      ? `${Math.floor(l.duration_minutes / 60)}:${(l.duration_minutes % 60).toString().padStart(2, "0")}`
                      : "0:00",
                    completed: completed.has(l.id),
                  }))}
                  currentLessonId={active?.id || ""}
                  onLessonClick={(id) => setActiveLessonId(id)}
                  onComplete={(lessonId) => {
                    if (user && !completed.has(lessonId)) {
                      toggleComplete(lessonId);
                    }
                  }}
                />
              </div>
            ) : playerLoadFailed ? (
              <div className="aspect-video rounded-2xl border bg-card/80 flex items-center justify-center">
                <VideoFallback
                  message="We could not load this lesson video. You can retry or continue reading the lesson notes and resources below."
                  reason="load-failed"
                  canRetry={true}
                  onRetry={() => {
                    setPlayerLoadFailed(false);
                    setPlayerRetry((r) => r + 1);
                  }}
                  isAdmin={isAdmin || isCreator}
                />
              </div>
            ) : !isTechCourse ? (
              <div className="rounded-2xl border border-[#DBEAFE] dark:border-border bg-card/85 flex items-center justify-center p-6 min-h-[260px]">
                <VideoFallback
                  message="This course focuses on concepts, reflection, and structured study guides."
                  reason="missing-url"
                  canRetry={false}
                  onRetry={() => setPlayerRetry((r) => r + 1)}
                  isAdmin={isAdmin || isCreator}
                />
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-800 bg-[#0e111a] overflow-hidden shadow-2xl">
                <ScrimbaWorkspace
                  courseTitle={course?.title || "Fullstack Path"}
                  lessonTitle={active?.title || "Interactive Lesson"}
                  instructorName={course?.instructor || "Tom Chant"}
                  injectedCode={activeLessonCode}
                  injectedLang={activeLessonLang}
                  activeVideoTime={activeProgress?.watched_seconds ?? 0}
                  isStandAlonePlayer={true}
                />
              </div>
            )}

            {active && (
              <div id="lesson-content-section" data-tour="lesson-tabs" className="rounded-2xl border bg-card p-4 sm:p-5 shadow-card space-y-4 scroll-mt-20">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">
                      {formatLessonTime(active.duration_minutes)}
                      {active.is_preview && !hasFullAccess ? " · Free preview" : ""}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {(() => {
                      const currIdx = lessons.findIndex((l) => l.id === active.id);
                      const prevL = currIdx > 0 ? lessons[currIdx - 1] : null;
                      const nextL = currIdx >= 0 && currIdx < lessons.length - 1 ? lessons[currIdx + 1] : null;
                      return (
                        <>
                          {prevL && unlocked.has(prevL.id) && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setActiveLessonId(prevL.id)}
                              className="min-h-[38px] text-xs gap-1 cursor-pointer"
                            >
                              <ChevronLeft className="h-3.5 w-3.5" />
                              <span className="hidden sm:inline">Prev</span>
                            </Button>
                          )}
                          <Button
                            onClick={() => toggleComplete(active.id)}
                            variant={completed.has(active.id) ? "secondary" : "default"}
                            size="sm"
                            className={cn(
                              "min-h-[38px] cursor-pointer font-semibold",
                              !completed.has(active.id) &&
                                "bg-[#1D4ED8] hover:bg-[#1E40AF] text-white",
                            )}
                          >
                            {completed.has(active.id) ? (
                              <>
                                <CheckCircle2 className="h-4 w-4 text-[#1D4ED8]" /> Completed
                              </>
                            ) : (
                              <>
                                <PlayCircle className="h-4 w-4" /> Mark complete
                              </>
                            )}
                          </Button>
                          {nextL && unlocked.has(nextL.id) && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setActiveLessonId(nextL.id)}
                              className="min-h-[38px] text-xs gap-1 border-[#1D4ED8]/35 text-[#1E40AF] dark:text-emerald-300 hover:bg-[#1D4ED8]/10 cursor-pointer"
                            >
                              <span className="hidden sm:inline">Next</span>
                              <ChevronRight className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </>
                      );
                    })()}
                  </div>
                </div>
                <LessonAiTabs
                  key={active.id}
                  courseId={course.id}
                  courseTitle={course.title}
                  courseSlug={course.slug}
                  lesson={active}
                  initialTab={initialTab}
                  hasToolAccess={hasFullAccess}
                  isTechCourse={isTechCourse}
                  transcript={transcriptText}
                />

                <LessonSocial lessonId={active.id} />
              </div>
            )}
          </div>

          {/* Right Sidebar: Course Details & Curriculum */}
          <div className="space-y-6">
              {/* Course Summary Card */}
              <div data-tour="course-details" className="rounded-2xl border border-border/80 bg-card p-5 shadow-sm space-y-4">
              <h3 className="font-display font-bold text-sm text-foreground">Course Details</h3>
              <div className="grid grid-cols-2 gap-3 text-xs">
                {(() => {
                  const dur = formatCourseDuration(course.duration_minutes);
                  return (
                    <>
                      <div className="rounded-xl bg-muted/30 border border-border/40 p-3">
                        <span className="text-muted-foreground block mb-0.5 text-[11px] font-medium">
                          Duration
                        </span>
                        <span className="font-bold flex items-center gap-1.5 text-foreground">
                          <Clock className="h-3.5 w-3.5 text-primary shrink-0" />
                          {dur.totalDuration}
                        </span>
                      </div>
                      <div className="rounded-xl bg-muted/30 border border-border/40 p-3">
                        <span className="text-muted-foreground block mb-0.5 text-[11px] font-medium">
                          Pace & Schedule
                        </span>
                        <span className="font-bold text-foreground text-[11px] truncate block" title={dur.schedulePace}>
                          {dur.schedulePace}
                        </span>
                      </div>
                    </>
                  );
                })()}
                <div className="rounded-xl bg-muted/30 border border-border/40 p-3">
                  <span className="text-muted-foreground block mb-0.5 text-[11px] font-medium">
                    Level
                  </span>
                  <span className="font-bold capitalize text-foreground">{course.level}</span>
                </div>
                <div className="rounded-xl bg-muted/30 border border-border/40 p-3">
                  <span className="text-muted-foreground block mb-0.5 text-[11px] font-medium">
                    Category
                  </span>
                  <span className="font-bold capitalize text-foreground">{course.category}</span>
                </div>
                <div className="rounded-xl bg-muted/30 border border-border/40 p-3 col-span-2 flex items-center justify-between">
                  <span className="text-muted-foreground text-[11px] font-medium">
                    Total Curriculum
                  </span>
                  <span className="font-bold text-foreground">{lessons.length} structured lessons</span>
                </div>
              </div>
            </div>

            {/* Lesson list */}
            <div data-tour="course-syllabus" className="rounded-2xl border border-border/80 bg-card shadow-sm overflow-hidden">
              <div className="px-4 py-3 border-b border-border/60 bg-muted/20">
                <h3 className="font-display font-bold text-sm text-foreground">Course content</h3>
                <p className="text-[11px] text-muted-foreground font-medium">
                  {lessons.length} lessons
                </p>
              </div>
              <ul className="divide-y divide-border/60 max-h-[60vh] overflow-y-auto">
                {lessons.map((l, i) => {
                  const isUnlocked = unlocked.has(l.id);
                  const isDone = completed.has(l.id);
                  const isActive = activeLessonId === l.id;
                  return (
                    <li key={l.id}>
                      <button
                        onClick={() => isUnlocked && setActiveLessonId(l.id)}
                        disabled={!isUnlocked}
                        className={cn(
                          "w-full text-left px-4 py-3 flex items-center gap-3 transition",
                          isActive && "bg-primary/10 border-l-4 border-primary",
                          isUnlocked
                            ? "hover:bg-accent cursor-pointer"
                            : "opacity-50 cursor-not-allowed",
                        )}
                      >
                        <div className="shrink-0">
                          {!isUnlocked ? (
                            <Lock className="h-4 w-4 text-muted-foreground" />
                          ) : isDone ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                          ) : (
                            <Circle className="h-4 w-4 text-muted-foreground" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div
                            className={cn(
                              "text-sm truncate font-medium text-foreground",
                              isActive && "font-bold text-primary",
                            )}
                          >
                            {i + 1}. {cleanLessonTitle(l.title)}
                          </div>
                          <div className="text-[11px] text-muted-foreground flex items-center gap-2 mt-0.5">
                            <Clock className="h-3 w-3 text-primary" />{" "}
                            {formatLessonTime(l.duration_minutes)}
                            {l.is_preview && !hasFullAccess && (
                              <Badge
                                variant="outline"
                                className="text-[9px] py-0 border-primary/30 text-primary"
                              >
                                Preview
                              </Badge>
                            )}
                          </div>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Instructor Profile Card */}
            <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-sm space-y-4">
              <h3 className="font-display font-bold text-sm text-foreground">Your Instructor</h3>
              <div className="flex items-center gap-3.5">
                {course.created_by ? (
                  <Link
                    to="/u/$id"
                    params={{ id: course.created_by }}
                    className="shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-full hover:opacity-90 transition-opacity"
                  >
                    {instructorProfile?.avatar_url ? (
                      <img
                        src={instructorProfile.avatar_url}
                        alt={instructorProfile.full_name || course.instructor}
                        className={cn(
                          "h-12 w-12 rounded-full object-cover shrink-0 shadow-sm",
                          getProfileBorderClass(instructorProfile.avatar_url) ||
                            "border-2 border-primary/30",
                        )}
                        loading="lazy"
                        decoding="async"
                      />
                    ) : (
                      <div className="h-12 w-12 rounded-full bg-primary/10 text-primary flex items-center justify-center font-display font-bold text-lg border-2 border-primary/30 shrink-0 shadow-sm">
                        {(instructorProfile?.full_name || course.instructor)
                          .charAt(0)
                          .toUpperCase()}
                      </div>
                    )}
                  </Link>
                ) : instructorProfile?.avatar_url ? (
                  <img
                    src={instructorProfile.avatar_url}
                    alt={instructorProfile.full_name || course.instructor}
                    className={cn(
                      "h-12 w-12 rounded-full object-cover shrink-0 shadow-sm",
                      getProfileBorderClass(instructorProfile.avatar_url) ||
                        "border-2 border-primary/30",
                    )}
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <div className="h-12 w-12 rounded-full bg-primary/10 text-primary flex items-center justify-center font-display font-bold text-lg border-2 border-primary/30 shrink-0 shadow-sm">
                    {(instructorProfile?.full_name || course.instructor).charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  {course.created_by ? (
                    <Link
                      to="/u/$id"
                      params={{ id: course.created_by }}
                      className="hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded inline-block max-w-full"
                    >
                      <h4 className="font-display font-bold text-sm text-foreground truncate">
                        {instructorProfile?.full_name || course.instructor}
                      </h4>
                    </Link>
                  ) : (
                    <h4 className="font-display font-bold text-sm text-foreground truncate">
                      {instructorProfile?.full_name || course.instructor}
                    </h4>
                  )}
                  <div className="flex items-center gap-1.5 mt-0.5 text-xs text-muted-foreground font-medium">
                    <Users className="h-3.5 w-3.5 text-primary" />
                    <span>{displaySubscribersCount.toLocaleString()} subscribers</span>
                  </div>
                  {instructorProfile?.email && (
                    <p className="text-xs text-foreground/80 truncate mt-0.5 font-medium">
                      {instructorProfile.email}
                    </p>
                  )}
                </div>
              </div>

              <Button
                onClick={toggleCreatorSub}
                variant={isSubscribed ? "outline" : "default"}
                size="sm"
                className="w-full rounded-full gap-1.5 font-bold cursor-pointer shadow-sm"
              >
                {isSubscribed ? (
                  <>
                    <BellOff className="h-3.5 w-3.5 text-muted-foreground" /> Subscribed
                  </>
                ) : (
                  <>
                    <Bell className="h-3.5 w-3.5" /> Subscribe
                  </>
                )}
              </Button>
              {instructorProfile?.bio ? (
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {instructorProfile.bio}
                </p>
              ) : (
                <p className="text-xs text-muted-foreground italic">
                  Expert instructor delivering high-quality learning experiences.
                </p>
              )}
              {instructorProfile?.social_links &&
                typeof instructorProfile.social_links === "object" && (
                  <div className="flex flex-wrap gap-2 pt-2 border-t text-xs">
                    {Object.entries(instructorProfile.social_links as Record<string, string>).map(
                      ([platform, url]) => (
                        <a
                          key={platform}
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-primary hover:underline capitalize"
                        >
                          {platform}
                        </a>
                      ),
                    )}
                  </div>
                )}
              </div>
            </div>
        </div>

        {course && user && isEnrolled && <AssignmentsPanel courseId={course.id} userId={user.id} />}

        {course && user && isEnrolled && (
          <FinalTestSection
            courseId={course.id}
            userId={user.id}
            allComplete={lessons.length > 0 && completed.size >= lessons.length}
          />
        )}
      </div>
    </AppShell>
  );
}

// ---------- YouTube helpers ----------

function VideoFallback({
  message,
  reason,
  canRetry,
  onRetry,
  isAdmin,
}: {
  message: string;
  reason?: "missing-url" | "invalid-url" | "load-failed";
  canRetry: boolean;
  onRetry: () => void;
  isAdmin?: boolean;
}) {
  if (reason === "missing-url") {
    return (
      <div className="max-w-md p-6 rounded-2xl bg-card/60 border border-border/70 backdrop-blur-md space-y-3 text-center">
        <div className="h-12 w-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto">
          <BookOpen className="h-6 w-6" />
        </div>
        <p className="font-display font-bold text-base text-foreground">Interactive & Reading Lesson</p>
        <p className="text-xs text-muted-foreground leading-relaxed">
          This lesson is designed for in-depth guided reading, interactive code exercises, notes, and AI tutor assistance. Explore the learning tabs below!
        </p>
        {isAdmin && (
          <div className="pt-2">
            <Button asChild size="sm" variant="outline" className="text-xs rounded-xl">
              <Link to="/studio">
                <NotebookPen className="h-3.5 w-3.5 mr-1" /> Attach / Edit Video
              </Link>
            </Button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-sm space-y-3 p-6 text-center">
      <AlertTriangle className="h-8 w-8 text-amber-500 mx-auto" />
      <p className="font-display font-bold text-sm text-foreground">Video Playback Notice</p>
      <p className="text-xs text-muted-foreground">{message}</p>
      <p className="text-[11px] text-muted-foreground/80">
        If this video is restricted or temporarily unavailable, try retrying or contact course support.
      </p>
      {canRetry && (
        <Button size="sm" variant="secondary" onClick={onRetry} className="rounded-xl mt-2">
          <RefreshCcw className="h-3.5 w-3.5 mr-1.5" /> Retry player
        </Button>
      )}
    </div>
  );
}

// ---------- AI Tutor + Playground tabs ----------

type Lesson = {
  id: string;
  title: string;
  description?: string | null;
};

function LessonAiTabs({
  courseId,
  courseTitle,
  courseSlug,
  lesson,
  initialTab,
  hasToolAccess,
  isTechCourse = true,
  transcript,
}: {
  courseId: string;
  courseTitle: string;
  courseSlug?: string;
  lesson: Lesson;
  initialTab?: CourseTab;
  hasToolAccess: boolean;
  isTechCourse?: boolean;
  transcript?: string;
}) {
  const helper = useServerFn(lessonAiHelper);
  const [summary, setSummary] = useState<string>("");
  const [exercise, setExercise] = useState<string>("");
  const [doubt, setDoubt] = useState<string>("");
  const [doubtQ, setDoubtQ] = useState<string>("");
  const [busy, setBusy] = useState<"" | "summary" | "exercise" | "doubt">("");
  const [speaking, setSpeaking] = useState(false);
  const synthRef = useRef<SpeechSynthesisUtterance | null>(null);

  const stripMarkdown = (raw: string) => {
    return raw
      .replace(/#+\s+/g, "")
      .replace(/[*_`~]/g, "")
      .replace(/\[([^\]]+)\]\([^\)]+\)/g, "$1")
      .replace(/-\s+/g, "")
      .trim();
  };

  const speak = (text: string) => {
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    if (!text) return;
    const cleanText = stripMarkdown(text);
    const utter = new SpeechSynthesisUtterance(cleanText);
    utter.lang = "en-US";
    utter.rate = 0.9;
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    synthRef.current = utter;
    window.speechSynthesis.speak(utter);
    setSpeaking(true);
  };

  const [activeTab, setActiveTab] = useState<CourseTab>(
    initialTab === "playground" && !isTechCourse ? "notes" : (initialTab ?? "notes"),
  );
  const [ideCode, setIdeCode] = useState<string | undefined>(undefined);
  const [ideLang, setIdeLang] = useState<string | undefined>(undefined);

  const lessonContent = (lesson as any).content_md || lesson.description || "";
  const getResourcesFn = useServerFn(getLessonResources);
  const resourcesQuery = useQuery({
    enabled: !!lesson?.id && !!courseId,
    queryKey: ["lesson-resources", lesson.id],
    queryFn: async () => {
      try {
        return await getResourcesFn({ data: { lessonId: lesson.id, courseId } });
      } catch {
        return { resources: [], locked: false };
      }
    },
    staleTime: 60_000,
  });
  // Give the visual blueprint the spoken video content too (capped so prompts stay fast)
  const visualContent =
    transcript && transcript.trim()
      ? `${lessonContent}\n\n[Video transcript]\n${transcript.slice(0, 6000)}`
      : lessonContent;

  const handleRunInIde = (code: string, language?: string) => {
    setIdeCode(code);
    if (language) setIdeLang(language.toLowerCase());
    setActiveTab("playground");
  };

  const run = async (action: "summary" | "exercise" | "doubt") => {
    setBusy(action);
    try {
      const res = await helper({
        data: {
          action,
          courseId,
          lessonId: lesson.id,
          courseTitle,
          lessonTitle: lesson.title,
          lessonDescription: lessonContent,
          question: action === "doubt" ? doubtQ : undefined,
        },
      });
      if (action === "summary") setSummary(res.content);
      if (action === "exercise") setExercise(res.content);
      if (action === "doubt") setDoubt(res.content);
    } catch (e: any) {
      toast.error(e?.message ?? "AI request failed");
    } finally {
      setBusy("");
    }
  };

  return (
    <Tabs value={activeTab} onValueChange={(val) => setActiveTab(val as any)} className="mt-2">
      <div className="w-full overflow-x-auto scrollbar-none pb-1">
        <TabsList className="inline-flex w-max items-center justify-start gap-1 p-1 bg-muted/40 rounded-xl border border-[#DBEAFE] dark:border-border/50">
          <TabsTrigger value="notes" className="gap-1.5 shrink-0 text-xs px-3 py-2 font-semibold cursor-pointer data-[state=active]:bg-[#1D4ED8] data-[state=active]:text-white rounded-lg">
            <NotebookPen className="h-3.5 w-3.5" /> Lesson Content &amp; Notes
          </TabsTrigger>
          {isTechCourse && (
            <TabsTrigger value="playground" className="gap-1.5 shrink-0 text-xs px-3 py-2 font-semibold cursor-pointer data-[state=active]:bg-[#1D4ED8] data-[state=active]:text-white rounded-lg">
              <Code2 className="h-3.5 w-3.5" /> Code IDE &amp; Playground
            </TabsTrigger>
          )}
          {hasToolAccess && (
            <>
              <TabsTrigger value="summary" className="gap-1.5 shrink-0 text-xs px-3 py-2 font-semibold cursor-pointer data-[state=active]:bg-[#1D4ED8] data-[state=active]:text-white rounded-lg">
                <Sparkles className="h-3.5 w-3.5" /> Summary
              </TabsTrigger>
              <TabsTrigger value="doubt" className="gap-1.5 shrink-0 text-xs px-3 py-2 font-semibold cursor-pointer data-[state=active]:bg-[#1D4ED8] data-[state=active]:text-white rounded-lg">
                <Send className="h-3.5 w-3.5" /> Ask AI
              </TabsTrigger>
              <TabsTrigger value="exercise" className="gap-1.5 shrink-0 text-xs px-3 py-2 font-semibold cursor-pointer data-[state=active]:bg-[#1D4ED8] data-[state=active]:text-white rounded-lg">
                <PlayCircle className="h-3.5 w-3.5" /> {isTechCourse ? "AI Exercise" : "Case Study & Practice"}
              </TabsTrigger>
              <TabsTrigger value="visual" className="gap-1.5 shrink-0 text-xs px-3 py-2 font-semibold cursor-pointer data-[state=active]:bg-[#1D4ED8] data-[state=active]:text-white rounded-lg">
                <Brain className="h-3.5 w-3.5" /> Visual Blueprint
              </TabsTrigger>
            </>
          )}
        </TabsList>
      </div>

      <TabsContent
        value="notes"
        forceMount
        className={cn("pt-4 space-y-4", activeTab !== "notes" && "hidden")}
      >
        {lessonContent && (
          <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
            <Button variant="outline" size="sm" onClick={() => speak(lessonContent)} className="text-xs h-8 border-[#1D4ED8]/30 hover:bg-[#1D4ED8]/10 cursor-pointer">
              {speaking ? <VolumeX className="h-3.5 w-3.5 mr-1 text-[#FF8A45]" /> : <Volume2 className="h-3.5 w-3.5 mr-1 text-[#1D4ED8]" />}
              {speaking ? "Stop Narration" : "Listen to Notes"}
            </Button>
            {isTechCourse && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setActiveTab("playground")}
                className="text-xs h-8 text-[#1E40AF] dark:text-emerald-300 hover:bg-[#1D4ED8]/10 gap-1 font-semibold cursor-pointer"
              >
                <Code2 className="h-3.5 w-3.5" /> Open Code IDE
              </Button>
            )}
          </div>
        )}
        {lessonContent ? (
          <InteractiveLessonContent
            content={lessonContent}
            onRunInIde={isTechCourse ? handleRunInIde : undefined}
          />
        ) : (
          <div className="rounded-xl border border-dashed border-border/70 p-6 text-center text-sm text-muted-foreground space-y-2">
            <p>No written notes for this lesson yet.</p>
            {isTechCourse && (
              <Button size="sm" variant="outline" onClick={() => setActiveTab("playground")} className="gap-1.5 text-xs">
                <Code2 className="h-3.5 w-3.5" /> Practice in Code IDE
              </Button>
            )}
          </div>
        )}
        <LessonResourcesPanel
          resources={resourcesQuery.data?.resources ?? []}
          loading={resourcesQuery.isLoading}
        />
      </TabsContent>

      {isTechCourse && (
        <TabsContent
          value="playground"
          forceMount
          className={cn("pt-4", activeTab !== "playground" && "hidden")}
        >
          <CodePlayground
            course={{ id: courseId, title: courseTitle, slug: courseSlug }}
            exerciseText={exercise}
            injectedCode={ideCode}
            injectedLang={ideLang}
          />
        </TabsContent>
      )}

      {!hasToolAccess && <LockedCourseTools />}

      {hasToolAccess && (
        <TabsContent
          value="summary"
          forceMount
          className={cn("pt-4 space-y-3", activeTab !== "summary" && "hidden")}
        >
          <div className="flex items-center gap-2">
            <Button size="sm" onClick={() => run("summary")} disabled={busy === "summary"}>
              {busy === "summary" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              Generate summary
            </Button>
            {summary && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => run("summary")}
                disabled={busy === "summary"}
              >
                <RefreshCcw className="h-3.5 w-3.5" /> Regenerate
              </Button>
            )}
            {summary && (
              <Button variant="outline" size="sm" onClick={() => speak(summary)}>
                {speaking ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                {speaking ? "Stop" : "Listen"}
              </Button>
            )}
          </div>
          {summary && <Markdown>{summary}</Markdown>}
        </TabsContent>
      )}

      {hasToolAccess && (
        <TabsContent
          value="doubt"
          forceMount
          className={cn("pt-4 space-y-3", activeTab !== "doubt" && "hidden")}
        >
          <Textarea
            placeholder="Ask anything about this lesson — concepts, code, errors, real-world use…"
            value={doubtQ}
            onChange={(e) => setDoubtQ(e.target.value)}
            rows={3}
          />
          <Button
            size="sm"
            onClick={() => run("doubt")}
            disabled={busy === "doubt" || !doubtQ.trim()}
          >
            {busy === "doubt" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            Get answer
          </Button>
          {doubt && <Markdown>{doubt}</Markdown>}
        </TabsContent>
      )}

      {hasToolAccess && (
        <TabsContent
          value="exercise"
          forceMount
          className={cn("pt-4 space-y-3", activeTab !== "exercise" && "hidden")}
        >
          <Button size="sm" onClick={() => run("exercise")} disabled={busy === "exercise"}>
            {busy === "exercise" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <PlayCircle className="h-4 w-4" />
            )}
            Generate practical exercise
          </Button>
          {exercise && (
            <div data-exercise-text>
              <Markdown>{exercise}</Markdown>
            </div>
          )}
        </TabsContent>
      )}

      {hasToolAccess && (
        <TabsContent
          value="visual"
          forceMount
          className={cn("pt-4", activeTab !== "visual" && "hidden")}
        >
          <VisualLearningPanel
            lessonId={lesson.id}
            courseId={courseId}
            lessonTitle={lesson.title}
            lessonContent={visualContent}
          />
        </TabsContent>
      )}
    </Tabs>
  );
}

function LockedCourseTools() {
  return (
    <div className="mt-4 rounded-2xl border border-[#DBEAFE] dark:border-border bg-gradient-to-br from-[#1D4ED8]/8 via-transparent to-[#FF8A45]/8 p-5 text-sm text-muted-foreground relative overflow-hidden shadow-sm group">
      <div className="absolute inset-0 bg-gradient-to-tr from-[#1D4ED8]/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 relative z-10">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-[#1D4ED8]/15 text-[#1D4ED8] flex items-center justify-center shrink-0">
            <Lock className="h-5 w-5" />
          </div>
          <div>
            <p className="font-semibold text-foreground text-base">Unlock AI Course Tools</p>
            <p className="mt-1 text-xs text-muted-foreground max-w-md leading-relaxed">
              Upgrade to a paid plan to unlock the full potential of Learnify AI: Playground, AI
              tutor chat, exercise generator, and visual learning blueprints.
            </p>
          </div>
        </div>
        <Link to="/pricing" className="shrink-0 w-full sm:w-auto">
          <Button
            size="sm"
            className="w-full bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-bold rounded-xl shadow-md hover:scale-[1.02] transition-all duration-200 cursor-pointer"
          >
            Upgrade to Pro
          </Button>
        </Link>
      </div>
    </div>
  );
}

function Markdown({ children }: { children: string }) {
  return (
    <div className="prose prose-sm dark:prose-invert max-w-none prose-pre:bg-muted prose-pre:text-foreground prose-code:before:hidden prose-code:after:hidden">
      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]}>
        {children}
      </ReactMarkdown>
    </div>
  );
}

// ---------- Inline Playground: Code (Monaco+Piston) + Web (HTML/CSS/JS preview) ----------

const LANG_LOGOS: Record<string, string> = {
  python: "https://cdn.simpleicons.org/python/3776AB",
  javascript: "https://cdn.simpleicons.org/javascript/F7DF1E",
  typescript: "https://cdn.simpleicons.org/typescript/3178C6",
  cpp: "https://cdn.simpleicons.org/cplusplus/00599C",
  c: "https://cdn.simpleicons.org/c/A8B9CC",
  java: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/java/java-original.svg",
  go: "https://cdn.simpleicons.org/go/00ADD8",
  rust: "https://cdn.simpleicons.org/rust/000000",
  ruby: "https://cdn.simpleicons.org/ruby/CC342D",
  php: "https://cdn.simpleicons.org/php/777BB4",
  bash: "https://cdn.simpleicons.org/gnubash/4EAA25",
  sql: "https://cdn.simpleicons.org/sqlite/003B57",
  swift: "https://cdn.simpleicons.org/swift/F05138",
  kotlin: "https://cdn.simpleicons.org/kotlin/7F52FF",
  scala: "https://cdn.simpleicons.org/scala/DC322F",
  dart: "https://cdn.simpleicons.org/dart/0175C2",
  elixir: "https://cdn.simpleicons.org/elixir/4B275F",
  haskell: "https://cdn.simpleicons.org/haskell/5D4F85",
  lua: "https://cdn.simpleicons.org/lua/2C2D72",
  perl: "https://cdn.simpleicons.org/perl/39457E",
  r: "https://cdn.simpleicons.org/r/276DC3",
  csharp: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/csharp/csharp-original.svg",
  zig: "https://cdn.simpleicons.org/zig/F7A41D",
  julia: "https://cdn.simpleicons.org/julia/9558B2",
  lisp: "https://cdn.simpleicons.org/lisp/3F0000",
  nim: "https://cdn.simpleicons.org/nim/FFE953",
  groovy: "https://cdn.simpleicons.org/apachegroovy/4298B8",
  powershell: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/powershell/powershell-original.svg",
  html5: "https://cdn.simpleicons.org/html5/E34F26",
  css3: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/css3/css3-original.svg",
};

const LANG_COLORS: Record<string, string> = {
  python: "#3776AB",
  javascript: "#F7DF1E",
  typescript: "#3178C6",
  cpp: "#00599C",
  c: "#A8B9CC",
  java: "#007396",
  go: "#00ADD8",
  rust: "#000000",
  ruby: "#CC342D",
  php: "#777BB4",
  bash: "#4EAA25",
  sql: "#003B57",
  swift: "#F05138",
  kotlin: "#7F52FF",
  scala: "#DC322F",
  dart: "#0175C2",
  elixir: "#4B275F",
  haskell: "#5D4F85",
  lua: "#2C2D72",
  perl: "#39457E",
  r: "#276DC3",
  csharp: "#239120",
  zig: "#F7A41D",
  julia: "#9558B2",
  lisp: "#3F0000",
  nim: "#FFE953",
  groovy: "#4298B8",
  powershell: "#5391FE",
  html5: "#E34F26",
  css3: "#1572B6",
};

function LanguageIcon({ id, className }: { id: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  const url = LANG_LOGOS[id];
  if (failed || !url) {
    const color = LANG_COLORS[id] || "#666";
    return (
      <span
        className={`w-5 h-5 rounded grid place-items-center text-[8px] font-bold text-white shrink-0 ${className ?? ""}`}
        style={{ background: color }}
      >
        {id.slice(0, 2).toUpperCase()}
      </span>
    );
  }
  return (
    <img
      src={url}
      alt={id}
      className={`w-5 h-5 shrink-0 ${className ?? ""}`}
      onError={() => setFailed(true)}
    />
  );
}

const PLAYGROUND_LANGS = [
  { id: "python", label: "Python", color: "#3776AB" },
  { id: "javascript", label: "JavaScript", color: "#F7DF1E" },
  { id: "typescript", label: "TypeScript", color: "#3178C6" },
  { id: "cpp", label: "C++", color: "#00599C" },
  { id: "c", label: "C", color: "#A8B9CC" },
  { id: "java", label: "Java", color: "#007396" },
  { id: "go", label: "Go", color: "#00ADD8" },
  { id: "rust", label: "Rust", color: "#000000" },
  { id: "ruby", label: "Ruby", color: "#CC342D" },
  { id: "php", label: "PHP", color: "#777BB4" },
  { id: "swift", label: "Swift", color: "#F05138" },
  { id: "kotlin", label: "Kotlin", color: "#7F52FF" },
  { id: "dart", label: "Dart", color: "#0175C2" },
  { id: "scala", label: "Scala", color: "#DC322F" },
  { id: "elixir", label: "Elixir", color: "#4B275F" },
  { id: "haskell", label: "Haskell", color: "#5D4F85" },
  { id: "lua", label: "Lua", color: "#2C2D72" },
  { id: "r", label: "R", color: "#276DC3" },
  { id: "csharp", label: "C#", color: "#239120" },
  { id: "zig", label: "Zig", color: "#F7A41D" },
  { id: "julia", label: "Julia", color: "#9558B2" },
  { id: "nim", label: "Nim", color: "#FFE953" },
  { id: "perl", label: "Perl", color: "#39457E" },
  { id: "groovy", label: "Groovy", color: "#4298B8" },
  { id: "bash", label: "Bash", color: "#4EAA25" },
  { id: "powershell", label: "PowerShell", color: "#5391FE" },
  { id: "sql", label: "SQL", color: "#4479A1" },
];

const PLAYGROUND_DEFAULTS: Record<string, string> = {
  python: 'print("Hello, world!")',
  javascript: 'console.log("Hello, world!");',
  typescript: 'const msg: string = "Hello, world!";\nconsole.log(msg);',
  cpp: '#include <iostream>\n\nint main() {\n  std::cout << "Hello, world!" << std::endl;\n  return 0;\n}',
  c: '#include <stdio.h>\n\nint main() {\n  printf("Hello, world!\\n");\n  return 0;\n}',
  java: 'public class Main {\n  public static void main(String[] args) {\n    System.out.println("Hello, world!");\n  }\n}',
  go: 'package main\n\nimport "fmt"\n\nfunc main() {\n  fmt.Println("Hello, world!")\n}',
  rust: 'fn main() {\n  println!("Hello, world!");\n}',
  ruby: 'puts "Hello, world!"',
  php: '<?php\necho "Hello, world!";',
  bash: '#!/bin/bash\necho "Hello, world!"',
  sql: "SELECT 'Hello, world!' AS greeting;",
};

const WEB_DEFAULTS = {
  html: '<!doctype html>\n<html>\n  <head><meta charset="utf-8" /></head>\n  <body>\n    <h1>Hello, Learnify!</h1>\n    <p id="msg">Edit me — preview updates live.</p>\n    <button onclick="document.getElementById(\'msg\').innerText = \'Clicked!\'">Click me</button>\n  </body>\n</html>',
  css: "body { font-family: ui-sans-serif, system-ui; padding: 24px; }\nh1 { color: #4f46e5; }\nbutton { padding: 8px 14px; border-radius: 8px; border: 1px solid #ddd; cursor: pointer; }",
  js: 'console.log("preview ready");',
};

function CodePlayground({
  course,
  exerciseText,
  injectedCode,
  injectedLang,
}: {
  course?: any;
  exerciseText?: string;
  injectedCode?: string;
  injectedLang?: string;
}) {
  const defaultMode = useMemo(() => {
    if (injectedLang) {
      const l = injectedLang.toLowerCase();
      if (l === "html" || l === "css" || l === "web" || l === "html5" || l === "css3") return "web";
      if (l === "sql" || l === "database") return "database";
      return "code";
    }
    if (!course) return "code";
    const title = (course.title || "").toLowerCase();
    const slug = (course.slug || "").toLowerCase();

    // If it's WordPress, frontend, web development, HTML, CSS, React, etc. -> default to "web"
    if (
      title.includes("wordpress") ||
      title.includes("web development") ||
      title.includes("frontend") ||
      title.includes("html") ||
      title.includes("css") ||
      title.includes("react") ||
      slug.includes("wordpress") ||
      slug.includes("web") ||
      slug.includes("frontend") ||
      slug.includes("react")
    ) {
      return "web";
    }
    // If it's database, SQL, Postgres, SQLite, etc. -> default to "database"
    if (
      title.includes("database") ||
      title.includes("sql") ||
      title.includes("postgres") ||
      title.includes("sqlite") ||
      slug.includes("database") ||
      slug.includes("sql")
    ) {
      return "database";
    }
    return "code";
  }, [course, injectedLang]);

  const [mode, setMode] = useState<"code" | "web" | "database" | "api" | "tools">(defaultMode);

  useEffect(() => {
    if (injectedLang) {
      const l = injectedLang.toLowerCase();
      if (l === "html" || l === "css" || l === "web" || l === "html5" || l === "css3") {
        setMode("web");
        return;
      }
      if (l === "sql" || l === "database") {
        setMode("database");
        return;
      }
      setMode("code");
    } else {
      setMode(defaultMode);
    }
  }, [defaultMode, injectedLang, injectedCode]);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2 border-b pb-2 overflow-x-auto flex-nowrap scrollbar-none">
        <button
          onClick={() => setMode("code")}
          className={`text-xs font-medium px-3 py-1.5 rounded-t transition shrink-0 ${mode === "code" ? "bg-primary/10 text-primary border-b-2 border-primary" : "text-muted-foreground hover:text-foreground"}`}
        >
          Code
        </button>
        <button
          onClick={() => setMode("web")}
          className={`text-xs font-medium px-3 py-1.5 rounded-t transition shrink-0 ${mode === "web" ? "bg-primary/10 text-primary border-b-2 border-primary" : "text-muted-foreground hover:text-foreground"}`}
        >
          Web (HTML/CSS/JS)
        </button>
        <button
          onClick={() => setMode("database")}
          className={`text-xs font-medium px-3 py-1.5 rounded-t transition shrink-0 ${mode === "database" ? "bg-primary/10 text-primary border-b-2 border-primary" : "text-muted-foreground hover:text-foreground"}`}
        >
          <Database className="h-3.5 w-3.5 inline mr-1" /> Database
        </button>
        <button
          onClick={() => setMode("api")}
          className={`text-xs font-medium px-3 py-1.5 rounded-t transition shrink-0 ${mode === "api" ? "bg-primary/10 text-primary border-b-2 border-primary" : "text-muted-foreground hover:text-foreground"}`}
        >
          <Globe className="h-3.5 w-3.5 inline mr-1" /> API Tester
        </button>
        <button
          onClick={() => setMode("tools")}
          className={`text-xs font-medium px-3 py-1.5 rounded-t transition shrink-0 ${mode === "tools" ? "bg-primary/10 text-primary border-b-2 border-primary" : "text-muted-foreground hover:text-foreground"}`}
        >
          <Wrench className="h-3.5 w-3.5 inline mr-1" /> Dev Tools
        </button>
      </div>
      {mode === "code" ? (
        <CodeMode
          course={course}
          exerciseText={exerciseText}
          injectedCode={injectedCode}
          injectedLang={injectedLang}
        />
      ) : mode === "web" ? (
        <WebMode />
      ) : mode === "database" ? (
        <PlaygroundDatabase />
      ) : mode === "api" ? (
        <ApiTester />
      ) : (
        <PlaygroundTools />
      )}
    </div>
  );
}

function CodeMode({
  course,
  exerciseText,
  injectedCode,
  injectedLang,
}: {
  course?: any;
  exerciseText?: string;
  injectedCode?: string;
  injectedLang?: string;
}) {
  const defaultLang = useMemo(() => {
    if (injectedLang) {
      const match = PLAYGROUND_LANGS.find(
        (l) => l.id.toLowerCase() === injectedLang.toLowerCase()
      );
      if (match) return match.id;
    }
    if (!course) return "python";
    const title = (course.title || "").toLowerCase();
    const slug = (course.slug || "").toLowerCase();

    if (title.includes("python") || slug.includes("python")) return "python";
    if (title.includes("typescript") || slug.includes("typescript")) return "typescript";
    if (title.includes("javascript") || slug.includes("javascript")) return "javascript";
    if (
      title.includes("php") ||
      title.includes("wordpress") ||
      slug.includes("php") ||
      slug.includes("wordpress")
    )
      return "php";
    if (title.includes("java") || slug.includes("java")) return "java";
    if (
      title.includes("cpp") ||
      title.includes("c++") ||
      slug.includes("cpp") ||
      slug.includes("cplusplus")
    )
      return "cpp";
    if (title.includes("c#") || title.includes("csharp") || slug.includes("csharp"))
      return "csharp";
    if (title.includes("go") || slug.includes("go")) return "go";
    if (title.includes("rust") || slug.includes("rust")) return "rust";
    if (title.includes("ruby") || slug.includes("ruby")) return "ruby";
    if (title.includes("bash") || slug.includes("bash")) return "bash";
    if (title.includes("kotlin") || slug.includes("kotlin")) return "kotlin";
    if (title.includes("swift") || slug.includes("swift")) return "swift";
    if (title.includes("dart") || slug.includes("dart")) return "dart";
    if (title.includes("scala") || slug.includes("scala")) return "scala";
    if (title.includes("sql") || slug.includes("sql")) return "sql";

    return "python";
  }, [course, injectedLang]);

  const [lang, setLang] = useState(defaultLang);
  const [code, setCode] = useState(
    injectedCode || PLAYGROUND_DEFAULTS[defaultLang] || PLAYGROUND_DEFAULTS.python
  );

  useEffect(() => {
    if (injectedCode) {
      setCode(injectedCode);
      if (injectedLang) {
        setLang(injectedLang.toLowerCase());
      }
    } else {
      setLang(defaultLang);
      setCode(PLAYGROUND_DEFAULTS[defaultLang] ?? PLAYGROUND_DEFAULTS.python);
    }
    setOutput(null);
  }, [defaultLang, injectedCode, injectedLang]);
  const [stdin, setStdin] = useState("");
  const [running, setRunning] = useState(false);
  const [output, setOutput] = useState<{ stdout: string; stderr: string; code: number } | null>(
    null,
  );
  const [langOpen, setLangOpen] = useState(false);
  const [outputTab, setOutputTab] = useState<"stdout" | "stderr">("stdout");
  const [fontSize, setFontSize] = useState(12);
  const execFn = useServerFn(executeCode);
  const gradeFn = useServerFn(gradeExercise);
  const activeLang = PLAYGROUND_LANGS.find((l) => l.id === lang) ?? PLAYGROUND_LANGS[0];

  const [grading, setGrading] = useState(false);
  const [gradeResult, setGradeResult] = useState<{
    score: number;
    passed: boolean;
    summary: string;
    correctness: string;
    suggestions: string[];
    hints: string[];
  } | null>(null);

  const checkExercise = useCallback(async () => {
    // Use the exerciseText prop passed from parent (generated in Exercise tab)
    const exerciseContent = exerciseText?.trim();
    if (!exerciseContent) {
      toast.error("No exercise loaded. Go to the Exercise tab and generate one first.");
      return;
    }
    if (!code.trim()) {
      toast.error("Write some code first.");
      return;
    }
    setGrading(true);
    setGradeResult(null);
    try {
      const res = await gradeFn({
        data: {
          language: lang,
          code,
          stdout: output?.stdout ?? "",
          stderr: output?.stderr ?? "",
          exitCode: output?.code ?? null,
          exercise: exerciseContent,
        },
      });
      setGradeResult(res);
    } catch (err: any) {
      toast.error(err?.message ?? "Grading failed");
    } finally {
      setGrading(false);
    }
  }, [lang, code, output, gradeFn]);

  const run = useCallback(async () => {
    setRunning(true);
    setOutput(null);
    try {
      const res = await execFn({ data: { language: lang, code, stdin } });
      if (res.success) setOutput({ stdout: res.stdout, stderr: res.stderr, code: res.code });
      else setOutput({ stdout: "", stderr: res.error, code: 1 });
    } catch (err: any) {
      setOutput({ stdout: "", stderr: err?.message ?? "Execution failed", code: 1 });
    } finally {
      setRunning(false);
    }
  }, [lang, code, stdin, execFn]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        run();
      }
    },
    [run],
  );

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <button
            onClick={() => setLangOpen(!langOpen)}
            className="flex items-center gap-1.5 h-8 text-xs rounded-lg border bg-card px-2 hover:bg-accent"
          >
            <LanguageIcon id={activeLang.id} />
            {activeLang.label}
            <ChevronDown className="h-3 w-3 text-muted-foreground" />
          </button>
          {langOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setLangOpen(false)} />
              <div className="absolute top-full left-0 mt-1 z-20 w-52 max-h-72 overflow-y-auto rounded-lg border bg-popover shadow-lg">
                {PLAYGROUND_LANGS.map((l) => (
                  <button
                    key={l.id}
                    onClick={() => {
                      setLang(l.id);
                      setCode(PLAYGROUND_DEFAULTS[l.id] ?? "");
                      setOutput(null);
                      setLangOpen(false);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-left hover:bg-accent transition"
                  >
                    <LanguageIcon id={l.id} />
                    {l.label}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span>Font:</span>
          <select
            value={fontSize}
            onChange={(e) => setFontSize(Number(e.target.value))}
            className="bg-transparent border rounded px-1 py-0.5 text-[10px]"
          >
            {[10, 11, 12, 13, 14, 16, 18, 20].map((s) => (
              <option key={s} value={s}>
                {s}px
              </option>
            ))}
          </select>
        </div>
        <div className="flex-1" />
        <span className="hidden sm:inline text-[10px] text-muted-foreground">
          Ctrl+Enter to run
        </span>
        <Button size="sm" onClick={run} disabled={running}>
          {running ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Play className="h-3.5 w-3.5" />
          )}
          Run
        </Button>
        {/* Only show Check Exercise button when an exercise has been generated */}
        {exerciseText && (
          <Button size="sm" variant="secondary" onClick={checkExercise} disabled={grading}>
            {grading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <GraduationCap className="h-3.5 w-3.5" />
            )}
            Check Exercise
          </Button>
        )}
        {!exerciseText && (
          <span className="text-[10px] text-muted-foreground italic">
            Generate an exercise in the Exercise tab to enable grading
          </span>
        )}
      </div>
      {gradeResult && (
        <div className="rounded-lg border p-3 space-y-2 text-xs">
          <div className="flex items-center gap-2">
            <span
              className={`font-semibold ${gradeResult.passed ? "text-green-500" : "text-amber-500"}`}
            >
              {gradeResult.passed ? "Passed" : "Needs Work"} · Score: {gradeResult.score}/100
            </span>
            <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${gradeResult.passed ? "bg-green-500" : "bg-amber-500"}`}
                style={{ width: `${gradeResult.score}%` }}
              />
            </div>
          </div>
          <p className="text-muted-foreground">{gradeResult.summary}</p>
          <p className="text-foreground/80">{gradeResult.correctness}</p>
          {gradeResult.suggestions.length > 0 && (
            <div>
              <p className="font-medium text-foreground mt-1">Suggestions:</p>
              <ul className="list-disc pl-4 space-y-0.5 text-muted-foreground">
                {gradeResult.suggestions.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
          )}
          {gradeResult.hints.length > 0 && (
            <div>
              <p className="font-medium text-foreground mt-1">Hints:</p>
              <ul className="list-disc pl-4 space-y-0.5 text-muted-foreground">
                {gradeResult.hints.map((h, i) => (
                  <li key={i}>{h}</li>
                ))}
              </ul>
            </div>
          )}
          <button
            onClick={() => setGradeResult(null)}
            className="text-[10px] text-muted-foreground hover:text-foreground"
          >
            Dismiss
          </button>
        </div>
      )}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 min-h-[300px]">
        <div className="rounded-lg border overflow-hidden" onKeyDown={handleKeyDown}>
          <Editor
            height="300px"
            language={
              lang === "cpp" ? "cpp" : lang === "c" ? "c" : lang === "csharp" ? "csharp" : lang
            }
            theme="vs-dark"
            value={code}
            onChange={(v) => setCode(v ?? "")}
            options={{
              fontSize,
              minimap: { enabled: false },
              lineNumbers: "on",
              tabSize: 2,
              automaticLayout: true,
              padding: { top: 6 },
            }}
          />
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex-1 rounded-lg border bg-card overflow-hidden flex flex-col min-h-[200px]">
            {output ? (
              <>
                <div className="flex border-b text-[10px]">
                  <button
                    onClick={() => setOutputTab("stdout")}
                    className={`px-3 py-1.5 ${outputTab === "stdout" ? "bg-background font-semibold border-b-2 border-primary" : "text-muted-foreground hover:text-foreground"}`}
                  >
                    stdout {output.stdout ? `(${output.stdout.length}B)` : ""}
                  </button>
                  <button
                    onClick={() => setOutputTab("stderr")}
                    className={`px-3 py-1.5 ${outputTab === "stderr" ? "bg-background font-semibold border-b-2 border-primary" : "text-muted-foreground hover:text-foreground"}`}
                  >
                    stderr {output.stderr ? `(${output.stderr.length}B)` : ""}
                  </button>
                  <div className="flex-1" />
                  <span
                    className={`px-3 py-1.5 font-medium ${output.code === 0 ? "text-green-500" : "text-destructive"}`}
                  >
                    Exit {output.code}
                  </span>
                </div>
                <div className="flex-1 p-3 font-mono text-xs whitespace-pre-wrap overflow-auto">
                  {outputTab === "stdout"
                    ? output.stdout || (
                        <span className="text-muted-foreground italic">No output</span>
                      )
                    : output.stderr || (
                        <span className="text-muted-foreground italic">No errors</span>
                      )}
                </div>
              </>
            ) : (
              <div className="flex-1 grid place-items-center text-muted-foreground text-xs p-4 text-center">
                {running ? (
                  <span className="animate-pulse">Running...</span>
                ) : (
                  <span>
                    Press{" "}
                    <kbd className="px-1.5 py-0.5 rounded border bg-muted font-mono text-[10px]">
                      Run
                    </kbd>{" "}
                    or{" "}
                    <kbd className="px-1.5 py-0.5 rounded border bg-muted font-mono text-[10px]">
                      Ctrl+Enter
                    </kbd>{" "}
                    to execute
                  </span>
                )}
              </div>
            )}
          </div>
          <textarea
            value={stdin}
            onChange={(e) => setStdin(e.target.value)}
            placeholder="stdin input..."
            className="w-full font-mono text-xs p-2 rounded-lg border bg-card resize-none"
            rows={2}
            spellCheck={false}
          />
        </div>
      </div>
      <PlaygroundAiDebugPanel
        language={lang}
        code={code}
        stdout={output?.stdout ?? ""}
        stderr={output?.stderr ?? ""}
        exitCode={output?.code ?? null}
        stdin={stdin}
        onApplyFix={(next) => setCode(next)}
      />
    </>
  );
}

const WEB_TABS = [
  { id: "html" as const, label: "HTML", color: "#E34F26", icon: "html5" },
  { id: "css" as const, label: "CSS", color: "#1572B6", icon: "css3" },
  { id: "js" as const, label: "JavaScript", color: "#F7DF1E", icon: "javascript" },
];

function WebMode() {
  const [html, setHtml] = useState(WEB_DEFAULTS.html);
  const [css, setCss] = useState(WEB_DEFAULTS.css);
  const [js, setJs] = useState(WEB_DEFAULTS.js);
  const [tab, setTab] = useState<"html" | "css" | "js">("html");

  const srcDoc = useMemo(() => {
    const id = setTimeout(() => {}, 0);
    clearTimeout(id);
    return `${html}<style>${css}</style><script>${js}<\/script>`;
  }, [html, css, js]);

  const value = tab === "html" ? html : tab === "css" ? css : js;
  const setValue = tab === "html" ? setHtml : tab === "css" ? setCss : setJs;

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 min-h-[300px]">
        <div className="rounded-lg border bg-card overflow-hidden flex flex-col">
          <div className="flex border-b bg-muted/40 text-xs">
            {WEB_TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={cn(
                  "px-3 py-2 font-mono tracking-wide flex items-center gap-1.5",
                  tab === t.id
                    ? "bg-background font-semibold"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <LanguageIcon id={t.icon} />
              </button>
            ))}
          </div>
          <div className="flex-1">
            <Editor
              height="300px"
              language={tab === "js" ? "javascript" : "html"}
              theme="vs-dark"
              value={value}
              onChange={(v) => setValue(v ?? "")}
              options={{
                fontSize: 12,
                minimap: { enabled: false },
                lineNumbers: "on",
                tabSize: 2,
                automaticLayout: true,
                padding: { top: 6 },
              }}
            />
          </div>
        </div>
        <div className="rounded-lg border bg-white overflow-hidden min-h-[300px]">
          <iframe
            title="Live preview"
            sandbox="allow-scripts"
            srcDoc={srcDoc}
            className="w-full h-full"
          />
        </div>
      </div>
      <PlaygroundAiDebugPanel
        language={tab === "html" ? "html" : tab === "css" ? "css" : "javascript"}
        code={value}
        stdout=""
        stderr=""
        exitCode={null}
        stdin=""
        onApplyFix={(next) => setValue(next)}
      />
    </div>
  );
}

/* ---------- Inline AI Agent ---------- */

type AgentStep = {
  type: string;
  thought?: string;
  name?: string;
  arguments?: any;
  result?: string;
};
type AgentMsg = { role: "user" | "assistant"; content: string; steps?: AgentStep[] };

function CourseAiAgent({ lesson }: { lesson: Lesson }) {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<AgentMsg[]>([]);
  const [busy, setBusy] = useState(false);
  const [liveStep, setLiveStep] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const agent = useServerFn(agentChat);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, liveStep]);

  const send = useCallback(async () => {
    if (!input.trim() || busy) return;
    const q = input.trim();
    setInput("");
    setMessages((p) => [...p, { role: "user", content: q }]);
    setBusy(true);
    setLiveStep("Thinking...");
    const history = messages.map((m) => ({ role: m.role, content: m.content }));
    try {
      setLiveStep("Researching & coding...");
      const res = await agent({
        data: {
          content: q,
          history,
          lessonContext: `I'm studying "${lesson.title}". ${lesson.description || ""}`,
        },
      });
      setMessages((p) => [...p, { role: "assistant", content: res.content, steps: res.steps }]);
    } catch (err: any) {
      setMessages((p) => [
        ...p,
        { role: "assistant", content: `Error: ${err?.message ?? "Something went wrong"}` },
      ]);
    } finally {
      setBusy(false);
      setLiveStep(null);
    }
  }, [input, busy, messages, lesson, agent]);

  return (
    <div className="flex flex-col h-[350px] sm:h-[450px]">
      <div ref={scrollRef} className="flex-1 overflow-y-auto space-y-3 pr-1 mb-3">
        {messages.length === 0 && (
          <div className="text-center py-8 space-y-2">
            <Bot className="h-6 w-6 mx-auto text-muted-foreground" />
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              I can write code, run it, fix errors, search the web, and explain anything. Try:{" "}
              <em>"Write a Python function to reverse a linked list and test it"</em>
            </p>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i}>
            {m.role === "user" ? (
              <div className="flex gap-2 justify-end">
                <div className="rounded-xl px-3 py-2 text-xs leading-relaxed max-w-[80%] bg-primary text-primary-foreground">
                  {m.content}
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {m.steps?.map((step, si) => (
                  <div key={si}>
                    {step.type === "tool_call" && step.name === "execute_code" && (
                      <div className="rounded-lg border border-primary/20 bg-primary/5 p-2.5 space-y-1.5">
                        <div className="flex items-center gap-1.5 text-[10px] font-medium text-primary">
                          <Play className="h-3 w-3" /> Executed {step.arguments?.language || "code"}
                        </div>
                        {step.arguments?.code && (
                          <pre className="text-[10px] bg-black/80 text-green-400 rounded p-2 overflow-x-auto leading-relaxed">
                            {step.arguments.code}
                          </pre>
                        )}
                        {step.result &&
                          (() => {
                            let r;
                            try {
                              r = JSON.parse(step.result);
                            } catch {
                              r = { stdout: step.result };
                            }
                            const hasOutput = r.stdout || r.stderr;
                            return hasOutput ? (
                              <div className="text-[10px] font-mono bg-black/90 text-white rounded p-2 overflow-x-auto leading-relaxed">
                                {r.stdout && <div>{r.stdout}</div>}
                                {r.stderr && <div className="text-red-400">{r.stderr}</div>}
                                {r.code !== undefined && (
                                  <div
                                    className={
                                      r.code === 0 ? "text-green-400 mt-0.5" : "text-red-400 mt-0.5"
                                    }
                                  >
                                    Exit: {r.code}
                                  </div>
                                )}
                              </div>
                            ) : null;
                          })()}
                      </div>
                    )}
                    {step.type === "tool_call" && step.name === "web_search" && (
                      <div className="rounded-lg border border-blue-500/20 bg-blue-500/5 p-2.5">
                        <div className="flex items-center gap-1.5 text-[10px] font-medium text-blue-500">
                          <Terminal className="h-3 w-3" /> Searched: {step.arguments?.query}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
                <div className="flex gap-2 justify-start">
                  <div className="rounded-xl px-3 py-2 text-xs leading-relaxed max-w-[85%] bg-card border">
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm]}
                      rehypePlugins={[rehypeRaw]}
                      components={{
                        pre: ({ children }) => (
                          <pre className="bg-muted rounded-lg p-2 my-1 overflow-x-auto text-[10px]">
                            {children}
                          </pre>
                        ),
                        code: ({ className, children }) => {
                          if (className)
                            return <code className={cn(className, "text-[10px]")}>{children}</code>;
                          return (
                            <code className="bg-muted px-1 py-0.5 rounded text-[10px]">
                              {children}
                            </code>
                          );
                        },
                      }}
                    >
                      {m.content}
                    </ReactMarkdown>
                  </div>
                </div>
              </div>
            )}
          </div>
        ))}
        {busy && (
          <div className="space-y-2">
            <div className="rounded-lg border border-muted bg-muted/20 p-2.5 animate-pulse">
              <div className="flex items-center gap-1.5 text-[10px] font-medium text-muted-foreground">
                <Loader2 className="h-3 w-3 animate-spin" /> {liveStep || "Working..."}
              </div>
            </div>
          </div>
        )}
      </div>
      <div className="flex gap-2">
        <Textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
          placeholder="Ask me to code, debug, explain, or solve anything..."
          className="min-h-[36px] max-h-[80px] resize-none text-xs"
          rows={1}
        />
        <Button size="sm" onClick={send} disabled={!input.trim() || busy} className="shrink-0">
          {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : <Send className="h-3 w-3" />}
        </Button>
      </div>
    </div>
  );
}

/* ---------- Final MCQ Test + Certificate ---------- */

type MCQ = { id: string; question: string; options: string[] };

function FinalTestSection({
  courseId,
  userId,
  allComplete,
}: {
  courseId: string;
  userId: string;
  allComplete: boolean;
}) {
  const qc = useQueryClient();
  const recompute = useServerFn(recomputeProgress);
  const [open, setOpen] = useState(false);
  const [celebratePass, setCelebratePass] = useState(false);

  const cert = useQuery({
    queryKey: ["cert", courseId, userId],
    queryFn: async () => {
      const { data } = await supabase
        .from("certificates")
        .select("*")
        .eq("course_id", courseId)
        .eq("user_id", userId)
        .maybeSingle();
      return data;
    },
  });

  const mcqs = useQuery({
    queryKey: ["mcq-count", courseId],
    queryFn: async () => {
      const { count } = await supabase
        .from("mcq_questions")
        .select("*", { count: "exact", head: true })
        .eq("course_id", courseId);
      return count ?? 0;
    },
  });

  if (cert.data) {
    return (
      <div className="mt-8 rounded-2xl border bg-gradient-to-br from-emerald-500/10 to-cyan-500/10 p-6 flex flex-col sm:flex-row items-start sm:items-center gap-4">
        <div className="h-12 w-12 rounded-xl bg-emerald-500 text-white grid place-items-center shrink-0">
          <Trophy className="h-6 w-6" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-display font-semibold text-lg">Course completed</h3>
          <p className="text-sm text-muted-foreground">
            Score: {cert.data.score}/{cert.data.total} · Issued{" "}
            {new Date(cert.data.issued_at).toLocaleDateString()}
          </p>
        </div>
        <Link
          to="/certificates/$code"
          params={{ code: cert.data.code }}
          className="inline-flex items-center gap-2 rounded-lg bg-primary text-primary-foreground px-4 py-2 text-sm font-medium"
        >
          <Award className="h-4 w-4" /> View certificate
        </Link>
      </div>
    );
  }

  if (!allComplete) {
    return (
      <div className="mt-8 rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">
        <Award className="h-6 w-6 mx-auto mb-2 opacity-50" />
        Complete all lessons to unlock the final test and claim your certificate.
      </div>
    );
  }

  if ((mcqs.data ?? 0) === 0) {
    return (
      <div className="mt-8 rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">
        Final test not yet available for this course.
      </div>
    );
  }

  return (
    <>
      <CelebrationOverlay
        show={celebratePass}
        title="Certificate unlocked!"
        message="Great work — your course certificate is ready."
        withSound
        durationMs={1800}
        onDone={() => setCelebratePass(false)}
      />
      <div className="mt-8 rounded-2xl border bg-gradient-to-br from-primary/10 to-fuchsia-500/10 p-6 flex flex-col sm:flex-row items-start sm:items-center gap-4">
        <div className="h-12 w-12 rounded-xl bg-primary text-primary-foreground grid place-items-center shrink-0">
          <Award className="h-6 w-6" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-display font-semibold text-lg">Ready for your certificate?</h3>
          <p className="text-sm text-muted-foreground">
            Pass the final test ({mcqs.data} questions, ≥70%) to claim your certificate.
          </p>
        </div>
        <Button size="lg" onClick={() => setOpen(true)}>
          <Trophy className="h-4 w-4" /> Take final test
        </Button>

        {open && (
          <FinalTestDialog
            courseId={courseId}
            userId={userId}
            onClose={() => setOpen(false)}
            onPassed={() => {
              qc.invalidateQueries({ queryKey: ["cert", courseId, userId] });
              qc.invalidateQueries({ queryKey: ["my-certs"] });
              qc.invalidateQueries({ queryKey: ["my-attempts"] });
              qc.invalidateQueries({ queryKey: ["enrollments"] });
              recompute({ data: { courseId } })
                .then(() => qc.invalidateQueries({ queryKey: ["enrollment", courseId, userId] }))
                .catch(() => {});
              setOpen(false);
              setCelebratePass(true);
              qc.invalidateQueries({ queryKey: ["profile-mini", userId] });
            }}
          />
        )}
      </div>
    </>
  );
}

function FinalTestDialog({
  courseId,
  userId,
  onClose,
  onPassed,
}: {
  courseId: string;
  userId: string;
  onClose: () => void;
  onPassed: () => void;
}) {
  const [picks, setPicks] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [localCelebrate, setLocalCelebrate] = useState(false);
  const [result, setResult] = useState<{ score: number; total: number; passed: boolean } | null>(
    null,
  );
  const testAwardXp = useServerFn(awardXP);

  const q = useQuery({
    queryKey: ["mcqs", courseId],
    queryFn: async () => {
      // Note: 'answer' and 'explanation' are intentionally hidden by column-level grants;
      // grading happens server-side via the submit_final_test RPC.
      const { data, error } = await supabase
        .from("mcq_questions")
        .select("id, course_id, question, options, order_index")
        .eq("course_id", courseId)
        .order("order_index");
      if (error) throw error;
      return (data ?? []) as MCQ[];
    },
  });

  const questions = q.data ?? [];
  const score = result?.score ?? 0;
  const pct = result && result.total ? Math.round((result.score / result.total) * 100) : 0;
  const passed = result?.passed ?? false;

  const submit = async () => {
    setSubmitting(true);
    try {
      const { data, error } = await supabase.rpc("submit_final_test", {
        _course_id: courseId,
        _answers: picks as any,
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      const row = Array.isArray(data) ? data[0] : data;
      if (row) {
        setResult({ score: row.score, total: row.total, passed: row.passed });
        if (row.passed) {
          toast.success("Certificate issued!");
          setLocalCelebrate(true);
          testAwardXp({ data: { userId, amount: 50, source: "test" } }).then((r) => {
            if (r.success) toast.success("+50 XP earned for passing the final test!");
          });
        }
      }
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <CelebrationOverlay
        show={localCelebrate}
        title="You passed!"
        message="Your certificate has been issued."
        withSound
        durationMs={1600}
        onDone={() => setLocalCelebrate(false)}
      />
      <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur flex items-start sm:items-center justify-center p-4 overflow-y-auto">
        <div className="bg-card border rounded-2xl shadow-2xl w-full max-w-3xl my-4 sm:my-0 max-h-[90vh] overflow-y-auto">
          <div className="p-6 border-b flex items-center justify-between">
            <div>
              <h2 className="font-display text-xl font-semibold">Final Test</h2>
              <p className="text-xs text-muted-foreground">Pass ≥ 70% to claim your certificate</p>
            </div>
            <Button size="icon" variant="ghost" onClick={onClose}>
              <XIcon className="h-4 w-4" />
            </Button>
          </div>

          {q.isLoading ? (
            <QuizSkeleton />
          ) : (
            <div className="p-6 space-y-4">
              <>
                {submitted && (
                  <div
                    className={cn(
                      "rounded-xl p-4 text-center",
                      passed
                        ? "bg-emerald-500/10 border border-emerald-500/40"
                        : "bg-rose-500/10 border border-rose-500/40",
                    )}
                  >
                    <p className="text-2xl font-display font-bold">
                      {score} / {questions.length} · {pct}%
                    </p>
                    <p className="text-sm mt-1">
                      {passed ? "Congratulations — you passed!" : "Not yet — review and try again."}
                    </p>
                    {passed && (
                      <Button className="mt-3" onClick={onPassed}>
                        <Award className="h-4 w-4" /> Claim certificate
                      </Button>
                    )}
                  </div>
                )}

                {questions.map((qq, i) => (
                  <div key={qq.id} className="rounded-lg border p-4 space-y-2">
                    <div className="text-sm font-medium">
                      {i + 1}. {qq.question}
                    </div>
                    <div className="grid gap-1.5">
                      {qq.options.map((opt, idx) => {
                        const picked = picks[i] === idx;
                        return (
                          <button
                            key={idx}
                            disabled={submitted}
                            onClick={() => setPicks((p) => ({ ...p, [i]: idx }))}
                            className={cn(
                              "text-left text-sm rounded-md border px-3 py-2 flex items-center gap-2 transition",
                              !submitted && picked && "border-primary bg-primary/5",
                              submitted && picked && "border-primary/60 bg-primary/10",
                            )}
                          >
                            <span className="text-xs text-muted-foreground w-5">
                              {String.fromCharCode(65 + idx)}.
                            </span>
                            <span className="flex-1">{opt}</span>
                            {submitted && picked && <CheckIcon className="h-4 w-4 text-primary" />}
                          </button>
                        );
                      })}
                    </div>
                    {submitted && (
                      <p className="text-xs text-muted-foreground pt-1">
                        Your answer was recorded. The final result is shown above.
                      </p>
                    )}
                  </div>
                ))}

                {!submitted && questions.length > 0 && (
                  <Button
                    onClick={submit}
                    disabled={submitting || Object.keys(picks).length < questions.length}
                    className="w-full"
                    size="lg"
                  >
                    {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                    Submit final test
                  </Button>
                )}
              </>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

/* ---------- Assignments + Submissions ---------- */

type Assignment = {
  id: string;
  title: string;
  prompt: string;
  starter_code: string | null;
  order_index: number;
};

function AssignmentsPanel({ courseId, userId }: { courseId: string; userId: string }) {
  const qc = useQueryClient();
  const [openFor, setOpenFor] = useState<Assignment | null>(null);

  const aq = useQuery({
    queryKey: ["course-assignments", courseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("course_assignments")
        .select("*")
        .eq("course_id", courseId)
        .order("order_index");
      if (error) throw error;
      return (data ?? []) as Assignment[];
    },
  });

  const sq = useQuery({
    queryKey: ["my-submissions-for", courseId, userId],
    queryFn: async () => {
      const { data } = await supabase
        .from("assignment_submissions")
        .select("*")
        .eq("course_id", courseId)
        .eq("user_id", userId)
        .order("submitted_at", { ascending: false });
      return data ?? [];
    },
  });

  const latestByAssignment = new Map<string, any>();
  (sq.data ?? []).forEach((s: any) => {
    if (!latestByAssignment.has(s.assignment_id)) latestByAssignment.set(s.assignment_id, s);
  });

  if ((aq.data ?? []).length === 0) return null;

  return (
    <div className="mt-8 rounded-2xl border bg-card p-5 sm:p-6 shadow-card">
      <h3 className="font-display font-semibold text-lg flex items-center gap-2">
        <FileCheck2 className="h-5 w-5 text-primary" /> Practice & Projects
      </h3>
      <p className="text-sm text-muted-foreground mt-1">
        Hands-on assignments and projects for this course.
      </p>
      <div className="mt-4 space-y-3">
        {(aq.data ?? []).map((a, i) => {
          const sub = latestByAssignment.get(a.id);
          return (
            <div key={a.id} className="border rounded-lg p-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">
                    {i + 1}. {a.title}
                  </p>
                  <p className="text-sm text-muted-foreground mt-1 whitespace-pre-wrap line-clamp-3">
                    {a.prompt}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end">
                  {sub && (
                    <Badge variant="outline" className="text-[10px] capitalize">
                      {String(sub.status).replace("_", " ")}
                    </Badge>
                  )}
                  <Button
                    size="sm"
                    variant={sub ? "outline" : "default"}
                    onClick={() => setOpenFor(a)}
                  >
                    <Upload className="h-4 w-4" /> {sub ? "Resubmit" : "Submit"}
                  </Button>
                </div>
              </div>
              {sub?.feedback && (
                <div className="mt-3 rounded bg-muted/50 border p-2 text-xs">
                  <span className="font-medium">Feedback: </span>
                  {sub.feedback}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {openFor && (
        <SubmitAssignmentDialog
          assignment={openFor}
          courseId={courseId}
          userId={userId}
          onClose={() => setOpenFor(null)}
          onSaved={() => {
            setOpenFor(null);
            qc.invalidateQueries({ queryKey: ["my-submissions-for", courseId, userId] });
            qc.invalidateQueries({ queryKey: ["my-submissions"] });
          }}
        />
      )}
    </div>
  );
}

function SubmitAssignmentDialog({
  assignment,
  courseId,
  userId,
  onClose,
  onSaved,
}: {
  assignment: Assignment;
  courseId: string;
  userId: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [content, setContent] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!content.trim() && !linkUrl.trim() && !file) {
      return toast.error("Add notes, a link, or a file");
    }
    setSaving(true);
    try {
      let attachment_url: string | null = null;
      if (file) {
        if (file.size > 20 * 1024 * 1024) throw new Error("File too large (max 20 MB)");
        const path = `${userId}/${courseId}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
        const { error: upErr } = await supabase.storage
          .from("submissions")
          .upload(path, file, { upsert: false });
        if (upErr) throw upErr;
        const { data: signed } = await supabase.storage
          .from("submissions")
          .createSignedUrl(path, 60 * 60 * 24 * 365);
        attachment_url = signed?.signedUrl ?? null;
      }
      const { error } = await supabase.from("assignment_submissions").insert({
        user_id: userId,
        course_id: courseId,
        assignment_id: assignment.id,
        content: content.trim() || null,
        link_url: linkUrl.trim() || null,
        attachment_url,
        status: "submitted",
      });
      if (error) throw error;
      toast.success("Submitted");
      onSaved();
    } catch (e: any) {
      toast.error(e?.message ?? "Submit failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Submit · {assignment.title}</DialogTitle>
          <DialogDescription>Notes, a public link, or a file (≤ 20 MB).</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="rounded-lg bg-muted/50 border p-3 text-xs whitespace-pre-wrap">
            {assignment.prompt}
          </div>
          <Textarea
            rows={6}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Your notes, summary, or code…"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="text-xs text-muted-foreground flex items-center gap-1">
                <ExternalLink className="h-3 w-3" /> Project link (Replit, GitHub, CodeSandbox)
              </label>
              <Input
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="https://…"
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground flex items-center gap-1">
                <Paperclip className="h-3 w-3" /> Attachment
              </label>
              <Input type="file" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}{" "}
            Submit
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
