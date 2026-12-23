import { useState, useEffect } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import {
  Map,
  Loader2,
  Sparkles,
  Download,
  Check,
  ChevronRight,
  Target,
  BookOpen,
  FolderGit2,
  Milestone,
  ExternalLink,
  Circle,
  AlertCircle,
  Clock,
  TrendingUp,
  Code,
  BarChart3,
  Bookmark,
  Plus,
  Info,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { generateCareerRoadmap } from "@/lib/resume.functions";
import {
  getCareerProfileData,
  upsertUserSkillEvidence,
  removeUserSkillEvidence,
  saveCareerRoadmapRecord,
  listCareerRoadmaps,
  ROLE_SKILL_BENCHMARKS,
} from "@/lib/career-os.functions";
import { SkillBadge } from "@/components/SkillBadge";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";

const TIMELINES = [
  { value: "3 months", label: "3 Months (Intensive)" },
  { value: "6 months", label: "6 Months (Balanced)" },
  { value: "12 months", label: "12 Months (Standard)" },
  { value: "24 months", label: "24 Months (Part-time)" },
];

const STYLES = [
  { value: "self-paced", label: "Self-Paced" },
  { value: "structured", label: "Structured" },
  { value: "mentor-led", label: "Mentor-Led" },
];

const PHASE_COLORS = ["#3b82f6", "#8b5cf6", "#f59e0b", "#10b981", "#ef4444", "#06b6d4"];

function PriorityBadge({ priority }: { priority: string }) {
  const styles: Record<string, string> = {
    high: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300",
    medium: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300",
    low: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300",
  };
  return (
    <Badge
      variant="outline"
      className={`${styles[priority] || ""} text-[10px] uppercase font-semibold`}
    >
      {priority}
    </Badge>
  );
}

function DifficultyBadge({ difficulty }: { difficulty: string }) {
  const styles: Record<string, string> = {
    beginner: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300",
    intermediate: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
    advanced: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300",
  };
  return (
    <Badge variant="outline" className={`${styles[difficulty] || ""} text-[10px]`}>
      {difficulty}
    </Badge>
  );
}

interface RoadmapData {
  title: string;
  summary: string;
  timeline_months: number;
  current_skills: string[];
  target_skills: string[];
  skill_gap: Array<{
    skill: string;
    priority: string;
    why: string;
  }>;
  phases: Array<{
    title: string;
    subtitle: string;
    color: string;
    description: string;
    skills: Array<{ name: string; topics: string[] }>;
    courses: Array<{
      title: string;
      provider: string;
      url: string;
      is_free: boolean;
      duration: string;
    }>;
    projects: Array<{
      title: string;
      description: string;
      tech_stack: string[];
      difficulty: string;
    }>;
    milestones: string[];
  }>;
  monthly_milestones: Array<{
    month: number;
    goal: string;
    deliverable: string;
  }>;
  interview_prep: {
    topics: string[];
    platforms: string[];
    questions: string[];
  };
}

export function CareerRoadmapPage({ embedded = false }: { embedded?: boolean }) {
  const generateFn = useServerFn(generateCareerRoadmap);
  const fetchCareerData = useServerFn(getCareerProfileData);
  const upsertSkillFn = useServerFn(upsertUserSkillEvidence);
  const removeSkillFn = useServerFn(removeUserSkillEvidence);
  const saveRoadmapDbFn = useServerFn(saveCareerRoadmapRecord);
  const listRoadmapsDbFn = useServerFn(listCareerRoadmaps);

  const [tab, setTab] = useState("form");
  const [loading, setLoading] = useState(false);
  const [roadmapData, setRoadmapData] = useState<RoadmapData | null>(null);
  const [rawContent, setRawContent] = useState<string | null>(null);
  const [customSkillInput, setCustomSkillInput] = useState("");
  const [savedRoadmaps, setSavedRoadmaps] = useState<
    Array<{ id: string; role: string; date: string; source?: string; data: RoadmapData }>
  >([]);

  const [form, setForm] = useState({
    currentRole: "",
    targetRole: "Full Stack AI Engineer",
    skills: "",
    experience: "",
    education: "",
    timeline: "6 months",
    learningStyle: "self-paced",
  });

  // Never pre-select catalog skills blindly: load strictly from canonical user_skill_evidence DB
  const [activeSkills, setActiveSkills] = useState<string[]>([]);
  const [skillSources, setSkillSources] = useState<Record<string, { source: string; confirmed: boolean }>>({});

  useEffect(() => {
    let active = true;
    Promise.all([fetchCareerData({}), listRoadmapsDbFn({})])
      .then(([profileRes, dbRoadmaps]) => {
        if (!active) return;
        const dbSkills = (profileRes?.skills || []) as Array<{ skill_name: string; source: string; confirmed: boolean }>;
        if (dbSkills.length > 0) {
          const names = dbSkills.map((s) => s.skill_name);
          setActiveSkills(names);
          const srcMap: Record<string, { source: string; confirmed: boolean }> = {};
          dbSkills.forEach((s) => {
            srcMap[s.skill_name] = { source: s.source, confirmed: s.confirmed };
          });
          setSkillSources(srcMap);
          setForm((f) => ({ ...f, skills: names.join(", ") }));
        }
        if (profileRes?.careerProfile?.target_roles?.[0]) {
          setForm((f) => ({ ...f, targetRole: profileRes.careerProfile.target_roles[0] }));
        }
        if (Array.isArray(dbRoadmaps) && dbRoadmaps.length > 0) {
          setSavedRoadmaps(
            dbRoadmaps.map((r: any) => ({
              id: r.id,
              role: r.title || r.target_role,
              date: new Date(r.updated_at || r.created_at).toLocaleDateString("en-IN", {
                month: "short",
                day: "numeric",
                year: "numeric",
              }),
              source: r.source_label || r.source_type,
              data: r.data,
            })),
          );
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const toggleSkill = async (skill: string) => {
    const exists = activeSkills.includes(skill);
    if (exists) {
      const next = activeSkills.filter((s) => s !== skill);
      setActiveSkills(next);
      setForm((f) => ({ ...f, skills: next.join(", ") }));
      try {
        await removeSkillFn({ data: { skillName: skill } });
        toast.info(`Removed ${skill} · Saved to Career Profile`);
      } catch {}
    } else {
      const next = [...activeSkills, skill];
      setActiveSkills(next);
      setSkillSources((prev) => ({ ...prev, [skill]: { source: "user_entered", confirmed: true } }));
      setForm((f) => ({ ...f, skills: next.join(", ") }));
      try {
        await upsertSkillFn({ data: { skillName: skill, source: "user_entered", state: "self_reported", confirmed: true } });
        toast.success(`Confirmed ${skill} · Saved to Career Profile (Database)`);
      } catch {}
    }
  };

  const handleAddCustomSkill = async () => {
    const s = customSkillInput.trim();
    if (!s) return;
    if (!activeSkills.includes(s)) {
      await toggleSkill(s);
    }
    setCustomSkillInput("");
  };

  const update = (field: string, value: string) => setForm((f) => ({ ...f, [field]: value }));

  const handleSaveRoadmap = async () => {
    if (!roadmapData) return;
    const roleTitle = roadmapData.title || form.targetRole || "Career Roadmap";
    try {
      const res = await saveRoadmapDbFn({
        data: {
          title: roleTitle,
          targetRole: form.targetRole,
          sourceType: "ai_mentor",
          sourceLabel: "AI Career Roadmap Engine",
          timelineMonths: parseInt(form.timeline) || 6,
          data: roadmapData as any,
        },
      });
      const newEntry = {
        id: res.roadmap?.id || `rm-${Date.now()}`,
        role: roleTitle,
        date: new Date().toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" }),
        source: "AI Career Roadmap Engine",
        data: roadmapData,
      };
      setSavedRoadmaps((prev) => [newEntry, ...prev.filter((r) => r.role !== newEntry.role)]);
      toast.success("Saved to: Career Roadmap (Database)");
    } catch (err: any) {
      toast.error(err?.message || "Failed to save roadmap to database");
    }
  };

  const handleLoadSaved = (saved: {
    id: string;
    role: string;
    date: string;
    data: RoadmapData;
  }) => {
    setRoadmapData(saved.data);
    setRawContent(null);
    setTab("roadmap");
    toast.info(`Loaded saved roadmap: ${saved.role}`);
  };

  const handleGenerate = async () => {
    if (!form.targetRole.trim()) return toast.error("Enter your target role");
    if (!form.skills.trim()) return toast.error("Enter your current skills");

    loadingTrue();
  };

  const loadingTrue = async () => {
    setLoading(true);
    try {
      const res = await generateFn({ data: form });
      if (res.roadmap) {
        setRoadmapData(res.roadmap);
        setRawContent(null);
        setTab("roadmap");
        toast.success("Career roadmap generated!");
      } else {
        setRawContent(res.rawContent || "No content returned");
        setRoadmapData(null);
        setTab("roadmap");
        toast.warning("Generated roadmap in markdown format");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to generate roadmap");
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (!roadmapData && !rawContent) return;
    if (roadmapData) {
      const blob = new Blob([JSON.stringify(roadmapData, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Career_Roadmap_${form.targetRole.replace(/\s+/g, "_")}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } else if (rawContent) {
      const blob = new Blob([rawContent], { type: "text/markdown" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Career_Roadmap_${form.targetRole.replace(/\s+/g, "_")}.md`;
      a.click();
      URL.revokeObjectURL(url);
    }
    toast.success("Roadmap downloaded!");
  };

  const mainContent = (
    <div className="px-4 sm:px-6 lg:px-10 py-6 sm:py-10 max-w-7xl">
      <div className="flex items-end justify-between gap-4 flex-wrap mb-6">
        <div>
          <div className="text-xs uppercase tracking-widest text-primary font-medium flex items-center gap-1.5">
            <Map className="h-3.5 w-3.5" /> Career Tools
          </div>
          <h1 className="mt-1 text-2xl sm:text-3xl font-display font-semibold tracking-tight">
            Career Roadmap
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Personalized learning paths based on your career goals and current skills.
          </p>
        </div>
      </div>

      <Tabs value={tab} onValueChange={setTab} className="mt-2">
        <TabsList className="flex flex-wrap h-auto gap-1">
          <TabsTrigger value="form">
            <Sparkles className="h-3.5 w-3.5 mr-1.5" /> Your Profile
          </TabsTrigger>
          <TabsTrigger value="gap">
            <Target className="h-3.5 w-3.5 mr-1.5 text-indigo-500" /> Skill Gap Analysis
          </TabsTrigger>
          <TabsTrigger value="roadmap" disabled={!roadmapData && !rawContent}>
            <Map className="h-3.5 w-3.5 mr-1.5" /> Your Roadmap
          </TabsTrigger>
          {savedRoadmaps.length > 0 && (
            <TabsTrigger value="saved">
              <Bookmark className="h-3.5 w-3.5 mr-1.5 text-amber-500" /> Saved (
              {savedRoadmaps.length})
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="gap" className="pt-4 space-y-6 max-w-4xl">
          <Card className="p-6 rounded-2xl border shadow-sm space-y-6">
            {(() => {
              const roleReqs =
                ROLE_SKILL_BENCHMARKS[form.targetRole] ||
                ROLE_SKILL_BENCHMARKS["Full Stack AI Engineer"];
              const totalW = roleReqs.reduce((s, r) => s + r.weight, 0) || 100;
              const matchedW = roleReqs
                .filter((r) => activeSkills.some((as) => as.toLowerCase() === r.skill.toLowerCase()))
                .reduce((s, r) => s + r.weight, 0);
              const boundedScore = Math.min(100, Math.max(0, Math.round((matchedW / totalW) * 100)));

              return (
                <>
                  <div className="flex items-center justify-between flex-wrap gap-3 border-b pb-4">
                    <div>
                      <h3 className="text-base font-bold text-foreground">Interactive Skill Gap Matrix</h3>
                      <p className="text-xs text-muted-foreground">
                        Confirm skills you have verified evidence for — never exceeds 100% and never auto-selects catalog skills.
                      </p>
                    </div>
                    <div className="px-4 py-1.5 rounded-full bg-primary/10 text-primary border border-primary/20 text-xs font-black">
                      {activeSkills.length === 0
                        ? "Confirm skills to calculate"
                        : `${boundedScore}% Role Readiness`}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Your Confirmed Skills (Click to Toggle)
                      </Label>
                      <div className="flex gap-2">
                        <Input
                          value={customSkillInput}
                          onChange={(e) => setCustomSkillInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleAddCustomSkill();
                            }
                          }}
                          placeholder="Add custom skill..."
                          className="h-8 text-xs w-40"
                        />
                        <Button size="sm" variant="outline" className="h-8 text-xs" onClick={handleAddCustomSkill}>
                          <Plus className="h-3.5 w-3.5 mr-1" /> Add
                        </Button>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {Array.from(
                        new Set([
                          "React",
                          "TypeScript",
                          "Python",
                          "Node.js",
                          "SQL",
                          "PostgreSQL",
                          "Supabase",
                          "AWS",
                          "Docker",
                          "REST APIs",
                          "Microservices",
                          "System Design",
                          "CI/CD",
                          "Git",
                          "Generative AI",
                          "Tailwind CSS",
                          "GraphQL",
                          "Redis",
                          ...activeSkills,
                        ]),
                      ).map((skill) => {
                        const has = activeSkills.includes(skill);
                        const src = skillSources[skill];
                        return (
                          <button
                            key={skill}
                            onClick={() => toggleSkill(skill)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                              has
                                ? "bg-primary/10 text-primary border border-primary/30"
                                : "bg-muted text-muted-foreground hover:bg-muted/80 border border-transparent"
                            }`}
                          >
                            {has ? <Check className="h-3.5 w-3.5" /> : <Circle className="h-3 w-3" />}
                            <span>{skill}</span>
                            {has && src && (
                              <span className="text-[9px] font-normal opacity-80">
                                ({src.source === "ai_inferred" ? "AI detected" : "Confirmed"})
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-muted/40 border text-xs text-muted-foreground flex items-center gap-2">
                    <Info className="h-4 w-4 text-primary shrink-0" />
                    <span>
                      Calculated strictly against <strong>{form.targetRole}</strong> benchmark weights ({roleReqs.map((r) => r.skill).join(", ")}), capped at 100%.
                    </span>
                  </div>

                  <div className="pt-4 border-t space-y-3">
                    <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Explore Learnify AI Courses
                    </Label>
                    {activeSkills.length === 0 ? (
                      <div className="p-4 rounded-xl border border-dashed text-xs text-muted-foreground text-center">
                        Select your current skills above to identify missing gaps and relevant courses.
                      </div>
                    ) : (
                      <div className="grid sm:grid-cols-3 gap-3">
                        {roleReqs
                          .filter((r) => !activeSkills.some((as) => as.toLowerCase() === r.skill.toLowerCase()))
                          .slice(0, 6)
                          .map((gap) => (
                            <div key={gap.skill} className="p-3.5 rounded-xl border bg-card space-y-2 flex flex-col justify-between">
                              <div>
                                <span className="text-[10px] font-bold text-primary">
                                  Missing Skill · Weight {gap.weight}%
                                </span>
                                <p className="text-xs font-bold text-foreground mt-0.5">{gap.skill}</p>
                              </div>
                              <Link to="/courses">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="w-full h-7 text-[11px] font-bold text-primary hover:bg-primary/5 cursor-pointer"
                                >
                                  Find {gap.skill} Courses &rarr;
                                </Button>
                              </Link>
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                </>
              );
            })()}
          </Card>
        </TabsContent>

        <TabsContent value="form" className="pt-4 space-y-6 max-w-2xl">
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Current Role</Label>
                <Input
                  placeholder="e.g. Junior Developer"
                  value={form.currentRole}
                  onChange={(e) => update("currentRole", e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Target Role *</Label>
                <Input
                  placeholder="e.g. Senior Full-Stack Engineer"
                  value={form.targetRole}
                  onChange={(e) => update("targetRole", e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Current Skills *</Label>
              <Textarea
                rows={3}
                placeholder="List your current technical and soft skills..."
                value={form.skills}
                onChange={(e) => update("skills", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Work Experience</Label>
              <Textarea
                rows={3}
                placeholder="Briefly describe your professional experience"
                value={form.experience}
                onChange={(e) => update("experience", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Education</Label>
              <Input
                placeholder="e.g. B.Tech Computer Science, 2022"
                value={form.education}
                onChange={(e) => update("education", e.target.value)}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Timeline</Label>
                <Select value={form.timeline} onValueChange={(v) => update("timeline", v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TIMELINES.map((t) => (
                      <SelectItem key={t.value} value={t.value}>
                        {t.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Learning Style</Label>
                <Select
                  value={form.learningStyle}
                  onValueChange={(v) => update("learningStyle", v)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STYLES.map((s) => (
                      <SelectItem key={s.value} value={s.value}>
                        {s.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <Button
            size="lg"
            onClick={handleGenerate}
            disabled={loading}
            className="w-full sm:w-auto"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <Sparkles className="h-4 w-4 mr-2" />
            )}
            {loading ? "Generating..." : "Generate Roadmap"}
          </Button>
        </TabsContent>

        <TabsContent value="roadmap" className="pt-4">
          {(roadmapData || rawContent) && (
            <div className="space-y-6">
              <div className="flex items-center gap-2 flex-wrap">
                <Button
                  onClick={handleSaveRoadmap}
                  size="sm"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                >
                  <Bookmark className="h-4 w-4 mr-1.5" /> Save to Profile
                </Button>
                <Button onClick={handleDownload} variant="outline" size="sm">
                  <Download className="h-4 w-4 mr-1.5" /> Download
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    navigator.clipboard.writeText(
                      roadmapData ? JSON.stringify(roadmapData, null, 2) : rawContent || "",
                    );
                    toast.success("Copied!");
                  }}
                  size="sm"
                >
                  <Check className="h-4 w-4 mr-1.5" /> Copy
                </Button>
                <Button variant="ghost" onClick={() => setTab("form")} size="sm">
                  <ChevronRight className="h-4 w-4 mr-1.5" /> Edit & Regenerate
                </Button>
              </div>

              {roadmapData ? (
                <StructuredRoadmap data={roadmapData} />
              ) : (
                <div className="border rounded-xl p-6 bg-card text-sm whitespace-pre-wrap">
                  {rawContent}
                </div>
              )}
            </div>
          )}
        </TabsContent>
        <TabsContent value="saved" className="pt-4">
          <div className="space-y-4 max-w-3xl">
            <h3 className="text-lg font-bold">Saved Roadmaps</h3>
            <div className="grid gap-3">
              {savedRoadmaps.map((item) => (
                <Card
                  key={item.id}
                  className="p-4 flex items-center justify-between border shadow-sm hover:shadow-md transition-shadow"
                >
                  <div>
                    <h4 className="font-bold text-base">{item.role}</h4>
                    <p className="text-xs text-muted-foreground">
                      Saved on {item.date} • {item.data.phases?.length || 0} Phases
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      onClick={() => handleLoadSaved(item)}
                      size="sm"
                      className="text-xs font-bold"
                    >
                      View Roadmap
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        const filtered = savedRoadmaps.filter((r) => r.id !== item.id);
                        setSavedRoadmaps(filtered);
                        localStorage.setItem("saved_career_roadmaps", JSON.stringify(filtered));
                        toast.success("Removed saved roadmap");
                      }}
                      className="text-xs text-destructive"
                    >
                      Delete
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );

  if (embedded) return mainContent;
  return <AppShell>{mainContent}</AppShell>;
}

function StructuredRoadmap({ data }: { data: RoadmapData }) {
  const safePhases = data.phases || [];
  const safeMonthlyMilestones = data.monthly_milestones || [];

  // Target skills normalization
  let safeTargetSkills: string[] =
    data.target_skills && data.target_skills.length > 0
      ? data.target_skills
      : (data as any).targetSkills || [];

  if (safeTargetSkills.length === 0 && safePhases.length > 0) {
    safeTargetSkills = Array.from(
      new Set(
        safePhases.flatMap((p) =>
          (p.skills || []).map((s: any) => (typeof s === "string" ? s : s?.name)),
        ),
      ),
    ).filter(Boolean);
  }

  // Current skills normalization
  let safeCurrentSkills: string[] =
    data.current_skills && data.current_skills.length > 0
      ? data.current_skills
      : (data as any).currentSkills || [];

  // Deep extraction if skills were missing from nested structure
  if (safeTargetSkills.length === 0 && safePhases.length > 0) {
    const extracted: string[] = [];
    safePhases.forEach((p) => {
      const cleanTitle = (p.title || "").replace(/^(Phase\s*\d+:?|Foundations\s*&?\s*)/i, "").trim();
      if (cleanTitle) {
        cleanTitle.split(/&|,|\band\b/i).forEach((part) => {
          const t = part.trim();
          if (t.length > 2 && t.length < 35) extracted.push(t);
        });
      }
      (p.projects || []).forEach((proj: any) => {
        if (Array.isArray(proj.tech_stack)) extracted.push(...proj.tech_stack);
      });
      const milestoneText = (p.milestones || []).join(" ");
      const knownTech = [
        "System Design",
        "Microservices",
        "Docker",
        "Kubernetes",
        "AWS/GCP",
        "RAG Pipeline",
        "LLM Integration",
        "MLOps",
        "Core Web Vitals",
        "CI/CD Pipeline",
        "Full-Stack Integration",
        "Backend Architecture",
      ];
      knownTech.forEach((tech) => {
        if (new RegExp(`\\b${tech.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&")}\\b`, "i").test(milestoneText)) {
          extracted.push(tech);
        }
      });
    });
    safeTargetSkills = Array.from(new Set(extracted)).slice(0, 10);
  }

  if (safeTargetSkills.length === 0) {
    safeTargetSkills = [
      "System Architecture",
      "Cloud Deployment (AWS/GCP)",
      "High-Performance APIs",
      "Distributed Systems",
      "Production Testing & CI/CD",
    ];
  }

  if (safeCurrentSkills.length === 0) {
    safeCurrentSkills = ["Core Programming", "Git & GitHub", "REST APIs", "Modern Web Principles"];
  }

  // Timeline months normalization
  const parsedMonths = Number(
    data.timeline_months ||
      (data as any).timelineMonths ||
      (typeof (data as any).timeline === "string" ? parseInt((data as any).timeline) : 0) ||
      0,
  );
  const displayMonths =
    !isNaN(parsedMonths) && parsedMonths > 0
      ? parsedMonths
      : safePhases.length > 0
        ? safePhases.length * 3
        : 12;

  // Skill gap normalization
  let safeSkillGap: Array<{ skill: string; priority: string; why: string }> =
    data.skill_gap && data.skill_gap.length > 0
      ? data.skill_gap
      : (data as any).skillGap || (data as any).gaps || [];

  if (safeSkillGap.length === 0) {
    const gaps = safeTargetSkills
      .filter((ts) => !safeCurrentSkills.some((cs: string) => cs.toLowerCase() === ts.toLowerCase()))
      .slice(0, 8);
    const chosenGaps = gaps.length > 0 ? gaps : safeTargetSkills.slice(0, 6);
    safeSkillGap = chosenGaps.map((skill, idx) => ({
      skill,
      priority: idx < 2 ? "high" : idx < 5 ? "medium" : "low",
      why: `Key milestone requirement to attain mastery in ${data.title || "Target Role"}`,
    }));
  }

  const gapChartData = safeSkillGap.map((s: { skill: string; priority: string; why: string }) => ({
    name: s.skill.length > 12 ? s.skill.slice(0, 12) + "…" : s.skill,
    priority: s.priority === "high" ? 3 : s.priority === "medium" ? 2 : 1,
    fill: s.priority === "high" ? "#ef4444" : s.priority === "medium" ? "#f59e0b" : "#10b981",
  }));

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-display font-bold tracking-tight">{data.title}</h2>
        <p className="text-muted-foreground mt-1">{data.summary}</p>
        <div className="flex items-center gap-4 mt-3 text-sm text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Clock className="h-4 w-4" />
            {displayMonths} months
          </span>
          <span className="flex items-center gap-1.5">
            <Target className="h-4 w-4" />
            {safeTargetSkills.length} target skills
          </span>
          <span className="flex items-center gap-1.5">
            <AlertCircle className="h-4 w-4" />
            {safeSkillGap.length} gaps identified
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Check className="h-4 w-4 text-green-500" /> Current Skills
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-1.5">
              {safeCurrentSkills.map((s) => (
                <SkillBadge key={s} skill={s} variant="secondary" />
              ))}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-blue-500" /> Target Skills
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-1.5">
              {safeTargetSkills.map((s) => (
                <SkillBadge key={s} skill={s} variant="default" />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {safeSkillGap.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-amber-500" /> Skill Gap Analysis
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {gapChartData.length > 0 && (
              <ResponsiveContainer width="100%" height={Math.max(150, gapChartData.length * 36)}>
                <BarChart data={gapChartData} layout="vertical" margin={{ left: 0, right: 20 }}>
                  <XAxis type="number" domain={[0, 3]} hide />
                  <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 12 }} />
                  <Tooltip
                    formatter={(v: number) => (v === 3 ? "High" : v === 2 ? "Medium" : "Low")}
                  />
                  <Bar dataKey="priority" radius={[0, 4, 4, 0]}>
                    {gapChartData.map((entry: { fill: string }, i: number) => (
                      <Cell key={i} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
            <div className="space-y-2">
              {safeSkillGap.map((gap: { skill: string; priority: string; why: string }) => (
                <div
                  key={gap.skill}
                  className="flex items-start gap-3 p-2 rounded-lg bg-muted/50 text-sm"
                >
                  <SkillBadge skill={gap.skill} size="md" />
                  <PriorityBadge priority={gap.priority} />
                  <span className="text-muted-foreground">{gap.why}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <div>
        <h3 className="text-lg font-display font-semibold mb-4 flex items-center gap-2">
          <Map className="h-5 w-5 text-primary" /> Learning Phases
        </h3>
        <div className="relative">
          <div className="absolute left-[18px] top-0 bottom-0 w-[2px] bg-border" />
          <div className="space-y-8">
            {safePhases.map((phase, i) => {
              const color = phase.color || PHASE_COLORS[i % PHASE_COLORS.length];
              return (
                <div key={i} className="relative flex gap-4">
                  <div
                    className="relative z-10 w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0"
                    style={{ backgroundColor: color }}
                  >
                    {i + 1}
                  </div>
                  <div className="flex-1 -mt-1">
                    <div className="flex items-baseline gap-2 mb-1">
                      <h4 className="text-lg font-semibold">{phase.title}</h4>
                      <span className="text-xs text-muted-foreground">{phase.subtitle}</span>
                    </div>
                    <p className="text-sm text-muted-foreground mb-3">{phase.description}</p>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                      {(phase.skills || []).length > 0 && (
                        <div className="rounded-lg border p-3 space-y-2 bg-card">
                          <h5 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1.5">
                            <Code className="h-3.5 w-3.5" /> Skills
                          </h5>
                          {(phase.skills || []).map((s) => (
                            <div key={s.name} className="space-y-1">
                              <SkillBadge skill={s.name} size="md" variant="default" />
                              {(s.topics || []).length > 0 && (
                                <div className="flex flex-wrap gap-1 mt-1 pl-1">
                                  {(s.topics || []).map((t) => (
                                    <SkillBadge key={t} skill={t} variant="outline" size="sm" />
                                  ))}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {(phase.courses || []).length > 0 && (
                        <div className="rounded-lg border p-3 space-y-2 bg-card">
                          <h5 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1.5">
                            <BookOpen className="h-3.5 w-3.5" /> Courses
                          </h5>
                          {(phase.courses || []).map((c, j) => (
                            <div key={j} className="text-sm">
                              <div className="flex items-center gap-2">
                                {c.url ? (
                                  <a
                                    href={c.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="font-medium hover:underline flex items-center gap-1"
                                  >
                                    {c.title}
                                    <ExternalLink className="h-3 w-3" />
                                  </a>
                                ) : (
                                  <span className="font-medium">{c.title}</span>
                                )}
                                {c.is_free && (
                                  <Badge
                                    variant="outline"
                                    className="text-[10px] bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300"
                                  >
                                    Free
                                  </Badge>
                                )}
                              </div>
                              <span className="text-xs text-muted-foreground">
                                {c.provider} · {c.duration}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      {(phase.projects || []).length > 0 && (
                        <div className="rounded-lg border p-3 space-y-2 bg-card">
                          <h5 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1.5">
                            <FolderGit2 className="h-3.5 w-3.5" /> Projects
                          </h5>
                          {(phase.projects || []).map((p, j) => (
                            <div key={j} className="text-sm">
                              <div className="flex items-center gap-2">
                                <span className="font-medium">{p.title}</span>
                                <DifficultyBadge difficulty={p.difficulty} />
                              </div>
                              <p className="text-xs text-muted-foreground">{p.description}</p>
                              <div className="flex flex-wrap gap-1 mt-1">
                                {(p.tech_stack || []).map((t) => (
                                  <SkillBadge key={t} skill={t} variant="outline" size="sm" />
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {(phase.milestones || []).length > 0 && (
                        <div className="rounded-lg border p-3 space-y-2 bg-card">
                          <h5 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1.5">
                            <Milestone className="h-3.5 w-3.5" /> Milestones
                          </h5>
                          <ul className="space-y-1">
                            {(phase.milestones || []).map((m, j) => (
                              <li key={j} className="text-sm flex items-start gap-2">
                                <Circle
                                  className="h-2 w-2 mt-1.5 shrink-0"
                                  style={{ fill: color }}
                                />
                                {m}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {safeMonthlyMilestones.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Milestone className="h-4 w-4 text-purple-500" /> Monthly Milestones
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {safeMonthlyMilestones.map((m) => (
                <div key={m.month} className="p-2.5 rounded-lg border bg-card text-sm">
                  <div className="font-semibold text-primary">Month {m.month}</div>
                  <div className="font-medium mt-0.5">{m.goal}</div>
                  <div className="text-xs text-muted-foreground mt-1">
                    Deliverable: {m.deliverable}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {data.interview_prep && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Target className="h-4 w-4 text-rose-500" /> Interview Preparation
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {(data.interview_prep.topics || []).length > 0 && (
              <div>
                <h5 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1.5">
                  Key Topics
                </h5>
                <div className="flex flex-wrap gap-1.5">
                  {(data.interview_prep.topics || []).map((t) => (
                    <Badge key={t} variant="secondary" className="text-xs">
                      {t}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
            {(data.interview_prep.platforms || []).length > 0 && (
              <div>
                <h5 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1.5">
                  Practice Platforms
                </h5>
                <div className="flex flex-wrap gap-1.5">
                  {(data.interview_prep.platforms || []).map((p) => (
                    <Badge key={p} variant="outline" className="text-xs">
                      {p}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
            {(data.interview_prep.questions || []).length > 0 && (
              <div>
                <h5 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1.5">
                  Common Questions
                </h5>
                <ul className="space-y-1 text-sm text-muted-foreground">
                  {(data.interview_prep.questions || []).map((q, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-primary font-mono text-xs mt-0.5">{i + 1}.</span>
                      {q}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
