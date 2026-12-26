import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Layers, Rotate3d, ChevronLeft, ChevronRight, Check, RefreshCw, Sparkles, Award } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { FlashcardsArtifact } from "./types";
import { toast } from "sonner";

interface InteractiveFlashcardCardProps {
  flashcards: FlashcardsArtifact;
}

export function InteractiveFlashcardCard({ flashcards }: InteractiveFlashcardCardProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [mastered, setMastered] = useState<Set<number>>(new Set());

  if (!flashcards || flashcards.length === 0) return null;

  const current = flashcards[currentIndex];
  const masteryPct = Math.round((mastered.size / flashcards.length) * 100);
  const allMastered = mastered.size === flashcards.length;

  const handleNext = () => {
    setIsFlipped(false);
    setCurrentIndex((prev) => (prev + 1) % flashcards.length);
  };

  const handlePrev = () => {
    setIsFlipped(false);
    setCurrentIndex((prev) => (prev - 1 + flashcards.length) % flashcards.length);
  };

  const markMastered = () => {
    const nextSet = new Set(mastered);
    if (nextSet.has(currentIndex)) {
      nextSet.delete(currentIndex);
      setMastered(nextSet);
      return;
    }
    nextSet.add(currentIndex);
    setMastered(nextSet);
    toast.success(
      nextSet.size === flashcards.length
        ? "All flashcards mastered! 🎉"
        : "Card marked as mastered!",
    );
    if (flashcards.length > 1) {
      handleNext();
    }
  };

  return (
    <div className="my-4 rounded-2xl border border-[#DDE8DC] dark:border-border/80 bg-gradient-to-b from-[#FFFCF8] dark:from-card to-card/60 p-4 sm:p-5 shadow-sm space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#FF8A45]/15 text-[#FF8A45] border border-[#FF8A45]/25">
            <Layers className="h-4 w-4" />
          </div>
          <span className="text-xs font-bold uppercase tracking-wider text-foreground">
            Active Recall Flashcards
          </span>
        </div>
        <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
          <span className="font-mono font-semibold text-foreground">
            {currentIndex + 1} / {flashcards.length}
          </span>
          <span className="px-2 py-0.5 rounded-full bg-[#347A3D]/12 text-[#245F30] dark:text-emerald-300 font-bold text-[11px]">
            {mastered.size} Mastered ({masteryPct}%)
          </span>
        </div>
      </div>

      {/* Mastery progress bar */}
      <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-[#347A3D] to-[#FF8A45]"
          animate={{ width: `${Math.max(4, masteryPct)}%` }}
          transition={{ duration: 0.35, ease: "easeOut" }}
        />
      </div>

      {/* 3D Animated Flip Card */}
      <div className="[perspective:1200px]">
        <motion.button
          type="button"
          onClick={() => setIsFlipped((f) => !f)}
          whileTap={{ scale: 0.985 }}
          aria-label="Flip flashcard"
          className={cn(
            "relative min-h-[185px] sm:min-h-[205px] w-full rounded-2xl border-2 p-5 sm:p-6 flex flex-col justify-between cursor-pointer text-left transition-colors duration-300 shadow-sm",
            isFlipped
              ? "border-[#347A3D]/55 bg-gradient-to-br from-[#347A3D]/10 via-card to-emerald-500/5"
              : "border-[#DDE8DC] dark:border-border bg-card hover:border-[#347A3D]/45",
          )}
        >
          <div className="flex items-center justify-between text-xs text-muted-foreground mb-2 w-full">
            <span
              className={cn(
                "font-bold uppercase tracking-wider px-2 py-0.5 rounded-md text-[10px]",
                isFlipped
                  ? "bg-[#347A3D] text-white"
                  : "bg-[#FF8A45]/15 text-orange-700 dark:text-orange-300",
              )}
            >
              {isFlipped ? "Answer / Explanation" : "Prompt / Term"}
            </span>
            <span className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
              <Rotate3d className="h-3.5 w-3.5 text-[#347A3D]" />
              Tap to Flip
            </span>
          </div>

          <div className="flex-1 flex items-center justify-center py-3 text-center w-full">
            <AnimatePresence mode="wait">
              <motion.p
                key={`${currentIndex}-${isFlipped ? "back" : "front"}`}
                initial={{ opacity: 0, rotateX: -18, y: 6 }}
                animate={{ opacity: 1, rotateX: 0, y: 0 }}
                exit={{ opacity: 0, rotateX: 18, y: -6 }}
                transition={{ duration: 0.22, ease: "easeOut" }}
                className="text-sm sm:text-base font-semibold text-foreground leading-relaxed"
              >
                {isFlipped ? current.back : current.front}
              </motion.p>
            </AnimatePresence>
          </div>

          <div className="min-h-[20px] flex items-center justify-center w-full">
            {current.hint && !isFlipped ? (
              <p className="text-xs text-muted-foreground italic text-center flex items-center gap-1">
                <Sparkles className="h-3 w-3 text-[#FF8A45] shrink-0" />
                Hint: {current.hint}
              </p>
            ) : allMastered ? (
              <p className="text-xs font-semibold text-[#347A3D] dark:text-emerald-300 flex items-center gap-1">
                <Award className="h-3.5 w-3.5" /> Deck Completed!
              </p>
            ) : null}
          </div>
        </motion.button>
      </div>

      {/* Navigation & Mastery Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handlePrev}
            disabled={flashcards.length <= 1}
            className="h-9 px-3 rounded-xl border-border/70 cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4 mr-1" />
            Prev
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleNext}
            disabled={flashcards.length <= 1}
            className="h-9 px-3 rounded-xl border-border/70 cursor-pointer"
          >
            Next
            <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setIsFlipped((f) => !f)}
            className="h-9 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5 mr-1" />
            Flip
          </Button>
          <Button
            type="button"
            variant="default"
            size="sm"
            onClick={markMastered}
            className={cn(
              "h-9 text-xs font-semibold rounded-xl text-white cursor-pointer",
              mastered.has(currentIndex)
                ? "bg-[#245F30] hover:bg-[#174422]"
                : "bg-[#347A3D] hover:bg-[#245F30]",
            )}
          >
            <Check className="h-3.5 w-3.5 mr-1" />
            {mastered.has(currentIndex) ? "Mastered" : "Mark Mastered"}
          </Button>
        </div>
      </div>
    </div>
  );
}
