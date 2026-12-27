import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShieldCheck,
  FolderPlus,
  Film,
  Lock,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  BookOpen,
  PlayCircle,
  ExternalLink,
  RefreshCw,
  Copy,
  AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface GoogleDriveSetupGuideProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  connected?: boolean;
  googleEmail?: string;
  configuredRedirectUri?: string;
  onConnectClick?: () => void;
}

function GoogleDriveMark({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 87.3 78" className={className} aria-label="Google Drive">
      <path d="m6.6 66.85 3.85 6.65c.8 1.4 1.95 2.5 3.3 3.3l13.75-23.8h-27.5c0 1.55.4 3.1 1.2 4.5z" fill="#0066da" />
      <path d="m43.65 25-13.75-23.8c-1.35.8-2.5 1.9-3.3 3.3l-25.4 44a9.06 9.06 0 0 0 -1.2 4.5h27.5z" fill="#00ac47" />
      <path d="m73.55 76.8c1.35-.8 2.5-1.9 3.3-3.3l1.6-2.75 7.65-13.25c.8-1.4 1.2-2.95 1.2-4.5h-27.502l5.852 11.5z" fill="#ea4335" />
      <path d="m43.65 25 13.75-23.8c-1.35-.8-2.9-1.2-4.5-1.2h-18.5c-1.6 0-3.15.45-4.5 1.2z" fill="#00832d" />
      <path d="m59.8 53h-32.3l-13.75 23.8c1.35.8 2.9 1.2 4.5 1.2h50.8c1.6 0 3.15-.45 4.5-1.2z" fill="#2684fc" />
      <path d="m73.4 26.5-12.7-22c-.8-1.4-1.95-2.5-3.3-3.3l-13.75 23.8 16.15 28h27.45c0-1.55-.4-3.1-1.2-4.5z" fill="#ffba00" />
    </svg>
  );
}

const GUIDE_STEPS = [
  {
    id: "approve",
    step: "01",
    title: "Admin Approval & Zero Cross-Access Isolation",
    badge: "Role + HMAC Security",
    summary:
      "Only Admin-approved Creators and Coaches can link Drive. Each OAuth link uses a signed session token so no creator can ever read, list, or edit another user's Drive.",
    highlights: [
      "Strictly scoped to drive.file (Learnify-created folders & videos only)",
      "Your personal Google Docs, photos, and private folders stay 100% invisible",
      "Admin can view connection status & revoke/suspend access anytime",
    ],
  },
  {
    id: "folder",
    step: "02",
    title: "Automatic Course Folder & Live Rename",
    badge: "Auto Folder Sync",
    summary:
      "Learnify AI creates one master 'Learnify AI Courses' folder in your Drive, plus a dedicated subfolder for each course — automatically renamed whenever you rename the course.",
    highlights: [
      "Root folder: Google Drive / Learnify AI Courses /",
      "Subfolder: / <Your Course Name> (auto-updates on title change)",
      "Zero manual folder housekeeping across dozens of lessons",
    ],
  },
  {
    id: "upload",
    step: "03",
    title: "Upload 1080p/4K Lessons Direct to Drive",
    badge: "Zero Quota Limits",
    summary:
      "Pick any video in Lesson Editor → 'Upload to My Drive'. Learnify streams it straight into that course's Drive folder, sets read-only preview sharing, and attaches the smooth HD embed.",
    highlights: [
      "Works with large 1.45 GB+ videos without filling Supabase storage",
      "Automatic /preview adaptive player for desktop & mobile students",
      "Alternatively paste any existing Drive /view link or Unlisted YouTube URL",
    ],
  },
];

export function GoogleDriveSetupGuide({
  open,
  onOpenChange,
  connected,
  googleEmail,
  configuredRedirectUri,
  onConnectClick,
}: GoogleDriveSetupGuideProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const current = GUIDE_STEPS[activeIdx];
  const liveOriginCallback =
    typeof window !== "undefined"
      ? `${window.location.origin.replace(/^https?:\/\/learnifyai\.in$/i, "https://www.learnifyai.in")}/api/google-drive/callback`
      : "https://www.learnifyai.in/api/google-drive/callback";
  const redirectUrisToWhitelist = Array.from(
    new Set(
      [
        configuredRedirectUri,
        liveOriginCallback,
        "https://www.learnifyai.in/api/google-drive/callback",
        "https://learnifyaitool.vercel.app/api/google-drive/callback",
        "http://localhost:8080/api/google-drive/callback",
      ].filter((u): u is string => Boolean(u)),
    ),
  );

  const copyUri = async (uri: string) => {
    await navigator.clipboard?.writeText(uri);
    toast.success("Copied redirect URI");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-1rem)] max-w-3xl max-h-[92dvh] overflow-y-auto p-0 rounded-2xl border border-[#DBEAFE] dark:border-[#1D4ED8]/30 bg-card shadow-2xl">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#0A1128] via-[#1E40AF] to-[#1D4ED8] p-5 text-[#F8FAFC] relative overflow-hidden">
          <div className="absolute -right-8 -top-8 w-40 h-40 rounded-full bg-[#FF8A45]/15 blur-2xl pointer-events-none" />
          <DialogHeader className="relative text-left space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#FF8A45]">
              <GoogleDriveMark className="h-4 w-4 shrink-0" />
              <span>Visual Integration Blueprint</span>
            </div>
            <DialogTitle className="text-lg sm:text-xl font-display font-bold text-white">
              How Creator Google Drive Sync &amp; Folder Automation Works
            </DialogTitle>
            <DialogDescription className="text-xs sm:text-sm text-[#DBEAFE]/90">
              Your private course vault — isolated per creator, auto-organized by course name, and ready for HD playback.
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="p-4 sm:p-6 space-y-5">
          {/* Interactive Infographic Flow Diagram */}
          <div className="rounded-2xl border border-border bg-muted/30 p-4 overflow-x-auto">
            <div className="min-w-[540px] flex items-center justify-between gap-2">
              {/* Node 1: Approved Creator */}
              <motion.div
                animate={{ scale: activeIdx === 0 ? 1.04 : 1 }}
                onClick={() => setActiveIdx(0)}
                className={cn(
                  "flex-1 cursor-pointer rounded-xl border p-3 text-center transition-all",
                  activeIdx === 0
                    ? "bg-[#1D4ED8]/12 border-[#1D4ED8] shadow-sm"
                    : "bg-card border-border/70 opacity-80 hover:opacity-100",
                )}
              >
                <div className="w-9 h-9 mx-auto rounded-lg bg-[#1D4ED8]/15 text-[#1D4ED8] flex items-center justify-center mb-1.5">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div className="text-xs font-bold">1. Verified Creator</div>
                <div className="text-[10px] text-muted-foreground mt-0.5">drive.file Sandbox</div>
              </motion.div>

              <motion.div
                animate={{ x: [0, 5, 0] }}
                transition={{ duration: 1.8, repeat: Infinity }}
                className="text-[#1D4ED8]"
              >
                <ArrowRight className="h-4 w-4" />
              </motion.div>

              {/* Node 2: Course Folder Sync */}
              <motion.div
                animate={{ scale: activeIdx === 1 ? 1.04 : 1 }}
                onClick={() => setActiveIdx(1)}
                className={cn(
                  "flex-1 cursor-pointer rounded-xl border p-3 text-center transition-all",
                  activeIdx === 1
                    ? "bg-[#1D4ED8]/12 border-[#1D4ED8] shadow-sm"
                    : "bg-card border-border/70 opacity-80 hover:opacity-100",
                )}
              >
                <div className="w-9 h-9 mx-auto rounded-lg bg-background border flex items-center justify-center mb-1.5">
                  <GoogleDriveMark className="h-5 w-5" />
                </div>
                <div className="text-xs font-bold">2. Course Folders</div>
                <div className="text-[10px] text-muted-foreground mt-0.5">Auto-Created &amp; Renamed</div>
              </motion.div>

              <motion.div
                animate={{ x: [0, 5, 0] }}
                transition={{ duration: 1.8, repeat: Infinity, delay: 0.4 }}
                className="text-[#FF8A45]"
              >
                <ArrowRight className="h-4 w-4" />
              </motion.div>

              {/* Node 3: Student Stream */}
              <motion.div
                animate={{ scale: activeIdx === 2 ? 1.04 : 1 }}
                onClick={() => setActiveIdx(2)}
                className={cn(
                  "flex-1 cursor-pointer rounded-xl border p-3 text-center transition-all",
                  activeIdx === 2
                    ? "bg-[#FF8A45]/12 border-[#FF8A45] shadow-sm"
                    : "bg-card border-border/70 opacity-80 hover:opacity-100",
                )}
              >
                <div className="w-9 h-9 mx-auto rounded-lg bg-[#FF8A45]/15 text-[#FF8A45] flex items-center justify-center mb-1.5">
                  <PlayCircle className="h-5 w-5" />
                </div>
                <div className="text-xs font-bold">3. HD Lesson Player</div>
                <div className="text-[10px] text-muted-foreground mt-0.5">Instant /preview Embed</div>
              </motion.div>
            </div>
          </div>

          {/* Live Folder Hierarchy Visual */}
          <div className="rounded-xl border border-[#DBEAFE] dark:border-border bg-gradient-to-br from-[#F8FAFC] to-emerald-50/40 dark:from-card dark:to-emerald-950/15 p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#1E40AF] dark:text-[#84D892] flex items-center gap-1.5">
                <FolderPlus className="h-3.5 w-3.5" /> Live Folder Structure Inside Your Drive
              </div>
              <div className="rounded-lg border bg-background/90 p-3 font-mono text-[11px] space-y-1.5 shadow-inner">
                <div className="flex items-center gap-2 font-semibold text-foreground">
                  <GoogleDriveMark className="h-3.5 w-3.5 shrink-0" />
                  <span>My Drive / Learnify AI Courses /</span>
                </div>
                <div className="pl-5 flex items-center gap-2 text-[#1D4ED8] dark:text-[#84D892]">
                  <span>├──</span>
                  <BookOpen className="h-3 w-3 shrink-0" />
                  <span>React 19 Full-Stack Mastery/</span>
                </div>
                <div className="pl-10 flex items-center gap-2 text-muted-foreground">
                  <span>└──</span>
                  <Film className="h-3 w-3 text-[#FF8A45] shrink-0" />
                  <span>lesson-01-intro.mp4</span>
                </div>
                <div className="pl-5 flex items-center gap-2 text-[#1D4ED8] dark:text-[#84D892]">
                  <span>└──</span>
                  <RefreshCw className="h-3 w-3 shrink-0" />
                  <span>Renamed Course Title/ (auto-sync!)</span>
                </div>
              </div>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-start gap-2">
                <Lock className="h-4 w-4 text-[#1D4ED8] shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-foreground">Strict Account Isolation</div>
                  <p className="text-muted-foreground leading-relaxed">
                    Your OAuth token is encrypted/isolated to your user ID only. Neither other creators nor admins can browse your personal Drive files.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Sparkles className="h-4 w-4 text-[#FF8A45] shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-foreground">Manual Drive Link Also Works</div>
                  <p className="text-muted-foreground leading-relaxed">
                    Upload to Drive, set <em>Anyone with the link → Viewer</em>, and paste the link — Learnify converts it automatically for smooth playback.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Step Details */}
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {GUIDE_STEPS.map((st, idx) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer border",
                    activeIdx === idx
                      ? "bg-[#1D4ED8] text-white border-[#1D4ED8] shadow-sm"
                      : "bg-muted/50 text-muted-foreground border-border hover:text-foreground",
                  )}
                >
                  Step {st.step}: {st.id === "approve" ? "Security" : st.id === "folder" ? "Folders" : "Upload & Play"}
                </button>
              ))}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={current.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className="rounded-xl border bg-card p-4 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-display font-bold text-sm sm:text-base">{current.title}</h4>
                  <Badge variant="outline" className="text-[10px] border-[#1D4ED8]/40 text-[#1D4ED8]">
                    {current.badge}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">{current.summary}</p>
                <ul className="space-y-1.5 pt-1">
                  {current.highlights.map((h) => (
                    <li key={h} className="flex items-start gap-2 text-xs">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#1D4ED8] shrink-0 mt-0.5" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* OAuth Redirect URI & Test User Fix Box */}
          <div className="rounded-xl border border-amber-500/35 bg-amber-500/5 p-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 font-bold text-amber-700 dark:text-amber-300">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>Seeing &ldquo;Access blocked: Error 400 redirect_uri_mismatch&rdquo;?</span>
              </div>
              <Badge variant="outline" className="text-[10px] border-amber-500/40 text-amber-700 dark:text-amber-300">
                Google Cloud Console Fix
              </Badge>
            </div>
            <p className="text-muted-foreground leading-relaxed">
              In Google Cloud Console → <strong>APIs &amp; Services → Credentials → OAuth 2.0 Client ID</strong>, add these exact URLs under <strong>Authorized redirect URIs</strong> (and add your Google email under <strong>OAuth consent screen → Test users</strong> if the app is in Testing status):
            </p>
            <div className="grid gap-1.5">
              {redirectUrisToWhitelist.map((uri) => (
                <div
                  key={uri}
                  className="flex items-center justify-between gap-2 rounded-lg border bg-background/90 px-2.5 py-1.5 font-mono text-[11px]"
                >
                  <span className="truncate">{uri}</span>
                  <button
                    type="button"
                    onClick={() => copyUri(uri)}
                    className="inline-flex items-center gap-1 text-[10px] font-sans font-semibold text-primary hover:underline shrink-0 cursor-pointer"
                  >
                    <Copy className="h-3 w-3" /> Copy
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Footer CTA */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t">
            <div className="text-xs text-muted-foreground flex items-center gap-2">
              {connected ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-[#1D4ED8]" />
                  <span>
                    Connected as <strong className="text-foreground">{googleEmail}</strong>
                  </span>
                </>
              ) : (
                <span>Ready to connect your own Google Drive securely?</span>
              )}
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              {!connected && onConnectClick && (
                <Button
                  type="button"
                  size="sm"
                  className="bg-[#1D4ED8] hover:bg-[#1E40AF] text-white gap-1.5"
                  onClick={() => {
                    onOpenChange(false);
                    onConnectClick();
                  }}
                >
                  <GoogleDriveMark className="h-3.5 w-3.5" />
                  Connect My Drive
                  <ExternalLink className="h-3 w-3" />
                </Button>
              )}
              <Button type="button" size="sm" variant="outline" onClick={() => onOpenChange(false)}>
                Close Guide
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
