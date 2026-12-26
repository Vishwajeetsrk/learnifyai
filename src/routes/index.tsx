import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { lazy, Suspense, useMemo } from "react";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";

import {
  ArrowRight,
  Sparkles,
  Brain,
  BookOpen,
  Users,
  Trophy,
  Wallet,
  Bell,
  Zap,
  GraduationCap,
  MessageSquare,
  BarChart3,
  PlayCircle,
  Rocket,
  Star,
  Loader2,
} from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Button } from "@/components/ui/button";
import { Reveal, StaggerGroup, StaggerItem } from "@/components/Reveal";
import { getPlatformStats } from "@/lib/stats.functions";
import { ComparisonSection } from "@/components/interactive/ComparisonSection";
import { MobileAppBanner } from "@/components/interactive/MobileAppBanner";
import { WatchDemoModal } from "@/components/interactive/WatchDemoModal";
import { useState, useEffect } from "react";

const AiToolsShowcase = lazy(() =>
  import("@/components/AiToolsShowcase").then((m) => ({ default: m.AiToolsShowcase })),
);
const InteractiveDemo = lazy(() =>
  import("@/components/InteractiveDemo").then((m) => ({ default: m.InteractiveDemo })),
);
const AnimatedCounter = lazy(() =>
  import("@/components/AnimatedCounter").then((m) => ({ default: m.AnimatedCounter })),
);

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Learnify AI — #1 AI-Native Learning & Career OS in India" },
      {
        name: "description",
        content:
          "Learnify AI is India's leading AI learning OS. Master full-stack AI engineering, interactive courses, verified certificates, and career placement roadmaps.",
      },
      {
        name: "keywords",
        content:
          "Learnify AI, Learnify, LearnifyAI, Learnify India, AI Learning OS, AI Tutoring, Online Courses India, AI Certificates, Learnify AI Platform",
      },
      {
        name: "robots",
        content: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
      },
      { name: "author", content: "Learnify AI" },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "Learnify AI" },
      { property: "og:url", content: "https://www.learnifyai.in/" },
      { property: "og:title", content: "Learnify AI — #1 AI-Native Learning OS" },
      {
        property: "og:description",
        content:
          "Master AI engineering, interactive courses, verifiable certificates, and smart tutoring on Learnify AI.",
      },
      { property: "og:image", content: "https://www.learnifyai.in/logo.png" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Learnify AI — #1 AI-Native Learning OS" },
      {
        name: "twitter:description",
        content:
          "Master AI engineering, interactive courses, verifiable certificates, and smart tutoring on Learnify AI.",
      },
      { name: "twitter:image", content: "https://www.learnifyai.in/logo.png" },
    ],
    links: [{ rel: "canonical", href: "https://www.learnifyai.in/" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          name: "Learnify AI",
          operatingSystem: "Web Browser",
          applicationCategory: "EducationalApplication",
          url: "https://www.learnifyai.in",
          image: "https://www.learnifyai.in/logo.png",
          description:
            "India's leading AI-native learning platform with interactive courses, verified certificates, and career roadmaps.",
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: "4.9",
            reviewCount: "1280",
            ratingCount: "1280",
            bestRating: "5",
            worstRating: "1",
          },
          offers: {
            "@type": "Offer",
            price: "0",
            priceCurrency: "INR",
          },
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: [
            {
              "@type": "Question",
              name: "What is Learnify AI?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Learnify AI is India's premier AI-native learning and career operating system. It provides interactive courses, 1-on-1 AI tutoring embedded in every lesson, tamper-proof QR-verified digital certificates, and career placement roadmaps for students and tech professionals.",
              },
            },
            {
              "@type": "Question",
              name: "Are Learnify AI certificates verified and recognized by employers?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Yes, every certificate issued by Learnify AI includes a unique verification ID and a tamper-proof QR code. Recruiters and institutions can verify certificate authenticity instantly at learnifyai.in/verified-certificates, and certificates can be shared directly to LinkedIn licenses and resumes.",
              },
            },
            {
              "@type": "Question",
              name: "Is Learnify AI free for students?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Yes, Learnify AI offers a generous free tier that includes access to foundational courses, community study groups, and introductory AI tutoring sessions. Pro plans are available starting at ₹199/month with 18% GST invoices for unlimited AI interactions and masteries.",
              },
            },
            {
              "@type": "Question",
              name: "How does Learnify AI compare to Coursera or Udemy?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Unlike traditional video platforms, Learnify AI is AI-native: it features a 24/7 conversational AI tutor embedded in every lesson to answer doubts, generate custom practice quizzes, provide ATS resume matching, and guide Indian engineering students into high-paying tech careers.",
              },
            },
            {
              "@type": "Question",
              name: "What skills can I master on Learnify AI?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Learnify AI covers Full-Stack AI Engineering, Autonomous AI Agents (LangGraph & Python), React 19, Modern Cloud & DevOps, Machine Learning, System Design, and tech interview preparation.",
              },
            },
          ],
        }),
      },
    ],
  }),
  component: Index,
});

function Index() {
  const { t } = useTranslation();
  const [showWatchDemo, setShowWatchDemo] = useState(false);
  const [showStickyBar, setShowStickyBar] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 400) {
        setShowStickyBar(true);
      } else {
        setShowStickyBar(false);
      }
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const features = useMemo(
    () => [
      {
        icon: Brain,
        title: t("home.ecosystem.aiTutor.title"),
        desc: t("home.ecosystem.aiTutor.desc"),
      },
      {
        icon: BookOpen,
        title: t("home.ecosystem.smartNotes.title"),
        desc: t("home.ecosystem.smartNotes.desc"),
      },
      {
        icon: Trophy,
        title: t("home.ecosystem.gamified.title"),
        desc: t("home.ecosystem.gamified.desc"),
      },
      {
        icon: Users,
        title: t("home.ecosystem.creatorEconomy.title"),
        desc: t("home.ecosystem.creatorEconomy.desc"),
      },
      {
        icon: Wallet,
        title: t("home.ecosystem.wallet.title"),
        desc: t("home.ecosystem.wallet.desc"),
      },
      {
        icon: BarChart3,
        title: t("home.ecosystem.career.title"),
        desc: t("home.ecosystem.career.desc"),
      },
    ],
    [t],
  );

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />

      {/* HERO */}
      <section className="bg-hero relative overflow-hidden">
        <motion.div
          className="absolute -top-32 left-1/2 -translate-x-1/2 w-[800px] h-[800px] bg-[var(--gradient-glow)] pointer-events-none"
          animate={{ scale: [1, 1.08, 1], opacity: [0.7, 1, 0.7] }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        />
        <div className="container mx-auto px-6 pt-24 pb-32 relative">
          <div className="max-w-3xl mx-auto text-center">
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-border/60 bg-background/60 backdrop-blur text-xs font-medium text-muted-foreground mb-8 hover:border-primary/50 hover:bg-background/80 transition cursor-default"
            >
              <Sparkles className="h-3.5 w-3.5 text-primary animate-pulse" />
              {t("hero.badge")}
            </motion.div>
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
              className="font-display text-4xl sm:text-5xl md:text-7xl font-semibold tracking-tighter leading-[1.05]"
            >
              {t("hero.title")} <span className="text-gradient">{t("hero.titleHighlight")}</span>.
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.25 }}
              className="mt-6 text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto"
            >
              {t("hero.subtitle")}
            </motion.p>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.4 }}
              className="mt-10 flex flex-wrap items-center justify-center gap-3"
            >
              <Button
                asChild
                size="lg"
                className="bg-foreground text-background hover:bg-foreground/90 shadow-glow group hover:-translate-y-0.5 hover:shadow-lg transition-all"
              >
                <Link to="/signup">
                  {t("common.startFree")}
                  <ArrowRight className="ml-1 h-4 w-4 transition group-hover:translate-x-1" />
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={() => setShowWatchDemo(true)}
                className="hover:-translate-y-0.5 transition-all"
              >
                <PlayCircle className="mr-1.5 h-4 w-4" />
                {t("common.watchDemo")}
              </Button>
            </motion.div>
          </div>
        </div>
      </section>

      {/* INTERACTIVE DEMO */}
      <section id="demo" className="container mx-auto px-6 py-24 scroll-mt-24">
        <Reveal className="max-w-2xl mx-auto text-center mb-12">
          <p className="text-sm font-medium text-primary mb-3">{t("home.demo.badge")}</p>
          <h2 className="font-display text-4xl md:text-5xl font-semibold tracking-tight">
            {t("home.demo.title")}
          </h2>
          <p className="mt-4 text-muted-foreground text-lg">{t("home.demo.subtitle")}</p>
        </Reveal>
        <Reveal variant="scale" delay={0.1}>
          <Suspense
            fallback={
              <div className="flex items-center justify-center py-20">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            }
          >
            <InteractiveDemo />
          </Suspense>
        </Reveal>
      </section>

      {/* STATS */}
      <LiveStats />

      {/* FEATURES */}
      <section id="features" className="container mx-auto px-6 py-28">
        <Reveal className="max-w-2xl mb-16">
          <p className="text-sm font-medium text-primary mb-3">{t("home.ecosystem.badge")}</p>
          <h2 className="font-display text-4xl md:text-5xl font-semibold tracking-tight">
            {t("home.ecosystem.title")}
          </h2>
          <p className="mt-4 text-muted-foreground text-lg">{t("home.ecosystem.subtitle")}</p>
        </Reveal>
        <StaggerGroup className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((f) => (
            <StaggerItem key={f.title}>
              <motion.div
                whileHover={{ y: -6 }}
                transition={{ type: "spring", stiffness: 300, damping: 20 }}
                className="group p-7 rounded-2xl border border-border bg-card hover:border-primary/40 hover:shadow-card transition-all h-full"
              >
                <div className="h-11 w-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-5 group-hover:bg-primary group-hover:text-primary-foreground group-hover:scale-110 group-hover:rotate-3 transition-all duration-300">
                  <f.icon className="h-5 w-5" />
                </div>
                <h3 className="font-display font-semibold text-xl mb-2">{f.title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{f.desc}</p>
              </motion.div>
            </StaggerItem>
          ))}
        </StaggerGroup>
      </section>

      {/* COMMUNITY */}
      <section className="container mx-auto px-6 py-28">
        <Reveal className="max-w-2xl mx-auto text-center mb-12">
          <p className="text-sm font-medium text-primary mb-3">{t("home.community.badge")}</p>
          <h2 className="font-display text-4xl md:text-5xl font-semibold tracking-tight">
            {t("home.community.title")}
          </h2>
          <p className="mt-4 text-muted-foreground text-lg">{t("home.community.subtitle")}</p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Button
              asChild
              size="lg"
              className="bg-foreground text-background hover:bg-foreground/90 hover:-translate-y-0.5 transition-all"
            >
              <Link to="/cohorts">
                <Users className="mr-1.5 h-4 w-4" />
                {t("home.community.browseGroups")}
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="hover:-translate-y-0.5 transition-all"
            >
              <Link to="/community">
                <MessageSquare className="mr-1.5 h-4 w-4" />
                {t("home.community.communityFeed")}
              </Link>
            </Button>
          </div>
        </Reveal>
      </section>

      {/* AI TOOLS */}
      <section id="ai" className="relative">
        <div className="container mx-auto px-6 py-28">
          <Reveal variant="scale">
            <Suspense
              fallback={
                <div className="flex items-center justify-center py-20">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              }
            >
              <AiToolsShowcase />
            </Suspense>
          </Reveal>
        </div>
      </section>

      {/* CREATORS */}
      <section id="creators" className="container mx-auto px-6 py-28">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <Reveal variant="left">
            <p className="text-sm font-medium text-primary mb-3">{t("home.creators.badge")}</p>
            <h2 className="font-display text-4xl md:text-5xl font-semibold tracking-tight">
              {t("home.creators.title")}
            </h2>
            <p className="mt-5 text-muted-foreground text-lg">{t("home.creators.subtitle")}</p>
            <StaggerGroup className="mt-8 space-y-3" stagger={0.07}>
              {[
                t("home.creators.payouts"),
                t("home.creators.cohorts"),
                t("home.creators.aiAssistant"),
                t("home.creators.communitySpaces"),
              ].map((text) => (
                <StaggerItem key={text} variant="left">
                  <div className="flex items-start gap-3 text-sm">
                    <span className="mt-1 h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
                    <span>{text}</span>
                  </div>
                </StaggerItem>
              ))}
            </StaggerGroup>
            <Button
              asChild
              className="mt-10 bg-foreground text-background hover:bg-foreground/90 hover:-translate-y-0.5 transition-all"
            >
              <Link to="/apply-creator">{t("home.creators.applyCta")}</Link>
            </Button>
          </Reveal>
          <Reveal variant="right" delay={0.1}>
            <div className="relative">
              <CreatorShowcaseMetrics />
              <motion.div
                className="absolute -inset-4 -z-10 rounded-[2rem]"
                style={{ background: "var(--gradient-glow)" }}
                animate={{ opacity: [0.6, 1, 0.6] }}
                transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
              />
            </div>
          </Reveal>
        </div>
      </section>

      {/* COMPARISON MATRIX (BEFORE FINAL CTA) */}
      <ComparisonSection />

      {/* MOBILE APP BANNER */}
      <section className="container mx-auto px-6 py-20">
        <MobileAppBanner />
      </section>

      {/* WATCH DEMO MODAL */}
      <WatchDemoModal open={showWatchDemo} onOpenChange={setShowWatchDemo} />

      {/* Sticky Mobile Conversion Bar (CRO Quick Win) */}
      {showStickyBar && (
        <div className="fixed bottom-0 left-0 right-0 z-40 p-4 bg-background/80 backdrop-blur-lg border-t border-border/60 shadow-lg flex items-center justify-between animate-in slide-in-from-bottom duration-300 md:hidden">
          <div className="flex flex-col text-left">
            <span className="text-xs font-bold text-foreground">Learnify AI</span>
            <span className="text-[10px] text-muted-foreground">The AI-native learning OS</span>
          </div>
          <Button
            asChild
            size="sm"
            className="bg-foreground text-background hover:bg-foreground/90 font-bold px-4 py-2 rounded-xl"
          >
            <Link to="/signup">Start Free Trial</Link>
          </Button>
        </div>
      )}

      <SiteFooter />
    </div>
  );
}

function CreatorShowcaseMetrics() {
  const { data } = useQuery({
    queryKey: ["platform-stats"],
    queryFn: () => getPlatformStats(),
    refetchInterval: 15_000,
    refetchOnWindowFocus: true,
  });

  if (data && data.creatorShowcaseVisible === false) {
    return null;
  }

  const realCards =
    data?.creatorShowcaseCards ?? [
      {
        value: data ? data.totalXp.toLocaleString("en-IN") : "—",
        label: "Community XP",
      },
      {
        value: data ? `₹${data.monthlyRevenueInr.toLocaleString("en-IN")}` : "—",
        label: "Revenue (This Mo)",
      },
      {
        value: data ? data.learners.toLocaleString("en-IN") : "—",
        label: "Verified Members",
      },
      {
        value: data ? data.enrollments.toLocaleString("en-IN") : "—",
        label: "Course Enrollments",
      },
    ];

  return (
    <StaggerGroup
      className="aspect-square rounded-3xl border border-border bg-card shadow-card p-5 sm:p-8 grid grid-cols-2 gap-3 sm:gap-4"
      stagger={0.1}
    >
      {[Trophy, Wallet, Users, BarChart3].map((Icon, i) => (
        <StaggerItem key={i} variant="scale">
          <motion.div
            whileHover={{ y: -4, scale: 1.02 }}
            transition={{ type: "spring", stiffness: 300, damping: 18 }}
            className="rounded-2xl bg-secondary p-4 sm:p-6 flex flex-col justify-between h-full hover:bg-secondary/80 transition cursor-default"
          >
            <Icon className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
            <div>
              <div className="font-display text-xl sm:text-2xl font-semibold tabular-nums">
                {realCards[i]?.value ?? "—"}
              </div>
              <div className="text-[11px] sm:text-xs text-muted-foreground mt-1">
                {realCards[i]?.label ?? ""}
              </div>
            </div>
          </motion.div>
        </StaggerItem>
      ))}
    </StaggerGroup>
  );
}

function LiveStats() {
  const { t } = useTranslation();
  const { data } = useQuery({
    queryKey: ["platform-stats"],
    queryFn: () => getPlatformStats(),
    refetchInterval: 15_000,
    refetchOnWindowFocus: true,
  });

  const learners = data?.learners ?? 0;
  const creators = data?.creators ?? 0;
  const enrollments = data?.enrollments ?? 0;
  const certificates = data?.certificates ?? 0;

  const items: Array<{ value: number; suffix?: string; label: string; compact?: boolean }> = [
    { value: learners, label: t("home.stats.activeLearners"), suffix: "", compact: false },
    { value: creators, label: t("home.stats.creators"), suffix: "", compact: false },
    { value: enrollments, label: "Real-Time Enrollments", suffix: "", compact: false },
    { value: certificates, label: "Issued Certificates", suffix: "", compact: false },
  ];

  return (
    <section className="border-y border-border/60 bg-card">
      <div className="container mx-auto px-6 py-10 grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
        {items.map((s) => (
          <div key={s.label} className="group">
            <Suspense
              fallback={
                <span className="font-display text-3xl md:text-4xl font-semibold text-gradient inline-block">
                  0
                </span>
              }
            >
              <AnimatedCounter
                value={s.value}
                suffix={s.suffix ?? "+"}
                compact={s.compact ?? true}
                className="font-display text-3xl md:text-4xl font-semibold text-gradient inline-block transition-transform group-hover:scale-110"
              />
            </Suspense>
            <div className="text-sm text-muted-foreground mt-1">{s.label}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
