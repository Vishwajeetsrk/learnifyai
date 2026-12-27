import { createFileRoute, Link, Outlet, useLocation, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient, useIsFetching } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  Users,
  ShieldAlert,
  Wallet,
  BarChart3,
  Bell,
  Loader2,
  Download,
  RefreshCw,
  Calendar as CalendarIcon,
  MoreHorizontal,
  Pencil,
  Plus,
  KeyRound,
  Ban,
  Trash2,
  CheckCircle2,
  Sparkles,
  ShieldCheck,
  UserPlus,
  VideoOff,
  Award,
  Mail,
  Send,
  Eye,
  Save,
  ShoppingCart,
  Activity,
  Megaphone,
  MonitorPlay,
  Brain,
  Server,
  Compass,
  GripVertical,
  LayoutGrid,
  RotateCcw,
  EyeOff,
} from "lucide-react";
import {
  DraggableWidgetGrid,
  type WidgetItem,
  type WidgetSize,
} from "@/components/ui/draggable-widget-grid";

import { Checkbox } from "@/components/ui/checkbox";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  format,
  startOfWeek,
  startOfMonth,
  subDays,
  eachDayOfInterval,
  parse,
  differenceInCalendarDays,
  startOfDay,
  endOfDay,
} from "date-fns";
import * as ExcelJS from "exceljs";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import {
  adminListUsers,
  adminUpdateUser,
  adminSetPassword,
  adminSetDisabled,
  adminDeleteUser,
  adminSetAiCredits,
  adminSetUserRoles,
  adminCreateUser,
} from "@/lib/admin-users.functions";
import { DemandForecastWidget } from "@/components/DemandForecastWidget";
import { EmailTemplatesManager } from "@/components/admin/EmailTemplatesManager";
import { getCoupons } from "@/lib/billing.functions";

const APP_ROLES = [
  "super_admin",
  "admin",
  "creator",
  "student",
  "issuer",
  "coach",
] as const;
type AppRole = (typeof APP_ROLES)[number];

// Activity SVG icon (placed after all imports to avoid bundle initialization crash)
function ActivityIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
    </svg>
  );
}

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({ meta: [{ title: "Admin Command Center — Learnify AI" }] }),
  component: AdminPage,
});

const inr = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);
const fmtDate = (d: Date) => format(d, "dd-MM-yyyy");

type RangePreset = "7d" | "month" | "90d" | "custom";

function AdminPage() {
  const location = useLocation();

  if (location.pathname !== "/admin") return <Outlet />;
  return <AdminOverview />;
}

function AdminOverview() {
  const { user, isAdmin, loading } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [forbidden, setForbidden] = useState(false);

  // ───────── Customizable Admin Dashboard Widget Grid ─────────
  const ADMIN_LAYOUT_KEY = "learnify_admin_dashboard_layout_v1";
  const DEFAULT_ADMIN_WIDGETS: WidgetItem[] = useMemo(
    () => [
      { id: "kpi_revenue", size: "sm", label: "Total Revenue" },
      { id: "kpi_students", size: "sm", label: "Active Students" },
      { id: "kpi_courses", size: "sm", label: "Courses Created" },
      { id: "kpi_promos", size: "sm", label: "Active Promos" },
      { id: "metric_week", size: "wide", label: "This Week Revenue" },
      { id: "metric_month", size: "wide", label: "This Month Revenue" },
      { id: "chart_daily", size: "lg", label: "Daily Revenue" },
      { id: "chart_weekly", size: "lg", label: "Weekly Revenue" },
    ],
    [],
  );

  const [customizeLayout, setCustomizeLayout] = useState(false);
  const [gridVersion, setGridVersion] = useState(0);
  const [adminWidgets, setAdminWidgets] = useState<WidgetItem[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem("learnify_admin_dashboard_layout_v1");
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed?.items) && parsed.items.length > 0) return parsed.items;
        }
      } catch {}
    }
    return [
      { id: "kpi_revenue", size: "sm", label: "Total Revenue" },
      { id: "kpi_students", size: "sm", label: "Active Students" },
      { id: "kpi_courses", size: "sm", label: "Courses Created" },
      { id: "kpi_promos", size: "sm", label: "Active Promos" },
      { id: "metric_week", size: "wide", label: "This Week Revenue" },
      { id: "metric_month", size: "wide", label: "This Month Revenue" },
      { id: "chart_daily", size: "lg", label: "Daily Revenue" },
      { id: "chart_weekly", size: "lg", label: "Weekly Revenue" },
    ];
  });
  const [hiddenWidgetIds, setHiddenWidgetIds] = useState<string[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem("learnify_admin_dashboard_layout_v1");
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed?.hidden)) return parsed.hidden;
        }
      } catch {}
    }
    return [];
  });

  const persistAdminLayout = (nextItems: WidgetItem[], nextHidden: string[]) => {
    try {
      localStorage.setItem(
        ADMIN_LAYOUT_KEY,
        JSON.stringify({ items: nextItems, hidden: nextHidden }),
      );
    } catch {}
  };

  const visibleAdminWidgets = useMemo(
    () => adminWidgets.filter((w) => !hiddenWidgetIds.includes(w.id)),
    [adminWidgets, hiddenWidgetIds],
  );

  const cycleWidgetSize = (id: string) => {
    const order: WidgetSize[] = ["sm", "wide", "tall", "lg"];
    const next = adminWidgets.map((w) => {
      if (w.id !== id) return w;
      const idx = order.indexOf(w.size);
      return { ...w, size: order[(idx + 1) % order.length] };
    });
    setAdminWidgets(next);
    persistAdminLayout(next, hiddenWidgetIds);
    setGridVersion((v) => v + 1);
  };

  const toggleHideWidget = (id: string) => {
    const nextHidden = hiddenWidgetIds.includes(id)
      ? hiddenWidgetIds.filter((x) => x !== id)
      : [...hiddenWidgetIds, id];
    setHiddenWidgetIds(nextHidden);
    persistAdminLayout(adminWidgets, nextHidden);
    setGridVersion((v) => v + 1);
  };

  const resetAdminLayout = () => {
    setAdminWidgets(DEFAULT_ADMIN_WIDGETS);
    setHiddenWidgetIds([]);
    persistAdminLayout(DEFAULT_ADMIN_WIDGETS, []);
    setGridVersion((v) => v + 1);
    toast.success("Admin dashboard layout reset to default");
  };

  // ───────── Date range filter (default last 30 days) ─────────
  const today = useMemo(() => new Date(), []);
  const [preset, setPreset] = useState<RangePreset>("7d");
  const [from, setFrom] = useState<Date>(subDays(today, 6));
  const [to, setTo] = useState<Date>(today);
  const [txFilter, setTxFilter] = useState<string>("all");

  const TX_FILTERS = [
    { value: "all", label: "All" },
    { value: "topup", label: "Top-up" },
    { value: "subscription", label: "Subscription" },
    { value: "course", label: "Course purchase" },
    { value: "creator", label: "Creator earning" },
    { value: "withdrawal", label: "Withdrawal" },
  ];

  const txFilterFn = (t: { description?: string | null; type: string }) => {
    if (txFilter === "all") return true;
    const desc = (t.description ?? "").toLowerCase();
    switch (txFilter) {
      case "topup":
        return desc.includes("top-up") || desc.includes("topup");
      case "subscription":
        return desc.includes("purchased plan");
      case "course":
        return desc.includes("course purchase");
      case "creator":
        return desc.includes("creator earning");
      case "withdrawal":
        return desc.includes("withdrawal");
      default:
        return true;
    }
  };

  const applyPreset = (p: RangePreset) => {
    setPreset(p);
    const now = new Date();
    if (p === "7d") {
      setFrom(subDays(now, 6));
      setTo(now);
    } else if (p === "month") {
      setFrom(startOfMonth(now));
      setTo(now);
    } else if (p === "90d") {
      setFrom(subDays(now, 89));
      setTo(now);
    }
  };

  useEffect(() => {
    if (!loading && !isAdmin) setForbidden(true);
  }, [loading, isAdmin]);

  // ───────── QUERIES ─────────
  const fetchCoupons = useServerFn(getCoupons);
  const couponsQuery = useQuery({
    enabled: isAdmin && typeof window !== "undefined",
    queryKey: ["admin-coupons"],
    queryFn: () => fetchCoupons({ data: undefined }),
  });

  const coursesCountQuery = useQuery({
    enabled: isAdmin && typeof window !== "undefined",
    queryKey: ["admin", "courses-count"],
    queryFn: async () => {
      const { count, error } = await supabase
        .from("courses")
        .select("id", { count: "exact", head: true });
      if (error) throw error;
      return count ?? 0;
    },
  });

  const activeStudentsQuery = useQuery({
    enabled: isAdmin && typeof window !== "undefined",
    queryKey: ["admin", "active-students-count"],
    queryFn: async () => {
      // 1. Count distinct students with explicit student role
      const { data: studentRoles, error: rolesError } = await supabase
        .from("user_roles")
        .select("user_id")
        .eq("role", "student");

      if (!rolesError && studentRoles && studentRoles.length > 0) {
        const distinct = new Set(studentRoles.map((r) => r.user_id));
        return distinct.size;
      }

      // 2. Count enrollments if present
      const { count: enrollmentsCount } = await supabase
        .from("enrollments")
        .select("user_id", { count: "exact", head: true });
      if (enrollmentsCount && enrollmentsCount > 0) return enrollmentsCount;

      // 3. Fallback to total registered learners from profiles
      const { count, error } = await supabase
        .from("profiles")
        .select("id", { count: "exact", head: true });
      if (error) throw error;
      return count ?? 0;
    },
  });

  const aiReq24hQuery = useQuery({
    enabled: isAdmin && typeof window !== "undefined",
    queryKey: ["admin", "ai24"],
    queryFn: async () => {
      const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const { count, error } = await supabase
        .from("chat_messages")
        .select("id", { count: "exact", head: true })
        .gte("created_at", since);
      if (error) throw error;
      return count ?? 0;
    },
  });

  const notificationsQuery = useQuery({
    enabled: isAdmin && typeof window !== "undefined",
    queryKey: ["admin", "notifications"],
    queryFn: async () => {
      const { count, error } = await supabase
        .from("notifications")
        .select("id", { count: "exact", head: true });
      if (error) throw error;
      return count ?? 0;
    },
  });

  // Transactions in selected range
  const fromIso = startOfDay(from).toISOString();
  const toIso = endOfDay(to).toISOString();
  const txQuery = useQuery({
    enabled: isAdmin && typeof window !== "undefined",
    queryKey: ["admin", "transactions", fromIso, toIso],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("wallet_transactions")
        .select("id, user_id, amount_inr, type, status, description, created_at")
        .gte("created_at", fromIso)
        .lte("created_at", toIso)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const listUsersFn = useServerFn(adminListUsers);
  const usersQuery = useQuery({
    enabled: isAdmin && typeof window !== "undefined",
    queryKey: ["admin", "users"],
    queryFn: async () => {
      try {
        const res = await listUsersFn();
        if (!res || typeof res !== "object") {
          throw new Error("Invalid or empty response from admin API");
        }
        return res;
      } catch (err: any) {
        console.error("[admin.tsx] usersQuery error:", err);
        throw err;
      }
    },
  });

  const userMap = new Map<string, any>((usersQuery.data?.rows ?? []).map((u: any) => [u.id, u]));

  const [userRoleFilter, setUserRoleFilter] = useState<string>("all");
  const [userSearchQuery, setUserSearchQuery] = useState<string>("");

  const filteredUsers = useMemo(() => {
    const rows = (usersQuery.data?.rows ?? []) as any[];
    return rows.filter((u: any) => {
      const q = userSearchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        (u.full_name ?? "").toLowerCase().includes(q) ||
        (u.email ?? "").toLowerCase().includes(q) ||
        (u.id ?? "").toLowerCase().includes(q);

      if (!matchesSearch) return false;

      if (userRoleFilter === "all") return true;
      if (userRoleFilter === "disabled") return Boolean(u.disabled);
      if (userRoleFilter === "student") {
        return (
          !u.disabled &&
          ((u.roles || []).includes("student") ||
            ((u.roles || []).length === 0 &&
              !(u.roles || []).includes("super_admin") &&
              !(u.roles || []).includes("admin")))
        );
      }
      return (u.roles || []).includes(userRoleFilter);
    });
  }, [usersQuery.data?.rows, userRoleFilter, userSearchQuery]);

  // Cohorts
  const adminCohortsQuery = useQuery({
    enabled: isAdmin && typeof window !== "undefined",
    queryKey: ["admin", "cohorts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cohorts")
        .select(
          "id, title, description, kind, starts_at, capacity, status, creator_id, created_at, meeting_url",
        )
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data ?? [];
    },
  });

  // Withdrawal requests
  const withdrawalsQuery = useQuery({
    enabled: isAdmin && typeof window !== "undefined",
    queryKey: ["admin", "withdrawals"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("creator_withdrawals")
        .select(
          "id, user_id, amount_inr, method, destination, status, admin_notes, created_at, processed_at",
        )
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return data ?? [];
    },
  });

  // AI cost in range
  const aiCostQuery = useQuery({
    enabled: isAdmin && typeof window !== "undefined",
    queryKey: ["admin", "ai-cost", fromIso, toIso],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("ai_usage")
        .select("model, cost_usd, cost_inr, total_tokens, created_at")
        .gte("created_at", fromIso)
        .lte("created_at", toIso)
        .order("created_at", { ascending: false })
        .limit(5000);
      if (error) throw error;
      return data ?? [];
    },
  });

  // Creator/Coach applications queue
  const creatorAppsQuery = useQuery({
    enabled: isAdmin && typeof window !== "undefined",
    queryKey: ["admin", "creator-apps"],
    queryFn: async () => {
      const { data: apps, error: appErr } = await supabase
        .from("creator_applications")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);
      if (appErr) throw appErr;

      if (!apps || apps.length === 0) return [];

      const userIds = Array.from(new Set(apps.map((a) => a.user_id)));
      const { data: profiles, error: profErr } = await supabase
        .from("profiles")
        .select("id, full_name, email, avatar_url")
        .in("id", userIds);

      if (profErr) throw profErr;

      const profileMap = new Map(profiles?.map((p) => [p.id, p]));
      return apps.map((app) => ({
        ...app,
        profiles: profileMap.get(app.user_id) || null,
      }));
    },
  });

  // ───────── REALTIME ─────────
  useEffect(() => {
    if (!isAdmin) return;
    const ch = supabase
      .channel("admin-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "wallet_transactions" }, () =>
        qc.invalidateQueries({ queryKey: ["admin", "transactions"] }),
      )
      .on("postgres_changes", { event: "*", schema: "public", table: "profiles" }, () =>
        qc.invalidateQueries({ queryKey: ["admin", "users"] }),
      )
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages" }, () =>
        qc.invalidateQueries({ queryKey: ["admin", "ai24"] }),
      )
      .on("postgres_changes", { event: "*", schema: "public", table: "notifications" }, () =>
        qc.invalidateQueries({ queryKey: ["admin", "notifications"] }),
      )
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "ai_usage" }, () =>
        qc.invalidateQueries({ queryKey: ["admin", "ai-cost"] }),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [isAdmin, qc]);

  // ───────── DERIVED METRICS (range-aware) ─────────
  const tx = txQuery.data ?? [];
  const filteredTx = useMemo(() => tx.filter(txFilterFn), [tx, txFilter]);
  const rangeRevenue = useMemo(
    () =>
      tx
        .filter((t) => t.status === "completed" && t.type === "credit")
        .reduce((s, t) => s + Number(t.amount_inr), 0),
    [tx],
  );
  const weeklyRevenue = useMemo(() => {
    const wkStart = startOfWeek(new Date(), { weekStartsOn: 1 });
    return tx
      .filter(
        (t) => t.status === "completed" && t.type === "credit" && new Date(t.created_at) >= wkStart,
      )
      .reduce((s, t) => s + Number(t.amount_inr), 0);
  }, [tx]);
  const monthlyRevenue = useMemo(() => {
    const mStart = startOfMonth(new Date());
    return tx
      .filter(
        (t) => t.status === "completed" && t.type === "credit" && new Date(t.created_at) >= mStart,
      )
      .reduce((s, t) => s + Number(t.amount_inr), 0);
  }, [tx]);

  // Daily series across the selected range
  const dailySeries = useMemo(() => {
    const days = eachDayOfInterval({ start: from, end: to });
    const buckets = new Map(days.map((d) => [format(d, "yyyy-MM-dd"), 0] as [string, number]));
    for (const t of tx) {
      if (t.status !== "completed" || t.type !== "credit") continue;
      const k = format(new Date(t.created_at), "yyyy-MM-dd");
      if (buckets.has(k)) buckets.set(k, (buckets.get(k) ?? 0) + Number(t.amount_inr));
    }
    return Array.from(buckets, ([date, revenue]) => ({
      date: format(new Date(date), "dd-MM"),
      revenue,
    }));
  }, [tx, from, to]);

  // Weekly series across the range (max 16 buckets)
  const weeklySeries = useMemo(() => {
    const totalDays = Math.max(1, differenceInCalendarDays(to, from) + 1);
    const weeks = Math.max(1, Math.ceil(totalDays / 7));
    const out: { week: string; revenue: number }[] = [];
    for (let i = 0; i < weeks; i++) {
      const ws = subDays(to, (weeks - i) * 7 - 1);
      const we = subDays(to, (weeks - i - 1) * 7 - 1);
      const sum = tx
        .filter(
          (t) =>
            t.status === "completed" &&
            t.type === "credit" &&
            new Date(t.created_at) >= ws &&
            new Date(t.created_at) <= we,
        )
        .reduce((s, t) => s + Number(t.amount_inr), 0);
      out.push({ week: format(ws, "dd-MM"), revenue: sum });
    }
    return out;
  }, [tx, from, to]);

  const rangeLabel = `${fmtDate(from)} → ${fmtDate(to)}`;

  const handleExport = async () => {
    const wb = new ExcelJS.Workbook();
    wb.creator = user?.email ?? "admin";
    wb.created = new Date();

    const styleSheet = (ws: ExcelJS.Worksheet, widths: number[], headerFill?: string) => {
      widths.forEach((w, i) => {
        ws.getColumn(i + 1).width = w;
      });
      if (headerFill) {
        const h = ws.getRow(1);
        h.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 11 };
        h.fill = { type: "pattern", pattern: "solid", fgColor: { argb: headerFill } };
        h.alignment = { horizontal: "center", vertical: "middle" };
        h.commit();
      }
    };

    // ─── DASHBOARD SHEET ───
    const dash = wb.addWorksheet("Dashboard");
    dash.mergeCells("A1:F1");
    const titleRow = dash.getRow(1);
    titleRow.getCell(1).value = "LEARNIFY AI — ADMIN DASHBOARD REPORT";
    titleRow.font = { bold: true, size: 16, color: { argb: "FFFFFFFF" } };
    titleRow.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF2E4057" } };
    titleRow.alignment = { horizontal: "center", vertical: "middle" };
    titleRow.height = 40;

    dash.addRow([]);
    const hRow = dash.addRow(["Metric", "Value", "Period", "Growth", "Status", "Notes"]);
    hRow.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 11 };
    hRow.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF4472C4" } };
    hRow.alignment = { horizontal: "center", vertical: "middle" };

    const dashMetrics = [
      ["Report Period", rangeLabel, "—", "—", "✓", "Admin report range"],
      ["Total Users", usersQuery.data?.total ?? 0, "All time", "—", "✓", "Registered accounts"],
      [
        "AI Requests (24h)",
        aiReq24hQuery.data ?? 0,
        "Last 24h",
        "—",
        (aiReq24hQuery.data ?? 0) > 0 ? "✓ Active" : "⚠ Idle",
        "Chat messages",
      ],
      [
        "Revenue in Period",
        `₹${rangeRevenue.toLocaleString("en-IN")}`,
        rangeLabel,
        `Week: ₹${weeklyRevenue.toLocaleString("en-IN")}`,
        rangeRevenue > 0 ? "✓" : "—",
        "Completed credits",
      ],
      [
        "This Week Revenue",
        `₹${weeklyRevenue.toLocaleString("en-IN")}`,
        "This week",
        `Month: ₹${monthlyRevenue.toLocaleString("en-IN")}`,
        "✓",
        "Mon—Sun",
      ],
      [
        "This Month Revenue",
        `₹${monthlyRevenue.toLocaleString("en-IN")}`,
        "This month",
        "—",
        "✓",
        "Month to date",
      ],
      ["Notifications", notificationsQuery.data ?? 0, "All time", "—", "✓", "Total sent"],
      [
        "Generated",
        format(new Date(), "dd-MM-yyyy HH:mm"),
        "—",
        "—",
        "—",
        `By ${user?.email ?? "admin"}`,
      ],
    ];
    dashMetrics.forEach((r) => dash.addRow(r));
    dash.getColumn(1).width = 25;
    dash.getColumn(2).width = 25;
    dash.getColumn(3).width = 18;
    dash.getColumn(4).width = 22;
    dash.getColumn(5).width = 14;
    dash.getColumn(6).width = 25;

    // Style data cells with alternating colors
    for (let i = 4; i <= 4 + dashMetrics.length; i++) {
      const row = dash.getRow(i);
      if (i % 2 === 0)
        row.eachCell((c) => {
          c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF2F7FB" } };
        });
      row.alignment = { vertical: "middle" };
    }

    // ─── DAILY REVENUE ───
    const dailyWs = wb.addWorksheet("Daily Revenue");
    dailyWs.addRow(["Date", "Revenue (₹)"]);
    dailySeries.forEach((d) => dailyWs.addRow([d.date, d.revenue]));
    dailyWs.addRow([]);
    const dailyTotal = dailySeries.reduce((s, d) => s + d.revenue, 0);
    dailyWs.addRow(["TOTAL", dailyTotal]);
    const dtRow = dailyWs.lastRow!;
    dtRow.font = { bold: true, size: 12 };
    dtRow.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE8F0FE" } };
    styleSheet(dailyWs, [18, 18], "FF4472C4");
    // Data bars on revenue column
    if (dailySeries.length > 0) {
      const maxRev = Math.max(...dailySeries.map((d) => d.revenue), 1);
      dailySeries.forEach((d, i) => {
        const cell = dailyWs.getCell(i + 2, 2);
        if (d.revenue > 0) {
          cell.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: {
              argb:
                "FF" +
                Math.round((d.revenue / maxRev) * 180 + 40)
                  .toString(16)
                  .padStart(2, "0") +
                "A6D8",
            },
          };
        }
      });
    }

    // ─── WEEKLY REVENUE ───
    const weeklyWs = wb.addWorksheet("Weekly Revenue");
    weeklyWs.addRow(["Week Starting", "Revenue (₹)"]);
    weeklySeries.forEach((w) => weeklyWs.addRow([w.week, w.revenue]));
    weeklyWs.addRow([]);
    const weeklyTotal = weeklySeries.reduce((s, w) => s + w.revenue, 0);
    weeklyWs.addRow(["TOTAL", weeklyTotal]);
    const wtRow = weeklyWs.lastRow!;
    wtRow.font = { bold: true, size: 12 };
    wtRow.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE8F0FE" } };
    styleSheet(weeklyWs, [20, 18], "FF4472C4");

    // ─── REVENUE BREAKDOWN (Pie-style table) ───
    const pieWs = wb.addWorksheet("Revenue Breakdown");
    pieWs.addRow(["Category", "Amount (₹)", "% of Total"]);
    const catData: { label: string; amount: number }[] = [
      {
        label: "Top-ups",
        amount: tx
          .filter(
            (t) =>
              t.status === "completed" &&
              t.type === "credit" &&
              (t.description ?? "").toLowerCase().includes("top-up"),
          )
          .reduce((s, t) => s + Number(t.amount_inr), 0),
      },
      {
        label: "Subscriptions",
        amount: tx
          .filter(
            (t) =>
              t.status === "completed" &&
              t.type === "credit" &&
              (t.description ?? "").toLowerCase().includes("purchased plan"),
          )
          .reduce((s, t) => s + Number(t.amount_inr), 0),
      },
      {
        label: "Course Purchases",
        amount: tx
          .filter(
            (t) =>
              t.status === "completed" &&
              t.type === "credit" &&
              (t.description ?? "").toLowerCase().includes("course purchase"),
          )
          .reduce((s, t) => s + Number(t.amount_inr), 0),
      },
      {
        label: "Other",
        amount: tx
          .filter(
            (t) =>
              t.status === "completed" &&
              t.type === "credit" &&
              !["topup", "subscription", "course"].some((k) =>
                (t.description ?? "").toLowerCase().includes(k),
              ),
          )
          .reduce((s, t) => s + Number(t.amount_inr), 0),
      },
    ];
    const totalCat = catData.reduce((s, c) => s + c.amount, 0) || 1;
    catData.forEach((c) =>
      pieWs.addRow([c.label, c.amount, ((c.amount / totalCat) * 100).toFixed(1) + "%"]),
    );
    pieWs.addRow([]);
    pieWs.addRow(["TOTAL", totalCat, "100%"]);
    const pieTotalRow = pieWs.lastRow!;
    pieTotalRow.font = { bold: true };
    pieTotalRow.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF2F7FB" } };
    pieWs.getColumn(1).width = 22;
    pieWs.getColumn(2).width = 18;
    pieWs.getColumn(3).width = 14;
    styleSheet(pieWs, [22, 18, 14], "FF2E75B6");
    // Data bars
    const maxCat = Math.max(...catData.map((c) => c.amount), 1);
    catData.forEach((c, i) => {
      const cell = pieWs.getCell(i + 2, 2);
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: {
          argb:
            "FF" +
            Math.round((c.amount / maxCat) * 180 + 50)
              .toString(16)
              .padStart(2, "0") +
            "8CC6",
        },
      };
    });

    // ─── TRANSACTIONS ───
    const txWs = wb.addWorksheet("Transactions");
    const txHead = txWs.addRow([
      "ID",
      "User ID",
      "Amount (₹)",
      "Type",
      "Status",
      "Description",
      "Date",
    ]);
    txHead.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 11 };
    txHead.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF2E75B6" } };
    txHead.alignment = { horizontal: "center", vertical: "middle" };
    tx.forEach((t) =>
      txWs.addRow([
        t.id.slice(0, 8) + "…",
        t.user_id.slice(0, 8) + "…",
        Number(t.amount_inr),
        t.type,
        t.status,
        t.description ?? "",
        format(new Date(t.created_at), "dd-MM-yyyy HH:mm"),
      ]),
    );
    txWs.getColumn(1).width = 14;
    txWs.getColumn(2).width = 14;
    txWs.getColumn(3).width = 14;
    txWs.getColumn(4).width = 10;
    txWs.getColumn(5).width = 12;
    txWs.getColumn(6).width = 35;
    txWs.getColumn(7).width = 20;

    // ─── USERS ───
    const userRows = usersQuery.data?.rows ?? [];
    const usersWs = wb.addWorksheet("Users");
    const uHead = usersWs.addRow([
      "ID",
      "Name",
      "Email",
      "Roles",
      "Status",
      "AI Credits",
      "Joined",
      "Last Sign In",
    ]);
    uHead.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 11 };
    uHead.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF548235" } };
    uHead.alignment = { horizontal: "center", vertical: "middle" };
    userRows.forEach((u) =>
      usersWs.addRow([
        u.id.slice(0, 8) + "…",
        u.full_name ?? "",
        u.email ?? "",
        u.roles.join(", "),
        u.disabled ? "Banned" : "Active",
        u.credits_remaining,
        format(new Date(u.created_at), "dd-MM-yyyy"),
        u.last_sign_in_at ? format(new Date(u.last_sign_in_at), "dd-MM-yyyy HH:mm") : "Never",
      ]),
    );
    usersWs.getColumn(1).width = 14;
    usersWs.getColumn(2).width = 22;
    usersWs.getColumn(3).width = 30;
    usersWs.getColumn(4).width = 28;
    usersWs.getColumn(5).width = 12;
    usersWs.getColumn(6).width = 12;
    usersWs.getColumn(7).width = 14;
    usersWs.getColumn(8).width = 20;

    // ─── AI COSTS ───
    const aiCosts = aiCostQuery.data ?? [];
    if (aiCosts.length > 0) {
      const aiWs = wb.addWorksheet("AI Costs");
      const aiHead = aiWs.addRow(["Model", "Cost (USD)", "Cost (INR)", "Tokens", "Date"]);
      aiHead.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 11 };
      aiHead.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFBF8F00" } };
      aiHead.alignment = { horizontal: "center", vertical: "middle" };
      aiCosts.forEach((a) =>
        aiWs.addRow([
          a.model ?? "unknown",
          Number(a.cost_usd ?? 0).toFixed(4),
          Number(a.cost_inr ?? 0).toFixed(2),
          a.total_tokens ?? 0,
          format(new Date(a.created_at), "dd-MM-yyyy HH:mm"),
        ]),
      );
      const tUsd = aiCosts.reduce((s, a) => s + Number(a.cost_usd ?? 0), 0);
      const tInr = aiCosts.reduce((s, a) => s + Number(a.cost_inr ?? 0), 0);
      const tTok = aiCosts.reduce((s, a) => s + Number(a.total_tokens ?? 0), 0);
      const aiTotalRow = aiWs.addRow(["TOTAL", tUsd.toFixed(4), tInr.toFixed(2), tTok, ""]);
      aiTotalRow.font = { bold: true, size: 12 };
      aiTotalRow.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFF3CD" } };
      aiWs.getColumn(1).width = 25;
      aiWs.getColumn(2).width = 14;
      aiWs.getColumn(3).width = 14;
      aiWs.getColumn(4).width = 14;
      aiWs.getColumn(5).width = 20;
    }

    // ─── Download ───
    const buffer = await wb.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Learnify-Report_${fmtDate(from)}_to_${fmtDate(to)}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Report downloaded!");
  };

  const handleExportCSV = (all = false) => {
    const data = all ? (txQuery.data ?? []) : filteredTx;
    const header = ["Date", "Type", "Status", "Description", "Amount (INR)"];
    const rows = data.map((t: any) => [
      format(new Date(t.created_at), "dd-MM-yyyy HH:mm"),
      t.type,
      t.status,
      t.description ?? "",
      Number(t.amount_inr),
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Transactions_${fmtDate(from)}_to_${fmtDate(to)}${all ? "_all" : `_${txFilter}`}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(all ? "All transactions downloaded!" : "CSV downloaded!");
  };

  const refreshAll = () => qc.invalidateQueries({ queryKey: ["admin"] });
  const adminFetching = useIsFetching({ queryKey: ["admin"] });

  // ───────── User actions modals ─────────
  type AdminUser = NonNullable<typeof usersQuery.data>["rows"][number];
  const [editing, setEditing] = useState<AdminUser | null>(null);
  const [pwdFor, setPwdFor] = useState<AdminUser | null>(null);
  const [deleting, setDeleting] = useState<AdminUser | null>(null);
  const [creditsFor, setCreditsFor] = useState<AdminUser | null>(null);
  const [creditsValue, setCreditsValue] = useState<string>("");
  const [rolesFor, setRolesFor] = useState<AdminUser | null>(null);
  const [rolesValue, setRolesValue] = useState<AppRole[]>([]);
  const [creating, setCreating] = useState(false);
  const [showEmailTemplates, setShowEmailTemplates] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [newName, setNewName] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [cohortCreateOpen, setCohortCreateOpen] = useState(false);
  const [cohortForm, setCohortForm] = useState({
    title: "",
    description: "",
    kind: "cohort",
    starts_at: new Date(Date.now() + 86400000).toISOString().slice(0, 16),
    capacity: "50",
    status: "draft",
    meeting_url: "",
  });
  const [newRoles, setNewRoles] = useState<AppRole[]>(["student"]);
  const [busy, setBusy] = useState(false);

  const updateUser = useServerFn(adminUpdateUser);
  const setPassword = useServerFn(adminSetPassword);
  const setDisabled = useServerFn(adminSetDisabled);
  const deleteUser = useServerFn(adminDeleteUser);
  const setAiCredits = useServerFn(adminSetAiCredits);
  const setUserRoles = useServerFn(adminSetUserRoles);
  const createUser = useServerFn(adminCreateUser);

  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [pwdValue, setPwdValue] = useState("");

  useEffect(() => {
    if (rolesFor) setRolesValue((rolesFor.roles as AppRole[]) ?? []);
  }, [rolesFor]);

  useEffect(() => {
    if (editing) {
      setEditName(editing.full_name ?? "");
      setEditEmail(editing.email ?? "");
    }
  }, [editing]);

  useEffect(() => {
    if (creditsFor) setCreditsValue(String(creditsFor.credits_remaining ?? 0));
  }, [creditsFor]);

  async function saveEdit() {
    if (!editing) return;
    setBusy(true);
    try {
      await updateUser({
        data: { userId: editing.id, fullName: editName.trim(), email: editEmail.trim() },
      });
      toast.success("User updated");
      setEditing(null);
      qc.invalidateQueries({ queryKey: ["admin", "users"] });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function savePassword() {
    if (!pwdFor) return;
    if (pwdValue.length < 8) return toast.error("At least 8 characters");
    setBusy(true);
    try {
      await setPassword({ data: { userId: pwdFor.id, password: pwdValue } });
      toast.success("Password reset");
      setPwdFor(null);
      setPwdValue("");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function toggleDisabled(u: AdminUser) {
    setBusy(true);
    try {
      await setDisabled({ data: { userId: u.id, disabled: !u.disabled } });
      toast.success(u.disabled ? "User enabled" : "User disabled");
      qc.invalidateQueries({ queryKey: ["admin", "users"] });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function confirmDelete() {
    if (!deleting) return;
    setBusy(true);
    try {
      await deleteUser({ data: { userId: deleting.id } });
      toast.success("User deleted");
      setDeleting(null);
      qc.invalidateQueries({ queryKey: ["admin", "users"] });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function saveCredits() {
    if (!creditsFor) return;
    const n = Number(creditsValue);
    if (!Number.isFinite(n) || n < 0 || !Number.isInteger(n)) {
      return toast.error("Enter a whole number ≥ 0");
    }
    setBusy(true);
    try {
      await setAiCredits({ data: { userId: creditsFor.id, creditsRemaining: n } });
      toast.success(`AI credits updated to ${n.toLocaleString("en-IN")}`);
      setCreditsFor(null);
      qc.invalidateQueries({ queryKey: ["admin", "users"] });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function toggleRole(list: AppRole[], r: AppRole, set: (v: AppRole[]) => void) {
    set(list.includes(r) ? list.filter((x) => x !== r) : [...list, r]);
  }
  async function saveRoles() {
    if (!rolesFor) return;
    setBusy(true);
    try {
      await setUserRoles({ data: { userId: rolesFor.id, roles: rolesValue } });
      toast.success("Roles updated");
      setRolesFor(null);
      qc.invalidateQueries({ queryKey: ["admin", "users"] });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function saveCreate() {
    const email = newEmail.trim();
    const name = newName.trim();
    if (!email || !name) return toast.error("Name and email are required");
    if (newPwd.length < 8) return toast.error("Password must be at least 8 characters");
    if (newRoles.length === 0) return toast.error("Pick at least one role");
    setBusy(true);
    try {
      await createUser({ data: { email, fullName: name, password: newPwd, roles: newRoles } });
      toast.success("User created");
      setCreating(false);
      setNewEmail("");
      setNewName("");
      setNewPwd("");
      setNewRoles(["student"]);
      qc.invalidateQueries({ queryKey: ["admin", "users"] });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (forbidden) {
    return (
      <AppShell>
        <div className="min-h-[60vh] grid place-items-center p-10 text-center">
          <div>
            <ShieldAlert className="h-10 w-10 mx-auto text-destructive" />
            <h1 className="mt-4 text-2xl font-display font-semibold">Restricted area</h1>
            <p className="mt-2 text-muted-foreground">
              You need admin privileges to view this page.
            </p>
            <button
              className="mt-6 text-sm text-primary underline"
              onClick={() => navigate({ to: "/dashboard" })}
            >
              Back to dashboard
            </button>
          </div>
        </div>
      </AppShell>
    );
  }

  const allTimeRevenue = useMemo(() => {
    return tx
      .filter((t) => t.status === "completed" && t.type === "credit")
      .reduce((s, t) => s + Number(t.amount_inr), 0);
  }, [tx]);

  const stats = [
    {
      label: "Total Revenue",
      value: txQuery.isLoading ? "…" : inr(allTimeRevenue),
      icon: Wallet,
      tint: "from-emerald-500/30 to-emerald-500/0",
    },
    {
      label: "Active Students",
      value: activeStudentsQuery.isLoading
        ? "…"
        : (activeStudentsQuery.data ?? 0).toLocaleString("en-IN"),
      icon: Users,
      tint: "from-primary/30 to-primary/0",
      description: "Click to view active student learners in the users table",
      onClick: () => {
        setUserRoleFilter("student");
        const el = document.getElementById("admin-users-section");
        el?.scrollIntoView({ behavior: "smooth" });
      },
    },
    {
      label: "Courses Created",
      value: coursesCountQuery.isLoading
        ? "…"
        : (coursesCountQuery.data ?? 0).toLocaleString("en-IN"),
      icon: MonitorPlay,
      tint: "from-sky-500/30 to-sky-500/0",
    },
    {
      label: "Active Promos",
      value: couponsQuery.isLoading
        ? "…"
        : (couponsQuery.data ?? [])
            .filter((c: any) => !c.expires_at || new Date(c.expires_at) > new Date())
            .length.toLocaleString("en-IN"),
      icon: Sparkles,
      tint: "from-amber-500/30 to-amber-500/0",
    },
  ];

  return (
    <AppShell>
      <div className="px-4 md:px-10 py-8 max-w-7xl">
        <div className="flex items-end justify-between flex-wrap gap-4">
          <div>
            <div className="text-xs uppercase tracking-widest text-primary font-medium">
              Command Center
            </div>
            <h1 className="mt-1 text-2xl md:text-3xl font-display font-semibold tracking-tight">
              Admin overview
            </h1>
            <p className="text-muted-foreground mt-1 text-sm">Realtime view of the platform.</p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant="secondary" className="gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" /> Live
            </Badge>
            <Button variant="outline" size="sm" onClick={refreshAll}>
              <RefreshCw className={`h-4 w-4 ${adminFetching > 0 ? "animate-spin" : ""}`} /> Refresh
            </Button>
            <div className="flex items-center gap-2">
              <Button size="sm" onClick={handleExport}>
                <Download className="h-4 w-4 mr-1.5" /> Excel
              </Button>
              <Button size="sm" variant="outline" onClick={() => handleExportCSV()}>
                <Download className="h-4 w-4 mr-1.5" /> CSV
              </Button>
            </div>
          </div>
        </div>

        {/* Categorized Command Navigation Panel */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
          {/* Content & Curriculum */}
          <div className="rounded-2xl border bg-card p-5 shadow-card space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <MonitorPlay className="h-4 w-4 text-indigo-500" />
              Content & Curriculum
            </h3>
            <div className="flex flex-col gap-1.5">
              <Button
                variant="ghost"
                size="sm"
                className="justify-start h-8 px-2 text-xs w-full cursor-pointer hover:bg-muted"
                onClick={() => navigate({ to: "/admin/courses" as any })}
              >
                <Compass className="h-3.5 w-3.5 mr-2 text-indigo-500" /> Courses CRUD
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="justify-start h-8 px-2 text-xs w-full cursor-pointer hover:bg-muted"
                onClick={() => navigate({ to: "/admin/content" })}
              >
                <CalendarIcon className="h-3.5 w-3.5 mr-2 text-indigo-500" /> Events & Jobs
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="justify-start h-8 px-2 text-xs w-full cursor-pointer hover:bg-muted"
                onClick={() => navigate({ to: "/admin/system-design" as any })}
              >
                <MonitorPlay className="h-3.5 w-3.5 mr-2 text-indigo-500" /> System Design
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="justify-start h-8 px-2 text-xs w-full cursor-pointer hover:bg-muted"
                onClick={() => navigate({ to: "/admin/visual-learning" as any })}
              >
                <Brain className="h-3.5 w-3.5 mr-2 text-indigo-500" /> Visual Learning
              </Button>
            </div>
          </div>

          {/* User Management */}
          <div className="rounded-2xl border bg-card p-5 shadow-card space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Users className="h-4 w-4 text-blue-500" />
              User Management
            </h3>
            <div className="flex flex-col gap-1.5">
              <Button
                variant="ghost"
                size="sm"
                className="justify-start h-8 px-2 text-xs w-full cursor-pointer hover:bg-muted"
                onClick={() => setCreating(true)}
              >
                <UserPlus className="h-3.5 w-3.5 mr-2 text-blue-500" /> Create User
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="justify-start h-8 px-2 text-xs w-full cursor-pointer hover:bg-muted"
                onClick={() => navigate({ to: "/admin/announcements" })}
              >
                <Megaphone className="h-3.5 w-3.5 mr-2 text-blue-500" /> Announcements
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="justify-start h-8 px-2 text-xs w-full cursor-pointer hover:bg-muted"
                onClick={() => setShowEmailTemplates(true)}
              >
                <Mail className="h-3.5 w-3.5 mr-2 text-emerald-500" /> Email Templates &amp; Outreach
              </Button>
            </div>
          </div>

          {/* Billing & Stats */}
          <div className="rounded-2xl border bg-card p-5 shadow-card space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Wallet className="h-4 w-4 text-emerald-500" />
              Billing & Stats
            </h3>
            <div className="flex flex-col gap-1.5">
              <Button
                variant="ghost"
                size="sm"
                className="justify-start h-8 px-2 text-xs w-full cursor-pointer hover:bg-muted"
                onClick={() => navigate({ to: "/admin/billing" as any })}
              >
                <Wallet className="h-3.5 w-3.5 mr-2 text-emerald-500" /> Wallet & Topups
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="justify-start h-8 px-2 text-xs w-full cursor-pointer hover:bg-muted"
                onClick={() => navigate({ to: "/admin/subscriptions" as any })}
              >
                <ShoppingCart className="h-3.5 w-3.5 mr-2 text-emerald-500" /> Subscriptions
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="justify-start h-8 px-2 text-xs w-full cursor-pointer hover:bg-muted"
                onClick={() => navigate({ to: "/admin/store" })}
              >
                <ShoppingCart className="h-3.5 w-3.5 mr-2 text-emerald-500" /> XP Store admin
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="justify-start h-8 px-2 text-xs w-full cursor-pointer hover:bg-muted"
                onClick={() => navigate({ to: "/admin/certificates", search: {} as any })}
              >
                <Award className="h-3.5 w-3.5 mr-2 text-emerald-500" /> Certificates
              </Button>
            </div>
          </div>

          {/* System & Health */}
          <div className="rounded-2xl border bg-card p-5 shadow-card space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <ShieldAlert className="h-4 w-4 text-amber-500" />
              System & Health
            </h3>
            <div className="flex flex-col gap-1.5">
              <Button
                variant="ghost"
                size="sm"
                className="justify-start h-8 px-2 text-xs w-full cursor-pointer hover:bg-muted"
                onClick={() => navigate({ to: "/admin/system-health" })}
              >
                <Activity className="h-3.5 w-3.5 mr-2 text-amber-500" /> System Health
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="justify-start h-8 px-2 text-xs w-full cursor-pointer hover:bg-muted"
                onClick={() => navigate({ to: "/admin/missing-videos" })}
              >
                <VideoOff className="h-3.5 w-3.5 mr-2 text-amber-500" /> Missing Videos
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="justify-start h-8 px-2 text-xs w-full cursor-pointer hover:bg-muted"
                onClick={() => navigate({ to: "/admin/audit-logs" })}
              >
                <ShieldAlert className="h-3.5 w-3.5 mr-2 text-amber-500" /> Audit Logs
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="justify-start h-8 px-2 text-xs w-full cursor-pointer hover:bg-muted"
                onClick={() => navigate({ to: "/admin/enrichment-runs" })}
              >
                <Sparkles className="h-3.5 w-3.5 mr-2 text-amber-500" /> AI Enrichment
              </Button>
            </div>
          </div>
        </div>

        {/* Report filter */}
        <div className="mt-6 rounded-2xl border bg-card p-4 shadow-card">
          <div className="flex flex-col lg:flex-row lg:items-center gap-4">
            <div className="flex flex-wrap items-center gap-2 w-full">
              <div className="text-sm font-medium mr-2 flex items-center gap-2 w-full sm:w-auto">
                <CalendarIcon className="h-4 w-4 text-primary" /> Report range
              </div>
              <div className="grid grid-cols-3 sm:flex sm:flex-wrap gap-2 w-full sm:w-auto">
                {(["7d", "month", "90d"] as const).map((p) => (
                  <Button
                    key={p}
                    size="sm"
                    variant={preset === p ? "default" : "outline"}
                    onClick={() => applyPreset(p)}
                  >
                    {p === "7d" ? "7 days" : p === "month" ? "This month" : "90 days"}
                  </Button>
                ))}
              </div>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 lg:ml-auto w-full lg:w-auto">
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <DateField
                  label="From"
                  value={from}
                  onChange={(d) => {
                    setFrom(d);
                    setPreset("custom");
                  }}
                />
                <span className="text-muted-foreground">→</span>
                <DateField
                  label="To"
                  value={to}
                  onChange={(d) => {
                    setTo(d);
                    setPreset("custom");
                  }}
                />
              </div>
            </div>
          </div>
          <div className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground">
              Showing <span className="font-medium text-foreground">{rangeLabel}</span>
            </span>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Type:</span>
              <Select value={txFilter} onValueChange={setTxFilter}>
                <SelectTrigger className="h-8 text-xs w-[140px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TX_FILTERS.map((f) => (
                    <SelectItem key={f.value} value={f.value} className="text-xs">
                      {f.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Customizable Drag & Drop Dashboard Grid */}
        <div className="mt-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <LayoutGrid className="h-3.5 w-3.5 text-[#1D4ED8]" />
              <span>
                Drag any dashboard widget to rearrange ({visibleAdminWidgets.length} active · Alt+Arrow supported)
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {hiddenWidgetIds.length > 0 && (
                <div className="flex items-center gap-1 flex-wrap">
                  {hiddenWidgetIds.map((hid) => {
                    const meta = DEFAULT_ADMIN_WIDGETS.find((d) => d.id === hid);
                    return (
                      <Button
                        key={hid}
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-7 px-2 text-[11px] gap-1 cursor-pointer"
                        onClick={() => toggleHideWidget(hid)}
                      >
                        <Eye className="h-3 w-3 text-[#1D4ED8]" /> Restore {meta?.label || hid}
                      </Button>
                    );
                  })}
                </div>
              )}
              <Button
                type="button"
                size="sm"
                variant={customizeLayout ? "default" : "outline"}
                onClick={() => setCustomizeLayout((v) => !v)}
                className="h-7 px-2.5 text-xs gap-1.5 cursor-pointer"
              >
                <Pencil className="h-3 w-3" />
                {customizeLayout ? "Done Customizing" : "Customize Widgets"}
              </Button>
              {customizeLayout && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={resetAdminLayout}
                  className="h-7 px-2 text-xs gap-1 cursor-pointer text-muted-foreground hover:text-foreground"
                >
                  <RotateCcw className="h-3 w-3" /> Reset
                </Button>
              )}
            </div>
          </div>

          <DraggableWidgetGrid
            key={`admin-grid-${gridVersion}-${visibleAdminWidgets.map((w) => `${w.id}:${w.size}`).join(",")}`}
            items={visibleAdminWidgets}
            maxColumns={4}
            cellSize={210}
            gap={16}
            radius={16}
            editable={true}
            onChange={(nextOrder) => {
              const hiddenItems = adminWidgets.filter((w) => hiddenWidgetIds.includes(w.id));
              const merged = [...nextOrder, ...hiddenItems];
              setAdminWidgets(merged);
              persistAdminLayout(merged, hiddenWidgetIds);
            }}
            renderItem={(item) => {
              const renderWidgetControls = (
                <div
                  className="flex items-center gap-1"
                  data-no-drag
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  {customizeLayout && (
                    <>
                      <button
                        type="button"
                        onClick={() => cycleWidgetSize(item.id)}
                        className="px-1.5 py-0.5 rounded bg-[#1D4ED8]/10 text-[#1D4ED8] hover:bg-[#1D4ED8]/20 text-[10px] font-mono font-semibold uppercase cursor-pointer"
                        title="Cycle widget size (sm / wide / tall / lg)"
                      >
                        {item.size}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleHideWidget(item.id)}
                        className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-destructive cursor-pointer"
                        title="Hide widget"
                      >
                        <EyeOff className="h-3 w-3" />
                      </button>
                    </>
                  )}
                  <GripVertical className="h-3.5 w-3.5 text-muted-foreground/60 cursor-grab active:cursor-grabbing" />
                </div>
              );

              if (
                item.id === "kpi_revenue" ||
                item.id === "kpi_students" ||
                item.id === "kpi_courses" ||
                item.id === "kpi_promos"
              ) {
                const idxMap: Record<string, number> = {
                  kpi_revenue: 0,
                  kpi_students: 1,
                  kpi_courses: 2,
                  kpi_promos: 3,
                };
                const s: any = stats[idxMap[item.id]];
                return (
                  <div
                    className={cn(
                      "h-full relative overflow-hidden rounded-2xl border bg-card p-5 shadow-card flex flex-col justify-between transition-all",
                      s?.onClick && "hover:border-primary/60",
                    )}
                  >
                    <div
                      className={`absolute -top-12 -right-12 h-32 w-32 rounded-full bg-gradient-to-br ${s?.tint || "from-primary/20 to-transparent"} blur-2xl pointer-events-none`}
                    />
                    <div className="flex items-center justify-between gap-2 relative">
                      <div className="flex items-center gap-2">
                        {s?.icon && <s.icon className="h-5 w-5 text-[#1D4ED8]" />}
                        {s?.onClick && (
                          <button
                            type="button"
                            data-no-drag
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={s.onClick}
                            className="text-[10px] px-1.5 py-0.5 rounded border border-primary/30 text-primary bg-primary/5 font-semibold cursor-pointer hover:bg-primary/15"
                          >
                            Filter View
                          </button>
                        )}
                      </div>
                      {renderWidgetControls}
                    </div>
                    <div
                      className={cn("relative", s?.onClick && "cursor-pointer")}
                      data-no-drag={s?.onClick ? true : undefined}
                      onClick={s?.onClick}
                    >
                      <div className="mt-3 text-xl md:text-2xl font-display font-semibold">
                        {s?.value ?? "—"}
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">{s?.label}</div>
                    </div>
                  </div>
                );
              }

              if (item.id === "metric_week" || item.id === "metric_month") {
                const isWeek = item.id === "metric_week";
                return (
                  <div className="h-full rounded-2xl border bg-card p-5 shadow-card flex flex-col justify-between">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-xs uppercase tracking-widest text-muted-foreground">
                        {isWeek ? "This week" : "This month"}
                      </div>
                      {renderWidgetControls}
                    </div>
                    <div>
                      <div className="mt-2 text-2xl sm:text-3xl font-display font-semibold">
                        {inr(isWeek ? weeklyRevenue : monthlyRevenue)}
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">
                        Revenue since{" "}
                        {fmtDate(
                          isWeek
                            ? startOfWeek(new Date(), { weekStartsOn: 1 })
                            : startOfMonth(new Date()),
                        )}
                      </div>
                    </div>
                  </div>
                );
              }

              if (item.id === "chart_daily") {
                return (
                  <div className="h-full rounded-2xl border bg-card p-5 shadow-card flex flex-col">
                    <div className="flex items-center justify-between mb-3 gap-2">
                      <div>
                        <h2 className="font-display text-base font-semibold">Daily revenue</h2>
                        <p className="text-[11px] text-muted-foreground">{rangeLabel}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <BarChart3 className="h-4 w-4 text-muted-foreground" />
                        {renderWidgetControls}
                      </div>
                    </div>
                    <div className="flex-1 min-h-[180px]" data-no-drag onPointerDown={(e) => e.stopPropagation()}>
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={dailySeries}>
                          <defs>
                            <linearGradient id="revWidget" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="oklch(0.72 0.18 245)" stopOpacity={0.6} />
                              <stop offset="100%" stopColor="oklch(0.72 0.18 245)" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="oklch(0 0 0 / 0.06)" />
                          <XAxis dataKey="date" stroke="oklch(0.5 0.03 260)" fontSize={11} />
                          <YAxis
                            stroke="oklch(0.5 0.03 260)"
                            fontSize={11}
                            tickFormatter={(v) => `₹${v}`}
                          />
                          <Tooltip
                            contentStyle={{
                              borderRadius: 12,
                              border: "1px solid var(--border)",
                              background: "var(--card)",
                            }}
                            formatter={(v: number) => inr(v)}
                          />
                          <Area
                            type="monotone"
                            dataKey="revenue"
                            stroke="oklch(0.72 0.18 245)"
                            fill="url(#revWidget)"
                            strokeWidth={2}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                );
              }

              return (
                <div className="h-full rounded-2xl border bg-card p-5 shadow-card flex flex-col">
                  <div className="flex items-center justify-between mb-3 gap-2">
                    <div>
                      <h2 className="font-display text-base font-semibold">Weekly revenue</h2>
                      <p className="text-[11px] text-muted-foreground">Per-week totals in range</p>
                    </div>
                    {renderWidgetControls}
                  </div>
                  <div className="flex-1 min-h-[180px]" data-no-drag onPointerDown={(e) => e.stopPropagation()}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={weeklySeries}>
                        <CartesianGrid strokeDasharray="3 3" stroke="oklch(0 0 0 / 0.06)" />
                        <XAxis dataKey="week" stroke="oklch(0.5 0.03 260)" fontSize={11} />
                        <YAxis
                          stroke="oklch(0.5 0.03 260)"
                          fontSize={11}
                          tickFormatter={(v) => `₹${v}`}
                        />
                        <Tooltip
                          contentStyle={{
                            borderRadius: 12,
                            border: "1px solid var(--border)",
                            background: "var(--card)",
                          }}
                          formatter={(v: number) => inr(v)}
                        />
                        <Bar dataKey="revenue" fill="oklch(0.55 0.22 260)" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              );
            }}
          />
        </div>

        {/* AI demand forecast */}
        <div className="mt-6">
          <DemandForecastWidget />
        </div>

        {/* AI Cost panel (real-time) */}
        <AiCostPanel
          rows={aiCostQuery.data ?? []}
          loading={aiCostQuery.isLoading}
          rangeLabel={rangeLabel}
        />

        {/* Recent transactions */}
        <div className="mt-8 rounded-2xl border bg-card shadow-card overflow-hidden">
          <div className="px-6 py-4 border-b">
            <h2 className="font-display text-lg font-semibold">Transactions</h2>
            <p className="text-xs text-muted-foreground">
              {filteredTx.length} of {tx.length} in {rangeLabel}
              {txFilter !== "all" &&
                ` · filtered: ${TX_FILTERS.find((f) => f.value === txFilter)?.label}`}
            </p>
          </div>
          {txQuery.isLoading ? (
            <div className="p-10 grid place-items-center">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : filteredTx.length === 0 ? (
            <div className="p-10 text-sm text-muted-foreground text-center">
              No transactions{txFilter !== "all" ? " matching filter" : ""} in this range.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="text-left px-6 py-3 font-medium">When</th>
                    <th className="text-left px-6 py-3 font-medium">Type</th>
                    <th className="text-left px-6 py-3 font-medium">Status</th>
                    <th className="text-left px-6 py-3 font-medium">Description</th>
                    <th className="text-right px-6 py-3 font-medium">Amount</th>
                    <th className="w-10"></th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTx.map((t) => (
                    <tr key={t.id} className="border-t hover:bg-accent/30">
                      <td className="px-6 py-3 text-muted-foreground text-xs">
                        {format(new Date(t.created_at), "dd-MM-yyyy HH:mm")}
                      </td>
                      <td className="px-6 py-3">
                        <Badge
                          variant={t.type === "credit" ? "default" : "secondary"}
                          className="text-[10px]"
                        >
                          {t.type}
                        </Badge>
                      </td>
                      <td className="px-6 py-3 text-xs">{t.status}</td>
                      <td className="px-6 py-3 text-muted-foreground">{t.description ?? "—"}</td>
                      <td className="px-6 py-3 text-right font-medium">
                        {inr(Number(t.amount_inr))}
                      </td>
                      <td className="px-2 py-3 text-right">
                        <button
                          onClick={async () => {
                            if (!window.confirm("Delete this transaction? This cannot be undone."))
                              return;
                            const { error } = await supabase
                              .from("wallet_transactions")
                              .delete()
                              .eq("id", t.id);
                            if (error) return toast.error(error.message);
                            toast.success("Transaction deleted");
                            qc.invalidateQueries({ queryKey: ["admin", "transactions"] });
                          }}
                          className="p-1 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive"
                          title="Delete transaction"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Creator applications */}
        <ApprovalsSection
          creatorApps={(creatorAppsQuery.data ?? []) as unknown as CreatorAppRow[]}
          appsLoading={creatorAppsQuery.isLoading}
          userMap={userMap}
          adminId={user?.id ?? ""}
          onChanged={() => {
            qc.invalidateQueries({ queryKey: ["admin", "creator-apps"] });
            qc.invalidateQueries({ queryKey: ["admin", "withdrawals"] });
            qc.invalidateQueries({ queryKey: ["admin", "transactions"] });
          }}
        />

        {/* Wallet Top-ups */}
        <div className="mt-6 rounded-2xl border bg-card shadow-card overflow-hidden">
          <div className="px-6 py-4 border-b">
            <h2 className="font-display text-lg font-semibold flex items-center gap-2">
              <Wallet className="h-4 w-4 text-primary" /> Wallet Top-ups
            </h2>
            <p className="text-xs text-muted-foreground">
              All top-up transactions processed via Cashfree
            </p>
          </div>
          {txQuery.isLoading ? (
            <div className="p-8 grid place-items-center">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="text-left px-4 md:px-6 py-3 font-medium">When</th>
                    <th className="text-left px-4 md:px-6 py-3 font-medium">User</th>
                    <th className="text-left px-4 md:px-6 py-3 font-medium">Amount</th>
                    <th className="text-left px-4 md:px-6 py-3 font-medium">Status</th>
                    <th className="text-left px-4 md:px-6 py-3 font-medium">Description</th>
                  </tr>
                </thead>
                <tbody>
                  {(txQuery.data ?? [])
                    .filter(
                      (t) =>
                        (t.description ?? "").toLowerCase().includes("top-up") ||
                        (t.description ?? "").toLowerCase().includes("topup"),
                    )
                    .slice(0, 30)
                    .map((t) => {
                      const u = userMap.get(t.user_id);
                      const userName = u?.full_name || u?.email || t.user_id.slice(0, 8);
                      return (
                        <tr key={t.id} className="border-t hover:bg-accent/30">
                          <td className="px-4 md:px-6 py-3 text-muted-foreground text-xs">
                            {format(new Date(t.created_at), "dd-MM-yyyy HH:mm")}
                          </td>
                          <td className="px-4 md:px-6 py-3 text-xs font-medium">{userName}</td>
                          <td className="px-4 md:px-6 py-3 font-semibold">
                            {inr(Number(t.amount_inr))}
                          </td>
                          <td className="px-4 md:px-6 py-3">
                            <Badge
                              variant={
                                t.status === "completed"
                                  ? "default"
                                  : t.status === "pending"
                                    ? "secondary"
                                    : "outline"
                              }
                              className="text-[10px]"
                            >
                              {t.status}
                            </Badge>
                          </td>
                          <td className="px-4 md:px-6 py-3 text-muted-foreground text-xs">
                            {t.description ?? "—"}
                          </td>
                        </tr>
                      );
                    })}
                  {(txQuery.data ?? []).filter(
                    (t) =>
                      (t.description ?? "").toLowerCase().includes("top-up") ||
                      (t.description ?? "").toLowerCase().includes("topup"),
                  ).length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-sm text-muted-foreground">
                        No top-ups in this period.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <WithdrawalsSection
          withdrawals={withdrawalsQuery.data ?? []}
          isLoading={withdrawalsQuery.isLoading}
          userMap={new Map((usersQuery.data?.rows ?? []).map((u) => [u.id, u]))}
          adminId={user?.id ?? ""}
          onChanged={() => {
            qc.invalidateQueries({ queryKey: ["admin", "withdrawals"] });
            qc.invalidateQueries({ queryKey: ["admin", "transactions"] });
          }}
        />

        {/* Admin cohorts */}
        <div className="mt-8 rounded-2xl border bg-card shadow-card overflow-hidden">
          <div className="px-6 py-4 border-b flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold">Cohorts</h2>
              <p className="text-xs text-muted-foreground">
                {adminCohortsQuery.data?.length ?? 0} total · manage cohorts, office hours, study
                groups
              </p>
            </div>
            <Dialog open={cohortCreateOpen} onOpenChange={setCohortCreateOpen}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <Plus className="h-4 w-4" /> Create
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                  <DialogTitle>Create cohort</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <Label>Title</Label>
                    <Input
                      value={cohortForm.title}
                      onChange={(e) => setCohortForm((f) => ({ ...f, title: e.target.value }))}
                      maxLength={120}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Description</Label>
                    <Textarea
                      value={cohortForm.description}
                      onChange={(e) =>
                        setCohortForm((f) => ({ ...f, description: e.target.value }))
                      }
                      rows={2}
                      maxLength={500}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label>Type</Label>
                      <Select
                        value={cohortForm.kind}
                        onValueChange={(v) => setCohortForm((f) => ({ ...f, kind: v }))}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="cohort">Live cohort</SelectItem>
                          <SelectItem value="office_hours">Office hours</SelectItem>
                          <SelectItem value="study_group">Study group</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Status</Label>
                      <Select
                        value={cohortForm.status}
                        onValueChange={(v) => setCohortForm((f) => ({ ...f, status: v }))}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="draft">Draft</SelectItem>
                          <SelectItem value="live">Live</SelectItem>
                          <SelectItem value="ended">Ended</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label>Starts at</Label>
                      <Input
                        type="datetime-local"
                        value={cohortForm.starts_at}
                        onChange={(e) =>
                          setCohortForm((f) => ({ ...f, starts_at: e.target.value }))
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Capacity</Label>
                      <Input
                        type="number"
                        min={1}
                        max={10000}
                        value={cohortForm.capacity}
                        onChange={(e) => setCohortForm((f) => ({ ...f, capacity: e.target.value }))}
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Meeting URL</Label>
                    <Input
                      value={cohortForm.meeting_url}
                      onChange={(e) =>
                        setCohortForm((f) => ({ ...f, meeting_url: e.target.value }))
                      }
                      placeholder="https://"
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button
                    onClick={async () => {
                      if (!cohortForm.title.trim()) return toast.error("Title required");
                      const { error } = await supabase.from("cohorts").insert({
                        title: cohortForm.title.trim(),
                        description: cohortForm.description.trim() || null,
                        kind: cohortForm.kind,
                        starts_at: new Date(cohortForm.starts_at).toISOString(),
                        capacity: Math.max(1, Number(cohortForm.capacity) || 50),
                        status: cohortForm.status,
                        meeting_url: cohortForm.meeting_url.trim() || null,
                        creator_id: user?.id ?? "",
                      });
                      if (error) return toast.error(error.message);
                      toast.success("Cohort created");
                      setCohortCreateOpen(false);
                      setCohortForm({
                        title: "",
                        description: "",
                        kind: "cohort",
                        starts_at: new Date(Date.now() + 86400000).toISOString().slice(0, 16),
                        capacity: "50",
                        status: "draft",
                        meeting_url: "",
                      });
                      qc.invalidateQueries({ queryKey: ["admin", "cohorts"] });
                      qc.invalidateQueries({ queryKey: ["cohorts"] });
                      qc.invalidateQueries({ queryKey: ["community-cohorts"] });
                    }}
                  >
                    <Plus className="h-4 w-4" /> Create
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
          {adminCohortsQuery.isLoading ? (
            <div className="p-8 grid place-items-center">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : !adminCohortsQuery.data || adminCohortsQuery.data.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">No cohorts yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="text-left px-4 md:px-6 py-3 font-medium">Title</th>
                    <th className="text-left px-4 md:px-6 py-3 font-medium">Type</th>
                    <th className="text-left px-4 md:px-6 py-3 font-medium">Status</th>
                    <th className="text-left px-4 md:px-6 py-3 font-medium">Starts</th>
                    <th className="text-left px-4 md:px-6 py-3 font-medium">Capacity</th>
                    <th className="px-4 md:px-6 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {(adminCohortsQuery.data ?? []).map((c: any) => (
                    <tr key={c.id} className="border-t hover:bg-accent/30">
                      <td className="px-4 md:px-6 py-3 font-medium">{c.title}</td>
                      <td className="px-4 md:px-6 py-3 capitalize">{c.kind.replace("_", " ")}</td>
                      <td className="px-4 md:px-6 py-3">
                        <Badge
                          variant={
                            c.status === "live"
                              ? "default"
                              : c.status === "draft"
                                ? "secondary"
                                : "outline"
                          }
                          className="text-[10px] capitalize"
                        >
                          {c.status}
                        </Badge>
                      </td>
                      <td className="px-4 md:px-6 py-3 text-muted-foreground text-xs">
                        {c.starts_at ? format(new Date(c.starts_at), "dd MMM HH:mm") : "—"}
                      </td>
                      <td className="px-4 md:px-6 py-3">{c.capacity}</td>
                      <td className="px-4 md:px-6 py-3">
                        <div className="flex items-center gap-1">
                          <Button size="sm" variant="ghost" asChild>
                            <Link to="/cohorts/$id" params={{ id: c.id }}>
                              View
                            </Link>
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={async () => {
                              const confirmed = window.confirm("Delete this cohort?");
                              if (!confirmed) return;
                              await supabase.from("cohorts").delete().eq("id", c.id);
                              toast.success("Deleted");
                              qc.invalidateQueries({ queryKey: ["admin", "cohorts"] });
                              qc.invalidateQueries({ queryKey: ["cohorts"] });
                              qc.invalidateQueries({ queryKey: ["community-cohorts"] });
                            }}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-destructive" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Users management */}
        <div
          id="admin-users-section"
          className="mt-8 rounded-2xl border bg-card shadow-card overflow-hidden scroll-mt-20"
        >
          <div className="px-6 py-4 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-lg font-semibold">Users & Learners</h2>
                <Badge variant="outline" className="text-xs font-mono">
                  {filteredUsers.length} shown of {usersQuery.data?.total ?? 0}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Manage student profiles, active enrollments, user roles, passwords, and AI credit balances.
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <Input
                type="text"
                placeholder="Search name or email..."
                value={userSearchQuery}
                onChange={(e) => setUserSearchQuery(e.target.value)}
                className="h-8 text-xs w-48 sm:w-56"
              />
              <Button size="sm" onClick={() => setCreating(true)} className="h-8 gap-1.5 text-xs">
                <UserPlus className="h-3.5 w-3.5" /> Add user
              </Button>
            </div>
          </div>

          {/* Role Filter Pills */}
          <div className="px-6 py-2.5 bg-muted/20 border-b flex items-center gap-1.5 overflow-x-auto text-xs">
            <span className="text-muted-foreground text-[11px] font-medium mr-1 shrink-0">Filter:</span>
            {[
              { id: "all", label: `All Users (${usersQuery.data?.total ?? 0})` },
              { id: "student", label: `Active Students (${activeStudentsQuery.data ?? 0})` },
              { id: "creator", label: "Creators" },
              { id: "admin", label: "Admins" },
              { id: "issuer", label: "Issuers" },
              { id: "disabled", label: "Disabled" },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setUserRoleFilter(f.id)}
                className={cn(
                  "px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer transition shrink-0",
                  userRoleFilter === f.id
                    ? "bg-primary text-primary-foreground font-semibold shadow-xs"
                    : "bg-background/80 hover:bg-accent text-muted-foreground border border-border/60"
                )}
              >
                {f.label}
              </button>
            ))}
          </div>

          {usersQuery.isLoading ? (
            <div className="p-10 grid place-items-center">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : usersQuery.error ? (
            <div className="p-10 text-sm text-destructive text-center">
              {(usersQuery.error as Error).message}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="text-left px-4 md:px-6 py-3 font-medium">User</th>
                    <th className="text-left px-4 md:px-6 py-3 font-medium">Email</th>
                    <th className="text-left px-4 md:px-6 py-3 font-medium">Roles</th>
                    <th className="text-left px-4 md:px-6 py-3 font-medium">AI credits</th>
                    <th className="text-left px-4 md:px-6 py-3 font-medium">Status</th>
                    <th className="text-left px-4 md:px-6 py-3 font-medium">Joined</th>
                    <th className="px-4 md:px-6 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center py-10 text-muted-foreground text-xs">
                        No users found matching the selected filter ({userRoleFilter}).
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((u: any) => {
                      const isMe = u.id === user?.id;
                      return (
                        <tr
                          key={u.id}
                          className={cn("border-t hover:bg-accent/30", u.disabled && "opacity-60")}
                        >
                          <td className="px-4 md:px-6 py-3 font-medium">{u.full_name ?? "—"}</td>
                          <td className="px-4 md:px-6 py-3 text-muted-foreground">{u.email}</td>
                          <td className="px-4 md:px-6 py-3">
                            <div className="flex flex-wrap gap-1">
                              {(u.roles || []).length === 0 ? (
                                <span className="text-xs text-muted-foreground">—</span>
                              ) : (
                                (u.roles || []).map((r: string) => (
                                  <Badge
                                    key={r}
                                    variant={r === "super_admin" ? "default" : "secondary"}
                                    className="text-[10px]"
                                  >
                                    {r}
                                  </Badge>
                                ))
                              )}
                            </div>
                          </td>
                        <td className="px-4 md:px-6 py-3">
                          <button
                            type="button"
                            onClick={() => setCreditsFor(u)}
                            className="inline-flex items-center gap-1.5 rounded-md border bg-background px-2 py-1 text-xs font-medium hover:bg-accent transition"
                            title="Edit AI credits"
                          >
                            <Sparkles className="h-3 w-3 text-violet-500" />
                            {(u.credits_remaining ?? 0).toLocaleString("en-IN")}
                            <span className="text-muted-foreground font-normal">
                              · used {(u.credits_used ?? 0).toLocaleString("en-IN")}
                            </span>
                          </button>
                        </td>
                        <td className="px-4 md:px-6 py-3">
                          {u.disabled ? (
                            <Badge variant="destructive" className="text-[10px]">
                              Disabled
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-[10px]">
                              <CheckCircle2 className="h-3 w-3 mr-1" />
                              Active
                            </Badge>
                          )}
                        </td>
                        <td className="px-4 md:px-6 py-3 text-muted-foreground text-xs">
                          {format(new Date(u.created_at), "dd-MM-yyyy")}
                        </td>
                        <td className="px-4 md:px-6 py-3 text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" disabled={busy}>
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => setEditing(u)}>
                                <Pencil className="h-4 w-4" /> Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => setRolesFor(u)}>
                                <ShieldCheck className="h-4 w-4" /> Manage roles
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => setPwdFor(u)}>
                                <KeyRound className="h-4 w-4" /> Change password
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => setCreditsFor(u)}>
                                <Sparkles className="h-4 w-4" /> Edit AI credits
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem disabled={isMe} onClick={() => toggleDisabled(u)}>
                                <Ban className="h-4 w-4" />{" "}
                                {u.disabled ? "Enable user" : "Disable user"}
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                disabled={isMe}
                                className="text-destructive focus:text-destructive"
                                onClick={() => setDeleting(u)}
                              >
                                <Trash2 className="h-4 w-4" /> Delete user
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Edit dialog */}
      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit user</DialogTitle>
            <DialogDescription>Update profile and email.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Full name</Label>
              <Input value={editName} onChange={(e) => setEditName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Email</Label>
              <Input
                type="email"
                value={editEmail}
                onChange={(e) => setEditEmail(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)} disabled={busy}>
              Cancel
            </Button>
            <Button onClick={saveEdit} disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Password dialog */}
      <Dialog
        open={!!pwdFor}
        onOpenChange={(o) => {
          if (!o) {
            setPwdFor(null);
            setPwdValue("");
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Set new password</DialogTitle>
            <DialogDescription>This will overwrite the user's current password.</DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label>New password</Label>
            <Input type="password" value={pwdValue} onChange={(e) => setPwdValue(e.target.value)} />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setPwdFor(null);
                setPwdValue("");
              }}
              disabled={busy}
            >
              Cancel
            </Button>
            <Button onClick={savePassword} disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Update
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* AI credits dialog */}
      <Dialog
        open={!!creditsFor}
        onOpenChange={(o) => {
          if (!o) {
            setCreditsFor(null);
            setCreditsValue("");
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-violet-500" /> Edit AI credits
            </DialogTitle>
            <DialogDescription>
              Set the remaining AI credits for <b>{creditsFor?.email}</b>. Used so far:{" "}
              {(creditsFor?.credits_used ?? 0).toLocaleString("en-IN")}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label>Credits remaining</Label>
            <Input
              type="number"
              min={0}
              step={1}
              value={creditsValue}
              onChange={(e) => setCreditsValue(e.target.value)}
              placeholder="e.g. 500"
            />
            <p className="text-[11px] text-muted-foreground">
              Whole number, between 0 and 1,000,000.
            </p>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setCreditsFor(null);
                setCreditsValue("");
              }}
              disabled={busy}
            >
              Cancel
            </Button>
            <Button onClick={saveCredits} disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Save credits
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      {/* Manage roles dialog */}
      <Dialog open={!!rolesFor} onOpenChange={(o) => !o && setRolesFor(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-primary" /> Manage roles
            </DialogTitle>
            <DialogDescription>
              Control role-based access for <b>{rolesFor?.email}</b>. A user can have multiple
              roles.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            {APP_ROLES.map((r) => {
              const checked = rolesValue.includes(r);
              const isSelfSuper = rolesFor?.id === user?.id && r === "super_admin";
              return (
                <label
                  key={r}
                  className={cn(
                    "flex items-center gap-3 rounded-md border p-2.5 cursor-pointer hover:bg-accent/40",
                    checked && "border-primary/50 bg-primary/5",
                  )}
                >
                  <Checkbox
                    checked={checked}
                    disabled={isSelfSuper && checked}
                    onCheckedChange={() => toggleRole(rolesValue, r, setRolesValue)}
                  />
                  <div className="flex-1">
                    <div className="text-sm font-medium capitalize">{r.replace("_", " ")}</div>
                    <div className="text-[11px] text-muted-foreground">
                      {r === "super_admin" &&
                        "Full access to everything, including this admin console."}
                      {r === "admin" && "Manage content, courses, certificates, and most settings."}
                      {r === "creator" &&
                        "Create and publish courses & lessons; access creator studio."}
                      {r === "student" &&
                        "Default learner role; enroll, learn, and earn certificates."}
                    </div>
                  </div>
                </label>
              );
            })}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRolesFor(null)} disabled={busy}>
              Cancel
            </Button>
            <Button onClick={saveRoles} disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Save roles
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create user dialog */}
      <Dialog
        open={creating}
        onOpenChange={(o) => {
          if (!o) setCreating(false);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserPlus className="h-4 w-4 text-primary" /> Add new user
            </DialogTitle>
            <DialogDescription>
              Create an account and assign one or more roles. The user can sign in immediately.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Full name</Label>
              <Input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Jane Doe"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Email</Label>
              <Input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="jane@example.com"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Temporary password</Label>
              <Input
                type="password"
                value={newPwd}
                onChange={(e) => setNewPwd(e.target.value)}
                placeholder="At least 8 characters"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Roles</Label>
              <div className="flex flex-wrap gap-2">
                {APP_ROLES.map((r) => {
                  const checked = newRoles.includes(r);
                  return (
                    <button
                      type="button"
                      key={r}
                      onClick={() => toggleRole(newRoles, r, setNewRoles)}
                      className={cn(
                        "px-2.5 py-1 rounded-full border text-xs capitalize transition",
                        checked
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-background hover:bg-accent",
                      )}
                    >
                      {r.replace("_", " ")}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreating(false)} disabled={busy}>
              Cancel
            </Button>
            <Button onClick={saveCreate} disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Create user
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this user?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes <b>{deleting?.email}</b> and all their auth/profile data.
              This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              disabled={busy}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Email Templates & Marketing Broadcast Dialog */}
      {showEmailTemplates && (
        <Dialog open={showEmailTemplates} onOpenChange={setShowEmailTemplates}>
          <DialogContent className="max-w-6xl h-[92vh] flex flex-col p-0 gap-0 overflow-hidden">
            <EmailTemplatesManager />
          </DialogContent>
        </Dialog>
      )}
    </AppShell>
  );
}

function DateField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: Date;
  onChange: (d: Date) => void;
}) {
  const [text, setText] = useState(format(value, "dd-MM-yyyy"));
  useEffect(() => setText(format(value, "dd-MM-yyyy")), [value]);
  return (
    <Popover>
      <div className="flex items-center gap-1.5">
        <Label className="text-xs text-muted-foreground hidden sm:inline">{label}</Label>
        <Input
          className="h-9 w-36 sm:w-40 font-mono text-xs"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onBlur={() => {
            const parsed = parse(text, "dd-MM-yyyy", new Date());
            if (!isNaN(parsed.getTime())) onChange(parsed);
            else setText(format(value, "dd-MM-yyyy"));
          }}
          placeholder="DD-MM-YYYY"
        />
        <PopoverTrigger asChild>
          <Button size="icon" variant="outline" className="h-9 w-9">
            <CalendarIcon className="h-4 w-4" />
          </Button>
        </PopoverTrigger>
      </div>
      <PopoverContent className="w-auto p-0" align="end">
        <Calendar
          mode="single"
          selected={value}
          onSelect={(d) => d && onChange(d)}
          initialFocus
          className="p-3 pointer-events-auto"
        />
      </PopoverContent>
    </Popover>
  );
}

type CreatorAppRow = {
  id: string;
  user_id: string;
  motivation: string;
  portfolio_url: string | null;
  expertise: string | null;
  status: string;
  created_at: string;
  profiles?: {
    id: string;
    full_name: string | null;
    email: string | null;
    avatar_url: string | null;
  };
};
type UserLite = { id: string; email: string; full_name: string | null };

function ApprovalsSection({
  creatorApps,
  appsLoading,
  userMap,
  adminId,
  onChanged,
}: {
  creatorApps: CreatorAppRow[];
  appsLoading: boolean;
  userMap: Map<string, UserLite>;
  adminId: string;
  onChanged: () => void;
}) {
  const [detailApp, setDetailApp] = useState<CreatorAppRow | null>(null);
  const pendingApps = creatorApps.filter((a) => a.status === "pending");
  const coachApps = creatorApps.filter((a) => a.motivation?.startsWith("[COACH APPLICATION]"));
  const creatorOnly = creatorApps.filter((a) => !a.motivation?.startsWith("[COACH APPLICATION]"));

  async function decideApp(a: CreatorAppRow, approve: boolean) {
    const status = approve ? "approved" : "rejected";
    const { error } = await supabase.from("creator_applications").update({ status }).eq("id", a.id);
    if (error) return toast.error(error.message);
    if (approve) {
      await supabase.from("user_roles").insert({ user_id: a.user_id, role: "creator" });
    }
    await supabase.from("notifications").insert({
      user_id: a.user_id,
      title: approve ? "Creator application approved" : "Creator application rejected",
      body: approve
        ? "You can now publish courses from Creator Studio."
        : "Your application wasn't accepted this time.",
      type: approve ? "success" : "info",
    });
    toast.success(approve ? "Creator approved" : "Application rejected");
    onChanged();
  }

  const getUser = (id: string) => {
    const u = userMap.get(id);
    return u?.full_name || u?.email || id.slice(0, 8);
  };
  const getProfile = (a: CreatorAppRow) =>
    a.profiles?.full_name || a.profiles?.email || getUser(a.user_id);
  const getAvatar = (a: CreatorAppRow) => a.profiles?.avatar_url ?? undefined;

  const AppCard = ({ app, type }: { app: CreatorAppRow; type: "creator" | "coach" }) => (
    <div className="px-6 py-3 border-b last:border-b-0 hover:bg-accent/20 transition-colors">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0 flex-1" onClick={() => setDetailApp(app)}>
          <div className="h-9 w-9 rounded-full bg-muted overflow-hidden shrink-0 ring-2 ring-border">
            {getAvatar(app) ? (
              <img src={getAvatar(app)} alt="" className="h-full w-full object-cover" />
            ) : (
              <div className="h-full w-full flex items-center justify-center text-sm font-bold text-muted-foreground bg-gradient-to-br from-primary/10 to-primary/5">
                {(getProfile(app)?.charAt(0) || "?").toUpperCase()}
              </div>
            )}
          </div>
          <div className="min-w-0 cursor-pointer">
            <div className="text-sm font-medium">{getProfile(app)}</div>
            <div className="text-xs text-muted-foreground">
              {type === "coach"
                ? app.expertise ||
                  app.motivation.replace("[COACH APPLICATION]", "").trim().slice(0, 40)
                : (app.expertise ?? "—")}{" "}
              · {format(new Date(app.created_at), "dd-MM-yyyy")}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <Button
            size="sm"
            variant="ghost"
            className="h-7 text-xs"
            onClick={() => setDetailApp(app)}
          >
            <Eye className="h-3 w-3" />
          </Button>
          {app.status === "pending" ? (
            <>
              <Button size="sm" className="h-7 text-xs" onClick={() => decideApp(app, true)}>
                Approve
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs"
                onClick={() => decideApp(app, false)}
              >
                Reject
              </Button>
            </>
          ) : (
            <Badge
              variant={app.status === "approved" ? "default" : "secondary"}
              className="text-[10px] capitalize"
            >
              {app.status}
            </Badge>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      <div className="mt-8 rounded-2xl border bg-card shadow-card overflow-hidden">
        <div className="px-6 py-4 border-b flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold flex items-center gap-2">
              <Award className="h-4 w-4 text-primary" /> Creator Applications
            </h2>
            <p className="text-xs text-muted-foreground">
              {creatorOnly.filter((a) => a.status === "pending").length} pending ·{" "}
              {creatorOnly.length} total
            </p>
          </div>
          <Badge variant={pendingApps.length > 0 ? "default" : "secondary"} className="text-[10px]">
            {pendingApps.length} to review
          </Badge>
        </div>
        {appsLoading ? (
          <div className="p-8 grid place-items-center">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : creatorOnly.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground">
            No creator applications yet.
          </div>
        ) : (
          <div>
            {creatorOnly.slice(0, 20).map((a) => (
              <AppCard key={a.id} app={a} type="creator" />
            ))}
          </div>
        )}
      </div>

      <div className="mt-6 rounded-2xl border bg-card shadow-card overflow-hidden">
        <div className="px-6 py-4 border-b">
          <h2 className="font-display text-lg font-semibold flex items-center gap-2">
            <Compass className="h-4 w-4 text-primary" /> Coach Applications
          </h2>
          <p className="text-xs text-muted-foreground">
            {coachApps.filter((a) => a.status === "pending").length} pending · {coachApps.length}{" "}
            total
          </p>
        </div>
        {appsLoading ? (
          <div className="p-8 grid place-items-center">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : coachApps.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground">
            No coach applications yet.
          </div>
        ) : (
          <div>
            {coachApps.slice(0, 20).map((a) => (
              <AppCard key={a.id} app={a} type="coach" />
            ))}
          </div>
        )}
      </div>

      {/* Detail Dialog */}
      <Dialog open={!!detailApp} onOpenChange={(o) => !o && setDetailApp(null)}>
        <DialogContent className="sm:max-w-lg">
          {detailApp && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-muted overflow-hidden ring-2 ring-primary/20">
                    {getAvatar(detailApp) ? (
                      <img
                        src={getAvatar(detailApp)}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center text-lg font-bold bg-gradient-to-br from-primary/10 to-primary/5">
                        {(getProfile(detailApp)?.charAt(0) || "?").toUpperCase()}
                      </div>
                    )}
                  </div>
                  <div>
                    <span>{getProfile(detailApp)}</span>
                    <Badge
                      variant={
                        detailApp.status === "approved"
                          ? "default"
                          : detailApp.status === "pending"
                            ? "secondary"
                            : "outline"
                      }
                      className="ml-2 text-[10px]"
                    >
                      {detailApp.status}
                    </Badge>
                  </div>
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Expertise
                  </p>
                  <p className="text-sm mt-0.5">{detailApp.expertise || "Not specified"}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Motivation
                  </p>
                  <p className="text-sm mt-0.5 whitespace-pre-wrap">
                    {detailApp.motivation?.replace("[COACH APPLICATION]", "").trim() ||
                      "No motivation provided"}
                  </p>
                </div>
                {detailApp.portfolio_url && (
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Portfolio / Website
                    </p>
                    <a
                      href={detailApp.portfolio_url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-sm text-primary underline mt-0.5 block"
                    >
                      {detailApp.portfolio_url}
                    </a>
                  </div>
                )}
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Applied
                  </p>
                  <p className="text-sm mt-0.5">
                    {format(new Date(detailApp.created_at), "dd-MM-yyyy HH:mm")}
                  </p>
                </div>
              </div>
              {detailApp.status === "pending" && (
                <DialogFooter className="gap-2">
                  <Button variant="outline" onClick={() => decideApp(detailApp, false)} size="sm">
                    Reject
                  </Button>
                  <Button onClick={() => decideApp(detailApp, true)} size="sm">
                    Approve
                  </Button>
                </DialogFooter>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

function AiCostPanel({
  rows,
  loading,
  rangeLabel,
}: {
  rows: {
    model: string;
    cost_usd: number;
    cost_inr: number;
    total_tokens: number;
    created_at: string;
  }[];
  loading: boolean;
  rangeLabel: string;
}) {
  const totalUsd = rows.reduce((s, r) => s + Number(r.cost_usd), 0);
  const totalInr = rows.reduce((s, r) => s + Number(r.cost_inr), 0);
  const totalTokens = rows.reduce((s, r) => s + Number(r.total_tokens), 0);
  const byModel = new Map<string, { usd: number; inr: number; tokens: number; calls: number }>();
  for (const r of rows) {
    const k = r.model;
    const cur = byModel.get(k) ?? { usd: 0, inr: 0, tokens: 0, calls: 0 };
    cur.usd += Number(r.cost_usd);
    cur.inr += Number(r.cost_inr);
    cur.tokens += Number(r.total_tokens);
    cur.calls += 1;
    byModel.set(k, cur);
  }
  const modelRows = Array.from(byModel, ([model, v]) => ({ model, ...v })).sort(
    (a, b) => b.usd - a.usd,
  );

  return (
    <div className="mt-6 rounded-2xl border bg-card shadow-card overflow-hidden">
      <div className="px-6 py-4 border-b flex items-center justify-between">
        <div>
          <h2 className="font-display text-lg font-semibold flex items-center gap-2">
            <ActivityIcon className="h-4 w-4 text-primary" /> AI cost (real-time)
          </h2>
          <p className="text-xs text-muted-foreground">
            {rangeLabel} · {rows.length.toLocaleString("en-IN")} requests
          </p>
        </div>
        <Badge variant="secondary" className="gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" /> Live
        </Badge>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-6">
        <Metric label="Total cost (USD)" value={`$${totalUsd.toFixed(4)}`} />
        <Metric label="Total cost (INR)" value={`₹${totalInr.toFixed(2)}`} />
        <Metric label="Total tokens" value={totalTokens.toLocaleString("en-IN")} />
        <Metric label="Requests" value={rows.length.toLocaleString("en-IN")} />
      </div>
      {loading ? (
        <div className="p-8 grid place-items-center">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : modelRows.length === 0 ? (
        <div className="p-8 text-center text-sm text-muted-foreground">
          No AI usage in this range yet.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="text-left px-6 py-3 font-medium">Model</th>
                <th className="text-right px-6 py-3 font-medium">Calls</th>
                <th className="text-right px-6 py-3 font-medium">Tokens</th>
                <th className="text-right px-6 py-3 font-medium">Cost (USD)</th>
                <th className="text-right px-6 py-3 font-medium">Cost (INR)</th>
              </tr>
            </thead>
            <tbody>
              {modelRows.map((r) => (
                <tr key={r.model} className="border-t hover:bg-accent/30">
                  <td className="px-6 py-3 font-mono text-xs">{r.model}</td>
                  <td className="px-6 py-3 text-right">{r.calls.toLocaleString("en-IN")}</td>
                  <td className="px-6 py-3 text-right">{r.tokens.toLocaleString("en-IN")}</td>
                  <td className="px-6 py-3 text-right">${r.usd.toFixed(4)}</td>
                  <td className="px-6 py-3 text-right font-medium">₹{r.inr.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border bg-background/40 p-4">
      <div className="text-[10px] uppercase tracking-widest text-muted-foreground">{label}</div>
      <div className="mt-1 text-xl font-display font-semibold">{value}</div>
    </div>
  );
}

type WithdrawalRow = {
  id: string;
  user_id: string;
  amount_inr: number;
  method: string;
  destination: any;
  status: string;
  admin_notes: string | null;
  created_at: string;
  processed_at: string | null;
};

function WithdrawalsSection({
  withdrawals,
  isLoading,
  userMap,
  adminId,
  onChanged,
}: {
  withdrawals: WithdrawalRow[];
  isLoading: boolean;
  userMap: Map<string, UserLite>;
  adminId: string;
  onChanged: () => void;
}) {
  const pending = withdrawals.filter((w) => w.status === "pending");
  const fmtUser = (id: string) => {
    const u = userMap.get(id);
    return u?.full_name || u?.email || id.slice(0, 8);
  };

  async function approve(w: WithdrawalRow) {
    const { error } = await supabase
      .from("creator_withdrawals")
      .update({
        status: "paid",
        processed_at: new Date().toISOString(),
        processed_by: adminId,
        admin_notes: "Processed via Cashfree Payouts",
      })
      .eq("id", w.id);
    if (error) return toast.error(error.message);
    await supabase.from("notifications").insert({
      user_id: w.user_id,
      title: "Withdrawal paid",
      body: `₹${w.amount_inr} withdrawal via ${w.method} has been processed (Cashfree Payouts).`,
      type: "success",
    });
    toast.success("Withdrawal marked as paid");
    onChanged();
  }

  async function reject(w: WithdrawalRow) {
    const notes = window.prompt("Rejection reason (optional):") ?? "";
    const { error } = await supabase
      .from("creator_withdrawals")
      .update({
        status: "rejected",
        admin_notes: notes || null,
        processed_at: new Date().toISOString(),
        processed_by: adminId,
      })
      .eq("id", w.id);
    if (error) return toast.error(error.message);
    await supabase.from("notifications").insert({
      user_id: w.user_id,
      title: "Withdrawal rejected",
      body: notes ? `Reason: ${notes}` : "Your withdrawal request was rejected.",
      type: "warning",
    });
    toast.success("Rejected");
    onChanged();
  }

  async function editDestination(w: WithdrawalRow) {
    const current = formatDest(w);
    const next = window.prompt("Edit payout destination (admin only):", current);
    if (next == null) return;
    const merged = { ...(w.destination ?? {}), details: next.trim(), edited_by_admin: true };
    const { error } = await supabase
      .from("creator_withdrawals")
      .update({ destination: merged })
      .eq("id", w.id);
    if (error) return toast.error(error.message);
    toast.success("Destination updated");
    onChanged();
  }

  return (
    <div className="mt-8 rounded-2xl border bg-card shadow-card overflow-hidden">
      <div className="px-6 py-4 border-b flex items-center justify-between">
        <div>
          <h2 className="font-display text-lg font-semibold">Creator withdrawals · Payouts</h2>
          <p className="text-xs text-muted-foreground">
            {pending.length} pending · {withdrawals.length} total · Wallet debited upfront via
            Cashfree Payouts
          </p>
        </div>
        <Badge variant={pending.length ? "default" : "secondary"} className="text-[10px]">
          {pending.length} to process
        </Badge>
      </div>
      {isLoading ? (
        <div className="p-8 grid place-items-center">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : withdrawals.length === 0 ? (
        <div className="p-8 text-center text-sm text-muted-foreground">
          No withdrawal requests yet.
        </div>
      ) : (
        <ul className="divide-y">
          {withdrawals.slice(0, 30).map((w) => (
            <li key={w.id} className="px-6 py-3 flex items-center justify-between gap-3 flex-wrap">
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium">
                  {inr(Number(w.amount_inr))} · {fmtUser(w.user_id)}
                </div>
                <div className="text-xs text-muted-foreground truncate">
                  <span className="uppercase font-medium text-foreground">{w.method}</span> ·{" "}
                  {formatDest(w) || "—"} · {format(new Date(w.created_at), "dd-MM-yyyy HH:mm")}
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {w.status === "pending" ? (
                  <>
                    <Button size="sm" variant="ghost" onClick={() => editDestination(w)}>
                      Edit
                    </Button>
                    <Button size="sm" onClick={() => approve(w)}>
                      Approve & pay
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => reject(w)}>
                      Reject
                    </Button>
                  </>
                ) : (
                  <Badge
                    variant={
                      w.status === "paid"
                        ? "default"
                        : w.status === "rejected"
                          ? "destructive"
                          : "secondary"
                    }
                    className="text-[10px] capitalize"
                  >
                    {w.status}
                  </Badge>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function formatDest(w: WithdrawalRow): string {
  const d = w.destination ?? {};
  if (d.details) return String(d.details);
  const saved = d.saved ?? {};
  if (w.method === "upi") return saved.upi_id ?? "";
  if (w.method === "bank")
    return [saved.account_name, saved.account_number, saved.ifsc].filter(Boolean).join(" · ");
  return "";
}

