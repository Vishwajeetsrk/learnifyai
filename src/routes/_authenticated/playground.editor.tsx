import { createFileRoute, Link, useNavigate, redirect } from "@tanstack/react-router";
import { useState, useRef, useEffect, useMemo, lazy, Suspense } from "react";
import { AppShell } from "@/components/AppShell";
import { IDESkeleton } from "@/components/Skeletons";
import { AIPanel } from "@/components/playground/AIPanel";
import { AIAssistantPanel } from "@/components/playground/AIAssistantPanel";
import { APITesterPanel } from "@/components/playground/APITesterPanel";
import { executeCode } from "@/lib/playground/execution";
import {
  createProject,
  deleteProject,
  getProject,
  getProjectFiles,
  updateProject,
  bulkSyncFiles,
} from "@/lib/playground/projects";
import { getChallenge, submitChallenge } from "@/lib/playground/challenges";
import { useServerFn } from "@tanstack/react-start";
import { useQuery as useRQ, useQueryClient } from "@tanstack/react-query";
import {
  Trash2,
  PanelRightOpen,
  PanelRightClose,
  Folders,
  Pencil,
  Check,
  X,
  Loader2,
  Brain,
  Globe,
  Sparkles,
  Camera,
  Lock,
  FilePlus,
  Code2,
  Award,
  BookOpen,
  CheckCircle2,
  Eye,
  Lightbulb,
  RotateCcw,
  Send,
  Trophy,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { detectLanguageFromFilename } from "@/lib/playground/file-language";

// Lazy load heavy IDE components (Sandpack ~2MB + Monaco ~10MB)
const WebIDE = lazy(() =>
  import("@/components/playground/WebIDE").then((m) => ({ default: m.WebIDE })),
);
const StandardIDE = lazy(() =>
  import("@/components/playground/StandardIDE").then((m) => ({ default: m.StandardIDE })),
);

const searchSchema = z.object({
  project: z.string().optional(),
  challenge: z.string().optional(),
});

export const Route = createFileRoute("/_authenticated/playground/editor")({
  validateSearch: (s: Record<string, unknown>) => searchSchema.parse(s),
  beforeLoad: ({ search }) => {
    if (!search.project && !search.challenge) {
      throw redirect({ to: "/playground/projects", statusCode: 301 });
    }
  },
  head: () => ({ meta: [{ title: "Code Editor — Learnify AI" }] }),
  component: PlaygroundEditor,
});

const WEB_TEMPLATES = ["html-css-js", "react", "node"];

function PlaygroundEditor() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { user } = useAuth();
  const { project: projectId, challenge: challengeSlug } = Route.useSearch();

  // Challenge State
  const [showChallengeBrief, setShowChallengeBrief] = useState(true);
  const [showHints, setShowHints] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [submittingChallenge, setSubmittingChallenge] = useState(false);
  const [challengeSolvedNow, setChallengeSolvedNow] = useState(false);

  // Project State
  const [projectTitle, setProjectTitle] = useState("");
  const [template, setTemplate] = useState("blank");
  const [language, setLanguage] = useState("javascript");
  const [projectIsPublic, setProjectIsPublic] = useState(false);
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleInput, setTitleInput] = useState("");

  // File State
  const [files, setFiles] = useState<any[]>([]);
  const [activeFileId, setActiveFileId] = useState<string | null>(null);

  // UI State
  const [activePanel, setActivePanel] = useState<"ai" | "assistant" | "api" | null>("ai");
  const [isNewFileModalOpen, setIsNewFileModalOpen] = useState(false);
  const [newFileName, setNewFileName] = useState("");
  const [saving, setSaving] = useState(false);
  const [running, setRunning] = useState(false);
  const [output, setOutput] = useState<{ stdout: string; stderr: string; code: number } | null>(
    null,
  );
  const [timeMs, setTimeMs] = useState<number | undefined>();
  const [updatingVisibility, setUpdatingVisibility] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);

  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  const handleActiveFileChange = (path: string, code: string) => {
    setFiles((prev) => {
      const updated = prev.map((f) => {
        const fullPath = (f.path === "/" ? "" : f.path) + "/" + f.name;
        if (fullPath === path) {
          return { ...f, content: code };
        }
        return f;
      });
      const matched = updated.find((f) => {
        const fullPath = (f.path === "/" ? "" : f.path) + "/" + f.name;
        return fullPath === path;
      });
      if (matched && matched.id !== activeFileId) {
        setActiveFileId(matched.id);
      }
      return updated;
    });
  };

  const handleCaptureScreenshot = async () => {
    if (!projectId) return toast.error("Save the project first");
    setCapturing(true);
    try {
      const html2canvas = (await import("html2canvas-pro")).default;
      const previewEl = document.querySelector(".sp-preview") as HTMLElement;
      if (!previewEl) return toast.error("Preview not available");
      const canvas = await html2canvas(previewEl, { useCORS: true, scale: 0.5 });
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", 0.8));
      if (!blob) return toast.error("Failed to create screenshot");
      const file = new File([blob], `screenshot-${Date.now()}.webp`, { type: "image/webp" });
      const path = `${user!.id}/screenshots/${projectId}-${Date.now()}.webp`;
      const { error: upErr } = await supabase.storage
        .from("avatars")
        .upload(path, file, { upsert: true });
      if (upErr) throw upErr;
      const publicUrl = supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl;
      await updateProjectFn({ data: { id: projectId!, screenshot_url: publicUrl } });
      qc.invalidateQueries({ queryKey: ["playground-project", projectId] });
      toast.success("Screenshot captured!");
    } catch (e: any) {
      toast.error(e?.message || "Screenshot failed");
    } finally {
      setCapturing(false);
    }
  };

  const execFn = useServerFn(executeCode);
  const createProjFn = useServerFn(createProject);
  const deleteFn = useServerFn(deleteProject);
  const getProjectFn = useServerFn(getProject);
  const getProjectFilesFn = useServerFn(getProjectFiles);
  const updateProjectFn = useServerFn(updateProject);
  const bulkSyncFn = useServerFn(bulkSyncFiles);
  const getChallengeFn = useServerFn(getChallenge);
  const submitChallengeFn = useServerFn(submitChallenge);

  const { data: project, isLoading: loadingProject } = useRQ({
    enabled: !!projectId,
    queryKey: ["playground-project", projectId],
    queryFn: async () => getProjectFn({ data: { id: projectId! } }),
  });

  const { data: fetchedFiles, isLoading: loadingFiles } = useRQ({
    enabled: !!projectId,
    queryKey: ["playground-project-files", projectId],
    queryFn: async () => getProjectFilesFn({ data: { projectId: projectId! } }),
  });

  const { data: challengeData, isLoading: loadingChallenge } = useRQ({
    enabled: !!challengeSlug && !projectId,
    queryKey: ["playground-challenge", challengeSlug],
    queryFn: async () => getChallengeFn({ data: { slug: challengeSlug! } }),
  });

  const challengeStorageKey = useMemo(
    () => (challengeSlug ? `learnify_challenge_${user?.id || "guest"}_${challengeSlug}` : null),
    [challengeSlug, user?.id],
  );

  useEffect(() => {
    if (project) {
      setProjectTitle(project.title ?? "Untitled");
      setLanguage(project.language ?? "javascript");
      setTemplate(project.template ?? "blank");
      setProjectIsPublic(project.is_public ?? false);
    }
  }, [project]);

  useEffect(() => {
    if (fetchedFiles && fetchedFiles.length > 0) {
      setFiles(fetchedFiles);
      if (!activeFileId) setActiveFileId(fetchedFiles[0].id);
    }
  }, [fetchedFiles]);

  useEffect(() => {
    if (!challengeData || projectId) return;
    const chLang = challengeData.language || "javascript";
    setProjectTitle(challengeData.title || "Coding Challenge");
    setLanguage(chLang);
    setTemplate("blank");
    const ext =
      chLang === "python"
        ? "py"
        : chLang === "typescript"
          ? "ts"
          : chLang === "java"
            ? "java"
            : chLang === "cpp"
              ? "cpp"
              : "js";
    let savedCode = "";
    if (challengeStorageKey && typeof window !== "undefined") {
      try {
        savedCode = localStorage.getItem(challengeStorageKey) || "";
      } catch {
        savedCode = "";
      }
    }
    const content = savedCode || challengeData.initial_code || "// Write your solution here\n";
    const mainFile = {
      id: `challenge-${challengeData.slug}`,
      name: `solution.${ext}`,
      path: "/",
      content,
      language: chLang,
    };
    setFiles([mainFile]);
    setActiveFileId(mainFile.id);
  }, [challengeData, projectId, challengeStorageKey]);

  const isWebProject = WEB_TEMPLATES.includes(template);

  // WebIDE specific
  const webFiles = useMemo(() => {
    const obj: Record<string, { code: string }> = {};
    for (const f of files) {
      const fullPath = (f.path === "/" ? "" : f.path) + "/" + f.name;
      obj[fullPath] = { code: f.content || "" };
    }
    return obj;
  }, [files]);

  const handleWebSave = async (flatFiles: Record<string, string>) => {
    if (!projectId) return;
    setSaving(true);
    try {
      await bulkSyncFn({ data: { projectId, files: flatFiles } });
      qc.invalidateQueries({ queryKey: ["playground-project-files", projectId] });
      toast.success("Project saved successfully!");
    } catch (err: any) {
      toast.error(err.message || "Failed to save project");
    } finally {
      setSaving(false);
    }
  };

  // StandardIDE specific
  const runStandard = async (code: string) => {
    setRunning(true);
    setOutput(null);
    setTimeMs(undefined);
    try {
      const res = await execFn({ data: { language, code, stdin: "" } });
      if (res.success) {
        setOutput({ stdout: res.stdout, stderr: res.stderr, code: res.code });
        setTimeMs(res.time_ms);
      } else {
        setOutput({ stdout: "", stderr: (res as any).error ?? "Execution failed", code: 1 });
      }
    } catch (err: any) {
      setOutput({ stdout: "", stderr: err?.message ?? "Execution failed", code: 1 });
    } finally {
      setRunning(false);
    }
  };

  const handleStandardSave = async () => {
    if (challengeData && challengeStorageKey) {
      const code = files.find((f) => f.id === activeFileId)?.content ?? files[0]?.content ?? "";
      setSaving(true);
      try {
        localStorage.setItem(challengeStorageKey, code);
        toast.success("Challenge draft saved!");
      } catch {
        toast.error("Failed to save local draft");
      } finally {
        setSaving(false);
      }
      return;
    }
    if (!projectId) return;
    setSaving(true);
    try {
      const obj: Record<string, string> = {};
      for (const f of files) {
        const fullPath = (f.path === "/" ? "" : f.path) + "/" + f.name;
        obj[fullPath] = f.content || "";
      }
      await bulkSyncFn({ data: { projectId, files: obj } });
      qc.invalidateQueries({ queryKey: ["playground-project-files", projectId] });
      toast.success("Project saved");
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleResetChallengeCode = () => {
    if (!challengeData) return;
    const starter = challengeData.initial_code || "// Write your solution here\n";
    setFiles((prev) => prev.map((f, i) => (i === 0 ? { ...f, content: starter } : f)));
    if (challengeStorageKey && typeof window !== "undefined") {
      localStorage.removeItem(challengeStorageKey);
    }
    setOutput(null);
    toast.info("Reset editor to starter code");
  };

  const handleSubmitChallenge = async () => {
    if (!challengeData) return;
    const code = (files.find((f) => f.id === activeFileId)?.content ?? files[0]?.content ?? "").trim();
    if (!code) {
      toast.error("Write your solution before submitting");
      return;
    }
    if (code === (challengeData.initial_code || "").trim()) {
      toast.error("Please implement your solution before submitting!");
      return;
    }

    setSubmittingChallenge(true);
    setRunning(true);
    try {
      // Save draft first
      if (challengeStorageKey && typeof window !== "undefined") {
        localStorage.setItem(challengeStorageKey, code);
      }
      const res = await execFn({ data: { language, code, stdin: "" } });
      if (res.success) {
        setOutput({ stdout: res.stdout, stderr: res.stderr, code: res.code });
        setTimeMs(res.time_ms);
      }
      const passed = res.success && res.code === 0 && !res.stderr;
      const points = challengeData.points || 50;

      const submitRes = await submitChallengeFn({
        data: {
          challengeId: challengeData.id,
          challengeSlug: challengeData.slug,
          difficulty: (challengeData.difficulty as "easy" | "medium" | "hard") || "easy",
          language,
          code,
          testResults: { stdout: res.stdout, stderr: res.stderr, code: res.code },
          passed,
          score: passed ? points : 0,
          totalPoints: points,
          executionTimeMs: res.time_ms,
        },
      });

      qc.invalidateQueries({ queryKey: ["playground-challenges"] });
      qc.invalidateQueries({ queryKey: ["playground-submissions"] });
      qc.invalidateQueries({ queryKey: ["playground-submissions-summary"] });
      qc.invalidateQueries({ queryKey: ["playground-leaderboard"] });

      if (passed) {
        setChallengeSolvedNow(true);
        toast.success(
          submitRes.alreadySolved
            ? "Solution passed! (Already solved previously)"
            : `Solution passed! +${submitRes.awardedXp || points} XP awarded!`,
        );
      } else {
        toast.error(res.stderr ? "Runtime/syntax error in solution. Check console output." : "Submission recorded, fix errors and try again.");
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to submit challenge");
    } finally {
      setSubmittingChallenge(false);
      setRunning(false);
    }
  };

  const handleUpdateFile = (id: string, content: string) => {
    setFiles((prev) => prev.map((f) => (f.id === id ? { ...f, content } : f)));
    if (challengeStorageKey && typeof window !== "undefined") {
      try {
        localStorage.setItem(challengeStorageKey, content);
      } catch {}
    }
  };

  const handleAddFile = () => {
    setNewFileName("");
    setIsNewFileModalOpen(true);
  };

  const handleConfirmCreateFile = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = newFileName.trim();
    if (!trimmed) {
      toast.error("Please enter a file name");
      return;
    }
    const detected = detectLanguageFromFilename(trimmed);
    const lang = detected && detected !== "plaintext" ? detected : language || "javascript";

    const newFile = {
      id: Math.random().toString(),
      name: trimmed,
      path: "/",
      content: "",
      language: lang,
    };
    setFiles((prev) => [...prev, newFile]);
    setActiveFileId(newFile.id);
    if (detected && detected !== "plaintext") {
      setLanguage(detected);
    }
    setIsNewFileModalOpen(false);
    setNewFileName("");
    toast.success(`Created ${trimmed} (${lang})`);
  };

  const handleRenameFile = (id: string, nextName: string, nextLang?: string) => {
    setFiles((prev) =>
      prev.map((f) =>
        f.id === id ? { ...f, name: nextName, language: nextLang || f.language } : f,
      ),
    );
    toast.success(`Renamed to ${nextName}`);
  };

  const handleUploadLocalFile = (uploaded: { name: string; content: string; language: string }) => {
    const newFile = {
      id: Math.random().toString(),
      name: uploaded.name,
      path: "/",
      content: uploaded.content,
      language: uploaded.language,
    };
    setFiles((prev) => [...prev, newFile]);
    setActiveFileId(newFile.id);
  };

  const handleSaveChallengeAsProject = async () => {
    if (!user || !challengeData) return toast.error("Sign in to save as project");
    setSaving(true);
    try {
      const proj = await createProjFn({
        data: {
          title: `${challengeData.title} — Solution`,
          template: "blank",
          language,
        },
      });
      const flat: Record<string, string> = {};
      for (const f of files) {
        flat[(f.path === "/" ? "" : f.path) + "/" + f.name] = f.content || "";
      }
      await bulkSyncFn({ data: { projectId: (proj as any).id, files: flat } });
      qc.invalidateQueries({ queryKey: ["playground-projects"] });
      toast.success("Saved solution to your Playground Projects!");
    } catch (e: any) {
      toast.error(e?.message || "Failed to save project");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteFile = (id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
    if (activeFileId === id) setActiveFileId(files[0]?.id || null);
  };

  // Common Header Actions
  const togglePublicVisibility = async () => {
    if (!projectId) return;
    setUpdatingVisibility(true);
    try {
      await updateProjectFn({ data: { id: projectId, is_public: !projectIsPublic } });
      setProjectIsPublic(!projectIsPublic);
      toast.success(projectIsPublic ? "Project is now private" : "Project is now public");
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setUpdatingVisibility(false);
    }
  };

  const confirmRename = async () => {
    const trimmed = titleInput.trim();
    if (!trimmed) {
      setEditingTitle(false);
      return;
    }
    setProjectTitle(trimmed);
    setEditingTitle(false);
    if (projectId) {
      try {
        await updateProjectFn({ data: { id: projectId, title: trimmed } });
        toast.success("Project renamed");
      } catch (err: any) {
        toast.error(err.message);
      }
    }
  };

  const startRename = () => {
    setTitleInput(projectTitle);
    setEditingTitle(true);
    setTimeout(() => titleRef.current?.select(), 50);
  };

  const handleDeleteProject = async () => {
    if (!projectId) return;
    if (!confirm("Are you sure you want to delete this project?")) return;
    try {
      await deleteFn({ data: { id: projectId } });
      toast.success("Project deleted");
      navigate({ to: "/playground/projects", replace: true });
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  return (
    <AppShell>
      <div className="h-[calc(100vh-3.5rem)] flex flex-col bg-background">
        {/* Universal Header */}
        <div className="flex items-center gap-2 px-4 py-2 border-b bg-card shrink-0 flex-wrap">
          <Link
            to={challengeSlug ? "/playground/challenges" : "/playground/projects"}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground shrink-0"
            title={challengeSlug ? "Back to Challenges" : "Back to Projects"}
          >
            {challengeSlug ? <Trophy className="h-4 w-4 text-primary" /> : <Folders className="h-4 w-4" />}
            {challengeSlug && <span className="hidden sm:inline">Challenges</span>}
          </Link>
          <div className="h-4 w-[1px] bg-border mx-1" />

          {editingTitle ? (
            <div className="flex items-center gap-1">
              <input
                ref={titleRef}
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") confirmRename();
                  if (e.key === "Escape") setEditingTitle(false);
                }}
                className="h-7 w-40 sm:w-56 bg-muted border rounded px-2 text-xs font-medium outline-none focus:ring-1 focus:ring-primary"
              />
              <button
                onClick={confirmRename}
                className="p-1 rounded hover:bg-accent text-emerald-500"
              >
                <Check className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => setEditingTitle(false)}
                className="p-1 rounded hover:bg-accent text-muted-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              onClick={startRename}
              className="flex items-center gap-1.5 text-sm font-medium hover:text-primary transition group"
            >
              {projectTitle || "Untitled"}
              <Pencil className="h-3 w-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>
          )}

          {projectId && (
            <button
              onClick={togglePublicVisibility}
              disabled={updatingVisibility}
              className={cn(
                "inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold border transition-all shrink-0 ml-2",
                projectIsPublic
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                  : "bg-muted text-muted-foreground border-border",
              )}
            >
              {updatingVisibility ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : projectIsPublic ? (
                <>
                  <Globe className="h-3 w-3 text-emerald-500" />
                  <span>Public</span>
                </>
              ) : (
                <>
                  <Lock className="h-3 w-3 text-muted-foreground" />
                  <span>Private</span>
                </>
              )}
            </button>
          )}

          <div className="flex-1 min-w-[4px]" />

          {challengeData && (
            <div className="flex items-center gap-1.5 flex-wrap">
              <Badge
                variant="outline"
                className="text-[10px] capitalize font-semibold"
              >
                {challengeData.difficulty} · {challengeData.points} pts
              </Badge>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setShowChallengeBrief((v) => !v)}
                className="h-7 px-2 text-xs gap-1 cursor-pointer"
              >
                <BookOpen className="h-3 w-3" />
                <span className="hidden md:inline">{showChallengeBrief ? "Hide Prompt" : "Prompt"}</span>
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleResetChallengeCode}
                className="h-7 px-2 text-xs gap-1 cursor-pointer"
                title="Reset to starter code"
              >
                <RotateCcw className="h-3 w-3" />
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleSaveChallengeAsProject}
                disabled={saving}
                className="h-7 px-2 text-xs gap-1 cursor-pointer"
                title="Save solution into Playground Projects"
              >
                Save Project
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handleSubmitChallenge}
                disabled={submittingChallenge}
                className="h-7 px-3 text-xs gap-1.5 bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold cursor-pointer"
              >
                {submittingChallenge ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : challengeSolvedNow ? (
                  <CheckCircle2 className="h-3 w-3" />
                ) : (
                  <Send className="h-3 w-3" />
                )}
                Submit Solution
              </Button>
            </div>
          )}

          <div className="flex items-center gap-1">
            <button
              onClick={() => setActivePanel(activePanel === "ai" ? null : "ai")}
              className={cn(
                "p-1.5 rounded-md transition",
                activePanel === "ai"
                  ? "bg-accent text-foreground"
                  : "hover:bg-accent text-muted-foreground hover:text-foreground",
              )}
              title="AI Code Assistant"
            >
              <Sparkles className="h-4 w-4" />
            </button>
            <button
              onClick={() => setActivePanel(activePanel === "assistant" ? null : "assistant")}
              className={cn(
                "p-1.5 rounded-md transition",
                activePanel === "assistant"
                  ? "bg-accent text-foreground"
                  : "hover:bg-accent text-muted-foreground hover:text-foreground",
              )}
              title="AI Chat Assistant"
            >
              <Brain className="h-4 w-4" />
            </button>
            <button
              onClick={() => setActivePanel(activePanel === "api" ? null : "api")}
              className={cn(
                "p-1.5 rounded-md transition",
                activePanel === "api"
                  ? "bg-accent text-foreground"
                  : "hover:bg-accent text-muted-foreground hover:text-foreground",
              )}
              title="API Tester"
            >
              <Globe className="h-4 w-4" />
            </button>
            {projectId && (
              <button
                onClick={handleDeleteProject}
                className="p-1.5 rounded-md hover:bg-accent text-destructive hover:text-destructive transition ml-1"
                title="Delete project"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Collapsible Challenge Description, Examples, Hints & Solution Bar */}
        {challengeData && showChallengeBrief && (
          <div className="border-b bg-muted/30 px-4 py-3 text-xs space-y-2.5 max-h-60 overflow-y-auto shrink-0">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="space-y-1 max-w-3xl">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold text-sm text-foreground">{challengeData.title}</span>
                  {challengeSolvedNow && (
                    <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-[10px]">
                      Solved
                    </Badge>
                  )}
                </div>
                <p className="text-muted-foreground leading-relaxed">{challengeData.description}</p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {Array.isArray(challengeData.hints) && challengeData.hints.length > 0 && (
                  <Button
                    type="button"
                    size="sm"
                    variant={showHints ? "secondary" : "outline"}
                    onClick={() => setShowHints((v) => !v)}
                    className="h-7 px-2.5 text-[11px] gap-1 cursor-pointer"
                  >
                    <Lightbulb className="h-3 w-3 text-amber-500" />
                    Hints ({challengeData.hints.length})
                  </Button>
                )}
                {challengeData.solution?.code && (
                  <Button
                    type="button"
                    size="sm"
                    variant={showSolution ? "secondary" : "outline"}
                    onClick={() => setShowSolution((v) => !v)}
                    className="h-7 px-2.5 text-[11px] gap-1 cursor-pointer"
                  >
                    <Eye className="h-3 w-3 text-primary" />
                    Solution
                  </Button>
                )}
              </div>
            </div>

            {Array.isArray(challengeData.examples) && challengeData.examples.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {challengeData.examples.slice(0, 2).map((ex: any, idx: number) => (
                  <div key={idx} className="rounded-lg bg-card border px-2.5 py-2 font-mono text-[11px] space-y-0.5">
                    <div><span className="text-muted-foreground">Input:</span> {ex.input}</div>
                    <div><span className="text-muted-foreground">Output:</span> <span className="text-emerald-600 dark:text-emerald-400">{ex.output}</span></div>
                  </div>
                ))}
              </div>
            )}

            {showHints && Array.isArray(challengeData.hints) && (
              <div className="rounded-lg bg-amber-500/10 border border-amber-500/20 p-2.5 space-y-1">
                {challengeData.hints.map((h: string, i: number) => (
                  <p key={i} className="text-foreground/90">{h}</p>
                ))}
              </div>
            )}

            {showSolution && challengeData.solution?.code && (
              <div className="rounded-lg bg-card border p-2.5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-primary">Reference Solution</span>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-6 px-2 text-[11px]"
                    onClick={() => {
                      setFiles((prev) => prev.map((f, i) => (i === 0 ? { ...f, content: challengeData.solution.code } : f)));
                      toast.success("Loaded reference solution into editor");
                    }}
                  >
                    Load into Editor
                  </Button>
                </div>
                <pre className="text-[11px] font-mono overflow-x-auto bg-muted/60 p-2 rounded">
                  {challengeData.solution.code}
                </pre>
                {challengeData.solution.explanation && (
                  <p className="text-muted-foreground">{challengeData.solution.explanation}</p>
                )}
              </div>
            )}
          </div>
        )}

        {/* IDE & AI Pane Layout */}
        <div className="flex-1 flex overflow-hidden flex-col lg:flex-row relative">
          <div className="flex-1 overflow-hidden relative">
            {loadingProject || loadingFiles || loadingChallenge ? (
              <IDESkeleton />
            ) : !project && !challengeData ? (
              <div className="h-full flex items-center justify-center text-muted-foreground text-sm flex-col gap-2">
                <p>Project or challenge not found.</p>
                <Link to={challengeSlug ? "/playground/challenges" : "/playground/projects"} className="text-primary hover:underline text-xs">
                  {challengeSlug ? "Back to Challenges" : "Back to Projects"}
                </Link>
              </div>
            ) : (
              <Suspense
                fallback={<IDESkeleton />}
              >
                {isWebProject ? (
                  <WebIDE
                    files={webFiles}
                    template={
                      template === "html-css-js"
                        ? "vanilla"
                        : (template as "react" | "node" | "vanilla")
                    }
                    onSave={handleWebSave}
                    saving={saving}
                    onScreenshot={handleCaptureScreenshot}
                    capturing={capturing}
                    onActiveFileChange={handleActiveFileChange}
                    isMobile={isMobile}
                  />
                ) : (
                  <StandardIDE
                    files={files}
                    activeFileId={activeFileId}
                    setActiveFileId={setActiveFileId}
                    onAddFile={handleAddFile}
                    onDeleteFile={handleDeleteFile}
                    onUpdateFile={handleUpdateFile}
                    onDuplicateFile={(file) => {
                      const dup = {
                        ...file,
                        id: Math.random().toString(),
                        name: `copy_${file.name}`,
                      };
                      setFiles((prev) => [...prev, dup]);
                      setActiveFileId(dup.id);
                      toast.success(`Duplicated ${file.name}`);
                    }}
                    onRenameFile={handleRenameFile}
                    onUploadFile={handleUploadLocalFile}
                    onReorderFiles={(next) => setFiles(next)}
                    language={language}
                    setLanguage={setLanguage}
                    run={runStandard}
                    running={running}
                    output={output}
                    timeMs={timeMs}
                    saving={saving}
                    onSaveProject={handleStandardSave}
                    isMobile={isMobile}
                  />
                )}
              </Suspense>
            )}
          </div>

          {activePanel && (
            <div
              className={cn(
                "lg:w-80 lg:border-l bg-card shrink-0 flex flex-col z-40 transition-transform duration-300",
                "fixed inset-x-0 bottom-0 h-[85vh] rounded-t-3xl border-t shadow-[0_-10px_40px_rgba(0,0,0,0.5)] lg:static lg:h-auto lg:rounded-none lg:border-t-0 lg:shadow-none lg:translate-y-0",
                activePanel ? "translate-y-0" : "translate-y-full",
              )}
            >
              {/* Mobile Drag Handle */}
              <div
                className="flex lg:hidden justify-center pt-3 pb-2 w-full cursor-pointer"
                onClick={() => setActivePanel(null)}
              >
                <div className="w-12 h-1.5 bg-muted rounded-full" />
              </div>
              {activePanel === "ai" && (
                <AIPanel
                  code={
                    files.find((f) => f.id === activeFileId)?.content ||
                    Object.values(webFiles)[0]?.code ||
                    ""
                  }
                  language={language}
                  onCodeResult={(c) => {
                    if (isWebProject) {
                      toast.info("AI suggested code. Please copy/paste manually into WebIDE.");
                    } else if (activeFileId) {
                      handleUpdateFile(activeFileId, c);
                    }
                  }}
                />
              )}
              {activePanel === "assistant" && (
                <AIAssistantPanel
                  code={
                    files.find((f) => f.id === activeFileId)?.content ||
                    Object.values(webFiles)[0]?.code ||
                    ""
                  }
                  language={language}
                  onApplyFix={(c) => {
                    if (isWebProject) {
                      toast.info("AI suggested code. Please copy/paste manually into WebIDE.");
                    } else if (activeFileId) {
                      handleUpdateFile(activeFileId, c);
                    }
                  }}
                />
              )}
              {activePanel === "api" && <APITesterPanel />}
            </div>
          )}
        </div>
      </div>

      {/* ─── Create File Pop Top Modal ─── */}
      {isNewFileModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-150"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsNewFileModalOpen(false);
          }}
        >
          <div className="w-full max-w-md bg-card border border-border shadow-2xl rounded-2xl p-5 space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                  <FilePlus className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-foreground">Create New File</h3>
                  <p className="text-[11px] text-muted-foreground">Add a new file to this playground project</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsNewFileModalOpen(false)}
                className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmCreateFile} className="space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-foreground">File Name</label>
                  {newFileName.includes(".") && (
                    <Badge variant="outline" className="text-[10px] text-[#1D4ED8] border-[#1D4ED8]/30 bg-[#1D4ED8]/10">
                      Detected: {detectLanguageFromFilename(newFileName) || "custom"}
                    </Badge>
                  )}
                </div>
                <input
                  type="text"
                  autoFocus
                  value={newFileName}
                  onChange={(e) => setNewFileName(e.target.value)}
                  placeholder="e.g. index.html, app.py, script.js, styles.css"
                  className="w-full h-10 px-3 text-xs bg-muted/60 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/40 font-mono text-foreground"
                />
              </div>

              {/* Quick extension shortcuts */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[10px] text-muted-foreground mr-1">Quick Extension:</span>
                {[".js", ".ts", ".html", ".css", ".json", ".py"].map((ext) => (
                  <button
                    key={ext}
                    type="button"
                    onClick={() => {
                      const base = newFileName.split(".")[0] || "index";
                      setNewFileName(base + ext);
                    }}
                    className="px-2 py-0.5 rounded-md text-[10px] font-mono bg-muted hover:bg-accent border border-border/80 text-foreground transition-all cursor-pointer"
                  >
                    {ext}
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsNewFileModalOpen(false)}
                  className="h-8 text-xs cursor-pointer"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={!newFileName.trim()}
                  className="h-8 text-xs cursor-pointer"
                >
                  Create File
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
