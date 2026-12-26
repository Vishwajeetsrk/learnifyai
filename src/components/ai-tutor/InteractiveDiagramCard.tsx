import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { GitBranch, ArrowDown, ChevronRight, Maximize2, Minimize2, Play, Pause } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { DiagramArtifact } from "./types";

interface InteractiveDiagramCardProps {
  diagram: DiagramArtifact;
  onFollowUp?: (query: string) => void;
}

export function InteractiveDiagramCard({ diagram, onFollowUp }: InteractiveDiagramCardProps) {
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [walkingIndex, setWalkingIndex] = useState<number | null>(null);

  useEffect(() => {
    if (walkingIndex === null) return;
    const node = diagram.nodes[walkingIndex];
    if (node) setSelectedNodeId(node.id);
    const timer = setTimeout(() => {
      if (walkingIndex + 1 < diagram.nodes.length) {
        setWalkingIndex(walkingIndex + 1);
      } else {
        setWalkingIndex(null);
      }
    }, 1400);
    return () => clearTimeout(timer);
  }, [walkingIndex, diagram.nodes]);

  return (
    <div
      className={cn(
        "my-4 rounded-2xl border border-[#DDE8DC] dark:border-border/80 bg-gradient-to-b from-[#FFFCF8] dark:from-card via-card/80 to-card/50 p-4 sm:p-5 shadow-sm transition-all",
        isExpanded &&
          "fixed inset-4 z-50 overflow-y-auto bg-background/95 backdrop-blur-md p-6 max-w-4xl mx-auto shadow-2xl border-[#347A3D]/50",
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#347A3D]/12 text-[#347A3D] border border-[#347A3D]/25">
            <GitBranch className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#347A3D] dark:text-emerald-300">
              Interactive Infographic Flow · {diagram.nodes.length} Stages
            </h4>
            <h3 className="text-sm font-display font-bold text-foreground truncate">{diagram.title}</h3>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          {diagram.nodes.length > 1 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setWalkingIndex(walkingIndex === null ? 0 : null)}
              className="h-8 px-2.5 text-xs font-semibold border-[#347A3D]/35 text-[#245F30] dark:text-emerald-300 hover:bg-[#347A3D]/10 gap-1 cursor-pointer"
            >
              {walkingIndex !== null ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span>{walkingIndex !== null ? "Stop Flow" : "Walkthrough"}</span>
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setIsExpanded(!isExpanded)}
            className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground cursor-pointer"
            aria-label={isExpanded ? "Minimize diagram" : "Expand diagram"}
          >
            {isExpanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </Button>
        </div>
      </div>

      <div className="relative space-y-2 py-1">
        {diagram.nodes.map((node, idx) => {
          const isSelected = selectedNodeId === node.id;
          const isWalking = walkingIndex === idx;
          const isLast = idx === diagram.nodes.length - 1;

          return (
            <motion.div
              key={node.id || idx}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: Math.min(idx * 0.05, 0.3) }}
              className="relative flex flex-col items-center"
            >
              <div
                onClick={() => setSelectedNodeId(isSelected ? null : node.id)}
                className={cn(
                  "w-full rounded-xl border p-3.5 sm:p-4 transition-all duration-200 cursor-pointer text-left relative",
                  isSelected || isWalking
                    ? "border-[#347A3D] bg-[#347A3D]/10 shadow-md ring-2 ring-[#347A3D]/25"
                    : "border-border/70 bg-card hover:border-[#347A3D]/45 hover:bg-muted/30",
                )}
              >
                <div className="flex flex-wrap sm:flex-nowrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className={cn(
                        "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold transition-colors",
                        isSelected || isWalking
                          ? "bg-[#347A3D] text-white"
                          : "bg-[#347A3D]/15 text-[#245F30] dark:text-emerald-300",
                      )}
                    >
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-foreground flex items-center gap-2 flex-wrap">
                        <span>{node.label}</span>
                        {node.badge && (
                          <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-[#FF8A45]/15 text-orange-700 dark:text-orange-300 border border-[#FF8A45]/30">
                            {node.badge}
                          </span>
                        )}
                      </div>
                      {node.sub && (
                        <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                          {node.sub}
                        </p>
                      )}
                    </div>
                  </div>

                  {onFollowUp && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        onFollowUp(`Explain step ${idx + 1} (${node.label}) in detail with a real-world analogy and interactive code example.`);
                      }}
                      className="h-7 px-2.5 text-[11px] font-semibold text-[#245F30] dark:text-emerald-300 hover:bg-[#347A3D]/10 shrink-0 cursor-pointer"
                    >
                      <span>Deep Dive</span>
                      <ChevronRight className="h-3 w-3 ml-0.5" />
                    </Button>
                  )}
                </div>
              </div>

              {!isLast && (
                <div className="my-1 flex items-center justify-center text-[#347A3D]/70">
                  <ArrowDown className={cn("h-4 w-4", isWalking && "animate-bounce text-[#FF8A45]")} />
                </div>
              )}
            </motion.div>
          );
        })}
      </div>

      <div className="mt-3 pt-3 border-t border-border/50 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
        <span>Click any stage or press Walkthrough • Deep Dive for technical breakdown</span>
        {onFollowUp && (
          <button
            type="button"
            onClick={() => onFollowUp(`Create a visual comparison table and interactive quiz for ${diagram.title}.`)}
            className="text-[#347A3D] dark:text-emerald-300 hover:underline font-semibold cursor-pointer"
          >
            Request comparison &amp; quiz →
          </button>
        )}
      </div>
    </div>
  );
}
