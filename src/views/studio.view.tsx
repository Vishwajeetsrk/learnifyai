import { useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { DragDropContext, Droppable, Draggable, type DropResult } from "@hello-pangea/dnd";
import {
  Loader2,
  Plus,
  Pencil,
  Trash2,
  BookOpen,
  Video,
  ShieldAlert,
  Search,
  ArrowLeft,
  Brain,
  Sparkles,
  Wand2,
  FileCheck2,
  ExternalLink,
  Paperclip,
  ClipboardList,
  Youtube,
  CheckCircle2,
  Captions,
  Copy,
  Link2,
  Upload,
  Image as ImageIcon,
  Code2,
  Video as VideoIcon,
  HelpCircle,
  GripVertical,
  HardDrive,
  Gauge,
  Zap,
  FolderSync,
  HelpCircle as HelpIcon,
  Languages,
  PlayCircle,
} from "lucide-react";
import {
  getMyCreatorDriveStatus,
  beginCreatorDriveOAuth,
  completeCreatorDriveOAuth,
  syncCreatorCourseDriveFolder,
  createCreatorDriveResumableSession,
  finalizeCreatorDriveVideoUpload,
  disconnectMyCreatorDrive,
} from "@/lib/creator-drive.functions";
import {
  getLessonResources,
  saveLessonResources,
  listMySavedCheatSheets,
  type LessonResourceItem,
} from "@/lib/lesson-resources.functions";
import { detectResourceKind } from "@/components/courses/LessonResourcesPanel";
import { GoogleDriveSetupGuide } from "@/components/studio/GoogleDriveSetupGuide";
import { motion, AnimatePresence } from "framer-motion";
import { cn, getCleanBannerUrl } from "@/lib/utils";
import { useServerFn } from "@tanstack/react-start";
import { runAiTool } from "@/lib/ai-tools.functions";
import { suggestCourseCategory } from "@/lib/course.functions";
import {
  generateFullCourse,
  materializeCourse,
  autoCompleteCourse,
  generateLessonNotes,
  generateLessonExplainerSlides,
  autoFillCourseMetadata,
} from "@/lib/course-builder.functions";
import {
  verifyYoutubeKey,
  startCourseEnrichment,
  listCourseEnrichmentRuns,
  searchYoutubeVideo,
} from "@/lib/youtube.functions";
import { getLessonTranscriptFull } from "@/lib/lesson-transcript.functions";
import {
  generateCourseThumbnail,
  buildThumbnailPrompt,
  THUMBNAIL_STYLES,
  validateThumbnailImage,
  checkThumbnailPromptSafety,
  type SizeKey,
} from "@/lib/thumbnail.functions";
import { EnrichmentProgressDialog } from "@/components/EnrichmentProgressDialog";
import {
  FREE_TIER_SAFE_BYTES,
  FREE_TIER_TARGET_BYTES,
  MAX_CREATOR_VIDEO_BYTES,
  StorageBucketLimitError,
  compressVideoSmart,
  formatBytesCompact,
  inspectVideoMetadata,
  uploadFileToPresignedUrl,
  uploadVideoResumable,
  type CompressionPreset,
  type UploadProgressSnapshot,
} from "@/lib/video-upload-pipeline";
import {
  ensureVideoBucketCapacity,
  getCloudflareR2PresignedUploadUrl,
} from "@/lib/admin-content.functions";
import {
  getMyCreatorStorageStatus,
  requestCreatorStorageUpgrade,
  logVideoUploadEvent,
} from "@/lib/creator-storage.functions";
import { ThumbnailEditor } from "@/components/ThumbnailEditor";
import { RichLessonEditor } from "@/components/courses/RichLessonEditor";
import {
  useAdminDraft,
  AutosaveStatusBadge,
  DraftRecoveryBanner,
} from "@/lib/admin-editor-workspace";
import { deduplicateLessonSections } from "@/lib/lesson-content-cleaner";
import { formatCourseDuration } from "@/lib/brand-registry";
import { History, AlertTriangle, Scissors, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { AppShell } from "@/components/AppShell";
import { FilePreview } from "@/components/FilePreview";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { buildCourseVideoEmbedUrl } from "@/lib/course-player";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const slugify = (s: string) =>
  s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);

const courseUrlForSlug = (slug: string) => {
  const path = `/courses/${slug || "my-course"}`;
  return typeof window === "undefined" ? path : `${window.location.origin}${path}`;
};

const validateLessonVideoUrl = (value: string) => {
  if (!value || !value.trim()) return null;
  const result = buildCourseVideoEmbedUrl(value);
  return result.ok ? null : result.message;
};

async function getCourseVideoIssues(courseId: string) {
  const { data, error } = await supabase
    .from("lessons")
    .select("id, title, video_url")
    .eq("course_id", courseId)
    .order("order_index", { ascending: true });
  if (error) throw error;
  return (data ?? [])
    .map((lesson) => ({ ...lesson, error: validateLessonVideoUrl(lesson.video_url ?? "") }))
    .filter((lesson) => lesson.error);
}

type Course = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  cover_url: string | null;
  category: string;
  level: string;
  price_inr: number;
  instructor: string;
  duration_minutes: number;
  published: boolean;
  created_at: string;
};

type Lesson = {
  id: string;
  course_id: string;
  title: string;
  description: string | null;
  video_url: string | null;
  duration_minutes: number;
  order_index: number;
  is_preview: boolean;
};

interface StudioActiveSession {
  courseId?: string | null;
  action?: "edit" | "lessons" | "mcqs" | "assignments" | "projects" | "new" | null;
  lessonId?: string | null;
}

const STUDIO_SESSION_KEY = "learnify_studio_active_session";

function saveStudioSession(session: StudioActiveSession) {
  if (typeof window === "undefined") return;
  try {
    if (!session.courseId && !session.action && !session.lessonId) {
      localStorage.removeItem(STUDIO_SESSION_KEY);
      const url = new URL(window.location.href);
      url.searchParams.delete("course");
      url.searchParams.delete("action");
      url.searchParams.delete("lesson");
      window.history.replaceState({}, "", url.pathname + (url.search ? url.search : ""));
      return;
    }
    localStorage.setItem(STUDIO_SESSION_KEY, JSON.stringify(session));
    const url = new URL(window.location.href);
    if (session.courseId) url.searchParams.set("course", session.courseId);
    else url.searchParams.delete("course");
    if (session.action) url.searchParams.set("action", session.action);
    else url.searchParams.delete("action");
    if (session.lessonId) url.searchParams.set("lesson", session.lessonId);
    else url.searchParams.delete("lesson");
    window.history.replaceState({}, "", url.pathname + url.search);
  } catch {
    /* quota/security */
  }
}

function loadStudioSession(): StudioActiveSession {
  if (typeof window === "undefined") return {};
  try {
    const params = new URLSearchParams(window.location.search);
    const courseId = params.get("course");
    const action = params.get("action") as StudioActiveSession["action"];
    const lessonId = params.get("lesson");
    if (courseId || action || lessonId) {
      return { courseId, action, lessonId };
    }
    const saved = localStorage.getItem(STUDIO_SESSION_KEY);
    if (saved) return JSON.parse(saved);
  } catch {
    /* ignore */
  }
  return {};
}

export default function StudioPage() {
  const { user, isAdmin, isCreator, loading } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Course | null>(null);
  const [creating, setCreating] = useState(false);
  const [deletingCourse, setDeletingCourse] = useState<Course | null>(null);
  const [manageLessonsFor, setManageLessonsFor] = useState<Course | null>(null);
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);
  const [manageMcqFor, setManageMcqFor] = useState<Course | null>(null);
  const [manageAssignFor, setManageAssignFor] = useState<Course | null>(null);
  const [manageProjectsFor, setManageProjectsFor] = useState<Course | null>(null);
  const [reviewSubFor, setReviewSubFor] = useState<Course | null>(null);
  const [aiBuilderOpen, setAiBuilderOpen] = useState(false);
  const [autoCompleting, setAutoCompleting] = useState<string | null>(null);
  const [autoCompleteResult, setAutoCompleteResult] = useState<any>(null);
  const autoCompleteFn = useServerFn(autoCompleteCourse);
  const getStorageStatusFn = useServerFn(getMyCreatorStorageStatus);
  const requestSpaceFn = useServerFn(requestCreatorStorageUpgrade);
  const getDriveStatusFn = useServerFn(getMyCreatorDriveStatus);
  const beginDriveFn = useServerFn(beginCreatorDriveOAuth);
  const completeDriveFn = useServerFn(completeCreatorDriveOAuth);
  const disconnectDriveFn = useServerFn(disconnectMyCreatorDrive);

  const [spaceModalOpen, setSpaceModalOpen] = useState(false);
  const [driveGuideOpen, setDriveGuideOpen] = useState(false);
  const [connectingDrive, setConnectingDrive] = useState(false);
  const [requestedMb, setRequestedMb] = useState<number>(2048);
  const [spaceReason, setSpaceReason] = useState("");
  const [submittingSpace, setSubmittingSpace] = useState(false);

  const storageQuery = useQuery({
    enabled: isCreator,
    queryKey: ["creator-storage-status"],
    queryFn: () => getStorageStatusFn({}),
    staleTime: 30_000,
  });

  const driveQuery = useQuery({
    enabled: isCreator,
    queryKey: ["creator-drive-status"],
    queryFn: () => getDriveStatusFn({}),
    staleTime: 30_000,
  });

  // Handle Google Drive OAuth redirect result & cross-account verification cleanly
  useEffect(() => {
    if (typeof window === "undefined" || !isCreator) return;
    const params = new URLSearchParams(window.location.search);
    const connectedEmail = params.get("drive_connected");
    const driveError = params.get("drive_error");
    const driveCode = params.get("drive_code");
    const driveState = params.get("drive_state");

    const cleanParams = () => {
      const next = new URL(window.location.href);
      ["drive_connected", "drive_error", "drive_code", "drive_state"].forEach((k) =>
        next.searchParams.delete(k),
      );
      window.history.replaceState({}, "", next.pathname + (next.search ? next.search : ""));
    };

    if (connectedEmail) {
      cleanParams();
      toast.success(`Google Drive connected: ${connectedEmail}`);
      qc.invalidateQueries({ queryKey: ["creator-drive-status"] });
    } else if (driveError) {
      cleanParams();
      toast.error(driveError, { duration: 7000 });
      if (/redirect_uri|mismatch|access_blocked|invalid/i.test(driveError)) {
        setDriveGuideOpen(true);
      }
    } else if (driveCode && driveState) {
      cleanParams();
      completeDriveFn({
        data: { code: driveCode, stateToken: driveState, origin: window.location.origin },
      })
        .then((res) => {
          toast.success(`Google Drive linked (${res.googleEmail}) · 'Learnify AI Courses' ready`);
          qc.invalidateQueries({ queryKey: ["creator-drive-status"] });
        })
        .catch((err: any) => {
          toast.error(err?.message || "Could not complete Google Drive link.");
        });
    }
  }, [isCreator, completeDriveFn, qc]);

  async function handleConnectMyDrive() {
    setConnectingDrive(true);
    try {
      const res = await beginDriveFn({
        data: { origin: window.location.origin, returnTo: "/studio" },
      });
      if (res?.url) {
        window.location.href = res.url;
      }
    } catch (e: any) {
      toast.error(e?.message || "Could not start Google Drive sign-in");
      setConnectingDrive(false);
    }
  }

  async function handleDisconnectDrive() {
    try {
      await disconnectDriveFn({});
      toast.success("Google Drive disconnected from your account");
      qc.invalidateQueries({ queryKey: ["creator-drive-status"] });
    } catch (e: any) {
      toast.error(e?.message || "Disconnect failed");
    }
  }

  async function submitStorageRequest() {
    if (spaceReason.trim().length < 5) {
      return toast.error("Please briefly describe what courses or videos you plan to upload.");
    }
    setSubmittingSpace(true);
    try {
      await requestSpaceFn({ data: { requestedMb, reason: spaceReason.trim() } });
      toast.success("Storage upgrade request sent to Admin for review!");
      setSpaceModalOpen(false);
      setSpaceReason("");
      qc.invalidateQueries({ queryKey: ["creator-storage-status"] });
    } catch (e: any) {
      toast.error(e?.message || "Failed to submit storage request");
    } finally {
      setSubmittingSpace(false);
    }
  }

  const handleAutoComplete = async (courseId: string) => {
    setAutoCompleting(courseId);
    setAutoCompleteResult(null);
    try {
      const res: any = await autoCompleteFn({ data: { courseId } });
      setAutoCompleteResult(res);
      toast.success(`AI auto-complete done for ${res.courseTitle}`);
    } catch (e: any) {
      toast.error(e?.message ?? "Auto-complete failed");
    } finally {
      setAutoCompleting(null);
      qc.invalidateQueries({ queryKey: ["studio-courses"] });
    }
  };

  const coursesQuery = useQuery({
    enabled: isCreator && !!user,
    queryKey: ["studio-courses", user?.id, isAdmin],
    queryFn: async () => {
      let query = supabase
        .from("courses")
        .select("*")
        .order("created_at", { ascending: false });
      // Strictly isolate Creator Studio catalog: non-admins only see & manage their own courses
      if (!isAdmin && user?.id) {
        query = query.eq("created_by", user.id);
      }
      const { data, error } = await query;
      if (error) throw error;
      return (data ?? []) as Course[];
    },
  });

  // Restore active workspace session from URL / localStorage on load
  useEffect(() => {
    if (!coursesQuery.data || coursesQuery.data.length === 0) return;
    const session = loadStudioSession();
    if (!session.action && !session.courseId) return;

    if (session.action === "new") {
      setCreating(true);
      return;
    }

    if (session.courseId) {
      const found = coursesQuery.data.find((c) => c.id === session.courseId);
      if (found) {
        if (session.action === "edit") {
          setEditing(found);
        } else if (session.action === "lessons") {
          setManageLessonsFor(found);
          if (session.lessonId) setActiveLessonId(session.lessonId);
        } else if (session.action === "mcqs") {
          setManageMcqFor(found);
        } else if (session.action === "assignments") {
          setManageAssignFor(found);
        } else if (session.action === "projects") {
          setManageProjectsFor(found);
        }
      }
    }
  }, [coursesQuery.data]);

  const filtered = useMemo(() => {
    const s = search.toLowerCase().trim();
    return (coursesQuery.data ?? []).filter(
      (c) =>
        !s ||
        c.title.toLowerCase().includes(s) ||
        c.category.toLowerCase().includes(s) ||
        c.instructor.toLowerCase().includes(s),
    );
  }, [coursesQuery.data, search]);

  if (!loading && !isCreator) {
    return (
      <AppShell>
        <div className="min-h-[60vh] grid place-items-center p-10 text-center">
          <div>
            <ShieldAlert className="h-10 w-10 mx-auto text-destructive" />
            <h1 className="mt-4 text-2xl font-display font-semibold">Studio is restricted</h1>
            <p className="mt-2 text-muted-foreground">
              Only approved creators and admins can publish courses.
            </p>
            <Button className="mt-6" onClick={() => navigate({ to: "/apply-creator" })}>
              Apply to Creator Program
            </Button>
          </div>
        </div>
      </AppShell>
    );
  }

  async function deleteCourse() {
    if (!deletingCourse || !user) return;
    let q = supabase.from("courses").delete().eq("id", deletingCourse.id);
    if (!isAdmin) q = q.eq("created_by", user.id);
    const { error } = await q;
    if (error) return toast.error(error.message);
    toast.success("Course deleted");
    setDeletingCourse(null);
    qc.invalidateQueries({ queryKey: ["studio-courses"] });
  }

  async function togglePublish(c: Course) {
    if (!user) return;
    if (!c.published) {
      try {
        const issues = await getCourseVideoIssues(c.id);
        if (issues.length) {
          setManageLessonsFor(c);
          saveStudioSession({ courseId: c.id, action: "lessons" });
          return toast.error(
            `Fix ${issues.length} lesson video URL${issues.length === 1 ? "" : "s"} before publishing.`,
          );
        }
      } catch (e: any) {
        return toast.error(e?.message ?? "Could not validate lesson videos");
      }
    }
    let q = supabase
      .from("courses")
      .update({ published: !c.published })
      .eq("id", c.id);
    if (!isAdmin) q = q.eq("created_by", user.id);
    const { error } = await q;
    if (error) return toast.error(error.message);
    toast.success(c.published ? "Unpublished" : "Published");
    qc.invalidateQueries({ queryKey: ["studio-courses"] });
  }

  return (
    <AppShell>
      <div className="px-4 md:px-10 py-8 max-w-7xl">
        <div className="flex items-end justify-between gap-3 flex-wrap">
          <div>
            <div className="text-xs uppercase tracking-widest text-primary font-medium">
              Creator Studio
            </div>
            <h1 className="mt-1 text-2xl md:text-3xl font-display font-semibold">Courses</h1>
            <p className="text-muted-foreground text-sm mt-1">
              Create, edit, and publish your catalog.
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative">
              <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search courses…"
                className="pl-9 w-56"
              />
            </div>
            <Button variant="outline" onClick={() => setAiBuilderOpen(true)}>
              <Wand2 className="h-4 w-4" /> My AI Course
            </Button>
            <Button
              onClick={() => {
                setEditing(null);
                setCreating(true);
                saveStudioSession({ action: "new" });
              }}
            >
              <Plus className="h-4 w-4" /> New course
            </Button>
          </div>
        </div>

        {/* Creator Storage Capacity & Scale Bar */}
        {storageQuery.data && (
          <div className="mt-5 rounded-2xl border bg-card/80 backdrop-blur-sm p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex-1 min-w-0 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 font-semibold text-foreground">
                  <HardDrive className="h-4 w-4 text-primary shrink-0" />
                  <span>Creator Video Storage</span>
                  <Badge variant="outline" className="text-[10px]">
                    {storageQuery.data.r2Enabled
                      ? "High-Speed Media Vault · Up to 5 GB/file"
                      : storageQuery.data.bucketLimitBytes > 60 * 1024 * 1024
                        ? "Pro Cloud Storage · Up to 2 GB/file"
                        : "Starter Quota · Auto-Optimized <44 MB/file"}
                  </Badge>
                </div>
                <span className="font-mono text-muted-foreground">
                  {formatBytesCompact(storageQuery.data.usedBytes)} / {storageQuery.data.quotaMb >= 1024 ? `${(storageQuery.data.quotaMb / 1024).toFixed(1)} GB` : `${storageQuery.data.quotaMb} MB`}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                <div
                  className={cn(
                    "h-full rounded-full transition-all duration-500",
                    storageQuery.data.usedBytes / (storageQuery.data.quotaMb * 1024 * 1024) > 0.85
                      ? "bg-amber-500"
                      : "bg-[#1D4ED8]",
                  )}
                  style={{
                    width: `${Math.min(
                      100,
                      Math.max(
                        2,
                        Math.round(
                          (storageQuery.data.usedBytes / (storageQuery.data.quotaMb * 1024 * 1024)) * 100,
                        ),
                      ),
                    )}%`,
                  }}
                />
              </div>
              {storageQuery.data.pendingRequest && (
                <p className="text-[11px] text-amber-600 dark:text-amber-400">
                  Pending request: upgrading to{" "}
                  {(storageQuery.data.pendingRequest.requestedMb / 1024).toFixed(1)} GB — awaiting admin approval.
                </p>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 text-xs gap-1.5"
                onClick={() => setSpaceModalOpen(true)}
              >
                <Zap className="h-3.5 w-3.5 text-primary" />
                Need More Space?
              </Button>
            </div>
          </div>
        )}

        {/* Creator Isolated Google Drive Vault Bar */}
        {driveQuery.data && (
          <div className="mt-3 rounded-2xl border border-[#DBEAFE] dark:border-[#1D4ED8]/30 bg-card/85 p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                <FolderSync className="h-4 w-4 text-[#1D4ED8] shrink-0" />
                <span>Private Google Drive Course Vault</span>
                {driveQuery.data.suspended ? (
                  <Badge variant="destructive" className="text-[10px]">
                    Suspended by Admin
                  </Badge>
                ) : driveQuery.data.connected ? (
                  <Badge className="bg-[#1D4ED8]/15 text-[#1E40AF] dark:text-[#84D892] border-[#1D4ED8]/30 text-[10px]">
                    Connected · {driveQuery.data.googleEmail}
                  </Badge>
                ) : (
                  <Badge variant="outline" className="text-[10px]">
                    Not Connected
                  </Badge>
                )}
              </div>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                {driveQuery.data.connected
                  ? `Courses auto-sync & rename inside My Drive / ${driveQuery.data.rootFolderName} / <Course Name>. Isolated to your account (drive.file scope only).`
                  : "Link your own Google Drive to store 1080p/4K lessons inside isolated per-course folders with zero shared-account access."}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 text-xs gap-1.5"
                onClick={() => setDriveGuideOpen(true)}
              >
                <HelpIcon className="h-3.5 w-3.5 text-[#FF8A45]" />
                Visual Guide
              </Button>
              {driveQuery.data.connected ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-9 text-xs text-destructive hover:text-destructive"
                  onClick={handleDisconnectDrive}
                >
                  Disconnect Drive
                </Button>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  disabled={connectingDrive || driveQuery.data.suspended}
                  className="h-9 text-xs bg-[#1D4ED8] hover:bg-[#1E40AF] text-white gap-1.5"
                  onClick={handleConnectMyDrive}
                >
                  {connectingDrive ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <FolderSync className="h-3.5 w-3.5" />
                  )}
                  Connect My Google Drive
                </Button>
              )}
            </div>
          </div>
        )}

        <GoogleDriveSetupGuide
          open={driveGuideOpen}
          onOpenChange={setDriveGuideOpen}
          connected={driveQuery.data?.connected}
          googleEmail={driveQuery.data?.googleEmail}
          configuredRedirectUri={
            driveQuery.data?.activeRedirectUri || driveQuery.data?.configuredRedirectUri
          }
          onConnectClick={handleConnectMyDrive}
        />

        <Dialog open={spaceModalOpen} onOpenChange={setSpaceModalOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <HardDrive className="h-5 w-5 text-primary" /> Expand Creator Video Storage
              </DialogTitle>
              <DialogDescription>
                Request additional platform video quota or connect your Private Google Drive Vault for large 4K lessons.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3 text-xs space-y-1">
                <p className="font-semibold text-emerald-700 dark:text-emerald-300">
                  Zero-Quota 4K Options (Instant Setup)
                </p>
                <p className="text-muted-foreground">
                  Connect your <strong>Private Google Drive Vault</strong> or paste an unlisted HD video URL directly in the Lesson Editor — learners receive smooth adaptive playback (360p–4K) without using your platform quota.
                </p>
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-semibold">Requested Platform Quota</Label>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { mb: 1024, label: "1 GB" },
                    { mb: 2048, label: "2 GB" },
                    { mb: 5120, label: "5 GB" },
                    { mb: 10240, label: "10 GB" },
                  ].map((opt) => (
                    <button
                      key={opt.mb}
                      type="button"
                      onClick={() => setRequestedMb(opt.mb)}
                      className={cn(
                        "py-2 rounded-lg border text-xs font-semibold transition cursor-pointer",
                        requestedMb === opt.mb
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-card hover:bg-muted",
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Course / Curriculum Reason</Label>
                <Textarea
                  rows={3}
                  value={spaceReason}
                  onChange={(e) => setSpaceReason(e.target.value)}
                  placeholder="e.g. Publishing a 24-lesson Full-Stack Bootcamp with HD screen recordings (~1.8 GB total)."
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setSpaceModalOpen(false)}>
                Cancel
              </Button>
              <Button onClick={submitStorageRequest} disabled={submittingSpace}>
                {submittingSpace && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                Submit Request to Admin
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <div className="mt-6 rounded-2xl border bg-card shadow-card overflow-hidden">
          {coursesQuery.isLoading ? (
            <div className="p-10 grid place-items-center">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-10 text-center text-sm text-muted-foreground">
              No courses yet. Create your first one.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="text-left px-4 md:px-6 py-3">Title</th>
                    <th className="text-left px-4 md:px-6 py-3">Category</th>
                    <th className="text-left px-4 md:px-6 py-3">Level</th>
                    <th className="text-right px-4 md:px-6 py-3">Price</th>
                    <th className="text-left px-4 md:px-6 py-3">Published</th>
                    <th className="text-left px-4 md:px-6 py-3">Created</th>
                    <th className="px-4 md:px-6 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((c) => (
                    <tr key={c.id} className="border-t hover:bg-accent/30">
                      <td className="px-4 md:px-6 py-3 font-medium">
                        <div>{c.title}</div>
                        <div className="text-xs text-muted-foreground">{c.slug}</div>
                      </td>
                      <td className="px-4 md:px-6 py-3">
                        <Badge variant="secondary" className="text-[10px]">
                          {c.category}
                        </Badge>
                      </td>
                      <td className="px-4 md:px-6 py-3 text-xs">{c.level}</td>
                      <td className="px-4 md:px-6 py-3 text-right font-medium">
                        {c.price_inr > 0 ? `₹${c.price_inr}` : "Free"}
                      </td>
                      <td className="px-4 md:px-6 py-3">
                        <Switch checked={c.published} onCheckedChange={() => togglePublish(c)} />
                      </td>
                      <td className="px-4 md:px-6 py-3 text-xs text-muted-foreground">
                        {format(new Date(c.created_at), "dd-MM-yyyy")}
                      </td>
                      <td className="px-4 md:px-6 py-3 text-right">
                        <div className="flex items-center gap-1 justify-end flex-wrap">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setManageLessonsFor(c);
                              setActiveLessonId(null);
                              saveStudioSession({ courseId: c.id, action: "lessons" });
                            }}
                          >
                            <Video className="h-4 w-4" /> Lessons
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setManageAssignFor(c);
                              saveStudioSession({ courseId: c.id, action: "assignments" });
                            }}
                          >
                            <ClipboardList className="h-4 w-4" /> Assign.
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setManageProjectsFor(c);
                              saveStudioSession({ courseId: c.id, action: "projects" });
                            }}
                          >
                            <Code2 className="h-4 w-4" /> Projects
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => setReviewSubFor(c)}>
                            <FileCheck2 className="h-4 w-4" /> Subs
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setManageMcqFor(c);
                              saveStudioSession({ courseId: c.id, action: "mcqs" });
                            }}
                          >
                            <Brain className="h-4 w-4" /> Test
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={autoCompleting === c.id}
                            onClick={() => handleAutoComplete(c.id)}
                          >
                            {autoCompleting === c.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Sparkles className="h-4 w-4" />
                            )}{" "}
                            AI
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setCreating(false);
                              setEditing(c);
                              saveStudioSession({ courseId: c.id, action: "edit" });
                            }}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-destructive hover:text-destructive"
                            onClick={() => setDeletingCourse(c)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <CourseFormDialog
        open={creating || !!editing}
        onClose={() => {
          setCreating(false);
          setEditing(null);
          saveStudioSession({});
        }}
        course={editing}
        userId={user?.id ?? null}
        onSaved={() => qc.invalidateQueries({ queryKey: ["studio-courses"] })}
      />

      <LessonsDialog
        course={manageLessonsFor}
        activeLessonId={activeLessonId}
        onClose={() => {
          setManageLessonsFor(null);
          setActiveLessonId(null);
          saveStudioSession({});
        }}
        onSelectLesson={(lessonId) => {
          setActiveLessonId(lessonId);
          if (manageLessonsFor) {
            saveStudioSession({
              courseId: manageLessonsFor.id,
              action: "lessons",
              lessonId,
            });
          }
        }}
      />

      <McqDialog course={manageMcqFor} onClose={() => setManageMcqFor(null)} />

      <AssignmentsManagerDialog course={manageAssignFor} onClose={() => setManageAssignFor(null)} />

      <ProjectsManagerDialog
        course={manageProjectsFor}
        onClose={() => setManageProjectsFor(null)}
      />

      <SubmissionsReviewDialog course={reviewSubFor} onClose={() => setReviewSubFor(null)} />

      <AiBuilderDialog
        open={aiBuilderOpen}
        onClose={() => setAiBuilderOpen(false)}
        onCreated={() => {
          setAiBuilderOpen(false);
          qc.invalidateQueries({ queryKey: ["studio-courses"] });
        }}
      />

      <AlertDialog
        open={!!autoCompleteResult}
        onOpenChange={(o) => !o && setAutoCompleteResult(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />{" "}
              {autoCompleteResult?.courseTitle ?? "Auto-Complete"} — Done
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2 pt-2">
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 p-3 text-center">
                    <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                      {autoCompleteResult?.stats?.videosAdded ?? 0}
                    </div>
                    <div className="text-xs text-muted-foreground">Videos added</div>
                  </div>
                  <div className="rounded-lg bg-violet-500/10 border border-violet-500/30 p-3 text-center">
                    <div className="text-2xl font-bold text-violet-600 dark:text-violet-400">
                      {autoCompleteResult?.stats?.transcriptsAdded ?? 0}
                    </div>
                    <div className="text-xs text-muted-foreground">Summaries added</div>
                  </div>
                  <div className="rounded-lg bg-blue-500/10 border border-blue-500/30 p-3 text-center">
                    <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                      {autoCompleteResult?.stats?.mcqsAdded ?? 0}
                    </div>
                    <div className="text-xs text-muted-foreground">MCQs added</div>
                  </div>
                  <div className="rounded-lg bg-amber-500/10 border border-amber-500/30 p-3 text-center">
                    <div className="text-2xl font-bold text-amber-600 dark:text-amber-400">
                      {autoCompleteResult?.stats?.assignmentsAdded ?? 0}
                    </div>
                    <div className="text-xs text-muted-foreground">Assignments added</div>
                  </div>
                </div>
                {autoCompleteResult?.stats?.projectsAdded > 0 && (
                  <p className="text-xs text-muted-foreground text-center">
                    + {autoCompleteResult.stats.projectsAdded} project added
                  </p>
                )}
                {autoCompleteResult?.stats?.warnings?.length > 0 && (
                  <div className="rounded-md border border-amber-500/30 bg-amber-500/5 p-2 text-xs text-amber-700 dark:text-amber-400">
                    {autoCompleteResult.stats.warnings.map((w: string, i: number) => (
                      <div key={i}>⚠ {w}</div>
                    ))}
                  </div>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={() => setAutoCompleteResult(null)}>Done</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!deletingCourse} onOpenChange={(o) => !o && setDeletingCourse(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this course?</AlertDialogTitle>
            <AlertDialogDescription>
              <b>{deletingCourse?.title}</b> and its lessons will be permanently removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={deleteCourse}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppShell>
  );
}

interface CourseDraftData {
  title: string;
  slug: string;
  description: string;
  category: string;
  level: string;
  price: number;
  instructor: string;
  duration: number;
  coverUrl: string;
  published: boolean;
}

function CourseFormDialog({
  open,
  onClose,
  course,
  userId,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  course: Course | null;
  userId: string | null;
  onSaved: () => void;
}) {
  const qc = useQueryClient();
  const syncDriveFolderFn = useServerFn(syncCreatorCourseDriveFolder);
  const suggestCategoryFn = useServerFn(suggestCourseCategory);
  const autoFillCourseFn = useServerFn(autoFillCourseMetadata);
  const [suggestingCategory, setSuggestingCategory] = useState(false);
  const [autoFillingAll, setAutoFillingAll] = useState(false);
  const [saving, setSaving] = useState(false);
  const [coverFailed, setCoverFailed] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [aiThumbOpen, setAiThumbOpen] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const historyKey = `thumb-history:${course?.id ?? "new"}`;

  const initialCourseData: CourseDraftData = useMemo(
    () => ({
      title: course?.title ?? "",
      slug: course?.slug ?? "",
      description: course?.description ?? "",
      category: course?.category ?? "General",
      level: course?.level ?? "Beginner",
      price: Number(course?.price_inr ?? 0),
      instructor: course?.instructor ?? "Learnify AI",
      duration: course?.duration_minutes ?? 0,
      coverUrl: getCleanBannerUrl(course?.cover_url ?? null) ?? course?.cover_url ?? "",
      published: course?.published ?? false,
    }),
    [course],
  );

  const {
    formData: draft,
    updateField,
    updateAll,
    status: draftStatus,
    lastSavedAt,
    isDirty,
    saveDraftNow,
    clearDraft,
    restoreDraft,
    discardRecoverableDraft,
    hasRecoverableDraft,
    recoverableDraftDate,
  } = useAdminDraft<CourseDraftData>({
    module: "studio_course",
    recordId: course?.id || "new",
    initialData: initialCourseData,
    enabled: open,
    getTitle: (d) => d.title || (course ? `Edit: ${course.title}` : "New Course"),
  });

  // Load history on open / course change
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = JSON.parse(localStorage.getItem(historyKey) || "[]");
      if (Array.isArray(raw)) {
        setHistory(
          raw.filter(
            (u) =>
              typeof u === "string" &&
              u.length > 4 &&
              u !== "C" &&
              (u.startsWith("http") || u.startsWith("/") || u.startsWith("data:image/")),
          ),
        );
      }
    } catch {
      setHistory([]);
    }
  }, [historyKey, open]);

  // Load profile defaults if new course and empty title
  useEffect(() => {
    if (!course && userId && open && !draft.title) {
      (async () => {
        try {
          const { data } = await supabase
            .from("profiles")
            .select("default_course_settings")
            .eq("id", userId)
            .single();
          if (data?.default_course_settings) {
            const d = data.default_course_settings as any;
            updateAll({
              category: d.category || draft.category,
              level: d.level || draft.level,
              price: d.price_inr !== undefined ? d.price_inr : draft.price,
            });
          }
        } catch {
          /* ignore */
        }
      })();
    }
  }, [course, userId, open]);

  function pushHistory(url: string) {
    if (!url || typeof url !== "string" || url.length < 5 || url === "C") return;
    if (!url.startsWith("http") && !url.startsWith("/") && !url.startsWith("data:image/")) return;
    setHistory((prev) => {
      const next = [url, ...prev.filter((u) => u !== url && u !== "C")].slice(0, 8);
      try {
        localStorage.setItem(historyKey, JSON.stringify(next));
      } catch {
        /* quota */
      }
      return next;
    });
  }

  async function applyCoverFromSource(
    url: string,
    opts?: { expected?: SizeKey | null; skipValidate?: boolean },
  ) {
    if (!opts?.skipValidate) {
      const check = await validateThumbnailImage(url, opts?.expected ?? null);
      if (!check.ok) {
        toast.warning(check.message || "Thumbnail validation warning");
      } else {
        toast.success(`Thumbnail ${check.width}×${check.height} ✓`);
      }
    }
    setCoverFailed(false);
    updateField("coverUrl", url);
    pushHistory(url);
  }

  async function handleSuggestCategory() {
    if (!draft.title.trim()) return;
    setSuggestingCategory(true);
    try {
      const res = await suggestCategoryFn({
        data: {
          title: draft.title,
          description: draft.description,
        },
      });
      if (res?.category) {
        updateField("category", res.category);
        toast.success(`Category suggested: ${res.category}`);
      }
    } catch (err: any) {
      toast.error(err?.message ?? "Failed to suggest category");
    } finally {
      setSuggestingCategory(false);
    }
  }

  async function handleAiAutoFillAll() {
    if (!draft.title.trim()) {
      return toast.error("Enter a Course Title first so AI can generate everything.");
    }
    setAutoFillingAll(true);
    try {
      const res = await autoFillCourseFn({
        data: {
          title: draft.title.trim(),
          existingCategory: draft.category,
          existingDescription: draft.description,
        },
      });
      updateAll({
        slug: res.slug || slugify(draft.title),
        category: res.category || draft.category,
        level: res.level || draft.level,
        duration: res.durationMinutes || draft.duration || 90,
        description: res.description || draft.description,
      });
      toast.success("AI auto-filled slug, category, level, duration & overview!");
    } catch (err: any) {
      toast.error(err?.message ?? "AI auto-fill failed");
    } finally {
      setAutoFillingAll(false);
    }
  }

  async function save() {
    if (!draft.title.trim()) return toast.error("Title required");
    const finalSlug = slugify(draft.slug.trim() || draft.title);
    if (!finalSlug) return toast.error("Add a valid course URL slug");
    if (draft.published && draft.coverUrl.trim() && coverFailed)
      return toast.error("Cover image is not visible. Replace the image URL before publishing.");
    if (draft.published && !course)
      return toast.error(
        "Create the course as draft first, then add lessons with valid videos before publishing.",
      );
    if (draft.published && course) {
      try {
        const issues = await getCourseVideoIssues(course.id);
        if (issues.length)
          return toast.error(
            `Fix ${issues.length} lesson video URL${issues.length === 1 ? "" : "s"} before publishing.`,
          );
      } catch (e: any) {
        return toast.error(e?.message ?? "Could not validate lesson videos");
      }
    }
    setSaving(true);
    const payload = {
      title: draft.title.trim(),
      slug: finalSlug,
      description: draft.description.trim() || null,
      category: draft.category.trim() || "General",
      level: draft.level.trim() || "Beginner",
      price_inr: Number(draft.price) || 0,
      instructor: draft.instructor.trim() || "Learnify AI",
      duration_minutes: Number(draft.duration) || 0,
      cover_url: draft.coverUrl.trim() || null,
      published: draft.published,
    };
    if (course) {
      const { error } = await supabase.from("courses").update(payload).eq("id", course.id);
      setSaving(false);
      if (error) return toast.error(error.message);
      clearDraft();
      toast.success("Course updated");
      syncDriveFolderFn({ data: { courseId: course.id, courseTitle: payload.title } })
        .then((res) => {
          if (res?.synced && res.folder) {
            toast.success(`Google Drive folder synced: ${res.folder.folderName}`);
            qc.invalidateQueries({ queryKey: ["creator-drive-status"] });
          }
        })
        .catch(() => {});
      onSaved();
      onClose();
      return;
    }

    // Create new course and get the saved slug so links are accurate.
    const { data: createdCourse, error: insertErr } = await supabase
      .from("courses")
      .insert({ ...payload, created_by: userId })
      .select("id,slug")
      .single();
    setSaving(false);
    if (insertErr) return toast.error(insertErr.message);
    clearDraft();
    toast.success(
      "Course created! Now add lessons with videos, assignments, and the final test MCQs.",
      { duration: 6000 },
    );
    if (createdCourse?.id) {
      syncDriveFolderFn({ data: { courseId: createdCourse.id, courseTitle: payload.title } })
        .then((res) => {
          if (res?.synced && res.folder) {
            toast.success(`Google Drive folder created: Learnify AI Courses / ${res.folder.folderName}`);
            qc.invalidateQueries({ queryKey: ["creator-drive-status"] });
          }
        })
        .catch(() => {});
    }
    onSaved();
    onClose();
  }

  async function copyCourseUrl() {
    await navigator.clipboard?.writeText(courseUrlForSlug(slugify(draft.slug || draft.title)));
    toast.success("Course URL copied");
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-3xl w-[96vw] max-h-[92vh] flex flex-col p-0 gap-0 overflow-hidden rounded-2xl border bg-background shadow-2xl">
        <DialogHeader className="px-6 py-4 border-b flex items-center justify-between shrink-0 bg-muted/20">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-primary shrink-0" />
            <div>
              <DialogTitle className="text-base font-display font-semibold">
                {course ? "Edit Course" : "New Course"}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Course details — visible to learners when published.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 min-h-0 overflow-y-auto px-6 py-4 space-y-4">
          <DraftRecoveryBanner
            hasRecoverableDraft={hasRecoverableDraft}
            recoverableDraftDate={recoverableDraftDate}
            onRestore={restoreDraft}
            onDiscard={discardRecoverableDraft}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <Label>Title</Label>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={autoFillingAll || !draft.title.trim()}
                  onClick={handleAiAutoFillAll}
                  className="h-7 text-[11px] gap-1.5 border-[#1D4ED8]/40 bg-[#1D4ED8]/10 text-[#1E40AF] dark:text-[#84D892] hover:bg-[#1D4ED8]/20"
                >
                  {autoFillingAll ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5 text-[#FF8A45]" />
                  )}
                  {autoFillingAll ? "Auto-Filling…" : "AI Auto-Fill All Fields"}
                </Button>
              </div>
              <Input
                value={draft.title}
                onChange={(e) => {
                  const val = e.target.value;
                  if (!course && !draft.slug) {
                    updateAll({ title: val, slug: slugify(val) });
                  } else {
                    updateField("title", val);
                  }
                }}
                maxLength={120}
                placeholder="e.g. Modern Full-Stack Development with Next.js"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Slug</Label>
              <div className="flex gap-2">
                <Input
                  value={draft.slug}
                  onChange={(e) => updateField("slug", slugify(e.target.value))}
                  maxLength={80}
                  placeholder="my-course-name"
                />
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => updateField("slug", slugify(draft.title))}
                  disabled={!draft.title.trim()}
                >
                  Generate
                </Button>
              </div>
              <div className="flex items-center gap-2 rounded-md border bg-muted/40 px-2.5 py-2 text-[11px]">
                <Link2 className="h-3.5 w-3.5 text-primary shrink-0" />
                <a
                  href={courseUrlForSlug(slugify(draft.slug || draft.title))}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono text-primary hover:underline truncate"
                >
                  {courseUrlForSlug(slugify(draft.slug || draft.title))}
                </a>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7 shrink-0"
                  onClick={copyCourseUrl}
                  aria-label="Copy course URL"
                >
                  <Copy className="h-3.5 w-3.5" />
                </Button>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Lowercase letters, numbers, and dashes only. Confirm this URL before saving.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label>Category</Label>
              <div className="flex gap-2">
                <Input
                  value={draft.category}
                  onChange={(e) => updateField("category", e.target.value)}
                  maxLength={50}
                  list="course-categories-list"
                  placeholder="e.g. Development"
                />
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleSuggestCategory}
                  disabled={suggestingCategory || !draft.title.trim()}
                >
                  {suggestingCategory ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                  AI
                </Button>
              </div>
              <datalist id="course-categories-list">
                <option value="Development" />
                <option value="Design" />
                <option value="Marketing" />
                <option value="AI & Data" />
                <option value="Business" />
                <option value="Personal Growth" />
              </datalist>
            </div>

            <div className="space-y-1.5">
              <Label>Level</Label>
              <Input
                value={draft.level}
                onChange={(e) => updateField("level", e.target.value)}
                maxLength={30}
                placeholder="Beginner/Intermediate/Advanced"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Price (INR)</Label>
              <Input
                type="number"
                min={0}
                value={draft.price}
                onChange={(e) => updateField("price", Number(e.target.value))}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Instructor</Label>
              <Input
                value={draft.instructor}
                onChange={(e) => updateField("instructor", e.target.value)}
                maxLength={80}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Duration (mins)</Label>
              <Input
                type="number"
                min={0}
                value={draft.duration}
                onChange={(e) => updateField("duration", Number(e.target.value))}
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label>Cover image / Thumbnail</Label>
              <div className="flex gap-2 flex-wrap">
                <Input
                  value={draft.coverUrl}
                  onChange={(e) => {
                    updateField("coverUrl", e.target.value);
                    setCoverFailed(false);
                  }}
                  placeholder="Paste image URL, upload, or generate with AI"
                  className="min-w-[180px] flex-1 font-mono text-xs"
                />
                <label className={cn(
                  "inline-flex items-center gap-1.5 rounded-md border bg-secondary px-3 text-sm font-medium hover:bg-secondary/80 cursor-pointer transition select-none",
                  uploadingCover && "opacity-60 pointer-events-none"
                )}>
                  {uploadingCover ? (
                    <Loader2 className="h-4 w-4 animate-spin text-primary" />
                  ) : (
                    <Upload className="h-4 w-4" />
                  )}
                  {uploadingCover ? "Uploading..." : "Upload"}
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingCover}
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      if (!f) return;
                      if (f.size > 10 * 1024 * 1024) return toast.error("Image too large (max 10MB)");
                      setUploadingCover(true);
                      setCoverFailed(false);
                      try {
                        let uploadedUrl: string | null = null;
                        // 1. Upload to Supabase Storage 'media' bucket for permanent CDN public URL
                        try {
                          const ext = f.name.split(".").pop() || "jpg";
                          const cleanName = f.name.replace(/\.[^/.]+$/, "").replace(/[^a-zA-Z0-9_-]/g, "_");
                          const path = `course_covers/${course?.id || "draft"}/${Date.now()}_${cleanName}.${ext}`;
                          const { error: uploadError } = await supabase.storage.from("media").upload(path, f, {
                            upsert: true,
                            contentType: f.type,
                          });
                          if (!uploadError) {
                            const { data: pubData } = supabase.storage.from("media").getPublicUrl(path);
                            if (pubData?.publicUrl) {
                              uploadedUrl = pubData.publicUrl;
                            }
                          }
                        } catch (storageErr) {
                          console.warn("Storage upload error, trying local resize fallback:", storageErr);
                        }

                        // 2. If storage upload succeeded, use it; otherwise fallback to local resize
                        if (uploadedUrl) {
                          await applyCoverFromSource(uploadedUrl, { skipValidate: true });
                          toast.success("Cover image uploaded and synced to cloud storage!");
                        } else {
                          // Fallback to local resized dataUrl
                          const dataUrl = await resizeImageToDataUrl(f, 1536, 0.85);
                          await applyCoverFromSource(dataUrl, { skipValidate: true });
                          toast.success("Cover image loaded locally.");
                        }
                      } catch (err: any) {
                        toast.error(err?.message ?? "Could not process image");
                      } finally {
                        setUploadingCover(false);
                      }
                    }}
                  />
                </label>
                <Button type="button" variant="secondary" onClick={() => setAiThumbOpen(true)}>
                  <Sparkles className="h-4 w-4" /> AI Thumbnail
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditorOpen(true)}
                  disabled={!draft.coverUrl}
                >
                  <Scissors className="h-4 w-4" /> Edit
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={async () => {
                    const seed = encodeURIComponent(
                      (draft.title || draft.category || "learning").trim().toLowerCase().replace(/\s+/g, "-"),
                    );
                    await applyCoverFromSource(`https://picsum.photos/seed/${seed}/1536/1024`, {
                      skipValidate: true,
                    });
                  }}
                >
                  Quick stock
                </Button>
              </div>

              {/* Cover Preview Container */}
              {uploadingCover ? (
                <div className="mt-2 h-44 rounded-xl border border-dashed border-primary/40 bg-primary/5 flex flex-col items-center justify-center gap-2">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  <p className="text-xs text-muted-foreground font-medium">Uploading cover image to cloud storage...</p>
                </div>
              ) : draft.coverUrl ? (
                <div className="mt-2 overflow-hidden rounded-xl border bg-muted/40 relative group">
                  <img
                    src={draft.coverUrl}
                    alt="Cover preview"
                    className="w-full max-h-56 object-cover"
                    loading="lazy"
                    decoding="async"
                    onLoad={() => setCoverFailed(false)}
                    onError={() => setCoverFailed(true)}
                  />
                  {!coverFailed && (
                    <div className="absolute top-2 left-2 px-2.5 py-1 rounded-full bg-black/80 backdrop-blur-md text-[10px] font-semibold text-emerald-400 flex items-center gap-1.5 border border-emerald-500/30 shadow-md">
                      <CheckCircle2 className="h-3 w-3" /> Active Cover
                    </div>
                  )}
                  {coverFailed ? (
                    <div className="absolute inset-0 bg-background/95 p-4 flex flex-col items-center justify-center text-center gap-2">
                      <AlertTriangle className="h-6 w-6 text-destructive" />
                      <p className="text-xs font-semibold text-destructive">Image preview failed to load</p>
                      <p className="text-[10px] text-muted-foreground max-w-md truncate font-mono">{draft.coverUrl}</p>
                      <div className="flex gap-2 mt-1">
                        <Button type="button" size="sm" variant="outline" onClick={() => setCoverFailed(false)}>
                          Retry preview
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            updateField("coverUrl", "");
                            setCoverFailed(false);
                          }}
                        >
                          Clear
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="absolute top-2 right-2 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                      {draft.coverUrl.startsWith("http") && (
                        <a
                          href={draft.coverUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="h-8 w-8 rounded-lg bg-black/80 backdrop-blur-md text-white hover:bg-black flex items-center justify-center transition border border-white/10"
                          title="Open image in new tab"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                      <Button
                        type="button"
                        size="icon"
                        variant="destructive"
                        className="h-8 w-8 rounded-lg shadow-md"
                        onClick={() => {
                          updateField("coverUrl", "");
                          setCoverFailed(false);
                        }}
                        title="Remove image"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="mt-2 rounded-xl border border-dashed border-border/80 p-4 flex items-center justify-between gap-3 text-xs text-muted-foreground bg-muted/20">
                  <div className="flex items-center gap-2">
                    <ImageIcon className="h-4 w-4 text-muted-foreground/70" />
                    <span>No cover image selected. 1536×1024 or 1200×630 recommended.</span>
                  </div>
                </div>
              )}

              {/* Version History */}
              {history.filter((u) => typeof u === "string" && u.length > 5 && u !== "C" && (u.startsWith("http") || u.startsWith("/") || u.startsWith("data:image/"))).length > 0 && (
                <div className="mt-2 rounded-lg border bg-muted/30 p-2">
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="text-[11px] font-medium flex items-center gap-1.5">
                      <History className="h-3 w-3" /> Version history (
                      {history.filter((u) => typeof u === "string" && u.length > 5 && u !== "C" && (u.startsWith("http") || u.startsWith("/") || u.startsWith("data:image/"))).length}
                      )
                    </div>
                    <button
                      type="button"
                      className="text-[10px] text-muted-foreground hover:text-destructive cursor-pointer"
                      onClick={() => {
                        try {
                          localStorage.removeItem(historyKey);
                        } catch {}
                        setHistory([]);
                      }}
                    >
                      Clear
                    </button>
                  </div>
                  <div className="flex gap-1.5 overflow-x-auto pb-1">
                    {history
                      .filter((u) => typeof u === "string" && u.length > 5 && u !== "C" && (u.startsWith("http") || u.startsWith("/") || u.startsWith("data:image/")))
                      .map((u, i) => (
                        <div key={i} className="relative shrink-0 group">
                          <img
                            src={u}
                            alt={`v${i + 1}`}
                            className="h-14 w-24 object-cover rounded-md border"
                            loading="lazy"
                            decoding="async"
                            onError={(e) => {
                              (e.currentTarget.parentElement as HTMLElement)?.remove();
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setCoverFailed(false);
                              updateField("coverUrl", u);
                              toast.success(`Reverted to v${i + 1}`);
                            }}
                            className="absolute inset-0 grid place-items-center bg-black/60 text-white text-[10px] opacity-0 group-hover:opacity-100 rounded-md transition cursor-pointer"
                            title="Revert to this version"
                          >
                            <span className="flex items-center gap-1">
                              <RotateCcw className="h-3 w-3" /> Revert
                            </span>
                          </button>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              <AiThumbnailDialog
                open={aiThumbOpen}
                onClose={() => setAiThumbOpen(false)}
                courseId={course?.id ?? null}
                defaultTitle={draft.title}
                defaultCategory={draft.category}
                defaultDescription={draft.description}
                onApply={async (url) => {
                  await applyCoverFromSource(url, { expected: "1536x1024", skipValidate: false });
                  setAiThumbOpen(false);
                }}
              />
              <ThumbnailEditor
                open={editorOpen}
                onClose={() => setEditorOpen(false)}
                image={draft.coverUrl || null}
                onApply={(url) => applyCoverFromSource(url, { skipValidate: true })}
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label>Description</Label>
              <Textarea
                rows={4}
                maxLength={1000}
                value={draft.description}
                onChange={(e) => updateField("description", e.target.value)}
                placeholder="Detailed curriculum overview, target audience, prerequisites, and learning outcomes..."
              />
            </div>

            <div className="flex items-center gap-2 sm:col-span-2">
              <Switch
                checked={draft.published}
                onCheckedChange={(val) => updateField("published", val)}
              />
              <Label className="!m-0">Published</Label>
            </div>

            <div className="sm:col-span-2 rounded-xl border border-indigo-100 bg-indigo-50/50 dark:border-indigo-900 dark:bg-indigo-950/20 p-4 text-sm space-y-1.5">
              <p className="font-medium text-foreground">Course publishing workflow:</p>
              <ul className="text-xs text-muted-foreground space-y-1 list-disc list-inside">
                <li>
                  Click <strong>Lessons</strong> to manage chapters & videos (YouTube or uploaded MP4)
                </li>
                <li>
                  Click <strong>Assign.</strong> for hands-on tasks and deliverables
                </li>
                <li>
                  Click <strong>Test</strong> to configure assessment MCQs for student certificates
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="shrink-0 px-6 py-3 border-t bg-muted/20 flex flex-wrap items-center justify-between gap-3">
          <AutosaveStatusBadge
            status={draftStatus}
            lastSavedAt={lastSavedAt}
            isDirty={isDirty}
            onRetry={saveDraftNow}
          />
          <div className="flex items-center gap-2 ml-auto">
            <Button variant="ghost" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
            <Button
              variant="outline"
              type="button"
              onClick={async () => {
                await saveDraftNow();
                toast.success("Draft saved");
              }}
              disabled={saving}
            >
              Save Draft
            </Button>
            <Button onClick={save} disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null}
              {course ? "Update Course" : "Create Course"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function LessonsDialog({
  course,
  activeLessonId,
  onClose,
  onSelectLesson,
}: {
  course: Course | null;
  activeLessonId?: string | null;
  onClose: () => void;
  onSelectLesson?: (lessonId: string | null) => void;
}) {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Lesson | null>(null);
  const [adding, setAdding] = useState(false);
  const courseId = course?.id;

  const lessonsQuery = useQuery({
    enabled: !!courseId,
    queryKey: ["studio-lessons", courseId],
    queryFn: async () => {
      if (!courseId) return [] as Lesson[];
      const { data, error } = await supabase
        .from("lessons")
        .select("*")
        .eq("course_id", courseId)
        .order("order_index", { ascending: true });
      if (error) throw error;
      return (data ?? []) as Lesson[];
    },
  });

  // Sync activeLessonId with editing/adding state
  useEffect(() => {
    if (!activeLessonId) {
      if (editing || adding) {
        setEditing(null);
        setAdding(false);
      }
      return;
    }
    if (activeLessonId === "new") {
      setAdding(true);
      setEditing(null);
      return;
    }
    if (lessonsQuery.data && lessonsQuery.data.length > 0) {
      const match = lessonsQuery.data.find((l) => l.id === activeLessonId);
      if (match) {
        setEditing(match);
        setAdding(false);
      }
    }
  }, [activeLessonId, lessonsQuery.data]);

  async function removeLesson(l: Lesson) {
    if (!confirm(`Delete lesson "${l.title}"?`)) return;
    const { error } = await supabase.from("lessons").delete().eq("id", l.id);
    if (error) return toast.error(error.message);
    toast.success("Lesson removed");
    qc.invalidateQueries({ queryKey: ["studio-lessons"] });
  }

  const handleLessonReorder = useCallback(
    async (result: DropResult) => {
      const lessons = lessonsQuery.data ?? [];
      if (!result.destination) return;
      const fromIdx = result.source.index;
      const toIdx = result.destination.index;
      if (fromIdx === toIdx) return;

      const reordered = [...lessons];
      const [moved] = reordered.splice(fromIdx, 1);
      reordered.splice(toIdx, 0, moved);

      // Optimistic update
      qc.setQueryData(["studio-lessons", courseId], reordered);

      // Persist new order_index for every affected lesson
      const updates = reordered.map((l, i) =>
        supabase.from("lessons").update({ order_index: i }).eq("id", l.id),
      );
      const results = await Promise.all(updates);
      const err = results.find((r) => r.error);
      if (err) {
        toast.error("Failed to reorder lessons");
        qc.invalidateQueries({ queryKey: ["studio-lessons"] });
      }
    },
    [lessonsQuery.data, courseId, qc],
  );

  return (
    <Dialog open={!!course} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-4xl w-[96vw] h-[92vh] max-h-[900px] flex flex-col p-0 gap-0 overflow-hidden rounded-2xl border bg-background shadow-2xl">
        <DialogHeader className="px-6 py-4 border-b flex items-center justify-between shrink-0 bg-muted/20">
          <div className="flex items-center gap-2 min-w-0">
            <BookOpen className="h-5 w-5 text-primary shrink-0" />
            <div className="min-w-0">
              <DialogTitle className="text-base font-display font-semibold truncate">
                {course?.title}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground truncate">
                {editing
                  ? `Editing Lesson: ${editing.title}`
                  : adding
                    ? "New Lesson"
                    : `Curriculum · ${lessonsQuery.data?.length ?? 0} lessons`}
              </DialogDescription>
            </div>
          </div>
          {editing || adding ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setEditing(null);
                setAdding(false);
                onSelectLesson?.(null);
              }}
              className="gap-1 text-xs"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Lessons
            </Button>
          ) : null}
        </DialogHeader>

        {course && (editing || adding) ? (
          <LessonForm
            lesson={editing}
            courseId={course.id}
            courseTitle={course.title}
            nextOrder={lessonsQuery.data?.length ?? 0}
            onCancel={() => {
              setEditing(null);
              setAdding(false);
              onSelectLesson?.(null);
            }}
            onSaved={() => {
              setEditing(null);
              setAdding(false);
              onSelectLesson?.(null);
              qc.invalidateQueries({ queryKey: ["studio-lessons"] });
            }}
          />
        ) : course ? (
          <>
            <div className="flex-1 min-h-0 overflow-y-auto px-6 py-4 space-y-4">
              <YouTubeToolbar
                courseId={course.id}
                onDone={() => qc.invalidateQueries({ queryKey: ["studio-lessons"] })}
              />
              <div className="flex justify-between items-center pt-2">
                <span className="text-xs text-muted-foreground font-medium">
                  Drag & drop handle to reorder curriculum
                </span>
                <Button
                  size="sm"
                  onClick={() => {
                    setAdding(true);
                    onSelectLesson?.("new");
                  }}
                >
                  <Plus className="h-4 w-4 mr-1" /> Add lesson
                </Button>
              </div>

              {lessonsQuery.isLoading ? (
                <div className="p-8 grid place-items-center">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : (lessonsQuery.data ?? []).length === 0 ? (
                <div className="p-10 text-center text-sm text-muted-foreground border rounded-xl bg-muted/10">
                  No lessons yet. Add your first lesson above or use YouTube tools.
                </div>
              ) : (
                <DragDropContext onDragEnd={handleLessonReorder}>
                  <Droppable droppableId="lessons">
                    {(provided) => (
                      <ul
                        className="space-y-2"
                        ref={provided.innerRef}
                        {...provided.droppableProps}
                      >
                        {(lessonsQuery.data ?? []).map((l, idx) => (
                          <Draggable key={l.id} draggableId={l.id} index={idx}>
                            {(dragProvided) => (
                              <li
                                ref={dragProvided.innerRef}
                                {...dragProvided.draggableProps}
                                className="flex items-center justify-between gap-3 border rounded-xl px-4 py-3 bg-card hover:border-primary/40 transition-colors"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <button
                                    {...dragProvided.dragHandleProps}
                                    className="shrink-0 text-muted-foreground hover:text-foreground cursor-grab active:cursor-grabbing p-1 rounded hover:bg-muted"
                                    title="Drag to reorder"
                                  >
                                    <GripVertical className="h-4 w-4" />
                                  </button>
                                  <div className="min-w-0">
                                    <div className="text-sm font-medium truncate flex items-center gap-2">
                                      <span>
                                        {idx + 1}. {l.title}
                                      </span>
                                      {l.is_preview && (
                                        <Badge
                                          variant="outline"
                                          className="text-[10px] bg-emerald-500/10 text-emerald-500 border-emerald-500/30"
                                        >
                                          Free Preview
                                        </Badge>
                                      )}
                                    </div>
                                    <div className="text-xs text-muted-foreground truncate flex items-center gap-2 mt-0.5">
                                      <span>{l.duration_minutes} min</span>
                                      {l.video_url ? (
                                        <span className="text-[11px] text-primary flex items-center gap-1 font-medium">
                                          <VideoIcon className="h-3 w-3" /> Attached
                                        </span>
                                      ) : l.title.toLowerCase().includes("quiz") ||
                                        l.title.toLowerCase().includes("assessment") ||
                                        l.title.toLowerCase().includes("test") ? (
                                        <span className="text-[11px] text-amber-500 dark:text-amber-400 flex items-center gap-1 font-medium">
                                          <CheckCircle2 className="h-3 w-3" /> MCQ Quiz
                                        </span>
                                      ) : l.title.toLowerCase().includes("lab") ||
                                        l.title.toLowerCase().includes("assignment") ||
                                        l.title.toLowerCase().includes("project") ? (
                                        <span className="text-[11px] text-blue-500 dark:text-blue-400 flex items-center gap-1 font-medium">
                                          <FileCheck2 className="h-3 w-3" /> Hands-on Lab
                                        </span>
                                      ) : (
                                        <span className="text-[11px] text-purple-500 dark:text-purple-400 flex items-center gap-1 font-medium">
                                          <BookOpen className="h-3 w-3" /> Study Guide
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => {
                                      setEditing(l);
                                      onSelectLesson?.(l.id);
                                    }}
                                  >
                                    <Pencil className="h-4 w-4 mr-1" /> Edit
                                  </Button>
                                  <Button
                                    size="icon"
                                    variant="ghost"
                                    className="text-destructive hover:text-destructive"
                                    onClick={() => removeLesson(l)}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </div>
                              </li>
                            )}
                          </Draggable>
                        ))}
                        {provided.placeholder}
                      </ul>
                    )}
                  </Droppable>
                </DragDropContext>
              )}
            </div>

            <div className="shrink-0 px-6 py-3 border-t bg-muted/20 flex justify-end">
              <Button variant="outline" onClick={onClose}>
                Close
              </Button>
            </div>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function generateVideoThumbnail(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    video.preload = "metadata";
    video.playsInline = true;
    video.muted = true;
    const url = URL.createObjectURL(file);
    video.src = url;

    video.onloadedmetadata = () => {
      video.currentTime = Math.min(2, video.duration / 3);
    };

    video.onseeked = () => {
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      } else {
        reject(new Error("Canvas context null"));
      }
      URL.revokeObjectURL(url);
    };
    video.onerror = () => {
      reject(new Error("Failed to load video for thumbnail"));
      URL.revokeObjectURL(url);
    };
  });
}

interface LessonDraftData {
  title: string;
  description: string;
  videoUrl: string;
  duration: number;
  orderIndex: number;
  isPreview: boolean;
}

function LessonForm({
  lesson,
  courseId,
  courseTitle = "",
  nextOrder,
  onCancel,
  onSaved,
}: {
  lesson: Lesson | null;
  courseId: string;
  courseTitle?: string;
  nextOrder: number;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const initialLessonData: LessonDraftData = useMemo(
    () => ({
      title: lesson?.title ?? "",
      description: deduplicateLessonSections(
        (lesson as any)?.content_md || lesson?.description || "",
      ),
      videoUrl: lesson?.video_url ?? "",
      duration: lesson?.duration_minutes ?? 5,
      orderIndex: lesson?.order_index ?? nextOrder,
      isPreview: lesson?.is_preview ?? false,
    }),
    [lesson, nextOrder],
  );

  const {
    formData: draft,
    updateField,
    updateAll,
    status: draftStatus,
    lastSavedAt,
    isDirty,
    saveDraftNow,
    clearDraft,
    restoreDraft,
    discardRecoverableDraft,
    hasRecoverableDraft,
    recoverableDraftDate,
  } = useAdminDraft<LessonDraftData>({
    module: "studio_lesson",
    recordId: lesson?.id || "new",
    subrecordId: courseId,
    initialData: initialLessonData,
    getTitle: (d) => d.title || (lesson ? `Lesson: ${lesson.title}` : "New Lesson"),
  });

  const [saving, setSaving] = useState(false);
  const videoError = useMemo(() => validateLessonVideoUrl(draft.videoUrl), [draft.videoUrl]);

  const searchVideoFn = useServerFn(searchYoutubeVideo);
  const generateNotesFn = useServerFn(generateLessonNotes);
  const generateExplainerFn = useServerFn(generateLessonExplainerSlides);
  const transcribeFn = useServerFn(getLessonTranscriptFull);
  const ensureBucketFn = useServerFn(ensureVideoBucketCapacity);
  const getR2UrlFn = useServerFn(getCloudflareR2PresignedUploadUrl);
  const logUploadFn = useServerFn(logVideoUploadEvent);
  const createDriveSessionFn = useServerFn(createCreatorDriveResumableSession);
  const finalizeDriveUploadFn = useServerFn(finalizeCreatorDriveVideoUpload);
  const getResourcesFn = useServerFn(getLessonResources);
  const saveResourcesFn = useServerFn(saveLessonResources);
  const listCheatSheetsFn = useServerFn(listMySavedCheatSheets);
  const qc = useQueryClient();
  const [searchingVideo, setSearchingVideo] = useState(false);
  const [generatingNotes, setGeneratingNotes] = useState(false);
  const [generatingVideo, setGeneratingVideo] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [showVideoCheck, setShowVideoCheck] = useState(false);
  const [compressionPreset, setCompressionPreset] = useState<CompressionPreset>("smart_hd");
  const [uploadProgress, setUploadProgress] = useState<UploadProgressSnapshot | null>(null);
  const [lastUploadSavings, setLastUploadSavings] = useState<string | null>(null);
  const uploadAbortRef = useRef<AbortController | null>(null);
  const [resources, setResources] = useState<LessonResourceItem[]>([]);
  const [loadingResources, setLoadingResources] = useState(false);
  const [uploadingResource, setUploadingResource] = useState(false);
  const [showCheatSheetPicker, setShowCheatSheetPicker] = useState(false);
  const [myCheatSheets, setMyCheatSheets] = useState<
    Array<{ id: string; title: string; createdAt: string; data: any }>
  >([]);
  const [loadingCheatSheets, setLoadingCheatSheets] = useState(false);
  const [resourceLinkInput, setResourceLinkInput] = useState("");
  const [resourceTitleInput, setResourceTitleInput] = useState("");

  useEffect(() => {
    if (!lesson?.id) {
      setResources([]);
      return;
    }
    let cancelled = false;
    setLoadingResources(true);
    getResourcesFn({ data: { lessonId: lesson.id, courseId } })
      .then((res) => {
        if (!cancelled) setResources(res?.resources ?? []);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingResources(false);
      });
    return () => {
      cancelled = true;
    };
  }, [lesson?.id, courseId]);

  async function handleResourceFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (e.target) e.target.value = "";
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) {
      return toast.error("Resource file must be 25 MB or smaller.");
    }
    const kind = detectResourceKind(file.name, file.type);
    if (kind === "other") {
      return toast.error("Please select a PDF, PPT/PPTX, or Word (DOC/DOCX) document.");
    }
    setUploadingResource(true);
    try {
      const ext = file.name.split(".").pop() || kind;
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const objectPath = `lesson_resources/${courseId}/${Date.now()}_${safeName}`;
      const { error: upErr } = await supabase.storage
        .from("community-uploads")
        .upload(objectPath, file, { contentType: file.type || undefined, upsert: true });
      if (upErr) throw upErr;
      const { data: pub } = supabase.storage.from("community-uploads").getPublicUrl(objectPath);
      const item: LessonResourceItem = {
        id: `res_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        kind,
        title: file.name.replace(new RegExp(`\\.${ext}$`, "i"), ""),
        fileUrl: pub.publicUrl,
        fileName: file.name,
        fileSizeBytes: file.size,
        mimeType: file.type || undefined,
        createdAt: new Date().toISOString(),
      };
      setResources((prev) => [...prev, item]);
      toast.success(`Attached ${kind.toUpperCase()}: ${file.name}`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to upload resource file");
    } finally {
      setUploadingResource(false);
    }
  }

  function handleAddResourceLink() {
    const url = resourceLinkInput.trim();
    if (!url) return toast.error("Paste a valid PDF, PPT, Word, or Drive URL");
    try {
      new URL(url);
    } catch {
      return toast.error("Invalid URL format");
    }
    const kind = detectResourceKind(url, "");
    const title =
      resourceTitleInput.trim() ||
      url.split("/").pop()?.split("?")[0] ||
      `${kind.toUpperCase()} Resource`;
    setResources((prev) => [
      ...prev,
      {
        id: `res_${Date.now()}`,
        kind,
        title,
        fileUrl: url,
        fileName: title,
        createdAt: new Date().toISOString(),
      },
    ]);
    setResourceLinkInput("");
    setResourceTitleInput("");
    toast.success("Resource link attached");
  }

  async function openCheatSheetPicker() {
    setShowCheatSheetPicker((v) => !v);
    if (myCheatSheets.length > 0) return;
    setLoadingCheatSheets(true);
    try {
      const res = await listCheatSheetsFn();
      const merged = [...(res?.items ?? [])];
      if (typeof window !== "undefined") {
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k.startsWith("cs_saved_")) {
            try {
              const parsed = JSON.parse(localStorage.getItem(k) || "{}");
              if (
                parsed?.data?.sections &&
                !merged.some((m) => m.data?.topic === parsed.data.topic)
              ) {
                merged.push({
                  id: k,
                  title: parsed.data.topic || "Saved Cheat Sheet",
                  createdAt: parsed.savedAt || new Date().toISOString(),
                  data: parsed.data,
                });
              }
            } catch {}
          }
        }
      }
      setMyCheatSheets(merged);
    } catch (err: any) {
      toast.error(err?.message || "Could not load saved cheat sheets");
    } finally {
      setLoadingCheatSheets(false);
    }
  }

  async function handleDriveVideoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (e.target) e.target.value = "";
    if (!f) return;

    const controller = new AbortController();
    uploadAbortRef.current = controller;
    setUploadingVideo(true);
    setLastUploadSavings(null);
    setUploadProgress({
      stage: "uploading",
      percent: 5,
      detail: `Syncing Google Drive course folder for "${courseTitle || "Course"}"...`,
      originalBytes: f.size,
      currentBytes: f.size,
    });

    try {
      const session = await createDriveSessionFn({
        data: {
          courseId,
          courseTitle: courseTitle || "Untitled Course",
          fileName: f.name,
          mimeType: f.type || "video/mp4",
          fileSize: f.size,
        },
      });

      const fileId = await new Promise<string>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("PUT", session.uploadUrl, true);
        xhr.setRequestHeader("Content-Type", f.type || "video/mp4");

        controller.signal.addEventListener("abort", () => xhr.abort());

        xhr.upload.onprogress = (ev) => {
          if (ev.lengthComputable) {
            const pct = Math.min(96, Math.max(8, Math.round((ev.loaded / ev.total) * 90) + 6));
            setUploadProgress({
              stage: "uploading",
              percent: pct,
              detail: `Uploading to Drive / ${session.folderName} (${formatBytesCompact(ev.loaded)} / ${formatBytesCompact(ev.total)})`,
              originalBytes: f.size,
              currentBytes: f.size,
            });
          }
        };

        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              const parsed = JSON.parse(xhr.responseText || "{}");
              if (parsed.id) return resolve(String(parsed.id));
            } catch {
              /* fall through */
            }
            reject(new Error("Google Drive upload finished without file ID."));
          } else {
            reject(new Error(`Google Drive upload error (${xhr.status})`));
          }
        };
        xhr.onerror = () => reject(new Error("Network error uploading to Google Drive."));
        xhr.onabort = () => reject(new Error("Upload cancelled"));
        xhr.send(f);
      });

      setUploadProgress({
        stage: "uploading",
        percent: 98,
        detail: "Enabling read-only student playback link...",
        originalBytes: f.size,
        currentBytes: f.size,
      });

      const fin = await finalizeDriveUploadFn({ data: { fileId } });
      updateField("videoUrl", fin.previewUrl);
      setLastUploadSavings(`Saved directly to Drive / Learnify AI Courses / ${session.folderName}`);
      toast.success(`Uploaded to your Google Drive folder (${session.folderName})!`);
      qc.invalidateQueries({ queryKey: ["creator-drive-status"] });
    } catch (err: any) {
      if (err?.message !== "Upload cancelled") {
        toast.error(err?.message || "Google Drive upload failed.");
      }
    } finally {
      setUploadingVideo(false);
      setUploadProgress(null);
      uploadAbortRef.current = null;
    }
  }
  const [transcriptStatus, setTranscriptStatus] = useState<
    "idle" | "working" | "ready" | "unavailable" | "too-large"
  >("idle");
  const [transcriptCueCount, setTranscriptCueCount] = useState(0);

  // Transcribe at publish-time so learners never wait at watch-time.
  // YouTube captions fetch in seconds; MP4s go through Whisper (≤24MB).
  async function transcribeLesson(
    targetLessonId: string,
    videoUrl: string,
    opts?: { silent?: boolean },
  ) {
    if (!videoUrl.trim() || transcriptStatus === "working") return;
    setTranscriptStatus("working");
    if (!opts?.silent) toast.info("Transcribing lesson audio…");
    try {
      const res = await transcribeFn({
        data: { lessonId: targetLessonId, courseId, videoUrl: videoUrl.trim() },
      });
      const cues = (res as any)?.cues ?? [];
      const text = (res as any)?.text ?? "";
      if (text) {
        setTranscriptCueCount(cues.length);
        setTranscriptStatus("ready");
        toast.success(
          `Transcript ready (${cues.length > 0 ? `${cues.length} timed cues` : "captions"} — saved for player, summary & AI)`,
        );
      } else if ((res as any)?.status === "too-large") {
        setTranscriptStatus("too-large");
        toast.info("Video exceeds 24MB — transcript skipped (YouTube link recommended).");
      } else {
        setTranscriptStatus("unavailable");
        if (!opts?.silent) toast.info("No transcript available for this video yet.");
      }
    } catch (e: any) {
      setTranscriptStatus("unavailable");
      if (!opts?.silent) toast.error(e?.message ?? "Transcription failed.");
    }
  }

  async function handleVideoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (e.target) e.target.value = "";
    if (!f) return;
    if (f.size > MAX_CREATOR_VIDEO_BYTES) {
      return toast.error(`Video exceeds 2 GB maximum (${formatBytesCompact(f.size)})`);
    }

    const controller = new AbortController();
    uploadAbortRef.current = controller;
    setUploadingVideo(true);
    setLastUploadSavings(null);
    setUploadProgress({
      stage: "inspecting",
      percent: 5,
      detail: `Inspecting ${f.name} (${formatBytesCompact(f.size)})...`,
      originalBytes: f.size,
      currentBytes: f.size,
    });

    try {
      const [meta, cap] = await Promise.all([
        inspectVideoMetadata(f),
        ensureBucketFn({ data: { bucket: "community-uploads" } }).catch(() => ({
          r2Enabled: false,
          bucketUpdated: false,
          bucketLimitBytes: null,
          safeFreeTierMaxBytes: FREE_TIER_SAFE_BYTES,
        })),
      ]);

      let fileToUpload = f;
      const extOriginal = f.name.split(".").pop() || "mp4";
      let objectPath = `lesson_videos/${courseId}/${Date.now()}.${extOriginal}`;
      let publicUrl = "";

      // Fast path 1: Direct high-speed upload to Cloudflare R2 (zero 50 MB cap, 10 GB/mo free)
      if (cap?.r2Enabled) {
        if (compressionPreset === "compact_720p" && f.size > FREE_TIER_SAFE_BYTES) {
          const compRes = await compressVideoSmart(
            f,
            "compact_720p",
            meta,
            (snap) => setUploadProgress(snap),
            controller.signal,
          );
          fileToUpload = compRes.file;
          if (compRes.compressed) {
            const savedPct = Math.round(((f.size - fileToUpload.size) / f.size) * 100);
            setLastUploadSavings(
              `Compressed ${formatBytesCompact(f.size)} -> ${formatBytesCompact(fileToUpload.size)} (${savedPct}% smaller)`,
            );
          }
        }
        const extR2 = fileToUpload.name.split(".").pop() || "mp4";
        objectPath = `lesson_videos/${courseId}/${Date.now()}.${extR2}`;
        const r2 = await getR2UrlFn({
          data: { objectPath, contentType: fileToUpload.type || "video/mp4" },
        });
        await uploadFileToPresignedUrl({
          uploadUrl: r2.uploadUrl,
          file: fileToUpload,
          onProgress: (snap) => setUploadProgress(snap),
          signal: controller.signal,
        });
        publicUrl = r2.publicUrl;
      } else {
        // Fast path 2: Supabase Storage (auto-compresses files > 44 MB cleanly to < 44 MB Free-Tier safe limit)
        if (f.size > FREE_TIER_SAFE_BYTES && compressionPreset !== "original") {
          toast.info(
            `Optimizing ${formatBytesCompact(f.size)} video cleanly under 44 MB for fast upload...`,
          );
          const compRes = await compressVideoSmart(
            f,
            compressionPreset,
            meta,
            (snap) => setUploadProgress(snap),
            controller.signal,
            { targetMaxBytes: FREE_TIER_TARGET_BYTES, forceCompress: f.size > FREE_TIER_SAFE_BYTES },
          );
          fileToUpload = compRes.file;
          if (compRes.compressed) {
            const savedPct = Math.round(((f.size - fileToUpload.size) / f.size) * 100);
            const summary = `Compressed ${formatBytesCompact(f.size)} -> ${formatBytesCompact(fileToUpload.size)} (${savedPct}% smaller)`;
            setLastUploadSavings(summary);
            toast.success(summary);
          } else if (compRes.reason) {
            toast.info(compRes.reason);
          }
        } else if (f.size <= FREE_TIER_SAFE_BYTES && compressionPreset === "compact_720p") {
          const compRes = await compressVideoSmart(
            f,
            "compact_720p",
            meta,
            (snap) => setUploadProgress(snap),
            controller.signal,
          );
          fileToUpload = compRes.file;
        }

        if (controller.signal.aborted) {
          throw new Error("Upload cancelled");
        }

        const ext = fileToUpload.name.split(".").pop() || "mp4";
        objectPath = `lesson_videos/${courseId}/${Date.now()}.${ext}`;

        try {
          publicUrl = await uploadVideoResumable({
            bucket: "community-uploads",
            objectPath,
            file: fileToUpload,
            onProgress: (snap) => setUploadProgress(snap),
            signal: controller.signal,
          });
        } catch (upErr: any) {
          // Automatic recovery on 413 / Supabase Free Tier 50 MB limit (even if 'Original' was selected)
          if (upErr instanceof StorageBucketLimitError || upErr?.name === "StorageBucketLimitError") {
            toast.info(
              `${formatBytesCompact(fileToUpload.size)} hit Supabase's 50 MB per-file cap — auto-optimizing to crisp < 42 MB HD & retrying...`,
            );
            const retryComp = await compressVideoSmart(
              f,
              "compact_720p",
              meta,
              (snap) => setUploadProgress(snap),
              controller.signal,
              { targetMaxBytes: FREE_TIER_TARGET_BYTES, forceCompress: true },
            );
            fileToUpload = retryComp.file;
            if (fileToUpload.size > FREE_TIER_SAFE_BYTES + 4 * 1024 * 1024) {
              throw new Error(
                `Compressed size (${formatBytesCompact(fileToUpload.size)}) still exceeds Supabase Free Tier's 50 MB cap for long videos. Paste an Unlisted YouTube URL or configure free Cloudflare R2 (10 GB free).`,
              );
            }
            const extRetry = fileToUpload.name.split(".").pop() || "mp4";
            objectPath = `lesson_videos/${courseId}/${Date.now()}.${extRetry}`;
            publicUrl = await uploadVideoResumable({
              bucket: "community-uploads",
              objectPath,
              file: fileToUpload,
              onProgress: (snap) => setUploadProgress(snap),
              signal: controller.signal,
            });
            const savedPct = Math.round(((f.size - fileToUpload.size) / f.size) * 100);
            setLastUploadSavings(
              `Auto-optimized ${formatBytesCompact(f.size)} -> ${formatBytesCompact(fileToUpload.size)} (${savedPct}% smaller)`,
            );
          } else {
            throw upErr;
          }
        }
      }

      if (controller.signal.aborted) {
        throw new Error("Upload cancelled");
      }

      let thumbDataUrl: string | null = null;
      try {
        thumbDataUrl = await generateVideoThumbnail(f);
      } catch (err) {
        console.warn("Could not generate thumbnail", err);
      }

      updateField("videoUrl", publicUrl);
      toast.success(`Video uploaded cleanly (${formatBytesCompact(fileToUpload.size)})`);
      qc.invalidateQueries({ queryKey: ["creator-storage-status"] });
      void logUploadFn({
        data: {
          fileName: f.name,
          originalBytes: f.size,
          uploadedBytes: fileToUpload.size,
          backend: cap?.r2Enabled ? "r2" : "supabase",
          status: "success",
          message: `Uploaded cleanly (${formatBytesCompact(fileToUpload.size)})`,
        },
      }).catch(() => {});

      if (thumbDataUrl) {
        const { data: courseData } = await supabase
          .from("courses")
          .select("cover_url")
          .eq("id", courseId)
          .single();
        if (courseData && !courseData.cover_url) {
          const thumbBlob = await (await fetch(thumbDataUrl)).blob();
          const thumbPath = `course_covers/${courseId}/thumb_${Date.now()}.jpg`;
          await supabase.storage
            .from("public_assets")
            .upload(thumbPath, thumbBlob, { upsert: true });
          const { data: pData } = supabase.storage.from("public_assets").getPublicUrl(thumbPath);
          await supabase.from("courses").update({ cover_url: pData.publicUrl }).eq("id", courseId);
          toast.success("Generated thumbnail applied as course cover!");
        }
      }
    } catch (err: any) {
      if (err?.message === "Upload cancelled") {
        toast.info("Video upload cancelled");
      } else {
        const msg = err?.message ?? "Error uploading video";
        toast.error(msg);
        const errorCode = msg.includes("413") || msg.toLowerCase().includes("bucket") || msg.toLowerCase().includes("50 mb")
          ? "413_BUCKET_LIMIT"
          : msg.toLowerCase().includes("r2")
            ? "R2_UPLOAD_ERROR"
            : "UPLOAD_FAILED";
        void logUploadFn({
          data: {
            fileName: f.name,
            originalBytes: f.size,
            uploadedBytes: 0,
            backend: "supabase",
            status: "failed",
            errorCode,
            message: msg,
            howToFix:
              errorCode === "413_BUCKET_LIMIT"
                ? "Configure Cloudflare R2 (10 GB free) or upgrade Supabase Pro; for short clips (<20m) Auto HD targets <44 MB."
                : "Verify network connection, CORS rules, and storage credentials in Admin System Health.",
          },
        }).catch(() => {});
      }
    } finally {
      setUploadingVideo(false);
      setUploadProgress(null);
      uploadAbortRef.current = null;
    }
  }

  async function handleAiFindVideo() {
    if (!draft.title.trim()) return toast.error("Please enter a lesson title first.");
    setSearchingVideo(true);
    try {
      const res = await searchVideoFn({ data: { query: draft.title } });
      if (res && res.url) {
        updateField("videoUrl", res.url);
        toast.success(`Found video: ${res.title}`);
      } else {
        toast.error("No video found for this title.");
      }
    } catch (e: any) {
      toast.error(e?.message ?? "Error searching for video.");
    } finally {
      setSearchingVideo(false);
    }
  }

  async function handleAiWriteNotes() {
    if (!draft.title.trim()) return toast.error("Please enter a lesson title first.");
    setGeneratingNotes(true);
    try {
      const res = await generateNotesFn({
        data: {
          title: draft.title.trim(),
          courseTitle: courseTitle || "General Course",
        },
      });
      if (res && res.notes) {
        updateField("description", deduplicateLessonSections(res.notes));
        toast.success("AI generated summary and notes!");
      }
    } catch (e: any) {
      toast.error(e?.message ?? "Error generating notes.");
    } finally {
      setGeneratingNotes(false);
    }
  }

  async function handleAiGenerateVideo() {
    if (!draft.title.trim()) return toast.error("Please enter a lesson title first.");
    setGeneratingVideo(true);
    try {
      const res = await generateExplainerFn({
        data: {
          title: draft.title.trim(),
          courseTitle: courseTitle || "General Course",
          content: draft.description || "",
        },
      });
      if (res && res.explainer) {
        const slides = res.explainer.slides || [];
        const slidesMd = slides
          .map(
            (s: any) =>
              `\n\n### Slide ${s.slideNumber}: ${s.heading}\n${(s.bullets || []).map((b: string) => `- ${b}`).join("\n")}\n\n> **Narration Script:** ${s.narrationScript}`,
          )
          .join("\n");
        const fullContent =
          (draft.description || "") + "\n\n## AI Video Explainer Storyboard" + slidesMd;
        updateField("description", deduplicateLessonSections(fullContent));
        toast.success(
          `AI Generated ${slides.length}-slide video storyboard! (${res.explainer.estimatedDurationSec}s)`,
        );
      } else {
        toast.error("Could not generate video storyboard.");
      }
    } catch (e: any) {
      toast.error(e?.message ?? "Error generating video explainer.");
    } finally {
      setGeneratingVideo(false);
    }
  }

  async function save() {
    if (!draft.title.trim()) return toast.error("Title required");
    if (videoError) return toast.error(videoError);
    setSaving(true);
    const cleanedContent = deduplicateLessonSections(draft.description.trim());
    const payload = {
      course_id: courseId,
      title: draft.title.trim(),
      description: cleanedContent || null,
      content_md: cleanedContent || null,
      video_url: draft.videoUrl.trim() || null,
      duration_minutes: Number(draft.duration) || 0,
      order_index: Number(draft.orderIndex) || 0,
      is_preview: draft.isPreview,
    };
    const { data, error } = lesson
      ? await supabase.from("lessons").update(payload).eq("id", lesson.id).select("id").single()
      : await supabase.from("lessons").insert(payload).select("id").single();
    setSaving(false);
    if (error) return toast.error(error.message);
    const savedId = (data as any)?.id ?? lesson?.id;
    if (savedId) {
      try {
        await saveResourcesFn({ data: { lessonId: savedId, courseId, resources } });
        qc.invalidateQueries({ queryKey: ["lesson-resources", savedId] });
      } catch (resErr: any) {
        toast.warning(resErr?.message || "Lesson saved, but attachments failed to sync.");
      }
    }
    clearDraft();
    toast.success(lesson ? "Lesson updated" : "Lesson added");
    // Transcribe in the background right after publish — never at watch-time.
    const savedVideoUrl = draft.videoUrl.trim();
    if (savedId && savedVideoUrl) {
      void transcribeLesson(savedId, savedVideoUrl, { silent: false });
    }
    onSaved();
  }

  function handleCancel() {
    if (isDirty) {
      if (
        !window.confirm(
          "You have unsaved edits in this lesson. Your draft is saved locally. Close editor?",
        )
      ) {
        return;
      }
    }
    onCancel();
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
      <div className="flex-1 min-h-0 overflow-y-auto px-6 py-4 space-y-4">
        <DraftRecoveryBanner
          hasRecoverableDraft={hasRecoverableDraft}
          recoverableDraftDate={recoverableDraftDate}
          onRestore={restoreDraft}
          onDiscard={discardRecoverableDraft}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Lesson Title</Label>
            <Input
              value={draft.title}
              onChange={(e) => updateField("title", e.target.value)}
              maxLength={120}
              placeholder="e.g. 01. Introduction and Setup"
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label>Video URL (YouTube link or local video up to 2 GB)</Label>
              <div className="flex items-center gap-1 rounded-lg border bg-muted/40 p-0.5 text-[11px]">
                {(
                  [
                    { id: "smart_hd", label: "Auto HD (<44 MB)" },
                    { id: "compact_720p", label: "Compact 720p" },
                    { id: "original", label: "Original HD (High-Capacity)" },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    disabled={uploadingVideo}
                    onClick={() => setCompressionPreset(mode.id)}
                    className={cn(
                      "px-2 py-0.5 rounded-md font-medium transition-colors cursor-pointer",
                      compressionPreset === mode.id
                        ? "bg-primary text-primary-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap sm:flex-nowrap gap-2">
              <Input
                value={draft.videoUrl}
                onChange={(e) => updateField("videoUrl", e.target.value)}
                placeholder="YouTube, Google Drive (/view link), or uploaded MP4 URL…"
                aria-invalid={!!videoError}
                className="flex-1 min-w-[180px]"
              />
              <label
                className={cn(
                  "h-10 px-3 text-xs shrink-0 flex items-center gap-1.5 border rounded-md font-medium cursor-pointer transition",
                  uploadingVideo ? "opacity-50 cursor-not-allowed bg-muted" : "hover:bg-secondary",
                )}
              >
                {uploadingVideo ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                Upload Video
                <input
                  type="file"
                  accept="video/*,.mp4,.mov,.webm,.m4v,.mkv"
                  className="hidden"
                  onChange={handleVideoUpload}
                  disabled={uploadingVideo}
                />
              </label>
              <label
                title="Upload directly into your isolated Google Drive / Learnify AI Courses / <Course> folder"
                className={cn(
                  "h-10 px-3 text-xs shrink-0 flex items-center gap-1.5 border border-[#1D4ED8]/40 bg-[#1D4ED8]/10 text-[#1E40AF] dark:text-[#84D892] rounded-md font-semibold cursor-pointer transition",
                  uploadingVideo
                    ? "opacity-50 cursor-not-allowed bg-muted"
                    : "hover:bg-[#1D4ED8]/20",
                )}
              >
                <FolderSync className="h-3.5 w-3.5 shrink-0" />
                Upload to My Drive
                <input
                  type="file"
                  accept="video/*,.mp4,.mov,.webm,.m4v,.mkv"
                  className="hidden"
                  onChange={handleDriveVideoUpload}
                  disabled={uploadingVideo}
                />
              </label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAiFindVideo}
                disabled={searchingVideo}
                className="h-10 text-xs shrink-0 flex items-center gap-1.5 bg-primary/5 hover:bg-primary/10 border-primary/20 text-primary"
              >
                {searchingVideo ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Youtube className="h-3.5 w-3.5 text-red-500 fill-red-500" />
                )}
                AI Find
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAiGenerateVideo}
                disabled={generatingVideo}
                title="Generate AI video narration & storyboard for this lesson"
                className="h-10 text-xs shrink-0 flex items-center gap-1.5 bg-purple-500/10 hover:bg-purple-500/20 border-purple-500/30 text-purple-600 dark:text-purple-400"
              >
                {generatingVideo ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5 text-purple-500" />
                )}
                AI Video
              </Button>
            </div>
            {videoError && !uploadingVideo ? (
              <p className="text-[11px] text-destructive">{videoError}</p>
            ) : !draft.videoUrl.trim() ? (
              <p className="text-[11px] text-muted-foreground">
                No video attached — saves cleanly as an interactive reading, infographic, or Watch &amp; Code lesson (or paste YouTube / Drive / upload MP4 above).
              </p>
            ) : draft.videoUrl && !videoError ? (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[11px] text-emerald-600 flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" /> Playable video attached
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowVideoCheck((s) => !s)}
                    className="text-[11px] font-semibold flex items-center gap-1 text-[#1D4ED8] hover:underline cursor-pointer"
                  >
                    <PlayCircle className="h-3.5 w-3.5" />
                    {showVideoCheck ? "Hide Video & Audio Check" : "Test Playback & Sound"}
                  </button>
                  {lesson?.id && (
                  <button
                    type="button"
                    onClick={() => void transcribeLesson(lesson.id, draft.videoUrl)}
                    disabled={transcriptStatus === "working"}
                    className="text-[11px] font-medium flex items-center gap-1 text-primary hover:underline disabled:opacity-50"
                  >
                    {transcriptStatus === "working" ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Captions className="h-3 w-3" />
                    )}
                    {transcriptStatus === "working" ? "Transcribing…" : "Transcribe audio"}
                  </button>
                )}
                {transcriptStatus === "ready" && (
                  <span className="text-[11px] text-emerald-600">
                    Transcript saved{transcriptCueCount > 0 ? ` (${transcriptCueCount} cues)` : ""} — player, summary & AI will use it
                  </span>
                )}
                {transcriptStatus === "too-large" && (
                  <span className="text-[11px] text-amber-600">
                    File over 24MB — transcript skipped
                  </span>
                )}
                {transcriptStatus === "unavailable" && (
                  <span className="text-[11px] text-muted-foreground">
                    No transcript found for this video
                  </span>
                )}
                </div>
                {showVideoCheck && (() => {
                  const emb = buildCourseVideoEmbedUrl(draft.videoUrl, 0);
                  if (!emb.ok) return null;
                  const isMp4 = !emb.isYoutube && !emb.isGoogleDrive;
                  return (
                    <div className="rounded-xl border bg-black/95 overflow-hidden aspect-video max-h-64 relative">
                      {isMp4 ? (
                        <video
                          src={emb.src}
                          controls
                          playsInline
                          preload="metadata"
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <iframe
                          src={emb.src}
                          title="Lesson Video & Audio Check"
                          className="w-full h-full border-0"
                          allow="autoplay; fullscreen; picture-in-picture"
                          allowFullScreen
                        />
                      )}
                    </div>
                  );
                })()}
              </div>
            ) : uploadingVideo ? (
              <AnimatePresence>
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.99 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="mt-2 rounded-2xl border border-primary/25 bg-gradient-to-br from-primary/8 via-card to-emerald-500/5 p-4 space-y-3 shadow-sm"
                >
                  {/* 4-Step Animated Stage Pills */}
                  <div className="grid grid-cols-4 gap-1.5 text-[10px]">
                    {[
                      { id: "inspecting", label: "1. Inspect" },
                      { id: "compressing", label: "2. Optimize" },
                      { id: "uploading", label: "3. Upload" },
                      { id: "finalizing", label: "4. Publish" },
                    ].map((st, idx) => {
                      const stages = ["inspecting", "compressing", "uploading", "finalizing"];
                      const currIdx = stages.indexOf(uploadProgress?.stage || "inspecting");
                      const done = idx < currIdx;
                      const active = idx === currIdx;
                      return (
                        <div
                          key={st.id}
                          className={cn(
                            "rounded-lg px-2 py-1 text-center font-semibold border transition-all",
                            done
                              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
                              : active
                                ? "bg-primary/15 text-primary border-primary/40 animate-pulse"
                                : "bg-muted/40 text-muted-foreground border-transparent",
                          )}
                        >
                          {st.label}
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-foreground flex items-center gap-1.5">
                      <Gauge className="h-3.5 w-3.5 text-primary animate-pulse" />
                      {uploadProgress?.stage === "compressing"
                        ? "Optimizing HD Video Locally"
                        : uploadProgress?.stage === "uploading"
                          ? "High-Speed Chunked Upload"
                          : uploadProgress?.stage === "finalizing"
                            ? "Generating Preview & CDN Link"
                            : "Inspecting Video Metadata"}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-primary">
                        {uploadProgress?.percent ?? 0}%
                      </span>
                      <button
                        type="button"
                        onClick={() => uploadAbortRef.current?.abort()}
                        className="text-[11px] font-semibold text-rose-500 hover:underline cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>

                  <div className="relative h-2.5 w-full rounded-full bg-muted overflow-hidden">
                    <motion.div
                      className="h-full rounded-full bg-gradient-to-r from-[#0A1128] via-[#1D4ED8] to-[#00A6FB]"
                      initial={{ width: "4%" }}
                      animate={{ width: `${Math.max(4, uploadProgress?.percent ?? 5)}%` }}
                      transition={{ duration: 0.25, ease: "easeOut" }}
                    />
                  </div>

                  {uploadProgress?.detail && (
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground font-mono">
                      <span>{uploadProgress.detail}</span>
                      {uploadProgress.originalBytes > 0 && (
                        <span>{formatBytesCompact(uploadProgress.originalBytes)}</span>
                      )}
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            ) : lastUploadSavings ? (
              <p className="text-[11px] text-emerald-600 font-medium">{lastUploadSavings}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label>Duration (minutes)</Label>
            <Input
              type="number"
              min={0}
              value={draft.duration}
              onChange={(e) => updateField("duration", Number(e.target.value))}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Order Index</Label>
            <Input
              type="number"
              min={0}
              value={draft.orderIndex}
              onChange={(e) => updateField("orderIndex", Number(e.target.value))}
            />
          </div>

          <div className="flex items-center gap-2 sm:col-span-2">
            <Switch
              checked={draft.isPreview}
              onCheckedChange={(val) => updateField("isPreview", val)}
            />
            <Label className="!m-0">Free Preview Lesson (accessible before enrollment)</Label>
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label>Lesson Content &amp; Notes (Rich Markdown, Tables, Code Blocks, Quizzes)</Label>
            <RichLessonEditor
              value={draft.description}
              onChange={(val) => updateField("description", val)}
              onAiGenerate={handleAiWriteNotes}
              isAiGenerating={generatingNotes}
              lessonTitle={draft.title}
              courseTitle={courseTitle}
            />
          </div>

          <div className="space-y-3 sm:col-span-2 rounded-2xl border border-[#DBEAFE] dark:border-border bg-muted/15 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <Label className="text-xs sm:text-sm font-bold flex items-center gap-1.5">
                  <Paperclip className="h-3.5 w-3.5 text-[#1D4ED8]" />
                  Lesson Resources (PDF, PPT, Word &amp; CheatSheets)
                </Label>
                <p className="text-[11px] text-muted-foreground">
                  Students can preview &amp; download slides, PDFs, Word notes, or interactive CheatSheets directly under this lesson.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#1D4ED8]/35 bg-[#1D4ED8]/10 text-[#1E40AF] dark:text-emerald-300 text-xs font-semibold hover:bg-[#1D4ED8]/20 cursor-pointer transition-colors">
                  {uploadingResource ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  <span>{uploadingResource ? "Uploading..." : "Upload PDF / PPT / Word"}</span>
                  <input
                    type="file"
                    accept=".pdf,.ppt,.pptx,.doc,.docx,application/pdf,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    onChange={handleResourceFileUpload}
                    disabled={uploadingResource}
                    className="hidden"
                  />
                </label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={openCheatSheetPicker}
                  className="h-8 text-xs gap-1.5 border-[#FF8A45]/40 text-orange-700 dark:text-orange-300 hover:bg-[#FF8A45]/10 cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#FF8A45]" />
                  Attach CheatSheet
                </Button>
              </div>
            </div>

            {/* External Document URL Quick Attach */}
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_1.4fr_auto] gap-2">
              <Input
                value={resourceTitleInput}
                onChange={(e) => setResourceTitleInput(e.target.value)}
                placeholder="Resource title (optional)"
                className="h-9 text-xs"
              />
              <Input
                value={resourceLinkInput}
                onChange={(e) => setResourceLinkInput(e.target.value)}
                placeholder="https://... (PDF, PPTX, DOCX or Google Drive file link)"
                className="h-9 text-xs"
              />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleAddResourceLink}
                className="h-9 text-xs cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5 mr-1" /> Add Link
              </Button>
            </div>

            {showCheatSheetPicker && (
              <div className="rounded-xl border border-border bg-card p-3 space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span>Your Saved CheatSheets</span>
                  <button
                    type="button"
                    onClick={() => setShowCheatSheetPicker(false)}
                    className="text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    Close
                  </button>
                </div>
                {loadingCheatSheets ? (
                  <div className="flex items-center gap-2 text-xs text-muted-foreground py-2">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading your CheatSheets...
                  </div>
                ) : myCheatSheets.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-2">
                    No saved CheatSheets yet. Generate one in AI Tools and save it to attach here.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto pr-1">
                    {myCheatSheets.map((cs) => (
                      <button
                        key={cs.id}
                        type="button"
                        onClick={() => {
                          if (resources.some((r) => r.kind === "cheatsheet" && r.title === cs.title)) {
                            return toast.info("CheatSheet already attached");
                          }
                          setResources((prev) => [
                            ...prev,
                            {
                              id: `cs_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                              kind: "cheatsheet",
                              title: cs.title,
                              cheatSheet: cs.data,
                              createdAt: new Date().toISOString(),
                            },
                          ]);
                          toast.success(`Attached CheatSheet: ${cs.title}`);
                        }}
                        className="text-left rounded-lg border border-border/70 p-2 hover:border-[#1D4ED8] hover:bg-[#1D4ED8]/5 transition-colors flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold truncate">{cs.title}</p>
                          <p className="text-[10px] text-muted-foreground">
                            {cs.data?.sections?.length ?? 0} sections · {cs.data?.level || "Study"}
                          </p>
                        </div>
                        <Plus className="h-3.5 w-3.5 text-[#1D4ED8] shrink-0" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {loadingResources ? (
              <div className="text-xs text-muted-foreground flex items-center gap-1.5 py-1">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading lesson attachments...
              </div>
            ) : resources.length > 0 ? (
              <div className="space-y-1.5">
                {resources.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-border/60 bg-background px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="px-1.5 py-0.5 rounded bg-[#1D4ED8]/12 text-[#1E40AF] dark:text-emerald-300 font-bold text-[10px] uppercase shrink-0">
                        {item.kind}
                      </span>
                      <span className="font-medium truncate">{item.title}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setResources((prev) => prev.filter((r) => r.id !== item.id))
                      }
                      aria-label={`Remove ${item.title}`}
                      className="text-rose-500 hover:text-rose-600 p-1 rounded cursor-pointer shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-muted-foreground italic">
                No attachments added to this lesson yet. Remember to click &ldquo;{lesson ? "Update Lesson" : "Save Lesson"}&rdquo; after adding resources.
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="shrink-0 px-6 py-3 border-t bg-muted/20 flex flex-wrap items-center justify-between gap-3">
        <AutosaveStatusBadge
          status={draftStatus}
          lastSavedAt={lastSavedAt}
          isDirty={isDirty}
          onRetry={saveDraftNow}
        />
        <div className="flex items-center gap-2 ml-auto">
          <Button variant="ghost" onClick={handleCancel} disabled={saving}>
            Cancel
          </Button>
          <Button
            variant="outline"
            type="button"
            onClick={async () => {
              await saveDraftNow();
              toast.success("Draft saved");
            }}
            disabled={saving}
          >
            Save Draft
          </Button>
          <Button onClick={save} disabled={saving || !!videoError}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null}
            {lesson ? "Update Lesson" : "Save Lesson"}
          </Button>
        </div>
      </div>
    </div>
  );
}

/* ---------- MCQ Manager ---------- */

type Mcq = {
  id: string;
  course_id: string;
  question: string;
  options: string[];
  answer: number;
  explanation: string | null;
  order_index: number;
};

function McqDialog({ course, onClose }: { course: Course | null; onClose: () => void }) {
  const qc = useQueryClient();
  const aiFn = useServerFn(runAiTool);
  const [topic, setTopic] = useState("");
  const [count, setCount] = useState(10);
  const [generating, setGenerating] = useState(false);
  const [bulkJson, setBulkJson] = useState("");
  const courseId = course?.id;

  const q = useQuery({
    enabled: !!courseId,
    queryKey: ["studio-mcq", courseId],
    queryFn: async () => {
      if (!courseId) return [] as Mcq[];
      const { data, error } = await supabase
        .from("mcq_questions")
        .select("*")
        .eq("course_id", courseId)
        .order("order_index");
      if (error) throw error;
      return (data ?? []) as Mcq[];
    },
  });

  async function generate() {
    if (!course) return;
    const t = topic.trim() || course.title;
    setGenerating(true);
    try {
      const res = await aiFn({ data: { action: "quiz", topic: t, count, difficulty: "medium" } });
      const parsed = JSON.parse((res as any).json) as {
        questions: Array<{
          question: string;
          options: string[];
          answer: number;
          explanation: string;
        }>;
      };
      const startIdx = q.data?.length ?? 0;
      const rows = parsed.questions.map((qq, i) => ({
        course_id: course.id,
        question: qq.question,
        options: qq.options,
        answer: qq.answer,
        explanation: qq.explanation,
        order_index: startIdx + i,
      }));
      const { error } = await supabase.from("mcq_questions").insert(rows);
      if (error) throw error;
      toast.success(`Added ${rows.length} questions`);
      qc.invalidateQueries({ queryKey: ["studio-mcq"] });
    } catch (e: any) {
      toast.error(e?.message ?? "Generation failed");
    } finally {
      setGenerating(false);
    }
  }

  async function bulkAdd() {
    if (!course || !bulkJson.trim()) return;
    try {
      const parsed = JSON.parse(bulkJson);
      const arr = Array.isArray(parsed) ? parsed : parsed.questions;
      if (!Array.isArray(arr)) throw new Error("Expected an array or { questions: [] }");
      const startIdx = q.data?.length ?? 0;
      const rows = arr.map((qq: any, i: number) => ({
        course_id: course.id,
        question: String(qq.question),
        options: qq.options,
        answer: Number(qq.answer),
        explanation: qq.explanation ?? null,
        order_index: startIdx + i,
      }));
      const { error } = await supabase.from("mcq_questions").insert(rows);
      if (error) throw error;
      toast.success(`Added ${rows.length} questions`);
      setBulkJson("");
      qc.invalidateQueries({ queryKey: ["studio-mcq"] });
    } catch (e: any) {
      toast.error(e?.message ?? "Invalid JSON");
    }
  }

  async function remove(id: string) {
    await supabase.from("mcq_questions").delete().eq("id", id);
    qc.invalidateQueries({ queryKey: ["studio-mcq"] });
  }

  async function clearAll() {
    if (!course || !confirm("Delete ALL test questions for this course?")) return;
    await supabase.from("mcq_questions").delete().eq("course_id", course.id);
    qc.invalidateQueries({ queryKey: ["studio-mcq"] });
  }

  return (
    <Dialog open={!!course} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-primary" /> {course?.title} · Final Test
          </DialogTitle>
          <DialogDescription>
            Add MCQs students must pass (≥70%) to claim their certificate.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-lg border p-3 space-y-2 bg-muted/30">
            <Label className="text-xs">AI-generate questions</Label>
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_100px_auto] gap-2">
              <Input
                placeholder={`Topic (defaults to "${course?.title ?? "course"}")`}
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
              />
              <Input
                type="number"
                min={3}
                max={20}
                value={count}
                onChange={(e) => setCount(Number(e.target.value) || 10)}
              />
              <Button onClick={generate} disabled={generating}>
                {generating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}{" "}
                Generate
              </Button>
            </div>
          </div>

          <div className="rounded-lg border p-3 space-y-2">
            <Label className="text-xs">Bulk add JSON</Label>
            <Textarea
              rows={4}
              placeholder={`[{"question":"...","options":["a","b","c","d"],"answer":0,"explanation":"..."}]`}
              value={bulkJson}
              onChange={(e) => setBulkJson(e.target.value)}
              className="font-mono text-xs"
            />
            <Button size="sm" onClick={bulkAdd} disabled={!bulkJson.trim()}>
              Add from JSON
            </Button>
          </div>

          <div className="flex items-center justify-between">
            <p className="text-sm font-medium">{q.data?.length ?? 0} questions</p>
            {(q.data?.length ?? 0) > 0 && (
              <Button size="sm" variant="ghost" className="text-destructive" onClick={clearAll}>
                <Trash2 className="h-4 w-4" /> Clear all
              </Button>
            )}
          </div>

          {q.isLoading ? (
            <Loader2 className="h-5 w-5 animate-spin mx-auto" />
          ) : (
            <ul className="space-y-2">
              {(q.data ?? []).map((qq, i) => (
                <li key={qq.id} className="border rounded-lg p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">
                        {i + 1}. {qq.question}
                      </p>
                      <ul className="text-xs text-muted-foreground mt-1 space-y-0.5">
                        {qq.options.map((o, idx) => (
                          <li
                            key={idx}
                            className={idx === qq.answer ? "text-emerald-600 font-medium" : ""}
                          >
                            {String.fromCharCode(65 + idx)}. {o} {idx === qq.answer && "✓"}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <Button size="icon" variant="ghost" onClick={() => remove(qq.id)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ---------- My AI Course Builder ---------- */
function AiBuilderDialog({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}) {
  const genFn = useServerFn(generateFullCourse);
  const matFn = useServerFn(materializeCourse);
  const navigate = useNavigate();
  const [topic, setTopic] = useState("");
  const [level, setLevel] = useState<"Beginner" | "Intermediate" | "Advanced">("Beginner");
  const [audience, setAudience] = useState("");
  const [category, setCategory] = useState("Programming");
  const [count, setCount] = useState(4);
  const [price, setPrice] = useState(0);
  const [published, setPublished] = useState(false);
  const [blueprint, setBlueprint] = useState<any>(null);
  const [busy, setBusy] = useState<"" | "gen" | "save">("");

  const generate = async () => {
    if (!topic.trim()) return toast.error("Enter a topic");
    setBusy("gen");
    try {
      const r = await genFn({
        data: { topic, level, audience: audience || undefined, modules: count, category },
      });
      setBlueprint(r.course);
      toast.success("Course blueprint ready — review and create");
    } catch (e: any) {
      toast.error(e?.message ?? "Generation failed");
    } finally {
      setBusy("");
    }
  };

  const materialize = async () => {
    if (!blueprint) return;
    setBusy("save");
    try {
      const r = await matFn({
        data: { blueprint, price_inr: price, instructor: "Learnify AI", published },
      });
      toast.success(`Course created (slug: ${r.slug})`);
      setBlueprint(null);
      setTopic("");
      onCreated();
      try {
        if (r?.slug) navigate({ to: "/courses/$slug", params: { slug: r.slug } });
      } catch {
        /* ignore */
      }
    } catch (e: any) {
      toast.error(e?.message ?? "Save failed");
    } finally {
      setBusy("");
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Wand2 className="h-5 w-5 text-primary" /> My AI Course Builder
          </DialogTitle>
          <DialogDescription>
            Generates modules → chapters → real-world examples → projects → assignments → MCQs.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Topic</Label>
              <Input
                placeholder="e.g. Full-stack Next.js + tRPC + Prisma"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                maxLength={300}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Level</Label>
              <select
                className="w-full h-9 rounded-md border bg-background px-2 text-sm"
                value={level}
                onChange={(e) => setLevel(e.target.value as any)}
              >
                <option>Beginner</option>
                <option>Intermediate</option>
                <option>Advanced</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label>Modules</Label>
              <Input
                type="number"
                min={2}
                max={8}
                value={count}
                onChange={(e) => setCount(Number(e.target.value) || 4)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Input value={category} onChange={(e) => setCategory(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Price (INR)</Label>
              <Input
                type="number"
                min={0}
                value={price}
                onChange={(e) => setPrice(Number(e.target.value) || 0)}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Target audience (optional)</Label>
              <Input
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                placeholder="e.g. junior frontend engineers learning the backend"
              />
            </div>
            <div className="flex items-center gap-2 sm:col-span-2">
              <Switch checked={published} onCheckedChange={setPublished} />
              <Label className="!m-0">Publish immediately</Label>
            </div>
          </div>

          <Button onClick={generate} disabled={busy !== ""} className="w-full">
            {busy === "gen" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}{" "}
            Generate blueprint
          </Button>

          {blueprint && (
            <div className="space-y-3 mt-2">
              <div className="rounded-lg border p-3 bg-muted/30">
                <p className="font-display font-semibold">{blueprint.title}</p>
                <p className="text-xs text-muted-foreground">{blueprint.description}</p>
                <p className="text-[11px] mt-1">
                  {blueprint.modules?.length} modules ·{" "}
                  {blueprint.modules?.reduce(
                    (s: number, m: any) => s + (m.chapters?.length ?? 0),
                    0,
                  )}{" "}
                  chapters · {blueprint.mcqs?.length ?? 0} MCQs
                </p>
              </div>
              <ul className="text-xs space-y-2 max-h-[280px] overflow-y-auto border rounded-lg p-3">
                {blueprint.modules?.map((m: any, i: number) => (
                  <li key={i}>
                    <p className="font-semibold">
                      {i + 1}. {m.title}
                    </p>
                    <p className="text-muted-foreground">{m.description}</p>
                    <ul className="ml-4 list-disc text-muted-foreground">
                      {m.chapters?.map((c: any, ci: number) => (
                        <li key={ci}>{c.title}</li>
                      ))}
                    </ul>
                    {m.project && (
                      <p className="ml-4 text-primary">📦 Project: {m.project.title}</p>
                    )}
                  </li>
                ))}
              </ul>
              <Button onClick={materialize} disabled={busy !== ""} className="w-full">
                {busy === "save" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}{" "}
                Create course in catalog
              </Button>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ---------- Assignments Manager ---------- */
type Assignment = {
  id: string;
  title: string;
  prompt: string;
  starter_code: string | null;
  order_index: number;
};

function AssignmentsManagerDialog({
  course,
  onClose,
}: {
  course: Course | null;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");
  const [prompt, setPrompt] = useState("");
  const [starter, setStarter] = useState("");
  const courseId = course?.id;

  const q = useQuery({
    enabled: !!courseId,
    queryKey: ["studio-assignments", courseId],
    queryFn: async () => {
      if (!courseId) return [] as Assignment[];
      const { data, error } = await supabase
        .from("course_assignments")
        .select("*")
        .eq("course_id", courseId)
        .order("order_index");
      if (error) throw error;
      return (data ?? []) as Assignment[];
    },
  });

  const add = async () => {
    if (!course || !title.trim() || !prompt.trim()) return toast.error("Title and prompt required");
    const idx = q.data?.length ?? 0;
    const { error } = await supabase.from("course_assignments").insert({
      course_id: course.id,
      title: title.trim(),
      prompt: prompt.trim(),
      starter_code: starter.trim() || null,
      order_index: idx,
    });
    if (error) return toast.error(error.message);
    setTitle("");
    setPrompt("");
    setStarter("");
    setAdding(false);
    qc.invalidateQueries({ queryKey: ["studio-assignments"] });
    toast.success("Assignment added");
  };

  const remove = async (id: string) => {
    await supabase.from("course_assignments").delete().eq("id", id);
    qc.invalidateQueries({ queryKey: ["studio-assignments"] });
  };

  return (
    <Dialog open={!!course} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ClipboardList className="h-5 w-5 text-primary" /> {course?.title} · Assignments
          </DialogTitle>
          <DialogDescription>Practical tasks and projects learners submit.</DialogDescription>
        </DialogHeader>

        {adding ? (
          <div className="space-y-2">
            <Input
              placeholder="Assignment title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={180}
            />
            <Textarea
              rows={5}
              placeholder="Detailed prompt with deliverables…"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              maxLength={4000}
            />
            <Textarea
              rows={4}
              placeholder="Starter code (optional)"
              value={starter}
              onChange={(e) => setStarter(e.target.value)}
              className="font-mono text-xs"
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setAdding(false)}>
                Cancel
              </Button>
              <Button onClick={add}>Save assignment</Button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex justify-end">
              <Button size="sm" onClick={() => setAdding(true)}>
                <Plus className="h-4 w-4" /> Add assignment
              </Button>
            </div>
            {q.isLoading ? (
              <Loader2 className="h-5 w-5 animate-spin mx-auto" />
            ) : (q.data ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">No assignments yet.</p>
            ) : (
              <ul className="space-y-2">
                {(q.data ?? []).map((a, i) => (
                  <li key={a.id} className="border rounded-lg p-3 flex items-start gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">
                        {i + 1}. {a.title}
                      </p>
                      <p className="text-xs text-muted-foreground whitespace-pre-wrap line-clamp-3 mt-1">
                        {a.prompt}
                      </p>
                    </div>
                    <Button size="icon" variant="ghost" onClick={() => remove(a.id)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ---------- Submissions Reviewer ---------- */
function SubmissionsReviewDialog({
  course,
  onClose,
}: {
  course: Course | null;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [feedbackMap, setFeedbackMap] = useState<Record<string, string>>({});
  const [previewSubId, setPreviewSubId] = useState<string | null>(null);
  const courseId = course?.id;

  const q = useQuery({
    enabled: !!courseId,
    queryKey: ["studio-subs", courseId],
    queryFn: async () => {
      if (!courseId) return [];
      const { data, error } = await supabase
        .from("assignment_submissions")
        .select("*, profiles:user_id(full_name, email), course_assignments:assignment_id(title)")
        .eq("course_id", courseId)
        .order("submitted_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const updateStatus = async (id: string, status: string) => {
    const fb = feedbackMap[id];
    const { error } = await supabase
      .from("assignment_submissions")
      .update({
        status,
        feedback: fb ?? undefined,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Updated");
    qc.invalidateQueries({ queryKey: ["studio-subs"] });
  };

  return (
    <Dialog open={!!course} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileCheck2 className="h-5 w-5 text-primary" /> {course?.title} · Submissions
          </DialogTitle>
          <DialogDescription>Review and provide feedback on learner submissions.</DialogDescription>
        </DialogHeader>

        {q.isLoading ? (
          <Loader2 className="h-5 w-5 animate-spin mx-auto" />
        ) : (q.data ?? []).length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">No submissions yet.</p>
        ) : (
          <div className="space-y-3">
            {(q.data ?? []).map((s: any) => (
              <div key={s.id} className="border rounded-lg p-3 space-y-2">
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <div className="min-w-0">
                    <p className="text-sm font-medium">
                      {s.course_assignments?.title ?? "Assignment"}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {s.profiles?.full_name ?? s.profiles?.email ?? "Learner"} ·{" "}
                      {format(new Date(s.submitted_at), "dd MMM HH:mm")}
                    </p>
                  </div>
                  <Badge variant="outline" className="text-[10px] capitalize">
                    {String(s.status).replace("_", " ")}
                  </Badge>
                </div>
                {s.content && (
                  <div className="text-xs whitespace-pre-wrap bg-muted/40 rounded p-2 max-h-40 overflow-y-auto">
                    {s.content}
                  </div>
                )}
                <div className="flex gap-3 text-xs">
                  {s.link_url && (
                    <a
                      className="text-primary underline inline-flex items-center gap-1"
                      href={s.link_url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <ExternalLink className="h-3 w-3" /> Link
                    </a>
                  )}
                  {s.attachment_url && (
                    <div className="flex items-center gap-2">
                      <a
                        className="text-primary underline inline-flex items-center gap-1"
                        href={s.attachment_url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <Paperclip className="h-3 w-3" /> File
                      </a>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 px-2 text-[10px]"
                        onClick={() => setPreviewSubId(previewSubId === s.id ? null : s.id)}
                      >
                        {previewSubId === s.id ? "Hide" : "Preview"}
                      </Button>
                    </div>
                  )}
                </div>
                <Textarea
                  rows={2}
                  placeholder="Feedback for the learner…"
                  defaultValue={s.feedback ?? ""}
                  onChange={(e) => setFeedbackMap((m) => ({ ...m, [s.id]: e.target.value }))}
                />
                {previewSubId === s.id && s.attachment_url && (
                  <div style={{ height: "350px" }}>
                    <FilePreview url={s.attachment_url} />
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => updateStatus(s.id, "needs_changes")}
                  >
                    Needs changes
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => updateStatus(s.id, "reviewed")}
                  >
                    Mark reviewed
                  </Button>
                  <Button size="sm" onClick={() => updateStatus(s.id, "approved")}>
                    Approve
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function YouTubeToolbar({ courseId, onDone }: { courseId: string; onDone: () => void }) {
  const verifyFn = useServerFn(verifyYoutubeKey);
  const startFn = useServerFn(startCourseEnrichment);
  const listRunsFn = useServerFn(listCourseEnrichmentRuns);
  const [verifyUrl, setVerifyUrl] = useState("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<null | { title: string; channel: string }>(null);
  const [withTranscript, setWithTranscript] = useState(true);
  const [targetLanguage, setTargetLanguage] = useState("English");
  const [starting, setStarting] = useState(false);
  const [activeRunId, setActiveRunId] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [pastRuns, setPastRuns] = useState<any[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  async function loadHistory() {
    try {
      const res: any = await listRunsFn({ data: { courseId } });
      setPastRuns(res.runs ?? []);
    } catch {
      /* ignore */
    }
  }
  useEffect(() => {
    loadHistory();
  }, [courseId]);

  async function doVerify() {
    setVerifying(true);
    setVerifyResult(null);
    try {
      const res: any = await verifyFn({ data: { url: verifyUrl } });
      setVerifyResult({ title: res.meta.title, channel: res.meta.channelTitle });
      toast.success("YouTube key is working.");
    } catch (e: any) {
      toast.error(e?.message ?? "Verification failed");
    } finally {
      setVerifying(false);
    }
  }

  async function doStart() {
    setStarting(true);
    try {
      const res: any = await startFn({ data: { courseId, withTranscript, targetLanguage } });
      setActiveRunId(res.runId);
      setDialogOpen(true);
      toast.success("Enrichment started — monitoring progress.");
    } catch (e: any) {
      toast.error(e?.message ?? "Failed to start enrichment");
    } finally {
      setStarting(false);
    }
  }

  return (
    <div className="rounded-lg border bg-muted/30 p-3 space-y-3">
      <div className="flex items-center gap-2 text-sm font-medium">
        <Youtube className="h-4 w-4 text-red-500" /> YouTube tools
      </div>
      <div className="flex flex-col sm:flex-row gap-2">
        <Input
          value={verifyUrl}
          onChange={(e) => setVerifyUrl(e.target.value)}
          placeholder="Paste a YouTube URL to verify the API key"
          className="flex-1"
        />
        <Button size="sm" variant="outline" onClick={doVerify} disabled={verifying}>
          {verifying ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <CheckCircle2 className="h-4 w-4" />
          )}{" "}
          Verify key
        </Button>
      </div>
      {verifyResult && (
        <div className="text-xs text-emerald-600 dark:text-emerald-400">
          ✓ {verifyResult.title} — {verifyResult.channel}
        </div>
      )}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1 border-t">
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          <Switch checked={withTranscript} onCheckedChange={setWithTranscript} />
          Pull transcripts &amp; summarize into lesson content
        </label>
        <div className="flex items-center gap-1.5 text-xs">
          <Languages className="h-3.5 w-3.5 text-[#1D4ED8]" />
          <select
            value={targetLanguage}
            onChange={(e) => setTargetLanguage(e.target.value)}
            aria-label="Enrichment output language"
            className="h-8 rounded-md border bg-background px-2 text-xs font-medium"
          >
            {["English", "Hindi", "Hinglish", "Bengali", "Tamil", "Telugu", "Marathi", "Spanish"].map((lang) => (
              <option key={lang} value={lang}>
                {lang}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:ml-auto flex gap-2">
          {activeRunId && (
            <Button size="sm" variant="outline" onClick={() => setDialogOpen(true)}>
              View progress
            </Button>
          )}
          <Button size="sm" onClick={doStart} disabled={starting}>
            {starting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Wand2 className="h-4 w-4" />
            )}{" "}
            Re-run YouTube enrichment
          </Button>
        </div>
      </div>
      <p className="text-[11px] text-muted-foreground">
        Refreshes each lesson&apos;s <code>video_url</code> with the top YouTube match. With
        transcripts on, key takeaways, notes and a glossary are added to lesson content. Cached
        transcripts are reused across courses.
      </p>

      <div className="pt-2 border-t">
        <button
          type="button"
          className="text-xs text-muted-foreground hover:text-foreground underline"
          onClick={() => {
            setShowHistory((s) => !s);
            if (!showHistory) loadHistory();
          }}
        >
          {showHistory ? "Hide" : "Show"} past runs ({pastRuns.length})
        </button>
        {showHistory && (
          <ul className="mt-2 space-y-1 text-xs">
            {pastRuns.map((r) => (
              <li key={r.id} className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  className="underline hover:text-foreground text-muted-foreground"
                  onClick={() => {
                    setActiveRunId(r.id);
                    setDialogOpen(true);
                  }}
                >
                  {format(new Date(r.started_at), "MMM d, HH:mm")}
                </button>
                <Badge variant="outline" className="text-[10px]">
                  {r.status}
                </Badge>
                <Badge variant="outline" className="text-[10px]">
                  key: {r.youtube_key_status}
                </Badge>
                <span className="text-muted-foreground">
                  {r.updated_videos}/{r.total} videos · {r.updated_transcripts} summaries
                  {r.failures?.length ? ` · ${r.failures.length} failed` : ""}
                </span>
              </li>
            ))}
            {!pastRuns.length && <li className="text-muted-foreground">No runs yet.</li>}
          </ul>
        )}
      </div>

      <EnrichmentProgressDialog
        runId={activeRunId}
        open={dialogOpen}
        onOpenChange={(v) => {
          setDialogOpen(v);
          if (!v) {
            loadHistory();
            onDone();
          }
        }}
      />
    </div>
  );
}

async function resizeImageToDataUrl(
  file: File,
  maxWidth: number,
  quality: number,
): Promise<string> {
  const bitmap = await createImageBitmap(file).catch(async () => {
    // Fallback via <img>
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((res, rej) => {
        const i = new Image();
        i.onload = () => res(i);
        i.onerror = rej;
        i.src = url;
      });
      return img as unknown as ImageBitmap;
    } finally {
      URL.revokeObjectURL(url);
    }
  });
  const w = (bitmap as any).width as number;
  const h = (bitmap as any).height as number;
  const scale = Math.min(1, maxWidth / w);
  const tw = Math.round(w * scale);
  const th = Math.round(h * scale);
  const canvas = document.createElement("canvas");
  canvas.width = tw;
  canvas.height = th;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported");
  ctx.drawImage(bitmap as any, 0, 0, tw, th);
  return canvas.toDataURL("image/jpeg", quality);
}

function AiThumbnailDialog({
  open,
  onClose,
  courseId,
  defaultTitle,
  defaultCategory,
  defaultDescription,
  onApply,
}: {
  open: boolean;
  onClose: () => void;
  courseId: string | null;
  defaultTitle: string;
  defaultCategory: string;
  defaultDescription: string;
  onApply: (dataUrl: string) => void;
}) {
  const [style, setStyle] = useState<string>("bold");
  const [colors, setColors] = useState("");
  const [notes, setNotes] = useState("");
  const [size, setSize] = useState<SizeKey>("1536x1024");
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [lessonHint, setLessonHint] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [warn, setWarn] = useState<string | null>(null);
  const generate = useServerFn(generateCourseThumbnail);

  useEffect(() => {
    if (open) {
      setPreview(null);
      setError(null);
      setWarn(null);
    }
  }, [open]);

  // Auto-fetch the first lesson title/description so prompts match course theme.
  useEffect(() => {
    if (!open || !courseId) {
      setLessonHint("");
      return;
    }
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("lessons")
        .select("title, description")
        .eq("course_id", courseId)
        .order("order_index", { ascending: true })
        .limit(1)
        .maybeSingle();
      if (cancelled) return;
      if (data) setLessonHint([data.title, data.description].filter(Boolean).join(" — "));
    })();
    return () => {
      cancelled = true;
    };
  }, [open, courseId]);

  const prompt = buildThumbnailPrompt({
    title: defaultTitle || "Untitled course",
    category: defaultCategory,
    description: defaultDescription,
    style,
    colors,
    customNotes: notes,
    lessonHint,
  });

  async function run() {
    setError(null);
    setWarn(null);
    if (!defaultTitle.trim()) {
      setError("Add a course title first.");
      return;
    }
    const unsafe = checkThumbnailPromptSafety(prompt);
    if (unsafe) {
      setError(unsafe);
      return;
    }
    setBusy(true);
    try {
      const res = await generate({ data: { prompt, size } });
      setPreview(res.dataUrl);
      const check = await validateThumbnailImage(res.dataUrl, size);
      if (!check.ok) setWarn(check.message ?? "Generated image failed validation.");
    } catch (e: any) {
      setError(e?.message ?? "Generation failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" /> AI Thumbnail Generator
          </DialogTitle>
          <DialogDescription>
            Pick a style, tweak colors and notes, generate a thumbnail based on your course.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Style template</Label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {THUMBNAIL_STYLES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStyle(s.id)}
                  className={`text-left rounded-xl border p-2.5 text-xs transition ${style === s.id ? "border-primary bg-primary/5" : "hover:bg-accent"}`}
                >
                  <div className="font-medium">{s.label}</div>
                  <div className="text-muted-foreground line-clamp-2 mt-0.5">{s.hint}</div>
                </button>
              ))}
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Colors (optional)</Label>
              <Input
                value={colors}
                onChange={(e) => setColors(e.target.value)}
                placeholder="e.g. indigo & gold, pastel green"
                maxLength={120}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Size</Label>
              <div className="flex gap-1">
                {(["1536x1024", "1024x1024", "1024x1536"] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSize(s)}
                    className={`flex-1 rounded-md border p-1.5 text-xs ${size === s ? "border-primary bg-primary/5 text-primary" : "hover:bg-accent"}`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Extra direction (optional)</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={400}
              rows={2}
              placeholder="e.g. include a small lightbulb icon, no text on bottom-right"
            />
          </div>
          <div className="rounded-md border bg-muted/40 p-2.5 text-[11px] text-muted-foreground">
            <span className="font-medium text-foreground">Prompt preview: </span>
            {prompt}
            {lessonHint && (
              <div className="mt-1 text-[10px] italic">
                Auto-included from first lesson: "{lessonHint.slice(0, 120)}
                {lessonHint.length > 120 ? "…" : ""}"
              </div>
            )}
          </div>
          {error && (
            <div className="rounded-md border border-destructive/40 bg-destructive/10 p-2.5 text-xs text-destructive flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
              <div className="flex-1">
                <div className="font-medium">Generation failed</div>
                <div className="text-[11px] opacity-90">{error}</div>
              </div>
              <Button size="sm" variant="outline" onClick={run} disabled={busy}>
                Retry
              </Button>
            </div>
          )}
          {warn && !error && (
            <div className="rounded-md border border-amber-500/40 bg-amber-500/10 p-2.5 text-xs text-amber-700 dark:text-amber-300 flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" /> <span>{warn}</span>
            </div>
          )}
          {preview && (
            <div className="overflow-hidden rounded-md border bg-muted">
              <img
                src={preview}
                alt="AI thumbnail"
                className="w-full max-h-72 object-contain bg-black/5"
                loading="lazy"
                decoding="async"
              />
            </div>
          )}
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="secondary" onClick={run} disabled={busy}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
            {preview ? "Regenerate" : "Generate"}
          </Button>
          <Button onClick={() => preview && onApply(preview)} disabled={!preview}>
            <ImageIcon className="h-4 w-4" /> Use this thumbnail
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ---------- Projects Manager ---------- */

function ProjectsManagerDialog({
  course,
  onClose,
}: {
  course: Course | null;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [items, setItems] = useState<any[]>([]);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);

  const aq = useQuery({
    enabled: !!course,
    queryKey: ["course-projects", course?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("course_assignments")
        .select("*")
        .eq("course_id", course!.id)
        .order("order_index");
      if (error) throw error;
      // Filter for project-type entries
      return (data ?? []).filter((a: any) => a.title?.startsWith("Project:"));
    },
  });

  useEffect(() => {
    setItems(aq.data ?? []);
  }, [aq.data]);

  const save = async (updated: any[]) => {
    if (!course) return;
    // Delete existing project entries
    const existing = aq.data ?? [];
    const ids = existing.map((a: any) => a.id);
    if (ids.length > 0) {
      await supabase.from("course_assignments").delete().in("id", ids);
    }
    // Insert updated
    const rows = updated.map((p, i) => ({
      course_id: course.id,
      title: `Project: ${p.title}`,
      prompt: p.prompt ?? "",
      starter_code: p.starter_code ?? null,
      order_index: i,
    }));
    const { error } = await supabase.from("course_assignments").insert(rows);
    if (error) return toast.error(error.message);
    toast.success("Projects saved");
    qc.invalidateQueries({ queryKey: ["course-projects", course.id] });
    onClose();
  };

  if (!course) return null;

  return (
    <Dialog open={!!course} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Code2 className="h-4 w-4 text-primary" /> Projects — {course.title}
          </DialogTitle>
          <DialogDescription>
            Hands-on projects for this course. Students see these in the course player.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="flex justify-end">
            <Button
              size="sm"
              onClick={() => {
                setItems([...items, { title: "", prompt: "", starter_code: "" }]);
                setEditingIndex(items.length);
              }}
            >
              <Plus className="h-4 w-4 mr-1" /> Add project
            </Button>
          </div>
          {items.map((p, i) => (
            <div key={i} className="rounded-xl border border-border/60 bg-card p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Project #{i + 1}</span>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-destructive"
                  onClick={() => {
                    setItems(items.filter((_, idx) => idx !== i));
                    if (editingIndex === i) setEditingIndex(null);
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
              <Input
                value={p.title}
                onChange={(e) => {
                  const copy = [...items];
                  copy[i] = { ...copy[i], title: e.target.value };
                  setItems(copy);
                }}
                placeholder="Project title (e.g. Build a Todo App)"
              />
              <textarea
                value={p.prompt}
                onChange={(e) => {
                  const copy = [...items];
                  copy[i] = { ...copy[i], prompt: e.target.value };
                  setItems(copy);
                }}
                placeholder="Project description / instructions"
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm min-h-[80px]"
              />
              <Input
                value={p.starter_code ?? ""}
                onChange={(e) => {
                  const copy = [...items];
                  copy[i] = { ...copy[i], starter_code: e.target.value };
                  setItems(copy);
                }}
                placeholder="Starter code URL (optional)"
              />
            </div>
          ))}
          {items.length === 0 && (
            <div className="text-center text-muted-foreground py-8">No projects yet.</div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={() => save(items)}>Save projects</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
