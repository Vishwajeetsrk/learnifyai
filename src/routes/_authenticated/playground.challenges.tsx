import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import {
  Award,
  Code2,
  CheckCircle,
  Clock,
  ChevronRight,
  Trophy,
  Target,
  Flame,
  FolderOpen,
  Plus,
  Search,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { SuccessIcon } from "@/components/ui/animated-state-icons";
import { DEFAULT_CHALLENGES } from "@/lib/playground/challenges";
import { createProject } from "@/lib/playground/projects";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/playground/challenges")({
  head: () => ({ meta: [{ title: "Coding Challenges — Learnify AI" }] }),
  component: ChallengesPage,
});

const DIFFICULTIES = ["all", "easy", "medium", "hard"] as const;
const CATEGORIES = [
  "all",
  "algorithms",
  "data-structures",
  "javascript",
  "python",
  "sql",
  "system-design",
];

function ChallengesPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const createProjectFn = useServerFn(createProject);
  const [difficulty, setDifficulty] = useState<string>("all");
  const [category, setCategory] = useState<string>("all");
  const [queryText, setQueryText] = useState<string>("");
  const [creatingProj, setCreatingProj] = useState(false);

  const { data: challenges, isLoading } = useQuery({
    queryKey: ["playground-challenges", difficulty, category],
    queryFn: async () => {
      let dbData = [];
      try {
        let query = (supabase as any)
          .from("playground_challenges")
          .select("id, title, slug, description, difficulty, category, language, points, hints, created_at")
          .eq("is_published", true);
        if (difficulty !== "all") query = query.eq("difficulty", difficulty);
        if (category !== "all") query = query.eq("category", category);
        const { data } = await query.order("points");
        dbData = data ?? [];
      } catch {
        dbData = [];
      }

      const merged = [...dbData];
      const existingSlugs = new Set(dbData.map((c: any) => c.slug));

      for (const def of DEFAULT_CHALLENGES) {
        if (!existingSlugs.has(def.slug)) {
          if (difficulty !== "all" && def.difficulty !== difficulty) continue;
          if (category !== "all" && def.category !== category) continue;
          merged.push(def);
        }
      }
      return merged;
    },
  });

  const { data: submissionRows } = useQuery({
    enabled: !!user,
    queryKey: ["playground-submissions-summary", user?.id],
    queryFn: async () => {
      const { data } = await (supabase as any)
        .from("playground_submissions")
        .select("challenge_id, passed, score, created_at")
        .eq("user_id", user!.id);
      return data ?? [];
    },
  });

  const { data: savedProjects } = useQuery({
    enabled: !!user,
    queryKey: ["playground-projects", user?.id],
    queryFn: async () => {
      const { data } = await (supabase as any)
        .from("playground_projects")
        .select("id, title, language, template, updated_at")
        .eq("user_id", user!.id)
        .order("updated_at", { ascending: false })
        .limit(4);
      return data ?? [];
    },
  });

  const { solvedSet, solvedTodayCount, earnedPoints } = useMemo(() => {
    const passedRows = (submissionRows ?? []).filter((s: any) => s.passed);
    const set = new Set<string>(passedRows.map((s: any) => s.challenge_id));
    const todayKey = new Date().toISOString().slice(0, 10);
    const todaySolved = new Set<string>(
      passedRows
        .filter((s: any) => String(s.created_at || "").startsWith(todayKey))
        .map((s: any) => s.challenge_id),
    );
    const scoreById = new Map<string, number>();
    for (const r of passedRows) {
      scoreById.set(r.challenge_id, Math.max(scoreById.get(r.challenge_id) ?? 0, Number(r.score || 0)));
    }
    const pts = Array.from(scoreById.values()).reduce((a, b) => a + b, 0);
    return { solvedSet: set, solvedTodayCount: todaySolved.size, earnedPoints: pts };
  }, [submissionRows]);

  const dailyChallenge = useMemo(() => {
    const pool = DEFAULT_CHALLENGES;
    const dayIdx = Math.floor(Date.now() / 86400000) % pool.length;
    return pool[dayIdx] || pool[0];
  }, []);

  const filteredChallenges = useMemo(() => {
    const list = challenges ?? [];
    if (!queryText.trim()) return list;
    const q = queryText.toLowerCase();
    return list.filter(
      (c: any) =>
        String(c.title || "").toLowerCase().includes(q) ||
        String(c.category || "").toLowerCase().includes(q) ||
        String(c.language || "").toLowerCase().includes(q),
    );
  }, [challenges, queryText]);

  const handleQuickNewProject = async () => {
    if (!user) return;
    setCreatingProj(true);
    try {
      const proj = await createProjectFn({
        data: {
          title: `Coding Practice · ${new Date().toLocaleDateString()}`,
          template: "blank",
          language: "javascript",
        },
      });
      toast.success("Created new sandbox project!");
      navigate({ to: "/playground/editor", search: { project: (proj as any).id } as any });
    } catch (e: any) {
      toast.error(e?.message || "Could not create project");
    } finally {
      setCreatingProj(false);
    }
  };

  const diffColor = (d: string) => {
    switch (d) {
      case "easy":
        return "text-[#1E40AF] dark:text-emerald-300 bg-[#1D4ED8]/12 border-[#1D4ED8]/30";
      case "medium":
        return "text-orange-700 dark:text-orange-300 bg-[#FF8A45]/15 border-[#FF8A45]/35";
      case "hard":
        return "text-rose-600 dark:text-rose-400 bg-rose-500/12 border-rose-500/30";
      default:
        return "";
    }
  };

  const dailyTarget = 2;

  return (
    <AppShell>
      <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-2xl bg-[#1D4ED8]/15 text-[#1D4ED8] grid place-items-center border border-[#1D4ED8]/25">
              <Award className="h-6 w-6 text-[#1D4ED8]" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold">Coding Challenges</h1>
              <p className="text-sm text-muted-foreground">
                Daily coding challenges to sharpen your skills with instant hints &amp; solutions.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleQuickNewProject}
              disabled={creatingProj}
              className="rounded-xl border-[#1D4ED8]/35 text-[#1E40AF] dark:text-emerald-300 hover:bg-[#1D4ED8]/10 cursor-pointer"
            >
              <Plus className="h-4 w-4 mr-1" /> New Sandbox Project
            </Button>
            <Button
              asChild
              size="sm"
              className="rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold"
            >
              <Link to="/playground/leaderboard">
                <Trophy className="h-4 w-4 mr-1.5 text-[#FF8A45]" /> Leaderboard
              </Link>
            </Button>
          </div>
        </div>

        {/* Daily Target, Total Solved & Points Stats Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-2xl border border-[#DBEAFE] dark:border-border bg-card p-4 flex items-center justify-between gap-3">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Target className="h-3.5 w-3.5 text-[#FF8A45]" /> Daily Target
              </span>
              <p className="text-2xl font-display font-bold mt-1">
                {Math.min(solvedTodayCount, dailyTarget)} / {dailyTarget}{" "}
                <span className="text-xs font-medium text-muted-foreground">solved today</span>
              </p>
            </div>
            <SuccessIcon size={34} color="#1D4ED8" active={solvedTodayCount >= dailyTarget} />
          </div>

          <div className="rounded-2xl border border-[#DBEAFE] dark:border-border bg-card p-4 flex items-center justify-between gap-3">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <CheckCircle className="h-3.5 w-3.5 text-[#1D4ED8]" /> Total Solved
              </span>
              <p className="text-2xl font-display font-bold mt-1">
                {solvedSet.size}{" "}
                <span className="text-xs font-medium text-muted-foreground">
                  / {(challenges ?? DEFAULT_CHALLENGES).length} challenges
                </span>
              </p>
            </div>
            <Flame className="h-6 w-6 text-[#FF8A45]" />
          </div>

          <div className="rounded-2xl border border-[#DBEAFE] dark:border-border bg-card p-4 flex items-center justify-between gap-3">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Trophy className="h-3.5 w-3.5 text-[#FF8A45]" /> Challenge Points
              </span>
              <p className="text-2xl font-display font-bold mt-1 text-[#1D4ED8] dark:text-emerald-300">
                {earnedPoints} <span className="text-xs font-medium text-muted-foreground">pts</span>
              </p>
            </div>
            <Badge className="bg-[#1D4ED8]/12 text-[#1E40AF] dark:text-emerald-300 border-[#1D4ED8]/30">
              Verified
            </Badge>
          </div>
        </div>

        {/* Featured Daily Challenge Card */}
        {dailyChallenge && (
          <div className="rounded-2xl border border-[#1D4ED8]/35 bg-gradient-to-br from-[#0A1128] via-[#1e542a] to-[#1E40AF] text-white p-5 sm:p-6 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full bg-[#FF8A45] text-white text-[10px] font-extrabold uppercase tracking-wider">
                  Daily Challenge
                </span>
                <span className="text-xs font-mono text-emerald-200 capitalize">
                  {dailyChallenge.difficulty} · {dailyChallenge.language} · {dailyChallenge.points} pts
                </span>
                {solvedSet.has(dailyChallenge.id) && (
                  <span className="px-2 py-0.5 rounded-full bg-white/15 text-emerald-200 text-[10px] font-bold">
                    ✓ Solved
                  </span>
                )}
              </div>
              <h2 className="font-display text-lg sm:text-xl font-bold">{dailyChallenge.title}</h2>
              <p className="text-xs sm:text-sm text-emerald-100/85 line-clamp-2 max-w-2xl">
                {dailyChallenge.description}
              </p>
            </div>
            <Button
              asChild
              className="shrink-0 bg-white text-[#0A1128] hover:bg-emerald-50 font-bold rounded-xl px-5 cursor-pointer"
            >
              <Link to="/playground/editor" search={{ challenge: dailyChallenge.slug } as any}>
                {solvedSet.has(dailyChallenge.id) ? "Review Solution" : "Solve Now"}
              </Link>
            </Button>
          </div>
        )}

        {/* Saved Projects Quick Rail */}
        {savedProjects && savedProjects.length > 0 && (
          <div className="rounded-2xl border border-border/70 bg-card/70 p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <FolderOpen className="h-3.5 w-3.5 text-[#1D4ED8]" /> Saved Projects
              </span>
              <Link to="/playground/projects" className="text-xs font-semibold text-[#1D4ED8] hover:underline">
                View All →
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {savedProjects.map((proj: any) => (
                <Link
                  key={proj.id}
                  to="/playground/editor"
                  search={{ project: proj.id } as any}
                  className="rounded-xl border border-border/60 bg-background px-3 py-2 hover:border-[#1D4ED8]/50 transition flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">{proj.title}</p>
                    <p className="text-[10px] font-mono text-muted-foreground uppercase">{proj.language}</p>
                  </div>
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Filters + Search */}
        <div className="rounded-2xl border border-[#DBEAFE] dark:border-border bg-card/70 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-muted-foreground font-semibold mr-1">Difficulty:</span>
              {DIFFICULTIES.map((d) => (
                <button
                  key={d}
                  onClick={() => setDifficulty(d)}
                  className={cn(
                    "px-3 py-1 rounded-full text-xs font-semibold border transition capitalize cursor-pointer",
                    difficulty === d
                      ? "bg-[#1D4ED8] text-white border-[#1D4ED8]"
                      : "hover:bg-accent",
                  )}
                >
                  {d}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-56">
              <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={queryText}
                onChange={(e) => setQueryText(e.target.value)}
                placeholder="Search challenges..."
                className="h-8 pl-8 text-xs rounded-full"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-muted-foreground font-semibold mr-1">Category:</span>
            {CATEGORIES.map((c) => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={cn(
                  "px-3 py-1 rounded-full text-xs font-semibold border transition capitalize cursor-pointer",
                  category === c
                    ? "bg-[#1D4ED8] text-white border-[#1D4ED8]"
                    : "hover:bg-accent",
                )}
              >
                {c.replace("-", " ")}
              </button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4 rounded-xl border border-border/70 bg-card p-4">
                <Skeleton className="w-10 h-10 rounded-lg shrink-0" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-40 rounded" />
                  <Skeleton className="h-3 w-64 rounded" />
                </div>
                <Skeleton className="h-8 w-24 rounded-xl" />
              </div>
            ))}
          </div>
        ) : !filteredChallenges?.length ? (
          <div className="rounded-2xl border bg-card p-12 text-center text-muted-foreground">
            <Code2 className="h-10 w-10 mx-auto mb-3 opacity-30" />
            <p>No challenges match your filters.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredChallenges.map((c: any) => {
              const solved = solvedSet.has(c.id);
              return (
                <Link
                  key={c.id}
                  to="/playground/editor"
                  search={{ challenge: c.slug } as any}
                  className="flex flex-wrap sm:flex-nowrap items-center gap-3 sm:gap-4 rounded-2xl border border-[#DBEAFE] dark:border-border bg-card p-4 hover:shadow-md hover:border-[#1D4ED8]/45 transition group"
                >
                  <div
                    className={cn(
                      "w-10 h-10 rounded-xl grid place-items-center shrink-0",
                      solved ? "bg-[#1D4ED8]/15" : "bg-muted",
                    )}
                  >
                    {solved ? (
                      <CheckCircle className="h-5 w-5 text-[#1D4ED8]" />
                    ) : (
                      <Code2 className="h-5 w-5 text-muted-foreground" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-sm group-hover:text-[#1D4ED8] truncate">
                        {c.title}
                      </h3>
                      {solved && (
                        <Badge className="text-[10px] bg-[#1D4ED8]/15 text-[#1E40AF] dark:text-emerald-300 border-[#1D4ED8]/30">
                          Solved
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-[11px] text-muted-foreground">
                      <span className="capitalize">{c.category}</span>
                      {c.language && <span className="capitalize">{c.language}</span>}
                      <span className="flex items-center gap-1 font-mono font-semibold text-foreground/80">
                        <Clock className="h-3 w-3 text-[#FF8A45]" /> {c.points} pts
                      </span>
                    </div>
                  </div>
                  <Badge className={cn("text-[10px] capitalize shrink-0", diffColor(c.difficulty))}>
                    {c.difficulty}
                  </Badge>
                  <span className="text-xs font-semibold text-[#1D4ED8] dark:text-emerald-300 hidden sm:inline-flex items-center gap-1 shrink-0">
                    {solved ? "Review" : "Solve Challenge"} <ChevronRight className="h-4 w-4" />
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
