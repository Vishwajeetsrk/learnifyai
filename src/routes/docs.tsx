import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import {
  BookOpen,
  Search,
  CheckCircle2,
  GraduationCap,
  UserCheck,
  Compass,
  Cpu,
  Sparkles,
  ShieldCheck,
  Code2,
  Terminal,
  Bot,
  Award,
  Users,
  Video,
  Wrench,
  Rocket,
  Wallet,
  Trophy,
  Layers,
  Eye,
  Calendar,
  ArrowRight,
  Lock,
  FolderSync,
  CreditCard,
  XCircle,
  MessageSquare,
  Database,
  PlayCircle,
} from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Logo } from "@/components/Logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PlatedTabBar, type PlatedTabItem } from "@/components/ui/plated-tab-bar";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/docs")({
  head: () => ({
    meta: [
      { title: "Documentation & Platform Guides — Learnify AI" },
      {
        name: "description",
        content:
          "Complete visual documentation for Learnify AI students, playground developers, creators, and coaches — covering AI credits, Razorpay billing, cancellations, Google Drive sync, and role security.",
      },
    ],
  }),
  component: DocsPage,
});

function GoogleDriveBrandIcon({ className = "h-5 w-5" }: { className?: string }) {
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

type TabId = "students" | "playground" | "ai" | "creators" | "coaches";

const DOC_TABS: PlatedTabItem<TabId>[] = [
  { id: "students", label: "Student Guide", icon: <GraduationCap className="h-3.5 w-3.5" /> },
  { id: "playground", label: "Playground & Tools", icon: <Code2 className="h-3.5 w-3.5" /> },
  { id: "ai", label: "AI & Learning", icon: <Bot className="h-3.5 w-3.5" /> },
  { id: "creators", label: "Creator Guide", icon: <UserCheck className="h-3.5 w-3.5" /> },
  { id: "coaches", label: "Coach Guide", icon: <Compass className="h-3.5 w-3.5" /> },
];

function InteractiveWorkflowBanner({
  title,
  what,
  why,
  steps,
}: {
  title: string;
  what: string;
  why: string;
  steps: { label: string; caption: string; icon: ReactNode }[];
}) {
  return (
    <div className="rounded-2xl border border-[#1D4ED8]/25 bg-gradient-to-br from-[#0A1128]/[0.04] via-card to-[#00A6FB]/[0.06] dark:from-[#0A1128]/70 dark:to-[#1D4ED8]/15 p-5 sm:p-6 space-y-5 shadow-sm">
      <div className="grid md:grid-cols-2 gap-4">
        <div className="space-y-1">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#1D4ED8] dark:text-[#00A6FB]">
            What It Is
          </div>
          <h2 className="text-lg sm:text-xl font-display font-bold">{title}</h2>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">{what}</p>
        </div>
        <div className="rounded-xl border border-border/70 bg-background/70 p-3.5 space-y-1">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#FF8A45]">
            Why It Matters
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">{why}</p>
        </div>
      </div>

      {/* Animated Visual Step Pipeline */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
        {steps.map((s, idx) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.3, delay: idx * 0.08 }}
            whileHover={{ y: -2 }}
            className="rounded-xl border border-border/80 bg-card p-3.5 flex items-start gap-3 shadow-xs"
          >
            <div className="h-9 w-9 rounded-lg bg-[#1D4ED8]/10 text-[#1D4ED8] dark:text-[#00A6FB] flex items-center justify-center shrink-0">
              {s.icon}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-foreground">
                0{idx + 1}. {s.label}
              </div>
              <p className="text-[11px] text-muted-foreground mt-0.5 leading-relaxed">{s.caption}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
  points,
  badge,
  children,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  points?: string[];
  badge?: string;
  children?: ReactNode;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.28 }}
      whileHover={{ y: -3 }}
      className="p-5 sm:p-6 rounded-2xl border border-border/80 bg-card shadow-sm hover:border-[#00A6FB]/45 hover:shadow-md transition-all flex flex-col justify-between"
    >
      <div>
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="w-10 h-10 rounded-xl bg-[#1D4ED8]/10 text-[#1D4ED8] dark:text-[#00A6FB] flex items-center justify-center shrink-0">
            {icon}
          </div>
          {badge && (
            <Badge variant="outline" className="text-[10px] border-[#00A6FB]/30 text-[#1D4ED8] dark:text-[#00A6FB]">
              {badge}
            </Badge>
          )}
        </div>
        <h3 className="text-base font-display font-bold mb-1.5">{title}</h3>
        <p className="text-xs text-muted-foreground leading-relaxed mb-3">{description}</p>
        {points && (
          <ul className="space-y-1.5 mb-2">
            {points.map((p) => (
              <li key={p} className="flex items-start gap-2 text-xs text-muted-foreground">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                <span>{p}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      {children}
    </motion.div>
  );
}

function StatPill({ value, label }: { value: string; label: string }) {
  return (
    <div className="group flex flex-col items-center px-5 py-4 rounded-xl border border-border/80 bg-card shadow-xs hover:border-[#00A6FB]/50 transition-all">
      <span className="text-2xl sm:text-3xl font-extrabold font-display bg-gradient-to-r from-[#1D4ED8] to-[#00A6FB] bg-clip-text text-transparent group-hover:scale-105 transition-transform">
        {value}
      </span>
      <span className="text-xs font-semibold text-muted-foreground mt-1 text-center">{label}</span>
    </div>
  );
}

interface SearchDocEntry {
  tab: TabId;
  tabLabel: string;
  title: string;
  summary: string;
}

const SEARCH_INDEX: SearchDocEntry[] = [
  {
    tab: "students",
    tabLabel: "Student Guide",
    title: "AI Tutor & Atomic Credits System",
    summary: "100 Free credits/mo, 10,000 Pro credits/mo, 25,000 Career Pro, auto-refund on failed requests.",
  },
  {
    tab: "students",
    tabLabel: "Student Guide",
    title: "Razorpay Billing, Anti-Duplicate Guard & 1-Click Cancel",
    summary: "Signature-verified UPI/Cards checkout, SAC 998431 18% GST invoices, instant cancel renewal.",
  },
  {
    tab: "students",
    tabLabel: "Student Guide",
    title: "QR Certificate Verification",
    summary: "Score >= 70% to mint cryptographic QR certificate with 1-click LinkedIn share.",
  },
  {
    tab: "students",
    tabLabel: "Student Guide",
    title: "Leaderboard & Daily Streaks",
    summary: "Weekly/all-time XP rankings, Bronze to Diamond levels, and achievement badges.",
  },
  {
    tab: "playground",
    tabLabel: "Playground & Tools",
    title: "Multi-Language Monaco Code Editor & Runners",
    summary: "17 languages executed across Judge0 CE, Wandbox, Piston, plus local Node VM and SQLite WASM.",
  },
  {
    tab: "playground",
    tabLabel: "Playground & Tools",
    title: "18+ Local Dev Tools, API Tester & AI Debug Panel",
    summary: "Zero-leak client utilities, Postman-style HTTP tester, 8-mode AI Debugger, and DSA problems.",
  },
  {
    tab: "ai",
    tabLabel: "AI & Learning",
    title: "AI Tutor, Context Agent, Flashcards & Community Hub",
    summary: "OpenRouter + Gemini + Groq fallback, smart lesson notes, and rich interactive community polls.",
  },
  {
    tab: "creators",
    tabLabel: "Creator Guide",
    title: "Creator Application, Rules, 80/20 Split & Isolated Google Drive Sync",
    summary: "70% Free / 80% Verified payout split on courses & Digital Store kits, strict account isolation, auto Learnify AI Courses Drive folders.",
  },
  {
    tab: "creators",
    tabLabel: "Creator Guide",
    title: "Digital Products & XP Marketplace (How You Earn 80%)",
    summary: "Sell downloadable ZIP kits, Notion trackers, Figma UI systems & eBooks in /store with automated 80% Wallet payouts.",
  },
  {
    tab: "coaches",
    tabLabel: "Coach Guide",
    title: "1-on-1 Coaching, Meet/Zoom Scheduling, Digital Store Kits & Isolation",
    summary: "Custom hourly rates, 80% payout split on sessions & Store interview kits, confidential student bookings & roadmaps.",
  },
];

function DocsPage() {
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<TabId>("students");
  const [hoveredTab, setHoveredTab] = useState<TabId | null>(null);

  const searchMatches = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    return SEARCH_INDEX.filter(
      (entry) =>
        entry.title.toLowerCase().includes(q) ||
        entry.summary.toLowerCase().includes(q) ||
        entry.tabLabel.toLowerCase().includes(q),
    );
  }, [search]);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <SiteHeader />

      <main className="flex-1">
        {/* HERO */}
        <section className="relative overflow-hidden border-b border-border/70 bg-gradient-to-b from-[#0A1128]/[0.06] via-background to-background dark:from-[#0A1128] py-14 md:py-20">
          <div className="absolute -top-24 left-1/4 w-96 h-96 bg-[#1D4ED8]/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 right-1/4 w-96 h-96 bg-[#00A6FB]/10 rounded-full blur-3xl pointer-events-none" />

          <div className="container mx-auto px-6 text-center max-w-3xl relative">
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full border border-[#1D4ED8]/30 bg-[#1D4ED8]/10 text-[#1D4ED8] dark:text-[#00A6FB] text-xs font-semibold mb-5">
              <Logo markOnly height="h-4" />
              <span>Learnify AI Official Knowledge Base</span>
            </div>
            <h1 className="text-3xl md:text-5xl font-display font-bold tracking-tight">
              Learnify AI Documentation
            </h1>
            <p className="mt-4 text-muted-foreground text-base md:text-lg max-w-2xl mx-auto">
              Interactive visual blueprints explaining what each tool does, why it works that way, and step-by-step guides for Students, Creators, and Coaches.
            </p>

            <div className="relative max-w-xl mx-auto mt-8">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search AI credits, cancel renewal, Google Drive sync, Creator rules..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10 h-11 bg-card shadow-sm border-[#1D4ED8]/25 focus-visible:ring-[#00A6FB]"
              />
            </div>

            {/* Live Instant Search Matches across All Guides */}
            {search.trim() !== "" && (
              <div className="max-w-xl mx-auto mt-3 rounded-xl border bg-card p-3 text-left shadow-lg space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground px-1">
                  {searchMatches.length} matching guide{searchMatches.length === 1 ? "" : "s"}
                </div>
                {searchMatches.length === 0 ? (
                  <p className="text-xs text-muted-foreground px-1 py-1">
                    No direct guide matched &ldquo;{search}&rdquo;. Try &ldquo;credits&rdquo;, &ldquo;cancel&rdquo;, &ldquo;Drive&rdquo;, or &ldquo;Razorpay&rdquo;.
                  </p>
                ) : (
                  searchMatches.map((m) => (
                    <button
                      key={m.title}
                      type="button"
                      onClick={() => {
                        setActiveTab(m.tab);
                        setSearch("");
                      }}
                      className="w-full text-left p-2 rounded-lg hover:bg-[#1D4ED8]/8 transition flex items-start justify-between gap-2 cursor-pointer"
                    >
                      <div>
                        <div className="text-xs font-semibold text-foreground">{m.title}</div>
                        <div className="text-[11px] text-muted-foreground">{m.summary}</div>
                      </div>
                      <Badge variant="outline" className="text-[10px] shrink-0">
                        {m.tabLabel}
                      </Badge>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        </section>

        {/* CONTENT */}
        <section className="container mx-auto px-4 md:px-6 py-10 max-w-5xl space-y-8">
          {/* Unified Learnify PlatedTabBar for Docs Categories */}
          <div className="w-full overflow-hidden flex justify-start md:justify-center">
            <PlatedTabBar
              items={DOC_TABS}
              value={activeTab}
              hoveredValue={hoveredTab}
              onChange={(id) => setActiveTab(id)}
              onHover={setHoveredTab}
              ariaLabel="Documentation Sections"
            />
          </div>

          {/* STUDENT GUIDE */}
          {activeTab === "students" && (
            <div className="space-y-8">
              <InteractiveWorkflowBanner
                title="How the Learnify AI Career OS Works for Students"
                what="A unified learning workspace combining structured courses, context-aware AI tutoring, live coding sandboxes, Razorpay GST billing, and QR-verifiable certificates."
                why="Eliminates juggling 6 disconnected subscriptions — every course quiz, streak XP, AI session, and resume scan updates your canonical career profile automatically."
                steps={[
                  {
                    label: "Learn & Practice",
                    caption: "Watch HD video lessons (Drive / R2 / YouTube) and run code in the IDE.",
                    icon: <PlayCircle className="h-4 w-4" />,
                  },
                  {
                    label: "Pass >= 70% Quiz",
                    caption: "Unlock cryptographic QR certificates with public verification URLs.",
                    icon: <Award className="h-4 w-4" />,
                  },
                  {
                    label: "Transparent Billing",
                    caption: "100 Free monthly AI credits, Razorpay checkout, and 1-click cancellation.",
                    icon: <CreditCard className="h-4 w-4" />,
                  },
                ]}
              />

              <div className="grid md:grid-cols-2 gap-5">
                <FeatureCard
                  icon={<Sparkles className="h-5 w-5" />}
                  title="AI Tutor & Atomic Credits System"
                  badge="Auto-Refund Ledger"
                  description="Free tier accounts receive 100 free AI credits every month. Pro accounts receive 10,000 credits/mo and Career Pro receives 25,000 credits/mo via an atomic reserve-settle ledger."
                  points={[
                    "1 AI Tutor Question = 1 Credit",
                    "1 Resume / ATS Scan = 5 Credits",
                    "1 Mock Interview Evaluation = 8 Credits",
                    "Failed AI requests release reserved credits automatically",
                  ]}
                >
                  <div className="mt-3 pt-3 border-t border-border/60 flex flex-wrap gap-2">
                    <Badge variant="outline" className="text-[11px]">
                      Free: 100 Credits/mo
                    </Badge>
                    <Badge className="text-[11px] bg-[#1D4ED8] text-white">
                      Pro: 10,000 Credits/mo
                    </Badge>
                  </div>
                </FeatureCard>

                <FeatureCard
                  icon={<Wallet className="h-5 w-5" />}
                  title="Secure Razorpay Payments & 1-Click Cancel"
                  badge="18% GST · SAC 998431"
                  description="Every plan purchase is protected by server-side Razorpay signature verification, duplicate-subscription locking, and instant 1-click renewal cancellation."
                  points={[
                    "UPI, Cards, NetBanking & Student 20% discount support",
                    "Anti-duplicate check prevents double charging active plans",
                    "Cancel anytime in Settings -> Billing or on /pricing (access stays until period end)",
                    "Instant downloadable CGST 9% + SGST 9% PDF tax invoices",
                  ]}
                />

                <FeatureCard
                  icon={<ShieldCheck className="h-5 w-5" />}
                  title="QR Certificate Verification"
                  badge="Tamper-Proof"
                  description="Upon completing course requirements and scoring >= 70% in assessments, a cryptographic QR-coded certificate is minted automatically."
                  points={[
                    "Public verification link at /verify/<code>",
                    "1-Click 'Add to LinkedIn Profile' button",
                    "Admin-only template editing & official signature seal",
                  ]}
                />

                <FeatureCard
                  icon={<Trophy className="h-5 w-5" />}
                  title="Leaderboard & Achievements"
                  badge="Real-Time XP"
                  description="XP-based leaderboard ranking real learners with weekly/all-time tabs, Bronze-to-Diamond tiers, and 20+ unlockable badges."
                  points={[
                    "Earn XP from lessons, daily streaks & challenges",
                    "Weekly rankings highlight top active builders",
                    "Admin accounts excluded from competitive student rankings",
                  ]}
                />
              </div>

              <div>
                <h2 className="text-lg font-display font-bold mb-4">Platform Capabilities</h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <StatPill value="17" label="Programming Languages" />
                  <StatPill value="3" label="Execution Providers" />
                  <StatPill value="18+" label="Client-Side Dev Tools" />
                  <StatPill value="8" label="AI Debug Action Modes" />
                </div>
              </div>

              <div className="rounded-2xl border border-[#1D4ED8]/25 bg-gradient-to-r from-[#1D4ED8]/10 to-[#00A6FB]/10 p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div>
                  <h3 className="font-display font-bold text-lg">Ready to experience it all?</h3>
                  <p className="text-sm text-muted-foreground">
                    Start free with 100 monthly AI credits — no credit card required.
                  </p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <Button asChild className="bg-[#1D4ED8] hover:bg-[#1E40AF] text-white">
                    <Link to="/signup">Create Free Account</Link>
                  </Button>
                  <Button asChild variant="outline">
                    <Link to="/pricing" search={{ subscribe: undefined } as any}>
                      Compare Plans
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* PLAYGROUND & CODE TOOLS */}
          {activeTab === "playground" && (
            <div className="space-y-8">
              <InteractiveWorkflowBanner
                title="Browser-First Code Playground & 18+ Engineering Utilities"
                what="A full Monaco IDE, multi-engine code runner, HTML/CSS/JS live previewer, SQLite WASM schema lab, HTTP API tester, and privacy-first developer utilities."
                why="Practice algorithms, test SQL queries, inspect JWTs, or debug REST webhooks without waiting for heavy local Docker installs."
                steps={[
                  {
                    label: "Write in Monaco",
                    caption: "17+ languages with IntelliSense, themes, and multi-file tabs.",
                    icon: <Code2 className="h-4 w-4" />,
                  },
                  {
                    label: "Run Anywhere",
                    caption: "Auto-fallback execution across Judge0 CE, Wandbox, Piston, and local VM.",
                    icon: <Terminal className="h-4 w-4" />,
                  },
                  {
                    label: "AI Debug & Apply",
                    caption: "Diagnose tracebacks, generate unit tests, or refactor in 1 click.",
                    icon: <Bot className="h-4 w-4" />,
                  },
                ]}
              />

              <div className="grid md:grid-cols-2 gap-5">
                <FeatureCard
                  icon={<Code2 className="h-5 w-5" />}
                  title="Multi-Language Code Editor"
                  description="Monaco editor with 17 languages — Python, JS, TS, Java, C++, Go, Rust, and more. Syntax highlighting, themes, font controls."
                />
                <FeatureCard
                  icon={<Terminal className="h-5 w-5" />}
                  title="Multi-Executor Code Runner"
                  description="Auto-fallback chain: Judge0 CE -> Wandbox -> Piston. JS/TS run locally via Node.js VM for instant results with stdout/stderr output."
                />
                <FeatureCard
                  icon={<Eye className="h-5 w-5" />}
                  title="Web Sandbox (HTML/CSS/JS)"
                  description="Split-pane editor with live iframe preview, real-time hot updates as you type, and responsive mobile/desktop viewport toggles."
                />
                <FeatureCard
                  icon={<Database className="h-5 w-5" />}
                  title="Database Playground (SQLite)"
                  description="In-browser SQLite powered by sql.js WASM. Run SQL queries and inspect schemas locally with instant persistence."
                />
                <FeatureCard
                  icon={<Wrench className="h-5 w-5" />}
                  title="18+ Local Dev Tools"
                  description="Image compressor, Base64, JWT decoder, UUID, SHA hash, password generator, color converter, regex tester, diff checker — all client-side."
                />
                <FeatureCard
                  icon={<Cpu className="h-5 w-5" />}
                  title="API Tester & AI Debug Panel"
                  description="Postman-style HTTP request runner plus 8 AI modes: Diagnose, Explain, Fix Errors, Optimize, Convert, Tests, Docs, and Generate."
                />
              </div>
            </div>
          )}

          {/* AI & LEARNING TOOLS */}
          {activeTab === "ai" && (
            <div className="space-y-8">
              <InteractiveWorkflowBanner
                title="AI Tutor, Career OS Agents & Interactive Community"
                what="Multi-provider AI routing across OpenRouter, Gemini, and Groq embedded directly inside courses, resume scanners, interview studios, and study flashcards."
                why="Automatic provider failover keeps AI tutoring fast and reliable, while every action strictly meters against your verified AI credit ledger."
                steps={[
                  {
                    label: "Reserve Credits",
                    caption: "Atomic check verifies your balance before inference starts.",
                    icon: <Lock className="h-4 w-4" />,
                  },
                  {
                    label: "Multi-Provider AI",
                    caption: "Routes across OpenRouter, Gemini & Groq with live context.",
                    icon: <Sparkles className="h-4 w-4" />,
                  },
                  {
                    label: "Learn & Save",
                    caption: "Structured summaries, flashcards, code checks & community polls.",
                    icon: <MessageSquare className="h-4 w-4" />,
                  },
                ]}
              />

              <div className="grid md:grid-cols-2 gap-5">
                <FeatureCard
                  icon={<Bot className="h-5 w-5" />}
                  title="AI Tutor (Learnify AI Chat)"
                  description="Context-aware conversational AI that explains concepts on the fly. Powered by OpenRouter with Gemini and Groq fallback."
                />
                <FeatureCard
                  icon={<Sparkles className="h-5 w-5" />}
                  title="Inline Course AI Agent"
                  description="Intelligent assistant embedded directly inside the course player for instant doubt-solving, code runs, and concept breakdowns."
                />
                <FeatureCard
                  icon={<Layers className="h-5 w-5" />}
                  title="AI Summary & Smart Flashcards"
                  description="Generate structured lesson summaries with key takeaways and interactive flip flashcards from any curriculum lesson."
                />
                <FeatureCard
                  icon={<Users className="h-5 w-5" />}
                  title="Rich Community Hub"
                  description="Share updates, create live polls, embed code or attachments with modern formatting, and collaborate with peers."
                />
              </div>
            </div>
          )}

          {/* CREATOR GUIDE */}
          {activeTab === "creators" && (
            <div className="space-y-8">
              <InteractiveWorkflowBanner
                title="Creator Studio, Google Drive Course Sync & Revenue Split"
                what="An isolated course-authoring portal (/creator & /studio) where approved educators build syllabi, organize HD lessons inside their own Google Drive, and earn Razorpay royalties."
                why="Creators stay 100% isolated inside their own account: nobody else can access your Google Drive files, course drafts, or wallet payouts."
                steps={[
                  {
                    label: "Apply & Get Approved",
                    caption: "Submit your Creator application (/apply-creator) for Admin review.",
                    icon: <UserCheck className="h-4 w-4" />,
                  },
                  {
                    label: "Link Private Drive",
                    caption: "OAuth (drive.file) creates Learnify AI Courses / <Course Title>.",
                    icon: <GoogleDriveBrandIcon className="h-4 w-4" />,
                  },
                  {
                    label: "Publish & Earn 80%",
                    caption: "Students enroll via Razorpay; earnings credit directly to your ledger.",
                    icon: <IndianRupeeBadge />,
                  },
                ]}
              />

              <div className="grid md:grid-cols-2 gap-4">
                <div className="p-5 rounded-2xl border bg-card space-y-2.5">
                  <div className="font-display font-bold text-sm text-[#1D4ED8] dark:text-[#00A6FB] flex items-center gap-2">
                    <Rocket className="h-4 w-4" /> Free Creator Tier
                  </div>
                  <ul className="text-xs space-y-1.5 text-muted-foreground">
                    {["Publish up to 1 free or paid course", "70% Revenue payout share", "Isolated Creator Studio & Drive folder sync"].map((p) => (
                      <li key={p} className="flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> {p}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="p-5 rounded-2xl border border-[#1D4ED8]/35 bg-gradient-to-br from-[#1D4ED8]/8 to-[#00A6FB]/8 space-y-2.5">
                  <div className="font-display font-bold text-sm text-[#1D4ED8] dark:text-[#00A6FB] flex items-center gap-2">
                    <Award className="h-4 w-4 text-[#FF8A45]" /> Verified Creator Tier
                  </div>
                  <ul className="text-xs space-y-1.5 text-muted-foreground">
                    {["Unlimited paid courses & cohorts", "80% Revenue payout share via Razorpay", "Verified Creator Badge & Featured Catalog Placement"].map((p) => (
                      <li key={p} className="flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> {p}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-5">
                <FeatureCard
                  icon={<FolderSync className="h-5 w-5" />}
                  title="Isolated Google Drive Course Vault"
                  badge="Zero Cross-Access"
                  description="Approved Creators link only their own Drive account. Learnify auto-creates & renames folders under Learnify AI Courses/, invisible to other creators or admins."
                />
                <FeatureCard
                  icon={<Video className="h-5 w-5" />}
                  title="Creator Studio & Auto-Complete"
                  description="Manage lessons, validate Drive/YouTube/R2 playback, auto-generate 8 MCQs + assignments, and organize live cohorts."
                />
                <FeatureCard
                  icon={<Wallet className="h-5 w-5" />}
                  title="Sell Digital Products & Earn 80% Royalty"
                  badge="Digital Store"
                  description="Publish downloadable code boilerplates, Figma UI systems, Notion templates, or interview PDFs right from Creator Hub (/creator)."
                  points={[
                    "Price in INR Wallet cash and/or learner XP points",
                    "80% of every Wallet sale credits automatically to your Wallet",
                    "Strict seller isolation — only you can edit or withdraw your items",
                  ]}
                />
              </div>

              <div className="flex justify-center">
                <Button asChild className="bg-[#1D4ED8] hover:bg-[#1E40AF] text-white gap-1.5">
                  <Link to="/apply-creator">
                    Apply to Be a Creator <ArrowRight className="w-4 h-4" />
                  </Link>
                </Button>
              </div>
            </div>
          )}

          {/* COACH GUIDE */}
          {activeTab === "coaches" && (
            <div className="space-y-8">
              <InteractiveWorkflowBanner
                title="1-on-1 Coaching & Mentorship Console"
                what="A dedicated mentorship workspace (/coaching) separated from student and creator flows, enabling verified coaches to host paid 1:1 sessions, Meet/Zoom calls, and client roadmaps."
                why="Coaches retain full schedule autonomy and an 80% mentorship payout split while booking records and private client roadmaps stay strictly scoped to that coach & mentee."
                steps={[
                  {
                    label: "Apply as Coach",
                    caption: "Share your domain expertise, LinkedIn & target rate (/apply-coach).",
                    icon: <Compass className="h-4 w-4" />,
                  },
                  {
                    label: "Set Availability",
                    caption: "Configure Google Meet / Zoom slots inside your Coach Console.",
                    icon: <Calendar className="h-4 w-4" />,
                  },
                  {
                    label: "Mentor & Earn 80%",
                    caption: "Run live reviews, message students & receive automated Razorpay payouts.",
                    icon: <ShieldCheck className="h-4 w-4" />,
                  },
                ]}
              />

              <div className="grid md:grid-cols-2 gap-4">
                <div className="p-5 rounded-2xl border bg-card space-y-2.5">
                  <div className="font-display font-bold text-sm text-[#1D4ED8] dark:text-[#00A6FB] flex items-center gap-2">
                    <Rocket className="h-4 w-4" /> Free Coach Tier
                  </div>
                  <ul className="text-xs space-y-1.5 text-muted-foreground">
                    {["Offer free 15-min discovery sessions", "Verified public mentorship profile page"].map((p) => (
                      <li key={p} className="flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> {p}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="p-5 rounded-2xl border border-[#FF8A45]/35 bg-gradient-to-br from-[#FF8A45]/10 to-amber-500/5 space-y-2.5">
                  <div className="font-display font-bold text-sm text-[#D9601A] dark:text-[#FF8A45] flex items-center gap-2">
                    <Award className="h-4 w-4" /> Paid / Verified Coach Tier
                  </div>
                  <ul className="text-xs space-y-1.5 text-muted-foreground">
                    {["Custom session rates (₹49–₹499+/hr)", "80% direct payout split to wallet", "Priority booking & client outcome roadmaps"].map((p) => (
                      <li key={p} className="flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> {p}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-5">
                <FeatureCard
                  icon={<Calendar className="h-5 w-5" />}
                  title="Scheduling & Meeting Integration"
                  description="Manage recurring weekly slots and host 1:1 sessions directly via Google Meet or Zoom links."
                />
                <FeatureCard
                  icon={<Lock className="h-5 w-5" />}
                  title="Strict Booking & Account Isolation"
                  description="Bookings, client roadmaps, and coaching payouts are filtered strictly by user ID — coaches never access each other's schedules or payouts."
                />
                <FeatureCard
                  icon={<Wallet className="h-5 w-5" />}
                  title="Publish Mentorship Toolkits in Digital Store"
                  badge="80% Payout"
                  description="Under Coaching -> Outcomes & Cohorts, verified Coaches can publish system design guides, mock interview checklists, and code kits."
                  points={[
                    "Earn 80% automatically on every Wallet purchase",
                    "Weekly Razorpay bank or UPI payout transfers",
                  ]}
                />
              </div>

              <div className="flex justify-center">
                <Button asChild className="bg-[#1D4ED8] hover:bg-[#1E40AF] text-white gap-1.5">
                  <Link to="/apply-coach">
                    Apply to Be a Coach <ArrowRight className="w-4 h-4" />
                  </Link>
                </Button>
              </div>
            </div>
          )}
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

function IndianRupeeBadge() {
  return <span className="font-bold text-sm">₹</span>;
}
