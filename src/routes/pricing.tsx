import { createFileRoute, Link, useNavigate, useSearch } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, useMemo } from "react";
import { LaunchOfferBanner } from "@/components/interactive/LaunchOfferBanner";
import { ROISavingsSection } from "@/components/interactive/ROISavingsSection";
import { CompetitorComparison } from "@/components/interactive/CompetitorComparison";
import { StudentJourney } from "@/components/interactive/StudentJourney";
import { MagnificationDock } from "@/components/interactive/MagnificationDock";
import { PricingComparisonTable } from "@/components/interactive/PricingComparisonTable";
import { usePublicSection } from "@/hooks/use-wcms-public";
import { useSiteSettings } from "@/hooks/use-site-settings";
import {
  Check,
  Loader2,
  Zap,
  Users,
  Rocket,
  Heart,
  ArrowRight,
  Sparkles,
  Star,
  Crown,
  Shield,
  CreditCard,
  ChevronDown,
  Play,
  Award,
  TrendingUp,
  Quote,
  GraduationCap,
  IndianRupee,
  Lock,
  Headphones,
  BarChart3,
  Briefcase,
  FileText,
  Mic,
  Map,
  Search,
  X,
  Tag,
  Receipt,
  Layers,
  User,
  MessageSquare,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FaqDrawer, type FaqCard } from "@/components/ui/faq-drawer";
import { getPublicFaqs } from "@/lib/admin-content.functions";
import { getStudentVerificationStatus } from "@/lib/student-verification.functions";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { useServerFn } from "@tanstack/react-start";
import {
  initiateCheckout,
  verifyClientPayment,
  cancelUserSubscription,
} from "@/lib/payments/payment.functions";
import { ContextualLegalNotice } from "@/components/legal/ContextualLegalNotice";
import { TestimonialsMarquee } from "@/components/ui/testimonials-with-marquee";
import { getPlatformStats } from "@/lib/stats.functions";
import { getApprovedPublicFeedback } from "@/lib/feedback.functions";
import { UserFeedbackModal } from "@/components/UserFeedbackModal";
import ReceiptPricing, { type ReceiptPlan } from "@/components/ui/receipt-pricing";

export const Route = createFileRoute("/pricing")({
  validateSearch: (s: Record<string, unknown>): { subscribe?: string; coupon?: string } => ({
    subscribe: s.subscribe as string | undefined,
    coupon: s.coupon as string | undefined,
  }),
  head: () => ({
    meta: [
      { title: "Pricing — Learnify AI" },
      {
        name: "description",
        content:
          "AI-Powered Learning, Career Growth, Certificates, Resume Building, Interview Preparation and Career Coaching — All in One Platform.",
      },
      { property: "og:title", content: "Pricing — Learnify AI" },
      {
        property: "og:description",
        content:
          "Simple, transparent pricing in INR with 18% GST tax invoices. Start free, upgrade when you're ready.",
      },
    ],
    links: [{ rel: "canonical", href: "https://www.learnifyai.in/pricing" }],
  }),
  component: PricingPage,
});

type Plan = {
  id: string;
  name: string;
  price_label: string;
  description: string | null;
  features: string[];
  cta_label: string;
  cta_to: string;
  highlighted: boolean;
  price_inr: number;
  interval: string | null;
  badge: string | null;
  color: string | null;
  ai_credits_monthly: number;
  max_courses: number;
  cashfree_plan_id: string | null;
  yearly_price?: number;
  is_custom_pricing?: boolean;
};

const loadRazorpay = () =>
  new Promise<boolean>((resolve) => {
    if (typeof window === "undefined") return resolve(false);
    if ((window as any).Razorpay) return resolve(true);
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

const PLAN_ICONS = [Zap, GraduationCap, Rocket, Briefcase, Users];

const DEFAULT_TIERS: Plan[] = [
  {
    id: "default-free",
    name: "Free",
    price_label: "Free",
    description: "Access all free courses, core AI learning tools, and community discussions.",
    features: [
      "Access to all Free courses",
      "100 AI credits / month",
      "Community & study group access",
      "Interactive code playgrounds",
      "Basic progress & quiz tracking",
      "Course notes & lesson summaries",
      "Email support",
    ],
    cta_label: "Get Started Free",
    cta_to: "/signup",
    highlighted: false,
    price_inr: 0,
    interval: null,
    badge: null,
    color: "#2563EB",
    ai_credits_monthly: 100,
    max_courses: 3,
    cashfree_plan_id: null,
  },
  {
    id: "default-student",
    name: "Student",
    price_label: "₹159",
    description: "Academic pricing for verified students: 20% off standard Pro pricing (₹159/mo vs ₹199/mo).",
    features: [
      "Access to all Free & Student courses",
      "10,000 AI credits / month",
      "Academic verification badge",
      "AI Tutor & dynamic study summaries",
      "Resume Builder with student templates",
      "ATS Compatibility scan",
      "Practice Mock Interviews",
      "Verified course completion certificates",
      "Priority email support",
    ],
    cta_label: "Verify & Subscribe",
    cta_to: "/verify-student",
    highlighted: false,
    price_inr: 159,
    yearly_price: 1336,
    interval: "month",
    badge: "Academic Discount",
    color: "#3B82F6",
    ai_credits_monthly: 10000,
    max_courses: -1,
    cashfree_plan_id: null,
  },
  {
    id: "default-pro",
    name: "Pro",
    price_label: "₹199",
    description: "For serious learners who want to master modern tech stacks and core career tools.",
    features: [
      "Access to all Standard courses & paths",
      "10,000 AI credits / month",
      "Interactive DOM Blueprints & labs",
      "24/7 AI Tutor with code analysis",
      "Resume Builder & ATS Scoring",
      "AI Career Coach & Mock Interviews",
      "Verifiable digital certificates",
      "Community discussion & challenges",
      "Priority support",
    ],
    cta_label: "Start Pro",
    cta_to: "/signup?plan=pro",
    highlighted: true,
    price_inr: 199,
    yearly_price: 1990,
    interval: "month",
    badge: "Most Popular",
    color: "#6366F1",
    ai_credits_monthly: 10000,
    max_courses: -1,
    cashfree_plan_id: null,
  },
  {
    id: "default-career-pro",
    name: "Career Pro",
    price_label: "₹499",
    description: "Job-seekers — everything in Pro plus 11-in-1 Career Studio suite & 25,000 AI credits.",
    features: [
      "Everything in Pro included",
      "25,000 AI credits / month",
      "11-in-1 Career Studio suite",
      "AI Mock Interview Simulator with recording & feedback",
      "Full Resume Builder with LaTeX/PDF export & ATS Scoring",
      "Portfolio Builder & LinkedIn Profile Optimizer",
      "Skill gap analysis & customized project roadmaps",
      "Template Mastery Studio & premium project designs",
      "Internship & job application tracker",
      "VIP 1-on-1 priority support",
    ],
    cta_label: "Become Job Ready",
    cta_to: "/signup?plan=career-pro",
    highlighted: false,
    price_inr: 499,
    yearly_price: 4990,
    interval: "month",
    badge: "Career-Focused",
    color: "#8B5CF6",
    ai_credits_monthly: 25000,
    max_courses: -1,
    cashfree_plan_id: null,
  },
  {
    id: "default-team",
    name: "Enterprise",
    price_label: "Custom",
    description: "Colleges & companies — seats, SSO, admin reporting, custom branding.",
    features: [
      "Custom seat volume & bulk student enrollment",
      "SSO (SAML, Okta, Google Workspace) & RBAC",
      "Institutional admin reporting & attendance tracking",
      "Custom white-label branding & custom domain",
      "Department-level analytics & completion reports",
      "Automated bulk certificate issuance via API",
      "Custom AI credit pool & model routing",
      "Dedicated account manager & SLA guarantee",
    ],
    cta_label: "Contact Sales",
    cta_to: "/contact?inquiry=enterprise",
    highlighted: false,
    price_inr: 0,
    interval: null,
    badge: null,
    color: "#7c3aed",
    ai_credits_monthly: 0,
    max_courses: -1,
    is_custom_pricing: true,
    cashfree_plan_id: null,
  },
];

const WHY_UPGRADE = [
  {
    icon: Zap,
    title: "Learn Faster",
    desc: "AI Tutor Available 24/7",
    color: "#2563EB",
  },
  {
    icon: TrendingUp,
    title: "Improve Scores",
    desc: "Personalized Study Plans",
    color: "#6366F1",
  },
  {
    icon: Briefcase,
    title: "Become Job Ready",
    desc: "Resume + ATS + Interview Tools",
    color: "#8B5CF6",
  },
  {
    icon: Rocket,
    title: "Launch Career",
    desc: "Roadmaps + Projects + Internships",
    color: "#10B981",
  },
];

const FAQ_CATEGORIES = ["Plans", "Billing", "Features", "Technical", "Students"] as const;

const FAQ_ITEMS: { q: string; a: string; category: string }[] = [
  {
    q: "Can I switch plans anytime?",
    a: "Yes! Upgrade or downgrade anytime. When you upgrade, you get immediate access. Downgrades take effect at the end of your billing cycle.",
    category: "Plans",
  },
  {
    q: "How do credits work?",
    a: "AI credits are used for tutoring, quiz generation, resume building, and career coaching. Credits refresh monthly. Unused credits don't roll over.",
    category: "Features",
  },
  {
    q: "What is your refund policy?",
    a: "Digital access and AI credits are provisioned immediately upon purchase. Routine refunds for change-of-mind purchases are not provided, but we review extraordinary issues (duplicate charges or system failure) via our fair exception review process.",
    category: "Billing",
  },
  {
    q: "Can colleges use Learnify?",
    a: "Yes! Our Enterprise plan is designed for coaching institutes, colleges, and companies. It includes admin dashboards, team management, bulk certificates, and SSO.",
    category: "Plans",
  },
  {
    q: "Is there a free tier?",
    a: "Yes! Our Free tier provides 100 AI credits monthly and access to free courses without requiring any payment method.",
    category: "Billing",
  },
  {
    q: "Can I download certificates?",
    a: "Yes! Pro and above plans include downloadable certificates in PDF format. You can share them directly on LinkedIn.",
    category: "Features",
  },
  {
    q: "Do certificates expire?",
    a: "No, your certificates never expire. They're permanently stored and verifiable via a unique link.",
    category: "Features",
  },
  {
    q: "Do you offer student discounts?",
    a: "Yes! Verified students receive academic pricing with 20% savings. Submit verification with your college email.",
    category: "Students",
  },
  {
    q: "Is my payment information secure?",
    a: "Absolutely. Payments are processed securely through Razorpay, a RBI-authorized and PCI-DSS Level 1 compliant payment aggregator. We never store your card, UPI PIN, or bank credentials.",
    category: "Billing",
  },
  {
    q: "What devices does Learnify work on?",
    a: "Learnify works on any device with a modern browser — desktop, tablet, and mobile. All features are fully responsive.",
    category: "Technical",
  },
];

function PricingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { subscribe, coupon } = useSearch({ from: "/pricing" });
  const { data: cmsHero } = usePublicSection("pricing-hero");
  const { data: cmsFaq } = usePublicSection("pricing-faq");
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [selectedTestimonial, setSelectedTestimonial] = useState<any>(null);
  const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);
  const [origin, setOrigin] = useState("https://learnifyai.in");
  const { data: siteSettings } = useSiteSettings();
  const { data: platformStats } = useQuery({
    queryKey: ["platform-stats"],
    queryFn: () => getPlatformStats(),
    refetchInterval: 30_000,
  });
  const { data: approvedFeedback = [] } = useQuery({
    queryKey: ["approved-public-feedback"],
    queryFn: () => getApprovedPublicFeedback(),
    refetchInterval: 30_000,
  });
  const learnerCount = platformStats?.learners ?? 0;
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">("monthly");
  const [pricingPresentation, setPricingPresentation] = useState<"cards" | "receipt">("receipt");
  const [faqSearch, setFaqSearch] = useState("");
  const [faqCategory, setFaqCategory] = useState<string | null>(null);
  const [couponCode, setCouponCode] = useState("");
  const [legalAccepted, setLegalAccepted] = useState(false);
  const [confirmPlan, setConfirmPlan] = useState<Plan | null>(null);
  const [cancellingSub, setCancellingSub] = useState(false);

  useEffect(() => {
    if (coupon) {
      setCouponCode(coupon.toUpperCase());
    }
  }, [coupon]);

  const cmsFaqItems = cmsFaq?.content?.items ?? FAQ_ITEMS;
  const cmsFaqCategories = cmsFaq?.content?.categories ?? FAQ_CATEGORIES;
  const cmsTestimonialItems = useMemo(() => {
    return (approvedFeedback || []).map((item) => ({
      name: item.user_name || "Learner",
      role: item.user_role || "Learner",
      college: new Date(item.created_at).toLocaleDateString("en-IN", { month: "short", year: "numeric" }),
      rating: item.rating ?? 5,
      review: item.message,
      achievement: item.subject || "Verified Feedback",
      avatar: item.user_avatar || undefined,
    }));
  }, [approvedFeedback]);
  const cmsHeroContent = cmsHero?.content;

  const faqCategories = useMemo(() => {
    const cats = new Set<string>();
    cmsFaqItems.forEach((item: any) => (item.category ? cats.add(item.category) : null));
    return Array.from(cats);
  }, [cmsFaqItems]);
  const doInitiateCheckout = useServerFn(initiateCheckout);
  const doVerifyPayment = useServerFn(verifyClientPayment);
  const doCancel = useServerFn(cancelUserSubscription);
  const getStudentStatusFn = useServerFn(getStudentVerificationStatus);

  const { data: studentStatus } = useQuery({
    enabled: !!user,
    queryKey: ["student-verification-status", user?.id],
    queryFn: () => getStudentStatusFn({ data: undefined }),
    staleTime: 60_000,
  });
  const isStudentVerified = Boolean(studentStatus?.verified);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  useEffect(() => {
    if (subscribe === "ok") {
      toast.success("Subscription verified and active! Welcome to Learnify AI.");
      navigate({ to: "/pricing", search: { subscribe: undefined }, replace: true });
      qc.invalidateQueries({ queryKey: ["my-subscription"] });
    }
  }, [subscribe]);

  const {
    data: tiers,
    isLoading,
    error,
  } = useQuery<Plan[]>({
    queryKey: ["pricing-plans"],
    queryFn: async ({ signal }) => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);
      try {
        const { data, error } = await supabase
          .from("pricing_plans")
          .select("*")
          .eq("active", true)
          .order("order_index", { ascending: true });
        if (error) throw error;
        const dbPlans: Plan[] = ((data ?? []) as any[]).map((p) => ({
          ...p,
          features: Array.isArray(p.features) ? p.features : [],
          price_inr: Number(p.price_inr || 0),
          max_courses: Number(p.max_courses ?? -1),
          ai_credits_monthly: Number(p.ai_credits_monthly || 0),
          price_label: (p.price_label || "").replace(/\/mo(nth)?$/i, ""),
        })) as Plan[];
        if (dbPlans && dbPlans.length > 0) {
          // Filter out plans where active === false or is_hidden === true (admin can hide/unhide any plan)
          const activeDbPlans = dbPlans.filter((p: any) => p.active !== false && p.is_hidden !== true);
          return activeDbPlans.map((p) => {
            const def = DEFAULT_TIERS.find((d) => d.name.toLowerCase() === p.name.toLowerCase());
            return {
              ...(def || {}),
              ...p,
              id: p.id,
              name: p.name,
              price_label: p.price_label || (p.price_inr <= 0 ? "Free" : `₹${p.price_inr}`),
              price_inr: typeof p.price_inr === "number" ? p.price_inr : (def?.price_inr ?? 0),
              yearly_price:
                typeof p.yearly_price === "number" ? p.yearly_price : (def?.yearly_price ?? Math.round((p.price_inr || 0) * 10)),
              interval: p.interval || def?.interval || null,
              features: Array.isArray(p.features) && p.features.length > 0 ? p.features : (def?.features || []),
            };
          });
        }
        return DEFAULT_TIERS;
      } finally {
        clearTimeout(timeout);
      }
    },
    retry: 1,
    retryDelay: 2000,
    staleTime: 120_000,
    gcTime: 300_000,
    placeholderData: DEFAULT_TIERS,
  });

  const receiptPlans: ReceiptPlan[] = useMemo(() => {
    return (tiers || DEFAULT_TIERS)
      .filter(
        (t: any) =>
          !t.is_custom_pricing &&
          t.price_label?.toLowerCase() !== "custom" &&
          t.name.toLowerCase() !== "enterprise" &&
          t.active !== false &&
          t.is_hidden !== true
      )
      .map((t) => {
        const isFree = t.price_inr <= 0;
        const annualPrice = isFree ? 0 : (t.yearly_price || Math.round(t.price_inr * 10));
        return {
          id: t.id,
          name: t.name,
          tagline: t.description || `${t.name} Membership`,
          monthly: t.price_inr,
          yearly: annualPrice,
          featured: t.highlighted,
          badge: t.badge || undefined,
          cta: isFree ? "Start Free" : (t.cta_label || `Choose ${t.name}`),
          items: [
            { label: "AI Credits", value: isFree ? "100 / Mo" : `${(t.ai_credits_monthly || 0).toLocaleString()} / Mo` },
            { label: "Courses", value: t.max_courses === -1 ? "All Access" : isFree ? "Free Catalog" : `${t.max_courses} Courses` },
            { label: "Certificates", value: isFree ? "Preview" : "Verifiable PDF" },
            { label: "GST (18%)", value: "SAC 998431" },
            ...(t.features || []).slice(0, 3).map((f) => {
              const parts = f.split(" ");
              return {
                label: parts.slice(0, 2).join(" "),
                value: parts.slice(2, 5).join(" ") || "Included",
              };
            }),
          ],
        };
      });
  }, [tiers]);

  const calculatedSavingsPct = useMemo(() => {
    const paidList = (tiers || DEFAULT_TIERS).filter((t) => t.price_inr > 0);
    if (!paidList.length) return 30;
    const p = paidList[0];
    const annualSum = p.price_inr * 12;
    const yPrice = p.yearly_price || Math.round(annualSum * 0.7);
    return Math.max(Math.round((1 - yPrice / annualSum) * 100), 10);
  }, [tiers]);

  const currentSub = useQuery({
    enabled: !!user,
    queryKey: ["my-subscription", user?.id],
    queryFn: async () => {
      const { data } = await (supabase as any)
        .from("user_subscriptions")
        .select("*, plan:pricing_plans(*)")
        .eq("user_id", user!.id)
        .in("status", ["active", "cancellation_scheduled"])
        .maybeSingle();
      return data || null;
    },
  });

  const openConfirmModal = (planId: string) => {
    const matched = (tiers || DEFAULT_TIERS).find((t) => t.id === planId);
    if (!matched) return;
    if (!user) {
      toast.info("Sign in first to review your plan and proceed safely.");
      navigate({ to: "/login" });
      return;
    }
    setConfirmPlan(matched);
  };

  const handleSubscribe = async (planId: string, acceptBypass = false) => {
    if (!user) {
      navigate({ to: "/login" });
      return;
    }
    if (!legalAccepted && !acceptBypass) {
      toast.error("Please accept the Terms & Cancellation Policy inside the confirmation popup first.");
      return;
    }
    if (loadingPlan !== null) return; // Prevent double-click duplicate orders on client
    setLoadingPlan(planId);
    try {
      const checkout = await doInitiateCheckout({
        data: {
          planId,
          provider: "razorpay",
          couponCode: couponCode.trim() || undefined,
          billingCycle,
        },
      });

      if (checkout.free) {
        toast.success("Free plan activated! 100 monthly AI credits ready.");
        qc.invalidateQueries({ queryKey: ["my-subscription"] });
        return;
      }

      if (checkout.isEnterprise) {
        navigate({ to: "/contact", search: { inquiry: "enterprise" } as any });
        return;
      }

      if (checkout.provider === "razorpay" && checkout.keyId && (checkout.orderId || (checkout as any).subscriptionId)) {
        const scriptLoaded = await loadRazorpay();
        if (!scriptLoaded) {
          toast.error("Unable to load Razorpay payment SDK. Please refresh or try again.");
          return;
        }

        const isSubscription = Boolean(
          (checkout as any).subscriptionId ||
          (checkout.orderId && checkout.orderId.startsWith("sub_"))
        );
        const subId = (checkout as any).subscriptionId || (isSubscription ? checkout.orderId : undefined);

        const options: any = {
          key: checkout.keyId,
          name: "Learnify AI",
          description:
            checkout.discountAmount && checkout.discountAmount > 0
              ? `${checkout.notes?.planName || "Plan"} (Base: ₹${checkout.baseAmount} - ₹${checkout.discountAmount} discount)`
              : `${checkout.notes?.planName || "Plan"} Subscription`,
          remember_customer: false,
          notes: checkout.notes,
          theme: { color: "#1D4ED8" },
        };

        if (isSubscription) {
          options.subscription_id = subId;
        } else {
          options.order_id = checkout.orderId;
          options.amount = Math.round(checkout.amount * 100);
          options.currency = "INR";
        }

        options.handler = async function (response: any) {
          try {
            setLoadingPlan(planId);
            // Server-side verification & atomic activation (Invariant 1, 2, 16)
            const verified = await doVerifyPayment({
              data: {
                provider: "razorpay",
                orderId: response.razorpay_subscription_id || subId || checkout.orderId!,
                paymentId: response.razorpay_payment_id,
                signature: response.razorpay_signature,
                planId,
                billingCycle,
                amountInr: checkout.amount,
              },
            });
            if (verified.success) {
              setConfirmPlan(null);
              toast.success("Payment verified! Subscription active.");
              qc.invalidateQueries({ queryKey: ["my-subscription"] });
              navigate({ to: "/pricing", search: { subscribe: "ok" } as any });
            } else {
              toast.error(verified.message || "Payment verification incomplete.");
            }
          } catch (err: any) {
            toast.error(err?.message || "Failed to verify payment with server.");
          } finally {
            setLoadingPlan(null);
          }
        };

        options.modal = {
          ondismiss: function () {
            setLoadingPlan(null);
            toast.info("Checkout dismissed. You can retry anytime.");
          },
        };

        const rzp = new (window as any).Razorpay(options);
        rzp.open();
      } else if (checkout.checkoutUrl) {
        window.location.href = checkout.checkoutUrl;
      } else {
        toast.success("Subscription requested. Check your billing dashboard.");
        qc.invalidateQueries({ queryKey: ["my-subscription"] });
      }
    } catch (e: any) {
      toast.error(e?.message || "Checkout failed");
    } finally {
      setLoadingPlan(null);
    }
  };

  const handleCancel = async () => {
    if (cancellingSub) return;
    setCancellingSub(true);
    try {
      const res = await doCancel({ data: {} });
      toast.success(res.message || "Subscription cancellation scheduled.");
      setConfirmPlan(null);
      qc.invalidateQueries({ queryKey: ["my-subscription"] });
    } catch (e: any) {
      toast.error(e?.message || "Cancel failed");
    } finally {
      setCancellingSub(false);
    }
  };

  const activePlanId = currentSub.data?.plan_id;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <SiteHeader />
      <LaunchOfferBanner />
      <main className="flex-1">
        {/* ========== HERO ========== */}
        <section className="relative overflow-hidden min-h-[90vh] flex items-center">
          <div className="absolute inset-0 -z-10">
            <div
              className="absolute inset-0 opacity-50"
              style={{
                background:
                  "radial-gradient(70% 50% at 50% 0%, color-mix(in oklab, var(--primary) 15%, transparent), transparent 70%)",
              }}
            />
            <div className="absolute top-20 left-[10%] w-72 h-72 rounded-full bg-blue-500/5 blur-3xl" />
            <div className="absolute bottom-10 right-[10%] w-80 h-80 rounded-full bg-purple-500/5 blur-3xl" />
            <div className="absolute top-1/3 right-[5%] w-48 h-48 rounded-full bg-indigo-500/5 blur-3xl" />
            <div className="absolute bottom-1/4 left-[5%] w-56 h-56 rounded-full bg-emerald-500/5 blur-3xl" />
          </div>

          {/* Floating UI elements */}
          <div className="absolute inset-0 -z-5 pointer-events-none overflow-hidden hidden lg:block">
            {[
              { icon: Sparkles, label: "AI Tutor", x: "8%", y: "15%", color: "#2563EB", delay: 0 },
              {
                icon: FileText,
                label: "Resume Builder",
                x: "85%",
                y: "20%",
                color: "#6366F1",
                delay: 1,
              },
              {
                icon: BarChart3,
                label: "ATS Checker",
                x: "6%",
                y: "60%",
                color: "#F59E0B",
                delay: 2,
              },
              {
                icon: Award,
                label: "Certificate",
                x: "88%",
                y: "55%",
                color: "#7c3aed",
                delay: 0.5,
              },
              { icon: Map, label: "Roadmap", x: "12%", y: "75%", color: "#10B981", delay: 1.5 },
              {
                icon: Mic,
                label: "Mock Interview",
                x: "82%",
                y: "75%",
                color: "#EC4899",
                delay: 2.5,
              },
            ].map((item) => (
              <div
                key={item.label}
                className="absolute flex items-center gap-1.5 bg-background/80 backdrop-blur-md border border-border/40 rounded-full px-3 py-1.5 shadow-sm transition-transform duration-200 hover:scale-105"
                style={{ left: item.x, top: item.y }}
              >
                <item.icon className="w-3 h-3" style={{ color: item.color }} />
                <span className="text-[10px] font-semibold whitespace-nowrap">{item.label}</span>
              </div>
            ))}
          </div>

          <div className="container mx-auto px-6 pt-20 pb-16 md:pt-28 md:pb-20 max-w-5xl text-center">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-background/60 backdrop-blur px-3 py-1 text-xs uppercase tracking-[0.18em] text-muted-foreground mb-6">
                {cmsHeroContent?.badge || "Pricing"}
              </div>
              <h1 className="font-display text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight leading-[1.1]">
                {cmsHeroContent?.headline1 || "Learn Smarter."}
                <br />
                <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 bg-clip-text text-transparent">
                  {cmsHeroContent?.headline2 || "Get Career Ready."}
                </span>
              </h1>
              <p className="mt-6 text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
                {cmsHeroContent?.subheadline ||
                  "AI Tutor, Resume Builder, ATS Checker, Mock Interviews, Certificates and Career Coaching — Everything You Need To Learn, Build Skills and Get Hired."}
              </p>
            </div>

            {/* Real-time database metrics */}
            <div className="flex flex-wrap justify-center gap-4 sm:gap-8 mt-10">
              {[
                {
                  icon: Users,
                  label: `${learnerCount.toLocaleString("en-IN")} Learners`,
                  sub: "Registered Profiles",
                  live: true,
                },
                {
                  icon: GraduationCap,
                  label: `${(platformStats?.certificates ?? 0).toLocaleString("en-IN")} Certificates`,
                  sub: "Issued & Verifiable",
                },
                {
                  icon: Layers,
                  label: `${(platformStats?.courses ?? 0).toLocaleString("en-IN")} Courses`,
                  sub: "Published Curriculum",
                },
                ...(platformStats?.averageRating && platformStats.approvedReviewsCount > 0
                  ? [
                      {
                        icon: Star,
                        label: `${platformStats.averageRating} Rating`,
                        sub: `${platformStats.approvedReviewsCount} Approved Reviews`,
                      },
                    ]
                  : [
                      {
                        icon: Briefcase,
                        label: "Career Focused",
                        sub: "Learning that leads to jobs",
                      },
                    ]),
              ].map(({ icon: Icon, label, sub, live }) => (
                <div key={label} className="flex items-center gap-3 text-left">
                  <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 relative">
                    <Icon className="h-5 w-5 text-primary" />
                    {live && (
                      <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    )}
                  </div>
                  <div>
                    <div className="text-sm font-semibold">{label}</div>
                    <div className="text-xs text-muted-foreground">{sub}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-10">
              <div className="transition-transform duration-200 hover:scale-105 active:scale-95">
                <Button
                  asChild
                  size="lg"
                  className="h-13 px-8 text-base font-semibold rounded-xl shadow-lg shadow-primary/25"
                >
                  <Link to="/signup">
                    Start Free
                    <ArrowRight className="h-5 w-5 ml-2" />
                  </Link>
                </Button>
              </div>
              <div className="transition-transform duration-200 hover:scale-105 active:scale-95">
                <Button
                  variant="outline"
                  size="lg"
                  className="h-13 px-8 text-base font-semibold rounded-xl"
                  onClick={() => {
                    document
                      .getElementById("interactive-demo")
                      ?.scrollIntoView({ behavior: "smooth" });
                  }}
                >
                  <Play className="h-5 w-5 mr-2" />
                  Watch Interactive Demo
                </Button>
              </div>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              No credit card required for Free · Cancel renewal anytime · Transparent pricing
            </p>
          </div>
        </section>

        {/* ========== ROI SAVINGS ========== */}
        <ROISavingsSection />

        {/* ========== COMPETITOR COMPARISON (INSTANT FIX: BEFORE WHY LEARNERS UPGRADE) ========== */}
        <CompetitorComparison />

        {/* ========== WHY LEARNERS UPGRADE ========== */}
        <section className="container mx-auto px-6 py-16 md:py-20 max-w-5xl">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight">Why Learners Upgrade</h2>
            <p className="mt-3 text-muted-foreground">
              Join thousands who&apos;ve accelerated their learning and career growth.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {WHY_UPGRADE.map((item, i) => (
              <div
                key={item.title}
                className="relative rounded-2xl border bg-card p-6 text-center hover:shadow-lg transition-all duration-300 overflow-hidden hover:-translate-y-0.5"
              >
                <div
                  className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4"
                  style={{ background: `${item.color}12` }}
                >
                  <item.icon className="h-7 w-7" style={{ color: item.color }} />
                </div>
                <h3 className="font-semibold text-lg mb-1">{item.title}</h3>
                <p className="text-sm text-muted-foreground">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ========== FREE TRIAL ========== */}
        <section className="container mx-auto px-6 py-12 max-w-4xl">
          <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-primary/5 via-primary/10 to-purple-500/5 border border-primary/10">
            <div className="absolute top-0 right-0 w-48 h-48 rounded-full bg-primary/5 blur-3xl" />
            <div className="absolute bottom-0 left-0 w-36 h-36 rounded-full bg-purple-500/5 blur-3xl" />
            <div className="relative px-8 py-10 md:px-12 md:py-12 text-center">
              <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/10 px-4 py-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 mb-4">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                {learnerCount.toLocaleString("en-IN")} learners building skills with Learnify AI
              </div>
              <h2 className="text-2xl md:text-3xl font-bold tracking-tight mb-3">
                Experience Learnify AI Today
              </h2>
              <p className="text-muted-foreground text-sm mb-6 max-w-md mx-auto">
                Start on the Free tier or upgrade to unlock unlimited AI learning & career tools.
              </p>
              <div className="flex flex-wrap justify-center gap-6 mb-8">
                {[
                  { label: "Instant Access", desc: "Start learning in seconds" },
                  { label: "No Credit Card", desc: "For free plan registration" },
                  { label: "Transparent Billing", desc: "Cancel renewal anytime" },
                  { label: "Verified Credentials", desc: "Verifiable certificates & badges" },
                ].map((item) => (
                  <div key={item.label} className="flex items-center gap-2 text-left">
                    <div className="w-8 h-8 rounded-full bg-emerald-500/10 flex items-center justify-center shrink-0">
                      <Check className="w-4 h-4 text-emerald-500" />
                    </div>
                    <div>
                      <div className="text-xs font-semibold">{item.label}</div>
                      <div className="text-[10px] text-muted-foreground">{item.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
              <Button
                asChild
                size="lg"
                className="h-12 px-8 text-base font-semibold rounded-xl shadow-lg shadow-primary/25"
              >
                <Link to="/signup">
                  Start Free Trial
                  <ArrowRight className="h-5 w-5 ml-2" />
                </Link>
              </Button>
            </div>
          </div>
        </section>

        {/* ========== PRICING CARDS ========== */}
        <section className="container mx-auto px-6 py-10 max-w-6xl">
          {isLoading && (!Array.isArray(tiers) || (tiers as Plan[]).length === 0) ? (
            <div className="flex justify-center py-20">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : error && (!Array.isArray(tiers) || (tiers as Plan[]).length === 0) ? (
            <div className="space-y-4 rounded-3xl border border-destructive/20 bg-destructive/5 p-10 text-center">
              <p className="text-lg font-semibold text-destructive">
                Pricing is temporarily unavailable
              </p>
              <p className="text-sm text-muted-foreground max-w-md mx-auto">
                We couldn&apos;t load the pricing details. This is usually temporary — please
                refresh or check back shortly.
              </p>
              <Button
                variant="outline"
                onClick={() => qc.invalidateQueries({ queryKey: ["pricing-plans"] })}
              >
                Try again
              </Button>
            </div>
          ) : !tiers || tiers.length === 0 ? (
            <p className="text-center text-muted-foreground py-12">Pricing coming soon.</p>
          ) : (
            <>
              {/* Contextual Legal Agreement */}
              <div className="max-w-2xl mx-auto mb-6 w-full text-center">
                <ContextualLegalNotice
                  context="checkout"
                  requireExplicitAcceptance
                  checked={legalAccepted}
                  onAccepted={(val) => setLegalAccepted(val ?? true)}
                />
              </div>

              {/* Coupon Code Input */}
              <div className="max-w-md mx-auto mb-8">
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Tag className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <input
                      type="text"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                      placeholder="Have a coupon code?"
                      className="w-full h-10 pl-9 pr-4 rounded-xl border bg-card text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
                    />
                  </div>
                  {couponCode && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-10 text-xs shrink-0"
                      onClick={() => setCouponCode("")}
                    >
                      Clear
                    </Button>
                  )}
                </div>
              </div>

              {/* Active Subscription Status & 1-Click Cancel Bar */}
              {currentSub.data && (
                <div className="max-w-3xl mx-auto mb-6 rounded-2xl border border-[#1D4ED8]/30 bg-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Crown className="h-4 w-4 text-[#1D4ED8] dark:text-[#00A6FB]" />
                      <span className="font-display font-bold text-sm">
                        Current Plan: {currentSub.data?.plan?.name || "Active"}
                      </span>
                      <Badge
                        variant={currentSub.data.status === "active" ? "default" : "secondary"}
                        className="text-[10px]"
                      >
                        {currentSub.data.status === "cancellation_scheduled"
                          ? "Cancellation Scheduled"
                          : "Active · Auto-Renew On"}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {currentSub.data.status === "cancellation_scheduled"
                        ? `Your benefits stay active until ${new Date(currentSub.data.current_period_end).toLocaleDateString("en-IN")} with zero further charges.`
                        : `Valid through ${new Date(currentSub.data.current_period_end).toLocaleDateString("en-IN")}. Cancel auto-renewal anytime in 1 click.`}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Button asChild size="sm" variant="outline" className="h-9 text-xs">
                      <Link to="/settings">Billing &amp; Invoices</Link>
                    </Button>
                    {currentSub.data.status === "active" && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={cancellingSub}
                        onClick={handleCancel}
                        className="h-9 text-xs text-destructive hover:text-destructive border-destructive/30"
                      >
                        {cancellingSub ? (
                          <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />
                        ) : null}
                        Cancel Renewal
                      </Button>
                    )}
                  </div>
                </div>
              )}

              {/* Thermal Receipt Ledger Primary Presentation */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-2xl bg-primary/10 border border-primary/30 shadow-xs">
                  <Receipt className="h-4 w-4 text-primary" />
                  <span className="text-xs font-bold text-foreground">Thermal Receipt Ledger</span>
                  <Badge variant="outline" className="text-[10px] py-0 px-1.5 border-primary/30 text-primary font-mono font-bold">
                    18% GST · SAC 998431
                  </Badge>
                </div>

                <p className="text-xs text-muted-foreground text-center sm:text-right font-medium">
                  Official serrated thermal receipts with itemized 18% GST (CGST 9% + SGST 9%) &amp; instant tax invoice.
                </p>
              </div>

              <div className="space-y-6 mb-8">
                <div className="bg-card border rounded-2xl sm:rounded-3xl p-3 sm:p-8 shadow-sm">
                  <ReceiptPricing
                    plans={receiptPlans}
                    currency="INR"
                    locale="en-IN"
                    monthsFree={2}
                    periodLabels={["Monthly", `Yearly (${calculatedSavingsPct}% Off)`]}
                    merchant="LEARNIFY EDTECH PVT LTD"
                    merchantNote="SAC 998431 · 18% GST INCLUDED · TAX INVOICE"
                    orderPrefix="PLAN"
                    stampLabel="{months} MONTHS FREE"
                    showStamp={true}
                    showBarcode={true}
                    period={billingCycle}
                    onPeriodChange={(p) => setBillingCycle(p)}
                    onSelectPlan={(plan, period) => {
                      const matched = (tiers || DEFAULT_TIERS).find((t) => t.id === plan.id);
                      if (matched) {
                        setBillingCycle(period);
                        openConfirmModal(matched.id);
                      }
                    }}
                  />
                </div>
              </div>

              {/* How Cancellation & Protection Works — Visual User Guide */}
              <div className="rounded-2xl border border-border/70 bg-card/80 p-5 sm:p-6 mb-8">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <div className="flex items-center gap-2">
                    <Shield className="h-4 w-4 text-[#1D4ED8] dark:text-[#00A6FB]" />
                    <h3 className="font-display font-bold text-sm sm:text-base">
                      Subscription Protection, Anti-Duplicate Billing &amp; How to Cancel
                    </h3>
                  </div>
                  <Link to="/docs" className="text-xs font-semibold text-primary hover:underline">
                    Full Billing Guide &rarr;
                  </Link>
                </div>
                <div className="grid sm:grid-cols-3 gap-3 text-xs">
                  <div className="rounded-xl border bg-background/70 p-3.5 space-y-1.5">
                    <div className="flex items-center gap-2 font-semibold text-foreground">
                      <Lock className="h-4 w-4 text-[#1D4ED8] shrink-0" />
                      <span>1. Verified &amp; Anti-Duplicate</span>
                    </div>
                    <p className="text-muted-foreground leading-relaxed">
                      Every payment requires HMAC signature verification and a unique Razorpay payment lock. Active plans block accidental duplicate charges automatically.
                    </p>
                  </div>
                  <div className="rounded-xl border bg-background/70 p-3.5 space-y-1.5">
                    <div className="flex items-center gap-2 font-semibold text-foreground">
                      <X className="h-4 w-4 text-rose-500 shrink-0" />
                      <span>2. Cancel in 1 Click Anytime</span>
                    </div>
                    <p className="text-muted-foreground leading-relaxed">
                      Open <strong>Settings &rarr; Billing</strong> or this page&apos;s top banner and click <strong>Cancel Renewal</strong>. Access stays active until cycle end.
                    </p>
                  </div>
                  <div className="rounded-xl border bg-background/70 p-3.5 space-y-1.5">
                    <div className="flex items-center gap-2 font-semibold text-foreground">
                      <Receipt className="h-4 w-4 text-emerald-600 shrink-0" />
                      <span>3. Instant GST Tax Invoice</span>
                    </div>
                    <p className="text-muted-foreground leading-relaxed">
                      Includes itemized 18% GST (CGST 9% + SGST 9%, SAC 998431) PDF receipt + eligible refund coverage under our policy.
                    </p>
                  </div>
                </div>
              </div>

              {/* Checkout Plan Review + Terms Confirmation Popup */}
              <Dialog open={Boolean(confirmPlan)} onOpenChange={(o) => !o && setConfirmPlan(null)}>
                <DialogContent className="w-[calc(100vw-1rem)] max-w-lg max-h-[92dvh] overflow-y-auto p-0 rounded-2xl border bg-card shadow-2xl">
                  {confirmPlan && (() => {
                    const isFree = confirmPlan.price_inr <= 0;
                    const cyclePrice = isFree
                      ? 0
                      : billingCycle === "yearly"
                        ? (confirmPlan.yearly_price ?? Math.round(confirmPlan.price_inr * 10))
                        : confirmPlan.price_inr;
                    const taxable = Math.round((cyclePrice / 1.18) * 100) / 100;
                    const gstAmt = Math.round((cyclePrice - taxable) * 100) / 100;
                    const alreadySamePlan =
                      !isFree &&
                      currentSub.data?.status === "active" &&
                      currentSub.data?.plan_id === confirmPlan.id;

                    return (
                      <>
                        <div className="bg-gradient-to-r from-[#0A1128] via-[#1D4ED8] to-[#0284C7] p-5 text-white">
                          <DialogHeader className="text-left space-y-1">
                            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-sky-200">
                              <Shield className="h-3.5 w-3.5" />
                              <span>Secure Razorpay Checkout Confirmation</span>
                            </div>
                            <DialogTitle className="text-lg font-display font-bold text-white">
                              {confirmPlan.name} Plan ({billingCycle === "yearly" ? "Yearly" : "Monthly"})
                            </DialogTitle>
                            <DialogDescription className="text-xs text-sky-100/90">
                              Review pricing, 18% GST breakdown, and cancellation policy before continuing.
                            </DialogDescription>
                          </DialogHeader>
                        </div>

                        <div className="p-5 space-y-4">
                          {/* Itemized Breakdown */}
                          <div className="rounded-xl border bg-muted/30 p-3.5 space-y-2 text-xs">
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Plan Access ({confirmPlan.ai_credits_monthly?.toLocaleString() || "100"} AI Credits/mo)</span>
                              <span className="font-semibold">₹{taxable.toLocaleString("en-IN")}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">GST (18% · CGST 9% + SGST 9% · SAC 998431)</span>
                              <span className="font-semibold">₹{gstAmt.toLocaleString("en-IN")}</span>
                            </div>
                            {couponCode && (
                              <div className="flex justify-between text-emerald-600 font-medium">
                                <span>Coupon Applied (Verified on Server)</span>
                                <span className="font-mono">{couponCode}</span>
                              </div>
                            )}
                            <div className="border-t pt-2 flex justify-between text-sm font-bold">
                              <span>Total Payable (Incl. GST)</span>
                              <span className="text-[#1D4ED8] dark:text-[#00A6FB]">
                                {isFree ? "₹0 (Free)" : `₹${cyclePrice.toLocaleString("en-IN")}`}
                              </span>
                            </div>
                          </div>

                          {/* Coupon inline edit */}
                          {!isFree && (
                            <div className="flex items-center gap-2">
                              <Tag className="h-4 w-4 text-muted-foreground shrink-0" />
                              <input
                                type="text"
                                value={couponCode}
                                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                                placeholder="Coupon code (optional)"
                                className="flex-1 h-9 px-3 rounded-lg border bg-background text-xs focus:outline-none focus:ring-2 focus:ring-primary/30"
                              />
                            </div>
                          )}

                          {/* Anti-Duplicate Warning if already subscribed */}
                          {alreadySamePlan && (
                            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs space-y-2">
                              <div className="font-semibold text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
                                <Shield className="h-4 w-4 shrink-0" />
                                Active Plan Detected — Duplicate Checkout Blocked
                              </div>
                              <p className="text-muted-foreground">
                                You already have an active subscription to <strong>{confirmPlan.name}</strong> until{" "}
                                {new Date(currentSub.data.current_period_end).toLocaleDateString("en-IN")}.
                              </p>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={cancellingSub}
                                onClick={handleCancel}
                                className="text-xs text-destructive border-destructive/30"
                              >
                                Cancel Auto-Renewal Instead
                              </Button>
                            </div>
                          )}

                          {/* Visual Cancellation Quick Guide */}
                          <div className="rounded-xl border bg-background p-3 text-[11px] text-muted-foreground space-y-1">
                            <div className="font-semibold text-foreground flex items-center gap-1.5">
                              <Receipt className="h-3.5 w-3.5 text-[#1D4ED8]" />
                              How Cancel &amp; Refund Works
                            </div>
                            <p>
                              Cancel auto-renewal in 1 click anytime from <strong>Settings &rarr; Billing</strong> or on this Pricing page. Access continues until period end with instant GST PDF receipt.
                            </p>
                          </div>

                          {/* Terms Agreement right before Pay */}
                          <ContextualLegalNotice
                            context="checkout"
                            requireExplicitAcceptance
                            checked={legalAccepted}
                            onAccepted={(val) => setLegalAccepted(val ?? true)}
                          />

                          <div className="flex flex-col-reverse sm:flex-row gap-2 pt-1">
                            <Button
                              type="button"
                              variant="outline"
                              className="flex-1"
                              onClick={() => setConfirmPlan(null)}
                            >
                              Back
                            </Button>
                            {!alreadySamePlan && (
                              <Button
                                type="button"
                                disabled={!legalAccepted || loadingPlan !== null}
                                onClick={() => handleSubscribe(confirmPlan.id)}
                                className="flex-1 bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold gap-1.5"
                              >
                                {loadingPlan === confirmPlan.id ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <CreditCard className="h-4 w-4" />
                                )}
                                {loadingPlan === confirmPlan.id
                                  ? "Connecting Razorpay..."
                                  : isFree
                                    ? "Activate Free Plan"
                                    : `Accept & Pay ₹${cyclePrice.toLocaleString("en-IN")}`}
                              </Button>
                            )}
                          </div>
                        </div>
                      </>
                    );
                  })()}
                </DialogContent>
              </Dialog>

              {/* Enterprise Full-Width Institutional Card */}
              {(() => {
                const enterprise = tiers.find(
                  (t) =>
                    t.name.toLowerCase() === "enterprise" ||
                    t.is_custom_pricing ||
                    t.price_label.toLowerCase() === "custom",
                );
                if (!enterprise) return null;
                return (
                  <div className="mt-8 rounded-2xl border bg-card p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-sm hover:shadow-md transition-all">
                    <div className="space-y-2 max-w-2xl">
                      <div className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-purple-500/10 text-purple-600 dark:text-purple-400">
                        <Users className="h-3.5 w-3.5" /> Institutional &amp; Campus Training
                      </div>
                      <h3 className="text-xl md:text-2xl font-bold font-display">
                        Enterprise &amp; University Solutions
                      </h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        Bulk seat licensing, Single Sign-On (SAML/Okta/Google Workspace), institutional admin reporting, departmental analytics, custom API certificate issuance, and dedicated SLA manager.
                      </p>
                    </div>
                    <div className="shrink-0 w-full sm:w-auto">
                      <Button asChild size="lg" className="w-full sm:w-auto font-semibold rounded-xl">
                        <Link to={enterprise.cta_to || "/contact?inquiry=enterprise"}>
                          {enterprise.cta_label || "Contact Sales"}
                          <ArrowRight className="h-4 w-4 ml-2" />
                        </Link>
                      </Button>
                    </div>
                  </div>
                );
              })()}
            </>
          )}
        </section>

        {/* ========== STUDENT DISCOUNT ========== */}
        <section className="container mx-auto px-6 pb-4 max-w-4xl">
          <div className="rounded-2xl border-2 border-[#1D4ED8]/25 bg-gradient-to-r from-[#0A1128]/[0.04] via-background to-[#00A6FB]/[0.06] dark:from-[#0A1128]/70 dark:to-[#1D4ED8]/15 p-6 md:p-8 flex flex-col md:flex-row items-center gap-6">
            <div className="w-16 h-16 rounded-2xl bg-[#1D4ED8]/12 flex items-center justify-center shrink-0 border border-[#1D4ED8]/25">
              {isStudentVerified ? (
                <CheckCircle2 className="w-8 h-8 text-[#1D4ED8] dark:text-[#00A6FB]" />
              ) : (
                <GraduationCap className="w-8 h-8 text-[#1D4ED8] dark:text-[#00A6FB]" />
              )}
            </div>
            <div className="flex-1 text-center md:text-left">
              <h3 className="text-lg font-bold mb-1">
                {isStudentVerified
                  ? "20% Student Discount Active!"
                  : "Student Discount Available"}
              </h3>
              <p className="text-sm text-muted-foreground">
                {isStudentVerified
                  ? `Verified with ${studentStatus?.email || "your academic email"} — 20% academic savings is automatically applied at Razorpay checkout.`
                  : "Verify your student email (.edu, .ac.in, .edu.in) and get 20% off on all paid plans automatically."}
              </p>
            </div>
            <Button
              asChild
              variant={isStudentVerified ? "default" : "outline"}
              className={
                isStudentVerified
                  ? "shrink-0 h-10 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white"
                  : "shrink-0 h-10 rounded-xl border-[#1D4ED8]/35 text-[#1D4ED8] hover:bg-[#1D4ED8]/10 dark:text-[#00A6FB]"
              }
            >
              <Link to="/verify-student">
                {isStudentVerified ? "Verified Status" : "Verify Now"}
                <ArrowRight className="w-4 h-4 ml-2" />
              </Link>
            </Button>
          </div>
        </section>

        {/* ========== FEATURE COMPARISON ========== */}
        <section className="container mx-auto px-6 py-16 md:py-20 max-w-6xl">
          <div className="text-center mb-10">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight">Compare Plans</h2>
            <p className="mt-3 text-muted-foreground">See what&apos;s included in each plan.</p>
          </div>
          <div>
            <PricingComparisonTable />
          </div>
        </section>

        {/* ========== STUDENT JOURNEY ========== */}
        <StudentJourney />

        {/* ========== FOUNDER MESSAGE ========== */}
        <section className="container mx-auto px-6 py-12 max-w-4xl">
          <div className="relative rounded-3xl overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-blue-600/5 via-indigo-600/5 to-purple-700/5" />
            <div className="absolute top-0 right-0 w-48 h-48 rounded-full bg-blue-500/10 blur-3xl" />
            <div className="absolute bottom-0 left-0 w-36 h-36 rounded-full bg-purple-500/10 blur-3xl" />
            <div className="relative border rounded-3xl bg-card/80 backdrop-blur-sm p-8 md:p-12 text-center">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500/20 to-purple-500/20 flex items-center justify-center mx-auto mb-6 shadow-sm">
                <Quote className="w-7 h-7 text-primary" />
              </div>
              <h2 className="text-2xl md:text-3xl font-bold tracking-tight mb-4">
                Built By Learners For Learners
              </h2>
              <blockquote className="text-muted-foreground text-sm md:text-base leading-relaxed max-w-2xl mx-auto mb-8 italic">
                &ldquo;Students shouldn&apos;t need 10 different tools for learning, certificates,
                resumes, interviews and career growth. Learnify AI combines everything into one
                intelligent platform.&rdquo;
              </blockquote>
              <div className="flex items-center justify-center gap-4">
                <img
                  src="/avatars/Vishwajeet.jpeg"
                  alt="Vishwajeet"
                  className="w-14 h-14 rounded-full object-cover shadow-lg shadow-indigo-500/25 ring-2 ring-white dark:ring-gray-800"
                />
                <div className="text-left">
                  <div className="text-sm font-semibold">Vishwajeet</div>
                  <div className="text-xs text-muted-foreground">Founder, Learnify AI</div>
                  <div className="flex gap-2 mt-1">
                    <span className="text-[10px] text-muted-foreground bg-muted/50 px-2 py-0.5 rounded-full">
                      Built in India
                    </span>
                    <span className="text-[10px] text-muted-foreground bg-muted/50 px-2 py-0.5 rounded-full">
                      For Students Worldwide
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ========== SPONSOR A CAREER INITIATIVE BANNER ========== */}
        {siteSettings?.support_us_enabled === "true" && (
          <section className="py-8">
            <div className="container mx-auto px-6 max-w-4xl">
              <div className="rounded-2xl border border-primary/30 bg-gradient-to-r from-primary/10 via-indigo-500/5 to-primary/10 p-6 md:p-8 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-sm">
                <div className="space-y-2 text-center sm:text-left">
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary uppercase tracking-wider">
                    <Heart className="h-3.5 w-3.5 fill-red-500 text-red-500 animate-pulse" />
                    Sponsor a Career Initiative
                  </div>
                  <h3 className="text-xl md:text-2xl font-bold tracking-tight text-foreground font-display">
                    Help Us Build a Free Career-Learning Ecosystem
                  </h3>
                  <p className="text-xs md:text-sm text-muted-foreground max-w-xl">
                    Support ambitious students facing financial barriers, with a special focus on care leavers. 
                    Sponsor free courses, mentorship, and career resources.
                  </p>
                </div>
                <Button asChild size="lg" className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold shrink-0 shadow-md">
                  <Link to="/support-us">
                    Support Us &rarr;
                  </Link>
                </Button>
              </div>
            </div>
          </section>
        )}

        {/* ========== TESTIMONIALS & VERIFIED USER FEEDBACK ========== */}
        <section className="py-16 md:py-20 overflow-hidden">
          <div className="container mx-auto px-6 text-center mb-10 max-w-6xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-primary/8 border border-primary/20 px-4 py-1.5 text-xs font-semibold text-primary mb-4">
              <MessageSquare className="h-3.5 w-3.5" />
              Verified Learner Feedback
            </div>
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight">Community Feedback &amp; Reviews</h2>
            <p className="mt-3 text-muted-foreground max-w-xl mx-auto">
              Real feedback submitted by Learnify AI learners. Every submission is reviewed by Admin before appearing live here.
            </p>
            <div className="mt-5 flex justify-center">
              <Button
                type="button"
                onClick={() => setFeedbackModalOpen(true)}
                variant="outline"
                className="rounded-xl gap-2 cursor-pointer border-primary/30 text-primary hover:bg-primary/5"
              >
                <MessageSquare className="h-4 w-4" />
                Give Feedback / Write a Review
              </Button>
            </div>
          </div>

          {/* Real registered learner profile icon stack */}
          {platformStats?.recentLearners && platformStats.recentLearners.length > 0 && (
            <div className="flex justify-center items-center gap-1 mb-8">
              {platformStats.recentLearners.slice(0, 6).map((learner) =>
                learner.avatar_url ? (
                  <img
                    key={learner.id}
                    src={learner.avatar_url}
                    alt={learner.full_name}
                    title={learner.full_name}
                    className="h-10 w-10 rounded-full border-2 border-background shadow-md object-cover -ml-2 first:ml-0 hover:scale-110 transition-transform"
                  />
                ) : (
                  <div
                    key={learner.id}
                    title={learner.full_name}
                    className="h-10 w-10 rounded-full border-2 border-background bg-primary/10 text-primary shadow-md flex items-center justify-center -ml-2 first:ml-0"
                  >
                    <User className="h-4 w-4" />
                  </div>
                ),
              )}
              <div className="h-10 px-3 rounded-full border-2 border-background bg-primary/10 flex items-center justify-center -ml-2 text-xs font-bold text-primary">
                {learnerCount.toLocaleString("en-IN")} Learners
              </div>
            </div>
          )}

          {cmsTestimonialItems.length > 0 ? (
            <TestimonialsMarquee
              items={cmsTestimonialItems}
              speed={35}
              pauseOnHover
              onItemClick={(item) => setSelectedTestimonial(item)}
            />
          ) : (
            <div className="container mx-auto px-6 max-w-xl">
              <div className="rounded-2xl border border-dashed border-border bg-card/50 p-8 text-center">
                <User className="h-8 w-8 text-primary mx-auto mb-3 opacity-80" />
                <h3 className="text-base font-semibold text-foreground">
                  No approved reviews published yet
                </h3>
                <p className="text-xs text-muted-foreground mt-1 mb-4">
                  Share your experience with Learnify AI — once approved by Admin, your review will automatically appear here.
                </p>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setFeedbackModalOpen(true)}
                  className="rounded-xl gap-1.5 cursor-pointer"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  Submit Feedback
                </Button>
              </div>
            </div>
          )}
        </section>

        {/* Testimonial Dialog */}
        {selectedTestimonial && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
            onClick={() => setSelectedTestimonial(null)}
          >
            <div
              className="relative bg-background rounded-2xl border shadow-2xl max-w-lg w-full p-8"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setSelectedTestimonial(null)}
                className="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center hover:bg-muted transition-colors"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-semibold px-3 py-1 mb-4 border border-emerald-500/20">
                <Award className="w-3.5 h-3.5" />
                {selectedTestimonial.achievement}
              </div>

              {selectedTestimonial.rating != null && (
                <div className="flex gap-1 mb-4">
                  {Array.from({ length: selectedTestimonial.rating }).map((_, si) => (
                    <Star key={si} className="h-4 w-4 fill-amber-400 text-amber-400" />
                  ))}
                </div>
              )}

              <p className="text-base text-foreground/90 leading-relaxed mb-6">
                &ldquo;{selectedTestimonial.review}&rdquo;
              </p>

              <div className="flex items-center gap-3 pt-4 border-t">
                {selectedTestimonial.avatar ? (
                  <img
                    src={selectedTestimonial.avatar}
                    alt={selectedTestimonial.name}
                    className="h-12 w-12 rounded-full object-cover shrink-0 border border-primary/20 shadow-sm"
                  />
                ) : (
                  <div className="h-12 w-12 rounded-full bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shrink-0">
                    <User className="h-5 w-5" />
                  </div>
                )}
                <div>
                  <div className="text-base font-semibold">{selectedTestimonial.name}</div>
                  <div className="text-sm text-muted-foreground">
                    {selectedTestimonial.role} · {selectedTestimonial.college}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========== MAGNIFICATION DOCK ========== */}
        <div className="sticky bottom-4 z-40 flex justify-center px-6 pointer-events-none">
          <div className="pointer-events-auto">
            <MagnificationDock
              items={[
                {
                  icon: <Star className="w-5 h-5" />,
                  label: "Demo",
                  onClick: () =>
                    document
                      .getElementById("interactive-demo")
                      ?.scrollIntoView({ behavior: "smooth" }),
                },
                {
                  icon: <Zap className="w-5 h-5" />,
                  label: "Upgrade",
                  onClick: () =>
                    document
                      .querySelector("section:nth-of-type(3)")
                      ?.scrollIntoView({ behavior: "smooth" }),
                },
                {
                  icon: <CreditCard className="w-5 h-5" />,
                  label: "Plans",
                  onClick: () =>
                    document
                      .querySelector("section:nth-of-type(5)")
                      ?.scrollIntoView({ behavior: "smooth" }),
                },
                {
                  icon: <BarChart3 className="w-5 h-5" />,
                  label: "Compare",
                  onClick: () =>
                    document
                      .querySelector("section:nth-of-type(6)")
                      ?.scrollIntoView({ behavior: "smooth" }),
                },
                {
                  icon: <Award className="w-5 h-5" />,
                  label: "FAQ",
                  onClick: () =>
                    document.getElementById("faq-section")?.scrollIntoView({ behavior: "smooth" }),
                },
              ]}
              panelHeight={56}
              baseItemSize={42}
              magnification={62}
            />
          </div>
        </div>

        {/* ========== FAQ (Tactile Card-Index Drawer — Live Admin Managed) ========== */}
        <section id="faq-section" className="w-full py-12 md:py-16">
          <PricingLiveFaqSection />
        </section>



        {/* ========== MOBILE STICKY CTA ========== */}
        <div className="fixed bottom-0 left-0 right-0 z-50 md:hidden p-4 bg-background/95 backdrop-blur-lg border-t">
          <div className="flex gap-3">
            <Button
              asChild
              variant="outline"
              className="flex-1 h-11 text-sm font-semibold rounded-xl"
            >
              <Link to="/login">Sign in</Link>
            </Button>
            <Button
              asChild
              className="flex-1 h-11 text-sm font-semibold rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg"
            >
              <Link to="/signup">
                Start Free
                <ArrowRight className="w-4 h-4 ml-2" />
              </Link>
            </Button>
          </div>
        </div>
      </main>
      <SiteFooter />
      <UserFeedbackModal open={feedbackModalOpen} onOpenChange={setFeedbackModalOpen} />
    </div>
  );
}

/* ================================================================
   PRICING CARD
   ================================================================ */
export function PricingCard({
  plan,
  idx,
  isCurrent,
  isFree,
  hasPrice,
  accentColor,
  isPopular,
  billingCycle,
  loadingPlan,
  legalAccepted,
  onSubscribe,
  onCancel,
}: {
  plan: Plan;
  idx: number;
  isCurrent: boolean;
  isFree: boolean;
  hasPrice: boolean;
  accentColor: string;
  isPopular: boolean;
  billingCycle: "monthly" | "yearly";
  loadingPlan: string | null;
  legalAccepted: boolean;
  onSubscribe: (id: string) => void;
  onCancel: () => void;
}) {
  const yearlyPrice = plan.yearly_price || Math.round(plan.price_inr * 12 * 0.7);
  const monthlyEquiv = hasPrice && yearlyPrice > 0 ? Math.round(yearlyPrice / 12) : 0;
  const annualSaving = hasPrice ? Math.round(plan.price_inr * 12 - yearlyPrice) : 0;
  const monthlySavings = hasPrice ? Math.round((plan.price_inr * 12 - yearlyPrice) / 12) : 0;
  const isEnterprise =
    plan.name.toLowerCase() === "enterprise" ||
    Boolean(plan.is_custom_pricing) ||
    plan.price_label.toLowerCase() === "custom";

  const displayPrice = isEnterprise
    ? "Custom"
    : billingCycle === "yearly" && hasPrice
    ? `₹${monthlyEquiv.toLocaleString("en-IN")}`
    : plan.price_label;

  return (
    <div className="relative flex flex-col w-full h-full">
      <div
        className={`relative rounded-2xl flex flex-col overflow-hidden transition-all duration-300 ${isPopular ? "shadow-xl border-2 hover:shadow-2xl" : "border hover:shadow-lg"
          }`}
        style={{
          borderColor: isPopular ? accentColor : undefined,
          background: "hsl(var(--card))",
        }}
      >
        {/* Top bar */}
        <div
          className="h-1 w-full"
          style={{
            background: `linear-gradient(90deg, ${accentColor}, ${accentColor}cc, ${accentColor})`,
          }}
        />

        {/* Badge */}
        {(plan.badge || isCurrent) && (
          <div
            className="absolute top-4 right-4 text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full text-white shadow-lg z-10"
            style={{ background: accentColor }}
          >
            {isCurrent ? "Your plan" : plan.badge}
          </div>
        )}

        <div className="flex flex-col flex-1 p-6">
          <h3 className="text-xl font-bold">{plan.name}</h3>
          {plan.description && (
            <p className="text-sm text-muted-foreground mt-1 leading-relaxed line-clamp-2">
              {plan.description}
            </p>
          )}

          {/* Price */}
          <div className="mt-5 mb-1 flex items-baseline gap-1">
            <span className="text-4xl font-extrabold tracking-tight">{displayPrice}</span>
            {!isEnterprise && hasPrice && plan.interval && (
              <span className="text-sm text-muted-foreground">/month</span>
            )}
          </div>

          {/* Price reference + savings */}
          {isEnterprise ? (
            <div className="flex flex-wrap items-center gap-2 mt-1">
              <span className="text-xs text-muted-foreground">
                Institutional seats &amp; custom deployment
              </span>
            </div>
          ) : hasPrice ? (
            <div className="flex flex-wrap items-center gap-2 mt-1">
              {billingCycle === "yearly" ? (
                <>
                  <span className="text-xs text-muted-foreground">
                    ₹{yearlyPrice.toLocaleString("en-IN")}/year &middot; billed yearly
                  </span>
                  {annualSaving > 0 && (
                    <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full">
                      Save ₹{annualSaving.toLocaleString("en-IN")}/yr
                    </span>
                  )}
                </>
              ) : (
                <span className="text-xs text-muted-foreground">
                  ₹{yearlyPrice.toLocaleString("en-IN")}/year
                  {monthlySavings > 0 && (
                    <span className="ml-1.5 text-[10px] font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 px-1.5 py-0.5 rounded-full">
                      Save ₹{monthlySavings}/mo
                    </span>
                  )}
                </span>
              )}
            </div>
          ) : null}

          {/* Authentic Plan Signal - No repeated identical avatars */}
          <div className="flex items-center gap-2 mt-3 mb-1 py-1 px-2.5 rounded-lg bg-muted/40 border border-border/40 w-fit">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0" />
            <span className="text-[11px] text-muted-foreground font-medium">
              {plan.name === "Enterprise"
                ? "Custom university & team deployment"
                : plan.name === "Free"
                ? "10,000+ registered free learners"
                : plan.name === "Pro"
                ? "5,000+ active Pro developers"
                : plan.name === "Career Pro"
                ? "2,000+ job seekers enrolled"
                : "Verified collegiate student benefit"}
            </span>
          </div>

          {/* Outcome badges */}
          {!isEnterprise && hasPrice && (
            <div className="flex flex-wrap gap-1.5 mt-3">
              {[
                { label: "Learn Faster", color: "#2563EB" },
                { label: "Build Skills", color: "#6366F1" },
                { label: "Get Hired", color: "#10B981" },
              ].map((b) => (
                <span
                  key={b.label}
                  className="text-[10px] font-medium px-2 py-0.5 rounded-full"
                  style={{
                    background: `${b.color}10`,
                    color: b.color,
                    border: `1px solid ${b.color}20`,
                  }}
                >
                  {b.label}
                </span>
              ))}
            </div>
          )}

          <div className="border-t border-border/40 my-4" />

          <ul className="space-y-2.5 text-sm flex-1">
            {plan.features.map((f, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <div
                  className="mt-0.5 h-4 w-4 rounded-full flex items-center justify-center shrink-0"
                  style={{ background: `${accentColor}15` }}
                >
                  <Check className="h-2.5 w-2.5" style={{ color: accentColor }} />
                </div>
                <span className="text-foreground/80 text-[13px]">{f}</span>
              </li>
            ))}
          </ul>

          <div className="mt-6 space-y-2">
            {isCurrent ? (
              <div className="flex gap-2">
                <Button className="flex-1" variant="outline" disabled>
                  <Crown className="h-4 w-4 mr-2" />
                  Current plan
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onCancel}
                  className="text-muted-foreground"
                >
                  Cancel
                </Button>
              </div>
            ) : isEnterprise ? (
              <div className="transition-transform duration-200 hover:scale-[1.02] active:scale-[0.98]">
                <Button
                  asChild
                  className="w-full h-11 text-sm font-semibold rounded-xl"
                  variant="outline"
                >
                  <Link to={plan.cta_to || "/contact?inquiry=enterprise"}>
                    {plan.cta_label || "Contact Sales"}
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </Link>
                </Button>
              </div>
            ) : !hasPrice ? (
              <div className="transition-transform duration-200 hover:scale-[1.02] active:scale-[0.98]">
                <Button
                  asChild
                  className="w-full h-11 text-sm font-semibold rounded-xl"
                  variant={isPopular ? "default" : "outline"}
                  style={
                    isPopular
                      ? { background: accentColor, color: "#fff", border: "none" }
                      : undefined
                  }
                >
                  <Link to="/signup">
                    {plan.cta_label || "Get Started Free"}
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </Link>
                </Button>
              </div>
            ) : (
              <div className="transition-transform duration-200 hover:scale-[1.02] active:scale-[0.98]">
                <Button
                  className="w-full h-11 text-sm font-semibold rounded-xl cursor-pointer"
                  onClick={() => onSubscribe(plan.id)}
                  disabled={loadingPlan !== null}
                  style={
                    isPopular
                      ? { background: accentColor, color: "#fff", border: "none" }
                      : undefined
                  }
                >
                  {loadingPlan === plan.id ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <CreditCard className="h-4 w-4 mr-2" />
                  )}
                  {loadingPlan === plan.id
                    ? "Processing..."
                    : plan.cta_label || `Subscribe ${displayPrice}`}
                </Button>
                {!legalAccepted && (
                  <button
                    type="button"
                    onClick={() => {
                      const el = document.getElementById("pricing-terms-checkbox");
                      if (el) {
                        el.scrollIntoView({ behavior: "smooth", block: "center" });
                        el.classList.add("ring-2", "ring-primary", "animate-pulse");
                        setTimeout(() => el.classList.remove("ring-2", "ring-primary", "animate-pulse"), 2500);
                      }
                    }}
                    className="mt-2 text-[10px] text-amber-600 dark:text-amber-400 font-medium text-center hover:underline block w-full cursor-pointer"
                  >
                    Requires agreeing to Terms &amp; Conditions above
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="mt-3 text-center">
            <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider flex items-center justify-center gap-1.5">
              <Check className="h-3 h-3 text-emerald-500" /> Secure 256-bit Checkout &middot; Razorpay (RBI Regulated)
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

const PRICING_FALLBACK_CARDS: readonly FaqCard[] = [
  {
    id: "course-pricing",
    tab: "Courses",
    q: "How does the ₹99 course pricing work?",
    a: "Individual courses and website templates can be purchased ala-carte for just ₹99 with lifetime access, free future updates, and a verifiable digital certificate of technical mastery.",
  },
  {
    id: "career-pro-perks",
    tab: "Career Pro",
    q: "What is included with Career Pro?",
    a: "Career Pro provides all-access entry to 50+ production website templates with full source-code ZIP export, AI interview simulations, interactive Scrimba workshops, and high-DPI verified credentials.",
  },
  {
    id: "payment-methods",
    tab: "UPI & Cards",
    q: "What payment methods are supported in India?",
    a: "We support instant UPI (Google Pay, PhonePe, Paytm, BHIM), all major Credit/Debit Cards (Visa, Mastercard, RuPay), NetBanking from 50+ Indian banks, and supported international credit cards via Razorpay.",
  },
  {
    id: "gst-invoices",
    tab: "GST Invoices",
    q: "Do you issue official GST tax invoices?",
    a: "Yes. All transactions include 18% GST (CGST 9% + SGST 9% or IGST 18%) with complete HSN/SAC codes (998431). You can input your business GSTIN during checkout for input tax credit.",
  },
  {
    id: "cancellation",
    tab: "Cancellation",
    q: "Can I cancel my subscription at any time?",
    a: "Yes, you can cancel your subscription with one click from your billing dashboard. You will continue to have full Pro access until the end of your current billing cycle with zero renewal charges.",
  },
  {
    id: "refund-guarantee",
    tab: "Guarantee",
    q: "What is the 7-day money-back guarantee?",
    a: "If you are unsatisfied with Career Pro for any reason, request a refund within 7 days. If you have exported fewer than 2 source ZIPs, you receive a 100% full refund with an official GST credit note.",
  },
  {
    id: "creator-earnings",
    tab: "Creators",
    q: "How do creator payouts and commissions work?",
    a: "Educators and UI designers earn 80% on all course and template sales. Payouts are transferred automatically to your verified Indian bank account or UPI VPA via Razorpay.",
  },
];

function PricingLiveFaqSection() {
  const fetchFaqs = useServerFn(getPublicFaqs);
  const { data: dbFaqs } = useQuery({
    queryKey: ["public-faqs"],
    queryFn: () => fetchFaqs(),
    staleTime: 30_000,
  });

  const liveCards: readonly FaqCard[] = useMemo(() => {
    if (!dbFaqs || dbFaqs.length === 0) return PRICING_FALLBACK_CARDS;
    const priority = dbFaqs.filter((f) =>
      ["Billing", "Plans & Pricing", "Pricing", "Certificates", "Creators"].includes(f.category)
    );
    const chosen = priority.length >= 3 ? priority : dbFaqs;
    return chosen.slice(0, 12).map((f) => ({
      id: f.id,
      tab: f.category || "FAQ",
      q: f.question,
      a: f.answer,
    }));
  }, [dbFaqs]);

  return (
    <FaqDrawer
      label="Pricing & Billing"
      title="Questions before you sign."
      lead="Everything you need to know about plans, ₹99 single courses, 18% GST tax invoices, and creator revenue."
      drawer="Learnify · Pricing"
      count={Math.max(3, Math.min(12, liveCards.length))}
      open="1"
      single={true}
      finish="auto"
      cards={liveCards}
      askNote="Have a custom enterprise training requirement or bulk team query?"
      askLabel="Contact Billing"
      askHref="mailto:support.learnifyai@gmail.com"
    />
  );
}
