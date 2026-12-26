import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Shield,
  GraduationCap,
  Menu,
  Settings as SettingsIcon,
  Wallet as WalletIcon,
  Clapperboard,
  Wand2,
  ShoppingCart,
  Award,
  BarChart3,
  Users,
  Compass,
  Sparkles,
  PieChart,
  FolderOpen,
  Briefcase,
  ChevronRight,
  Cpu,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { useState, useEffect, lazy, Suspense } from "react";
import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import {
  Sidebar,
  SidebarBody,
  SidebarLink,
  useSidebar,
  type SidebarLinkItem,
} from "@/components/ui/sidebar";
import { UserAvatarMenu } from "@/components/UserAvatarMenu";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Logo } from "@/components/Logo";
import { HarkNotificationBell } from "@/components/notice/HarkNotificationBell";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { useFeatureFlags } from "@/hooks/use-feature-flags";
import { initAutomaticLocale } from "@/lib/locale-detection";

const GlobalSupportAgent = lazy(() =>
  import("@/components/GlobalSupportAgent").then((m) => ({ default: m.GlobalSupportAgent })),
);

interface NavItem {
  to: string;
  label: string;
  icon: typeof Sparkles;
  adminOnly?: boolean;
  creatorOnly?: boolean;
  careerProOnly?: boolean;
  featureKey?: string;
  section?: "main" | "creator" | "admin";
}

const nav: NavItem[] = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, section: "main" },
  {
    to: "/courses",
    label: "Courses",
    icon: GraduationCap,
    featureKey: "course_builder",
    section: "main",
  },
  { to: "/ai", label: "AI Tutor", icon: Sparkles, featureKey: "ai_tools", section: "main" },
  {
    to: "/career-studio",
    label: "Career Studio",
    icon: Briefcase,
    featureKey: "ai_tools",
    section: "main",
  },
  {
    to: "/community-hub",
    label: "Community",
    icon: Users,
    featureKey: "community",
    section: "main",
  },
  { to: "/coaching", label: "Coaching", icon: Compass, featureKey: "coaching", section: "main" },
  { to: "/ai-tools", label: "AI Tools", icon: Wand2, featureKey: "ai_tools", section: "main" },
  {
    to: "/certificates",
    label: "Certificates",
    icon: Award,
    section: "main",
  },
  { to: "/projects", label: "Template Mastery", icon: FolderOpen, section: "main" },
  { to: "/store", label: "XP Store", icon: ShoppingCart, section: "main" },
  { to: "/cart", label: "Cart", icon: ShoppingCart, section: "main" },
  { to: "/wallet", label: "Wallet", icon: WalletIcon, featureKey: "wallet", section: "main" },
  { to: "/settings", label: "Account", icon: SettingsIcon, section: "main" },
  { to: "/creator", label: "Creator", icon: BarChart3, creatorOnly: true, section: "creator" },
  { to: "/studio", label: "Studio", icon: Clapperboard, creatorOnly: true, section: "creator" },
  { to: "/admin", label: "Admin", icon: Shield, adminOnly: true, section: "admin" },
  {
    to: "/admin/subscriptions",
    label: "Subscriptions",
    icon: PieChart,
    adminOnly: true,
    section: "admin",
  },
  { to: "/admin/billing", label: "Billing OS", icon: BarChart3, adminOnly: true, section: "admin" },
];

const MOBILE_BOTTOM_NAV = [
  { to: "/dashboard", label: "Home", icon: LayoutDashboard },
  { to: "/courses", label: "Courses", icon: GraduationCap },
  { to: "/system-design", label: "System", icon: Cpu },
  { to: "/career-studio", label: "Career", icon: Briefcase },
  { to: "/settings", label: "More", icon: Menu },
];

function SidebarLogoHeader({ onNavigate }: { onNavigate?: () => void }) {
  const { open, pinned, setPinned, setOpen } = useSidebar();
  const isExpanded = pinned || open;

  const togglePin = () => {
    setPinned((prev) => {
      const next = !prev;
      setOpen(next);
      try {
        window.localStorage.setItem("learnify_sidebar_pinned", next ? "1" : "0");
      } catch {
        // ignore
      }
      return next;
    });
  };

  return (
    <div className="flex items-center justify-between gap-2 pb-3 mb-2 pr-12 md:pr-0 border-b border-border/70 shrink-0 min-h-[48px]">
      <Link
        to="/"
        aria-label="Learnify AI"
        onClick={onNavigate}
        className="flex items-center min-w-0 overflow-hidden"
      >
        {isExpanded ? <Logo height="h-9" /> : <Logo markOnly height="h-8" />}
      </Link>

      {isExpanded && (
        <button
          type="button"
          onClick={togglePin}
          title={pinned ? "Collapse sidebar (Ctrl+B)" : "Pin sidebar open (Ctrl+B)"}
          aria-label={pinned ? "Unpin sidebar" : "Pin sidebar open"}
          className={cn(
            "hidden md:inline-flex items-center justify-center h-8 w-8 rounded-lg border transition-colors shrink-0 cursor-pointer",
            pinned
              ? "bg-primary/10 border-primary/30 text-primary hover:bg-primary/15"
              : "border-transparent text-muted-foreground hover:bg-accent hover:text-foreground",
          )}
        >
          {pinned ? (
            <PanelLeftClose className="h-4 w-4" />
          ) : (
            <PanelLeftOpen className="h-4 w-4" />
          )}
        </button>
      )}
    </div>
  );
}

function DesktopPinTrigger() {
  const { pinned, setPinned, setOpen } = useSidebar();

  const toggle = () => {
    setPinned((prev) => {
      const next = !prev;
      setOpen(next);
      try {
        window.localStorage.setItem("learnify_sidebar_pinned", next ? "1" : "0");
      } catch {
        // ignore
      }
      return next;
    });
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggle}
      className="h-9 w-9 text-muted-foreground hover:text-foreground"
      aria-label={pinned ? "Collapse sidebar" : "Expand & pin sidebar"}
      title={pinned ? "Collapse sidebar (Ctrl+B)" : "Keep sidebar open (Ctrl+B)"}
    >
      {pinned ? <PanelLeftClose className="h-4 w-4" /> : <PanelLeftOpen className="h-4 w-4" />}
    </Button>
  );
}

function MobileMenuTrigger() {
  const { setOpen } = useSidebar();
  return (
    <Button
      variant="ghost"
      size="icon"
      className="h-10 w-10 -ml-1 text-foreground"
      onClick={() => setOpen(true)}
      aria-label="Open navigation menu"
    >
      <Menu className="h-5 w-5" />
    </Button>
  );
}

function SidebarNavSection({
  title,
  items,
  path,
  cartItemsCount,
  certItemsCount,
  onMobileNavigate,
}: {
  title?: string;
  items: NavItem[];
  path: string;
  cartItemsCount: number;
  certItemsCount: number;
  onMobileNavigate: () => void;
}) {
  const { open, pinned } = useSidebar();
  const isExpanded = pinned || open;

  if (items.length === 0) return null;

  return (
    <div className="space-y-1">
      {title && (
        <motion.div
          initial={false}
          animate={{
            opacity: isExpanded ? 1 : 0,
            height: isExpanded ? "auto" : 0,
          }}
          transition={{ duration: 0.15 }}
          className="px-2.5 pt-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/70 overflow-hidden whitespace-nowrap"
        >
          {title}
        </motion.div>
      )}
      {!isExpanded && title && <div className="my-2 mx-2 border-t border-border/60" />}

      {items.map((item) => {
        const active = path === item.to || path.startsWith(item.to + "/");
        const Icon = item.icon;
        const isCart = item.to === "/cart";
        const isCert = item.to === "/certificates";
        const badgeText =
          isCart && cartItemsCount > 0
            ? String(cartItemsCount)
            : isCert && certItemsCount > 0
              ? String(certItemsCount)
              : null;

        const linkItem: SidebarLinkItem = {
          label: item.label,
          href: item.to,
          icon: <Icon className={cn("h-4 w-4 shrink-0", active && "text-primary")} />,
          badge: badgeText,
          badgeTone: isCert ? "success" : "default",
          isActive: active,
        };

        const tourId = `nav-${item.to.replace(/^\/+/, "").split("/")[0] || "dashboard"}`;

        return (
          <div key={item.to} data-tour={tourId}>
            <SidebarLink
              link={linkItem}
              onClick={onMobileNavigate}
              trailing={
                active ? <ChevronRight className="h-3.5 w-3.5 text-primary/60 shrink-0" /> : null
              }
            />
          </div>
        );
      })}
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { user, isAdmin, isCreator } = useAuth();
  const { data: flags } = useFeatureFlags();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const currentSub = useQuery({
    enabled: !!user,
    queryKey: ["my-subscription", user?.id],
    queryFn: async () => {
      const { data } = await (supabase as any)
        .from("user_subscriptions")
        .select("*, plan:pricing_plans(*)")
        .eq("user_id", user!.id)
        .eq("status", "active")
        .maybeSingle();
      return data || null;
    },
  });
  const activePlanName = currentSub.data?.plan?.name?.toLowerCase() || "free";
  const hasCareerPro = activePlanName === "career pro" || activePlanName === "enterprise";

  const navItems = nav.filter((n) => {
    if (n.adminOnly && !isAdmin) return false;
    if (n.creatorOnly && !isCreator) return false;
    if (n.careerProOnly && !hasCareerPro) return false;
    if (n.featureKey) {
      const flag = flags?.find((f: any) => f.key === n.featureKey);
      if (flag && (!flag.enabled || flag.maintenance_mode)) return false;
    }
    return true;
  });

  const cartCount = useQuery({
    enabled: !!user,
    queryKey: ["cart-count", user?.id],
    queryFn: async () => {
      const { count } = await supabase
        .from("cart_items")
        .select("*", { count: "exact", head: true })
        .eq("user_id", user!.id);
      return count ?? 0;
    },
  });

  const certCount = useQuery({
    enabled: !!user,
    queryKey: ["sidebar-certs-count", user?.id],
    queryFn: async () => {
      const { count } = await supabase
        .from("certificates")
        .select("*", { count: "exact", head: true })
        .eq("user_id", user!.id);
      return count ?? 0;
    },
    staleTime: 60_000,
  });

  const mainNav = navItems.filter((n) => n.section === "main");
  const creatorNav = navItems.filter((n) => n.section === "creator");
  const adminNav = navItems.filter((n) => n.section === "admin");

  useEffect(() => {
    initAutomaticLocale();
  }, []);

  const handleMobileNavigate = () => {
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setSidebarOpen(false);
    }
  };

  const HeaderUserControls = ({ compact = false }: { compact?: boolean }) => (
    <div className="flex items-center gap-2 shrink-0">
      <UserAvatarMenu showName={!compact} size={compact ? "sm" : "md"} />
      {(cartCount.data ?? 0) > 0 && (
        <Link
          to="/cart"
          className="relative p-2 rounded-full hover:bg-accent transition-colors min-h-[40px] min-w-[40px] inline-flex items-center justify-center"
          aria-label="Shopping Cart"
        >
          <ShoppingCart className="h-4 w-4 text-muted-foreground" />
          <span className="absolute -top-0.5 -right-0.5 text-[9px] bg-primary text-primary-foreground rounded-full min-w-[16px] h-4 flex items-center justify-center font-semibold">
            {cartCount.data}
          </span>
        </Link>
      )}
      <HarkNotificationBell />
      <ThemeToggle />
    </div>
  );

  return (
    <div className="min-h-[100dvh] bg-background flex">
      <Sidebar open={sidebarOpen} setOpen={setSidebarOpen}>
        {/* Animated Desktop Sidebar + Slide-Out Mobile Drawer */}
        <SidebarBody className="justify-between gap-4" hideMobileBar>
          <div className="flex flex-col flex-1 overflow-y-auto overflow-x-hidden no-scrollbar">
            <SidebarLogoHeader onNavigate={handleMobileNavigate} />
            <nav className="flex flex-col gap-1 mt-1" aria-label="Main navigation">
              <SidebarNavSection
                items={mainNav}
                path={path}
                cartItemsCount={cartCount.data ?? 0}
                certItemsCount={certCount.data ?? 0}
                onMobileNavigate={handleMobileNavigate}
              />
              <SidebarNavSection
                title="Creator"
                items={creatorNav}
                path={path}
                cartItemsCount={cartCount.data ?? 0}
                certItemsCount={certCount.data ?? 0}
                onMobileNavigate={handleMobileNavigate}
              />
              <SidebarNavSection
                title="Admin"
                items={adminNav}
                path={path}
                cartItemsCount={cartCount.data ?? 0}
                certItemsCount={certCount.data ?? 0}
                onMobileNavigate={handleMobileNavigate}
              />
            </nav>
          </div>

          {/* Mobile Drawer Footer User Controls */}
          <div className="md:hidden border-t border-border pt-3 flex items-center justify-between gap-2 shrink-0">
            <UserAvatarMenu showName />
            <ThemeToggle />
          </div>
        </SidebarBody>

        {/* Mobile top bar */}
        <div className="md:hidden fixed top-0 left-0 right-0 z-40 h-14 bg-card/90 backdrop-blur-lg border-b border-border flex items-center px-3 gap-2">
          <MobileMenuTrigger />
          <Link to="/" className="flex items-center" aria-label="Learnify AI">
            <Logo height="h-7" />
          </Link>
          <div className="flex-1" />
          <HeaderUserControls compact />
        </div>

        {/* Right workspace column: Desktop Top-Right User/Notification/Theme Header + Main */}
        <div className="flex-1 min-w-0 flex flex-col">
          <header className="hidden md:flex sticky top-0 z-30 h-16 items-center justify-between border-b border-border bg-card/75 backdrop-blur-lg px-6 shrink-0">
            <div className="flex items-center gap-2">
              <DesktopPinTrigger />
            </div>
            <HeaderUserControls />
          </header>

          <main className="flex-1 min-w-0 pt-14 pb-20 md:pt-0 md:pb-0">{children}</main>
        </div>
      </Sidebar>

      {/* Mobile bottom nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-card/95 backdrop-blur-xl border-t border-border/80 safe-area-bottom shadow-lg">
        <div className="flex items-center justify-around h-15 px-1">
          {MOBILE_BOTTOM_NAV.map((item) => {
            const active =
              path === item.to || (item.to !== "/dashboard" && path.startsWith(item.to));
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 w-14 py-1 rounded-xl transition-all select-none min-h-[44px]",
                  active ? "text-primary font-bold" : "text-muted-foreground active:text-foreground",
                )}
              >
                <Icon className="h-5 w-5" strokeWidth={active ? 2.5 : 2} />
                <span className="text-[10px] tracking-tight leading-none">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      <Suspense fallback={null}>
        <GlobalSupportAgent />
      </Suspense>
    </div>
  );
}
