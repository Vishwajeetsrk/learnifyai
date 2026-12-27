import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import {
  MonitorPlay,
  Plus,
  Pencil,
  Trash2,
  Search,
  ArrowLeft,
  Save,
  Eye,
  EyeOff,
  Sparkles,
  Loader2,
  ExternalLink,
  BookOpen,
  HelpCircle,
  ArrowUp,
  ArrowDown,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  adminListSystemDesignTopics,
  adminUpsertSystemDesignTopic,
  adminDeleteSystemDesignTopic,
  adminToggleSystemDesignTopic,
  adminSyncSystemDesignCurriculum,
} from "@/lib/system-design.functions";
import type { Section, QuizQuestion } from "@/components/system-design/types";

export const Route = createFileRoute("/_authenticated/admin/system-design")({
  head: () => ({ meta: [{ title: "System Design — Admin — Learnify AI" }] }),
  component: AdminSystemDesignPage,
});

interface TopicForm {
  topic_id: string;
  title: string;
  subtitle: string;
  description: string;
  icon: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  duration: string;
  companiesText: string;
  prerequisitesText: string;
  sections: Section[];
  quiz: QuizQuestion[];
  enabled: boolean;
  sort_order: number;
}

const DEFAULT_FORM: TopicForm = {
  topic_id: "",
  title: "",
  subtitle: "",
  description: "",
  icon: "MonitorPlay",
  difficulty: "intermediate",
  duration: "30 min",
  companiesText: "",
  prerequisitesText: "",
  sections: [],
  quiz: [],
  enabled: true,
  sort_order: 0,
};

function AdminSystemDesignPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editorTab, setEditorTab] = useState<"overview" | "sections" | "quiz">("overview");
  const [editing, setEditing] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [form, setForm] = useState<TopicForm>(DEFAULT_FORM);

  const listFn = useServerFn(adminListSystemDesignTopics);
  const upsertFn = useServerFn(adminUpsertSystemDesignTopic);
  const deleteFn = useServerFn(adminDeleteSystemDesignTopic);
  const toggleFn = useServerFn(adminToggleSystemDesignTopic);
  const syncFn = useServerFn(adminSyncSystemDesignCurriculum);

  const topicsQuery = useQuery({
    queryKey: ["admin-system-design"],
    queryFn: () => listFn(),
  });

  const topics = (topicsQuery.data ?? []) as any[];
  const filtered = search
    ? topics.filter(
        (t: any) =>
          t.title?.toLowerCase().includes(search.toLowerCase()) ||
          t.topic_id?.toLowerCase().includes(search.toLowerCase()) ||
          t.subtitle?.toLowerCase().includes(search.toLowerCase()),
      )
    : topics;

  const emptyCount = topics.filter(
    (t) =>
      !Array.isArray(t.sections) ||
      t.sections.length === 0 ||
      !Array.isArray(t.quiz) ||
      t.quiz.length === 0,
  ).length;

  const openNew = () => {
    setEditing(null);
    setEditorTab("overview");
    setForm({
      ...DEFAULT_FORM,
      sort_order: topics.length,
    });
    setDialogOpen(true);
  };

  const openEdit = (item: any, initialTab: "overview" | "sections" | "quiz" = "overview") => {
    setEditing(item);
    setEditorTab(initialTab);
    setForm({
      topic_id: item.topic_id || "",
      title: item.title || "",
      subtitle: item.subtitle || "",
      description: item.description || "",
      icon: item.icon || "MonitorPlay",
      difficulty: (item.difficulty as any) || "intermediate",
      duration: item.duration || "30 min",
      companiesText: Array.isArray(item.companies) ? item.companies.join(", ") : "",
      prerequisitesText: Array.isArray(item.prerequisites) ? item.prerequisites.join(", ") : "",
      sections: Array.isArray(item.sections) ? item.sections : [],
      quiz: Array.isArray(item.quiz) ? item.quiz : [],
      enabled: item.enabled ?? true,
      sort_order: item.sort_order ?? 0,
    });
    setDialogOpen(true);
  };

  const handleSyncCurriculum = async () => {
    setSyncing(true);
    try {
      const res = (await syncFn()) as any;
      toast.success(
        `Synced curriculum: ${res?.enriched ?? 0} existing topics enriched, ${res?.inserted ?? 0} architectural topics added`,
      );
      qc.invalidateQueries({ queryKey: ["admin-system-design"] });
      qc.invalidateQueries({ queryKey: ["public-system-design-topics"] });
    } catch (e: any) {
      toast.error(e.message || "Failed to sync curriculum");
    } finally {
      setSyncing(false);
    }
  };

  const save = async () => {
    if (!form.title.trim()) return toast.error("Title is required");
    if (!form.topic_id.trim()) return toast.error("Topic ID is required");
    setSaving(true);
    try {
      const companies = form.companiesText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const prerequisites = form.prerequisitesText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      await upsertFn({
        data: {
          id: editing?.id,
          topic_id: form.topic_id.trim().toLowerCase().replace(/\s+/g, "-"),
          title: form.title.trim(),
          subtitle: form.subtitle.trim(),
          description: form.description.trim(),
          icon: form.icon.trim() || "MonitorPlay",
          difficulty: form.difficulty,
          duration: form.duration.trim() || "30 min",
          companies,
          prerequisites,
          sections: form.sections,
          quiz: form.quiz,
          architecture: editing?.architecture ?? undefined,
          comparisons: editing?.comparisons ?? undefined,
          case_studies: editing?.case_studies ?? undefined,
          enabled: form.enabled,
          sort_order: form.sort_order,
        },
      });
      toast.success(editing ? "Topic updated & published live" : "Topic created");
      setDialogOpen(false);
      qc.invalidateQueries({ queryKey: ["admin-system-design"] });
      qc.invalidateQueries({ queryKey: ["public-system-design-topics"] });
    } catch (e: any) {
      toast.error(e.message || "Failed to save topic");
    } finally {
      setSaving(false);
    }
  };

  const deleteTopic = async (id: string) => {
    if (!window.confirm("Delete this topic? This cannot be undone.")) return;
    try {
      await deleteFn({ data: { id } });
      toast.success("Topic deleted");
      qc.invalidateQueries({ queryKey: ["admin-system-design"] });
      qc.invalidateQueries({ queryKey: ["public-system-design-topics"] });
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const toggleEnabled = async (id: string, current: boolean) => {
    try {
      await toggleFn({ data: { id, enabled: !current } });
      qc.invalidateQueries({ queryKey: ["admin-system-design"] });
      qc.invalidateQueries({ queryKey: ["public-system-design-topics"] });
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  // Section Builder Helpers
  const addSection = (type: Section["type"] = "text") => {
    const id = `sec-${Date.now()}`;
    const newSec: Section =
      type === "story"
        ? {
            id,
            title: "Core System Story",
            type: "story",
            content: "Describe the real-world scaling bottleneck and solution.",
            story: {
              context: "What breaks when scale grows 100x?",
              analogy: "Everyday mental model for learners.",
              transition: "How production systems solve this cleanly.",
            },
          }
        : type === "visual"
          ? {
              id,
              title: "Architecture Topology",
              type: "visual",
              content: "Interactive system architecture breakdown.",
              visual: {
                description: `${form.title || "System"} Topology`,
                nodes: [
                  { id: "client", label: "Client", type: "user" },
                  { id: "gw", label: "API Gateway", type: "gateway" },
                  { id: "svc", label: "Core Service", type: "service" },
                  { id: "db", label: "Primary DB", type: "database" },
                ],
                edges: [
                  { from: "client", to: "gw", label: "HTTPS", animated: true },
                  { from: "gw", to: "svc", animated: true },
                  { from: "svc", to: "db" },
                ],
              },
            }
          : {
              id,
              title: `Section ${form.sections.length + 1}`,
              type,
              content: "",
            };
    setForm((f) => ({ ...f, sections: [...f.sections, newSec] }));
  };

  const updateSection = (idx: number, patch: Partial<Section>) => {
    setForm((f) => ({
      ...f,
      sections: f.sections.map((s, i) => (i === idx ? { ...s, ...patch } : s)),
    }));
  };

  const moveSection = (idx: number, dir: -1 | 1) => {
    setForm((f) => {
      const nextIdx = idx + dir;
      if (nextIdx < 0 || nextIdx >= f.sections.length) return f;
      const copy = [...f.sections];
      const [item] = copy.splice(idx, 1);
      copy.splice(nextIdx, 0, item);
      return { ...f, sections: copy };
    });
  };

  const removeSection = (idx: number) => {
    setForm((f) => ({ ...f, sections: f.sections.filter((_, i) => i !== idx) }));
  };

  // Quiz Builder Helpers
  const addQuizQuestion = () => {
    const q: QuizQuestion = {
      id: `q-${Date.now()}`,
      question: "",
      options: ["Option A", "Option B", "Option C", "Option D"],
      correctIndex: 0,
      explanation: "",
      difficulty: "medium",
    };
    setForm((f) => ({ ...f, quiz: [...f.quiz, q] }));
  };

  const updateQuizQuestion = (idx: number, patch: Partial<QuizQuestion>) => {
    setForm((f) => ({
      ...f,
      quiz: f.quiz.map((q, i) => (i === idx ? { ...q, ...patch } : q)),
    }));
  };

  const updateQuizOption = (qIdx: number, oIdx: number, val: string) => {
    setForm((f) => ({
      ...f,
      quiz: f.quiz.map((q, i) => {
        if (i !== qIdx) return q;
        const opts = [...q.options];
        opts[oIdx] = val;
        return { ...q, options: opts };
      }),
    }));
  };

  const removeQuizQuestion = (idx: number) => {
    setForm((f) => ({ ...f, quiz: f.quiz.filter((_, i) => i !== idx) }));
  };

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto px-3 sm:px-4 py-6 sm:py-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => navigate({ to: "/admin" })}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
              <MonitorPlay className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-bold">System Design Academy</h1>
              <p className="text-xs text-muted-foreground">
                {topics.length} topics · Full sections, interactive architectures & quizzes
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={syncing}
              onClick={handleSyncCurriculum}
            >
              {syncing ? (
                <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
              )}
              {emptyCount > 0 ? `Populate ${emptyCount} Empty Topics` : "Sync Curriculum"}
            </Button>
            <Button size="sm" onClick={openNew}>
              <Plus className="h-3.5 w-3.5 mr-1" /> Add Topic
            </Button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search topics..."
              className="pl-8 h-9 text-xs"
            />
          </div>
          {emptyCount > 0 && (
            <div className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-700 dark:text-amber-300">
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span>
                {emptyCount} topic(s) have 0 sections or quizzes. Click{" "}
                <strong>Populate {emptyCount} Empty Topics</strong> to auto-fill full lessons & MCQs.
              </span>
            </div>
          )}
        </div>

        {topicsQuery.isLoading ? (
          <div className="p-8 text-center text-sm text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin mx-auto mb-2" /> Loading curriculum...
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground">No topics found</div>
        ) : (
          <div className="space-y-2.5">
            {filtered.map((topic: any) => {
              const secCount = Array.isArray(topic.sections) ? topic.sections.length : 0;
              const quizCount = Array.isArray(topic.quiz) ? topic.quiz.length : 0;
              return (
                <Card
                  key={topic.id}
                  className={cn(
                    "border-l-4 transition-shadow hover:shadow-sm",
                    !topic.enabled && "opacity-60",
                    topic.difficulty === "advanced"
                      ? "border-l-red-500"
                      : topic.difficulty === "intermediate"
                        ? "border-l-amber-500"
                        : "border-l-emerald-500",
                  )}
                >
                  <CardContent className="p-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center shrink-0">
                          <MonitorPlay className="h-5 w-5 text-primary" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-semibold text-sm">{topic.title}</p>
                            <Badge variant="outline" className="text-[10px] capitalize">
                              {topic.difficulty}
                            </Badge>
                            <Badge variant="secondary" className="text-[10px]">
                              {topic.duration}
                            </Badge>
                            {!topic.enabled && (
                              <Badge variant="outline" className="text-[10px] text-muted-foreground">
                                Disabled
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                            {topic.subtitle || topic.description}
                          </p>
                          <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[11px] text-muted-foreground">
                            <span className="font-mono">/{topic.topic_id}</span>
                            <span>·</span>
                            <button
                              type="button"
                              onClick={() => openEdit(topic, "sections")}
                              className={cn(
                                "hover:underline cursor-pointer font-medium",
                                secCount === 0 ? "text-amber-600 dark:text-amber-400" : "text-primary",
                              )}
                            >
                              Sections: {secCount}
                            </button>
                            <span>·</span>
                            <button
                              type="button"
                              onClick={() => openEdit(topic, "quiz")}
                              className={cn(
                                "hover:underline cursor-pointer font-medium",
                                quizCount === 0 ? "text-amber-600 dark:text-amber-400" : "text-primary",
                              )}
                            >
                              Quiz: {quizCount} Q
                            </button>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center justify-end gap-1 shrink-0">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 px-2 text-xs"
                          onClick={() =>
                            navigate({ to: `/system-design/${topic.topic_id}` })
                          }
                          title="Open in Academy"
                        >
                          <ExternalLink className="h-3.5 w-3.5 mr-1" /> View
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0"
                          onClick={() => toggleEnabled(topic.id, topic.enabled)}
                          title={topic.enabled ? "Disable topic" : "Enable topic"}
                        >
                          {topic.enabled ? (
                            <Eye className="h-3.5 w-3.5" />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5" />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0"
                          onClick={() => openEdit(topic, "overview")}
                          title="Edit topic, sections & quiz"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-destructive"
                          onClick={() => deleteTopic(topic.id)}
                          title="Delete topic"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="sm:max-w-3xl max-h-[90vh] flex flex-col">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <MonitorPlay className="h-4 w-4 text-primary" />
                {editing ? `Edit: ${editing.title}` : "Add System Design Topic"}
              </DialogTitle>
            </DialogHeader>

            <Tabs
              value={editorTab}
              onValueChange={(v) => setEditorTab(v as any)}
              className="flex-1 flex flex-col min-h-0"
            >
              <TabsList className="grid grid-cols-3 w-full">
                <TabsTrigger value="overview" className="text-xs">
                  Overview & Meta
                </TabsTrigger>
                <TabsTrigger value="sections" className="text-xs">
                  <BookOpen className="h-3.5 w-3.5 mr-1" /> Sections ({form.sections.length})
                </TabsTrigger>
                <TabsTrigger value="quiz" className="text-xs">
                  <HelpCircle className="h-3.5 w-3.5 mr-1" /> Quiz ({form.quiz.length})
                </TabsTrigger>
              </TabsList>

              <div className="flex-1 overflow-y-auto py-3 pr-1 space-y-4">
                <TabsContent value="overview" className="mt-0 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label>Topic ID *</Label>
                      <Input
                        value={form.topic_id}
                        onChange={(e) => setForm((f) => ({ ...f, topic_id: e.target.value }))}
                        placeholder="netflix"
                        className="font-mono text-xs"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Sort Order</Label>
                      <Input
                        type="number"
                        min={0}
                        value={form.sort_order}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, sort_order: Number(e.target.value) }))
                        }
                      />
                    </div>
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label>Title *</Label>
                      <Input
                        value={form.title}
                        onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                        placeholder="Netflix"
                      />
                    </div>
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label>Subtitle</Label>
                      <Input
                        value={form.subtitle}
                        onChange={(e) => setForm((f) => ({ ...f, subtitle: e.target.value }))}
                        placeholder="Video Streaming Architecture"
                      />
                    </div>
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label>Description</Label>
                      <Textarea
                        value={form.description}
                        onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                        rows={3}
                        placeholder="Describe what this system design topic covers..."
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Difficulty</Label>
                      <Select
                        value={form.difficulty}
                        onValueChange={(v) => setForm((f) => ({ ...f, difficulty: v as any }))}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="beginner">Beginner</SelectItem>
                          <SelectItem value="intermediate">Intermediate</SelectItem>
                          <SelectItem value="advanced">Advanced</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Duration</Label>
                      <Input
                        value={form.duration}
                        onChange={(e) => setForm((f) => ({ ...f, duration: e.target.value }))}
                        placeholder="45 min"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Companies (comma-separated)</Label>
                      <Input
                        value={form.companiesText}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, companiesText: e.target.value }))
                        }
                        placeholder="Netflix, Google, Amazon"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Prerequisites (comma-separated)</Label>
                      <Input
                        value={form.prerequisitesText}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, prerequisitesText: e.target.value }))
                        }
                        placeholder="Load Balancer, Caching, CDN"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Icon name</Label>
                      <Input
                        value={form.icon}
                        onChange={(e) => setForm((f) => ({ ...f, icon: e.target.value }))}
                        placeholder="MonitorPlay"
                      />
                    </div>
                    <div className="space-y-1.5 flex items-end pb-2">
                      <div className="flex items-center gap-2">
                        <Label className="cursor-pointer">Published & Visible</Label>
                        <Switch
                          checked={form.enabled}
                          onCheckedChange={(v) => setForm((f) => ({ ...f, enabled: v }))}
                        />
                      </div>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="sections" className="mt-0 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-muted-foreground">
                      Build interactive curriculum cards rendered inside the Academy topic page.
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      <Button size="sm" variant="outline" onClick={() => addSection("story")}>
                        + Story
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => addSection("visual")}>
                        + Visual Diagram
                      </Button>
                      <Button size="sm" onClick={() => addSection("text")}>
                        + Lesson Section
                      </Button>
                    </div>
                  </div>

                  {form.sections.length === 0 ? (
                    <div className="rounded-xl border border-dashed p-8 text-center text-xs text-muted-foreground">
                      No sections yet. Add a Story, Visual Architecture, or Lesson section above.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {form.sections.map((sec, idx) => (
                        <Card key={sec.id || idx}>
                          <CardContent className="p-3.5 space-y-3">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 flex-1 min-w-0">
                                <Badge variant="secondary" className="text-[10px] uppercase">
                                  {sec.type}
                                </Badge>
                                <Input
                                  value={sec.title}
                                  onChange={(e) => updateSection(idx, { title: e.target.value })}
                                  placeholder="Section title"
                                  className="h-8 text-xs font-semibold"
                                />
                              </div>
                              <div className="flex items-center gap-1">
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="h-7 w-7"
                                  disabled={idx === 0}
                                  onClick={() => moveSection(idx, -1)}
                                >
                                  <ArrowUp className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="h-7 w-7"
                                  disabled={idx === form.sections.length - 1}
                                  onClick={() => moveSection(idx, 1)}
                                >
                                  <ArrowDown className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="h-7 w-7 text-destructive"
                                  onClick={() => removeSection(idx)}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            </div>

                            {sec.type === "story" && (
                              <div className="grid grid-cols-1 gap-2 rounded-lg bg-muted/40 p-2.5">
                                <Input
                                  value={sec.story?.context || ""}
                                  onChange={(e) =>
                                    updateSection(idx, {
                                      story: {
                                        context: e.target.value,
                                        analogy: sec.story?.analogy || "",
                                        transition: sec.story?.transition || "",
                                      },
                                    })
                                  }
                                  placeholder="Context: what bottleneck occurs at scale?"
                                  className="h-8 text-xs"
                                />
                                <Input
                                  value={sec.story?.analogy || ""}
                                  onChange={(e) =>
                                    updateSection(idx, {
                                      story: {
                                        context: sec.story?.context || "",
                                        analogy: e.target.value,
                                        transition: sec.story?.transition || "",
                                      },
                                    })
                                  }
                                  placeholder="Real-world analogy for intuitive understanding"
                                  className="h-8 text-xs"
                                />
                                <Input
                                  value={sec.story?.transition || ""}
                                  onChange={(e) =>
                                    updateSection(idx, {
                                      story: {
                                        context: sec.story?.context || "",
                                        analogy: sec.story?.analogy || "",
                                        transition: e.target.value,
                                      },
                                    })
                                  }
                                  placeholder="Architectural takeaway"
                                  className="h-8 text-xs"
                                />
                              </div>
                            )}

                            <Textarea
                              value={sec.content}
                              onChange={(e) => updateSection(idx, { content: e.target.value })}
                              rows={3}
                              placeholder="Detailed explanation (supports Markdown bullets & bolding)..."
                              className="text-xs"
                            />
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="quiz" className="mt-0 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs text-muted-foreground">
                      Interactive multiple-choice knowledge checks for learners.
                    </p>
                    <Button size="sm" onClick={addQuizQuestion}>
                      <Plus className="h-3.5 w-3.5 mr-1" /> Add Question
                    </Button>
                  </div>

                  {form.quiz.length === 0 ? (
                    <div className="rounded-xl border border-dashed p-8 text-center text-xs text-muted-foreground">
                      No quiz questions yet. Click Add Question to create one.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {form.quiz.map((q, qIdx) => (
                        <Card key={q.id || qIdx}>
                          <CardContent className="p-3.5 space-y-2.5">
                            <div className="flex items-start justify-between gap-2">
                              <Input
                                value={q.question}
                                onChange={(e) =>
                                  updateQuizQuestion(qIdx, { question: e.target.value })
                                }
                                placeholder={`Question ${qIdx + 1}`}
                                className="h-8 text-xs font-medium flex-1"
                              />
                              <Select
                                value={q.difficulty}
                                onValueChange={(v) =>
                                  updateQuizQuestion(qIdx, { difficulty: v as any })
                                }
                              >
                                <SelectTrigger className="w-[110px] h-8 text-xs">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="easy">Easy</SelectItem>
                                  <SelectItem value="medium">Medium</SelectItem>
                                  <SelectItem value="hard">Hard</SelectItem>
                                </SelectContent>
                              </Select>
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-8 w-8 text-destructive"
                                onClick={() => removeQuizQuestion(qIdx)}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {q.options.map((opt, oIdx) => (
                                <div key={oIdx} className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateQuizQuestion(qIdx, { correctIndex: oIdx })
                                    }
                                    title="Mark as correct answer"
                                    className={cn(
                                      "h-7 w-7 rounded-md flex items-center justify-center shrink-0 border text-xs cursor-pointer transition",
                                      q.correctIndex === oIdx
                                        ? "bg-emerald-600 text-white border-emerald-600"
                                        : "border-border text-muted-foreground hover:border-foreground/40",
                                    )}
                                  >
                                    {q.correctIndex === oIdx ? (
                                      <CheckCircle2 className="h-3.5 w-3.5" />
                                    ) : (
                                      String.fromCharCode(65 + oIdx)
                                    )}
                                  </button>
                                  <Input
                                    value={opt}
                                    onChange={(e) => updateQuizOption(qIdx, oIdx, e.target.value)}
                                    placeholder={`Option ${String.fromCharCode(65 + oIdx)}`}
                                    className="h-7 text-xs"
                                  />
                                </div>
                              ))}
                            </div>

                            <Input
                              value={q.explanation}
                              onChange={(e) =>
                                updateQuizQuestion(qIdx, { explanation: e.target.value })
                              }
                              placeholder="Explanation shown after answering..."
                              className="h-8 text-xs"
                            />
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </TabsContent>
              </div>
            </Tabs>

            <DialogFooter className="gap-2 pt-3 border-t">
              <Button variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button disabled={saving} onClick={save}>
                {saving ? (
                  <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5 mr-1" />
                )}
                {editing ? "Save & Publish" : "Create Topic"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppShell>
  );
}
