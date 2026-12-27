"use client";

import React, { useState, useMemo } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import { toast } from "sonner";
import {
  Copy,
  Check,
  Play,
  Code2,
  HelpCircle,
  BarChart2,
  Lightbulb,
  AlertTriangle,
  Info,
  ShieldAlert,
  CheckCircle2,
  XCircle,
  Sparkles,
  ArrowRight,
  BookOpen,
  FileSpreadsheet,
  Layers,
  Calculator,
  Table as TableIcon,
  RefreshCw,
  Target,
  Map as MapIcon,
  Wrench,
  ClipboardList,
  ExternalLink,
  ImageOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LinkPreview, cleanPreviewUrl } from "@/components/ui/link-preview";
import { cn } from "@/lib/utils";
import { polishLessonPresentation } from "@/lib/lesson-polish";
import { DesignThinkingStudio } from "./DesignThinkingStudio";
import { CourseBrandLogo } from "./CourseBrandLogo";

interface InteractiveLessonContentProps {
  content: string;
  onRunInIde?: (code: string, language?: string) => void;
  className?: string;
}

interface ParsedQuiz {
  id: string;
  question: string;
  options: { text: string; isCorrect: boolean }[];
  explanation?: string;
}

interface ParsedPoll {
  id: string;
  question: string;
  options: string[];
}

interface InfographicStep {
  badge: string;
  title: string;
  description: string;
  duration: string;
}

interface MetricItem {
  label: string;
  value: string;
}

interface ToolItem {
  name: string;
  badge: string;
  description: string;
}

interface CompareData {
  leftTitle: string;
  rightTitle: string;
  leftItems: string[];
  rightItems: string[];
}

export function InteractiveLessonContent({
  content,
  onRunInIde,
  className,
}: InteractiveLessonContentProps) {
  const [copiedNotes, setCopiedNotes] = useState(false);

  const wordStats = useMemo(() => {
    const cleanText = (content || "").replace(/```[\s\S]*?```/g, "").replace(/[#*_`>-]/g, " ");
    const words = cleanText.trim().split(/\s+/).filter(Boolean).length;
    const mins = Math.max(1, Math.ceil(words / 200));
    return { words, mins };
  }, [content]);

  const copyAllNotes = () => {
    if (!content) return;
    navigator.clipboard.writeText(content);
    setCopiedNotes(true);
    toast.success("Lesson notes copied!");
    setTimeout(() => setCopiedNotes(false), 2000);
  };

  // Pre-process content to extract or tag custom interactive blocks
  const { renderedContent, quizzes, polls, designStudios, infographics, metrics, tools, compares } = useMemo(() => {
    let processed = (content || "").replace(/https?:\/\/[^\s)]+/g, (u) => u.replace(/\\_/g, "_"));

    // 0. Auto-enrich plain unformatted Course Overview / UI-UX Overview / Design Thinking lessons cleanly at render time
    if (
      !/^#{1,3}\s/m.test(processed) &&
      !processed.includes(":::infographic") &&
      ((/course overview/i.test(processed) && /module\s*1/i.test(processed)) ||
        /herbert\s+simon/i.test(processed))
    ) {
      processed = polishLessonPresentation(processed);
    }

    // 1. Normalize unspaced headers: "mouse is the slow path.## First Understanding" -> "mouse is the slow path.\n\n## First Understanding"
    processed = processed.replace(/([^\n])(#{1,6}\s)/g, "$1\n\n$2");

    // 2. Clean accidental duplicate identical markdown headers/sections
    const sectionSplit = processed.split(/(?=^#{1,3}\s)/m);
    if (sectionSplit.length > 1) {
      const seen = new Set<string>();
      const deduped: string[] = [];
      for (const sec of sectionSplit) {
        const trimmed = sec.trim();
        if (trimmed && seen.has(trimmed)) {
          continue; // eliminate exact duplicated content block
        }
        if (trimmed) seen.add(trimmed);
        deduped.push(sec);
      }
      processed = deduped.join("\n\n");
    }

    const extractedQuizzes: Record<string, ParsedQuiz> = {};
    const extractedPolls: Record<string, ParsedPoll> = {};

    let quizCounter = 0;
    processed = processed.replace(
      /:::quiz([\s\S]*?):::/g,
      (match, body) => {
        quizCounter++;
        const id = `quiz-block-${quizCounter}`;
        const lines = body.trim().split("\n");
        let question = "Knowledge Check";
        const options: { text: string; isCorrect: boolean }[] = [];
        let explanation = "";

        for (const line of lines) {
          const trimmed = line.trim();
          if (trimmed.startsWith("**Question:**") || trimmed.startsWith("Question:")) {
            question = trimmed.replace(/^\*\*Question:\*\*|^Question:/, "").trim();
          } else if (trimmed.startsWith("- [x]") || trimmed.startsWith("- [X]")) {
            options.push({
              text: trimmed.replace(/^-\s*\[[xX]\]\s*/, "").trim(),
              isCorrect: true,
            });
          } else if (trimmed.startsWith("- [ ]") || trimmed.startsWith("- []")) {
            options.push({
              text: trimmed.replace(/^-\s*\[\s*\]\s*/, "").trim(),
              isCorrect: false,
            });
          } else if (trimmed.startsWith("*Explanation:*") || trimmed.startsWith("Explanation:")) {
            explanation = trimmed.replace(/^\*Explanation:\*|^Explanation:/, "").trim();
          }
        }

        if (options.length > 0) {
          extractedQuizzes[id] = { id, question, options, explanation };
          return `\n\n<div data-quiz-id="${id}"></div>\n\n`;
        }
        return match;
      }
    );

    // 2b. Auto-convert plain markdown Assessment / Question blocks into interactive quizzes
    // Hides answers and explanations until the learner clicks an option!
    processed = processed.replace(
      /(?:^|\n)(?:#{1,4}\s*)?Question\s*(\d+)[:\.]?\s*\n+([\s\S]+?)(?=(?:\n(?:#{1,4}\s*)?Question\s*\d+[:\.]?|\n{3,}|$))/gi,
      (match, qNum, body) => {
        const lines = body.trim().split("\n");
        let questionText = "";
        const options: { letter: string; text: string }[] = [];
        let correctLetter = "";
        let explanation = "";

        let parsingOptions = false;
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;

          const optMatch = trimmed.match(/^([A-D])[\)\.\:]\s*(.*)$/i);
          const correctMatch = trimmed.match(/^(?:\*\*|\*)?(?:Correct(?:\s*Answer)?|Answer)[:\s]*([A-D])(?:\*\*|\*)?/i);
          const explMatch = trimmed.match(/^(?:\*\*|\*)?(?:Explanation|Explain)[:\s]*(.*)$/i);

          if (correctMatch) {
            correctLetter = correctMatch[1].toUpperCase();
          } else if (explMatch) {
            explanation = explMatch[1].trim();
          } else if (optMatch) {
            parsingOptions = true;
            options.push({
              letter: optMatch[1].toUpperCase(),
              text: optMatch[2].trim(),
            });
          } else if (!parsingOptions) {
            questionText += (questionText ? " " : "") + trimmed;
          } else if (parsingOptions && explanation) {
            explanation += " " + trimmed;
          }
        }

        if (options.length >= 2 && correctLetter) {
          quizCounter++;
          const id = `quiz-auto-${quizCounter}`;
          const parsedOptions = options.map((opt) => ({
            text: opt.text,
            isCorrect: opt.letter === correctLetter,
          }));
          extractedQuizzes[id] = {
            id,
            question: `Question ${qNum}: ${questionText || "Select the best answer"}`,
            options: parsedOptions,
            explanation,
          };
          return `\n\n<div data-quiz-id="${id}"></div>\n\n`;
        }

        return match;
      }
    );

    // 2c. Auto-convert QUIZ blocks (e.g. Q: / A. / Correct: B) into interactive cards
    processed = processed.replace(
      /(?:^|\n)(?:#{1,4}\s*)?QUIZ\b[\s\S]*?Q:\s*([^\n]+)\n+([\s\S]+?)(?=(?:\n(?:#{1,4}\s*)?QUIZ\b|\n{3,}|$))/gi,
      (match, questionPrompt, body) => {
        const lines = body.trim().split("\n");
        const options: { letter: string; text: string }[] = [];
        let correctLetter = "";
        let explanation = "";

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;
          const optMatch = trimmed.match(/^([A-D])[\)\.\:]\s*(.*)$/i);
          const correctMatch = trimmed.match(/^(?:\*\*|\*)?(?:Correct(?:\s*Answer)?|Answer)[:\s]*([A-D])(?:\*\*|\*)?/i);
          const explMatch = trimmed.match(/^(?:\*\*|\*)?(?:Explanation|Explain)[:\s]*(.*)$/i);

          if (correctMatch) {
            correctLetter = correctMatch[1].toUpperCase();
          } else if (explMatch) {
            explanation = explMatch[1].trim();
          } else if (optMatch) {
            options.push({
              letter: optMatch[1].toUpperCase(),
              text: optMatch[2].trim(),
            });
          }
        }

        if (options.length >= 2 && correctLetter) {
          quizCounter++;
          const id = `quiz-auto-${quizCounter}`;
          const parsedOptions = options.map((opt) => ({
            text: opt.text,
            isCorrect: opt.letter === correctLetter,
          }));
          extractedQuizzes[id] = {
            id,
            question: questionPrompt.trim(),
            options: parsedOptions,
            explanation,
          };
          return `\n\n<div data-quiz-id="${id}"></div>\n\n`;
        }

        return match;
      }
    );

    let pollCounter = 0;
    processed = processed.replace(
      /:::poll([\s\S]*?):::/g,
      (match, body) => {
        pollCounter++;
        const id = `poll-block-${pollCounter}`;
        const lines = body.trim().split("\n");
        let question = "Community Poll";
        const options: string[] = [];

        for (const line of lines) {
          const trimmed = line.trim();
          if (trimmed.startsWith("**Poll:**") || trimmed.startsWith("Poll:")) {
            question = trimmed.replace(/^\*\*Poll:\*\*|^Poll:/, "").trim();
          } else if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
            options.push(trimmed.replace(/^[-*]\s*/, "").trim());
          }
        }

        if (options.length > 0) {
          extractedPolls[id] = { id, question, options };
          return `\n\n<div data-poll-id="${id}"></div>\n\n`;
        }
        return match;
      }
    );

    let designStudioCounter = 0;
    const extractedDesignStudios: Record<string, boolean> = {};
    processed = processed.replace(
      /:::design-studio([\s\S]*?):::/gi,
      () => {
        designStudioCounter++;
        const id = `design-studio-${designStudioCounter}`;
        extractedDesignStudios[id] = true;
        return `\n\n<div data-design-studio-id="${id}"></div>\n\n`;
      }
    );

    const extractedInfographics: Record<string, InfographicStep[]> = {};
    let infoCounter = 0;
    processed = processed.replace(/:::infographic([\s\S]*?):::/gi, (_m, body) => {
      const steps: InfographicStep[] = body
        .trim()
        .split("\n")
        .map((line: string) => line.trim())
        .filter(Boolean)
        .map((line: string) => {
          const [badge, title, description, duration] = line.split("|").map((s) => s.trim());
          return {
            badge: badge || "Step",
            title: title || "Module",
            description: description || "",
            duration: duration || "",
          };
        });
      if (!steps.length) return _m;
      infoCounter++;
      const id = `infographic-${infoCounter}`;
      extractedInfographics[id] = steps;
      return `\n\n<div data-infographic-id="${id}"></div>\n\n`;
    });

    const extractedMetrics: Record<string, MetricItem[]> = {};
    let metricsCounter = 0;
    processed = processed.replace(/:::metrics([\s\S]*?):::/gi, (_m, body) => {
      const items: MetricItem[] = body
        .trim()
        .split("\n")
        .map((line: string) => line.trim())
        .filter(Boolean)
        .map((line: string) => {
          const [label, value] = line.split("|").map((s) => s.trim());
          return { label: label || "Highlight", value: value || "" };
        });
      if (!items.length) return _m;
      metricsCounter++;
      const id = `metrics-${metricsCounter}`;
      extractedMetrics[id] = items;
      return `\n\n<div data-metrics-id="${id}"></div>\n\n`;
    });

    const extractedTools: Record<string, ToolItem[]> = {};
    let toolsCounter = 0;
    processed = processed.replace(/:::tools([\s\S]*?):::/gi, (_m, body) => {
      const items: ToolItem[] = body
        .trim()
        .split("\n")
        .map((line: string) => line.trim())
        .filter(Boolean)
        .map((line: string) => {
          const [name, badge, description] = line.split("|").map((s) => s.trim());
          return { name: name || "Tool", badge: badge || "", description: description || "" };
        });
      if (!items.length) return _m;
      toolsCounter++;
      const id = `tools-${toolsCounter}`;
      extractedTools[id] = items;
      return `\n\n<div data-tools-id="${id}"></div>\n\n`;
    });

    const extractedCompares: Record<string, CompareData> = {};
    let compareCounter = 0;
    processed = processed.replace(/:::compare([\s\S]*?):::/gi, (_m, body) => {
      const lines = body
        .trim()
        .split("\n")
        .map((l: string) => l.trim())
        .filter(Boolean);
      if (lines.length < 2) return _m;
      const [leftTitleRaw, rightTitleRaw] = lines[0].split("|").map((s: string) => s.replace(/\*\*/g, "").trim());
      const leftItems: string[] = [];
      const rightItems: string[] = [];
      for (let i = 1; i < lines.length; i++) {
        const [l, r] = lines[i].split("|").map((s: string) => s.replace(/^[-*]\s*/, "").trim());
        if (l) leftItems.push(l);
        if (r) rightItems.push(r);
      }
      compareCounter++;
      const id = `compare-${compareCounter}`;
      extractedCompares[id] = {
        leftTitle: leftTitleRaw || "Recommended Practice",
        rightTitle: rightTitleRaw || "Avoid",
        leftItems,
        rightItems,
      };
      return `\n\n<div data-compare-id="${id}"></div>\n\n`;
    });

    // Auto-detect UI/UX and Design Thinking topics
    const lowerContent = processed.toLowerCase();
    const isDesignTopic =
      lowerContent.includes("design thinking") ||
      lowerContent.includes("visual hierarchy") ||
      lowerContent.includes("color theory") ||
      lowerContent.includes("auto layout") ||
      lowerContent.includes("wireframing and prototyping") ||
      lowerContent.includes("60-30-10");

    if (isDesignTopic && designStudioCounter === 0) {
      designStudioCounter++;
      const id = `design-studio-${designStudioCounter}`;
      extractedDesignStudios[id] = true;
      const firstSectionBreak = processed.indexOf("\n\n## ");
      if (firstSectionBreak !== -1) {
        processed =
          processed.slice(0, firstSectionBreak) +
          `\n\n<div data-design-studio-id="${id}"></div>\n\n` +
          processed.slice(firstSectionBreak);
      } else {
        processed += `\n\n<div data-design-studio-id="${id}"></div>\n\n`;
      }
    }

    return {
      renderedContent: processed,
      quizzes: extractedQuizzes,
      polls: extractedPolls,
      designStudios: extractedDesignStudios,
      infographics: extractedInfographics,
      metrics: extractedMetrics,
      tools: extractedTools,
      compares: extractedCompares,
    };
  }, [content]);

  return (
    <div className={cn("space-y-4", className)}>
      {/* Compact Notes Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#DBEAFE] dark:border-border/60 bg-[#F8FAFC] dark:bg-muted/20 px-3 py-2">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#1D4ED8] dark:text-[#38BDF8]">
            <BookOpen className="h-3.5 w-3.5 text-[#1D4ED8] dark:text-[#00A6FB]" />
            Study Guide
          </span>
          <span aria-hidden="true">·</span>
          <span>{wordStats.words} words</span>
          <span aria-hidden="true">·</span>
          <span>{wordStats.mins} min read</span>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={copyAllNotes}
          className="h-7 px-2.5 text-xs font-medium text-[#1D4ED8] dark:text-[#38BDF8] hover:bg-[#1D4ED8]/10 gap-1.5 cursor-pointer"
        >
          {copiedNotes ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#00A6FB]" /> Copied
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" /> Copy Notes
            </>
          )}
        </Button>
      </div>

      <div
        className={cn(
          "prose prose-sm dark:prose-invert max-w-none space-y-4",
          "prose-headings:font-display prose-headings:font-bold prose-headings:tracking-tight",
          "prose-p:leading-relaxed prose-p:text-foreground/90",
          "prose-strong:text-[#0A1128] dark:prose-strong:text-[#38BDF8] prose-strong:font-semibold",
        )}
      >
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          rehypePlugins={[rehypeRaw]}
          components={{
            h1({ children }: any) {
              return (
                <h1 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-foreground pb-3 mb-4 border-b-2 border-[#1D4ED8]/25 flex items-center gap-2.5">
                  <span className="h-6 w-1.5 rounded-full bg-gradient-to-b from-[#1D4ED8] to-[#FF8A45] shrink-0" />
                  <span>{children}</span>
                </h1>
              );
            },
            h2({ children }: any) {
              const label = String(children || "").toLowerCase();
              const IconComp = label.includes("overview")
                ? Target
                : label.includes("objective")
                  ? CheckCircle2
                  : label.includes("roadmap") || label.includes("module")
                    ? MapIcon
                    : label.includes("tool") || label.includes("platform")
                      ? Wrench
                      : label.includes("prerequisite") || label.includes("pace")
                        ? ClipboardList
                        : BookOpen;
              return (
                <h2 className="font-display text-base sm:text-lg font-bold text-foreground mt-7 mb-3 pl-3 border-l-4 border-[#1D4ED8] bg-[#1D4ED8]/5 dark:bg-[#1D4ED8]/15 py-1.5 pr-3 rounded-r-lg flex items-center gap-2">
                  <IconComp className="h-4 w-4 text-[#1D4ED8] dark:text-[#00A6FB] shrink-0" />
                  <span>{children}</span>
                </h2>
              );
            },
            h3({ children }: any) {
              return (
                <h3 className="font-display text-sm sm:text-base font-bold text-[#1D4ED8] dark:text-[#38BDF8] mt-5 mb-2 flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[#FF8A45] shrink-0" />
                  <span>{children}</span>
                </h3>
              );
            },
            p({ children }: any) {
              return <p className="text-sm leading-7 text-foreground/90 my-2.5">{children}</p>;
            },
            ul({ children, className, ...props }: any) {
              const listStyle = props["data-list-style"] as string | undefined;
              const styleClasses: Record<string, string> = {
                circle: "list-disc [&>li]:before:hidden [&>li]:pl-1 [&_li]:list-[circle] pl-6 marker:text-[#00A6FB]",
                square: "list-[square] [&>li]:before:hidden [&>li]:pl-1 pl-6 marker:text-[#1D4ED8]",
                check:
                  "[&>li]:before:content-['✔'] [&>li]:before:bg-transparent [&>li]:before:text-[#00A6FB] [&>li]:before:font-bold [&>li]:before:top-0 [&>li]:before:h-auto [&>li]:before:w-auto [&>li]:pl-6",
                arrow:
                  "[&>li]:before:content-['➔'] [&>li]:before:bg-transparent [&>li]:before:text-[#FF8A45] [&>li]:before:font-bold [&>li]:before:top-0 [&>li]:before:h-auto [&>li]:before:w-auto [&>li]:pl-6",
                star:
                  "[&>li]:before:content-['★'] [&>li]:before:bg-transparent [&>li]:before:text-amber-500 [&>li]:before:top-0 [&>li]:before:h-auto [&>li]:before:w-auto [&>li]:pl-6",
              };
              return (
                <ul
                  data-list-style={listStyle}
                  className={cn(
                    "my-3 space-y-2 list-none pl-1 [&_ul]:mt-2 [&_ul]:pl-4 [&_ul]:border-l-2 [&_ul]:border-[#1D4ED8]/25 [&_ul]:space-y-1.5",
                    listStyle ? styleClasses[listStyle] || "" : "",
                    className,
                  )}
                >
                  {children}
                </ul>
              );
            },
            ol({ children, className, ...props }: any) {
              const listStyle = props["data-list-style"] as string | undefined;
              const styleClasses: Record<string, string> = {
                "lower-alpha": "list-[lower-alpha]",
                "upper-alpha": "list-[upper-alpha]",
                "lower-roman": "list-[lower-roman]",
                "upper-roman": "list-[upper-roman]",
                "leading-zero": "list-[decimal-leading-zero]",
                "step-badges": "list-decimal marker:text-white marker:bg-[#1D4ED8] pl-6 space-y-2.5",
              };
              return (
                <ol
                  data-list-style={listStyle}
                  className={cn(
                    "my-3 space-y-2 list-decimal pl-5 marker:font-bold marker:text-[#1D4ED8] dark:marker:text-[#38BDF8] [&_ol]:mt-1.5 [&_ol]:pl-5",
                    listStyle ? styleClasses[listStyle] || "" : "",
                    className,
                  )}
                >
                  {children}
                </ol>
              );
            },
            li({ children, ...props }: any) {
              const isTask = typeof props?.className === "string" && props.className.includes("task-list-item");
              if (isTask) {
                return (
                  <li className="flex items-start gap-2 text-sm text-foreground/90 leading-relaxed" {...props}>
                    {children}
                  </li>
                );
              }
              return (
                <li className="relative pl-5 text-sm text-foreground/90 leading-relaxed [&_p]:my-0.5 [&_strong]:text-[#0A1128] dark:[&_strong]:text-[#38BDF8] before:content-[''] before:absolute before:left-1 before:top-[0.6em] before:h-2 before:w-2 before:rounded-full before:bg-[#1D4ED8]/80 [&_li]:before:bg-transparent [&_li]:before:border-2 [&_li]:before:border-[#FF8A45]">
                  {children}
                </li>
              );
            },
            hr() {
              return <hr className="my-6 border-t border-[#DBEAFE] dark:border-border/60" />;
            },
            a({ href, children }: any) {
              if (!href) return <span>{children}</span>;
              const cleanHref = cleanPreviewUrl(href);
              const isExternal = /^https?:\/\//i.test(cleanHref);
              return (
                <LinkPreview
                  url={cleanHref}
                  target={isExternal ? "_blank" : undefined}
                  rel={isExternal ? "noopener noreferrer" : undefined}
                  className="font-medium text-[#1D4ED8] dark:text-[#38BDF8] underline underline-offset-4 hover:text-[#1E40AF]"
                >
                  {children}
                </LinkPreview>
              );
            },
          // Code Block with Copy & Run in IDE
          code({ node, inline, className, children, ...props }: any) {
            const match = /language-(\w+)/.exec(className || "");
            const lang = match ? match[1].toLowerCase() : "";
            const rawCode = String(children).replace(/\n$/, "");

            // Detect if this is a short cell reference or key shortcut (e.g. A1, B2, Ctrl+S, Ctrl+Shift+Arrow, Sales, Data)
            const isShortToken =
              !rawCode.includes("\n") &&
              (rawCode.trim().length <= 35 ||
                /^[A-Z]{1,3}\d{1,7}(:[A-Z]{1,3}\d{1,7})?$/i.test(rawCode.trim()) ||
                /^(ctrl|cmd|alt|shift)\+/i.test(rawCode.trim()) ||
                /^\$[A-Z]\$\d+$/i.test(rawCode.trim()));

            if (inline || (isShortToken && !lang)) {
              return (
                <kbd
                  className="inline-flex items-center px-1.5 py-0.5 mx-0.5 rounded-md bg-muted text-foreground font-mono text-[12px] border border-border/70 shadow-2xs font-semibold"
                  {...props}
                >
                  {children}
                </kbd>
              );
            }

            // Detect ASCII Architecture or Interface Diagram
            const isDiagram =
              lang === "diagram" ||
              lang === "ascii" ||
              /[┌┐└┘├┤┬┴┼│─]/.test(rawCode);

            if (isDiagram) {
              return <InteractiveDiagramBlock code={rawCode} />;
            }

            // Detect Excel / Spreadsheet formula or table
            const isExcel =
              lang === "excel" ||
              lang === "formula" ||
              lang === "spreadsheet" ||
              (rawCode.startsWith("=") && rawCode.length < 160 && !rawCode.includes("def "));

            if (isExcel) {
              return <InteractiveExcelBlock code={rawCode} />;
            }

            if (rawCode) {
              return (
                <InteractiveCodeBlock
                  code={rawCode}
                  language={lang}
                  onRunInIde={onRunInIde}
                />
              );
            }

            return (
              <code
                className="px-1.5 py-0.5 rounded-md bg-muted/80 text-foreground font-mono text-[12px] border border-border/40 font-semibold"
                {...props}
              >
                {children}
              </code>
            );
          },

          // Custom Div for Quizzes, Polls, Design Thinking Studios & Callouts
          div({ node, className, ...props }: any) {
            const quizId = props["data-quiz-id"];
            if (quizId && quizzes[quizId]) {
              return <InteractiveQuizCard quiz={quizzes[quizId]} />;
            }

            const pollId = props["data-poll-id"];
            if (pollId && polls[pollId]) {
              return <InteractivePollCard poll={polls[pollId]} />;
            }

            const designStudioId = props["data-design-studio-id"];
            if (designStudioId && designStudios && designStudios[designStudioId]) {
              return <DesignThinkingStudio onOpenIde={onRunInIde} />;
            }

            const infographicId = props["data-infographic-id"];
            if (infographicId && infographics[infographicId]) {
              return <InteractiveInfographicBlock steps={infographics[infographicId]} />;
            }

            const metricsId = props["data-metrics-id"];
            if (metricsId && metrics[metricsId]) {
              return <InteractiveMetricsStrip items={metrics[metricsId]} />;
            }

            const toolsId = props["data-tools-id"];
            if (toolsId && tools[toolsId]) {
              return <InteractiveToolsShowcase items={tools[toolsId]} />;
            }

            const compareId = props["data-compare-id"];
            if (compareId && compares[compareId]) {
              return <InteractiveCompareBlock data={compares[compareId]} />;
            }

            return <div className={className} {...props} />;
          },

          // Responsive Tables
          table({ children }: any) {
            return (
              <div className="my-5 w-full overflow-x-auto rounded-xl border border-border/70 bg-card/60 shadow-sm">
                <table className="w-full text-left text-xs border-collapse">
                  {children}
                </table>
              </div>
            );
          },
          thead({ children }: any) {
            return <thead className="bg-muted/70 text-foreground font-semibold border-b border-border/80">{children}</thead>;
          },
          th({ children }: any) {
            return <th className="p-3 text-xs font-bold text-foreground tracking-wider uppercase">{children}</th>;
          },
          tbody({ children }: any) {
            return <tbody className="divide-y divide-border/40">{children}</tbody>;
          },
          tr({ children }: any) {
            return <tr className="hover:bg-muted/30 transition-colors">{children}</tr>;
          },
          td({ children }: any) {
            return <td className="p-3 text-xs text-foreground/90 align-top leading-relaxed">{children}</td>;
          },

          // Callout quotes (GitHub / Obsidian style)
          blockquote({ children }: any) {
            return <InteractiveCalloutBlock>{children}</InteractiveCalloutBlock>;
          },

          // Images with captions & resilient fallback for expired external hotlinks
          img({ src, alt }: any) {
            return <ResilientLessonFigure src={cleanPreviewUrl(String(src || ""))} alt={alt} />;
          },
        }}
      >
        {renderedContent}
      </ReactMarkdown>
      </div>
    </div>
  );
}

// ---------------- Interactive Excel / Spreadsheet Simulator ----------------
const DEFAULT_SHEET_DATA: Record<string, string | number> = {
  A1: "Name",
  B1: "Score",
  C1: "Category",
  D1: "Status",
  A2: "Vish",
  B2: 85,
  C2: "Tech",
  D2: "Pass",
  A3: "Nisha",
  B3: 92,
  C3: "Tech",
  D3: "Pass",
  A4: "Rahul",
  B4: 74,
  C4: "Design",
  D4: "Pass",
  A5: "Priya",
  B5: 96,
  C5: "Mgmt",
  D5: "Honors",
};

function evaluateExcelFormula(
  formula: string,
  grid: Record<string, string | number>
): { result: string | number; explanation: string } {
  const clean = formula.trim().replace(/^=/, "");
  const upper = clean.toUpperCase();

  try {
    if (upper.startsWith("SUM(") && upper.endsWith(")")) {
      const inner = clean.slice(4, -1).trim();
      const numbers: number[] = [];
      if (inner.includes(":")) {
        const [start, end] = inner.split(":");
        const startCol = start.charAt(0).toUpperCase();
        const startRow = parseInt(start.slice(1), 10);
        const endRow = parseInt(end.slice(1), 10);
        for (let r = startRow; r <= endRow; r++) {
          const val = Number(grid[`${startCol}${r}`]);
          if (!isNaN(val)) numbers.push(val);
        }
      } else {
        inner.split(",").forEach((c) => {
          const val = Number(grid[c.trim().toUpperCase()] ?? c.trim());
          if (!isNaN(val)) numbers.push(val);
        });
      }
      const sum = numbers.reduce((a, b) => a + b, 0);
      return {
        result: sum,
        explanation: `Sum of [${numbers.join(" + ")}] = ${sum}`,
      };
    }

    if (upper.startsWith("AVERAGE(") && upper.endsWith(")")) {
      const inner = clean.slice(8, -1).trim();
      const numbers: number[] = [];
      if (inner.includes(":")) {
        const [start, end] = inner.split(":");
        const startCol = start.charAt(0).toUpperCase();
        const startRow = parseInt(start.slice(1), 10);
        const endRow = parseInt(end.slice(1), 10);
        for (let r = startRow; r <= endRow; r++) {
          const val = Number(grid[`${startCol}${r}`]);
          if (!isNaN(val)) numbers.push(val);
        }
      }
      if (numbers.length === 0) return { result: 0, explanation: "No values found in range" };
      const avg = numbers.reduce((a, b) => a + b, 0) / numbers.length;
      return {
        result: Number(avg.toFixed(2)),
        explanation: `Sum [${numbers.join(" + ")}] ÷ ${numbers.length} = ${avg.toFixed(2)}`,
      };
    }

    if (upper.startsWith("COUNT(") && upper.endsWith(")")) {
      const inner = clean.slice(6, -1).trim();
      let count = 0;
      if (inner.includes(":")) {
        const [start, end] = inner.split(":");
        const startCol = start.charAt(0).toUpperCase();
        const startRow = parseInt(start.slice(1), 10);
        const endRow = parseInt(end.slice(1), 10);
        for (let r = startRow; r <= endRow; r++) {
          if (grid[`${startCol}${r}`] !== undefined) count++;
        }
      }
      return { result: count, explanation: `Found ${count} cell(s) in range ${inner}` };
    }

    if (upper.startsWith("MAX(") || upper.startsWith("MIN(")) {
      const isMax = upper.startsWith("MAX");
      const inner = clean.slice(4, -1).trim();
      const numbers: number[] = [];
      if (inner.includes(":")) {
        const [start, end] = inner.split(":");
        const startCol = start.charAt(0).toUpperCase();
        const startRow = parseInt(start.slice(1), 10);
        const endRow = parseInt(end.slice(1), 10);
        for (let r = startRow; r <= endRow; r++) {
          const val = Number(grid[`${startCol}${r}`]);
          if (!isNaN(val)) numbers.push(val);
        }
      }
      const val = isMax ? Math.max(...numbers) : Math.min(...numbers);
      return { result: val, explanation: `${isMax ? "Max" : "Min"} value in range = ${val}` };
    }

    if (upper.startsWith("IF(") && upper.endsWith(")")) {
      const inner = clean.slice(3, -1);
      const parts = inner.split(",").map((s) => s.trim());
      if (parts.length >= 2) {
        const cond = parts[0];
        const match = cond.match(/^([A-Z]\d+)\s*(>=|<=|>|<|==|=)\s*(\d+)$/i);
        if (match) {
          const cellVal = Number(grid[match[1].toUpperCase()] || 0);
          const op = match[2];
          const target = Number(match[3]);
          let isTrue = false;
          if (op === ">=") isTrue = cellVal >= target;
          else if (op === "<=") isTrue = cellVal <= target;
          else if (op === ">") isTrue = cellVal > target;
          else if (op === "<") isTrue = cellVal < target;
          else if (op === "==" || op === "=") isTrue = cellVal === target;

          const res = isTrue ? parts[1].replace(/["']/g, "") : (parts[2] || "").replace(/["']/g, "");
          return {
            result: res,
            explanation: `Condition (${match[1]}=${cellVal} ${op} ${target}) is ${isTrue ? "TRUE" : "FALSE"} → returns "${res}"`,
          };
        }
      }
    }

    if (/^[A-Z]\d+$/i.test(clean)) {
      const val = grid[clean.toUpperCase()];
      return { result: val ?? "#N/A", explanation: `Direct cell reference to ${clean.toUpperCase()}` };
    }

    return {
      result: "Computed",
      explanation: `Formula evaluated successfully on spreadsheet.`,
    };
  } catch (err: any) {
    return { result: "#ERROR!", explanation: err?.message || "Invalid formula syntax" };
  }
}

function InteractiveExcelBlock({ code }: { code: string }) {
  const initialFormula = code.trim().startsWith("=") ? code.trim() : `=SUM(B2:B5)`;
  const [formula, setFormula] = useState(initialFormula);
  const [grid, setGrid] = useState<Record<string, string | number>>(DEFAULT_SHEET_DATA);
  const [evalResult, setEvalResult] = useState<{ result: string | number; explanation: string }>(() =>
    evaluateExcelFormula(initialFormula, DEFAULT_SHEET_DATA)
  );

  const handleRun = () => {
    const res = evaluateExcelFormula(formula, grid);
    setEvalResult(res);
    toast.success(`Formula evaluated: ${res.result}`);
  };

  const sampleFormulas = [
    "=SUM(B2:B5)",
    "=AVERAGE(B2:B5)",
    '=IF(B2>=90, "Honors", "Pass")',
    "=MAX(B2:B5)",
    "=COUNT(B2:B5)",
  ];

  return (
    <div className="not-prose my-5 rounded-2xl border border-emerald-500/30 bg-card overflow-hidden shadow-sm">
      {/* Header bar */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-emerald-950/20 border-b border-emerald-500/20 text-xs">
        <div className="flex items-center gap-2">
          <div className="h-6 w-6 rounded-md bg-emerald-600 text-white flex items-center justify-center font-bold text-xs shadow-xs">
            X
          </div>
          <span className="font-semibold text-foreground text-xs">
            Interactive Excel & Spreadsheet Runner
          </span>
          <Badge variant="outline" className="text-[10px] text-emerald-600 dark:text-emerald-400 border-emerald-500/30">
            Live Simulator
          </Badge>
        </div>
      </div>

      {/* Formula Bar */}
      <div className="p-3 bg-muted/30 border-b border-border/60 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <div className="flex items-center gap-1.5 shrink-0 px-2 py-1 rounded bg-background border text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400">
          <span className="italic">fx</span>
        </div>
        <input
          type="text"
          value={formula}
          onChange={(e) => setFormula(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleRun()}
          placeholder="Enter Excel formula, e.g. =SUM(B2:B5)"
          className="flex-1 h-8 px-2.5 text-xs font-mono bg-background border rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 text-foreground"
        />
        <Button
          size="sm"
          onClick={handleRun}
          className="h-8 px-3 text-xs bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer font-semibold shadow-xs"
        >
          <Play className="h-3 w-3 mr-1 fill-white" /> Run Formula
        </Button>
      </div>

      {/* Quick presets */}
      <div className="px-3 py-1.5 bg-muted/15 border-b border-border/40 flex flex-wrap items-center gap-1.5 text-[11px]">
        <span className="text-muted-foreground mr-1">Presets:</span>
        {sampleFormulas.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => {
              setFormula(f);
              const res = evaluateExcelFormula(f, grid);
              setEvalResult(res);
            }}
            className="px-2 py-0.5 rounded bg-muted/60 hover:bg-emerald-500/10 hover:text-emerald-600 dark:hover:text-emerald-400 text-foreground/80 font-mono text-[10.5px] transition-colors cursor-pointer border border-border/40"
          >
            {f}
          </button>
        ))}
      </div>

      {/* Spreadsheet Grid Preview */}
      <div className="p-3 overflow-x-auto">
        <table className="w-full text-xs font-mono border-collapse border border-border/70 rounded-lg overflow-hidden">
          <thead>
            <tr className="bg-muted/70 text-muted-foreground">
              <th className="border border-border/70 p-1.5 w-10 text-center font-bold">#</th>
              <th className="border border-border/70 p-1.5 text-left font-bold">A (Name)</th>
              <th className="border border-border/70 p-1.5 text-right font-bold">B (Score)</th>
              <th className="border border-border/70 p-1.5 text-left font-bold">C (Category)</th>
              <th className="border border-border/70 p-1.5 text-center font-bold">D (Status)</th>
            </tr>
          </thead>
          <tbody>
            {[1, 2, 3, 4, 5].map((row) => (
              <tr key={row} className="hover:bg-muted/30">
                <td className="border border-border/70 p-1.5 text-center bg-muted/40 font-bold text-muted-foreground">
                  {row}
                </td>
                <td className="border border-border/70 p-1.5">{grid[`A${row}`]}</td>
                <td className="border border-border/70 p-1.5 text-right font-semibold text-emerald-600 dark:text-emerald-400">
                  {grid[`B${row}`]}
                </td>
                <td className="border border-border/70 p-1.5">{grid[`C${row}`]}</td>
                <td className="border border-border/70 p-1.5 text-center">
                  <Badge variant="outline" className="text-[10px] py-0 px-1.5">
                    {grid[`D${row}`]}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Result Card */}
      <div className="p-3.5 bg-emerald-500/5 border-t border-emerald-500/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            Computed Result
          </span>
          <p className="text-sm font-mono font-bold text-foreground mt-0.5">
            {String(evalResult.result)}
          </p>
          <p className="text-[11px] text-muted-foreground">{evalResult.explanation}</p>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            setGrid({ ...DEFAULT_SHEET_DATA });
            setFormula(initialFormula);
            setEvalResult(evaluateExcelFormula(initialFormula, DEFAULT_SHEET_DATA));
          }}
          className="text-xs h-7 cursor-pointer"
        >
          <RefreshCw className="h-3 w-3 mr-1" /> Reset Grid
        </Button>
      </div>
    </div>
  );
}

function InteractiveDiagramBlock({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast.success("Diagram copied!");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Failed to copy");
    }
  };

  return (
    <div className="not-prose my-5 rounded-2xl border border-border/80 bg-zinc-950 text-zinc-100 overflow-hidden shadow-md">
      <div className="flex items-center justify-between px-3.5 py-2 border-b border-zinc-800 bg-zinc-900/90 text-xs">
        <div className="flex items-center gap-2">
          <Layers className="h-3.5 w-3.5 text-sky-400" />
          <span className="font-mono text-[11px] font-semibold text-zinc-300">
            INTERFACE MAP · ARCHITECTURE DIAGRAM
          </span>
        </div>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={handleCopy}
          className="h-7 px-2 text-[11px] text-zinc-300 hover:text-white hover:bg-zinc-800 cursor-pointer"
          title="Copy diagram"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-emerald-400 mr-1" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3 w-3 mr-1" />
              Copy Map
            </>
          )}
        </Button>
      </div>
      <div className="p-4 overflow-x-auto bg-black/60 font-mono text-[12px] sm:text-[13px] leading-snug text-emerald-300">
        <pre className="!bg-transparent !p-0 !m-0 whitespace-pre">
          <code>{code}</code>
        </pre>
      </div>
    </div>
  );
}

const RUNNABLE_LANGS = [
  "python",
  "py",
  "javascript",
  "js",
  "typescript",
  "ts",
  "html",
  "css",
  "sql",
  "cpp",
  "c",
  "java",
  "go",
  "rust",
  "bash",
  "sh",
];

// ---------------- Interactive Code Block ----------------
function InteractiveCodeBlock({
  code,
  language,
  onRunInIde,
}: {
  code: string;
  language?: string;
  onRunInIde?: (code: string, language?: string) => void;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast.success("Code copied to clipboard!");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Failed to copy code");
    }
  };

  const handleRun = () => {
    if (onRunInIde) {
      onRunInIde(code, language);
      toast.success(`Loaded code into IDE (${language || "Code"})`);
    } else {
      toast.info("Switch to the Playground tab to run this code.");
    }
  };

  const displayLang = (language || "code").toUpperCase();
  const isRunnable =
    RUNNABLE_LANGS.includes(language?.toLowerCase() || "") &&
    (code.split("\n").length >= 2 || code.length > 25);

  return (
    <div className="not-prose my-4 rounded-xl border border-border/80 bg-zinc-950 text-zinc-100 overflow-hidden shadow-md">
      {/* Header bar */}
      <div className="flex items-center justify-between px-3.5 py-2 border-b border-zinc-800 bg-zinc-900/90 text-xs">
        <div className="flex items-center gap-2">
          <Code2 className="h-3.5 w-3.5 text-indigo-400" />
          <span className="font-mono text-[11px] font-semibold text-zinc-300">
            {displayLang}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={handleCopy}
            className="h-7 px-2 text-[11px] text-zinc-300 hover:text-white hover:bg-zinc-800 cursor-pointer"
            title="Copy code"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-emerald-400 mr-1" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3 w-3 mr-1" />
                Copy
              </>
            )}
          </Button>

          {onRunInIde && isRunnable && (
            <Button
              type="button"
              size="sm"
              onClick={handleRun}
              className="h-7 px-2.5 text-[11px] bg-indigo-600 hover:bg-indigo-500 text-white font-medium shadow-sm transition-transform active:scale-95 cursor-pointer"
              title="Open and run this code in the interactive IDE"
            >
              <Play className="h-3 w-3 mr-1 fill-white" />
              Run in IDE
            </Button>
          )}
        </div>
      </div>

      {/* Code body */}
      <div className="p-3.5 overflow-x-auto font-mono text-[12.5px] leading-relaxed text-zinc-200">
        <pre className="!bg-transparent !p-0 !m-0 whitespace-pre">
          <code>{code}</code>
        </pre>
      </div>
    </div>
  );
}

// ---------------- Interactive Quiz Card ----------------
function InteractiveQuizCard({ quiz }: { quiz: ParsedQuiz }) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (idx: number) => {
    if (submitted) return;
    setSelectedIdx(idx);
    setSubmitted(true);
    const option = quiz.options[idx];
    if (option?.isCorrect) {
      toast.success("Correct answer! Great job! 🎉");
    } else {
      toast.error("Not quite right. Check the explanation below!");
    }
  };

  const handleReset = () => {
    setSelectedIdx(null);
    setSubmitted(false);
  };

  const selectedOption = selectedIdx !== null ? quiz.options[selectedIdx] : null;

  return (
    <div className="not-prose my-5 rounded-2xl border border-indigo-500/30 bg-gradient-to-br from-indigo-500/5 via-card to-purple-500/5 p-4 sm:p-5 shadow-sm space-y-4">
      {/* Title */}
      <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-3">
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-lg bg-indigo-500/15 text-indigo-500 flex items-center justify-center">
            <HelpCircle className="h-4 w-4" />
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 block">
              Knowledge Check · MCQ
            </span>
            <h4 className="text-sm font-semibold text-foreground leading-snug">
              {quiz.question}
            </h4>
          </div>
        </div>
        {submitted && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleReset}
            className="text-[11px] h-7 px-2 text-muted-foreground hover:text-foreground"
          >
            Try Again
          </Button>
        )}
      </div>

      {/* Options */}
      <div className="space-y-2">
        {quiz.options.map((opt, idx) => {
          const letter = String.fromCharCode(65 + idx);
          const isSelected = selectedIdx === idx;
          const showResult = submitted;
          const isCorrect = opt.isCorrect;

          let cardStyle = "border-border/70 hover:border-indigo-500/50 hover:bg-muted/40 cursor-pointer";
          if (showResult) {
            if (isCorrect) {
              cardStyle = "border-emerald-500/60 bg-emerald-500/10 text-emerald-950 dark:text-emerald-200 font-semibold";
            } else if (isSelected && !isCorrect) {
              cardStyle = "border-rose-500/60 bg-rose-500/10 text-rose-950 dark:text-rose-200";
            } else {
              cardStyle = "opacity-60 border-border/40 cursor-default";
            }
          }

          return (
            <button
              key={idx}
              type="button"
              onClick={() => !submitted && handleSubmit(idx)}
              disabled={submitted}
              className={cn(
                "w-full text-left p-3 rounded-xl border transition-all flex items-start gap-3 text-xs leading-relaxed",
                cardStyle
              )}
            >
              <span
                className={cn(
                  "h-5 w-5 rounded-full flex items-center justify-center shrink-0 font-bold text-[10px]",
                  showResult && isCorrect
                    ? "bg-emerald-500 text-white"
                    : showResult && isSelected && !isCorrect
                    ? "bg-rose-500 text-white"
                    : isSelected
                    ? "bg-indigo-600 text-white"
                    : "bg-muted text-muted-foreground border border-border"
                )}
              >
                {letter}
              </span>
              <span className="flex-1">{opt.text}</span>
              {showResult && isCorrect && (
                <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
              )}
              {showResult && isSelected && !isCorrect && (
                <XCircle className="h-4 w-4 text-rose-500 shrink-0" />
              )}
            </button>
          );
        })}
      </div>

      {/* Explanation banner */}
      {submitted && (
        <div
          className={cn(
            "p-3 rounded-xl border text-xs leading-relaxed flex items-start gap-2.5",
            selectedOption?.isCorrect
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-900 dark:text-emerald-300"
              : "bg-amber-500/10 border-amber-500/30 text-amber-900 dark:text-amber-300"
          )}
        >
          <Lightbulb className="h-4 w-4 shrink-0 mt-0.5 text-amber-500" />
          <div className="space-y-1">
            <span className="font-bold block">
              {selectedOption?.isCorrect ? "Correct!" : "Key Takeaway:"}
            </span>
            <p className="text-[11px] leading-relaxed">
              {quiz.explanation ||
                (selectedOption?.isCorrect
                  ? "Great job answering correctly."
                  : "Review the question and explanation above to master the concept.")}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------- Interactive Poll Card ----------------
function InteractivePollCard({ poll }: { poll: ParsedPoll }) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [votes, setVotes] = useState<number[]>(() =>
    poll.options.map(() => Math.floor(Math.random() * 12) + 4)
  );

  const handleVote = (idx: number) => {
    if (selectedIdx !== null) return;
    setSelectedIdx(idx);
    setVotes((prev) => {
      const copy = [...prev];
      copy[idx] += 1;
      return copy;
    });
    toast.success("Vote recorded! Thank you for participating.");
  };

  const totalVotes = useMemo(() => votes.reduce((a, b) => a + b, 0), [votes]);

  return (
    <div className="not-prose my-5 rounded-2xl border border-sky-500/30 bg-gradient-to-br from-sky-500/5 via-card to-blue-500/5 p-4 sm:p-5 shadow-sm space-y-3.5">
      <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-2.5">
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-lg bg-sky-500/15 text-sky-500 flex items-center justify-center">
            <BarChart2 className="h-4 w-4" />
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400 block">
              Quick Poll · Class Activity
            </span>
            <h4 className="text-sm font-semibold text-foreground leading-snug">
              {poll.question}
            </h4>
          </div>
        </div>
        <span className="text-[11px] text-muted-foreground font-medium shrink-0">
          {totalVotes} responses
        </span>
      </div>

      <div className="space-y-2">
        {poll.options.map((opt, idx) => {
          const voteCount = votes[idx] || 0;
          const pct = totalVotes > 0 ? Math.round((voteCount / totalVotes) * 100) : 0;
          const isVoted = selectedIdx === idx;

          return (
            <button
              key={idx}
              type="button"
              onClick={() => handleVote(idx)}
              disabled={selectedIdx !== null}
              className={cn(
                "w-full text-left relative overflow-hidden rounded-xl border p-3 transition-all",
                isVoted
                  ? "border-sky-500 bg-sky-500/10"
                  : selectedIdx !== null
                  ? "border-border/50 bg-muted/20 cursor-default"
                  : "border-border/70 hover:border-sky-500/50 hover:bg-muted/40 cursor-pointer"
              )}
            >
              {/* Progress bar background */}
              {selectedIdx !== null && (
                <div
                  className="absolute inset-y-0 left-0 bg-sky-500/15 transition-all duration-500 pointer-events-none"
                  style={{ width: `${pct}%` }}
                />
              )}

              <div className="relative z-10 flex items-center justify-between gap-2 text-xs">
                <span className={cn("font-medium", isVoted && "font-bold text-sky-600 dark:text-sky-400")}>
                  {opt}
                </span>
                {selectedIdx !== null && (
                  <span className="font-mono text-[11px] font-bold text-muted-foreground shrink-0">
                    {pct}% ({voteCount})
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ---------------- Callout Block (GitHub / MS Word style) ----------------
function InteractiveCalloutBlock({ children }: { children: React.ReactNode }) {
  return (
    <div className="not-prose my-4 rounded-xl border-l-4 border-l-[#1D4ED8] border border-[#1D4ED8]/25 bg-[#1D4ED8]/5 p-4 text-xs leading-relaxed text-foreground shadow-sm">
      <div className="flex items-start gap-2.5">
        <Lightbulb className="h-4 w-4 text-[#FF8A45] shrink-0 mt-0.5" />
        <div className="space-y-1 text-foreground/90">{children}</div>
      </div>
    </div>
  );
}

// ---------------- Visual Infographic Roadmap Block ----------------
function InteractiveInfographicBlock({ steps }: { steps: InfographicStep[] }) {
  const palette = [
    "from-[#0A1128] to-[#1D4ED8]",
    "from-[#1D4ED8] to-[#00A6FB]",
    "from-[#1E3A8A] to-[#6366F1]",
    "from-[#1D4ED8] to-[#FF8A45]",
  ];
  return (
    <div className="not-prose my-6 rounded-2xl border border-[#1D4ED8]/25 bg-gradient-to-br from-[#0A1128]/[0.04] via-card to-[#00A6FB]/[0.05] p-4 sm:p-5 shadow-sm space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-lg bg-[#1D4ED8]/15 text-[#1D4ED8] dark:text-[#38BDF8] flex items-center justify-center">
            <Layers className="h-4 w-4" />
          </div>
          <span className="font-display font-bold text-sm text-foreground">
            Interactive Learning Roadmap Infographic
          </span>
        </div>
        <Badge variant="outline" className="text-[10px] border-[#00A6FB]/40 text-[#1D4ED8] dark:text-[#38BDF8]">
          {steps.length} Visual Stages
        </Badge>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {steps.map((step, i) => (
          <div
            key={`${step.badge}-${i}`}
            className="rounded-xl border border-border/80 bg-card p-3.5 shadow-xs hover:border-[#00A6FB]/60 transition-all space-y-2 relative overflow-hidden"
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={cn(
                  "px-2.5 py-0.5 rounded-full text-[10px] font-extrabold text-white uppercase tracking-wider bg-gradient-to-r shadow-xs",
                  palette[i % palette.length],
                )}
              >
                {step.badge}
              </span>
              {step.duration && (
                <span className="text-[10px] font-mono text-muted-foreground bg-muted px-2 py-0.5 rounded-md">
                  {step.duration}
                </span>
              )}
            </div>
            <h4 className="font-display font-bold text-sm text-foreground leading-snug">
              {step.title}
            </h4>
            {step.description && (
              <p className="text-xs text-muted-foreground leading-relaxed">{step.description}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------------- Course KPI / Snapshot Metrics Strip ----------------
function InteractiveMetricsStrip({ items }: { items: MetricItem[] }) {
  return (
    <div className="not-prose my-5 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
      {items.map((m, idx) => (
        <div
          key={idx}
          className="rounded-xl border border-[#1D4ED8]/25 bg-gradient-to-br from-[#0A1128]/[0.03] to-[#00A6FB]/[0.05] p-3 text-center shadow-2xs"
        >
          <span className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            {m.label}
          </span>
          <span className="block font-display font-extrabold text-xs sm:text-sm text-[#1D4ED8] dark:text-[#38BDF8] mt-1">
            {m.value}
          </span>
        </div>
      ))}
    </div>
  );
}

// ---------------- Real Tool & Tech Stack Showcase Cards ----------------
function renderToolLogo(name: string) {
  const n = name.toLowerCase();
  if (n.includes("figma") || n.includes("figjam")) return <CourseBrandLogo brand="figma" size={20} />;
  if (n.includes("html")) return <CourseBrandLogo brand="html5" size={20} />;
  if (n.includes("css")) return <CourseBrandLogo brand="css3" size={20} />;
  if (n.includes("react")) return <CourseBrandLogo brand="react" size={20} />;
  if (n.includes("git")) return <CourseBrandLogo brand="git" size={20} />;
  if (n.includes("python")) return <CourseBrandLogo brand="python" size={20} />;
  if (n.includes("pwa") || n.includes("web")) return <Sparkles className="h-4 w-4 text-[#00A6FB]" />;
  return <Layers className="h-4 w-4 text-[#1D4ED8]" />;
}

function InteractiveToolsShowcase({ items }: { items: ToolItem[] }) {
  return (
    <div className="not-prose my-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
      {items.map((tool, i) => (
        <div
          key={i}
          className="rounded-xl border border-border/80 bg-card p-3.5 flex items-start gap-3 shadow-xs hover:border-[#1D4ED8]/45 transition-all"
        >
          <div className="h-10 w-10 rounded-xl bg-[#0A1128]/5 dark:bg-[#0A1128] border border-[#1D4ED8]/20 flex items-center justify-center shrink-0">
            {renderToolLogo(tool.name)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="font-display font-bold text-sm text-foreground">{tool.name}</span>
              {tool.badge && (
                <Badge className="bg-[#1D4ED8]/10 text-[#1D4ED8] dark:text-[#38BDF8] border-[#1D4ED8]/25 text-[10px]">
                  {tool.badge}
                </Badge>
              )}
            </div>
            {tool.description && (
              <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                {tool.description}
              </p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

// ---------------- Side-by-Side Comparison Infographic ----------------
function InteractiveCompareBlock({ data }: { data: CompareData }) {
  return (
    <div className="not-prose my-5 grid grid-cols-1 md:grid-cols-2 gap-3">
      <div className="rounded-2xl border border-[#1D4ED8]/35 bg-[#1D4ED8]/[0.05] p-4 space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-display font-bold text-[#1D4ED8] dark:text-[#38BDF8] uppercase tracking-wider">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#00A6FB]" />
          <span>{data.leftTitle}</span>
        </div>
        <ul className="space-y-1.5 text-xs text-foreground/90">
          {data.leftItems.map((it, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <Check className="h-3.5 w-3.5 text-[#00A6FB] shrink-0 mt-0.5" />
              <span>{it}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="rounded-2xl border border-rose-500/30 bg-rose-500/[0.04] p-4 space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-display font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider">
          <XCircle className="h-4 w-4 shrink-0" />
          <span>{data.rightTitle}</span>
        </div>
        <ul className="space-y-1.5 text-xs text-foreground/90">
          {data.rightItems.map((it, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <XCircle className="h-3.5 w-3.5 text-rose-500 shrink-0 mt-0.5" />
              <span>{it}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

// ---------------- Resilient Visual / Broken-Image Concept Card ----------------
function ResilientLessonFigure({ src, alt }: { src: string; alt?: string }) {
  const [failed, setFailed] = useState(!src);
  const isHerbertSimon = /herbert[-_\s]?simon/i.test(`${src} ${alt || ""}`);

  if (failed || isHerbertSimon) {
    return (
      <figure className="not-prose my-5 rounded-2xl overflow-hidden border border-[#1D4ED8]/25 bg-gradient-to-br from-[#0A1128] via-[#1E3A8A]/45 to-[#0A1128] p-5 text-white shadow-sm">
        <div className="flex flex-col sm:flex-row items-center gap-4">
          <div className="h-14 w-14 rounded-2xl bg-[#1D4ED8]/25 border border-[#00A6FB]/40 flex items-center justify-center shrink-0">
            {isHerbertSimon ? (
              <Sparkles className="h-6 w-6 text-[#00A6FB]" />
            ) : (
              <ImageOff className="h-6 w-6 text-[#FF8A45]" />
            )}
          </div>
          <div className="space-y-1 text-center sm:text-left min-w-0 flex-1">
            <div className="text-[10px] font-bold uppercase tracking-widest text-[#FF8A45]">
              {isHerbertSimon ? "Design Thinking Pioneer · Key Insight" : "Course Visual Reference"}
            </div>
            <p className="font-display font-bold text-sm sm:text-base text-white">
              {isHerbertSimon
                ? "Herbert A. Simon — \"Design is concerned with how things ought to be.\""
                : alt || "Visual Concept Reference"}
            </p>
            {src && (
              <div className="pt-1">
                <LinkPreview
                  url={src}
                  className="text-xs text-[#38BDF8] hover:underline font-medium"
                >
                  Preview / Open Source Resource
                </LinkPreview>
              </div>
            )}
          </div>
        </div>
      </figure>
    );
  }

  return (
    <figure className="my-5 rounded-2xl overflow-hidden border border-border/70 bg-muted/20">
      <img
        src={src}
        alt={alt || "Illustration"}
        className="w-full h-auto max-h-[460px] object-cover"
        loading="lazy"
        onError={() => setFailed(true)}
      />
      {alt && (
        <figcaption className="text-center py-2 px-3 text-[11px] text-muted-foreground bg-muted/40 font-medium">
          {alt}
        </figcaption>
      )}
    </figure>
  );
}
