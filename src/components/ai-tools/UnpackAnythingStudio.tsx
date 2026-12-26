import React, { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  Upload,
  FileText,
  FileCode,
  FileSpreadsheet,
  Film,
  Image as ImageIcon,
  ListPlus,
  Monitor,
  Smartphone,
  Sliders,
  Play,
  RotateCcw,
  ExternalLink,
  Bot,
  Terminal,
  Code2,
  Check,
  Copy,
  X,
  Share2,
  Download,
  BookOpen,
  Volume2,
  Maximize2,
  Eye,
  ArrowRight,
  Send,
  Loader2,
  MessageSquare,
  HelpCircle,
  File,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { Logo } from "@/components/Logo";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useServerFn } from "@tanstack/react-start";
import { ScrimbaWorkspace, PracticeChallenge } from "@/components/courses/ScrimbaWorkspace";
import { ScrimbaLearningHub } from "./ScrimbaLearningHub";
import { ExplainerVideoPlayer, type ExplainerTopicData } from "./ExplainerVideoPlayer";
import { generateUnpackExplainer } from "@/lib/course-builder.functions";
import {
  generateTopicBundle,
  generateTopicPlaylist,
  TopicPlaylist,
  TopicPlaylistItem,
} from "./topicCodeGenerator";

// ─── 7 Persona Configurations ───────────────────────────────────────────────
export type TeachingPersona =
  | "explain"
  | "standard"
  | "per"
  | "tom"
  | "lol"
  | "professor"
  | "tldr";

export interface PersonaOption {
  id: TeachingPersona;
  label: string;
  desc: string;
  voiceStyle: string;
  color: string;
}

export const PERSONA_OPTIONS: PersonaOption[] = [
  {
    id: "explain",
    label: "Explain",
    desc: "Simple words, small steps",
    voiceStyle: "Gentle, accessible, beginner-friendly",
    color: "from-sky-500 to-blue-600",
  },
  {
    id: "standard",
    label: "Standard",
    desc: "Clear, well-rounded teaching",
    voiceStyle: "Structured, balanced, authoritative",
    color: "from-indigo-500 to-purple-600",
  },
  {
    id: "per",
    label: "Per",
    desc: "Plain language, concrete examples",
    voiceStyle: "Conversational, practical, pragmatic",
    color: "from-emerald-500 to-teal-600",
  },
  {
    id: "tom",
    label: "Tom",
    desc: "Tom Chant, in his own voice",
    voiceStyle: "Warm British cadence, energetic, motivating",
    color: "from-amber-500 to-orange-600",
  },
  {
    id: "lol",
    label: "LOL",
    desc: "Funny and sarcastic, still accurate",
    voiceStyle: "Witty, punchy humor, memorable analogies",
    color: "from-rose-500 to-pink-600",
  },
  {
    id: "professor",
    label: "Professor",
    desc: "Maximum depth, down to the bytes",
    voiceStyle: "Deep computer science theory, memory, complexity",
    color: "from-violet-600 to-indigo-800",
  },
  {
    id: "tldr",
    label: "TLDR",
    desc: "A few slides, straight to the point",
    voiceStyle: "Rapid summary, key takeaways, zero fluff",
    color: "from-zinc-500 to-slate-700",
  },
];

export type SizeFormat = "desktop" | "mobile" | "reels" | "custom";
export type HumorStyle = "comedy" | "visual" | "deep";

export interface UploadedFile {
  name: string;
  size: string;
  type: "pdf" | "word" | "video" | "image" | "code";
  previewUrl?: string;
}

// Preset Prompts for instant exploration
const PRESET_TOPICS = [
  {
    title: "React 19 useEffect & State",
    prompt: "How does React useState and useEffect work? Build an interactive countdown timer with state reset.",
    lang: "javascript",
  },
  {
    title: "Binary Search Visualizer",
    prompt: "Explain Binary Search with step-by-step array inspection and visual low/mid/high pointers.",
    lang: "javascript",
  },
  {
    title: "CSS Flexbox vs Grid",
    prompt: "Explain CSS Flexbox vs Grid with an interactive playground where I can toggle flex-direction and grid-template-columns.",
    lang: "html",
  },
  {
    title: "JavaScript Async/Await",
    prompt: "Explain Promises and Async/Await in JavaScript with simulated API network delay and live console.",
    lang: "javascript",
  },
];

export function UnpackAnythingStudio() {
  const generateAiExplainerFn = useServerFn(generateUnpackExplainer);
  const [prompt, setPrompt] = useState("");
  const [selectedPersona, setSelectedPersona] = useState<TeachingPersona>("tom");
  const [humorStyle, setHumorStyle] = useState<HumorStyle>("comedy");
  const [outputLanguage, setOutputLanguage] = useState<string>("English");
  const [sizeFormat, setSizeFormat] = useState<SizeFormat>("custom");
  const [isPlaylistMode, setIsPlaylistMode] = useState<boolean>(false);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [previewUpload, setPreviewUpload] = useState<UploadedFile | null>(null);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generationStep, setGenerationStep] = useState<string>("");

  // Active Generated Video Session (synchronized HTML Basics bundle)
  const [activeExplainer, setActiveExplainer] = useState<{
    title: string;
    topic: string;
    persona: TeachingPersona;
    sizeFormat: SizeFormat;
    code?: string;
    lang?: string;
    aiGenerated?: boolean;
    explainerData?: ExplainerTopicData;
    practiceChallenges?: PracticeChallenge[];
  } | null>(() => {
    const htmlBundle = generateTopicBundle("html");
    return {
      title: htmlBundle.explainerData.title,
      topic: htmlBundle.explainerData.category,
      persona: "tom",
      sizeFormat: "custom",
      code: htmlBundle.files[htmlBundle.defaultFile],
      lang: htmlBundle.lang,
      explainerData: htmlBundle.explainerData,
      practiceChallenges: htmlBundle.practiceChallenges,
    };
  });

  const [activePlaylist, setActivePlaylist] = useState<TopicPlaylist | null>(null);
  const [selectedPlaylistItemId, setSelectedPlaylistItemId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const newFiles: UploadedFile[] = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      let type: UploadedFile["type"] = "pdf";
      const name = f.name.toLowerCase();
      if (name.endsWith(".pdf")) type = "pdf";
      else if (name.endsWith(".doc") || name.endsWith(".docx")) type = "word";
      else if (name.endsWith(".mp4") || name.endsWith(".mov") || name.endsWith(".webm")) type = "video";
      else if (name.endsWith(".png") || name.endsWith(".jpg") || name.endsWith(".jpeg") || name.endsWith(".webp") || name.endsWith(".svg")) type = "image";
      else type = "code";

      const sizeStr = f.size > 1024 * 1024
        ? `${(f.size / (1024 * 1024)).toFixed(1)} MB`
        : `${Math.round(f.size / 1024)} KB`;

      const previewUrl =
        type === "image" || type === "pdf" || type === "video"
          ? URL.createObjectURL(f)
          : undefined;

      newFiles.push({ name: f.name, size: sizeStr, type, previewUrl });
    }

    setUploadedFiles((prev) => [...prev, ...newFiles]);
    toast.success(`Attached ${newFiles.length} file(s) for unpack context!`);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removeFile = (index: number) => {
    setUploadedFiles((prev) => {
      const target = prev[index];
      if (target?.previewUrl) {
        try {
          URL.revokeObjectURL(target.previewUrl);
        } catch {}
      }
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleGenerate = async () => {
    if (!prompt.trim() && uploadedFiles.length === 0) {
      toast.error("Please enter a question or attach a file to unpack!");
      return;
    }

    const queryText = prompt.trim() || uploadedFiles[0]?.name || "Interactive Studio";
    setIsGenerating(true);
    setGenerationStep("Drafting funny real-world analogies & visual storyboard...");

    try {
      const playlist = generateTopicPlaylist(queryText);
      const firstItem = playlist.items[0];
      const fallbackBundle = generateTopicBundle(queryText);

      setGenerationStep(`Calling AI Gateway (${selectedPersona.toUpperCase()} voice + ${humorStyle} mode)...`);
      let aiRes: any = null;
      try {
        aiRes = await generateAiExplainerFn({
          data: {
            query: queryText,
            persona: selectedPersona,
            humorStyle,
            language: outputLanguage,
            attachedFiles: uploadedFiles.map((f) => f.name),
          },
        });
      } catch {
        aiRes = null;
      }

      if (aiRes?.aiGenerated && aiRes.explainer && Array.isArray(aiRes.explainer.chapters)) {
        const exp = aiRes.explainer;
        const chaps = exp.chapters.map((ch: any, idx: number) => ({
          id: ch.id || `ch-${idx + 1}`,
          title: ch.title || `Scene ${idx + 1}`,
          timestamp: `0:${String(idx * 15).padStart(2, "0")}`,
          timeSec: idx * 15,
          durationSec: 15,
          subtitle: ch.subtitle || ch.title || "",
          spokenWords: ch.spokenWords || ch.subtitle || "",
          funFact: ch.funFact || undefined,
          zoomTarget: (ch.zoomTarget || (idx === 0 ? "all" : `q${Math.min(4, idx)}`)) as any,
        }));
        const totalDurationSec = Math.max(45, chaps.length * 15);
        const mins = Math.floor(totalDurationSec / 60);
        const secs = totalDurationSec % 60;

        const dynamicExplainerData: ExplainerTopicData = {
          id: `ai-${Date.now()}`,
          title: exp.title || queryText.slice(0, 48),
          emoji: exp.emoji || "🚀",
          category: exp.category || "AI Explainer",
          tagline: exp.tagline || queryText,
          author: {
            name: "Learnify AI Director",
            handle: "@learnify.ai",
            avatar: "",
            isFollowed: false,
          },
          durationFormatted: `${mins}:${String(secs).padStart(2, "0")}`,
          totalDurationSec,
          views: 1,
          timeAgo: "Just now",
          comedyHook: exp.comedyHook,
          quadrants: exp.quadrants,
          chapters: chaps,
        };

        const challengeList: PracticeChallenge[] = exp.practiceChallenge
          ? [
              {
                id: `chal-${Date.now()}`,
                timeSec: Math.max(15, Math.round(totalDurationSec * 0.6)),
                cuteIcon: "🎯",
                title: exp.practiceChallenge.title || "Practice Checkpoint",
                prompt: exp.practiceChallenge.prompt || "Apply what you just learned!",
                hints: exp.practiceChallenge.hints || [],
                suggestedDurationSec: 60,
                solutionCode: exp.practiceChallenge.solutionCode || "",
                explanation: exp.practiceChallenge.explanation || "",
                targetFileName: exp.lang === "python" ? "main.py" : exp.lang === "javascript" ? "index.js" : "index.html",
              },
            ]
          : fallbackBundle.practiceChallenges;

        setActivePlaylist(isPlaylistMode ? playlist : null);
        setSelectedPlaylistItemId(isPlaylistMode && firstItem ? firstItem.id : null);
        setActiveExplainer({
          title: dynamicExplainerData.title,
          topic: queryText,
          persona: selectedPersona,
          sizeFormat,
          aiGenerated: true,
          explainerData: dynamicExplainerData,
          code: exp.code || (firstItem ? firstItem.bundle.files[firstItem.bundle.defaultFile] : fallbackBundle.files[fallbackBundle.defaultFile]),
          lang: exp.lang || (firstItem ? firstItem.bundle.lang : fallbackBundle.lang),
          practiceChallenges: challengeList,
        });
        toast.success(`✨ AI Explainer generated with comedy analogies & interactive code!`);
      } else {
        // Offline / Fallback Library Bundle
        setActivePlaylist(playlist);
        setSelectedPlaylistItemId(firstItem ? firstItem.id : null);
        const chosenBundle = firstItem ? firstItem.bundle : fallbackBundle;
        setActiveExplainer({
          title: firstItem ? firstItem.title : chosenBundle.title,
          topic: queryText,
          persona: selectedPersona,
          sizeFormat,
          aiGenerated: false,
          explainerData: chosenBundle.explainerData,
          code: chosenBundle.files[chosenBundle.defaultFile],
          lang: chosenBundle.lang,
          practiceChallenges: chosenBundle.practiceChallenges,
        });
        toast.success(`Loaded curated curriculum explainer (${playlist.totalVideos}-part series)!`);
      }
    } finally {
      setIsGenerating(false);
      setGenerationStep("");
    }
  };

  const handleSelectPlaylistItem = (item: TopicPlaylistItem) => {
    setSelectedPlaylistItemId(item.id);
    setActiveExplainer({
      title: item.title,
      topic: item.bundle.title,
      persona: selectedPersona,
      sizeFormat,
      explainerData: item.bundle.explainerData,
      code: item.bundle.files[item.bundle.defaultFile],
      lang: item.bundle.lang,
      practiceChallenges: item.bundle.practiceChallenges,
    });
    toast.success(`Loaded video: ${item.title}`);
  };

  return (
    <div className="space-y-8">
      {/* ─── Hero Creation Card (Learnify Signature Green & Orange Palette) ─── */}
      <div className="relative overflow-hidden rounded-3xl border border-[#347A3D]/25 bg-gradient-to-b from-[#347A3D]/10 via-card to-card p-5 sm:p-8 md:p-10 shadow-2xl">
        <div className="absolute top-0 right-0 -mt-8 -mr-8 w-96 h-96 bg-[#347A3D]/12 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 -mb-8 -ml-8 w-96 h-96 bg-[#FF8A45]/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-6">
          {/* Badge, Official Learnify AI Logo & Title */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-[#347A3D]/15 border border-[#347A3D]/35 text-[#245F30] dark:text-[#84D892] text-xs font-semibold tracking-wide uppercase">
                <Sparkles className="h-3.5 w-3.5 text-[#FF8A45]" />
                <span>AI Explainer Engine · Learnify AI Split</span>
              </div>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/95 dark:bg-slate-900/95 border border-[#DDE8DC] dark:border-border shadow-xs">
                <Logo height="h-6" />
              </div>
            </div>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold font-display tracking-tight text-foreground">
              Unpack anything
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground max-w-2xl leading-relaxed">
              Type a question or attach PDF, Word, or Image notes — get a synchronized Learnify AI explainer formatted for 16:9 Desktop, 9:16 Mobile Reels, or Watch &amp; Code Split.
            </p>
          </div>

          {/* Quick preset chips */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
              <BookOpen className="h-3.5 w-3.5" /> Quick Topics:
            </span>
            {PRESET_TOPICS.map((p, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setPrompt(p.prompt)}
                className="text-xs px-2.5 py-1 rounded-lg border border-border/80 bg-background/80 hover:bg-primary/10 hover:border-primary/40 text-muted-foreground hover:text-foreground transition-all cursor-pointer"
              >
                {p.title}
              </button>
            ))}
          </div>

          {/* Main Prompt Input Box */}
          <div className="space-y-3">
            <div className="relative rounded-2xl border-2 border-border/80 bg-background/90 focus-within:border-primary transition-all shadow-inner">
              <Textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Type any question or concept (e.g. 'How does React useEffect work?', 'Explain Binary Search with interactive code', 'Build a REST API with Node.js', 'What is CSS Flexbox vs Grid?')..."
                className="w-full resize-none border-0 bg-transparent p-4 sm:p-5 text-sm sm:text-base focus-visible:ring-0 focus-visible:outline-none min-h-[110px]"
              />

              {/* Uploaded File Preview Cards */}
              {uploadedFiles.length > 0 && (
                <div className="px-4 pb-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {uploadedFiles.map((f, i) => (
                    <motion.div
                      key={`${f.name}-${i}`}
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="flex items-center justify-between gap-2.5 p-2 rounded-xl bg-muted/60 border border-border hover:border-[#347A3D]/40 transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {f.type === "image" && f.previewUrl ? (
                          <img
                            src={f.previewUrl}
                            alt={f.name}
                            className="h-10 w-10 rounded-lg object-cover border border-border shrink-0"
                          />
                        ) : (
                          <div
                            className={cn(
                              "h-10 w-10 rounded-lg flex items-center justify-center border shrink-0",
                              f.type === "pdf"
                                ? "bg-rose-500/12 text-rose-500 border-rose-500/25"
                                : f.type === "word"
                                  ? "bg-sky-500/12 text-sky-500 border-sky-500/25"
                                  : f.type === "video"
                                    ? "bg-[#347A3D]/12 text-[#347A3D] border-[#347A3D]/25"
                                    : "bg-amber-500/12 text-amber-500 border-amber-500/25",
                            )}
                          >
                            {f.type === "pdf" && <FileText className="h-4 w-4" />}
                            {f.type === "word" && <File className="h-4 w-4" />}
                            {f.type === "video" && <Film className="h-4 w-4" />}
                            {f.type === "image" && <ImageIcon className="h-4 w-4" />}
                            {f.type === "code" && <FileCode className="h-4 w-4" />}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-foreground truncate">{f.name}</p>
                          <p className="text-[10px] font-mono text-muted-foreground uppercase">
                            {f.type} · {f.size}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => setPreviewUpload(f)}
                          title="Preview attachment"
                          className="p-1.5 rounded-lg hover:bg-background text-muted-foreground hover:text-[#347A3D] cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeFile(i)}
                          title="Remove attachment"
                          className="p-1.5 rounded-lg hover:bg-background text-muted-foreground hover:text-rose-500 cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}

              {/* Toolbar Inside Prompt Box */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-3 border-t border-border/50 bg-muted/20">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileUpload}
                    multiple
                    accept=".pdf,.doc,.docx,.mp4,.mov,.webm,.png,.jpg,.jpeg,.webp,.svg,.txt,.js,.jsx,.ts,.tsx,.py,.html,.css,.json"
                    className="hidden"
                    id="unpack-file-input"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    className="h-9 text-xs gap-1.5 border-[#347A3D]/35 hover:bg-[#347A3D]/10 font-semibold cursor-pointer"
                  >
                    <Upload className="h-3.5 w-3.5 text-[#347A3D]" />
                    <span>Upload [PDF, Word, Video, Image]</span>
                  </Button>

                  {/* Playlist Icon Button */}
                  <Button
                    type="button"
                    variant={isPlaylistMode ? "default" : "outline"}
                    size="sm"
                    onClick={() => {
                      setIsPlaylistMode(!isPlaylistMode);
                      toast.info(
                        !isPlaylistMode
                          ? "Playlist Mode Active: Will generate a multi-chapter lesson series!"
                          : "Single Lesson Explainer Mode."
                      );
                    }}
                    className={cn(
                      "h-9 text-xs gap-1.5 transition-all cursor-pointer",
                      isPlaylistMode && "bg-[#347A3D] hover:bg-[#245F30] text-white font-bold"
                    )}
                    title="Create full playlist with all topics"
                  >
                    <ListPlus className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Create Full Playlist</span>
                  </Button>
                </div>

                {/* Size Format & Auto Reels Converter Buttons */}
                <div className="flex flex-wrap items-center gap-1 bg-muted/60 p-1 rounded-xl border border-border/60">
                  <span className="text-[10px] font-bold text-muted-foreground px-1.5 uppercase tracking-wider">
                    Screen:
                  </span>
                  <button
                    type="button"
                    onClick={() => setSizeFormat("desktop")}
                    className={cn(
                      "px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition cursor-pointer",
                      sizeFormat === "desktop"
                        ? "bg-[#347A3D] text-white shadow-sm font-bold"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <Monitor className="h-3 w-3" /> Desktop 16:9
                  </button>
                  <button
                    type="button"
                    onClick={() => setSizeFormat("reels")}
                    className={cn(
                      "px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition cursor-pointer",
                      sizeFormat === "reels" || sizeFormat === "mobile"
                        ? "bg-[#FF8A45] text-white shadow-sm font-bold"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <Smartphone className="h-3 w-3" /> Mobile Reels 9:16
                  </button>
                  <button
                    type="button"
                    onClick={() => setSizeFormat("custom")}
                    className={cn(
                      "px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition cursor-pointer",
                      sizeFormat === "custom"
                        ? "bg-[#245F30] text-white shadow-sm font-bold"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <Sliders className="h-3 w-3" /> Split (Watch &amp; Code)
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Explanation Style / Humor + Language + Skills Powered Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground mr-1">
                Explanation Vibe:
              </span>
              {(
                [
                  { id: "comedy", label: "Comedy & Real-World" },
                  { id: "visual", label: "Visual Infographics" },
                  { id: "deep", label: "Deep Engineering" },
                ] as const
              ).map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setHumorStyle(v.id)}
                  className={cn(
                    "px-3 py-1.5 rounded-xl border text-xs font-semibold transition cursor-pointer",
                    humorStyle === v.id
                      ? "bg-[#347A3D] text-white border-[#347A3D] shadow-xs"
                      : "bg-background/80 text-muted-foreground hover:text-foreground border-border/70",
                  )}
                >
                  {v.label}
                </button>
              ))}
              <select
                value={outputLanguage}
                onChange={(e) => setOutputLanguage(e.target.value)}
                aria-label="Output explainer language"
                className="h-8 rounded-xl border border-border/80 bg-background px-2.5 text-xs font-semibold cursor-pointer"
              >
                {["English", "Hindi", "Hinglish", "Bengali", "Tamil", "Telugu", "Spanish"].map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
            <div className="text-[11px] text-muted-foreground font-mono flex flex-wrap gap-1.5 items-center">
              <span>Skills:</span>
              <Badge variant="outline" className="text-[10px] border-[#347A3D]/30 text-[#347A3D] dark:text-[#84D892]">motion-video-director</Badge>
              <Badge variant="outline" className="text-[10px] border-[#347A3D]/30 text-[#347A3D] dark:text-[#84D892]">remotion-captions</Badge>
              <Badge variant="outline" className="text-[10px] border-[#FF8A45]/40 text-[#FF8A45]">gsap-timeline</Badge>
            </div>
          </div>

          {/* Persona Switchers: 7 Distinct Personas */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Volume2 className="h-3.5 w-3.5 text-primary" /> Teaching Persona &amp; Voice Style:
              </span>
              <span className="text-[11px] text-muted-foreground italic">
                {PERSONA_OPTIONS.find((p) => p.id === selectedPersona)?.desc}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
              {PERSONA_OPTIONS.map((p) => {
                const isSelected = selectedPersona === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedPersona(p.id)}
                    className={cn(
                      "p-2.5 rounded-xl border text-left transition-all relative overflow-hidden flex flex-col justify-between cursor-pointer",
                      isSelected
                        ? "border-primary bg-primary/10 shadow-sm ring-1 ring-primary/40 font-semibold text-foreground"
                        : "border-border/60 bg-card hover:border-border hover:bg-muted/40 text-muted-foreground"
                    )}
                  >
                    <div className="flex items-center justify-between w-full mb-1">
                      <span className="text-xs font-bold font-display text-foreground">{p.label}</span>
                      {isSelected && <Check className="h-3 w-3 text-primary shrink-0" />}
                    </div>
                    <p className="text-[10px] leading-tight text-muted-foreground truncate">{p.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Action Trigger */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <div className="text-xs text-muted-foreground flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              <span>Full Learnify AI output with editable code, speech narration &amp; live runner</span>
            </div>

            <Button
              size="lg"
              onClick={handleGenerate}
              disabled={isGenerating}
              className="bg-gradient-to-r from-[#174422] via-[#347A3D] to-[#245F30] hover:from-[#245F30] hover:to-[#347A3D] text-white font-bold text-sm shadow-xl px-8 h-12 transition-all hover:scale-[1.02] cursor-pointer"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  <span>{generationStep || "Generating Learnify AI Explainer..."}</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 mr-2 fill-white" />
                  <span>Generate Learnify AI Explainer</span>
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* ─── Active Scrimba Explainer Player ─── */}
      {activeExplainer && (
        <div className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2 px-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#347A3D] animate-pulse" />
              <h3 className="text-xl font-bold font-display tracking-tight text-foreground">
                {activeExplainer.title}
              </h3>
              <Badge variant="outline" className="border-[#347A3D]/35 text-[#245F30] dark:text-emerald-300 bg-[#347A3D]/10 text-xs">
                Persona: {activeExplainer.persona.toUpperCase()}
              </Badge>
              <div className="inline-flex items-center gap-1 rounded-lg border border-border bg-muted/40 p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setSizeFormat("desktop")}
                  className={cn(
                    "px-2 py-0.5 rounded font-semibold cursor-pointer",
                    sizeFormat === "desktop" ? "bg-[#347A3D] text-white" : "text-muted-foreground",
                  )}
                >
                  YouTube 16:9
                </button>
                <button
                  type="button"
                  onClick={() => setSizeFormat("reels")}
                  className={cn(
                    "px-2 py-0.5 rounded font-semibold cursor-pointer",
                    sizeFormat === "reels" || sizeFormat === "mobile"
                      ? "bg-[#FF8A45] text-white"
                      : "text-muted-foreground",
                  )}
                >
                  Reels 9:16
                </button>
                <button
                  type="button"
                  onClick={() => setSizeFormat("custom")}
                  className={cn(
                    "px-2 py-0.5 rounded font-semibold cursor-pointer",
                    sizeFormat === "custom" ? "bg-[#245F30] text-white" : "text-muted-foreground",
                  )}
                >
                  Split View
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  toast.success("Community link copied! Anyone can fork and learn.");
                }}
                className="h-8 text-xs gap-1.5 cursor-pointer"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>Share Explainer</span>
              </Button>
            </div>
          </div>

          {/* ─── Multi-Video Topic Playlist Selector Bar ─── */}
          {activePlaylist && activePlaylist.items.length > 1 && (
            <div className="p-4 rounded-2xl border border-[#347A3D]/30 bg-[#347A3D]/6 backdrop-blur-md space-y-3 shadow-sm">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <ListPlus className="h-4 w-4 text-[#347A3D]" />
                  <span className="font-display font-bold text-sm text-foreground">
                    {activePlaylist.topicTitle} &middot;{" "}
                    <span className="text-[#347A3D] dark:text-emerald-300 font-semibold">{activePlaylist.totalVideos} Video Lessons</span>
                  </span>
                </div>
                <Badge variant="outline" className="text-[10px] font-mono border-[#347A3D]/30 text-[#245F30] dark:text-emerald-300">
                  Continuous Curriculum
                </Badge>
              </div>

              {/* Video playlist cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {activePlaylist.items.map((item, idx) => {
                  const isSelected = selectedPlaylistItemId === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectPlaylistItem(item)}
                      className={cn(
                        "p-3 rounded-xl border text-left transition-all cursor-pointer space-y-1.5 flex flex-col justify-between group",
                        isSelected
                          ? "bg-[#347A3D]/15 border-[#347A3D] shadow-sm ring-1 ring-[#347A3D]/40"
                          : "bg-card/80 border-border/70 hover:border-[#347A3D]/40 hover:bg-card"
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={cn(
                            "text-[10px] font-bold font-mono px-1.5 py-0.5 rounded",
                            isSelected ? "bg-[#347A3D] text-white" : "bg-muted text-muted-foreground group-hover:text-foreground"
                          )}
                        >
                          Lesson {idx + 1}
                        </span>
                        <span className="text-[10px] font-mono text-muted-foreground">{item.durationFormatted}</span>
                      </div>
                      <div className="font-semibold text-xs text-foreground line-clamp-1">{item.title}</div>
                      <p className="text-[11px] text-muted-foreground line-clamp-2 leading-snug">{item.subtitle}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Visual AI Explainer Theater + Live Watch & Code Workspace */}
          {activeExplainer.explainerData && (
            <ExplainerVideoPlayer
              topic={activeExplainer.explainerData}
              practiceChallenges={activeExplainer.practiceChallenges}
              aspectMode={sizeFormat === "reels" || sizeFormat === "mobile" ? "reels" : "landscape"}
              persona={activeExplainer.persona}
              isSplitMode={sizeFormat === "custom"}
              onSwitchToWatchAndCode={() => setSizeFormat(sizeFormat === "custom" ? "desktop" : "custom")}
            />
          )}

          <div className="rounded-2xl border border-slate-800 bg-[#0e111a] overflow-hidden shadow-2xl">
            <ScrimbaWorkspace
              courseTitle="AI Suite Explainer"
              lessonTitle={activeExplainer.title}
              instructorName={
                activeExplainer.persona === "tom"
                  ? "Tom Chant"
                  : activeExplainer.persona === "professor"
                  ? "Prof. Alan Turing"
                  : "Learnify AI Tutor"
              }
              injectedCode={activeExplainer.code}
              injectedLang={activeExplainer.lang || "html"}
              practiceChallenges={activeExplainer.practiceChallenges}
              isStandAlonePlayer={true}
            />
          </div>
        </div>
      )}

      {/* ─── Featured Live Engine: Explainer Theater & Scrimba Split Demo ─── */}
      <div className="space-y-4 pt-2">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#347A3D] dark:text-[#84D892] uppercase tracking-wider font-mono">
              <Zap className="h-3.5 w-3.5 text-[#FF8A45]" />
              <span>Live Explainer &amp; Learnify AI Engine Demo</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-bold font-display tracking-tight text-foreground">
              Watch &amp; Code Studio · High-Retention Explainer Engine
            </h3>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Experience the dual architecture: switch between <strong>Watch Mode</strong> (ambient music, 4-quadrant infographic with camera zoom, segmented timeline) and <strong>Watch &amp; Code Mode</strong> (live Monaco editor and terminal).
            </p>
          </div>
        </div>

        <ScrimbaLearningHub initialTopicId="magnetism" defaultMode="watch" />
      </div>

      {/* Attachment File Preview Modal */}
      <Dialog open={!!previewUpload} onOpenChange={(o) => !o && setPreviewUpload(null)}>
        <DialogContent className="max-w-3xl w-[95vw] max-h-[88dvh] flex flex-col overflow-hidden">
          {previewUpload && (
            <>
              <DialogHeader>
                <DialogTitle className="text-sm sm:text-base truncate">{previewUpload.name}</DialogTitle>
                <DialogDescription className="text-xs uppercase font-mono">
                  {previewUpload.type} · {previewUpload.size}
                </DialogDescription>
              </DialogHeader>
              <div className="flex-1 min-h-0 overflow-auto rounded-xl border bg-muted/20 p-3 flex items-center justify-center">
                {previewUpload.type === "image" && previewUpload.previewUrl ? (
                  <img
                    src={previewUpload.previewUrl}
                    alt={previewUpload.name}
                    className="max-h-[65dvh] w-auto object-contain rounded-lg"
                  />
                ) : previewUpload.type === "pdf" && previewUpload.previewUrl ? (
                  <iframe
                    src={`${previewUpload.previewUrl}#view=FitH`}
                    title={previewUpload.name}
                    className="w-full h-[65dvh] rounded-lg border-0 bg-white"
                  />
                ) : previewUpload.type === "video" && previewUpload.previewUrl ? (
                  <video
                    src={previewUpload.previewUrl}
                    controls
                    className="max-h-[65dvh] w-full rounded-lg bg-black"
                  />
                ) : (
                  <div className="p-8 text-center space-y-2">
                    <FileText className="h-10 w-10 text-[#347A3D] mx-auto" />
                    <p className="text-sm font-semibold text-foreground">{previewUpload.name}</p>
                    <p className="text-xs text-muted-foreground">
                      Ready to extract structure &amp; insights when you click &ldquo;Generate Learnify AI Explainer&rdquo;.
                    </p>
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
