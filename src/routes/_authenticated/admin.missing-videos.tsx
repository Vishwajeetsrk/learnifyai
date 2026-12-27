import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  AlertTriangle,
  Loader2,
  RefreshCw,
  ShieldAlert,
  VideoOff,
  Sparkles,
  ExternalLink,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { buildCourseVideoEmbedUrl } from "@/lib/course-player";
import { searchYoutubeVideo } from "@/lib/youtube.functions";

export const Route = createFileRoute("/_authenticated/admin/missing-videos")({
  head: () => ({ meta: [{ title: "Missing lesson videos — Admin" }] }),
  component: MissingVideosPage,
});

type LessonRow = {
  id: string;
  title: string;
  video_url: string | null;
  order_index: number;
  courses: { id: string; title: string; slug: string; published: boolean } | null;
};

function isNonVideoReadingOrQuiz(title: string): boolean {
  const lower = String(title || "").toLowerCase();
  return (
    lower.includes("quiz") ||
    lower.includes("reading:") ||
    lower.includes("hands-on lab") ||
    lower.includes("summary") ||
    lower.includes("assessment") ||
    lower.includes("thanks from") ||
    lower.includes("congratulations") ||
    lower.includes("resources and references")
  );
}

function MissingVideosPage() {
  const { isAdmin, loading } = useAuth();
  const qc = useQueryClient();
  const searchYtFn = useServerFn(searchYoutubeVideo);
  const [includeNonVideo, setIncludeNonVideo] = useState(false);
  const [fixingId, setFixingId] = useState<string | null>(null);
  const [batchFixing, setBatchFixing] = useState(false);

  const lessonsQ = useQuery({
    enabled: !loading && isAdmin,
    queryKey: ["admin", "missing-videos"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("lessons")
        .select("id, title, video_url, order_index, courses:course_id (id, title, slug, published)")
        .order("order_index", { ascending: true });
      if (error) throw error;
      return ((data ?? []) as unknown as LessonRow[])
        .map((lesson) => {
          const check = buildCourseVideoEmbedUrl(lesson.video_url);
          return { ...lesson, issue: check.ok ? null : check.message };
        })
        .filter((lesson) => lesson.issue);
    },
  });

  const emptyCoursesQ = useQuery({
    enabled: !loading && isAdmin,
    queryKey: ["admin", "empty-courses"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("courses")
        .select("id, title, slug, published")
        .order("title", { ascending: true });
      if (error) throw error;
      const withLessonCount = await Promise.all(
        (data ?? []).map(async (c) => {
          const { count } = await supabase
            .from("lessons")
            .select("*", { count: "exact", head: true })
            .eq("course_id", c.id);
          return { ...c, lessonCount: count ?? 0 };
        }),
      );
      return withLessonCount.filter((c) => c.lessonCount === 0);
    },
  });

  const allMissing = lessonsQ.data ?? [];
  const rows = useMemo(
    () =>
      includeNonVideo
        ? allMissing
        : allMissing.filter((r) => !isNonVideoReadingOrQuiz(r.title)),
    [allMissing, includeNonVideo],
  );
  const nonVideoCount = allMissing.length - allMissing.filter((r) => !isNonVideoReadingOrQuiz(r.title)).length;

  async function handleAutoAttachVideo(row: LessonRow) {
    setFixingId(row.id);
    try {
      const query = `${row.title.replace(/^\d+\.\s*/, "")} ${row.courses?.title || ""} tutorial`.trim();
      const hit = await searchYtFn({ data: { query } });
      const { error } = await supabase
        .from("lessons")
        .update({ video_url: hit.url })
        .eq("id", row.id);
      if (error) throw error;
      toast.success(`Attached "${hit.title}"`);
      qc.invalidateQueries({ queryKey: ["admin", "missing-videos"] });
    } catch (e: any) {
      toast.error(e?.message || "Failed to find video");
    } finally {
      setFixingId(null);
    }
  }

  async function handleAutoFixBatch() {
    const batch = rows.slice(0, 10);
    if (batch.length === 0) return;
    setBatchFixing(true);
    let fixed = 0;
    for (const row of batch) {
      try {
        const query = `${row.title.replace(/^\d+\.\s*/, "")} ${row.courses?.title || ""} tutorial`.trim();
        const hit = await searchYtFn({ data: { query } });
        const { error } = await supabase
          .from("lessons")
          .update({ video_url: hit.url })
          .eq("id", row.id);
        if (!error) fixed++;
      } catch {
        // continue batch
      }
    }
    setBatchFixing(false);
    qc.invalidateQueries({ queryKey: ["admin", "missing-videos"] });
    toast.success(`Auto-attached YouTube videos for ${fixed}/${batch.length} lessons!`);
  }

  if (!loading && !isAdmin) {
    return (
      <AppShell>
        <div className="px-6 py-16 max-w-xl mx-auto text-center">
          <ShieldAlert className="h-10 w-10 mx-auto text-muted-foreground" />
          <p className="mt-3 font-medium">Admins only.</p>
        </div>
      </AppShell>
    );
  }

  const emptyCourses = emptyCoursesQ.data ?? [];
  const totalIssues = rows.length + emptyCourses.length;

  return (
    <AppShell>
      <div className="px-4 sm:px-6 lg:px-10 py-8 max-w-7xl">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <div className="text-xs uppercase tracking-widest text-primary font-medium">
              Admin QA
            </div>
            <h1 className="mt-1 text-2xl sm:text-3xl font-display font-semibold flex items-center gap-2">
              <VideoOff className="h-6 w-6 text-primary" /> Missing lesson videos
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Video lessons missing playable URLs. Quizzes, readings, and labs can be toggled optionally.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant={includeNonVideo ? "default" : "outline"}
              onClick={() => setIncludeNonVideo((v) => !v)}
              className="text-xs cursor-pointer"
            >
              {includeNonVideo
                ? `Hiding ${nonVideoCount} Quizzes/Readings`
                : `Show Quizzes/Readings (${nonVideoCount})`}
            </Button>
            {rows.length > 0 && (
              <Button
                size="sm"
                onClick={handleAutoFixBatch}
                disabled={batchFixing}
                className="bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs cursor-pointer"
              >
                {batchFixing ? (
                  <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5 mr-1.5" />
                )}
                AI Auto-Find (Top 10)
              </Button>
            )}
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                lessonsQ.refetch();
                emptyCoursesQ.refetch();
              }}
              className="cursor-pointer"
            >
              <RefreshCw
                className={`h-4 w-4 ${lessonsQ.isFetching || emptyCoursesQ.isFetching ? "animate-spin" : ""}`}
              />{" "}
              Refresh
            </Button>
          </div>
        </div>

        {!lessonsQ.isLoading && !emptyCoursesQ.isLoading && totalIssues === 0 && (
          <div className="p-12 text-center text-sm text-muted-foreground">
            All video lessons have playable video URLs.
          </div>
        )}

        {rows.length > 0 && (
          <div className="rounded-2xl border bg-card overflow-x-auto mb-6">
            <div className="px-4 py-2 text-xs font-medium text-muted-foreground border-b bg-muted/20">
              {rows.length} lesson{rows.length === 1 ? "" : "s"} missing playable media
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Course</TableHead>
                  <TableHead>Lesson</TableHead>
                  <TableHead>Issue</TableHead>
                  <TableHead>Current URL</TableHead>
                  <TableHead className="text-right">Fix</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        {row.courses?.title ?? "Untitled course"}
                        {row.courses?.published ? (
                          <Badge variant="outline" className="text-[10px]">
                            Live
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="text-[10px]">
                            Draft
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {row.order_index + 1}. {row.title}
                    </TableCell>
                    <TableCell className="text-destructive text-xs">
                      <AlertTriangle className="h-3.5 w-3.5 inline mr-1" />
                      {row.issue}
                    </TableCell>
                    <TableCell className="max-w-[240px] truncate font-mono text-xs text-muted-foreground">
                      {row.video_url || "Empty"}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={fixingId === row.id}
                          onClick={() => handleAutoAttachVideo(row)}
                          className="h-8 text-xs cursor-pointer"
                        >
                          {fixingId === row.id ? (
                            <Loader2 className="h-3 w-3 animate-spin mr-1" />
                          ) : (
                            <Sparkles className="h-3 w-3 mr-1 text-[#1D4ED8]" />
                          )}
                          AI Find
                        </Button>
                        <Button asChild size="sm" variant="ghost" className="h-8 text-xs">
                          <Link
                            to={
                              row.courses?.slug
                                ? "/courses/$slug"
                                : "/admin/courses"
                            }
                            params={
                              row.courses?.slug
                                ? ({ slug: row.courses.slug } as any)
                                : ({} as any)
                            }
                          >
                            Course <ExternalLink className="h-3 w-3 ml-1" />
                          </Link>
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {emptyCourses.length > 0 && (
          <div className="rounded-2xl border bg-card overflow-x-auto">
            <div className="px-4 py-2 text-xs font-medium text-muted-foreground border-b bg-muted/20">
              {emptyCourses.length} course{emptyCourses.length === 1 ? "" : "s"} with no lessons (no
              content at all)
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Course</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {emptyCourses.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-medium">{c.title}</TableCell>
                    <TableCell>
                      {c.published ? (
                        <Badge variant="outline" className="text-[10px]">
                          Live
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="text-[10px]">
                          Draft
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button asChild size="sm" variant="outline">
                        <Link to="/admin/courses">Manage Courses</Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {lessonsQ.isLoading || emptyCoursesQ.isLoading ? (
          <div className="p-12 grid place-items-center">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : null}
      </div>
    </AppShell>
  );
}
