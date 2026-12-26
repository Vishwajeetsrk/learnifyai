import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Sparkles, Brain, BookOpen, Layers, CheckCircle2, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface ActivityStatusIndicatorProps {
  className?: string;
}

const STEPS = [
  { label: "Understanding your question", icon: Brain },
  { label: "Planning lesson & key concepts", icon: BookOpen },
  { label: "Creating interactive visuals & examples", icon: Layers },
  { label: "Finalizing response & practice", icon: Sparkles },
];

export function ActivityStatusIndicator({ className }: ActivityStatusIndicatorProps) {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentStepIndex((prev) => (prev < STEPS.length - 1 ? prev + 1 : prev));
    }, 950);

    return () => clearInterval(timer);
  }, []);

  const CurrentIcon = STEPS[currentStepIndex].icon;
  const pct = ((currentStepIndex + 1) / STEPS.length) * 100;

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className={cn(
        "rounded-2xl border border-[#347A3D]/25 bg-gradient-to-br from-[#347A3D]/8 via-card to-[#FF8A45]/8 p-3.5 sm:p-4 shadow-xs space-y-3",
        className,
      )}
    >
      <div className="flex items-center gap-3">
        <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#347A3D]/15 text-[#347A3D] border border-[#347A3D]/25">
          <CurrentIcon className="h-4 w-4 animate-pulse" />
          <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#FF8A45] opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#FF8A45]" />
          </span>
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
            <span className="font-semibold text-foreground tracking-tight truncate">
              {STEPS[currentStepIndex].label}
            </span>
            <span className="font-mono font-bold text-[11px] text-[#347A3D] dark:text-emerald-300 shrink-0">
              Step {currentStepIndex + 1} / {STEPS.length}
            </span>
          </div>

          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-[#347A3D] via-emerald-500 to-[#FF8A45]"
              initial={{ width: "15%" }}
              animate={{ width: `${pct}%` }}
              transition={{ duration: 0.45, ease: "easeOut" }}
            />
          </div>
        </div>
      </div>

      {/* Interactive 4-Step Pipeline Pills */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        {STEPS.map((step, i) => {
          const done = i < currentStepIndex;
          const active = i === currentStepIndex;
          return (
            <div
              key={step.label}
              className={cn(
                "flex items-center gap-1.5 px-2 py-1 rounded-lg text-[10px] font-medium border transition-colors",
                done
                  ? "bg-[#347A3D]/12 text-[#245F30] dark:text-emerald-300 border-[#347A3D]/25"
                  : active
                    ? "bg-[#FF8A45]/12 text-orange-700 dark:text-orange-300 border-[#FF8A45]/35 font-semibold"
                    : "bg-muted/40 text-muted-foreground border-transparent opacity-70",
              )}
            >
              {done ? (
                <CheckCircle2 className="h-3 w-3 text-[#347A3D] shrink-0" />
              ) : active ? (
                <Loader2 className="h-3 w-3 animate-spin text-[#FF8A45] shrink-0" />
              ) : (
                <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/40 shrink-0" />
              )}
              <span className="truncate">{step.label.split(" ")[0]}</span>
            </div>
          );
        })}
      </div>
    </motion.div>
  );
}
