import { useState, useRef, useCallback, useEffect, useMemo } from "react";
import { useServerFn } from "@tanstack/react-start";
import GlyphMoundVoiceInput from "@/components/ui/glyph-mound-voice-input";
import {
  Mic,
  MicOff,
  Send,
  Loader2,
  MessageSquare,
  Video,
  VideoOff,
  ChevronRight,
  Target,
  Lightbulb,
  CheckCircle2,
  XCircle,
  BarChart3,
  RotateCcw,
  Volume2,
  VolumeX,
  Briefcase,
  Palette,
  Settings,
  Rocket,
  Wrench,
  Smartphone,
  Clipboard,
  Check,
  Play,
  Pause,
  Download,
  FileText,
  FileDown,
  AlertTriangle,
  Sparkles,
  HelpCircle,
  Copy,
  Radio,
  UserCheck,
  ShieldAlert,
  RefreshCw,
  SlidersHorizontal,
  Award,
  Info,
  ExternalLink,
  Layers,
  CheckCheck,
  X,
  Camera,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { generateInterviewQuestion, evaluateInterviewAnswer } from "@/lib/resume.functions";
import { getCareerProfileData } from "@/lib/career-os.functions";
import {
  type Question,
  PRESET_QUESTIONS,
  getRoleKey,
  getDefaultQuestionForRole,
} from "@/lib/interview-presets";

const JOB_ROLES = [
  { id: "frontend", label: "Frontend Developer", icon: Palette },
  { id: "backend", label: "Backend Developer", icon: Settings },
  { id: "fullstack", label: "Full-Stack Developer", icon: Rocket },
  { id: "dataScience", label: "Data Scientist", icon: BarChart3 },
  { id: "devops", label: "DevOps Engineer", icon: Wrench },
  { id: "mobile", label: "Mobile Developer", icon: Smartphone },
  { id: "pm", label: "Product Manager", icon: Clipboard },
  { id: "designer", label: "UI/UX Designer", icon: Target },
];

const DIFFICULTIES = [
  { id: "easy", label: "Easy", color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20" },
  { id: "medium", label: "Medium", color: "text-amber-400 bg-amber-500/10 border-amber-500/20" },
  { id: "hard", label: "Hard", color: "text-rose-400 bg-rose-500/10 border-rose-500/20" },
];

const MODES = [
  { id: "studio", label: "Studio Avatar", icon: Sparkles, desc: "Interactive avatar · Text & voice (Zero camera needed)" },
  { id: "video", label: "Live Webcam HD", icon: Video, desc: "Webcam video & microphone broadcast" },
  { id: "voice", label: "Audio Only", icon: Mic, desc: "Microphone speech without webcam" },
  { id: "chat", label: "Text Only", icon: MessageSquare, desc: "Fast typing with instant AI evaluation" },
];

interface Evaluation {
  score: number;
  rating: string;
  strengths: string[];
  improvements: string[];
  feedback: string;
  modelAnswer: string;
  pointsCovered: string[];
  pointsMissed: string[];
}

export interface HumanInterviewer {
  id: "priya" | "vikram" | "anjali" | "rishabh";
  name: string;
  role: string;
  company: string;
  avatarUrl: string;
  gender: "female" | "male";
  bio: string;
  badge: string;
  accentColor: string;
}

export const HUMAN_INTERVIEWERS: HumanInterviewer[] = [
  {
    id: "priya",
    name: "Priya Kapoor",
    role: "Principal AI & Systems Architect",
    company: "Ex-Google / Cloud AI",
    avatarUrl: "/avatars/Priya-Kapoor.png",
    gender: "female",
    bio: "Evaluates architectural trade-offs, system scalability, and core algorithmic precision.",
    badge: "Staff Architect",
    accentColor: "from-[#0A1128] to-[#1D4ED8]",
  },
  {
    id: "vikram",
    name: "Vikram Singh",
    role: "Director of Engineering",
    company: "Ex-Amazon / Web Services",
    avatarUrl: "/avatars/Vikram-Singh.png",
    gender: "male",
    bio: "Focuses on high-scale backend design, production resilience, and leadership maturity.",
    badge: "Director",
    accentColor: "from-[#1D4ED8] to-[#0A1128]",
  },
  {
    id: "anjali",
    name: "Anjali Verma",
    role: "Lead Technical Hiring Manager",
    company: "Ex-Meta / Tech Recruiting",
    avatarUrl: "/avatars/Anjali-Verma.png",
    gender: "female",
    bio: "Specializes in behavioral assessments, team leadership, and the STAR framework.",
    badge: "Hiring Lead",
    accentColor: "from-rose-500 to-pink-600",
  },
  {
    id: "rishabh",
    name: "Rishabh Sharma",
    role: "Staff Software Engineer",
    company: "Ex-Microsoft / Azure",
    avatarUrl: "/avatars/Rishabh-Sharma.png",
    gender: "male",
    bio: "Deep-dives into distributed systems, data structures, concurrency, and debugging.",
    badge: "Staff Engineer",
    accentColor: "from-[#1D4ED8] to-[#00A6FB]",
  },
];

/* ── Remotion-Style Cinematic Waveform Visualizer ── */
function AudioEqualizerSpectrum({
  active,
  level = 0.5,
  barCount = 18,
  color = "emerald",
}: {
  active: boolean;
  level?: number;
  barCount?: number;
  color?: "emerald" | "rose" | "amber";
}) {
  const bars = useMemo(() => Array.from({ length: barCount }), [barCount]);

  const colorMap = {
    emerald: "from-emerald-400 via-teal-300 to-emerald-500",
    rose: "from-rose-400 via-pink-300 to-rose-500",
    amber: "from-amber-400 via-yellow-300 to-amber-500",
  };

  return (
    <div className="flex items-end justify-center gap-1 h-8 px-2 py-1">
      {bars.map((_, i) => {
        // Compute pseudo-random or dynamic wave heights
        const seed = Math.sin((i / barCount) * Math.PI) * 0.8 + 0.2;
        const baseHeight = active ? Math.max(15, Math.min(100, (seed * level + 0.15) * 100)) : 12;
        const animDelay = `${(i * 60) % 600}ms`;
        const animDuration = active ? `${400 + (i % 5) * 120}ms` : "1200ms";

        return (
          <span
            key={i}
            className={cn(
              "w-1 rounded-full bg-gradient-to-t transition-all duration-150 shadow-sm",
              colorMap[color],
              active ? "opacity-100" : "opacity-35",
            )}
            style={{
              height: `${baseHeight}%`,
              minHeight: "4px",
              animation: active ? `spectrumPulse ${animDuration} infinite ease-in-out alternate` : "none",
              animationDelay: animDelay,
            }}
          />
        );
      })}
    </div>
  );
}

/* ── Realistic Human AI Interviewer Video Stage ── */
function HumanInterviewerDisplay({
  interviewer,
  aiSpeaking,
  evaluating,
  isRecording,
  onReplayAudio,
  isMuted,
  onToggleMute,
}: {
  interviewer: HumanInterviewer;
  aiSpeaking: boolean;
  evaluating: boolean;
  isRecording: boolean;
  onReplayAudio: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
}) {
  const [avatarError, setAvatarError] = useState(false);

  // Initials for avatar fallback
  const initials = interviewer.name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2);

  return (
    <div className="relative w-full h-full min-h-[300px] sm:min-h-[330px] rounded-3xl overflow-hidden bg-gradient-to-b from-slate-900 via-slate-950 to-black border border-slate-800/80 flex flex-col justify-between p-4 shadow-2xl backdrop-blur-xl group">
      {/* Cinematic Ambient Glow */}
      <div
        className={cn(
          "absolute -top-24 -left-24 w-64 h-64 rounded-full blur-3xl opacity-20 pointer-events-none transition-all duration-700",
          aiSpeaking ? "bg-emerald-500 opacity-30" : evaluating ? "bg-amber-500 opacity-25" : "bg-emerald-600",
        )}
      />

      {/* Top Studio Conference Header */}
      <div className="w-full flex items-center justify-between z-10">
        <div className="flex items-center gap-2 bg-slate-900/90 border border-slate-700/60 backdrop-blur-md px-3.5 py-1.5 rounded-full text-xs font-semibold text-slate-200 shadow-md">
          <span className="relative flex h-2 w-2">
            <span
              className={cn(
                "animate-ping absolute inline-flex h-full w-full rounded-full opacity-75",
                aiSpeaking
                  ? "bg-emerald-400"
                  : evaluating
                    ? "bg-amber-400"
                    : isRecording
                      ? "bg-emerald-400"
                      : "bg-slate-400",
              )}
            />
            <span
              className={cn(
                "relative inline-flex rounded-full h-2 w-2",
                aiSpeaking
                  ? "bg-emerald-500"
                  : evaluating
                    ? "bg-amber-500"
                    : isRecording
                      ? "bg-emerald-500"
                      : "bg-slate-400",
              )}
            />
          </span>
          <span className="font-display tracking-tight text-white font-bold">{interviewer.name}</span>
          <span className="text-[10px] text-slate-400 font-normal border-l border-slate-700/80 pl-2">
            {interviewer.badge}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            size="sm"
            variant="ghost"
            onClick={onToggleMute}
            className="h-7 w-7 p-0 rounded-full bg-slate-900/80 hover:bg-slate-800 text-slate-300 border border-slate-700/60"
            title={isMuted ? "Unmute AI Interviewer" : "Mute AI Interviewer"}
          >
            {isMuted ? <VolumeX className="h-3.5 w-3.5 text-rose-400" /> : <Volume2 className="h-3.5 w-3.5 text-slate-300" />}
          </Button>

          <Button
            size="sm"
            variant="ghost"
            onClick={onReplayAudio}
            className="h-7 w-7 p-0 rounded-full bg-slate-900/80 hover:bg-slate-800 text-slate-300 border border-slate-700/60"
            title="Replay Question Audio"
          >
            <RotateCcw className="h-3.5 w-3.5 text-slate-300" />
          </Button>

          <Badge
            variant="outline"
            className={cn(
              "text-[10px] px-2.5 py-0.5 border backdrop-blur-md font-semibold transition-all shadow-sm",
              aiSpeaking
                ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                : evaluating
                  ? "border-amber-500/50 bg-amber-500/15 text-amber-300"
                  : isRecording
                    ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                    : "border-slate-700 bg-slate-900/80 text-slate-300",
            )}
          >
            {evaluating ? "Evaluating Response" : aiSpeaking ? "Speaking" : isRecording ? "Listening" : "Ready"}
          </Badge>
        </div>
      </div>

      {/* Human Portrait Stage with Dynamic Multi-Ring Glow */}
      <div className="flex-1 flex flex-col items-center justify-center my-3 relative">
        {/* Animated aura rings */}
        {aiSpeaking && (
          <>
            <div className="absolute w-44 h-44 rounded-full bg-emerald-500/15 animate-ping [animation-duration:2.5s]" />
            <div className="absolute w-36 h-36 rounded-full bg-emerald-500/20 blur-xl animate-pulse" />
          </>
        )}

        <div className="relative group/avatar">
          <div
            className={cn(
              "w-28 h-28 sm:w-32 sm:h-32 rounded-full overflow-hidden border-2 transition-all duration-300 shadow-2xl relative bg-slate-900 flex items-center justify-center",
              aiSpeaking
                ? "border-emerald-400 ring-4 ring-emerald-500/30 scale-105"
                : evaluating
                  ? "border-amber-400/80 ring-2 ring-amber-500/20"
                  : isRecording
                    ? "border-emerald-400/80 ring-2 ring-emerald-500/20"
                    : "border-slate-700/80 ring-1 ring-slate-800",
            )}
          >
            {!avatarError ? (
              <img
                src={interviewer.avatarUrl}
                alt=""
                className="w-full h-full object-cover object-top transition-transform duration-500 group-hover/avatar:scale-105"
                onError={() => setAvatarError(true)}
              />
            ) : (
              <div
                className={cn(
                  "w-full h-full flex flex-col items-center justify-center bg-gradient-to-br text-white font-bold",
                  interviewer.accentColor,
                )}
              >
                <span className="text-2xl font-display">{initials}</span>
                <span className="text-[9px] opacity-80 uppercase tracking-widest mt-0.5">AI Lead</span>
              </div>
            )}
          </div>

          {/* Broadcast Live Indicator badge */}
          <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 flex items-center gap-1.5 bg-slate-950/95 border border-slate-700/80 px-2.5 py-0.5 rounded-full backdrop-blur-md shadow-lg text-[10px] text-slate-300 font-medium">
            <span
              className={cn(
                "w-1.5 h-1.5 rounded-full",
                aiSpeaking ? "bg-emerald-400 animate-pulse" : "bg-emerald-400",
              )}
            />
            <span className="tracking-tight text-white font-semibold">Verified AI Lead</span>
          </div>
        </div>

        {/* Remotion-Style Audio Spectrum Equalizer */}
        <div className="mt-4 w-48 flex flex-col items-center">
          <AudioEqualizerSpectrum
            active={aiSpeaking}
            level={aiSpeaking ? 0.85 : 0.2}
            barCount={16}
            color="emerald"
          />
        </div>

        {/* Interviewer Single Clean Nameplate (NO repetition) */}
        <div className="mt-1 text-center max-w-xs">
          <p className="text-xs text-slate-400 font-medium line-clamp-1">
            {interviewer.role} · <span className="text-slate-300 font-semibold">{interviewer.company}</span>
          </p>
        </div>
      </div>

      {/* Conference Status Subtitle Bar */}
      <div className="w-full z-10">
        <div className="bg-slate-900/85 border border-slate-800/80 rounded-xl px-3 py-1.5 text-center text-xs text-slate-300 backdrop-blur-md shadow-sm">
          {evaluating ? (
            <span className="text-amber-400 flex items-center justify-center gap-1.5 font-medium">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-ping" />
              Analyzing candidate response against architectural rubrics...
            </span>
          ) : aiSpeaking ? (
            <span className="text-emerald-400 flex items-center justify-center gap-1.5 font-medium">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping" />
              Interviewer is presenting the question...
            </span>
          ) : isRecording ? (
            <span className="text-emerald-400 flex items-center justify-center gap-1.5 font-medium">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping" />
              Listening to candidate response...
            </span>
          ) : (
            <span className="text-slate-400">
              Ready for your answer. Dictate using voice or type in the response panel.
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Remotion-Style Candidate Stage (HD Webcam OR Studio Hologram Avatar) ── */
function CandidateStudioDisplay({
  cameraActive,
  micActive,
  cameraStatus,
  micStatus,
  isRecording,
  recordingTime,
  audioLevel,
  videoRef,
  onToggleCamera,
  onToggleMic,
  onToggleVoiceRecording,
  onOpenTroubleshooter,
  studioAvatarMode,
  candidateName = "Candidate",
}: {
  cameraActive: boolean;
  micActive: boolean;
  cameraStatus?: "granted" | "denied" | "unavailable" | "prompt";
  micStatus?: "granted" | "denied" | "unavailable" | "prompt";
  isRecording: boolean;
  recordingTime: number;
  audioLevel: number;
  videoRef: (node: HTMLVideoElement | null) => void;
  onToggleCamera: () => void;
  onToggleMic: () => void;
  onToggleVoiceRecording: () => void;
  onOpenTroubleshooter: () => void;
  studioAvatarMode: boolean;
  candidateName?: string;
}) {
  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remainder = secs % 60;
    return `${mins.toString().padStart(2, "0")}:${remainder.toString().padStart(2, "0")}`;
  };

  return (
    <div className="relative w-full h-full min-h-[300px] sm:min-h-[330px] rounded-3xl overflow-hidden bg-gradient-to-b from-slate-900 via-slate-950 to-black border border-slate-800/80 flex flex-col justify-between p-4 shadow-2xl backdrop-blur-xl">
      {/* Top Status Indicators */}
      <div className="w-full flex items-center justify-between z-10">
        <div className="flex items-center gap-2 bg-slate-900/90 border border-slate-700/60 backdrop-blur-md px-3.5 py-1.5 rounded-full text-xs font-semibold text-slate-200 shadow-md">
          <span
            className={cn(
              "w-2 h-2 rounded-full",
              cameraActive ? "bg-emerald-500 animate-pulse" : "bg-emerald-400",
            )}
          />
          <span className="font-display tracking-tight text-white font-bold">
            {cameraActive ? "Live Webcam (HD)" : "Studio Candidate Avatar"}
          </span>
          {!cameraActive && (
            <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 text-[9px] px-1.5 py-0 font-medium ml-1">
              Zero Camera Needed
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-2">
          {isRecording ? (
            <Badge
              variant="outline"
              className="text-[10px] flex items-center gap-1.5 px-3 py-1 border-rose-500/50 bg-rose-500/15 text-rose-300 font-bold animate-pulse backdrop-blur-md"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-ping" />
              REC {formatTime(recordingTime)}
            </Badge>
          ) : (
            <Badge
              variant="outline"
              className={cn(
                "text-[10px] flex items-center gap-1.5 px-2.5 py-0.5 backdrop-blur-md font-medium",
                micActive && micStatus !== "denied"
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-400"
                  : "border-slate-700 bg-slate-900/80 text-slate-400",
              )}
            >
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  micActive && micStatus !== "denied"
                    ? audioLevel > 0.15
                      ? "bg-emerald-400 scale-125"
                      : "bg-emerald-500"
                    : "bg-slate-500",
                )}
              />
              {micActive && micStatus !== "denied" ? "Mic Active" : "Text Response Mode"}
            </Badge>
          )}

          <Button
            size="sm"
            variant="ghost"
            onClick={onOpenTroubleshooter}
            className="h-7 w-7 p-0 rounded-full bg-slate-900/80 hover:bg-slate-800 text-slate-300 border border-slate-700/60 cursor-pointer"
            title="Camera & Microphone Settings"
          >
            <HelpCircle className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Main Display: Live Webcam OR Studio Candidate Hologram Avatar */}
      <div className="w-full flex-1 flex flex-col items-center justify-center relative rounded-2xl overflow-hidden bg-slate-950/80 border border-slate-800/80 my-2 shadow-inner">
        {cameraActive ? (
          <div className="w-full h-full relative flex items-center justify-center overflow-hidden">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover scale-x-[-1] rounded-2xl"
            />
            {/* Live broadcast watermark & audio meter overlay */}
            <div className="absolute bottom-2.5 left-3 flex items-center gap-2 bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-lg border border-white/10 text-[10px] text-white/90">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>1080p HD · 30 FPS</span>
            </div>

            {/* Live mic VU meter in video overlay */}
            <div className="absolute bottom-2.5 right-3 flex items-center gap-1 bg-black/60 backdrop-blur-md px-2 py-1 rounded-lg border border-white/10">
              <Mic className="h-3 w-3 text-emerald-400" />
              <div className="w-12 h-1.5 bg-slate-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-400 to-teal-300 rounded-full transition-all duration-75"
                  style={{ width: `${Math.min(100, audioLevel * 140)}%` }}
                />
              </div>
            </div>
          </div>
        ) : (
          /* Studio Candidate Hologram Avatar */
          <div className="w-full h-full flex flex-col items-center justify-center p-4 relative overflow-hidden">
            {/* Cinematic Geometric Mesh Background */}
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-emerald-950/30 via-slate-950/60 to-black pointer-events-none" />

            {/* Hologram Pulse Rings */}
            <div className="relative mb-2">
              <div
                className={cn(
                  "w-24 h-24 sm:w-28 sm:h-28 rounded-full flex flex-col items-center justify-center border-2 transition-all duration-300 shadow-2xl bg-gradient-to-br from-slate-900 via-emerald-950/40 to-slate-900",
                  isRecording
                    ? "border-rose-500 ring-4 ring-rose-500/20 scale-105"
                    : micActive && audioLevel > 0.1
                      ? "border-emerald-400 ring-4 ring-emerald-500/20 scale-102"
                      : "border-emerald-500/60 ring-1 ring-emerald-500/20",
                )}
              >
                <div className="w-16 h-16 rounded-full bg-emerald-600/20 border border-emerald-400/30 flex items-center justify-center text-emerald-200">
                  <UserCheck className="h-8 w-8 text-emerald-400" />
                </div>
              </div>

              {/* Pulsing state ring */}
              {isRecording && (
                <div className="absolute inset-0 rounded-full border border-rose-500 animate-ping [animation-duration:2s]" />
              )}
            </div>

            {/* Candidate Name & Mode */}
            <div className="text-center z-10 mb-2">
              <p className="text-sm font-display font-bold text-white tracking-tight">
                {candidateName}
              </p>
              <div className="flex items-center justify-center gap-1.5 mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <p className="text-[11px] text-slate-300 font-medium">
                  Studio Interactive Mode Active · Ready for Response
                </p>
              </div>

              <button
                type="button"
                onClick={onToggleCamera}
                className="mt-2 text-[10px] text-emerald-300 hover:text-white bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 px-3 py-1 rounded-full inline-flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
              >
                <Camera className="h-3 w-3 text-emerald-400" />
                <span>Enable Live Webcam</span>
              </button>
            </div>

            {/* Live Reactive Audio Spectrum Waveform */}
            <div className="w-48 z-10">
              <AudioEqualizerSpectrum
                active={isRecording || (micActive && audioLevel > 0.05)}
                level={isRecording ? Math.max(0.4, audioLevel) : audioLevel}
                barCount={20}
                color={isRecording ? "rose" : "emerald"}
              />
            </div>
          </div>
        )}
      </div>

      {/* Sleek Studio Control Bar */}
      <div className="w-full flex items-center justify-between pt-2.5 border-t border-slate-800/80 text-xs">
        <div className="flex items-center gap-2">
          {/* Microphone Toggle Button */}
          <Button
            size="sm"
            variant="ghost"
            onClick={onToggleMic}
            className={cn(
              "h-8 px-3 text-xs font-semibold gap-1.5 rounded-xl transition-all cursor-pointer border",
              micActive && micStatus !== "denied"
                ? "bg-slate-900/90 hover:bg-slate-800 border-slate-700/80 text-slate-100 shadow-sm"
                : "bg-rose-500/15 hover:bg-rose-500/25 border-rose-500/40 text-rose-300",
            )}
            title={micActive ? "Mute Microphone" : "Unmute Microphone"}
          >
            {micActive && micStatus !== "denied" ? (
              <>
                <Mic className="h-3.5 w-3.5 text-emerald-400" />
                <span>Mic On</span>
              </>
            ) : (
              <>
                <MicOff className="h-3.5 w-3.5 text-rose-400" />
                <span>Mic Muted</span>
              </>
            )}
          </Button>

          {/* Camera / Studio Avatar Toggle */}
          <Button
            size="sm"
            variant="ghost"
            onClick={onToggleCamera}
            className={cn(
              "h-8 px-3 text-xs font-semibold gap-1.5 rounded-xl transition-all cursor-pointer border",
              cameraActive
                ? "bg-slate-900/90 hover:bg-slate-800 border-slate-700/80 text-slate-100 shadow-sm"
                : "bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-500/40 text-emerald-300",
            )}
            title={cameraActive ? "Switch to Studio Avatar" : "Switch to Webcam"}
          >
            {cameraActive ? (
              <>
                <Video className="h-3.5 w-3.5 text-emerald-400" />
                <span>Webcam</span>
              </>
            ) : (
              <>
                <VideoOff className="h-3.5 w-3.5 text-emerald-400" />
                <span>Studio Avatar</span>
              </>
            )}
          </Button>
        </div>

        {/* Primary Dictation / Text Action */}
        <Button
          size="sm"
          variant={isRecording ? "destructive" : "default"}
          className={cn(
            "h-8 text-xs font-bold rounded-xl px-3.5 cursor-pointer shadow-md transition-all",
            isRecording
              ? "bg-rose-600 hover:bg-rose-700 text-white animate-pulse"
              : "bg-gradient-to-r from-[#1D4ED8] via-emerald-600 to-[#1E40AF] hover:from-emerald-500 hover:to-[#1D4ED8] text-white shadow-emerald-950/40",
          )}
          onClick={onToggleVoiceRecording}
        >
          {isRecording ? (
            <>
              <MicOff className="h-3.5 w-3.5 mr-1.5 animate-spin" />
              <span>Stop Dictation</span>
            </>
          ) : micActive && micStatus !== "denied" ? (
            <>
              <Mic className="h-3.5 w-3.5 mr-1.5" />
              <span>Voice Answer</span>
            </>
          ) : (
            <>
              <MessageSquare className="h-3.5 w-3.5 mr-1.5" />
              <span>Type Answer</span>
            </>
          )}
        </Button>
      </div>
    </div>
  );
}

/* ── Hardware Diagnostics & Permissions Helper Modal ── */
function DeviceTroubleshooterModal({
  isOpen,
  onClose,
  onRetryDevices,
  onUseStudioMode,
  cameraStatus,
  micStatus,
}: {
  isOpen: boolean;
  onClose: () => void;
  onRetryDevices: (explicit?: boolean) => void;
  onUseStudioMode: (savePreference?: boolean) => void;
  cameraStatus: "granted" | "denied" | "unavailable" | "prompt";
  micStatus: "granted" | "denied" | "unavailable" | "prompt";
}) {
  const [rememberChoice, setRememberChoice] = useState(true);
  const [activeTab, setActiveTab] = useState<"options" | "browser-guide">("options");

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      style={{ backdropFilter: "blur(12px)", backgroundColor: "rgba(0,0,0,0.75)" }}
      onClick={onClose}
    >
      <div
        className="relative w-[94vw] max-w-md max-h-[85vh] overflow-y-auto rounded-3xl border border-slate-700/80 bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950 p-4 sm:p-6 shadow-2xl text-slate-100"
        style={{ animation: "dialog-in 0.25s ease-out" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
              <SlidersHorizontal className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-display font-bold text-white">Device & Studio Settings</h3>
              <p className="text-xs text-slate-400">Configure how you'd like to practice your interview</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tab Switch */}
        <div className="grid grid-cols-2 gap-2 mb-4 p-1 bg-slate-950/60 rounded-xl border border-slate-800 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab("options")}
            className={cn(
              "py-1.5 px-3 rounded-lg font-semibold transition-all cursor-pointer",
              activeTab === "options"
                ? "bg-[#1D4ED8] text-white shadow-sm"
                : "text-slate-400 hover:text-slate-200",
            )}
          >
            Choose Mode
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("browser-guide")}
            className={cn(
              "py-1.5 px-3 rounded-lg font-semibold transition-all cursor-pointer flex items-center justify-center gap-1.5",
              activeTab === "browser-guide"
                ? "bg-[#1D4ED8] text-white shadow-sm"
                : "text-slate-400 hover:text-slate-200",
            )}
          >
            <HelpCircle className="h-3.5 w-3.5" /> Browser Permissions
          </button>
        </div>

        {activeTab === "options" ? (
          <div className="space-y-4">
            {/* Studio Avatar Highlight Card (Recommended) — Learnify Logo Navy + Electric Blue + Cyan */}
            <div className="p-4 rounded-2xl bg-gradient-to-br from-[#0A1128] via-[#0E1938] to-[#0A1128] border border-[#00A6FB]/40 relative overflow-hidden group">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#1D4ED8]/25 border border-[#00A6FB]/35 flex items-center justify-center text-[#00A6FB] shrink-0 mt-0.5">
                  <Sparkles className="h-5 w-5 text-[#00A6FB]" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-white">Studio Avatar Mode</span>
                    <Badge className="bg-[#1D4ED8]/25 text-[#38BDF8] border-[#00A6FB]/35 text-[10px] py-0 px-2 font-semibold">
                      Recommended · Zero Setup
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                    Practice immediately with visual avatar, speech dictation & typing. No camera hardware or permissions needed.
                  </p>
                </div>
              </div>

              <Button
                onClick={() => {
                  onUseStudioMode(rememberChoice);
                  onClose();
                }}
                className="w-full mt-3.5 bg-gradient-to-r from-[#1D4ED8] via-[#0B5CFF] to-[#00A6FB] hover:from-[#1E40AF] hover:to-[#0284C7] text-white font-bold h-auto min-h-10 py-2 px-3 text-xs sm:text-sm rounded-xl shadow-lg shadow-[#0A1128]/60 cursor-pointer whitespace-normal text-center"
              >
                <Sparkles className="h-4 w-4 mr-1.5 shrink-0" />
                <span>Continue in Studio Avatar Mode</span>
              </Button>
            </div>

            {/* Hardware Status Cards */}
            <div className="space-y-2">
              <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-800/60 border border-slate-700/60 text-xs">
                <div className="flex items-center gap-2.5">
                  <Video className="h-4 w-4 text-[#00A6FB]" />
                  <div>
                    <p className="font-semibold text-slate-200">Webcam Hardware</p>
                    <p className="text-[11px] text-slate-400">
                      {cameraStatus === "granted"
                        ? "Camera allowed & active"
                        : cameraStatus === "denied"
                          ? "Permission blocked in browser"
                          : cameraStatus === "unavailable"
                            ? "No camera device detected"
                            : "Ready to request access"}
                    </p>
                  </div>
                </div>
                <Badge
                  variant="outline"
                  className={cn(
                    "text-[10px]",
                    cameraStatus === "granted"
                      ? "border-[#00A6FB]/45 text-[#38BDF8] bg-[#1D4ED8]/15"
                      : cameraStatus === "denied"
                        ? "border-rose-500/40 text-rose-400 bg-rose-500/10"
                        : "border-slate-600 text-slate-400 bg-slate-800",
                  )}
                >
                  {cameraStatus === "granted" ? "Active" : cameraStatus === "denied" ? "Blocked" : "Standby"}
                </Badge>
              </div>

              <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-800/60 border border-slate-700/60 text-xs">
                <div className="flex items-center gap-2.5">
                  <Mic className="h-4 w-4 text-[#00A6FB]" />
                  <div>
                    <p className="font-semibold text-slate-200">Microphone Hardware</p>
                    <p className="text-[11px] text-slate-400">
                      {micStatus === "granted"
                        ? "Microphone allowed & active"
                        : micStatus === "denied"
                          ? "Permission blocked in browser"
                          : micStatus === "unavailable"
                            ? "No microphone device detected"
                            : "Ready to request access"}
                    </p>
                  </div>
                </div>
                <Badge
                  variant="outline"
                  className={cn(
                    "text-[10px]",
                    micStatus === "granted"
                      ? "border-[#00A6FB]/45 text-[#38BDF8] bg-[#1D4ED8]/15"
                      : micStatus === "denied"
                        ? "border-rose-500/40 text-rose-400 bg-rose-500/10"
                        : "border-slate-600 text-slate-400 bg-slate-800",
                  )}
                >
                  {micStatus === "granted" ? "Active" : micStatus === "denied" ? "Blocked" : "Standby"}
                </Badge>
              </div>
            </div>

            {/* Re-detect Hardware Button */}
            <div className="pt-1">
              <Button
                variant="outline"
                onClick={() => {
                  onRetryDevices(true);
                }}
                className="w-full border-slate-700 bg-slate-800/80 hover:bg-slate-800 text-white font-semibold h-9 text-xs rounded-xl cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5 mr-1.5" /> Re-detect Camera & Microphone
              </Button>
            </div>

            {/* Remember choice checkbox */}
            <label className="flex items-center gap-2 text-xs text-slate-300 pt-1 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberChoice}
                onChange={(e) => setRememberChoice(e.target.checked)}
                className="rounded border-slate-700 bg-slate-800 text-[#1D4ED8] focus:ring-[#00A6FB]"
              />
              <span>Remember Studio Avatar Mode for future sessions</span>
            </label>
          </div>
        ) : (
          /* Browser Guide Tab */
          <div className="space-y-3.5 text-xs">
            <div className="p-3.5 rounded-2xl bg-[#1D4ED8]/12 border border-[#00A6FB]/25 text-slate-200 space-y-2">
              <p className="font-bold flex items-center gap-1.5 text-[#38BDF8] text-sm">
                <Info className="h-4 w-4" /> Quick Permission Checklist:
              </p>
              <div className="space-y-2 text-[11px] text-slate-300">
                <details className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 cursor-pointer" open>
                  <summary className="font-bold text-white hover:text-[#38BDF8] transition">
                    Chrome / Edge / Brave (Recommended)
                  </summary>
                  <ol className="list-decimal list-inside space-y-1 text-slate-300 mt-2 pl-1">
                    <li>Click the tune/lock settings icon on the left of your address bar.</li>
                    <li>Toggle <b>Camera</b> and <b>Microphone</b> to <b>Allow</b>.</li>
                    <li>Tap <b>Re-detect Devices</b> below to reconnect.</li>
                  </ol>
                </details>

                <details className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 cursor-pointer">
                  <summary className="font-bold text-white hover:text-[#38BDF8] transition">
                    Safari (macOS / iOS)
                  </summary>
                  <ol className="list-decimal list-inside space-y-1 text-slate-300 mt-2 pl-1">
                    <li>Choose <b>Safari &gt; Settings for This Website</b> (or AA button on iOS).</li>
                    <li>Change <b>Camera</b> and <b>Microphone</b> to <b>Allow</b>.</li>
                  </ol>
                </details>

                <details className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 cursor-pointer">
                  <summary className="font-bold text-white hover:text-[#38BDF8] transition">
                    Firefox
                  </summary>
                  <ol className="list-decimal list-inside space-y-1 text-slate-300 mt-2 pl-1">
                    <li>Click the permissions icon on the left of your address bar.</li>
                    <li>Clear any blocked status for Camera and Microphone.</li>
                  </ol>
                </details>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <Button
                onClick={() => {
                  onRetryDevices(true);
                }}
                className="flex-1 bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-bold h-9 text-xs rounded-xl cursor-pointer shadow-md"
              >
                <RefreshCw className="h-3.5 w-3.5 mr-1.5" /> Re-detect Devices
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  onUseStudioMode(rememberChoice);
                  onClose();
                }}
                className="flex-1 border-slate-600 bg-slate-800/90 hover:bg-slate-700 text-white font-semibold h-9 text-xs rounded-xl cursor-pointer"
              >
                Use Studio Avatar
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ── Main Interview Component ── */
export function InterviewPage({ embedded = false }: { embedded?: boolean }) {
  const generateQuestion = useServerFn(generateInterviewQuestion);
  const evaluateAnswer = useServerFn(evaluateInterviewAnswer);

  const [step, setStep] = useState<"setup" | "interview" | "results">(() => {
    return (typeof window !== "undefined" && (localStorage.getItem("interview_step") as any)) || "setup";
  });
  const [role, setRole] = useState(() => {
    return (typeof window !== "undefined" && localStorage.getItem("interview_role")) || "";
  });
  const [customRole, setCustomRole] = useState(() => {
    return (typeof window !== "undefined" && localStorage.getItem("interview_custom_role")) || "";
  });
  const [interviewerId, setInterviewerId] = useState<"priya" | "vikram" | "anjali" | "rishabh">(() => {
    return (
      (typeof window !== "undefined" &&
        (localStorage.getItem("interview_interviewer_id") as any)) ||
      "priya"
    );
  });
  const selectedInterviewer =
    HUMAN_INTERVIEWERS.find((i) => i.id === interviewerId) || HUMAN_INTERVIEWERS[0];
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">(() => {
    return (typeof window !== "undefined" && (localStorage.getItem("interview_difficulty") as any)) || "medium";
  });
  const [mode, setMode] = useState<"studio" | "video" | "voice" | "chat">(() => {
    if (typeof window !== "undefined") {
      const savedMode = localStorage.getItem("interview_mode") as any;
      if (savedMode && ["studio", "video", "voice", "chat"].includes(savedMode)) {
        return savedMode;
      }
      if (localStorage.getItem("interview_studio_avatar") === "true") {
        return "studio";
      }
    }
    return "studio";
  });

  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("interview_current_question");
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {}
      }
    }
    return null;
  });
  const [questionIndex, setQuestionIndex] = useState(() => {
    return (typeof window !== "undefined" && Number(localStorage.getItem("interview_question_index"))) || 0;
  });
  const [previousQuestions, setPreviousQuestions] = useState<string[]>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("interview_prev_questions");
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {}
      }
    }
    return [];
  });
  const [userAnswer, setUserAnswer] = useState(() => {
    return (typeof window !== "undefined" && localStorage.getItem("interview_user_answer")) || "";
  });
  const [evaluation, setEvaluation] = useState<Evaluation | null>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("interview_evaluation");
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {}
      }
    }
    return null;
  });
  const [loading, setLoading] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [scores, setScores] = useState<number[]>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("interview_scores");
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {}
      }
    }
    return [];
  });

  // Media Stream & Hardware Control States
  const [videoStream, setVideoStream] = useState<MediaStream | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [micActive, setMicActive] = useState(false);
  const [cameraStatus, setCameraStatus] = useState<"granted" | "denied" | "unavailable" | "prompt">("prompt");
  const [micStatus, setMicStatus] = useState<"granted" | "denied" | "unavailable" | "prompt">("prompt");
  const [candidateContext, setCandidateContext] = useState("");
  const fetchCareerDataFn = useServerFn(getCareerProfileData);
  const [studioAvatarMode, setStudioAvatarMode] = useState(() => {
    if (typeof window === "undefined") return true;
    const isSavedStudio = localStorage.getItem("interview_studio_avatar");
    if (isSavedStudio !== null) return isSavedStudio === "true";
    return true; // Default to studio avatar mode for instant zero-friction start
  });
  const [showTroubleshooter, setShowTroubleshooter] = useState(false);

  // Audio Level Analyser via Web Audio API
  const [audioLevel, setAudioLevel] = useState(0);

  // Dictation / Voice Input States
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [showTips, setShowTips] = useState(false);
  const [showExitDialog, setShowExitDialog] = useState(false);
  const [aiSpeaking, setAiSpeaking] = useState(false);

  const recognitionRef = useRef<any>(null);
  const synthRef = useRef<any>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const videoElementRef = useRef<HTMLVideoElement | null>(null);
  const recordingTimerRef = useRef<any>(null);

  const totalQuestions = 10;

  // Persist State to LocalStorage
  useEffect(() => {
    if (typeof window === "undefined") return;
    localStorage.setItem("interview_step", step);
    localStorage.setItem("interview_role", role);
    localStorage.setItem("interview_custom_role", customRole);
    localStorage.setItem("interview_difficulty", difficulty);
    localStorage.setItem("interview_mode", mode);
    localStorage.setItem("interview_interviewer_id", interviewerId);
    localStorage.setItem("interview_question_index", String(questionIndex));
    localStorage.setItem("interview_user_answer", userAnswer);
    localStorage.setItem("interview_studio_avatar", String(studioAvatarMode));
    if (currentQuestion) localStorage.setItem("interview_current_question", JSON.stringify(currentQuestion));
    if (previousQuestions) localStorage.setItem("interview_prev_questions", JSON.stringify(previousQuestions));
    if (evaluation) localStorage.setItem("interview_evaluation", JSON.stringify(evaluation));
    if (scores) localStorage.setItem("interview_scores", JSON.stringify(scores));
  }, [step, role, customRole, difficulty, mode, interviewerId, questionIndex, userAnswer, studioAvatarMode, currentQuestion, previousQuestions, evaluation, scores]);

  // Insert spectrum animation keyframes
  useEffect(() => {
    if (typeof document !== "undefined") {
      const id = "remotion-spectrum-styles";
      if (!document.getElementById(id)) {
        const style = document.createElement("style");
        style.id = id;
        style.textContent = `
          @keyframes spectrumPulse {
            0% { transform: scaleY(0.25); }
            50% { transform: scaleY(1.0); }
            100% { transform: scaleY(0.4); }
          }
          @keyframes dialog-in {
            from { opacity: 0; transform: scale(0.94) translateY(6px); }
            to { opacity: 1; transform: scale(1) translateY(0); }
          }
        `;
        document.head.appendChild(style);
      }
    }
  }, []);

  // Hydrate candidate profile skills/experience & check browser camera/mic permission states
  useEffect(() => {
    let active = true;
    fetchCareerDataFn({})
      .then((res: any) => {
        if (!active || !res) return;
        const cp = res.careerProfile;
        const sk = (res.skills || []).map((s: any) => s.skill_name).filter(Boolean);
        const parts = [
          cp?.headline ? `Headline: ${cp.headline}` : "",
          sk.length > 0 ? `Skills: ${sk.slice(0, 12).join(", ")}` : "",
          cp?.target_roles?.length ? `Target roles: ${cp.target_roles.join(", ")}` : "",
        ].filter(Boolean);
        if (parts.length > 0) setCandidateContext(parts.join(" | "));
      })
      .catch(() => {});

    if (typeof navigator !== "undefined" && navigator.permissions?.query) {
      navigator.permissions
        .query({ name: "camera" as PermissionName })
        .then((st) => {
          if (active && st.state === "granted") setCameraStatus("granted");
          else if (active && st.state === "denied") setCameraStatus("denied");
        })
        .catch(() => {});
      navigator.permissions
        .query({ name: "microphone" as PermissionName })
        .then((st) => {
          if (active && st.state === "granted") setMicStatus("granted");
          else if (active && st.state === "denied") setMicStatus("denied");
        })
        .catch(() => {});
    }

    return () => {
      active = false;
    };
  }, [fetchCareerDataFn]);

  // Initialize Speech Synthesis
  useEffect(() => {
    if (typeof window !== "undefined") {
      synthRef.current = window.speechSynthesis;
    }
  }, []);

  // Callback ref for HTMLVideoElement to ensure stream binding
  const setVideoRef = useCallback((node: HTMLVideoElement | null) => {
    videoElementRef.current = node;
    if (node && videoStream && cameraActive) {
      node.srcObject = videoStream;
      node.play().catch(() => {});
    }
  }, [videoStream, cameraActive]);

  // Bind video element whenever stream or cameraActive updates
  useEffect(() => {
    if (videoElementRef.current) {
      if (cameraActive && videoStream) {
        videoElementRef.current.srcObject = videoStream;
        videoElementRef.current.play().catch(() => {});
      } else {
        videoElementRef.current.srcObject = null;
      }
    }
  }, [videoStream, cameraActive]);

  // Web Audio API Audio Level Analyser
  useEffect(() => {
    if (!micActive || !videoStream) {
      setAudioLevel(0);
      return;
    }

    const audioTracks = videoStream.getAudioTracks();
    if (audioTracks.length === 0 || !audioTracks[0].enabled) {
      setAudioLevel(0);
      return;
    }

    let audioCtx: AudioContext | null = null;
    let analyser: AnalyserNode | null = null;
    let source: MediaStreamAudioSourceNode | null = null;
    let animId: number;

    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContextClass) {
        audioCtx = new AudioContextClass();
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 64;
        source = audioCtx.createMediaStreamSource(videoStream);
        source.connect(analyser);

        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        const updateLevel = () => {
          if (!analyser) return;
          analyser.getByteFrequencyData(dataArray);
          let sum = 0;
          for (let i = 0; i < dataArray.length; i++) {
            sum += dataArray[i];
          }
          const avg = sum / dataArray.length;
          setAudioLevel(Math.min(1, avg / 120));
          animId = requestAnimationFrame(updateLevel);
        };
        updateLevel();
      }
    } catch (e) {
      console.warn("Web Audio API analyser initialized with fallback:", e);
    }

    return () => {
      if (animId) cancelAnimationFrame(animId);
      if (source) source.disconnect();
      if (audioCtx && audioCtx.state !== "closed") {
        audioCtx.close().catch(() => {});
      }
    };
  }, [videoStream, micActive]);

  // Acquire & initialize devices when entering interview stage or retrying
  const initializeMediaDevices = useCallback(async (explicitRetry = false) => {
    if (typeof window === "undefined") return;

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraStatus("unavailable");
      setMicStatus("unavailable");
      setCameraActive(false);
      setStudioAvatarMode(true);
      if (explicitRetry) {
        toast.info("Media devices not supported in this browser. Studio Avatar Mode is active.", {
          id: "interview-media-unsupported",
        });
      }
      return;
    }

    let hasCamera = false;
    let hasMic = false;
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      hasCamera = devices.some((d) => d.kind === "videoinput");
      hasMic = devices.some((d) => d.kind === "audioinput");
    } catch {
      hasCamera = true;
      hasMic = true;
    }

    if (!hasCamera) setCameraStatus("unavailable");
    if (!hasMic) setMicStatus("unavailable");

    // In pure Text mode without explicit retry, stay quiet without claiming devices failed
    if (!explicitRetry && mode === "chat") {
      setCameraActive(false);
      setMicActive(false);
      setStudioAvatarMode(true);
      return;
    }

    try {
      const wantVideo = (mode === "video" || explicitRetry) && hasCamera;
      const wantAudio = (mode === "video" || mode === "voice" || mode === "studio" || explicitRetry) && hasMic;

      if (!wantVideo && !wantAudio) {
        setCameraActive(false);
        setMicActive(false);
        setStudioAvatarMode(true);
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: wantVideo ? { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "user" } : false,
        audio: wantAudio ? { echoCancellation: true, noiseSuppression: true } : false,
      });

      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = stream;
      setVideoStream(stream);

      const hasLiveVideo = stream.getVideoTracks().some((t) => t.readyState === "live");
      const hasLiveAudio = stream.getAudioTracks().some((t) => t.readyState === "live");

      setCameraActive(hasLiveVideo && mode === "video");
      if (!(hasLiveVideo && mode === "video")) {
        stream.getVideoTracks().forEach((t) => (t.enabled = false));
      }
      setStudioAvatarMode(!(hasLiveVideo && mode === "video"));
      if (hasLiveVideo) setCameraStatus("granted");

      setMicActive(hasLiveAudio);
      if (hasLiveAudio) setMicStatus("granted");

      if (explicitRetry) {
        toast.success(
          hasLiveVideo ? "Webcam & Microphone connected!" : "Microphone connected cleanly!",
          { id: "interview-connect-success" },
        );
      }
    } catch (err: any) {
      console.warn("Media init fallback to Studio Avatar:", err);
      if (err?.name === "NotAllowedError" || err?.name === "PermissionDeniedError") {
        if (mode === "video") setCameraStatus("denied");
        setMicStatus("denied");
      } else if (err?.name === "NotFoundError" || err?.name === "DevicesNotFoundError") {
        setCameraStatus("unavailable");
        setMicStatus("unavailable");
      }
      setCameraActive(false);
      setMicActive(false);
      setStudioAvatarMode(true);
      if (explicitRetry) {
        toast.error("Camera or microphone access is blocked in browser site settings.", {
          id: "interview-retry-blocked",
        });
      }
    }
  }, [mode]);

  useEffect(() => {
    if (step === "interview") {
      initializeMediaDevices(false);
    }
  }, [step, initializeMediaDevices]);

  // Clean up media tracks ONLY on component unmount
  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };
  }, []);

  // Toggle Camera cleanly (creates fresh MediaStream reference so <video> always attaches & plays)
  const toggleCamera = async () => {
    if (cameraActive) {
      streamRef.current?.getVideoTracks().forEach((track) => {
        track.enabled = false;
      });
      setCameraActive(false);
      setStudioAvatarMode(true);
      localStorage.setItem("interview_studio_avatar", "true");
      toast.info("Switched to Studio Candidate Avatar", { id: "interview-camera-toggle" });
      return;
    }

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        toast.info("Media devices not supported in this browser.", { id: "interview-camera-unsupported" });
        return;
      }

      const existingLiveVideo = (streamRef.current?.getVideoTracks() || []).filter((t) => t.readyState === "live");
      if (existingLiveVideo.length > 0 && streamRef.current) {
        existingLiveVideo.forEach((t) => (t.enabled = true));
        const nextStream = new MediaStream(streamRef.current.getTracks());
        streamRef.current = nextStream;
        setVideoStream(nextStream);
        setCameraActive(true);
        setStudioAvatarMode(false);
        setCameraStatus("granted");
        localStorage.setItem("interview_studio_avatar", "false");
        toast.success("Webcam HD opened!", { id: "interview-camera-connected" });
        return;
      }

      const camStream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "user" },
      });
      const videoTrack = camStream.getVideoTracks()[0];
      if (!videoTrack) throw new Error("No video track");

      const existingAudio = (streamRef.current?.getAudioTracks() || []).filter((t) => t.readyState === "live");
      const nextStream = new MediaStream([...existingAudio, videoTrack]);
      streamRef.current = nextStream;
      setVideoStream(nextStream);
      setCameraActive(true);
      setStudioAvatarMode(false);
      setCameraStatus("granted");
      localStorage.setItem("interview_studio_avatar", "false");
      toast.success("Webcam HD opened!", { id: "interview-camera-connected" });
    } catch (err: any) {
      setCameraActive(false);
      setStudioAvatarMode(true);
      if (err?.name === "NotAllowedError" || err?.name === "PermissionDeniedError") {
        setCameraStatus("denied");
        setShowTroubleshooter(true);
        toast.error("Camera blocked in browser permissions. Allow Camera in site settings.", {
          id: "interview-camera-blocked",
        });
      } else if (err?.name === "NotFoundError") {
        setCameraStatus("unavailable");
        toast.info("No physical webcam detected. Studio Avatar Mode remains active.");
      } else if (err?.name === "NotReadableError") {
        toast.warning("Camera is currently used by another app.");
      }
    }
  };

  // Toggle Microphone cleanly (always re-acquires live audio track when needed so unmuting always works!)
  const toggleMic = async () => {
    if (micActive) {
      streamRef.current?.getAudioTracks().forEach((t) => {
        t.enabled = false;
      });
      setMicActive(false);
      if (isRecording) stopVoiceRecognition();
      toast.info("Microphone muted", { id: "interview-mic-muted" });
      return;
    }

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        toast.error("Microphone API unavailable in this browser.");
        return;
      }

      const existingLiveAudio = (streamRef.current?.getAudioTracks() || []).filter((t) => t.readyState === "live");
      if (existingLiveAudio.length > 0 && streamRef.current) {
        existingLiveAudio.forEach((t) => (t.enabled = true));
        const nextStream = new MediaStream(streamRef.current.getTracks());
        streamRef.current = nextStream;
        setVideoStream(nextStream);
        setMicActive(true);
        setMicStatus("granted");
        toast.success("Microphone unmuted & active!", { id: "interview-mic-active" });
        return;
      }

      const micStream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      });
      const audioTrack = micStream.getAudioTracks()[0];
      if (!audioTrack) throw new Error("No audio track");

      const existingVideo = (streamRef.current?.getVideoTracks() || []).filter((t) => t.readyState === "live");
      const nextStream = new MediaStream([...existingVideo, audioTrack]);
      streamRef.current = nextStream;
      setVideoStream(nextStream);
      setMicActive(true);
      setMicStatus("granted");
      toast.success("Microphone unmuted & active!", { id: "interview-mic-active" });
    } catch (err: any) {
      setMicActive(false);
      if (err?.name === "NotAllowedError" || err?.name === "PermissionDeniedError") {
        setMicStatus("denied");
        setShowTroubleshooter(true);
        toast.error("Microphone permission blocked in browser site settings.", {
          id: "interview-mic-blocked",
        });
      } else {
        setMicStatus("unavailable");
        toast.info("Audio device unavailable — text response mode remains ready.");
      }
    }
  };

  // Human Interviewer Text-to-Speech
  const speakText = useCallback(
    (text: string) => {
      if (isMuted || !synthRef.current) return;
      try {
        synthRef.current.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 0.96;
        utterance.pitch = selectedInterviewer.gender === "female" ? 1.05 : 0.95;

        const voices = synthRef.current.getVoices?.() || [];
        if (voices.length > 0) {
          const preferredVoice = voices.find((v: any) =>
            selectedInterviewer.gender === "female"
              ? /female|samantha|zira|victoria|karen|google.*us.*female/i.test(v.name)
              : /male|david|alex|daniel|george|google.*us.*male/i.test(v.name),
          );
          if (preferredVoice) {
            utterance.voice = preferredVoice;
          }
        }

        utterance.onstart = () => setAiSpeaking(true);
        utterance.onend = () => setAiSpeaking(false);
        utterance.onerror = () => setAiSpeaking(false);

        synthRef.current.speak(utterance);
      } catch {
        setAiSpeaking(false);
      }
    },
    [isMuted, selectedInterviewer],
  );

  // Dictation / Voice Input Recognition
  const startVoiceRecognition = useCallback(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      toast.info("Voice transcription is not supported in this browser. You can type your answer directly.");
      textareaRef.current?.focus();
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = "en-US";

      let initialAnswer = userAnswer ? `${userAnswer.trim()} ` : "";
      let finalAccumulated = "";

      recognition.onresult = (event: any) => {
        let interim = "";
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          const text = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalAccumulated += (finalAccumulated ? " " : "") + text.trim();
          } else {
            interim += (interim ? " " : "") + text.trim();
          }
        }

        const combined = (initialAnswer + finalAccumulated + (interim ? " " + interim : "")).replace(/\s+/g, " ").trim();
        const words = combined.split(" ");
        const deduped: string[] = [];
        for (let w = 0; w < words.length; w++) {
          if (w === 0 || words[w].toLowerCase() !== deduped[deduped.length - 1]?.toLowerCase()) {
            deduped.push(words[w]);
          }
        }
        setUserAnswer(deduped.join(" "));
      };

      recognition.onerror = (event: any) => {
        setIsRecording(false);
        clearInterval(recordingTimerRef.current);
        if (event?.error === "not-allowed" || event?.error === "service-not-allowed") {
          setMicStatus("denied");
          toast.info("Microphone access blocked. Type your response in the box below.");
        } else if (event?.error === "no-speech") {
          toast.info("No speech detected. Speak clearly into your mic or type below.");
        }
      };

      recognition.onend = () => {
        setIsRecording(false);
        clearInterval(recordingTimerRef.current);
      };

      recognitionRef.current = recognition;
      recognition.start();
      setIsRecording(true);
      setRecordingSeconds(0);
      recordingTimerRef.current = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
      toast.success("Voice recording started. Speak your answer!");
    } catch (e: any) {
      console.warn("Voice recognition error:", e);
      setIsRecording(false);
      clearInterval(recordingTimerRef.current);
    }
  }, [userAnswer]);

  const stopVoiceRecognition = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
      recognitionRef.current = null;
    }
    setIsRecording(false);
    clearInterval(recordingTimerRef.current);
  }, []);

  const toggleVoiceRecording = () => {
    if (isRecording) {
      stopVoiceRecognition();
      toast.info("Voice recording saved to your answer box");
    } else {
      startVoiceRecognition();
    }
  };

  // Load question with AI generator (aware of custom roles & user profile skills) + rich domain presets
  const loadQuestion = useCallback(
    async (idx: number, explicitRole?: string) => {
      setLoading(true);

      const resolvedRoleLabel =
        explicitRole ||
        customRole.trim() ||
        JOB_ROLES.find((r) => r.id === role)?.label ||
        role ||
        "Software Engineer";
      const roleKey = getRoleKey(customRole.trim() || role || "Software Engineer");
      const presets = PRESET_QUESTIONS[roleKey];

      // For custom / specialized roles, prioritize AI-generated domain question; otherwise use role preset when available
      if (roleKey !== "custom" && !customRole.trim() && presets && presets[idx]) {
        setCurrentQuestion(presets[idx]);
        setPreviousQuestions((prev) => [...prev, presets[idx].question]);
        setLoading(false);
        speakText(presets[idx].question);
        return;
      }

      try {
        const res = await generateQuestion({
          data: {
            role: resolvedRoleLabel,
            mode,
            difficulty,
            questionIndex: idx,
            previousQuestions,
            candidateContext,
          },
        });

        const qObj: Question =
          res.question && typeof res.question === "object"
            ? res.question
            : typeof res.question === "string"
              ? {
                  question: res.question,
                  type: (res as any).type || "domain",
                  tips: (res as any).tips || (res as any).hints || [],
                  expectedPoints: (res as any).expectedPoints || (res as any).idealAnswerOutline || [],
                  followUp: (res as any).followUp || "",
                }
              : (res as any)?.questionText
                ? {
                    question: (res as any).questionText,
                    type: (res as any).type || "domain",
                    tips: (res as any).tips || [],
                    expectedPoints: (res as any).expectedPoints || [],
                    followUp: (res as any).followUp || "",
                  }
                : presets?.[idx % presets.length] || getDefaultQuestionForRole(resolvedRoleLabel, idx);

        if (qObj && qObj.question) {
          setCurrentQuestion(qObj);
          setPreviousQuestions((prev) => [...prev, qObj.question]);
          speakText(qObj.question);
        } else {
          const fallback = presets?.[idx % presets.length] || getDefaultQuestionForRole(resolvedRoleLabel, idx);
          setCurrentQuestion(fallback);
          setPreviousQuestions((prev) => [...prev, fallback.question]);
          speakText(fallback.question);
        }
      } catch (err: any) {
        console.warn("AI generation failed, using role preset:", err);
        const fallback = presets?.[idx % presets.length] || getDefaultQuestionForRole(resolvedRoleLabel, idx);
        setCurrentQuestion(fallback);
        setPreviousQuestions((prev) => [...prev, fallback.question]);
        speakText(fallback.question);
      } finally {
        setLoading(false);
      }
    },
    [role, customRole, mode, difficulty, previousQuestions, candidateContext, speakText],
  );

  const handleStart = () => {
    const chosenRole =
      customRole.trim() || JOB_ROLES.find((r) => r.id === role)?.label || role || "Software Engineer";
    setStep("interview");
    setQuestionIndex(0);
    setScores([]);
    setPreviousQuestions([]);
    setUserAnswer("");
    setEvaluation(null);
    loadQuestion(0, chosenRole);
  };

  const handleSubmitAnswer = async () => {
    if (!userAnswer.trim() || !currentQuestion) {
      toast.error("Please provide your answer before submitting");
      return;
    }

    setEvaluating(true);
    stopVoiceRecognition();

    try {
      const res = await evaluateAnswer({
        data: {
          role: role || customRole || "Software Engineer",
          question: currentQuestion.question,
          answer: userAnswer,
          expectedPoints: currentQuestion.expectedPoints,
          difficulty,
        },
      });

      const evalData = (res as any)?.evaluation || res;
      if (evalData && typeof evalData.score === "number") {
        setEvaluation(evalData);
        setScores((prev) => [...prev, evalData.score]);
        toast.success(`Answer evaluated: ${evalData.score}/100!`);
      } else {
        toast.error("Could not parse evaluation response. Please retry.");
      }
    } catch (err: any) {
      console.error("Evaluation service error:", err);
      toast.error("Evaluation service encountered an issue. Please try again.");
    } finally {
      setEvaluating(false);
    }
  };

  const handleNextQuestion = () => {
    if (questionIndex + 1 >= totalQuestions) {
      setStep("results");
      return;
    }
    setQuestionIndex((prev) => prev + 1);
    setCurrentQuestion(null);
    setEvaluation(null);
    setUserAnswer("");
    setShowTips(false);
    loadQuestion(questionIndex + 1);
  };

  const handleRestart = () => {
    if (videoStream) {
      videoStream.getTracks().forEach((track) => track.stop());
      setVideoStream(null);
    }
    setStep("setup");
    setCurrentQuestion(null);
    setEvaluation(null);
    setUserAnswer("");
    setScores([]);
    setQuestionIndex(0);
    setPreviousQuestions([]);
    setCameraActive(false);
  };

  // Helper to insert STAR Method Framework
  const insertStarPrompt = (section: string) => {
    const template = `\n[${section.toUpperCase()}]: `;
    setUserAnswer((prev) => `${prev.trim()}${template}`);
    textareaRef.current?.focus();
  };

  const avgScore =
    scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;

  // Download PDF Report
  const downloadInterviewPdf = async () => {
    try {
      const { jsPDF } = await import("jspdf");
      const doc = new jsPDF();
      doc.setFont("helvetica", "bold");
      doc.setFontSize(16);
      doc.text("AI Mock Interview Scorecard & Feedback Report", 15, 15);
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");

      let y = 25;
      doc.text(`Role: ${role || customRole || "Software Engineer"} (${difficulty.toUpperCase()} Level)`, 15, y);
      y += 6;
      doc.text(
        `Overall Score: ${avgScore}/100 | Grade: ${
          avgScore >= 80 ? "A+" : avgScore >= 70 ? "A" : avgScore >= 50 ? "B" : avgScore >= 30 ? "C" : "D"
        }`,
        15,
        y,
      );
      y += 6;
      doc.text(`Questions Answered: ${scores.length} / ${totalQuestions}`, 15, y);
      y += 8;

      doc.setDrawColor(200, 200, 200);
      doc.line(15, y, 195, y);
      y += 8;

      doc.setFont("helvetica", "bold");
      doc.text("QUESTION BY QUESTION BREAKDOWN:", 15, y);
      y += 8;

      scores.forEach((sc, i) => {
        if (y > 270) {
          doc.addPage();
          y = 15;
        }
        doc.setFont("helvetica", "bold");
        doc.text(`Question ${i + 1}: ${sc}/100 Match`, 15, y);
        y += 6;
      });

      doc.save(`Interview_Scorecard_${(role || customRole || "Career").replace(/\s+/g, "_")}.pdf`);
      toast.success("Interview PDF Report downloaded!");
    } catch {
      toast.error("Failed to generate PDF report download");
    }
  };

  // Download Word Document (.docx)
  const downloadInterviewWord = () => {
    const docHtml = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head><meta charset='utf-8'><title>Interview Scorecard</title>
      <style>body { font-family: Arial, sans-serif; line-height: 1.6; color: #111; max-width: 800px; margin: auto; padding: 20px; }</style>
      </head>
      <body>
        <h1>AI Mock Interview Scorecard — ${role || customRole || "Software Engineer"}</h1>
        <p><b>Average Score:</b> ${avgScore}/100</p>
        <p><b>Grade:</b> ${avgScore >= 80 ? "A+" : avgScore >= 70 ? "A" : avgScore >= 50 ? "B" : avgScore >= 30 ? "C" : "D"}</p>
        <p><b>Questions Evaluated:</b> ${scores.length}</p>
      </body>
      </html>
    `;
    const blob = new Blob(["\ufeff", docHtml], { type: "application/msword" });
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement("a"), {
      href: url,
      download: `Interview_Scorecard_${(role || customRole || "Career").replace(/\s+/g, "_")}.docx`,
    });
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Word Interview Transcript downloaded!");
  };

  // Download Text Report
  const downloadInterviewTxt = () => {
    const textContent = `AI MOCK INTERVIEW SCORECARD & REPORT
Role: ${role || customRole || "Software Engineer"}
Difficulty: ${difficulty.toUpperCase()}
Overall Score: ${avgScore}/100
Grade: ${avgScore >= 80 ? "A+" : avgScore >= 70 ? "A" : avgScore >= 50 ? "B" : avgScore >= 30 ? "C" : "D"}
Questions Evaluated: ${scores.length}

SCORES:
${scores.map((sc, i) => `Q${i + 1}: ${sc}/100`).join("\n")}
`;
    const blob = new Blob([textContent], { type: "text/plain;charset=utf-8" });
    const a = Object.assign(document.createElement("a"), {
      href: URL.createObjectURL(blob),
      download: `Interview_Scorecard_${(role || customRole || "Career").replace(/\s+/g, "_")}.txt`,
    });
    a.click();
    toast.success("Text Interview Report downloaded!");
  };

  // Word count & speech duration estimate
  const wordCount = userAnswer.trim() ? userAnswer.trim().split(/\s+/).length : 0;
  const estimatedSpeakMinutes = Math.max(1, Math.round(wordCount / 130));

  const mainContent = (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      {/* Studio Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-3xl bg-gradient-to-r from-[#0A1128] via-[#1E40AF] to-[#0A1128] border border-[#1D4ED8]/50 shadow-xl">
        <div className="flex items-center gap-3.5">
          <div className="h-12 w-12 rounded-2xl bg-white/15 border border-white/20 grid place-items-center shadow-lg shrink-0">
            <Briefcase className="h-6 w-6 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-white">
                Interview Prep Studio
              </h1>
              <Badge className="bg-white/15 text-emerald-100 border-white/25 text-[10px] font-semibold">
                AI 4.0 Pro
              </Badge>
            </div>
            <p className="text-emerald-100/90 text-xs sm:text-sm mt-0.5">
              Practice mock interviews with realistic AI interviewers, speech recognition &amp; instant scoring
            </p>
          </div>
        </div>

        {step === "interview" && (
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              className="h-8 text-xs font-semibold gap-1.5 border-white/25 bg-black/25 text-white hover:bg-black/40 hover:text-white cursor-pointer"
              onClick={() => setShowTroubleshooter(true)}
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-emerald-300" />
              <span>Devices</span>
            </Button>

            <Button
              size="sm"
              variant="outline"
              className="h-8 text-xs font-bold gap-1 text-rose-200 hover:text-white hover:bg-rose-600/80 border-rose-400/40 bg-rose-950/50 shrink-0 cursor-pointer"
              onClick={() => setShowExitDialog(true)}
            >
              <XCircle className="h-3.5 w-3.5" />
              <span>Exit Session</span>
            </Button>
          </div>
        )}
      </div>

      {/* ── STEP 1: SETUP SCREEN (Semantic high-contrast Light + Dark mode surfaces) ── */}
      {step === "setup" && (
        <div className="space-y-6">
          {/* Select Job Role */}
          <div className="rounded-3xl border border-border bg-card p-6 space-y-4 shadow-sm">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h2 className="font-display font-semibold text-foreground flex items-center gap-2 text-base">
                <Briefcase className="h-4 w-4 text-primary" /> 1. Select Target Job Role
              </h2>
              {role && (
                <span className="text-xs font-medium text-primary bg-primary/10 px-2.5 py-0.5 rounded-full border border-primary/30">
                  Selected: {JOB_ROLES.find((r) => r.id === role)?.label || customRole || role}
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {JOB_ROLES.map((r) => {
                const Icon = r.icon;
                const isSelected = role === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => {
                      setRole(r.id);
                      setCustomRole("");
                    }}
                    className={cn(
                      "p-4 rounded-2xl border text-left transition-all cursor-pointer relative group",
                      isSelected
                        ? "border-primary bg-primary/10 shadow-sm ring-2 ring-primary/40"
                        : "border-border bg-muted/30 hover:border-primary/40 hover:bg-muted/60",
                    )}
                  >
                    <Icon className={cn("h-6 w-6 mb-2.5 transition-colors", isSelected ? "text-primary" : "text-muted-foreground group-hover:text-foreground")} />
                    <span className="text-xs sm:text-sm font-bold block truncate text-foreground">{r.label}</span>
                    {isSelected && (
                      <span className="absolute top-3 right-3 w-2 h-2 rounded-full bg-primary animate-pulse" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="pt-2">
              <label className="text-xs font-semibold text-muted-foreground mb-1.5 block">
                Or type ANY custom role for interview preparation:
              </label>
              <Input
                placeholder="e.g. Social Media Marketing, Cloud Solutions Architect, Financial Analyst..."
                value={customRole}
                onChange={(e) => {
                  setCustomRole(e.target.value);
                  setRole(e.target.value);
                }}
                className="h-10 text-xs sm:text-sm font-medium rounded-xl bg-background border-border text-foreground placeholder:text-muted-foreground focus-visible:ring-primary"
              />
            </div>
          </div>

          {/* Select Mode */}
          <div className="rounded-3xl border border-border bg-card p-6 space-y-4 shadow-sm">
            <h2 className="font-display font-semibold text-foreground flex items-center gap-2 text-base">
              <MessageSquare className="h-4 w-4 text-primary" /> 2. Select Interview Mode
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {MODES.map((m) => {
                const Icon = m.icon;
                const isSelected = mode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMode(m.id as any)}
                    className={cn(
                      "p-4 rounded-2xl border text-center transition-all cursor-pointer",
                      isSelected
                        ? "border-primary bg-primary/10 shadow-sm ring-2 ring-primary/40"
                        : "border-border bg-muted/30 hover:border-primary/40 hover:bg-muted/60",
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-6 w-6 mx-auto mb-2 transition-colors",
                        isSelected ? "text-primary" : "text-muted-foreground",
                      )}
                    />
                    <span className="text-sm font-bold block text-foreground">{m.label}</span>
                    <span className="text-xs text-muted-foreground mt-0.5 block">{m.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Select Human AI Interviewer */}
          <div className="rounded-3xl border border-border bg-card p-6 space-y-4 shadow-sm">
            <div>
              <h2 className="font-display font-semibold text-foreground flex items-center gap-2 text-base">
                <Target className="h-4 w-4 text-primary" /> 3. Select Human AI Interviewer
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Choose an expert interviewer tailored to your target industry and technical depth.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {HUMAN_INTERVIEWERS.map((interviewer) => {
                const isSelected = interviewer.id === interviewerId;
                return (
                  <button
                    key={interviewer.id}
                    type="button"
                    onClick={() => setInterviewerId(interviewer.id)}
                    className={cn(
                      "p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between relative group",
                      isSelected
                        ? "border-primary bg-primary/10 shadow-sm ring-2 ring-primary/40"
                        : "border-border bg-muted/30 hover:border-primary/40 hover:bg-muted/60",
                    )}
                  >
                    <div className="flex items-center gap-3 mb-2.5">
                      <div className="w-12 h-12 rounded-full overflow-hidden border border-border bg-muted shrink-0">
                        <img
                          src={interviewer.avatarUrl}
                          alt={interviewer.name}
                          className="w-full h-full object-cover object-top"
                          onError={(e) => {
                            (e.currentTarget as HTMLElement).style.display = "none";
                          }}
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold truncate text-foreground">
                          {interviewer.name}
                        </p>
                        <p className="text-[11px] text-primary font-semibold truncate">
                          {interviewer.company}
                        </p>
                      </div>
                    </div>

                    <p className="text-[11px] text-muted-foreground line-clamp-2 mb-2.5">
                      {interviewer.bio}
                    </p>

                    <div className="flex items-center justify-between pt-2 border-t border-border text-[10px]">
                      <span className="font-semibold text-muted-foreground">{interviewer.badge}</span>
                      {isSelected ? (
                        <span className="text-primary font-bold flex items-center gap-1">
                          <Check className="h-3 w-3" /> Selected
                        </span>
                      ) : (
                        <span className="text-muted-foreground group-hover:text-foreground">
                          Select Lead
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Difficulty */}
          <div className="rounded-3xl border border-border bg-card p-6 shadow-sm">
            <h2 className="font-display font-semibold text-foreground mb-4 flex items-center gap-2 text-base">
              <Award className="h-4 w-4 text-primary" /> 4. Difficulty Level
            </h2>
            <div className="flex flex-wrap gap-3">
              {DIFFICULTIES.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setDifficulty(d.id as any)}
                  className={cn(
                    "px-6 py-2.5 rounded-xl border font-semibold text-xs transition-all cursor-pointer",
                    difficulty === d.id
                      ? "border-primary bg-primary/15 shadow-sm text-foreground ring-2 ring-primary/40"
                      : "border-border bg-muted/30 text-muted-foreground hover:border-primary/40 hover:text-foreground",
                  )}
                >
                  <span className={cn("px-2 py-0.5 rounded-md", d.color)}>{d.label}</span>
                </button>
              ))}
            </div>
          </div>

          <Button
            size="lg"
            onClick={handleStart}
            disabled={!role}
            className="w-full sm:w-auto h-12 px-8 font-display font-bold text-base rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg cursor-pointer"
          >
            Start Practice Interview <ChevronRight className="h-5 w-5 ml-1.5" />
          </Button>
        </div>
      )}

      {/* ── STEP 2: LIVE INTERVIEW STAGE ── */}
      {step === "interview" && (
        <div className="space-y-6">
          {/* Progress & Question Counter Bar */}
          <div className="flex items-center gap-3 bg-card border border-border p-3 rounded-2xl shadow-xs">
            <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#1D4ED8] to-emerald-500 rounded-full transition-all duration-500"
                style={{ width: `${((questionIndex + 1) / totalQuestions) * 100}%` }}
              />
            </div>
            <span className="text-xs text-foreground font-bold shrink-0">
              Question {questionIndex + 1} of {totalQuestions}
            </span>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-24 rounded-3xl border border-border bg-card">
              <div className="relative mb-4">
                <Loader2 className="h-10 w-10 animate-spin text-primary" />
                <Sparkles className="h-4 w-4 text-primary absolute -top-1 -right-1 animate-pulse" />
              </div>
              <p className="text-sm font-semibold text-foreground">
                {selectedInterviewer.name} is preparing your next question...
              </p>
              <p className="text-xs text-muted-foreground mt-1">Analyzing role criteria and difficulty curve</p>
            </div>
          ) : currentQuestion ? (
            <div className="space-y-5">
              {/* Remotion Broadcast Double Stage Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Real Human AI Interviewer Stage */}
                <HumanInterviewerDisplay
                  interviewer={selectedInterviewer}
                  aiSpeaking={aiSpeaking}
                  evaluating={evaluating}
                  isRecording={isRecording}
                  onReplayAudio={() => speakText(currentQuestion.question)}
                  isMuted={isMuted}
                  onToggleMute={() => setIsMuted(!isMuted)}
                />

                {/* Candidate Studio Stage */}
                <CandidateStudioDisplay
                  cameraActive={cameraActive}
                  micActive={micActive}
                  cameraStatus={cameraStatus}
                  micStatus={micStatus}
                  isRecording={isRecording}
                  recordingTime={recordingSeconds}
                  audioLevel={audioLevel}
                  videoRef={setVideoRef}
                  onToggleCamera={toggleCamera}
                  onToggleMic={toggleMic}
                  onToggleVoiceRecording={toggleVoiceRecording}
                  onOpenTroubleshooter={() => setShowTroubleshooter(true)}
                  studioAvatarMode={studioAvatarMode}
                  candidateName="Candidate Response"
                />
              </div>

              {/* Question Headline Card (accessible in Light + Dark mode) */}
              <div className="rounded-3xl border border-border bg-card p-6 shadow-sm">
                <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="outline" className="text-xs capitalize border-primary/30 bg-primary/10 text-primary font-bold">
                      {currentQuestion.type || "Domain"}
                    </Badge>
                    <Badge variant="outline" className="text-xs capitalize">
                      {customRole.trim() || JOB_ROLES.find((r) => r.id === role)?.label || role}
                    </Badge>
                    <Badge variant="outline" className="text-xs capitalize">
                      {difficulty}
                    </Badge>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowTips(!showTips)}
                      className={cn(
                        "text-xs font-semibold h-8 rounded-xl",
                        showTips ? "bg-amber-500/15 text-amber-600 dark:text-amber-300" : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <Lightbulb className="h-3.5 w-3.5 mr-1 text-amber-500" />
                      Hints & Tips
                    </Button>
                  </div>
                </div>

                <h3 className="text-base sm:text-lg font-display font-bold leading-relaxed text-foreground">
                  {currentQuestion.question}
                </h3>

                {showTips && currentQuestion.tips?.length > 0 && (
                  <div className="mt-4 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 animate-in fade-in slide-in-from-top-2">
                    <p className="text-xs font-bold text-amber-600 dark:text-amber-400 mb-2 flex items-center gap-1.5">
                      <Lightbulb className="h-3.5 w-3.5" /> Key Concepts to Cover:
                    </p>
                    <ul className="text-xs text-foreground/85 space-y-1 pl-1">
                      {currentQuestion.tips.map((tip, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <span className="text-amber-500 font-bold">•</span>
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Candidate Response Workspace */}
              {!evaluation && (
                <div className="rounded-3xl border border-border bg-card p-6 space-y-4 shadow-sm">
                  {/* STAR Method Insertion Helpers */}
                  <div className="flex items-center justify-between flex-wrap gap-2 text-xs">
                    <div className="flex items-center gap-1.5 text-muted-foreground flex-wrap">
                      <Sparkles className="h-3.5 w-3.5 text-primary" />
                      <span className="font-semibold text-foreground">STAR Structure:</span>
                      {(["Situation", "Task", "Action", "Result"] as const).map((starKey) => (
                        <button
                          key={starKey}
                          type="button"
                          onClick={() => insertStarPrompt(starKey)}
                          className="px-2 py-0.5 rounded-md bg-muted hover:bg-muted/80 text-foreground font-medium text-[11px] cursor-pointer"
                        >
                          {starKey}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                      <span>{wordCount} {wordCount === 1 ? "word" : "words"} (~{estimatedSpeakMinutes} min speech)</span>
                      {userAnswer && (
                        <button
                          type="button"
                          onClick={() => setUserAnswer("")}
                          className="text-rose-500 hover:text-rose-600 font-semibold cursor-pointer"
                        >
                          Clear Text
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Interactive Voice Dictation Visualizer (GlyphMoundVoiceInput) */}
                  {(isRecording || micActive) && micStatus !== "denied" && (
                    <div className="rounded-2xl overflow-hidden border border-[#1D4ED8]/35 bg-[#0A1128] p-1.5 shadow-sm">
                      <GlyphMoundVoiceInput
                        variant="dots"
                        isListening={isRecording}
                        liveTranscript={userAnswer}
                        onToggleListening={toggleVoiceRecording}
                        placeholder="Tap the mic button on the right to start voice dictation..."
                        listeningLabel="Recording your answer live..."
                      />
                    </div>
                  )}

                  {/* Textarea */}
                  <div className="space-y-1.5">
                    <Textarea
                      ref={textareaRef}
                      value={userAnswer}
                      onChange={(e) => setUserAnswer(e.target.value)}
                      onKeyDown={(e) => {
                        if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                          e.preventDefault();
                          if (userAnswer.trim() && !evaluating) {
                            handleSubmitAnswer();
                          }
                        }
                      }}
                      placeholder="Type your structured response here (Press Ctrl + Enter to submit), or click Voice Answer / Mic On to dictate..."
                      rows={6}
                      className="resize-none text-xs sm:text-sm bg-background border-border text-foreground placeholder:text-muted-foreground focus-visible:ring-primary rounded-2xl"
                    />
                    <div className="flex items-center justify-between px-1 text-[11px] text-muted-foreground font-mono">
                      <span>Shortcut: <b>Ctrl + Enter</b> to submit</span>
                      {micStatus === "denied" && (
                        <span className="text-amber-500 font-sans">
                          Text response mode active (mic blocked in browser)
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Submit Button */}
                  <Button
                    onClick={handleSubmitAnswer}
                    disabled={!userAnswer.trim() || evaluating}
                    className="w-full h-11 font-display font-bold text-sm rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm cursor-pointer"
                  >
                    {evaluating ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        <span>Evaluating Response...</span>
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4 mr-2" />
                        <span>Submit Answer for Evaluation</span>
                      </>
                    )}
                  </Button>
                </div>
              )}

              {/* ── Evaluation Results Card ── */}
              {evaluation && (
                <div className="rounded-3xl border border-border bg-card p-6 space-y-5 shadow-xl animate-in fade-in slide-in-from-bottom-3">
                  <div className="flex items-center justify-between border-b border-border pb-4">
                    <div>
                      <h3 className="font-display font-bold text-lg text-foreground">AI Evaluation Scorecard</h3>
                      <p className="text-xs text-muted-foreground">Feedback from {selectedInterviewer.name}</p>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <span
                          className={cn(
                            "text-3xl font-display font-black",
                            evaluation.score >= 80
                              ? "text-emerald-600 dark:text-emerald-400"
                              : evaluation.score >= 60
                                ? "text-emerald-600 dark:text-emerald-300"
                                : evaluation.score >= 40
                                  ? "text-amber-600 dark:text-amber-400"
                                  : "text-rose-600 dark:text-rose-400",
                          )}
                        >
                          {evaluation.score}
                        </span>
                        <span className="text-xs text-muted-foreground block font-semibold">/ 100 Match</span>
                      </div>
                    </div>
                  </div>

                  <p className="text-sm text-foreground/90 leading-relaxed bg-muted/50 p-4 rounded-2xl border border-border">
                    {evaluation.feedback}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {evaluation.strengths?.length > 0 && (
                      <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20">
                        <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400 mb-2 flex items-center gap-1.5">
                          <CheckCircle2 className="h-4 w-4" /> Demonstrated Strengths
                        </p>
                        <ul className="text-xs space-y-1.5 text-foreground/85">
                          {evaluation.strengths.map((s, i) => (
                            <li key={i} className="flex items-start gap-1.5">
                              <span className="text-emerald-600 dark:text-emerald-400 font-bold">•</span>
                              <span>{s}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {evaluation.improvements?.length > 0 && (
                      <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20">
                        <p className="text-xs font-bold text-amber-700 dark:text-amber-400 mb-2 flex items-center gap-1.5">
                          <Target className="h-4 w-4" /> Opportunities for Growth
                        </p>
                        <ul className="text-xs space-y-1.5 text-foreground/85">
                          {evaluation.improvements.map((s, i) => (
                            <li key={i} className="flex items-start gap-1.5">
                              <span className="text-amber-600 dark:text-amber-400 font-bold">•</span>
                              <span>{s}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  {evaluation.modelAnswer && (
                    <div className="p-4 rounded-2xl bg-muted/60 border border-border space-y-2">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                          <Sparkles className="h-3.5 w-3.5" /> Model Architect Answer:
                        </p>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            navigator.clipboard.writeText(evaluation.modelAnswer);
                            toast.success("Model answer copied to clipboard");
                          }}
                          className="h-6 text-[10px] text-muted-foreground hover:text-foreground"
                        >
                          <Copy className="h-3 w-3 mr-1" /> Copy Answer
                        </Button>
                      </div>
                      <p className="text-xs text-foreground/90 leading-relaxed">{evaluation.modelAnswer}</p>
                    </div>
                  )}

                  <Button
                    onClick={handleNextQuestion}
                    className="w-full h-11 font-display font-bold text-sm rounded-xl bg-gradient-to-r from-[#1D4ED8] via-emerald-600 to-[#1E40AF] hover:from-emerald-500 hover:to-[#1D4ED8] text-white shadow-lg cursor-pointer"
                  >
                    {questionIndex + 1 >= totalQuestions ? "See Final Scorecard" : "Advance to Next Question"}{" "}
                    <ChevronRight className="h-4 w-4 ml-1.5" />
                  </Button>
                </div>
              )}
            </div>
          ) : null}
        </div>
      )}

      {/* ── STEP 3: RESULTS SCORECARD ── */}
      {step === "results" && (
        <div className="space-y-6 animate-in fade-in">
          <div className="rounded-3xl border border-border bg-card p-8 text-center shadow-xl">
            <div className="w-16 h-16 rounded-3xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 mx-auto mb-4 shadow-md">
              <Award className="h-8 w-8" />
            </div>
            <h2 className="text-2xl sm:text-3xl font-display font-bold text-foreground mb-2">
              Interview Complete!
            </h2>
            <p className="text-muted-foreground text-sm mb-6">
              Executive performance report for {role || customRole || "Software Engineer"}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-md mx-auto mb-8">
              <div className="p-4 rounded-2xl bg-muted/50 border border-border">
                <p className="text-3xl font-display font-black text-emerald-600 dark:text-emerald-400">{avgScore}</p>
                <p className="text-xs text-muted-foreground mt-1 font-semibold">Average Match</p>
              </div>
              <div className="p-4 rounded-2xl bg-muted/50 border border-border">
                <p className="text-3xl font-display font-black text-foreground">{scores.length}</p>
                <p className="text-xs text-muted-foreground mt-1 font-semibold">Questions Covered</p>
              </div>
              <div className="p-4 rounded-2xl bg-muted/50 border border-border">
                <p
                  className={cn(
                    "text-3xl font-display font-black",
                    avgScore >= 80
                      ? "text-emerald-600 dark:text-emerald-400"
                      : avgScore >= 60
                        ? "text-emerald-600 dark:text-emerald-300"
                        : avgScore >= 40
                          ? "text-amber-600 dark:text-amber-400"
                          : "text-rose-600 dark:text-rose-400",
                  )}
                >
                  {avgScore >= 80 ? "A+" : avgScore >= 70 ? "A" : avgScore >= 50 ? "B" : avgScore >= 30 ? "C" : "D"}
                </p>
                <p className="text-xs text-muted-foreground mt-1 font-semibold">Executive Grade</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5 mb-8">
              <Button
                onClick={downloadInterviewPdf}
                className="bg-[#1D4ED8] hover:bg-emerald-700 text-white font-bold text-xs gap-1.5 rounded-full px-4"
              >
                <FileDown className="h-4 w-4" /> Download PDF Report
              </Button>
              <Button
                onClick={downloadInterviewWord}
                className="bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs gap-1.5 rounded-full px-4"
              >
                <FileText className="h-4 w-4" /> Word (.docx)
              </Button>
              <Button
                onClick={downloadInterviewTxt}
                variant="outline"
                className="font-bold text-xs gap-1.5 rounded-full px-4"
              >
                <Download className="h-4 w-4" /> Text (.txt)
              </Button>
            </div>

            <Button
              onClick={handleRestart}
              variant="secondary"
              className="font-display font-bold text-sm rounded-xl px-6"
            >
              <RotateCcw className="h-4 w-4 mr-2" /> Start New Interview
            </Button>
          </div>

          <div className="rounded-3xl border border-border bg-card p-6 shadow-md">
            <h3 className="font-display font-bold text-foreground mb-4">Question Breakdown</h3>
            <div className="space-y-3">
              {scores.map((score, i) => (
                <div key={i} className="flex items-center gap-3">
                  <span className="text-xs text-muted-foreground font-semibold w-24">Question {i + 1}</span>
                  <div className="flex-1 h-2.5 bg-muted rounded-full overflow-hidden">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all duration-500",
                        score >= 80
                          ? "bg-emerald-500"
                          : score >= 60
                            ? "bg-emerald-600"
                            : score >= 40
                              ? "bg-amber-500"
                              : "bg-rose-500",
                      )}
                      style={{ width: `${score}%` }}
                    />
                  </div>
                  <span className="text-xs font-bold text-foreground w-12 text-right">{score}/100</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );

  {/* Exit Confirmation Dialog */}
  const exitDialog = showExitDialog && (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      style={{ backdropFilter: "blur(12px)", backgroundColor: "rgba(0,0,0,0.8)" }}
      onClick={() => setShowExitDialog(false)}
    >
      <div
        className="relative w-full max-w-sm rounded-3xl border border-rose-500/30 bg-gradient-to-b from-slate-900 via-slate-900 to-rose-950/40 p-6 shadow-2xl text-slate-100"
        style={{ animation: "dialog-in 0.2s ease" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-400">
          <AlertTriangle className="h-7 w-7" />
        </div>
        <h3 className="text-center text-lg font-display font-bold text-white mb-1">Exit Interview?</h3>
        <p className="text-center text-xs text-slate-400 mb-6 leading-relaxed">
          Your progress for this interview session will be cleared. Are you sure you want to exit?
        </p>
        <div className="flex gap-3">
          <button
            className="flex-1 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-xs font-bold text-slate-200 transition hover:bg-slate-700 active:scale-95 cursor-pointer"
            onClick={() => setShowExitDialog(false)}
          >
            Continue Session
          </button>
          <button
            className="flex-1 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-rose-700 active:scale-95 cursor-pointer shadow-lg shadow-rose-950/50"
            onClick={() => {
              setShowExitDialog(false);
              stopVoiceRecognition();
              handleRestart();
              toast.info("Interview session ended");
            }}
          >
            Exit & Reset
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {embedded ? mainContent : <AppShell>{mainContent}</AppShell>}
      {exitDialog}
      <DeviceTroubleshooterModal
        isOpen={showTroubleshooter}
        onClose={() => setShowTroubleshooter(false)}
        onRetryDevices={(explicit) => initializeMediaDevices(explicit)}
        onUseStudioMode={(savePreference = true) => {
          if (videoStream) {
            videoStream.getVideoTracks().forEach((track) => track.stop());
          }
          setCameraActive(false);
          setStudioAvatarMode(true);
          setMode("studio");
          if (savePreference && typeof window !== "undefined") {
            localStorage.setItem("interview_studio_avatar", "true");
            localStorage.setItem("interview_mode", "studio");
          }
          toast.success("Studio Avatar Mode active! No camera required.", {
            id: "studio-avatar-active",
          });
        }}
        cameraStatus={cameraStatus}
        micStatus={micStatus}
      />
    </>
  );
}
