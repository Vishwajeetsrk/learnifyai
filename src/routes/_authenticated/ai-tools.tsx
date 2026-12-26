import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Brain,
  HelpCircle,
  Briefcase,
  BellRing,
  BookOpenCheck,
  Layers,
  Loader2,
  Sparkles,
  ChevronRight,
  RotateCw,
  Check,
  X,
  History,
  Trash2,
  Eye,
  GitFork,
  Save,
  FileText,
  Zap,
  BookOpen,
  Code2,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import { toast } from "sonner";
import { format } from "date-fns";

import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { UnpackAnythingStudio } from "@/components/ai-tools/UnpackAnythingStudio";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { runAiTool } from "@/lib/ai-tools.functions";
import {
  CheatSheetRenderer,
  type CheatSheetData,
} from "@/components/cheat-sheet/CheatSheetGenerator";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/_authenticated/ai-tools")({
  head: () => ({ meta: [{ title: "AI Tools — Learnify AI" }] }),
  component: AIToolsPage,
});

type ToolId = "quiz" | "doubt" | "career" | "reminder" | "synth" | "flashcards" | "cheatsheet";

const TOOLS: {
  id: ToolId;
  title: string;
  tagline: string;
  icon: typeof Brain;
  gradient: string;
  category: "career" | "learning" | "code";
  isNew?: boolean;
}[] = [
  {
    id: "quiz",
    title: "Quiz Generator",
    tagline: "Custom MCQs with instant grading.",
    icon: Brain,
    gradient: "from-[#347A3D]/12 to-emerald-500/5",
    category: "code",
  },
  {
    id: "doubt",
    title: "Doubt Solver",
    tagline: "Mentor-grade answers with code & pitfalls.",
    icon: HelpCircle,
    gradient: "from-[#FF8A45]/12 to-amber-500/5",
    category: "code",
  },
  {
    id: "career",
    title: "Career Coach",
    tagline: "12-week roadmap, salaries, portfolio plan.",
    icon: Briefcase,
    gradient: "from-[#347A3D]/12 to-teal-500/5",
    category: "career",
  },
  {
    id: "reminder",
    title: "Smart Reminders",
    tagline: "Schedule study reminders with email + inbox.",
    icon: BellRing,
    gradient: "from-[#245F30]/12 to-sky-500/5",
    category: "career",
  },
  {
    id: "synth",
    title: "Lesson Synthesizer",
    tagline: "Notes → TL;DR, glossary, practice Qs.",
    icon: BookOpenCheck,
    gradient: "from-[#FF8A45]/12 to-orange-500/5",
    category: "learning",
  },
  {
    id: "flashcards",
    title: "Auto Flashcards",
    tagline: "Active-recall cards on any topic.",
    icon: Layers,
    gradient: "from-[#347A3D]/12 to-lime-500/5",
    category: "learning",
    isNew: true,
  },
  {
    id: "cheatsheet",
    title: "Cheat Sheet Generator",
    tagline: "Generate topic summaries with key points, comparisons, and quizzes.",
    icon: FileText,
    gradient: "from-[#174422]/12 to-[#347A3D]/5",
    category: "learning",
    isNew: true,
  },
];

function AIToolsPage() {
  const { user, isAdmin } = useAuth();
  const [open, setOpen] = useState<ToolId | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<"all" | "career" | "learning" | "code">(
    "all",
  );
  const [unpackReleasedToAll, setUnpackReleasedToAll] = useState(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem("unpack_released_to_all") === "true";
  });

  const handleToggleUnpackRelease = (checked: boolean) => {
    setUnpackReleasedToAll(checked);
    localStorage.setItem("unpack_released_to_all", checked ? "true" : "false");
    toast.success(checked ? "Unpack Anything is now LIVE for all users!" : "Unpack Anything set to Admin-only (Coming Soon for users).");
  };

  const usageQuery = useQuery({
    enabled: !!user,
    queryKey: ["ai-tools-usage", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from("ai_outputs").select("tool");
      if (error) throw error;
      const map: Record<string, number> = {};
      (data ?? []).forEach((row: any) => {
        map[row.tool] = (map[row.tool] ?? 0) + 1;
      });
      return map;
    },
  });

  const filteredTools = TOOLS.filter(
    (t) => categoryFilter === "all" || t.category === categoryFilter,
  );

  return (
    <AppShell>
      <div className="px-4 sm:px-6 lg:px-10 py-6 sm:py-10 max-w-7xl">
        <div className="flex items-end justify-between gap-4 flex-wrap">
          <div>
            <div className="text-xs uppercase tracking-widest text-primary font-medium flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5" /> AI Suite
            </div>
            <h1 className="mt-1 text-2xl sm:text-3xl font-display font-semibold tracking-tight">
              AI Tools
            </h1>
            <p className="text-muted-foreground mt-1 text-sm">
              Custom specialized tools built to boost your tech learning and career.
            </p>
          </div>
        </div>

        <Tabs defaultValue="unpack" className="mt-6">
          <TabsList className="bg-muted/60 p-1 rounded-xl">
            <TabsTrigger value="unpack" className="gap-1.5 font-semibold">
              <Sparkles className="h-3.5 w-3.5 text-primary" /> Unpack Anything (Learnify AI)
            </TabsTrigger>
            <TabsTrigger value="tools" className="gap-1.5 font-semibold">
              <Code2 className="h-3.5 w-3.5" /> Specialized Tools
            </TabsTrigger>
            <TabsTrigger value="library" className="gap-1.5 font-semibold">
              <Layers className="h-3.5 w-3.5" /> Library
            </TabsTrigger>
            <TabsTrigger value="history" className="gap-1.5 font-semibold">
              <History className="h-3.5 w-3.5" /> History
            </TabsTrigger>
          </TabsList>

          {/* Unpack Anything Studio Tab Content */}
          <TabsContent value="unpack" className="pt-6">
            {/* Admin Access Controls Banner */}
            {isAdmin && (
              <div className="mb-6 p-4 rounded-2xl border border-[#347A3D]/35 bg-gradient-to-r from-[#347A3D]/12 via-card to-[#FF8A45]/10 flex items-center justify-between gap-4 flex-wrap shadow-xs">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#347A3D] text-white flex items-center justify-center font-bold text-xs shadow-xs">
                    ADM
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-foreground">Admin Control: Unpack Anything Studio</span>
                      <Badge className="bg-[#347A3D]/15 text-[#245F30] dark:text-emerald-300 border-[#347A3D]/30 text-[10px] font-bold">
                        Super Admin Access
                      </Badge>
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      Toggle below to activate or hide this studio for regular students across Learnify AI.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-muted-foreground font-medium">
                    {unpackReleasedToAll ? "Status: Live for all users" : "Status: Admin only (Users see Coming Soon)"}
                  </span>
                  <Button
                    size="sm"
                    variant={unpackReleasedToAll ? "default" : "outline"}
                    onClick={() => handleToggleUnpackRelease(!unpackReleasedToAll)}
                    className={cn(
                      "h-8 text-xs font-semibold gap-1.5 cursor-pointer",
                      unpackReleasedToAll
                        ? "bg-[#347A3D] hover:bg-[#245F30] text-white"
                        : "border-[#347A3D]/40 text-[#245F30] dark:text-emerald-300 hover:bg-[#347A3D]/10",
                    )}
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#FF8A45]" />
                    {unpackReleasedToAll ? "Make Admin Only" : "Release to All Users"}
                  </Button>
                </div>
              </div>
            )}

            {/* Check whether user has access (Admin or Live for all) */}
            {isAdmin || unpackReleasedToAll ? (
              <UnpackAnythingStudio />
            ) : (
              /* Coming Soon Card for Regular Students */
              <div className="p-8 sm:p-12 rounded-3xl border bg-card/60 backdrop-blur-sm text-center max-w-2xl mx-auto space-y-5 shadow-sm">
                <div className="w-16 h-16 rounded-3xl bg-primary/10 text-primary flex items-center justify-center mx-auto shadow-inner">
                  <Sparkles className="w-8 h-8 animate-pulse" />
                </div>

                <div className="space-y-2">
                  <Badge variant="outline" className="text-xs bg-primary/10 text-primary border-primary/30 font-semibold px-3 py-1">
                    Coming Soon · Closed Beta Preview
                  </Badge>
                  <h3 className="text-2xl font-bold font-display text-foreground">
                    Unpack Anything (Learnify AI)
                  </h3>
                  <p className="text-xs sm:text-sm text-muted-foreground max-w-lg mx-auto leading-relaxed">
                    Deconstruct complex repositories, architecture blueprints, system RFCs, and documentation into interactive, step-by-step visual models.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left pt-2">
                  <div className="p-3.5 rounded-2xl bg-muted/40 border text-xs space-y-1">
                    <div className="font-bold text-foreground flex items-center gap-1.5">
                      <Code2 className="w-4 h-4 text-emerald-500" />
                      <span>Code Unpacker</span>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      Reverse-engineers full-stack repositories into digestible architectural modules.
                    </p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-muted/40 border text-xs space-y-1">
                    <div className="font-bold text-foreground flex items-center gap-1.5">
                      <Layers className="w-4 h-4 text-primary" />
                      <span>Visual Flows</span>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      Auto-generates component graphs, sequence charts, and state diagrams.
                    </p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-muted/40 border text-xs space-y-1">
                    <div className="font-bold text-foreground flex items-center gap-1.5">
                      <Zap className="w-4 h-4 text-amber-500" />
                      <span>Live Sandbox</span>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      Interactive test benches to inspect logic boundaries and latency bottlenecks.
                    </p>
                  </div>
                </div>

                <div className="pt-2">
                  <Button
                    onClick={() => toast.success("You are on the VIP Early Access Waitlist! We'll notify you when it opens.")}
                    className="font-semibold text-xs h-9 px-5 gap-2 shadow-md cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" /> Request Early Access
                  </Button>
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="tools" className="pt-4">
            {/* Category Filter Chips */}
            <div className="flex items-center gap-1.5 flex-wrap mb-5 bg-muted/40 p-1 rounded-xl max-w-md">
              {[
                { id: "all", label: "All Tools", icon: Zap },
                { id: "learning", label: "Learning", icon: BookOpen },
                { id: "career", label: "Career", icon: Briefcase },
                { id: "code", label: "Code", icon: Code2 },
              ].map((c) => (
                <button
                  key={c.id}
                  onClick={() => setCategoryFilter(c.id as any)}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200 cursor-pointer",
                    categoryFilter === c.id
                      ? "bg-background text-foreground shadow-sm font-bold"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <c.icon className="h-3.5 w-3.5" />
                  <span>{c.label}</span>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {filteredTools.map((t) => {
                const Icon = t.icon;
                const usage = usageQuery.data?.[t.id] ?? 0;
                return (
                  <button
                    key={t.id}
                    onClick={() => setOpen(t.id)}
                    className={cn(
                      "group text-left rounded-2xl border bg-card p-4 sm:p-5 shadow-card hover:shadow-lg hover:-translate-y-0.5 transition-all flex flex-col justify-between min-h-[140px] cursor-pointer",
                      "bg-gradient-to-br",
                      t.gradient,
                    )}
                  >
                    <div className="flex items-start gap-3 w-full">
                      <div className="h-10 w-10 rounded-xl bg-[#347A3D]/15 border border-[#347A3D]/25 grid place-items-center shrink-0">
                        <Icon className="h-5 w-5 text-[#347A3D] dark:text-[#84D892]" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h3 className="font-display font-semibold leading-snug">{t.title}</h3>
                          {t.isNew && (
                            <Badge className="text-[9px] bg-[#FF8A45]/20 text-[#FF8A45] border border-[#FF8A45]/40 uppercase font-bold px-1.5 py-0">
                              New
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5 leading-normal">
                          {t.tagline}
                        </p>
                      </div>
                      <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-[#347A3D] transition shrink-0" />
                    </div>
                    <div className="w-full mt-4 pt-2.5 border-t border-border/20 flex items-center justify-between text-[10px] text-muted-foreground">
                      <span className="capitalize">{t.category} suite</span>
                      <span>{usage} {usage === 1 ? "run" : "runs"}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </TabsContent>

          <TabsContent value="library" className="pt-4">
            <SavedLibraryPanel />
          </TabsContent>

          <TabsContent value="history" className="pt-4">
            <HistoryPanel />
          </TabsContent>
        </Tabs>
      </div>

      {open && <ToolDialog tool={open} onClose={() => setOpen(null)} />}
    </AppShell>
  );
}

/* ---------------- Saved Cheat Sheet Library ---------------- */
function SavedLibraryPanel() {
  const { user } = useAuth();
  const [sheets, setSheets] = useState<{ key: string; data: CheatSheetData; savedAt: string }[]>(
    [],
  );
  const [activeSheet, setActiveSheet] = useState<CheatSheetData | null>(null);

  const dbSheetsQ = useQuery({
    enabled: !!user,
    queryKey: ["saved-cheatsheets-db", user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("ai_outputs")
        .select("id, title, payload, created_at")
        .eq("tool", "cheatsheet")
        .order("created_at", { ascending: false })
        .limit(50);
      return data ?? [];
    },
  });

  const loadSheets = () => {
    const list: { key: string; data: CheatSheetData; savedAt: string }[] = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith("cs_saved_")) {
          const item = localStorage.getItem(key);
          if (item) {
            const parsed = JSON.parse(item);
            if (parsed && parsed.data) {
              list.push({ key, data: parsed.data, savedAt: parsed.savedAt });
            }
          }
        }
      }
      for (const row of dbSheetsQ.data ?? []) {
        const rawJson = (row as any).payload?.output?.json;
        if (!rawJson) continue;
        try {
          const parsed = JSON.parse(rawJson);
          if (parsed?.sections && !list.some((s) => s.data?.topic === parsed.topic)) {
            list.push({
              key: `db_${row.id}`,
              data: parsed,
              savedAt: row.created_at,
            });
          }
        } catch {}
      }
    } catch (e) {
      console.error("Error reading saved cheat sheets", e);
    }
    setSheets(list.sort((a, b) => new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime()));
  };

  useEffect(() => {
    loadSheets();
    window.addEventListener("storage", loadSheets);
    return () => window.removeEventListener("storage", loadSheets);
  }, [dbSheetsQ.data]);

  const deleteSheet = (key: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      localStorage.removeItem(key);
      toast.success("Cheat sheet deleted from library");
      loadSheets();
    } catch {
      toast.error("Could not delete cheat sheet");
    }
  };

  if (activeSheet) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" onClick={() => setActiveSheet(null)}>
          <X className="h-4 w-4 mr-2" /> Back to Library
        </Button>
        <div className="rounded-2xl border bg-card/30 p-4 sm:p-6 shadow-sm">
          <CheatSheetRenderer
            data={activeSheet}
            rawJson={JSON.stringify(activeSheet, null, 2)}
            onReset={() => setActiveSheet(null)}
          />
        </div>
      </div>
    );
  }

  if (sheets.length === 0) {
    return (
      <div className="text-center py-16 space-y-3 rounded-2xl border border-dashed bg-muted/20">
        <FileText className="h-10 w-10 text-muted-foreground/60 mx-auto" />
        <div>
          <p className="font-semibold text-foreground">No saved cheat sheets</p>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto mt-1 leading-relaxed">
            Generate a cheat sheet in the Tools tab and click "Save" to build your personal
            reference library.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {sheets.map((s) => (
        <div
          key={s.key}
          onClick={() => setActiveSheet(s.data)}
          className="group rounded-2xl border bg-card p-5 shadow-card hover:shadow-lg hover:-translate-y-0.5 transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between min-h-[140px]"
        >
          <div className="flex items-start justify-between gap-3 w-full">
            <div className="flex items-center gap-3">
              <span className="h-11 w-11 rounded-xl bg-violet-500/10 text-violet-500 flex items-center justify-center shrink-0">
                <FileText className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h4 className="font-semibold text-sm truncate max-w-[150px]">{s.data.topic}</h4>
                  <Badge className="text-[8px] px-1 py-0 uppercase font-bold tracking-wider shrink-0 bg-primary/10 text-primary hover:bg-primary/10">
                    {s.data.level}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5 truncate max-w-[180px]">
                  {s.data.tagline}
                </p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground hover:text-red-500 hover:bg-red-500/10 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
              onClick={(e) => deleteSheet(s.key, e)}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
          <div className="mt-4 pt-3 border-t border-border/30 text-[10px] text-muted-foreground flex justify-between items-center w-full">
            <span>Saved {format(new Date(s.savedAt), "dd MMM yyyy")}</span>
            <span className="font-medium text-primary flex items-center gap-0.5 group-hover:translate-x-0.5 transition-transform">
              View Sheet <ChevronRight className="h-3.5 w-3.5" />
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ---------------- History ---------------- */
function HistoryPanel() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [filter, setFilter] = useState<string>("all");
  const [viewing, setViewing] = useState<any | null>(null);
  const [forking, setForking] = useState<any | null>(null);

  const q = useQuery({
    enabled: !!user,
    queryKey: ["ai-history", user?.id, filter],
    queryFn: async () => {
      let query = supabase
        .from("ai_outputs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);
      if (filter !== "all") query = query.eq("tool", filter);
      const { data, error } = await query;
      if (error) throw error;
      return data ?? [];
    },
  });

  const del = async (id: string) => {
    await supabase.from("ai_outputs").delete().eq("id", id);
    qc.invalidateQueries({ queryKey: ["ai-history"] });
    toast.success("Deleted");
  };

  const forkable = (tool: string) => ["quiz", "flashcards", "synth"].includes(tool);

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All tools</SelectItem>
            <SelectItem value="cheatsheet">Cheat Sheets</SelectItem>
            <SelectItem value="quiz">Quizzes</SelectItem>
            <SelectItem value="flashcards">Flashcards</SelectItem>
            <SelectItem value="reminder">Reminders</SelectItem>
            <SelectItem value="doubt">Doubts</SelectItem>
            <SelectItem value="career">Career</SelectItem>
            <SelectItem value="synth">Syntheses</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {q.isLoading ? (
        <div className="grid gap-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="border border-border/70 rounded-lg p-3 sm:p-4 flex items-center justify-between">
              <div className="space-y-1.5 flex-1">
                <Skeleton className="h-4 w-28 rounded" />
                <Skeleton className="h-3 w-48 rounded" />
              </div>
              <Skeleton className="h-8 w-16 rounded-md" />
            </div>
          ))}
        </div>
      ) : (q.data ?? []).length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-12">
          No history yet — run a tool to start saving.
        </p>
      ) : (
        <div className="grid gap-2">
          {(q.data ?? []).map((row) => (
            <div
              key={row.id}
              className="border rounded-lg p-3 sm:p-4 flex items-center gap-2 flex-wrap"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant="outline" className="text-[10px] capitalize">
                    {row.tool}
                  </Badge>
                  <span className="text-sm font-medium truncate">{row.title}</span>
                </div>
                <p className="text-[11px] text-muted-foreground mt-1">
                  {format(new Date(row.created_at), "dd MMM yyyy · HH:mm")}
                </p>
              </div>
              {forkable(row.tool) && (
                <Button size="sm" variant="outline" onClick={() => setForking(row)}>
                  <GitFork className="h-3.5 w-3.5" /> Fork
                </Button>
              )}
              <Button size="icon" variant="ghost" onClick={() => setViewing(row)}>
                <Eye className="h-4 w-4" />
              </Button>
              <Button size="icon" variant="ghost" onClick={() => del(row.id)}>
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </div>
          ))}
        </div>
      )}

      <Dialog open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{viewing?.title}</DialogTitle>
            <DialogDescription className="capitalize">
              {viewing?.tool} ·{" "}
              {viewing && format(new Date(viewing.created_at), "dd MMM yyyy · HH:mm")}
            </DialogDescription>
          </DialogHeader>
          {viewing && <HistoryView row={viewing} />}
        </DialogContent>
      </Dialog>

      {forking && (
        <ForkDialog
          row={forking}
          onClose={() => setForking(null)}
          onDone={() => {
            setForking(null);
            qc.invalidateQueries({ queryKey: ["ai-history"] });
          }}
        />
      )}
    </div>
  );
}

function HistoryFlashcardPreview({ cards }: { cards: Array<{ front: string; back: string }> }) {
  const [flippedMap, setFlippedMap] = useState<Record<number, boolean>>({});
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {cards.map((card, i) => {
        const isFlipped = !!flippedMap[i];
        return (
          <button
            key={i}
            type="button"
            onClick={() => setFlippedMap((m) => ({ ...m, [i]: !m[i] }))}
            className={cn(
              "text-left rounded-xl border p-4 transition-all min-h-[120px] flex flex-col justify-between cursor-pointer shadow-xs",
              isFlipped
                ? "border-[#347A3D]/60 bg-[#347A3D]/10"
                : "border-border bg-card hover:border-[#347A3D]/40",
            )}
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <Badge variant="outline" className="text-[10px]">
                Card {i + 1} · {isFlipped ? "Answer" : "Question"}
              </Badge>
              <span className="text-[10px] text-muted-foreground">Click to flip</span>
            </div>
            <p className="text-sm font-medium leading-relaxed">
              {isFlipped ? card.back : card.front}
            </p>
          </button>
        );
      })}
    </div>
  );
}

function HistoryView({ row }: { row: any }) {
  const out = row.payload?.output;
  if (!out) return <p className="text-sm text-muted-foreground">No content.</p>;
  if (out.kind === "markdown") return <MarkdownBlock>{out.content}</MarkdownBlock>;
  try {
    const parsed = JSON.parse(out.json);

    // Visual Cheat Sheet Rendering (fixes raw JSON!)
    if (row.tool === "cheatsheet" || (parsed?.sections && Array.isArray(parsed.sections))) {
      return (
        <CheatSheetRenderer
          data={parsed as CheatSheetData}
          rawJson={out.json}
          onReset={() => {}}
        />
      );
    }

    // Visual Interactive Flashcards Rendering (fixes raw JSON!)
    if (row.tool === "flashcards" || Array.isArray(parsed?.cards)) {
      return <HistoryFlashcardPreview cards={parsed.cards || []} />;
    }

    if (row.tool === "quiz" && parsed.questions) {
      return (
        <div className="space-y-4">
          {parsed.questions.map((q: any, i: number) => (
            <div key={i} className="rounded-lg border p-4 space-y-2 bg-card">
              <div className="text-sm font-medium">
                {i + 1}. {q.question}
              </div>
              <div className="grid gap-1.5">
                {q.options.map((opt: string, idx: number) => {
                  const isCorrect = q.answer === idx;
                  return (
                    <div
                      key={idx}
                      className={cn(
                        "text-left text-sm rounded-md border px-3 py-2 flex items-center gap-2",
                        isCorrect
                          ? "border-emerald-500/60 bg-emerald-500/10 font-medium text-emerald-900 dark:text-emerald-100"
                          : "text-muted-foreground",
                      )}
                    >
                      <span
                        className={cn(
                          "text-xs w-5",
                          isCorrect ? "text-emerald-500 font-bold" : "text-muted-foreground",
                        )}
                      >
                        {String.fromCharCode(65 + idx)}.
                      </span>
                      <span className="flex-1">{opt}</span>
                      {isCorrect && <Check className="h-4 w-4 text-emerald-500" />}
                    </div>
                  );
                })}
              </div>
              {q.explanation && (
                <p className="text-xs text-muted-foreground pt-2 border-t mt-3 italic">
                  {q.explanation}
                </p>
              )}
            </div>
          ))}
        </div>
      );
    }

    if (row.tool === "reminder" && parsed.title) {
      return (
        <div className="space-y-2 p-4 border rounded-lg bg-card">
          <h3 className="font-semibold">{parsed.title}</h3>
          <p className="text-sm text-muted-foreground">{parsed.body}</p>
        </div>
      );
    }

    return (
      <div className="rounded-xl border bg-muted/30 p-4 space-y-2 text-sm">
        {Object.entries(parsed).map(([k, v]) => (
          <div key={k} className="border-b border-border/40 pb-2 last:border-0">
            <span className="text-[11px] uppercase font-bold text-muted-foreground block mb-1">
              {k.replace(/_/g, " ")}
            </span>
            <p className="text-xs leading-relaxed whitespace-pre-wrap">
              {typeof v === "string" ? v : JSON.stringify(v, null, 2)}
            </p>
          </div>
        ))}
      </div>
    );
  } catch {
    return <MarkdownBlock>{String(out.json || "")}</MarkdownBlock>;
  }
}

/* ---------- Fork to course ---------- */
function ForkDialog({
  row,
  onClose,
  onDone,
}: {
  row: any;
  onClose: () => void;
  onDone: () => void;
}) {
  const { user } = useAuth();
  const [courseId, setCourseId] = useState<string>("");
  const [title, setTitle] = useState<string>(row.title);
  const [editedJson, setEditedJson] = useState<string>(() => {
    const out = row.payload?.output;
    if (out?.kind === "json") {
      try {
        return JSON.stringify(JSON.parse(out.json), null, 2);
      } catch {
        return out.json;
      }
    }
    return out?.content ?? "";
  });
  const [pushAsMcq, setPushAsMcq] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showRawJson, setShowRawJson] = useState(false);

  const parsedCardsOrQuestions = (() => {
    try {
      return JSON.parse(editedJson);
    } catch {
      return null;
    }
  })();

  const cq = useQuery({
    enabled: !!user,
    queryKey: ["courses-for-fork"],
    queryFn: async () => {
      const { data } = await supabase.from("courses").select("id, title").order("title");
      return data ?? [];
    },
  });

  const save = async () => {
    if (!user) return;
    if (!courseId) return toast.error("Pick a course");
    setSaving(true);
    try {
      let newPayload = row.payload;
      try {
        const parsed = JSON.parse(editedJson);
        newPayload = { ...row.payload, output: { kind: "json", json: JSON.stringify(parsed) } };
      } catch {
        if (row.payload?.output?.kind === "markdown") {
          newPayload = { ...row.payload, output: { kind: "markdown", content: editedJson } };
        } else {
          throw new Error("Invalid JSON — fix and try again");
        }
      }
      const { error } = await supabase.from("ai_outputs").insert({
        user_id: user.id,
        course_id: courseId,
        tool: row.tool,
        title: title || `Fork · ${row.title}`,
        payload: newPayload,
      });
      if (error) throw error;

      if (pushAsMcq && row.tool === "quiz") {
        const parsed = JSON.parse(editedJson);
        const arr = parsed.questions ?? [];
        const { count } = await supabase
          .from("mcq_questions")
          .select("*", { count: "exact", head: true })
          .eq("course_id", courseId);
        const start = count ?? 0;
        const rows = arr.map((qq: any, i: number) => ({
          course_id: courseId,
          question: String(qq.question),
          options: qq.options,
          answer: Number(qq.answer),
          explanation: qq.explanation ?? null,
          order_index: start + i,
        }));
        if (rows.length) {
          const { error: mErr } = await supabase.from("mcq_questions").insert(rows);
          if (mErr) throw mErr;
        }
      }
      toast.success("Forked & saved");
      onDone();
    } catch (e: any) {
      toast.error(e?.message ?? "Save failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <GitFork className="h-5 w-5" /> Fork to course
          </DialogTitle>
          <DialogDescription>
            Duplicate this {row.tool} and attach to a course. Edit before saving.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_2fr] gap-2">
            <Select value={courseId} onValueChange={setCourseId}>
              <SelectTrigger>
                <SelectValue placeholder="Pick course" />
              </SelectTrigger>
              <SelectContent>
                {(cq.data ?? []).map((c: any) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="New title"
            />
          </div>
          {Array.isArray(parsedCardsOrQuestions?.cards) && !showRawJson ? (
            <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>{parsedCardsOrQuestions.cards.length} editable flashcards</span>
                <button
                  type="button"
                  onClick={() => setShowRawJson(true)}
                  className="text-primary hover:underline cursor-pointer"
                >
                  Switch to Raw JSON
                </button>
              </div>
              {parsedCardsOrQuestions.cards.map((card: any, idx: number) => (
                <div key={idx} className="rounded-xl border bg-muted/20 p-3 space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    Card {idx + 1}
                  </span>
                  <Input
                    value={card.front || ""}
                    placeholder="Front question"
                    onChange={(e) => {
                      const nextCards = [...parsedCardsOrQuestions.cards];
                      nextCards[idx] = { ...nextCards[idx], front: e.target.value };
                      setEditedJson(JSON.stringify({ ...parsedCardsOrQuestions, cards: nextCards }, null, 2));
                    }}
                  />
                  <Textarea
                    rows={2}
                    value={card.back || ""}
                    placeholder="Back answer"
                    onChange={(e) => {
                      const nextCards = [...parsedCardsOrQuestions.cards];
                      nextCards[idx] = { ...nextCards[idx], back: e.target.value };
                      setEditedJson(JSON.stringify({ ...parsedCardsOrQuestions, cards: nextCards }, null, 2));
                    }}
                  />
                </div>
              ))}
            </div>
          ) : Array.isArray(parsedCardsOrQuestions?.questions) && !showRawJson ? (
            <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>{parsedCardsOrQuestions.questions.length} editable quiz questions</span>
                <button
                  type="button"
                  onClick={() => setShowRawJson(true)}
                  className="text-primary hover:underline cursor-pointer"
                >
                  Switch to Raw JSON
                </button>
              </div>
              {parsedCardsOrQuestions.questions.map((qq: any, idx: number) => (
                <div key={idx} className="rounded-xl border bg-muted/20 p-3 space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    Question {idx + 1}
                  </span>
                  <Input
                    value={qq.question || ""}
                    onChange={(e) => {
                      const nextQ = [...parsedCardsOrQuestions.questions];
                      nextQ[idx] = { ...nextQ[idx], question: e.target.value };
                      setEditedJson(JSON.stringify({ ...parsedCardsOrQuestions, questions: nextQ }, null, 2));
                    }}
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-1.5">
              {(Array.isArray(parsedCardsOrQuestions?.cards) || Array.isArray(parsedCardsOrQuestions?.questions)) && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setShowRawJson(false)}
                    className="text-xs text-primary hover:underline cursor-pointer"
                  >
                    Switch to Visual Card Editor
                  </button>
                </div>
              )}
              <Textarea
                rows={12}
                value={editedJson}
                onChange={(e) => setEditedJson(e.target.value)}
                className="font-mono text-xs"
              />
            </div>
          )}
          {row.tool === "quiz" && (
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={pushAsMcq}
                onChange={(e) => setPushAsMcq(e.target.checked)}
              />
              Also push as MCQ questions to the course's final test
            </label>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}{" "}
            Save fork
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ---------------- Dialog wrapper ---------------- */
function ToolDialog({ tool, onClose }: { tool: ToolId; onClose: () => void }) {
  const meta = TOOLS.find((t) => t.id === tool)!;
  const Icon = meta.icon;
  const isCheatsheet = tool === "cheatsheet";
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent
        className={cn("max-h-[90vh] overflow-y-auto", isCheatsheet ? "max-w-5xl" : "max-w-3xl")}
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Icon className="h-5 w-5 text-primary" /> {meta.title}
          </DialogTitle>
          <DialogDescription>{meta.tagline}</DialogDescription>
        </DialogHeader>

        {tool === "quiz" && <QuizTool />}
        {tool === "doubt" && <DoubtTool />}
        {tool === "career" && <CareerTool />}
        {tool === "reminder" && <ReminderTool />}
        {tool === "synth" && <SynthTool />}
        {tool === "flashcards" && <FlashcardsTool />}
        {tool === "cheatsheet" && <CheatSheetTool />}

        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function useTool() {
  const fn = useServerFn(runAiTool);
  const [loading, setLoading] = useState(false);
  const run = async <T,>(input: any, pick: (r: any) => T): Promise<T | null> => {
    setLoading(true);
    try {
      return pick(await fn({ data: input }));
    } catch (e: any) {
      toast.error(e?.message ?? "AI request failed");
      return null;
    } finally {
      setLoading(false);
    }
  };
  return { loading, run };
}

function MarkdownBlock({ children }: { children: string }) {
  return (
    <div className="prose prose-sm dark:prose-invert max-w-none prose-pre:bg-muted prose-pre:text-foreground prose-code:before:hidden prose-code:after:hidden prose-h2:text-lg prose-h3:text-base prose-h4:text-sm prose-h2:mt-4 prose-h3:mt-3 prose-h4:mt-2 prose-h2:mb-2 prose-h3:mb-1.5 prose-h4:mb-1 prose-ul:marker:text-primary/60 prose-ol:marker:text-primary/60 prose-li:leading-relaxed prose-p:leading-relaxed prose-strong:text-foreground prose-a:text-primary prose-a:hover:underline prose-img:rounded-lg prose-img:shadow-md prose-blockquote:border-primary/40 prose-blockquote:bg-primary/5 prose-hr:border-muted/40">
      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]}>
        {children}
      </ReactMarkdown>
    </div>
  );
}

/* ---------------- Quiz ---------------- */
type QuizQ = { question: string; options: string[]; answer: number; explanation: string };

function QuizTool() {
  const [topic, setTopic] = useState("");
  const [count, setCount] = useState(5);
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [questions, setQuestions] = useState<QuizQ[] | null>(null);
  const [picks, setPicks] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const { loading, run } = useTool();

  const generate = async () => {
    if (!topic.trim()) return toast.error("Enter a topic");
    setSubmitted(false);
    setPicks({});
    const res = await run<{ questions: QuizQ[] }>(
      { action: "quiz", topic, count, difficulty },
      (r) => JSON.parse(r.json),
    );
    if (res?.questions) setQuestions(res.questions);
  };

  const score = questions
    ? questions.reduce((s, q, i) => s + (picks[i] === q.answer ? 1 : 0), 0)
    : 0;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_120px_140px] gap-2">
        <Input
          placeholder="Topic, e.g. JavaScript closures"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
        />
        <Input
          type="number"
          min={1}
          max={20}
          value={count}
          onChange={(e) => setCount(Number(e.target.value) || 5)}
        />
        <Select value={difficulty} onValueChange={(v) => setDifficulty(v as any)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="easy">Easy</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="hard">Hard</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <Button onClick={generate} disabled={loading}>
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}{" "}
        Generate quiz
      </Button>
      {questions && (
        <div className="space-y-4">
          {submitted && (
            <div className="rounded-lg border bg-primary/5 p-3 text-sm flex items-center justify-between">
              <span>
                Score:{" "}
                <b>
                  {score}/{questions.length}
                </b>
              </span>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setPicks({});
                  setSubmitted(false);
                }}
              >
                <RotateCw className="h-3.5 w-3.5" /> Retry
              </Button>
            </div>
          )}
          {questions.map((q, i) => (
            <div key={i} className="rounded-lg border p-4 space-y-2">
              <div className="text-sm font-medium">
                {i + 1}. {q.question}
              </div>
              <div className="grid gap-1.5">
                {q.options.map((opt, idx) => {
                  const isPicked = picks[i] === idx;
                  const isCorrect = q.answer === idx;
                  return (
                    <button
                      key={idx}
                      disabled={submitted}
                      onClick={() => setPicks((p) => ({ ...p, [i]: idx }))}
                      className={cn(
                        "text-left text-sm rounded-md border px-3 py-2 flex items-center gap-2 transition",
                        !submitted && isPicked && "border-primary bg-primary/5",
                        submitted && isCorrect && "border-emerald-500/60 bg-emerald-500/10",
                        submitted && isPicked && !isCorrect && "border-rose-500/60 bg-rose-500/10",
                      )}
                    >
                      <span className="text-xs text-muted-foreground w-5">
                        {String.fromCharCode(65 + idx)}.
                      </span>
                      <span className="flex-1">{opt}</span>
                      {submitted && isCorrect && <Check className="h-4 w-4 text-emerald-500" />}
                      {submitted && isPicked && !isCorrect && (
                        <X className="h-4 w-4 text-rose-500" />
                      )}
                    </button>
                  );
                })}
              </div>
              {submitted && <p className="text-xs text-muted-foreground pt-1">{q.explanation}</p>}
            </div>
          ))}
          {!submitted && (
            <Button
              onClick={() => setSubmitted(true)}
              disabled={Object.keys(picks).length < questions.length}
            >
              Submit quiz
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

/* ---------------- Doubt ---------------- */
function DoubtTool() {
  const [subject, setSubject] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const { loading, run } = useTool();
  const solve = async () => {
    if (!question.trim()) return toast.error("Enter your doubt");
    const res = await run<string>(
      { action: "doubt", subject: subject || undefined, question },
      (r) => r.content,
    );
    if (res) setAnswer(res);
  };
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-2">
        <Input
          placeholder="Subject (optional)"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
        />
        <Textarea
          rows={3}
          placeholder="Your question, error, or concept…"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
        />
      </div>
      <Button onClick={solve} disabled={loading}>
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <HelpCircle className="h-4 w-4" />
        )}{" "}
        Clear my doubt
      </Button>
      {answer && (
        <div className="border rounded-lg p-4">
          <MarkdownBlock>{answer}</MarkdownBlock>
        </div>
      )}
    </div>
  );
}

/* ---------------- Career ---------------- */
function CareerTool() {
  const [goal, setGoal] = useState("");
  const [years, setYears] = useState(0);
  const [background, setBackground] = useState("");
  const [out, setOut] = useState("");
  const { loading, run } = useTool();
  const go = async () => {
    if (!goal.trim()) return toast.error("Enter a target role / goal");
    const res = await run<string>(
      { action: "career", goal, years, background: background || undefined },
      (r) => r.content,
    );
    if (res) setOut(res);
  };
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_120px] gap-2">
        <Input
          placeholder="Target role, e.g. Senior Full-Stack Engineer"
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
        />
        <Input
          type="number"
          min={0}
          max={40}
          value={years}
          onChange={(e) => setYears(Number(e.target.value) || 0)}
          placeholder="Years exp"
        />
      </div>
      <Textarea
        rows={3}
        placeholder="Your background, stack, what you've built (optional)"
        value={background}
        onChange={(e) => setBackground(e.target.value)}
      />
      <Button onClick={go} disabled={loading}>
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Briefcase className="h-4 w-4" />}{" "}
        Build my plan
      </Button>
      {out && (
        <div className="border rounded-lg p-4">
          <MarkdownBlock>{out}</MarkdownBlock>
        </div>
      )}
    </div>
  );
}

/* ---------------- Smart Reminders (scheduled) ---------------- */
function ReminderTool() {
  const { user } = useAuth();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [date, setDate] = useState(() =>
    new Date(Date.now() + 60 * 60 * 1000).toISOString().slice(0, 16),
  );
  const [frequency, setFrequency] = useState<"once" | "daily" | "weekly" | "hourly">("once");
  const [topic, setTopic] = useState("");
  const [saving, setSaving] = useState(false);
  const { loading, run } = useTool();

  const aiDraft = async () => {
    if (!topic.trim()) return toast.error("Enter what you want to be reminded about");
    const res = await run<{ title: string; body: string; suggested_time: string }>(
      { action: "reminder", task: topic, when: date, goal: undefined },
      (r) => JSON.parse(r.json),
    );
    if (res) {
      setTitle(res.title);
      setBody(res.body);
    }
  };

  const save = async () => {
    if (!user) return;
    if (!title.trim()) return toast.error("Title required");
    setSaving(true);
    const { error } = await supabase.from("scheduled_reminders").insert({
      user_id: user.id,
      title: title.trim(),
      body: body.trim() || null,
      frequency,
      next_run_at: new Date(date).toISOString(),
      active: true,
    });
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Reminder scheduled — visible in Inbox");
    setTitle("");
    setBody("");
    setTopic("");
  };

  return (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
        <Input
          placeholder="Topic to draft (optional) — e.g. Finish React Hooks lesson"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
        />
        <Button variant="outline" onClick={aiDraft} disabled={loading}>
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="h-4 w-4" />
          )}{" "}
          AI draft
        </Button>
      </div>
      <Input
        placeholder="Reminder title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <Textarea
        rows={3}
        placeholder="Reminder body / notes"
        value={body}
        onChange={(e) => setBody(e.target.value)}
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div>
          <label className="text-xs text-muted-foreground">Date & time</label>
          <Input type="datetime-local" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div>
          <label className="text-xs text-muted-foreground">Frequency</label>
          <Select value={frequency} onValueChange={(v) => setFrequency(v as any)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="once">Once</SelectItem>
              <SelectItem value="hourly">Hourly</SelectItem>
              <SelectItem value="daily">Daily</SelectItem>
              <SelectItem value="weekly">Weekly</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <Button onClick={save} disabled={saving}>
        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <BellRing className="h-4 w-4" />}{" "}
        Schedule reminder
      </Button>
      <p className="text-[11px] text-muted-foreground">
        Reminders fire every minute via background scheduler — you'll get an inbox notification and
        an email.
      </p>
    </div>
  );
}

/* ---------------- Synth ---------------- */
function SynthTool() {
  const [notes, setNotes] = useState("");
  const [out, setOut] = useState("");
  const { loading, run } = useTool();
  const go = async () => {
    if (notes.trim().length < 10) return toast.error("Paste more notes (min 10 chars)");
    const res = await run<string>({ action: "synth", notes }, (r) => r.content);
    if (res) setOut(res);
  };
  return (
    <div className="space-y-3">
      <Textarea
        rows={8}
        placeholder="Paste lesson notes, transcript, or article…"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
      />
      <Button onClick={go} disabled={loading}>
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <BookOpenCheck className="h-4 w-4" />
        )}{" "}
        Synthesize
      </Button>
      {out && (
        <div className="border rounded-lg p-4">
          <MarkdownBlock>{out}</MarkdownBlock>
        </div>
      )}
    </div>
  );
}

/* ---------------- Flashcards ---------------- */
type Card = {
  front: string;
  back: string;
  interval?: number;
  repetition?: number;
  efactor?: number;
  dueDate?: number;
};

// Simple SM-2 Algorithm Implementation
function calculateSM2(quality: number, repetition: number, efactor: number, interval: number) {
  let nextRepetition = repetition;
  let nextInterval = interval;
  let nextEfactor = efactor;

  if (quality >= 3) {
    if (repetition === 0) {
      nextInterval = 1;
    } else if (repetition === 1) {
      nextInterval = 6;
    } else {
      nextInterval = Math.round(interval * efactor);
    }
    nextRepetition += 1;
  } else {
    nextRepetition = 0;
    nextInterval = 1;
  }

  nextEfactor = efactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
  if (nextEfactor < 1.3) nextEfactor = 1.3;

  return { nextRepetition, nextEfactor, nextInterval };
}

function FlashcardsTool() {
  const [topic, setTopic] = useState("");
  const [count, setCount] = useState(10);
  const [cards, setCards] = useState<Card[]>([]);
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const { loading, run } = useTool();

  // Load saved decks from local storage on mount
  useEffect(() => {
    const saved = localStorage.getItem("learnify_sm2_deck");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // Filter cards that are due today or earlier
        const now = Date.now();
        const dueCards = parsed.filter((c: Card) => !c.dueDate || c.dueDate <= now);
        if (dueCards.length > 0) {
          setCards(dueCards);
          toast("You have " + dueCards.length + " flashcards due for review today!");
        }
      } catch (e) {}
    }
  }, []);

  const saveToDeck = (updatedCards: Card[]) => {
    const saved = localStorage.getItem("learnify_sm2_deck");
    let allCards = [];
    if (saved) {
      try {
        allCards = JSON.parse(saved);
      } catch (e) {}
    }
    // Merge updated cards by replacing them or appending them
    // For simplicity in this demo, we'll just save all current generated cards to the SM-2 deck.
    const merged = [
      ...allCards,
      ...updatedCards.filter((c) => !allCards.find((ac: Card) => ac.front === c.front)),
    ];
    localStorage.setItem("learnify_sm2_deck", JSON.stringify(merged));
  };

  const generate = async () => {
    if (!topic.trim()) return toast.error("Enter a topic");
    setIdx(0);
    setFlipped(false);
    const res = await run<{ cards: Card[] }>({ action: "flashcards", topic, count }, (r) =>
      JSON.parse(r.json),
    );
    if (res?.cards) {
      const initialized = res.cards.map((c) => ({
        ...c,
        interval: 0,
        repetition: 0,
        efactor: 2.5,
        dueDate: Date.now(),
      }));
      setCards(initialized);
      saveToDeck(initialized);
    }
  };

  const rateCard = (quality: number) => {
    const currentCard = cards[idx];
    const { nextRepetition, nextEfactor, nextInterval } = calculateSM2(
      quality,
      currentCard.repetition || 0,
      currentCard.efactor || 2.5,
      currentCard.interval || 0,
    );

    const updatedCard = {
      ...currentCard,
      repetition: nextRepetition,
      efactor: nextEfactor,
      interval: nextInterval,
      dueDate: Date.now() + nextInterval * 24 * 60 * 60 * 1000,
    };

    const newCards = [...cards];
    newCards[idx] = updatedCard;
    setCards(newCards);

    // Update local storage master deck
    const saved = localStorage.getItem("learnify_sm2_deck");
    if (saved) {
      try {
        const allCards = JSON.parse(saved);
        const mapped = allCards.map((c: Card) => (c.front === updatedCard.front ? updatedCard : c));
        localStorage.setItem("learnify_sm2_deck", JSON.stringify(mapped));
      } catch (e) {}
    }

    if (idx < cards.length - 1) {
      setIdx((i) => i + 1);
      setFlipped(false);
    } else {
      toast.success("Deck finished for today!");
    }
  };

  const current = cards?.[idx];
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_120px] gap-2">
        <Input
          placeholder="Topic, e.g. SQL joins"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
        />
        <Input
          type="number"
          min={3}
          max={30}
          value={count}
          onChange={(e) => setCount(Number(e.target.value) || 10)}
        />
      </div>
      <Button onClick={generate} disabled={loading} className="w-full">
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin mr-2" />
        ) : (
          <Layers className="h-4 w-4 mr-2" />
        )}
        Generate New Flashcards
      </Button>
      {current && (
        <div className="space-y-3">
          <div className="text-xs text-muted-foreground flex justify-between">
            <span>
              Card {idx + 1} / {cards!.length}
            </span>
            <Badge variant="secondary" className="text-[9px]">
              SM-2 Active
            </Badge>
          </div>
          <button
            onClick={() => setFlipped((f) => !f)}
            className="w-full min-h-[180px] rounded-2xl border bg-card p-6 flex items-center justify-center text-center hover:bg-accent transition relative"
          >
            <div className="space-y-2">
              <Badge variant="outline" className="text-[10px] absolute top-3 left-3">
                {flipped ? "Back" : "Front"} · click to flip
              </Badge>
              <p className="text-base font-medium">{flipped ? current.back : current.front}</p>
            </div>
          </button>

          {flipped ? (
            <div className="grid grid-cols-3 gap-2">
              <Button
                size="sm"
                variant="destructive"
                className="bg-red-500/20 text-red-600 hover:bg-red-500/30"
                onClick={() => rateCard(2)}
              >
                Hard
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="border-blue-500/30 text-blue-600 hover:bg-blue-500/10"
                onClick={() => rateCard(4)}
              >
                Good
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="border-emerald-500/30 text-emerald-600 hover:bg-emerald-500/10"
                onClick={() => rateCard(5)}
              >
                Easy
              </Button>
            </div>
          ) : (
            <Button className="w-full" variant="secondary" onClick={() => setFlipped(true)}>
              Show Answer
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

function CheatSheetTool() {
  const [topic, setTopic] = useState("");
  const [level, setLevel] = useState<"beginner" | "advanced">("beginner");
  const [data, setData] = useState<CheatSheetData | null>(null);
  const [rawJson, setRawJson] = useState("");
  const { loading, run } = useTool();

  const generate = async () => {
    if (!topic.trim()) return toast.error("Enter a topic");
    const res = await run<CheatSheetData>(
      { action: "cheatsheet", topic: topic.trim(), level },
      (r) => {
        const parsed = JSON.parse(r.json);
        return parsed;
      },
    );
    if (res) {
      setData(res);
      setRawJson(JSON.stringify(res, null, 2));
    }
  };

  if (data) {
    return (
      <CheatSheetRenderer
        data={data}
        rawJson={rawJson}
        onReset={() => {
          setData(null);
          setRawJson("");
        }}
      />
    );
  }

  return (
    <div className="space-y-4 py-2">
      <p className="text-sm text-muted-foreground">
        Enter any topic — HTML, Firebase, React, Docker, SQL — and get a fully structured cheat
        sheet with quick reference, comparison tables, gotchas, and interview Q&amp;A.
      </p>
      <div className="flex flex-col gap-2">
        <Input
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="e.g. HTML, React Hooks, Firebase Auth, SQL Joins, Docker..."
          className="flex-1"
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              generate();
            }
          }}
        />
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-muted p-1 rounded-lg gap-1">
            <Button
              type="button"
              size="sm"
              variant={level === "beginner" ? "default" : "ghost"}
              className="text-xs h-7 px-3"
              onClick={() => setLevel("beginner")}
            >
              Beginner
            </Button>
            <Button
              type="button"
              size="sm"
              variant={level === "advanced" ? "default" : "ghost"}
              className="text-xs h-7 px-3"
              onClick={() => setLevel("advanced")}
            >
              Advanced
            </Button>
          </div>
          <Button onClick={generate} disabled={loading || !topic.trim()} className="flex-1">
            {loading ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <FileText className="h-4 w-4 mr-2" />
            )}
            {loading ? "Generating..." : `Generate ${level} Cheat Sheet`}
          </Button>
        </div>
      </div>
    </div>
  );
}
