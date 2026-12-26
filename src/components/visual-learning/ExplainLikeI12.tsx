import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Lightbulb,
  Sparkles,
  Loader2,
  ChevronDown,
  User,
  GraduationCap,
  Brain,
  MessageSquare,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ExplainLikeI12Props {
  lessonId: string;
  courseId: string;
  lessonTitle: string;
  lessonContent: string;
}

const LEVELS = [
  { id: "beginner", label: "Beginner", icon: User, desc: "Simple terms, relatable examples" },
  {
    id: "intermediate",
    label: "Intermediate",
    icon: GraduationCap,
    desc: "Deeper insight, real-world context",
  },
  { id: "expert", label: "Expert", icon: Brain, desc: "Technical depth, trade-offs" },
  { id: "analogy", label: "Analogy", icon: MessageSquare, desc: "Powerful metaphor" },
] as const;

type LevelId = (typeof LEVELS)[number]["id"];

export function ExplainLikeI12({
  lessonId,
  courseId,
  lessonTitle,
  lessonContent,
}: ExplainLikeI12Props) {
  const [level, setLevel] = useState<LevelId>("beginner");
  const [showExplainer, setShowExplainer] = useState(false);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["explain-like", lessonId, level],
    queryFn: async () => {
      const { explainLike } = await import("@/lib/explain-like.functions");
      const res = await explainLike({
        data: { lessonId, courseId, lessonTitle, lessonContent, level },
      });
      return res;
    },
    enabled: showExplainer,
    staleTime: 1000 * 60 * 60,
  });

  if (!showExplainer) {
    return (
      <div className="rounded-2xl border border-[#DDE8DC] dark:border-border bg-gradient-to-br from-[#347A3D]/8 via-card to-[#FF8A45]/8 p-5 sm:p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#347A3D] to-[#245F30] flex items-center justify-center shadow-sm shrink-0">
            <Lightbulb className="h-5 w-5 text-white" />
          </div>
          <div className="min-w-0">
            <h3 className="font-display font-bold text-sm text-foreground">AI Explain Like I'm...</h3>
            <p className="text-xs text-muted-foreground">Choose Beginner, Intermediate, Expert, or Analogy mode</p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="w-full gap-2 border-[#347A3D]/35 hover:bg-[#347A3D]/10 text-[#245F30] dark:text-emerald-300 font-semibold cursor-pointer min-h-[40px]"
          onClick={() => setShowExplainer(true)}
        >
          <Sparkles className="h-3.5 w-3.5 text-[#FF8A45]" />
          Start Explaining
        </Button>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[#DDE8DC] dark:border-border bg-card/80 overflow-hidden shadow-xs">
      <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-border/60 bg-muted/30">
        <div className="flex items-center gap-2">
          <Lightbulb className="h-4 w-4 text-[#FF8A45]" />
          <span className="text-xs font-bold text-foreground">AI Explain Like I'm...</span>
        </div>
        <button
          type="button"
          onClick={() => setShowExplainer(false)}
          className="text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer px-2 py-1 rounded-md hover:bg-muted"
        >
          Close
        </button>
      </div>

      <div className="flex flex-wrap sm:flex-nowrap gap-1.5 p-2.5 border-b border-border/60 overflow-x-auto bg-muted/15">
        {LEVELS.map((l) => {
          const Icon = l.icon;
          const active = level === l.id;
          return (
            <button
              key={l.id}
              type="button"
              onClick={() => {
                setLevel(l.id);
                if (data) refetch();
              }}
              className={cn(
                "flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all shrink-0 cursor-pointer min-h-[36px]",
                active
                  ? "bg-[#347A3D] text-white shadow-sm"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/70 border border-border/50",
              )}
              title={l.desc}
            >
              <Icon className="h-3.5 w-3.5" />
              {l.label}
            </button>
          );
        })}
      </div>

      <div className="p-4 sm:p-5 max-h-[420px] overflow-y-auto">
        {isLoading ? (
          <div className="flex items-center gap-2 text-muted-foreground py-8 justify-center">
            <Loader2 className="h-4 w-4 animate-spin text-[#347A3D]" />
            <span className="text-xs font-medium">Generating {level} explanation...</span>
          </div>
        ) : error ? (
          <div className="text-xs text-red-600 dark:text-red-400 p-3 bg-red-500/10 rounded-lg border border-red-500/20">
            Failed to generate explanation. Please try again.
          </div>
        ) : data?.content ? (
          <div className="prose prose-sm dark:prose-invert max-w-none text-foreground">
            <div className="text-[11px] font-medium text-muted-foreground mb-3 flex items-center gap-1.5">
              {data.cached ? <Sparkles className="h-3.5 w-3.5 text-[#347A3D]" /> : <Loader2 className="h-3.5 w-3.5 text-[#FF8A45]" />}
              <span>{data.cached ? "Instant Knowledge Cache" : "Generated fresh"}</span>
            </div>
            <div
              className="text-sm leading-relaxed text-foreground/95 space-y-3 [&_h2]:text-base [&_h2]:font-display [&_h2]:font-bold [&_h2]:text-foreground [&_h2]:border-l-3 [&_h2]:border-[#347A3D] [&_h2]:pl-2.5 [&_h2]:mt-4 [&_h2]:mb-2 [&_h3]:text-sm [&_h3]:font-semibold [&_h3]:text-[#245F30] dark:[&_h3]:text-emerald-300 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1.5 [&_li::marker]:text-[#347A3D] [&_strong]:text-[#245F30] dark:[&_strong]:text-emerald-300 [&_code]:bg-muted [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-xs"
              dangerouslySetInnerHTML={{ __html: renderMarkdown(data.content) }}
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}

function renderMarkdown(md: string): string {
  return md
    .replace(/### (.+)/g, "<h3>$1</h3>")
    .replace(/## (.+)/g, "<h2>$1</h2>")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/^- (.+)/gm, "<li>$1</li>")
    .replace(/(<li>.*<\/li>\n?)+/g, "<ul>$&</ul>")
    .replace(/\n\n/g, "</p><p>")
    .replace(/^(?!<[ulh])/gm, (m) => (m ? m : ""));
}
