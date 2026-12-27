import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import {
  Brain,
  Search,
  ArrowLeft,
  Trash2,
  Eye,
  Lightbulb,
  ArrowRight,
  Code2,
  Network,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin/visual-learning")({
  head: () => ({ meta: [{ title: "Visual Learning — Admin — Learnify AI" }] }),
  component: AdminVisualLearningPage,
});

const NODE_TYPE_STYLES: Record<string, string> = {
  core: "bg-[#1D4ED8]/10 text-[#1D4ED8] border-[#1D4ED8]/30",
  prerequisite: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30",
  application: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
  example: "bg-[#00A6FB]/10 text-[#0284C7] dark:text-[#38BDF8] border-[#00A6FB]/30",
  definition: "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/30",
};

function isZeroUuid(id?: string | null): boolean {
  return !id || /^0{8}-0{4}-0{4}-0{4}-0{12}$/i.test(id);
}

function AdminVisualLearningPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [tab, setTab] = useState("concepts");
  const [search, setSearch] = useState("");
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [showRawJsonId, setShowRawJsonId] = useState<string | null>(null);

  const conceptsQuery = useQuery({
    queryKey: ["admin-concept-graphs"],
    queryFn: async () => {
      const { data } = await supabase
        .from("concept_graphs")
        .select("*")
        .order("generated_at", { ascending: false })
        .limit(50);
      return data ?? [];
    },
  });

  const explanationsQuery = useQuery({
    queryKey: ["admin-explanations-cache"],
    queryFn: async () => {
      const { data } = await supabase
        .from("explanations_cache")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(50);
      return data ?? [];
    },
  });

  const concepts = conceptsQuery.data ?? [];
  const explanations = explanationsQuery.data ?? [];

  // Resolve real Lesson & Course names for non-zero UUIDs
  const lessonIds = useMemo(
    () =>
      Array.from(
        new Set(
          [...concepts.map((c: any) => c.lesson_id), ...explanations.map((e: any) => e.lesson_id)].filter(
            (id) => !isZeroUuid(id),
          ),
        ),
      ),
    [concepts, explanations],
  );
  const courseIds = useMemo(
    () =>
      Array.from(
        new Set(
          concepts.map((c: any) => c.course_id).filter((id) => !isZeroUuid(id)),
        ),
      ),
    [concepts],
  );

  const metadataQuery = useQuery({
    enabled: lessonIds.length > 0 || courseIds.length > 0,
    queryKey: ["admin-vl-meta", lessonIds.join(","), courseIds.join(",")],
    queryFn: async () => {
      const [{ data: lessonsData }, { data: coursesData }] = await Promise.all([
        lessonIds.length > 0
          ? supabase.from("lessons").select("id, title").in("id", lessonIds)
          : Promise.resolve({ data: [] as any[] }),
        courseIds.length > 0
          ? supabase.from("courses").select("id, title").in("id", courseIds)
          : Promise.resolve({ data: [] as any[] }),
      ]);
      return {
        lessonMap: Object.fromEntries((lessonsData ?? []).map((l: any) => [l.id, l.title])),
        courseMap: Object.fromEntries((coursesData ?? []).map((c: any) => [c.id, c.title])),
      };
    },
  });

  const lessonMap = metadataQuery.data?.lessonMap ?? {};
  const courseMap = metadataQuery.data?.courseMap ?? {};

  const getConceptDisplayTitle = (c: any) => {
    if (!isZeroUuid(c.lesson_id) && lessonMap[c.lesson_id]) return lessonMap[c.lesson_id];
    const firstCore = Array.isArray(c.nodes) ? c.nodes[0]?.label : null;
    return firstCore ? `${firstCore} (AI Studio Topic)` : "AI Interactive Concept Graph";
  };

  const filteredConcepts = useMemo(() => {
    if (!search.trim()) return concepts;
    const q = search.toLowerCase();
    return concepts.filter((c: any) => {
      const lName = (lessonMap[c.lesson_id] || "").toLowerCase();
      const cName = (courseMap[c.course_id] || "").toLowerCase();
      const nodeMatch = Array.isArray(c.nodes)
        ? c.nodes.some((n: any) => String(n.label || "").toLowerCase().includes(q))
        : false;
      return (
        lName.includes(q) ||
        cName.includes(q) ||
        nodeMatch ||
        c.lesson_id?.toLowerCase().includes(q) ||
        c.course_id?.toLowerCase().includes(q)
      );
    });
  }, [concepts, search, lessonMap, courseMap]);

  const filteredExplanations = useMemo(() => {
    if (!search.trim()) return explanations;
    const q = search.toLowerCase();
    return explanations.filter(
      (e: any) =>
        (lessonMap[e.lesson_id] || "").toLowerCase().includes(q) ||
        e.lesson_id?.toLowerCase().includes(q) ||
        e.content?.toLowerCase().includes(q),
    );
  }, [explanations, search, lessonMap]);

  const deleteConcept = async (id: string) => {
    if (!window.confirm("Delete this concept graph?")) return;
    const { error } = await supabase.from("concept_graphs").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Concept graph deleted");
    qc.invalidateQueries({ queryKey: ["admin-concept-graphs"] });
  };

  const deleteExplanation = async (id: string) => {
    if (!window.confirm("Delete this explanation?")) return;
    const { error } = await supabase.from("explanations_cache").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Explanation deleted");
    qc.invalidateQueries({ queryKey: ["admin-explanations-cache"] });
  };

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto px-3 sm:px-4 py-6 sm:py-8 space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => navigate({ to: "/admin" })}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div className="h-10 w-10 rounded-xl bg-[#1D4ED8]/10 flex items-center justify-center shrink-0">
              <Brain className="h-5 w-5 text-[#1D4ED8]" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-bold font-display">Visual Learning</h1>
              <p className="text-xs text-muted-foreground">
                Visual concept maps, node relationships &amp; simplified explanations cache
              </p>
            </div>
          </div>
        </div>

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            <TabsTrigger value="concepts" className="text-xs gap-1.5">
              <Network className="h-3.5 w-3.5" /> Concept Graphs ({concepts.length})
            </TabsTrigger>
            <TabsTrigger value="explanations" className="text-xs gap-1.5">
              <Lightbulb className="h-3.5 w-3.5" /> Explain Like I'm 12 ({explanations.length})
            </TabsTrigger>
          </TabsList>

          <div className="relative max-w-sm mt-3">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search topic, lesson title, course, or concept..."
              className="pl-8 h-9 text-xs"
            />
          </div>

          <TabsContent value="concepts" className="mt-3 space-y-3">
            {conceptsQuery.isLoading ? (
              <div className="p-8 text-center text-sm text-muted-foreground">Loading...</div>
            ) : filteredConcepts.length === 0 ? (
              <div className="p-8 text-center text-sm text-muted-foreground">
                No concept graphs found. They are generated by AI when viewing a lesson or AI Studio topic.
              </div>
            ) : (
              filteredConcepts.map((c: any) => {
                const nodes = Array.isArray(c.nodes) ? c.nodes : [];
                const edges = Array.isArray(c.edges) ? c.edges : [];
                const nodeById = Object.fromEntries(nodes.map((n: any) => [n.id, n]));
                const title = getConceptDisplayTitle(c);
                const courseTitle = !isZeroUuid(c.course_id) ? courseMap[c.course_id] : null;
                const isOpen = selectedItem?.id === c.id;
                const isRaw = showRawJsonId === c.id;

                return (
                  <Card key={c.id} className="border-l-4 border-l-[#1D4ED8] overflow-hidden">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-sm font-bold text-foreground">{title}</h3>
                            {courseTitle ? (
                              <Badge variant="outline" className="text-[10px]">
                                {courseTitle}
                              </Badge>
                            ) : (
                              <Badge variant="secondary" className="text-[10px]">
                                Playground / Standalone Topic
                              </Badge>
                            )}
                          </div>
                          {/* Preview top concept node pills even before expanding */}
                          {nodes.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-0.5">
                              {nodes.slice(0, 6).map((n: any) => (
                                <span
                                  key={n.id}
                                  className={cn(
                                    "inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium border",
                                    NODE_TYPE_STYLES[n.type] || "bg-muted text-foreground border-border",
                                  )}
                                >
                                  {n.label}
                                </span>
                              ))}
                              {nodes.length > 6 && (
                                <span className="text-[10px] text-muted-foreground self-center">
                                  +{nodes.length - 6} more
                                </span>
                              )}
                            </div>
                          )}
                          <p className="text-[11px] text-muted-foreground">
                            {nodes.length} Concept Nodes · {edges.length} Connections ·{" "}
                            {c.generated_at ? new Date(c.generated_at).toLocaleString() : "N/A"}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-7 px-2 text-xs gap-1 cursor-pointer"
                            onClick={() => setSelectedItem(isOpen ? null : c)}
                          >
                            <Eye className="h-3 w-3" />
                            <span className="hidden sm:inline">{isOpen ? "Hide" : "Inspect"}</span>
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 w-7 p-0 text-destructive cursor-pointer"
                            onClick={() => deleteConcept(c.id)}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>

                      {isOpen && (
                        <div className="mt-4 pt-4 border-t space-y-4">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                              Interactive Visual Graph ({nodes.length} Nodes · {edges.length} Edges)
                            </span>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-6 px-2 text-[11px] gap-1 cursor-pointer"
                              onClick={() => setShowRawJsonId(isRaw ? null : c.id)}
                            >
                              <Code2 className="h-3 w-3" /> {isRaw ? "Visual View" : "Raw JSON"}
                            </Button>
                          </div>

                          {isRaw ? (
                            <div className="p-3 rounded-xl bg-muted/50 max-h-64 overflow-auto">
                              <pre className="text-[11px] font-mono text-muted-foreground whitespace-pre-wrap">
                                {JSON.stringify({ nodes, edges }, null, 2)}
                              </pre>
                            </div>
                          ) : (
                            <div className="space-y-4">
                              {/* Visual Nodes Grid */}
                              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                                {nodes.map((n: any) => (
                                  <div
                                    key={n.id}
                                    className="rounded-xl border bg-background p-3 space-y-1.5 shadow-xs"
                                  >
                                    <div className="flex items-center justify-between gap-1.5">
                                      <span className="text-xs font-bold text-foreground truncate">
                                        {n.label}
                                      </span>
                                      <Badge
                                        variant="outline"
                                        className={cn(
                                          "text-[9px] uppercase shrink-0",
                                          NODE_TYPE_STYLES[n.type] || "",
                                        )}
                                      >
                                        {n.type || "core"}
                                      </Badge>
                                    </div>
                                    <p className="text-[11px] text-muted-foreground leading-snug">
                                      {n.description}
                                    </p>
                                    <div className="text-[10px] font-mono text-muted-foreground">
                                      Difficulty: {n.difficulty || 1}/5
                                    </div>
                                  </div>
                                ))}
                              </div>

                              {/* Relationship Flow Connections */}
                              {edges.length > 0 && (
                                <div className="space-y-1.5">
                                  <div className="text-[11px] font-semibold text-muted-foreground">
                                    Concept Relationships
                                  </div>
                                  <div className="flex flex-wrap gap-2">
                                    {edges.map((ed: any, idx: number) => (
                                      <div
                                        key={idx}
                                        className="inline-flex items-center gap-1.5 rounded-lg border bg-muted/30 px-2.5 py-1 text-[11px]"
                                      >
                                        <span className="font-semibold text-foreground">
                                          {nodeById[ed.from]?.label || ed.from}
                                        </span>
                                        <span className="text-[10px] font-mono text-[#1D4ED8] px-1.5 py-0.5 rounded bg-[#1D4ED8]/10">
                                          {ed.label}
                                        </span>
                                        <ArrowRight className="h-3 w-3 text-muted-foreground" />
                                        <span className="font-semibold text-foreground">
                                          {nodeById[ed.to]?.label || ed.to}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })
            )}
          </TabsContent>

          <TabsContent value="explanations" className="mt-3 space-y-3">
            {explanationsQuery.isLoading ? (
              <div className="p-8 text-center text-sm text-muted-foreground">Loading...</div>
            ) : filteredExplanations.length === 0 ? (
              <div className="p-8 text-center text-sm text-muted-foreground">
                No &ldquo;Explain Like I&apos;m 12&rdquo; caches yet. They appear automatically when a student opens Explain Like I&apos;m 12 on any lesson.
              </div>
            ) : (
              filteredExplanations.map((e: any) => (
                <Card key={e.id} className="border-l-4 border-l-amber-500">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold">
                            {(!isZeroUuid(e.lesson_id) && lessonMap[e.lesson_id]) ||
                              `Lesson ${e.lesson_id?.slice(0, 8)}`}
                          </span>
                          <Badge variant="outline" className="text-[9px] capitalize">
                            {e.level}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                          {e.content?.slice(0, 200)}
                        </p>
                        <p className="text-[10px] text-muted-foreground mt-0.5">
                          {new Date(e.created_at).toLocaleString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 w-7 p-0"
                          onClick={() => setSelectedItem(selectedItem?.id === e.id ? null : e)}
                        >
                          <Eye className="h-3 w-3" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 w-7 p-0 text-destructive"
                          onClick={() => deleteExplanation(e.id)}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                    {selectedItem?.id === e.id && (
                      <div className="mt-3 p-3 rounded-lg bg-muted/50 max-h-60 overflow-auto">
                        <p className="text-xs whitespace-pre-wrap">{e.content}</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>
        </Tabs>
      </div>
    </AppShell>
  );
}
