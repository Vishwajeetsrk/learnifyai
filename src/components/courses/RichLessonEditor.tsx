"use client";

import React, { useState, useRef } from "react";
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Highlighter,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  CheckSquare,
  Quote,
  Code2,
  Table,
  Link as LinkIcon,
  Image as ImageIcon,
  Minus,
  HelpCircle,
  BarChart2,
  Lightbulb,
  Eye,
  Edit3,
  Sparkles,
  Play,
  ChevronDown,
  FileSpreadsheet,
  Layers,
  Volume2,
  Square,
  Languages,
  Loader2,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Type,
  Palette,
  Maximize2,
  Minimize2,
  Wand2,
  GitCompare,
  Wrench,
  Gauge,
} from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { translateLessonNotes } from "@/lib/course-builder.functions";
import { polishLessonPresentation } from "@/lib/lesson-polish";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { InteractiveLessonContent } from "./InteractiveLessonContent";
import { cn } from "@/lib/utils";

interface RichLessonEditorProps {
  value: string;
  onChange: (val: string) => void;
  onAiGenerate?: () => void;
  isAiGenerating?: boolean;
  lessonTitle?: string;
  courseTitle?: string;
}

const LESSON_TRANSLATION_LANGUAGES = [
  { code: "English", bcp47: "en-IN", label: "English" },
  { code: "Hindi", bcp47: "hi-IN", label: "हिन्दी (Hindi)" },
  { code: "Hinglish", bcp47: "en-IN", label: "Hinglish" },
  { code: "Bengali", bcp47: "bn-IN", label: "বাংলা (Bengali)" },
  { code: "Tamil", bcp47: "ta-IN", label: "தமிழ் (Tamil)" },
  { code: "Telugu", bcp47: "te-IN", label: "తెలుగు (Telugu)" },
  { code: "Marathi", bcp47: "mr-IN", label: "मराठी (Marathi)" },
  { code: "Spanish", bcp47: "es-ES", label: "Español (Spanish)" },
];

const FONT_FAMILIES = [
  { label: "DM Sans (Clean)", value: "'DM Sans', sans-serif" },
  { label: "Space Grotesk (Display)", value: "'Space Grotesk', sans-serif" },
  { label: "Georgia (Serif Editorial)", value: "Georgia, serif" },
  { label: "JetBrains Mono (Code)", value: "'JetBrains Mono', monospace" },
];

const FONT_SIZES = [
  { label: "Small (12px)", value: "12px" },
  { label: "Normal (14px)", value: "14px" },
  { label: "Lead (17px)", value: "17px" },
  { label: "Title (21px)", value: "21px" },
  { label: "Display (26px)", value: "26px" },
];

const UNORDERED_STYLES = [
  { id: "disc", label: "Solid Disc (•)" },
  { id: "circle", label: "Hollow Circle (○)" },
  { id: "square", label: "Modern Square (▪)" },
  { id: "check", label: "Checkmarks (✔)" },
  { id: "arrow", label: "Arrows (➔)" },
  { id: "star", label: "Highlights (★)" },
] as const;

const ORDERED_STYLES = [
  { id: "decimal", label: "Numbers (1, 2, 3)" },
  { id: "lower-alpha", label: "Lower Letters (a, b, c)" },
  { id: "upper-alpha", label: "Upper Letters (A, B, C)" },
  { id: "lower-roman", label: "Roman Lower (i, ii, iii)" },
  { id: "upper-roman", label: "Roman Upper (I, II, III)" },
  { id: "leading-zero", label: "Zero Padded (01, 02)" },
] as const;

const COLOR_SWATCHES = [
  { hex: "#0A1128", label: "Midnight Navy" },
  { hex: "#1D4ED8", label: "Electric Blue" },
  { hex: "#00A6FB", label: "Learnify Cyan" },
  { hex: "#FF8A45", label: "Coral Accent" },
  { hex: "#10B981", label: "Emerald" },
  { hex: "#E11D48", label: "Crimson" },
];

export function RichLessonEditor({
  value,
  onChange,
  onAiGenerate,
  isAiGenerating = false,
  lessonTitle,
  courseTitle,
}: RichLessonEditorProps) {
  const [activeTab, setActiveTab] = useState<"edit" | "split" | "preview">("edit");
  const [expanded, setExpanded] = useState(false);
  const [targetLang, setTargetLang] = useState<string>("Hindi");
  const [translating, setTranslating] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [openMenu, setOpenMenu] = useState<"ul" | "ol" | "font" | "size" | "color" | "infographic" | null>(null);
  const translateFn = useServerFn(translateLessonNotes);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const wordCount = value.trim() ? value.trim().split(/\s+/).length : 0;
  const readMins = Math.max(1, Math.round(wordCount / 180));

  const toggleVoicePreview = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      return toast.error("Speech synthesis is not supported in this browser.");
    }
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const plainText = value
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/[#>*_`~|-]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 1800);
    if (!plainText) return toast.error("Add lesson notes first to preview audio voice.");
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(plainText);
    const langMeta = LESSON_TRANSLATION_LANGUAGES.find((l) => l.code === targetLang);
    utter.lang = langMeta?.bcp47 || "en-IN";
    utter.rate = 1;
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  const handleTranslate = async () => {
    if (!value.trim() || value.trim().length < 5) {
      return toast.error("Write or generate lesson notes before translating.");
    }
    setTranslating(true);
    try {
      const res = await translateFn({
        data: { content: value, targetLanguage: targetLang, lessonTitle },
      });
      if (res?.translated) {
        onChange(res.translated);
        toast.success(`Lesson notes translated to ${targetLang}!`);
      }
    } catch (e: any) {
      toast.error(e?.message || "Translation failed");
    } finally {
      setTranslating(false);
    }
  };

  const insertText = (prefix: string, suffix: string = "", defaultText: string = "") => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = value.substring(start, end) || defaultText;
    const replacement = `${prefix}${selected}${suffix}`;

    const updated = value.substring(0, start) + replacement + value.substring(end);
    onChange(updated);
    setOpenMenu(null);

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(
        start + prefix.length,
        start + prefix.length + selected.length,
      );
    }, 10);
  };

  const insertSnippet = (snippet: string) => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const before = value.substring(0, start);
    const after = value.substring(end);

    const prefix = before.endsWith("\n\n") ? "" : before.endsWith("\n") ? "\n" : "\n\n";
    const suffix = after.startsWith("\n\n") ? "" : after.startsWith("\n") ? "\n" : "\n\n";

    const updated = before + prefix + snippet + suffix + after;
    onChange(updated);
    setOpenMenu(null);

    setTimeout(() => {
      textarea.focus();
    }, 10);
  };

  const insertStyledList = (tag: "ul" | "ol", styleType: string) => {
    const textarea = textareaRef.current;
    const selectedRaw = textarea
      ? value.substring(textarea.selectionStart, textarea.selectionEnd).trim()
      : "";
    const lines = selectedRaw
      ? selectedRaw
          .split(/\r?\n/)
          .map((l) => l.replace(/^([-*•➔✔★]|\d+[.)])\s*/, "").trim())
          .filter(Boolean)
      : ["First key point", "Second key point", "Third key point"];

    const htmlItems = lines.map((line) => `  <li>${line}</li>`).join("\n");
    const block = `<${tag} data-list-style="${styleType}">\n${htmlItems}\n</${tag}>`;

    if (textarea && selectedRaw) {
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const updated = value.substring(0, start) + block + value.substring(end);
      onChange(updated);
      setOpenMenu(null);
      return;
    }
    insertSnippet(block);
  };

  const handleVisualPolish = () => {
    const polished = polishLessonPresentation(value, lessonTitle, courseTitle);
    onChange(polished);
    setActiveTab("split");
    toast.success("Lesson polished with infographics, icons & structured lists!");
  };

  return (
    <div
      className={cn(
        "rounded-xl border border-[#DBEAFE] dark:border-border/80 bg-card overflow-hidden shadow-sm space-y-0 transition-all",
        expanded && "fixed inset-3 sm:inset-6 z-[70] flex flex-col shadow-2xl border-2 border-[#1D4ED8]",
      )}
    >
      {/* Mode Switcher + Layout + AI Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 border-b border-border/60 bg-gradient-to-r from-[#0A1128]/[0.03] via-muted/30 to-[#00A6FB]/[0.04]">
        <div className="flex items-center gap-1 flex-wrap">
          <Button
            type="button"
            size="sm"
            variant={activeTab === "edit" ? "default" : "ghost"}
            onClick={() => setActiveTab("edit")}
            className={cn(
              "h-7 text-xs px-2.5 font-medium cursor-pointer",
              activeTab === "edit" && "bg-[#1D4ED8] hover:bg-[#1E40AF] text-white",
            )}
          >
            <Edit3 className="h-3.5 w-3.5 mr-1" /> Doc Editor
          </Button>
          <Button
            type="button"
            size="sm"
            variant={activeTab === "split" ? "default" : "ghost"}
            onClick={() => setActiveTab("split")}
            className={cn(
              "hidden md:inline-flex h-7 text-xs px-2.5 font-medium cursor-pointer",
              activeTab === "split" && "bg-[#1D4ED8] hover:bg-[#1E40AF] text-white",
            )}
          >
            <Layers className="h-3.5 w-3.5 mr-1" /> Split Canvas
          </Button>
          <Button
            type="button"
            size="sm"
            variant={activeTab === "preview" ? "default" : "ghost"}
            onClick={() => setActiveTab("preview")}
            className={cn(
              "h-7 text-xs px-2.5 font-medium cursor-pointer",
              activeTab === "preview" && "bg-[#1D4ED8] hover:bg-[#1E40AF] text-white",
            )}
          >
            <Eye className="h-3.5 w-3.5 mr-1" /> Live Preview
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => setExpanded((e) => !e)}
            className="h-7 text-xs px-2 font-medium cursor-pointer text-muted-foreground hover:text-foreground"
            title={expanded ? "Exit Fullscreen" : "Expand Workspace"}
          >
            {expanded ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </Button>
          <Badge variant="outline" className="text-[10px] font-mono hidden sm:inline-flex ml-1">
            {wordCount} words · {readMins} min read
          </Badge>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {/* Voice Sound Test + Language Translation */}
          <div className="flex items-center gap-1 rounded-lg border bg-background/90 px-1.5 py-0.5">
            <Languages className="h-3.5 w-3.5 text-[#1D4ED8] shrink-0" />
            <select
              value={targetLang}
              onChange={(e) => setTargetLang(e.target.value)}
              aria-label="Lesson language"
              className="h-6 bg-transparent text-[11px] font-medium focus:outline-none cursor-pointer"
            >
              {LESSON_TRANSLATION_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={translating || !value.trim()}
              onClick={handleTranslate}
              className="h-6 px-2 text-[10px] font-semibold text-[#1D4ED8] hover:bg-[#1D4ED8]/10"
              title="Translate lesson notes using AI"
            >
              {translating ? <Loader2 className="h-3 w-3 animate-spin" /> : "Translate"}
            </Button>
          </div>

          <Button
            type="button"
            size="sm"
            variant={speaking ? "destructive" : "outline"}
            onClick={toggleVoicePreview}
            className="h-7 text-[11px] px-2.5 gap-1 cursor-pointer"
            title="Listen to lesson narration voice check"
          >
            {speaking ? <Square className="h-3 w-3 fill-current" /> : <Volume2 className="h-3.5 w-3.5 text-[#FF8A45]" />}
            {speaking ? "Stop Voice" : "Listen"}
          </Button>

          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleVisualPolish}
            className="h-7 text-[11px] px-2.5 gap-1 border-[#00A6FB]/40 text-[#1D4ED8] dark:text-[#38BDF8] hover:bg-[#00A6FB]/10 font-semibold cursor-pointer"
            title="Automatically structure lesson with visual infographics, icons & checklists"
          >
            <Wand2 className="h-3.5 w-3.5 text-[#00A6FB]" />
            Polish &amp; Infographics
          </Button>

          {onAiGenerate && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onAiGenerate}
              disabled={isAiGenerating}
              className="h-7 text-[11px] px-2.5 bg-[#1D4ED8]/8 hover:bg-[#1D4ED8]/15 border-[#1D4ED8]/30 text-[#1D4ED8] dark:text-[#38BDF8] font-semibold cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5 mr-1 text-[#FF8A45] fill-[#FF8A45]" />
              {isAiGenerating ? "Generating..." : "AI Write Lesson Notes"}
            </Button>
          )}
        </div>
      </div>

      {(activeTab === "edit" || activeTab === "split") && (
        <>
          {/* Upgraded Typography, List Styles & Infographic Toolbar */}
          <div className="flex flex-wrap items-center gap-1.5 p-2 border-b border-border/50 bg-muted/15 text-xs relative">
            {/* Font Family & Size Pickers */}
            <div className="flex items-center gap-1 pr-1.5 border-r border-border/50 relative">
              <div className="relative">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 px-2 text-[11px] gap-1 font-medium cursor-pointer"
                  onClick={() => setOpenMenu(openMenu === "font" ? null : "font")}
                  title="Font Family"
                >
                  <Type className="h-3.5 w-3.5 text-[#1D4ED8]" />
                  <span className="hidden sm:inline">Font</span>
                  <ChevronDown className="h-3 w-3 opacity-60" />
                </Button>
                {openMenu === "font" && (
                  <div className="absolute left-0 top-8 z-30 w-52 rounded-xl border bg-popover p-1.5 shadow-xl space-y-0.5">
                    {FONT_FAMILIES.map((f) => (
                      <button
                        key={f.label}
                        type="button"
                        onClick={() =>
                          insertText(`<span style="font-family: ${f.value}">`, "</span>", "Styled text")
                        }
                        style={{ fontFamily: f.value }}
                        className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-accent text-xs cursor-pointer"
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="relative">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 px-2 text-[11px] gap-1 font-medium cursor-pointer"
                  onClick={() => setOpenMenu(openMenu === "size" ? null : "size")}
                  title="Font Size"
                >
                  <span>Size</span>
                  <ChevronDown className="h-3 w-3 opacity-60" />
                </Button>
                {openMenu === "size" && (
                  <div className="absolute left-0 top-8 z-30 w-40 rounded-xl border bg-popover p-1.5 shadow-xl space-y-0.5">
                    {FONT_SIZES.map((s) => (
                      <button
                        key={s.label}
                        type="button"
                        onClick={() =>
                          insertText(`<span style="font-size: ${s.value}">`, "</span>", "Sized text")
                        }
                        className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-accent text-xs cursor-pointer"
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Color Swatch Picker */}
              <div className="relative">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 cursor-pointer"
                  onClick={() => setOpenMenu(openMenu === "color" ? null : "color")}
                  title="Text Color"
                >
                  <Palette className="h-3.5 w-3.5 text-[#FF8A45]" />
                </Button>
                {openMenu === "color" && (
                  <div className="absolute left-0 top-8 z-30 w-48 rounded-xl border bg-popover p-2 shadow-xl space-y-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
                      Learnify Ink Palette
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {COLOR_SWATCHES.map((sw) => (
                        <button
                          key={sw.hex}
                          type="button"
                          title={sw.label}
                          onClick={() =>
                            insertText(`<span style="color: ${sw.hex}; font-weight: 600">`, "</span>", sw.label)
                          }
                          className="h-6 w-6 rounded-full border border-border shadow-xs hover:scale-110 transition-transform cursor-pointer"
                          style={{ backgroundColor: sw.hex }}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Inline Formatting */}
            <div className="flex items-center gap-0.5 pr-1 border-r border-border/50">
              <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => insertText("**", "**", "bold text")} title="Bold">
                <Bold className="h-3.5 w-3.5" />
              </Button>
              <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => insertText("*", "*", "italic text")} title="Italic">
                <Italic className="h-3.5 w-3.5" />
              </Button>
              <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => insertText("<u>", "</u>", "underlined text")} title="Underline">
                <Underline className="h-3.5 w-3.5" />
              </Button>
              <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => insertText("~~", "~~", "strikethrough text")} title="Strikethrough">
                <Strikethrough className="h-3.5 w-3.5" />
              </Button>
              <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => insertText("<mark>", "</mark>", "highlighted text")} title="Highlight">
                <Highlighter className="h-3.5 w-3.5 text-amber-500" />
              </Button>
              <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => insertText("`", "`", "code")} title="Inline Code">
                <Code2 className="h-3.5 w-3.5" />
              </Button>
            </div>

            {/* Headings & Alignment */}
            <div className="flex items-center gap-0.5 px-1 border-r border-border/50">
              <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => insertText("# ", "", "Main Heading")} title="Heading 1">
                <Heading1 className="h-3.5 w-3.5" />
              </Button>
              <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => insertText("## ", "", "Section Heading")} title="Heading 2">
                <Heading2 className="h-3.5 w-3.5" />
              </Button>
              <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => insertText("### ", "", "Subheading")} title="Heading 3">
                <Heading3 className="h-3.5 w-3.5" />
              </Button>
              <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => insertText('<div style="text-align: left">\n\n', "\n\n</div>", "Left aligned block")} title="Align Left">
                <AlignLeft className="h-3.5 w-3.5" />
              </Button>
              <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => insertText('<div style="text-align: center">\n\n', "\n\n</div>", "Centered text")} title="Align Center">
                <AlignCenter className="h-3.5 w-3.5" />
              </Button>
              <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => insertText('<div style="text-align: right">\n\n', "\n\n</div>", "Right aligned block")} title="Align Right">
                <AlignRight className="h-3.5 w-3.5" />
              </Button>
            </div>

            {/* Styled Unordered & Ordered Lists + Checklists */}
            <div className="flex items-center gap-1 px-1 border-r border-border/50">
              {/* Unordered List Style Picker */}
              <div className="relative">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 px-2 text-[11px] gap-1 cursor-pointer"
                  onClick={() => setOpenMenu(openMenu === "ul" ? null : "ul")}
                  title="Unordered List Styles (Disc, Circle, Square, Checkmark, Arrow, Star)"
                >
                  <List className="h-3.5 w-3.5 text-[#1D4ED8]" />
                  <span className="hidden lg:inline">Bullets</span>
                  <ChevronDown className="h-3 w-3 opacity-60" />
                </Button>
                {openMenu === "ul" && (
                  <div className="absolute left-0 top-8 z-30 w-48 rounded-xl border bg-popover p-1.5 shadow-xl space-y-0.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground px-2 py-0.5 block">
                      Unordered List Style
                    </span>
                    {UNORDERED_STYLES.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() =>
                          st.id === "disc"
                            ? insertText("- ", "", "List item")
                            : insertStyledList("ul", st.id)
                        }
                        className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-accent text-xs cursor-pointer"
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Ordered List Style Picker */}
              <div className="relative">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 px-2 text-[11px] gap-1 cursor-pointer"
                  onClick={() => setOpenMenu(openMenu === "ol" ? null : "ol")}
                  title="Ordered List Styles (1-2-3, a-b-c, A-B-C, i-ii-iii, I-II-III, 01-02)"
                >
                  <ListOrdered className="h-3.5 w-3.5 text-[#00A6FB]" />
                  <span className="hidden lg:inline">Numbered</span>
                  <ChevronDown className="h-3 w-3 opacity-60" />
                </Button>
                {openMenu === "ol" && (
                  <div className="absolute left-0 top-8 z-30 w-52 rounded-xl border bg-popover p-1.5 shadow-xl space-y-0.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground px-2 py-0.5 block">
                      Ordered List Style
                    </span>
                    {ORDERED_STYLES.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() =>
                          st.id === "decimal"
                            ? insertText("1. ", "", "First step")
                            : insertStyledList("ol", st.id)
                        }
                        className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-accent text-xs cursor-pointer"
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => insertText("- [ ] ", "", "Task checklist")} title="Task Checklist">
                <CheckSquare className="h-3.5 w-3.5" />
              </Button>
              <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => insertText("> ", "", "Important note")} title="Blockquote">
                <Quote className="h-3.5 w-3.5" />
              </Button>
            </div>

            {/* Insert Media & Accordions */}
            <div className="flex items-center gap-0.5 px-1 border-r border-border/50">
              <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => insertText("[", "](https://www.learnifyai.in)", "Link title")} title="Insert Link">
                <LinkIcon className="h-3.5 w-3.5" />
              </Button>
              <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => insertText("![", "](https://images.unsplash.com/photo-1581291518857-4e27b48ff24e?auto=format&fit=crop&w=1000&q=80)", "UI/UX Design System Illustration")} title="Insert Image">
                <ImageIcon className="h-3.5 w-3.5" />
              </Button>
              <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => insertSnippet("---")} title="Horizontal Divider">
                <Minus className="h-3.5 w-3.5" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() =>
                  insertSnippet(
                    "<details>\n<summary>Click to view module walkthrough & tips</summary>\n\nWrite detailed collapsible hints, design checklists, or solution steps here.\n\n</details>",
                  )
                }
                title="Collapsible Accordion"
              >
                <ChevronDown className="h-3.5 w-3.5" />
              </Button>
            </div>

            {/* Rich Infographics & Interactive Blocks */}
            <div className="flex items-center gap-1 pl-1 flex-wrap">
              <div className="relative">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setOpenMenu(openMenu === "infographic" ? null : "infographic")}
                  className="h-7 px-2.5 text-[11px] gap-1 border-[#1D4ED8]/35 bg-[#1D4ED8]/8 text-[#1D4ED8] dark:text-[#38BDF8] font-semibold cursor-pointer"
                >
                  <Sparkles className="h-3 w-3 text-[#FF8A45]" />
                  Infographics &amp; Cards
                  <ChevronDown className="h-3 w-3 opacity-70" />
                </Button>
                {openMenu === "infographic" && (
                  <div className="absolute left-0 top-8 z-30 w-64 rounded-xl border bg-popover p-1.5 shadow-xl space-y-0.5">
                    <button
                      type="button"
                      onClick={() =>
                        insertSnippet(
                          `:::infographic\nModule 1 | Foundations & User-Centered Design | Research, Design Thinking, hierarchy, contrast, and typography. | Week 1\nModule 2 | Web Design Methodologies | Responsive breakpoints, Mobile-First & Progressive Web Apps. | Week 2\nModule 3 | UI Design with Figma | Frames, Auto Layout, components, libraries & grids. | Week 3\nModule 4 | Final Capstone Prototype | Interactive prototype in Figma + Thunkable + Final Exam. | Week 4\n:::`,
                        )
                      }
                      className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-accent text-xs text-left cursor-pointer"
                    >
                      <Layers className="h-3.5 w-3.5 text-[#1D4ED8] shrink-0" />
                      <span>Roadmap Infographic (4 Modules)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        insertSnippet(
                          `:::metrics\nWeekly Pace | 2–3 hrs/week\nSkill Level | Beginner Friendly\nPrimary Tool | Free Figma\nOutcome | Verified Certificate\n:::`,
                        )
                      }
                      className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-accent text-xs text-left cursor-pointer"
                    >
                      <Gauge className="h-3.5 w-3.5 text-[#00A6FB] shrink-0" />
                      <span>Course Snapshot Metrics Strip</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        insertSnippet(
                          `:::tools\nFigma | Free Tier | Interface design, Auto Layout & interactive prototyping\nFigJam | Collaborative | Digital whiteboarding & user flow mapping\nPWA & Web | Modern Stack | Responsive web layouts & offline service workers\nThunkable | No-Code | Interactive mobile app behavior without heavy code\n:::`,
                        )
                      }
                      className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-accent text-xs text-left cursor-pointer"
                    >
                      <Wrench className="h-3.5 w-3.5 text-[#FF8A45] shrink-0" />
                      <span>Tools &amp; Software Showcase Cards</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        insertSnippet(
                          `:::compare\n**Well-Designed UI (Follow)** | **Poorly Designed UI (Avoid)**\n- Clear hierarchy & generous spacing | - Crowded competing buttons\n- Accessible color contrast (4.5:1+) | - Tiny unreadable low-contrast labels\n- Responsive mobile-first grid | - Horizontal overflow & clipped text\n:::`,
                        )
                      }
                      className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-accent text-xs text-left cursor-pointer"
                    >
                      <GitCompare className="h-3.5 w-3.5 text-[#10B981] shrink-0" />
                      <span>Do vs. Don&apos;t Comparison Card</span>
                    </button>
                  </div>
                )}
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  insertSnippet(
                    `| Module / Concept | Core Focus | Deliverable |\n| :--- | :--- | :--- |\n| Module 1 | UCD, Visual Hierarchy & Color Theory | Annotated UI Audit |\n| Module 2 | Responsive Web & PWAs | Mobile-First Spec |`,
                  )
                }
                className="h-7 px-2 text-[11px] gap-1"
                title="Insert formatted Table"
              >
                <Table className="h-3 w-3 text-[#1D4ED8]" />
                Table
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  insertSnippet(
                    "```html\n<!-- Responsive Flexbox Card -->\n<div class=\"card\">\n  <h3>UI Hierarchy</h3>\n  <p>Clean spacing & clear call-to-action.</p>\n</div>\n```",
                  )
                }
                className="h-7 px-2 text-[11px] gap-1"
                title="Insert executable Code & IDE block"
              >
                <Play className="h-3 w-3 text-[#00A6FB] fill-[#00A6FB]" />
                Code &amp; IDE
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => insertSnippet("```excel\n=SUM(B2:B5)\n```")}
                className="h-7 px-2 text-[11px] gap-1"
                title="Insert Excel Simulator block"
              >
                <FileSpreadsheet className="h-3 w-3 text-emerald-600" />
                Excel
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  insertSnippet(
                    "```diagram\n  ┌──────────────────────────┐\n  │ 1. Discover & Empathize  │\n  └────────────┬─────────────┘\n               ▼\n  ┌──────────────────────────┐\n  │ 2. Wireframe & Figma UI  │\n  └────────────┬─────────────┘\n               ▼\n  ┌──────────────────────────┐\n  │ 3. Prototype & Test      │\n  └──────────────────────────┘\n```",
                  )
                }
                className="h-7 px-2 text-[11px] gap-1"
                title="Insert Diagram"
              >
                <Layers className="h-3 w-3 text-sky-500" />
                Diagram
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  insertSnippet(
                    `:::quiz\n**Question:** Which visual principle ensures the most important action stands out first?\n- [ ] Random color placement\n- [x] Clear visual hierarchy and contrast\n- [ ] Hiding navigation inside footers\n- [ ] Equal weight on every button\n*Explanation:* Visual hierarchy uses size, contrast, and spacing to guide eye flow naturally.\n:::`,
                  )
                }
                className="h-7 px-2 text-[11px] gap-1"
                title="Insert Interactive Quiz (MCQ)"
              >
                <HelpCircle className="h-3 w-3 text-amber-500" />
                Quiz
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  insertSnippet(
                    `:::poll\n**Quick Check:** Which Figma feature helps most with responsive layouts?\n- Auto Layout & Constraints\n- Design Tokens & Color Styles\n- Interactive Components & Smart Animate\n- Layout Grids (Columns & Gutters)\n:::`,
                  )
                }
                className="h-7 px-2 text-[11px] gap-1"
                title="Insert Interactive Poll"
              >
                <BarChart2 className="h-3 w-3 text-[#00A6FB]" />
                Poll
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  insertSnippet(
                    `> [!TIP]\n> **Design Tip:** Always test spacing, typography contrast, and tap targets on a 375px mobile viewport before finalizing your Figma frame.`,
                  )
                }
                className="h-7 px-2 text-[11px] gap-1"
                title="Insert Callout Box"
              >
                <Lightbulb className="h-3 w-3 text-[#FF8A45]" />
                Callout
              </Button>
            </div>
          </div>

          {/* Editor Canvas */}
          <div
            className={cn(
              expanded && "flex-1 min-h-0 overflow-hidden",
              activeTab === "split"
                ? "grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-border/50"
                : "",
            )}
          >
            <div className="relative p-2 flex flex-col min-h-0">
              <Textarea
                ref={textareaRef}
                rows={12}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder="Write rich lessons with headings, styled bullet/numbered lists, font styles, :::infographic roadmaps, :::tools cards, :::compare tables, quizzes (:::quiz), and polls (:::poll)..."
                className={cn(
                  "w-full font-mono text-xs leading-relaxed border-none shadow-none focus-visible:ring-0 resize-y p-2",
                  expanded ? "flex-1 min-h-[380px]" : "min-h-[280px]",
                )}
              />
            </div>
            {activeTab === "split" && (
              <div className={cn("p-4 overflow-y-auto bg-card/70", expanded ? "h-full" : "max-h-[420px]")}>
                {value.trim() ? (
                  <InteractiveLessonContent content={value} />
                ) : (
                  <p className="text-xs text-muted-foreground italic text-center py-10">
                    Start typing on the left to inspect rich infographics, lists, and interactive blocks live.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Status footer */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 border-t border-border/40 bg-muted/20 text-[11px] text-muted-foreground">
            <span>
              {wordCount} words · {value.length} chars · {value.split(/\r\n|\r|\n/).length} lines
            </span>
            <span className="text-[10px]">
              Supports Styled Bullets &amp; Numbering, Font Styles, Infographics (:::infographic), Tools (:::tools), Compare (:::compare), Quizzes &amp; Polls
            </span>
          </div>
        </>
      )}

      {activeTab === "preview" && (
        <div className={cn("p-4 bg-card overflow-y-auto", expanded ? "flex-1" : "min-h-[280px] max-h-[560px]")}>
          {value.trim() ? (
            <InteractiveLessonContent content={value} />
          ) : (
            <p className="text-xs text-muted-foreground italic text-center py-10">
              No content to preview yet. Click &ldquo;Doc Editor&rdquo; above to write lesson notes.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
