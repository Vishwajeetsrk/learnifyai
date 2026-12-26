import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Brain, Lightbulb, Network, ChevronDown, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { ConceptGraph } from "./ConceptGraph";
import { ExplainLikeI12 } from "./ExplainLikeI12";

interface VisualLearningPanelProps {
  lessonId: string;
  courseId: string;
  lessonTitle: string;
  lessonContent: string;
  defaultTab?: "concepts" | "explain";
}

export function VisualLearningPanel({
  lessonId,
  courseId,
  lessonTitle,
  lessonContent,
  defaultTab = "concepts",
}: VisualLearningPanelProps) {
  const [tab, setTab] = useState<"concepts" | "explain">(defaultTab);
  const queryClient = useQueryClient();

  const {
    data: graphData,
    isLoading: graphLoading,
    refetch: refetchGraph,
  } = useQuery({
    queryKey: ["concept-graph", lessonId],
    queryFn: async () => {
      const { generateConceptGraph } = await import("@/lib/concept-graph.functions");
      const res = await generateConceptGraph({
        data: { lessonId, courseId, lessonTitle, lessonContent },
      });
      return res as any;
    },
    enabled: tab === "concepts",
    staleTime: 1000 * 60 * 60,
  });

  const handleRegenerate = async () => {
    queryClient.invalidateQueries({ queryKey: ["concept-graph", lessonId] });
    refetchGraph();
  };

  const TABS = [
    { id: "concepts" as const, label: "Concept Map", icon: Network },
    { id: "explain" as const, label: "Explain Like I'm...", icon: Lightbulb },
  ];

  return (
    <div className="space-y-4 rounded-2xl border border-[#DDE8DC] dark:border-border/60 bg-card/80 p-3.5 sm:p-5 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/50 pb-3.5">
        <div className="flex items-start sm:items-center gap-2.5">
          <div className="h-8 w-8 rounded-lg bg-[#347A3D]/12 text-[#347A3D] grid place-items-center border border-[#347A3D]/25 shrink-0">
            <Brain className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
              Interactive Visual Learning
            </h3>
            <p className="text-[11px] text-muted-foreground leading-snug">
              Explore dynamic concept graphs, architecture flows &amp; simplified explanations
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:inline-flex gap-1.5 bg-muted/40 p-1 rounded-xl border border-border/50">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                "flex items-center justify-center gap-2 px-3 sm:px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer min-h-[38px]",
                active
                  ? "bg-[#347A3D] text-white shadow-sm"
                  : "text-muted-foreground hover:text-foreground hover:bg-background/60 font-medium",
              )}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{t.label}</span>
            </button>
          );
        })}
      </div>

      {tab === "concepts" && (
        <ConceptGraph
          nodes={graphData?.nodes || []}
          edges={graphData?.edges || []}
          loading={graphLoading}
          onRegenerate={handleRegenerate}
        />
      )}

      {tab === "explain" && (
        <ExplainLikeI12
          lessonId={lessonId}
          courseId={courseId}
          lessonTitle={lessonTitle}
          lessonContent={lessonContent}
        />
      )}
    </div>
  );
}
