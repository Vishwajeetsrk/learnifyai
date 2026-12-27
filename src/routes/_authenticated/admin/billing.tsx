import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, useEffect, useRef, useMemo } from "react";
import { toast } from "sonner";
import { format } from "date-fns";
import {
  CreditCard,
  Receipt,
  IndianRupee,
  Users,
  Activity,
  TrendingUp,
  Download,
  Search,
  Plus,
  Loader2,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  ExternalLink,
  RefreshCw,
  Settings,
  Globe,
  Shield,
  DollarSign,
  Banknote,
  FileText,
  Layers,
  Wallet,
  ArrowUpRight,
  ArrowDownRight,
  Trash2,
  Pencil,
  Save,
  Eye,
  Ban,
  Filter,
  Calendar,
  CalendarPlus,
  CheckCircle,
  Sparkles,
  Printer,
  QrCode,
  FileSpreadsheet,
  FileJson,
  ChevronDown,
  EyeOff,
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { PlatformTreasuryBento } from "@/components/ui/platform-treasury-bento";
import {
  getBillingOverview,
  getInvoicesList,
  updateInvoiceContent,
  getBillingSettings,
  updateBillingSetting,
  createManualInvoice,
  getPaymentLogs,
  getRefunds,
  processRefund,
  getCashfreeStatus,
  getSubscriptionBillingData,
  exportBillingData,
  getCoupons,
  saveCoupon,
  deleteCoupon,
} from "@/lib/billing.functions";

import { adminUpdateSubscription } from "@/lib/subscription.functions";
import { PaymentGatewayManager } from "@/components/admin/PaymentGatewayManager";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { downloadInvoicePdf } from "@/lib/invoice-pdf";
import { ReceiptSlip } from "@/components/ui/receipt-pricing";

export const Route = createFileRoute("/_authenticated/admin/billing")({
  head: () => ({ meta: [{ title: "Billing OS — Learnify AI" }] }),
  component: BillingOSPage,
});

const inr = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);

const STATUS_BADGE: Record<string, string> = {
  paid: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
  pending: "bg-yellow-500/10 text-yellow-500 border-yellow-500/20",
  failed: "bg-red-500/10 text-red-500 border-red-500/20",
  refunded: "bg-purple-500/10 text-purple-500 border-purple-500/20",
  void: "bg-zinc-500/10 text-zinc-500 border-zinc-500/20",
  active: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
  cancelled: "bg-red-500/10 text-red-500 border-red-500/20",
  expired: "bg-zinc-500/10 text-zinc-500 border-zinc-500/20",
  past_due: "bg-orange-500/10 text-orange-500 border-orange-500/20",
  paused: "bg-blue-500/10 text-blue-500 border-blue-500/20",
  trial: "bg-purple-500/10 text-purple-500 border-purple-500/20",
  success: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
  completed: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
  processed: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
};

function StatCard({
  label,
  value,
  icon: Icon,
  color,
  bgColor,
}: {
  label: string;
  value: string;
  icon: any;
  color: string;
  bgColor: string;
}) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="flex items-center gap-2 mb-1">
        <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center", bgColor)}>
          <Icon className={cn("h-4 w-4", color)} />
        </div>
        <p className="text-xs text-muted-foreground">{label}</p>
      </div>
      <p className="text-xl font-bold">{value}</p>
    </div>
  );
}

const cleanSetting = (val: unknown, fallback = "") => {
  const s = String(val ?? "").trim();
  if (!s || s.toLowerCase() === "null" || s.toLowerCase() === "undefined") return fallback;
  return s;
};

function BillingOSPage() {
  const { hasRole } = useAuth();
  const isAdmin = hasRole("super_admin") || hasRole("admin");
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("overview");

  const overview = useQuery({
    queryKey: ["billing-overview"],
    queryFn: async () => {
      const fn = getBillingOverview;
      return await fn();
    },
  });

  const [invoicePage, setInvoicePage] = useState(1);
  const [invoiceStatus, setInvoiceStatus] = useState("");
  const [invoiceSearch, setInvoiceSearch] = useState("");
  const [previewInvoice, setPreviewInvoice] = useState<any>(null);
  const [editingInvoice, setEditingInvoice] = useState<any>(null);
  const [invoicePreviewMode, setInvoicePreviewMode] = useState<"tax" | "thermal">("tax");
  const [savingInvoiceEdit, setSavingInvoiceEdit] = useState(false);

  const invoices = useQuery({
    queryKey: ["billing-invoices", invoicePage, invoiceStatus, invoiceSearch],
    queryFn: async () => {
      const fn = getInvoicesList;
      return await fn({
        data: {
          page: invoicePage,
          per_page: 20,
          status: invoiceStatus || undefined,
          search: invoiceSearch || undefined,
        } as any,
      });
    },
  });

  const [paymentPage, setPaymentPage] = useState(1);

  const payments = useQuery({
    queryKey: ["billing-payments", paymentPage],
    queryFn: async () => {
      const fn = getPaymentLogs;
      return await fn({ data: { page: paymentPage, per_page: 20 } as any });
    },
  });

  const [subscriptionSearch, setSubscriptionSearch] = useState("");
  const [analyticsDateRange, setAnalyticsDateRange] = useState("Last 30 Days");
  const [analyticsCategory, setAnalyticsCategory] = useState("All");

  const subscriptionsData = useQuery({
    queryKey: ["billing-subscriptions"],
    queryFn: async () => {
      const fn = getSubscriptionBillingData;
      return await fn({ data: {} } as any);
    },
  });

  const [refundPage, setRefundPage] = useState(1);
  const [refundStatus, setRefundStatus] = useState("");

  const refundsData = useQuery({
    queryKey: ["billing-refunds", refundPage, refundStatus],
    queryFn: async () => {
      const fn = getRefunds;
      return await fn({ data: { page: refundPage, per_page: 20 } as any });
    },
  });

  const billingSettings = useQuery({
    queryKey: ["billing-settings"],
    queryFn: async () => {
      const fn = getBillingSettings;
      return await fn();
    },
  });

  const cashfreeStatus = useQuery({
    queryKey: ["billing-cashfree"],
    queryFn: async () => {
      const fn = getCashfreeStatus;
      return await fn();
    },
  });

  const [creditSearch, setCreditSearch] = useState("");

  const creditsQuery = useQuery({
    queryKey: ["billing-credits", creditSearch],
    queryFn: async () => {
      let query = (supabase as any)
        .from("ai_credits")
        .select("*, user:profiles!user_id(full_name, email)")
        .order("created_at", { ascending: false });
      if (creditSearch) {
        query = query.or(`user_id.ilike.%${creditSearch}%`);
      }
      const { data } = await query.limit(100);
      let rows = (data || []) as any[];
      if (creditSearch) {
        const s = creditSearch.toLowerCase();
        rows = rows.filter(
          (r: any) =>
            r.user?.full_name?.toLowerCase().includes(s) ||
            r.user?.email?.toLowerCase().includes(s),
        );
      }
      return rows;
    },
  });

  const [exportOpen, setExportOpen] = useState(false);
  const [exportType, setExportType] = useState("invoices");
  const [exportFormat, setExportFormat] = useState("csv");
  const [exportMonth, setExportMonth] = useState(format(new Date(), "yyyy-MM"));
  const [exporting, setExporting] = useState(false);

  const [manualInvoiceOpen, setManualInvoiceOpen] = useState(false);
  const [manualUserId, setManualUserId] = useState("");
  const [manualAmount, setManualAmount] = useState("");
  const [manualDescription, setManualDescription] = useState("");
  const [creatingInvoice, setCreatingInvoice] = useState(false);
  const [manualUserSearch, setManualUserSearch] = useState("");
  const [manualUserResults, setManualUserResults] = useState<any[]>([]);
  const [manualSelectedUser, setManualSelectedUser] = useState<any>(null);
  const [manualUserOpen, setManualUserOpen] = useState(false);
  const [sendInvoiceEmail, setSendInvoiceEmail] = useState(true);
  const userSearchRef = useRef<HTMLDivElement>(null);

  async function handleCreateManualInvoice() {
    if (!manualUserId || !manualAmount) return;
    setCreatingInvoice(true);
    try {
      const fn = createManualInvoice;
      await fn({
        data: {
          user_id: manualUserId,
          total_inr: parseFloat(manualAmount),
          description: manualDescription,
          send_email: sendInvoiceEmail,
        } as any,
      });
      toast.success("Manual invoice created" + (sendInvoiceEmail ? " and sent" : ""));
      setManualInvoiceOpen(false);
      setManualUserId("");
      setManualAmount("");
      setManualDescription("");
      setManualSelectedUser(null);
      setManualUserSearch("");
      setManualUserResults([]);
      queryClient.invalidateQueries({ queryKey: ["billing-invoices"] });
      queryClient.invalidateQueries({ queryKey: ["billing-overview"] });
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setCreatingInvoice(false);
    }
  }

  useEffect(() => {
    if (!manualUserSearch || manualUserSearch.length < 2) {
      setManualUserResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      const { data } = await (supabase as any)
        .from("profiles")
        .select("id, full_name, email, mobile, avatar_url")
        .or(`full_name.ilike.%${manualUserSearch}%,email.ilike.%${manualUserSearch}%`)
        .limit(8);
      setManualUserResults(data || []);
    }, 250);
    return () => clearTimeout(timer);
  }, [manualUserSearch]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (userSearchRef.current && !userSearchRef.current.contains(e.target as Node)) {
        setManualUserOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  async function handleDownloadInvoice(inv: any) {
    try {
      const userEmail = inv.user?.email || inv.customer_email || "";
      const bs = billingSettings.data;
      const showLogo = cleanSetting(bs?.show_invoice_logo, "true") !== "false";
      const showName = cleanSetting(bs?.show_invoice_company_name, "true") !== "false";
      await downloadInvoicePdf(inv, userEmail, {
        company_name: cleanSetting(bs?.company_name, "Learnify AI"),
        legal_name: cleanSetting(bs?.legal_name, "Learnify EdTech Pvt. Ltd."),
        gstin: cleanSetting(bs?.gstin, "29XXXXX1234X1Z5"),
        logo_url: cleanSetting(bs?.company_logo_url || bs?.invoice_logo_url, "/logo.png"),
        address: cleanSetting(bs?.support_address || bs?.address, "Bangalore, Karnataka, India"),
        contact: cleanSetting(bs?.support_email, "support.learnifyai@gmail.com"),
        primary_color: cleanSetting(bs?.brand_color, "#1D4ED8"),
        show_logo: showLogo,
        show_company_name: showName,
      });
    } catch (e: any) {
      toast.error(e.message || "Failed to download invoice");
    }
  }

  async function handleSaveInvoiceEdit(e: React.FormEvent, openPreviewAfter = false) {
    e.preventDefault();
    if (!editingInvoice) return;
    setSavingInvoiceEdit(true);
    try {
      const nextTotal = parseFloat(editingInvoice.total_inr || 0);
      const nextTaxMode = editingInvoice.tax_mode || "cgst_sgst";
      const nextSubtotal =
        nextTaxMode === "none" ? nextTotal : Math.round((nextTotal / 1.18) * 100) / 100;
      const nextTax = nextTaxMode === "none" ? 0 : Math.round((nextTotal - nextSubtotal) * 100) / 100;

      const updatedPayload = {
        id: editingInvoice.id,
        invoice_number: editingInvoice.invoice_number,
        total_inr: nextTotal,
        subtotal_inr: nextSubtotal,
        tax_inr: nextTax,
        tax_mode: nextTaxMode,
        status: editingInvoice.status,
        description: editingInvoice.description,
        due_date: editingInvoice.due_date || "",
        customer_name: editingInvoice.customer_name || "",
        customer_phone: editingInvoice.customer_phone || "",
        customer_address: editingInvoice.customer_address || "",
        gstin: editingInvoice.gstin || "",
        place_of_supply: editingInvoice.place_of_supply || "Karnataka (State Code: 29)",
        payment_method: editingInvoice.payment_method || "",
        payment_gateway: editingInvoice.payment_gateway || "Razorpay",
        transaction_id: editingInvoice.transaction_id || "",
      };

      await updateInvoiceContent({ data: updatedPayload as any });
      toast.success("Invoice updated successfully");
      queryClient.invalidateQueries({ queryKey: ["billing-invoices"] });
      queryClient.invalidateQueries({ queryKey: ["billing-overview"] });
      const merged = { ...editingInvoice, ...updatedPayload };
      setEditingInvoice(null);
      if (openPreviewAfter) {
        setPreviewInvoice(merged);
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to update invoice");
    } finally {
      setSavingInvoiceEdit(false);
    }
  }

  async function handleExport() {
    setExporting(true);
    try {
      const fn = exportBillingData;
      const res = await fn({
        data: {
          type: exportType,
          format: exportFormat,
          date_from: `${exportMonth}-01`,
          date_to: undefined,
        } as any,
      });
      if (exportFormat === "json") {
        const blob = new Blob([JSON.stringify(res.rows, null, 2)], { type: "application/json" });
        downloadBlob(blob, `billing-${exportType}-${exportMonth}.json`);
      } else {
        const headers = Object.keys(res.rows[0] || {});
        const csv = [
          headers.join(","),
          ...res.rows.map((r: any) => headers.map((h) => JSON.stringify(r[h] ?? "")).join(",")),
        ].join("\n");
        const blob = new Blob([csv], { type: "text/csv" });
        downloadBlob(blob, `billing-${exportType}-${exportMonth}.csv`);
      }
      toast.success(`Exported ${res.rows.length} records`);
      setExportOpen(false);
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setExporting(false);
    }
  }

  function downloadBlob(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  const [processRefundOpen, setProcessRefundOpen] = useState(false);
  const [refundInvoiceId, setRefundInvoiceId] = useState("");
  const [refundAmount, setRefundAmount] = useState("");
  const [refundReason, setRefundReason] = useState("");
  const [processingRefund, setProcessingRefund] = useState(false);
  const [refundUserSearch, setRefundUserSearch] = useState("");
  const [refundUserResults, setRefundUserResults] = useState<any[]>([]);
  const [refundSelectedUser, setRefundSelectedUser] = useState<any>(null);
  const [refundUserOpen, setRefundUserOpen] = useState(false);
  const [refundInvoiceSearch, setRefundInvoiceSearch] = useState("");
  const [refundInvoiceResults, setRefundInvoiceResults] = useState<any[]>([]);
  const [refundSelectedInvoice, setRefundSelectedInvoice] = useState<any>(null);
  const [refundInvoiceOpen, setRefundInvoiceOpen] = useState(false);
  const [sendRefundEmail, setSendRefundEmail] = useState(true);
  const refundUserRef = useRef<HTMLDivElement>(null);
  const refundInvoiceRef = useRef<HTMLDivElement>(null);

  const REFUND_REASONS = [
    "Customer requested",
    "Duplicate charge",
    "Service not delivered",
    "Technical issue",
    "Billing error",
    "Cancellation",
    "Other",
  ];

  async function handleProcessRefund() {
    if (!refundInvoiceId || !refundAmount) return;
    setProcessingRefund(true);
    try {
      const fn = processRefund;
      await fn({
        data: {
          invoice_id: refundInvoiceId,
          amount_inr: parseFloat(refundAmount),
          reason: refundReason || undefined,
          send_email: sendRefundEmail,
        } as any,
      });
      toast.success("Refund processed" + (sendRefundEmail ? " and notified" : ""));
      setProcessRefundOpen(false);
      setRefundInvoiceId("");
      setRefundAmount("");
      setRefundReason("");
      setRefundSelectedUser(null);
      setRefundUserSearch("");
      setRefundUserResults([]);
      setRefundSelectedInvoice(null);
      setRefundInvoiceSearch("");
      setRefundInvoiceResults([]);
      queryClient.invalidateQueries({ queryKey: ["billing-refunds"] });
      queryClient.invalidateQueries({ queryKey: ["billing-overview"] });
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setProcessingRefund(false);
    }
  }

  useEffect(() => {
    if (!refundUserSearch || refundUserSearch.length < 2) {
      setRefundUserResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      const { data } = await (supabase as any)
        .from("profiles")
        .select("id, full_name, email")
        .or(`full_name.ilike.%${refundUserSearch}%,email.ilike.%${refundUserSearch}%`)
        .limit(8);
      setRefundUserResults(data || []);
    }, 250);
    return () => clearTimeout(timer);
  }, [refundUserSearch]);

  useEffect(() => {
    if (!refundInvoiceSearch || refundInvoiceSearch.length < 1) {
      setRefundInvoiceResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      const { data } = await (supabase as any)
        .from("invoices")
        .select("id, invoice_number, total_inr, status, created_at, user_id")
        .or(`invoice_number.ilike.%${refundInvoiceSearch}%,id.ilike.%${refundInvoiceSearch}%`)
        .in("status", ["paid", "pending"])
        .limit(8);
      setRefundInvoiceResults(data || []);
    }, 250);
    return () => clearTimeout(timer);
  }, [refundInvoiceSearch]);

  useEffect(() => {
    function handleRefundClicks(e: MouseEvent) {
      if (refundUserRef.current && !refundUserRef.current.contains(e.target as Node)) {
        setRefundUserOpen(false);
      }
      if (refundInvoiceRef.current && !refundInvoiceRef.current.contains(e.target as Node)) {
        setRefundInvoiceOpen(false);
      }
    }
    document.addEventListener("mousedown", handleRefundClicks);
    return () => document.removeEventListener("mousedown", handleRefundClicks);
  }, []);

  const [savingSetting, setSavingSetting] = useState<string | null>(null);

  async function handleSaveSetting(key: string, value: string) {
    setSavingSetting(key);
    try {
      const fn = updateBillingSetting;
      await fn({ data: { key, value } as any });
      toast.success(`${key} updated`);
      queryClient.invalidateQueries({ queryKey: ["billing-settings"] });
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setSavingSetting(null);
    }
  }

  const overviewData = overview.data;
  const treasuryData = useMemo(() => {
    const rawRev = Number(overviewData?.total_revenue ?? 0);
    const mrr = Number(overviewData?.mrr ?? 0);
    const arr = Number(overviewData?.arr ?? mrr * 12);
    return {
      totalRevenue: rawRev,
      mrr,
      arr,
      activeSubscribers: Number(overviewData?.active_subscribers ?? 0),
      invoicesThisMonthCount: Number(overviewData?.invoices_this_month_count ?? 0),
      invoicesThisMonthAmount: Number(overviewData?.invoices_this_month_total ?? 0),
      paymentSuccessRate: Number(overviewData?.payment_success_rate ?? 0),
      refundCount: Number(overviewData?.refund_count ?? 0),
      creditsRemaining: Number(overviewData?.credits_remaining ?? 0),
      creditsUsed: Number(overviewData?.credits_used ?? 0),
      gstAccrued: Math.round((rawRev * 18) / 118),
      pendingPayoutsAmount: 0,
      pendingPayoutsCount: 0,
    };
  }, [overviewData]);

  const overviewCards = overviewData
    ? [
        {
          label: "Total Revenue",
          value: inr(overviewData.total_revenue),
          icon: IndianRupee,
          color: "text-emerald-500",
          bgColor: "bg-emerald-500/10",
        },
        {
          label: "MRR",
          value: inr(overviewData.mrr),
          icon: TrendingUp,
          color: "text-blue-500",
          bgColor: "bg-blue-500/10",
        },
        {
          label: "ARR",
          value: inr(overviewData.arr),
          icon: Banknote,
          color: "text-violet-500",
          bgColor: "bg-violet-500/10",
        },
        {
          label: "Active Subscribers",
          value: overviewData.active_subscribers.toLocaleString(),
          icon: Users,
          color: "text-cyan-500",
          bgColor: "bg-cyan-500/10",
        },
        {
          label: "Invoices (This Month)",
          value: `${overviewData.invoices_this_month_count} · ${inr(overviewData.invoices_this_month_total)}`,
          icon: Receipt,
          color: "text-orange-500",
          bgColor: "bg-orange-500/10",
        },
        {
          label: "Payment Success Rate",
          value: `${overviewData.payment_success_rate}%`,
          icon: Activity,
          color: "text-emerald-500",
          bgColor: "bg-emerald-500/10",
        },
        {
          label: "Refund Count",
          value: overviewData.refund_count.toLocaleString(),
          icon: AlertTriangle,
          color: "text-red-500",
          bgColor: "bg-red-500/10",
        },
        {
          label: "Credits Remaining",
          value: overviewData.credits_remaining.toLocaleString(),
          icon: Wallet,
          color: "text-purple-500",
          bgColor: "bg-purple-500/10",
        },
        {
          label: "Credits Used",
          value: overviewData.credits_used.toLocaleString(),
          icon: Layers,
          color: "text-zinc-500",
          bgColor: "bg-zinc-500/10",
        },
      ]
    : [];

  return (
    <AppShell>
      <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-3xl font-bold">Billing & Revenue OS</h1>
            <p className="text-muted-foreground mt-1">Full-spectrum billing operations.</p>
          </div>
          <div className="flex items-center gap-3">
            <Dialog open={exportOpen} onOpenChange={setExportOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                  <Download className="h-4 w-4 mr-1" />
                  Export
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Export Billing Data</DialogTitle>
                  <DialogDescription>Choose data type, date range, and format.</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label>Data Type</Label>
                    <Select value={exportType} onValueChange={setExportType}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="invoices">Invoices</SelectItem>
                        <SelectItem value="payments">Payments</SelectItem>
                        <SelectItem value="subscriptions">Subscriptions</SelectItem>
                        <SelectItem value="refunds">Refunds</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Month</Label>
                    <Input
                      type="month"
                      value={exportMonth}
                      onChange={(e) => setExportMonth(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Format</Label>
                    <Select value={exportFormat} onValueChange={setExportFormat}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="csv">CSV</SelectItem>
                        <SelectItem value="json">JSON</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <DialogFooter>
                  <DialogClose asChild>
                    <Button variant="ghost">Cancel</Button>
                  </DialogClose>
                  <Button onClick={handleExport} disabled={exporting}>
                    {exporting ? (
                      <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                    ) : (
                      <Download className="h-4 w-4 mr-1" />
                    )}
                    Export
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="flex-wrap h-auto">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="invoices">Invoices</TabsTrigger>
            <TabsTrigger value="payments">Payments</TabsTrigger>
            <TabsTrigger value="subscriptions">Subscriptions</TabsTrigger>
            <TabsTrigger value="credits">Credits</TabsTrigger>
            <TabsTrigger value="refunds">Refunds</TabsTrigger>
            <TabsTrigger value="taxes">Taxes</TabsTrigger>
            <TabsTrigger value="coupons">Coupons</TabsTrigger>
            <TabsTrigger value="cashfree">Gateway</TabsTrigger>
            <TabsTrigger
              value="analytics"
              className="text-violet-600 dark:text-violet-400 font-bold"
            >
              Subscription Analytics
            </TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
          </TabsList>

          {/* ============ OVERVIEW ============ */}
          <TabsContent value="overview" className="space-y-6">
            {overview.isLoading ? (
              <div className="flex justify-center py-20">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : !overviewData ? (
              <div className="text-center text-muted-foreground py-20">
                Failed to load overview data.
              </div>
            ) : (
              <div className="space-y-6">
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
                  {overviewCards.map((kpi) => (
                    <StatCard key={kpi.label} {...kpi} />
                  ))}
                </div>

                {/* Platform Treasury & Liquidity Matrix */}
                <PlatformTreasuryBento
                  data={treasuryData}
                  title="Platform Treasury & Revenue Matrix"
                  subtitle="Real-time revenue ledger, Razorpay settlement status, GST accrued, and AI credit usage."
                  adminName="Vishwajeet"
                  avatarUrl="/assets/vishwajeet-profile.png"
                />
              </div>
            )}
          </TabsContent>

          {/* ============ INVOICES ============ */}
          <TabsContent value="invoices" className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[200px] max-w-xs">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by invoice # or user..."
                  value={invoiceSearch}
                  onChange={(e) => {
                    setInvoiceSearch(e.target.value);
                    setInvoicePage(1);
                  }}
                  className="pl-9 h-9"
                />
              </div>
              <Select
                value={invoiceStatus}
                onValueChange={(v) => {
                  setInvoiceStatus(v === "all" ? "" : v);
                  setInvoicePage(1);
                }}
              >
                <SelectTrigger className="w-[140px] h-9">
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="paid">Paid</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="failed">Failed</SelectItem>
                  <SelectItem value="refunded">Refunded</SelectItem>
                  <SelectItem value="void">Void</SelectItem>
                </SelectContent>
              </Select>
              <Dialog open={manualInvoiceOpen} onOpenChange={setManualInvoiceOpen}>
                <DialogTrigger asChild>
                  <Button size="sm">
                    <Plus className="h-4 w-4 mr-1" />
                    Create Manual Invoice
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-lg">
                  <DialogHeader>
                    <DialogTitle>Create Manual Invoice</DialogTitle>
                    <DialogDescription>
                      Issue a new invoice to a user and optionally email it.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-2">
                    <div className="space-y-1">
                      <Label>Select User</Label>
                      <div className="relative" ref={userSearchRef}>
                        <Input
                          value={manualUserSearch}
                          onChange={(e) => {
                            setManualUserSearch(e.target.value);
                            setManualUserOpen(true);
                            setManualSelectedUser(null);
                            setManualUserId("");
                          }}
                          placeholder="Search by name or email..."
                          className="pl-9"
                        />
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        {manualUserOpen && manualUserResults.length > 0 && (
                          <div className="absolute top-full left-0 right-0 mt-1 bg-card border rounded-lg shadow-lg z-50 max-h-48 overflow-y-auto">
                            {manualUserResults.map((u: any) => (
                              <button
                                key={u.id}
                                type="button"
                                className="w-full flex items-center gap-3 px-3 py-2 text-sm hover:bg-muted text-left"
                                onClick={() => {
                                  setManualSelectedUser(u);
                                  setManualUserId(u.id);
                                  setManualUserSearch(`${u.full_name || u.email} (${u.email})`);
                                  setManualUserOpen(false);
                                }}
                              >
                                <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold shrink-0">
                                  {(u.full_name || u.email || "?").charAt(0).toUpperCase()}
                                </div>
                                <div className="min-w-0">
                                  <p className="font-medium truncate">{u.full_name || "Unknown"}</p>
                                  <p className="text-xs text-muted-foreground truncate">
                                    {u.email}
                                  </p>
                                </div>
                                {u.mobile && (
                                  <span className="text-xs text-muted-foreground shrink-0 ml-auto">
                                    {u.mobile}
                                  </span>
                                )}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                      {manualSelectedUser && (
                        <p className="text-xs text-muted-foreground mt-1">
                          User ID: <span className="font-mono">{manualSelectedUser.id}</span>
                        </p>
                      )}
                    </div>
                    <div className="space-y-1">
                      <Label>Amount (INR)</Label>
                      <Input
                        type="number"
                        value={manualAmount}
                        onChange={(e) => setManualAmount(e.target.value)}
                        placeholder="1000"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>Description</Label>
                      <Input
                        value={manualDescription}
                        onChange={(e) => setManualDescription(e.target.value)}
                        placeholder="Optional description"
                      />
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <input
                        type="checkbox"
                        id="sendInvoiceEmail"
                        checked={sendInvoiceEmail}
                        onChange={(e) => setSendInvoiceEmail(e.target.checked)}
                        className="rounded"
                      />
                      <Label htmlFor="sendInvoiceEmail" className="text-sm cursor-pointer">
                        Send invoice to user via email
                      </Label>
                    </div>
                    {manualSelectedUser && manualAmount && (
                      <div className="rounded-lg border bg-muted/30 p-3 space-y-1.5 text-sm">
                        <p className="font-semibold text-xs text-muted-foreground uppercase tracking-wider">
                          Preview
                        </p>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">To:</span>
                          <span>{manualSelectedUser.full_name || manualSelectedUser.email}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Amount:</span>
                          <span className="font-semibold">
                            {inr(parseFloat(manualAmount) || 0)}
                          </span>
                        </div>
                        {manualDescription && (
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Description:</span>
                            <span>{manualDescription}</span>
                          </div>
                        )}
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Send Email:</span>
                          <span>{sendInvoiceEmail ? "Yes" : "No"}</span>
                        </div>
                      </div>
                    )}
                  </div>
                  <DialogFooter>
                    <DialogClose asChild>
                      <Button variant="outline">Cancel</Button>
                    </DialogClose>
                    <Button
                      onClick={handleCreateManualInvoice}
                      disabled={creatingInvoice || !manualUserId || !manualAmount}
                    >
                      {creatingInvoice && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}Create
                      Invoice
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>

            <div className="rounded-xl border bg-card overflow-hidden">
              {invoices.isLoading ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                </div>
              ) : !invoices.data?.invoices.length ? (
                <div className="p-8 text-center text-muted-foreground">No invoices found.</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Invoice #</TableHead>
                      <TableHead>User</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {invoices.data.invoices.map((inv: any) => (
                      <TableRow key={inv.id}>
                        <TableCell className="font-mono text-xs">
                          {inv.invoice_number || inv.id.slice(0, 8)}
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">
                            {inv.user?.full_name || inv.user?.email || inv.user_id?.slice(0, 8)}
                          </div>
                        </TableCell>
                        <TableCell className="font-medium">
                          {inr(Number(inv.total_inr) || 0)}
                        </TableCell>
                        <TableCell>
                          <Badge
                            className={cn(
                              "text-xs border",
                              STATUS_BADGE[inv.status] || "bg-zinc-500/10 text-zinc-500",
                            )}
                          >
                            {inv.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {inv.created_at ? format(new Date(inv.created_at), "MMM d, yyyy") : "—"}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-primary hover:bg-primary/10"
                              title="View Tax Invoice & Print"
                              onClick={() => {
                                setInvoicePreviewMode("tax");
                                setPreviewInvoice(inv);
                              }}
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </Button>
                            {isAdmin && (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-sky-500 hover:bg-sky-500/10"
                                title="Edit Invoice Content"
                                onClick={() => setEditingInvoice({ ...inv })}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              title="Download PDF"
                              onClick={() => handleDownloadInvoice(inv)}
                            >
                              <Download className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>

            {/* Editable Content Manage Invoice Dialog */}
            <Dialog open={!!editingInvoice} onOpenChange={(open) => !open && setEditingInvoice(null)}>
              <DialogContent className="max-w-xl max-h-[92vh] overflow-y-auto p-0 bg-card border border-border shadow-2xl rounded-2xl">
                <DialogHeader className="px-6 py-4 bg-gradient-to-r from-[#0A1128] via-[#1E40AF] to-[#1D4ED8] text-white sticky top-0 z-10">
                  <DialogTitle className="text-base font-bold flex items-center gap-2 text-white">
                    <Pencil className="h-4 w-4 text-[#FF8A45]" />
                    Edit Invoice Ledger Content (Admin Only)
                  </DialogTitle>
                  <DialogDescription className="text-xs text-[#DBEAFE]/90">
                    Edit every field on the invoice — invoice number, customer billing info, GST tax mode, payment gateway, and line item description.
                  </DialogDescription>
                </DialogHeader>

                {editingInvoice && (
                  <form onSubmit={(e) => handleSaveInvoiceEdit(e, true)} className="space-y-4 p-6">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">Invoice Number</Label>
                        <Input
                          value={editingInvoice.invoice_number || ""}
                          onChange={(e) => setEditingInvoice({ ...editingInvoice, invoice_number: e.target.value })}
                          required
                          className="font-mono text-xs"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">Account Email</Label>
                        <Input
                          value={editingInvoice.user?.email || editingInvoice.user_id || "customer@learnifyai.in"}
                          disabled
                          className="text-xs bg-muted/50 cursor-not-allowed"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">Total Amount (₹)</Label>
                        <Input
                          type="number"
                          step="0.01"
                          value={editingInvoice.total_inr ?? ""}
                          onChange={(e) => setEditingInvoice({ ...editingInvoice, total_inr: e.target.value })}
                          required
                          className="font-mono text-xs"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">Tax Mode (SAC 998431)</Label>
                        <Select
                          value={editingInvoice.tax_mode || "cgst_sgst"}
                          onValueChange={(val) => setEditingInvoice({ ...editingInvoice, tax_mode: val })}
                        >
                          <SelectTrigger className="text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="cgst_sgst">CGST 9% + SGST 9% (18%)</SelectItem>
                            <SelectItem value="igst">IGST 18% (Interstate)</SelectItem>
                            <SelectItem value="none">No GST Tax (Exempt)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">Payment Status</Label>
                        <Select
                          value={editingInvoice.status || "paid"}
                          onValueChange={(val) => setEditingInvoice({ ...editingInvoice, status: val })}
                        >
                          <SelectTrigger className="text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="paid">PAID</SelectItem>
                            <SelectItem value="pending">PENDING</SelectItem>
                            <SelectItem value="failed">FAILED</SelectItem>
                            <SelectItem value="refunded">REFUNDED</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">Customer Name (Bill To)</Label>
                        <Input
                          value={editingInvoice.customer_name || editingInvoice.user?.full_name || ""}
                          onChange={(e) => setEditingInvoice({ ...editingInvoice, customer_name: e.target.value })}
                          placeholder="Full Name or Company"
                          className="text-xs"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">Customer Phone</Label>
                        <Input
                          value={editingInvoice.customer_phone || ""}
                          onChange={(e) => setEditingInvoice({ ...editingInvoice, customer_phone: e.target.value })}
                          placeholder="+91 98765 43210"
                          className="text-xs"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">Customer GSTIN (Optional)</Label>
                        <Input
                          value={editingInvoice.gstin || ""}
                          onChange={(e) => setEditingInvoice({ ...editingInvoice, gstin: e.target.value })}
                          placeholder="29XXXXX1234X1Z5"
                          className="font-mono text-xs"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">Place of Supply</Label>
                        <Input
                          value={editingInvoice.place_of_supply || "Karnataka (State Code: 29)"}
                          onChange={(e) => setEditingInvoice({ ...editingInvoice, place_of_supply: e.target.value })}
                          className="text-xs"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Customer Billing Address</Label>
                      <Input
                        value={editingInvoice.customer_address || ""}
                        onChange={(e) => setEditingInvoice({ ...editingInvoice, customer_address: e.target.value })}
                        placeholder="Street, City, State, PIN"
                        className="text-xs"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">Gateway</Label>
                        <Input
                          value={editingInvoice.payment_gateway || "Razorpay"}
                          onChange={(e) => setEditingInvoice({ ...editingInvoice, payment_gateway: e.target.value })}
                          className="text-xs"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">Payment Method</Label>
                        <Input
                          value={editingInvoice.payment_method || "UPI (Instant)"}
                          onChange={(e) => setEditingInvoice({ ...editingInvoice, payment_method: e.target.value })}
                          className="text-xs"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-semibold">Due Date</Label>
                        <Input
                          type="date"
                          value={editingInvoice.due_date ? format(new Date(editingInvoice.due_date), "yyyy-MM-dd") : ""}
                          onChange={(e) => setEditingInvoice({ ...editingInvoice, due_date: e.target.value })}
                          className="text-xs"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Transaction ID</Label>
                      <Input
                        value={editingInvoice.transaction_id || editingInvoice.razorpay_payment_id || ""}
                        onChange={(e) => setEditingInvoice({ ...editingInvoice, transaction_id: e.target.value })}
                        placeholder="pay_..."
                        className="font-mono text-xs"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Item Description / Notes</Label>
                      <Textarea
                        value={editingInvoice.description || ""}
                        onChange={(e: any) => setEditingInvoice({ ...editingInvoice, description: e.target.value })}
                        placeholder="e.g. Career Pro Plan Subscription (month) • SAC 998431"
                        rows={2}
                        className="text-xs"
                      />
                    </div>

                    <DialogFooter className="pt-2 flex justify-end gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setEditingInvoice(null)}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        size="sm"
                        disabled={savingInvoiceEdit}
                        className="gap-1.5 bg-[#1D4ED8] hover:bg-[#1E40AF] text-white"
                      >
                        {savingInvoiceEdit && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        Save &amp; Preview Invoice
                      </Button>
                    </DialogFooter>
                  </form>
                )}
              </DialogContent>
            </Dialog>

            {/* Thermal & GST Tax Invoice Preview & Print Modal */}
            <Dialog open={!!previewInvoice} onOpenChange={(open) => !open && setPreviewInvoice(null)}>
              <DialogContent className="max-w-2xl p-6 flex flex-col items-center max-h-[92vh] overflow-y-auto bg-card border-border shadow-2xl rounded-2xl">
                <DialogHeader className="text-center w-full pb-2 border-b border-border/60">
                  <div className="flex items-center justify-between">
                    <DialogTitle className="text-base font-bold flex items-center gap-2">
                      <Receipt className="h-4 w-4 text-primary" />
                      Invoice Ledger Preview
                    </DialogTitle>
                    {/* View Switcher Pills */}
                    <div className="flex items-center gap-1 bg-muted p-1 rounded-lg border border-border/60 text-xs font-medium">
                      <button
                        type="button"
                        onClick={() => setInvoicePreviewMode("tax")}
                        className={cn(
                          "px-2.5 py-1 rounded-md transition-all cursor-pointer",
                          invoicePreviewMode === "tax"
                            ? "bg-background text-foreground shadow-xs font-bold"
                            : "text-muted-foreground hover:text-foreground"
                        )}
                      >
                        GST Tax Invoice (A4)
                      </button>
                      <button
                        type="button"
                        onClick={() => setInvoicePreviewMode("thermal")}
                        className={cn(
                          "px-2.5 py-1 rounded-md transition-all cursor-pointer",
                          invoicePreviewMode === "thermal"
                            ? "bg-background text-foreground shadow-xs font-bold"
                            : "text-muted-foreground hover:text-foreground"
                        )}
                      >
                        Thermal Receipt
                      </button>
                    </div>
                  </div>
                  <DialogDescription className="text-xs text-left mt-1">
                    Official GST-compliant invoice under SAC 998431 (Online Education Services) with CGST 9% + SGST 9%.
                  </DialogDescription>
                </DialogHeader>

                {previewInvoice && invoicePreviewMode === "tax" && (() => {
                  const total = Number(previewInvoice.total_inr || previewInvoice.amount_inr || 0);
                  const taxMode = previewInvoice.tax_mode || "cgst_sgst";
                  const taxableVal = taxMode === "none" ? total : +(total / 1.18).toFixed(2);
                  const cgst = taxMode === "cgst_sgst" ? +((total - taxableVal) / 2).toFixed(2) : 0;
                  const sgst = taxMode === "cgst_sgst" ? +(total - taxableVal - cgst).toFixed(2) : 0;
                  const igst = taxMode === "igst" ? +(total - taxableVal).toFixed(2) : 0;
                  const invoiceNum = previewInvoice.invoice_number || previewInvoice.id;
                  const bs = billingSettings.data;
                  const showLogo = cleanSetting(bs?.show_invoice_logo, "true") !== "false";
                  const showCompanyName = cleanSetting(bs?.show_invoice_company_name, "true") !== "false";
                  const companyName = cleanSetting(bs?.company_name, "Learnify AI");
                  const legalName = cleanSetting(bs?.legal_name, "Learnify EdTech Pvt. Ltd.");
                  const showDistinctLegal = legalName.trim().toLowerCase() !== companyName.trim().toLowerCase();
                  const gstin = cleanSetting(bs?.gstin, "29XXXXX1234X1Z5");
                  const pan = cleanSetting(bs?.pan, "AABCL1234K");
                  const address = cleanSetting(bs?.support_address || bs?.address, "Bangalore, Karnataka, 560102, India");
                  const supportEmail = cleanSetting(bs?.support_email, "support.learnifyai@gmail.com");
                  const logoUrl = cleanSetting(bs?.company_logo_url || bs?.invoice_logo_url, "/logo.png");
                  const brandAccent = cleanSetting(bs?.brand_color, "#1D4ED8");

                  return (
                    <div className="w-full space-y-2">
                      {isAdmin && (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-muted/40 px-3 py-2 text-[11px]">
                          <span className="font-semibold text-foreground">Admin Branding Controls:</span>
                          <div className="flex items-center gap-4">
                            <label className="flex items-center gap-1.5 cursor-pointer">
                              <Switch
                                checked={showLogo}
                                onCheckedChange={(v) => handleSaveSetting("show_invoice_logo", String(v))}
                              />
                              <span>Show Logo</span>
                            </label>
                            <label className="flex items-center gap-1.5 cursor-pointer">
                              <Switch
                                checked={showCompanyName}
                                onCheckedChange={(v) => handleSaveSetting("show_invoice_company_name", String(v))}
                              />
                              <span>Show Brand Name</span>
                            </label>
                          </div>
                        </div>
                      )}
                      <div className="my-1 w-full bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-border/80 rounded-2xl p-6 sm:p-8 font-sans text-xs space-y-5 shadow-md relative overflow-hidden">
                        {/* Watermark Label */}
                        <div
                          className="absolute inset-0 flex items-center justify-center pointer-events-none select-none overflow-hidden"
                          style={{ opacity: 0.04 }}
                        >
                          <span className="text-[100px] font-black tracking-widest text-[#1D4ED8] rotate-12">
                            {(previewInvoice.status || "PAID").toUpperCase()}
                          </span>
                        </div>

                        {/* Header Layout: Logo, Brand & Tax Invoice */}
                        <div className="flex justify-between items-start border-b border-border/60 pb-4 relative z-10">
                          <div className="flex items-center gap-3">
                            {showLogo && (
                              <img
                                src={logoUrl}
                                alt="Logo"
                                className="h-10 w-auto max-w-[130px] object-contain"
                                onError={(e) => {
                                  (e.target as HTMLElement).style.display = "none";
                                }}
                              />
                            )}
                            <div>
                              {showCompanyName && (
                                <h3 className="font-display font-extrabold text-base tracking-tight text-foreground uppercase">
                                  {companyName}
                                </h3>
                              )}
                              {showDistinctLegal && (
                                <p className="text-[11px] text-muted-foreground mt-0.5 font-medium">
                                  {legalName}
                                </p>
                              )}
                              <p className="text-[10px] font-mono text-muted-foreground mt-0.5">
                                GSTIN: <span className="font-bold text-foreground">{gstin}</span> · PAN: <span className="font-bold text-foreground">{pan}</span>
                              </p>
                            </div>
                          </div>

                          <div className="text-right">
                            <span className="inline-block px-3 py-1 rounded-full text-[10px] font-extrabold tracking-wider bg-[#1D4ED8]/15 text-[#1D4ED8] dark:text-[#38BDF8] border border-[#1D4ED8]/30 uppercase">
                              OFFICIAL TAX INVOICE
                            </span>
                            <div className="font-mono text-xs font-bold text-foreground mt-2">
                              #{invoiceNum}
                            </div>
                            <div className="text-[10px] text-muted-foreground mt-0.5">
                              Date: {previewInvoice.created_at ? format(new Date(previewInvoice.created_at), "dd MMM yyyy") : "—"}
                            </div>
                          </div>
                        </div>

                      {/* Info Row: Date, Status, Place of Supply */}
                      <div className="grid grid-cols-3 gap-3 text-[11px] bg-muted/40 p-3 rounded-xl border border-border/50 relative z-10">
                        <div>
                          <span className="text-[9px] uppercase font-bold text-muted-foreground block">Invoice Date</span>
                          <strong className="text-foreground mt-0.5 block">
                            {previewInvoice.created_at ? format(new Date(previewInvoice.created_at), "dd MMM yyyy") : "—"}
                          </strong>
                        </div>
                        <div>
                          <span className="text-[9px] uppercase font-bold text-muted-foreground block">Payment Status</span>
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-bold bg-[#1D4ED8]/12 text-[#1D4ED8] dark:text-[#38BDF8] mt-0.5">
                            {(previewInvoice.status || "PAID").toUpperCase()}
                          </span>
                        </div>
                        <div>
                          <span className="text-[9px] uppercase font-bold text-muted-foreground block">Place of Supply</span>
                          <strong className="text-foreground mt-0.5 block">
                            {previewInvoice.place_of_supply || "Karnataka (State Code: 29)"}
                          </strong>
                        </div>
                      </div>

                      {/* Billed From & Billed To Grid */}
                      <div className="grid grid-cols-2 gap-6 text-[11px] relative z-10">
                        <div className="space-y-1">
                          <span className="text-[9px] font-bold text-muted-foreground tracking-wider uppercase block">
                            From
                          </span>
                          <strong className="block text-xs">{companyName}</strong>
                          <p className="text-[10px] text-muted-foreground leading-relaxed whitespace-pre-line">
                            {address}
                          </p>
                          <span className="text-[10px] text-muted-foreground block mt-1">
                            GSTIN: <strong>{gstin}</strong>
                          </span>
                          <span className="text-[10px] text-muted-foreground block">
                            Support: {supportEmail}
                          </span>
                        </div>

                        <div className="space-y-1">
                          <span className="text-[9px] font-bold text-muted-foreground tracking-wider uppercase block">
                            Bill To (Customer)
                          </span>
                          <strong className="block text-xs">
                            {previewInvoice.customer_name || previewInvoice.user?.full_name || "Valued Subscriber"}
                          </strong>
                          <p className="text-[10px] text-muted-foreground leading-relaxed">
                            {previewInvoice.user?.email || "customer@learnifyai.in"}
                            {previewInvoice.customer_phone ? ` · ${previewInvoice.customer_phone}` : ""}
                            <br />
                            {previewInvoice.customer_address || "India"}
                          </p>
                          <span className="text-[10px] text-muted-foreground block mt-1">
                            {previewInvoice.gstin ? `Buyer GSTIN: ${previewInvoice.gstin} · ` : ""}HSN/SAC: 998431
                          </span>
                        </div>
                      </div>

                      {/* Line Items Table */}
                      <div className="border border-border/70 rounded-xl overflow-hidden relative z-10">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead className="bg-[#0A1128] text-white font-semibold text-[10px] uppercase tracking-wider">
                            <tr>
                              <th className="p-2.5">Item Description</th>
                              <th className="p-2.5 text-center">SAC</th>
                              <th className="p-2.5 text-right">Taxable Value</th>
                              {taxMode === "igst" ? (
                                <th className="p-2.5 text-right">IGST (18%)</th>
                              ) : (
                                <>
                                  <th className="p-2.5 text-right">CGST (9%)</th>
                                  <th className="p-2.5 text-right">SGST (9%)</th>
                                </>
                              )}
                              <th className="p-2.5 text-right">Total (INR)</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border/50">
                            <tr>
                              <td className="p-2.5 font-medium">
                                {previewInvoice.description || "Learnify AI Pro Platform Subscription"}
                              </td>
                              <td className="p-2.5 text-center font-mono text-[11px]">998431</td>
                              <td className="p-2.5 text-right font-mono">
                                INR {taxableVal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                              </td>
                              {taxMode === "igst" ? (
                                <td className="p-2.5 text-right font-mono text-muted-foreground">
                                  INR {igst.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                                </td>
                              ) : (
                                <>
                                  <td className="p-2.5 text-right font-mono text-muted-foreground">
                                    INR {cgst.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                                  </td>
                                  <td className="p-2.5 text-right font-mono text-muted-foreground">
                                    INR {sgst.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                                  </td>
                                </>
                              )}
                              <td className="p-2.5 text-right font-mono font-bold text-foreground">
                                INR {total.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>

                      {/* Breakdown & Payment Details */}
                      <div className="flex justify-between items-start text-[11px] border-t border-border/60 pt-4 relative z-10">
                        <div className="space-y-1">
                          <span className="text-[9px] font-bold text-muted-foreground tracking-wider uppercase block">
                            Payment Details
                          </span>
                          <p className="text-[10px] text-muted-foreground leading-relaxed">
                            Gateway: <strong>{previewInvoice.payment_gateway || "Razorpay"}</strong>
                            <br />
                            Transaction ID: <strong>{previewInvoice.transaction_id || previewInvoice.razorpay_payment_id || previewInvoice.id}</strong>
                            <br />
                            Method: <strong>{previewInvoice.payment_method || "UPI (Instant)"}</strong>
                          </p>
                          <div className="text-[10px] text-[#1D4ED8] dark:text-[#38BDF8] font-semibold mt-1">
                            ✓ Reverse Charge: Applicable (No) · Digitally Signed
                          </div>
                        </div>

                        <div className="w-52 text-right space-y-1.5">
                          <div className="flex justify-between text-muted-foreground text-[10px]">
                            <span>Subtotal (Taxable):</span>
                            <span>INR {taxableVal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
                          </div>
                          {taxMode === "igst" ? (
                            <div className="flex justify-between text-muted-foreground text-[10px]">
                              <span>IGST @ 18%:</span>
                              <span>INR {igst.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
                            </div>
                          ) : taxMode === "cgst_sgst" ? (
                            <>
                              <div className="flex justify-between text-muted-foreground text-[10px]">
                                <span>CGST @ 9%:</span>
                                <span>INR {cgst.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
                              </div>
                              <div className="flex justify-between text-muted-foreground text-[10px]">
                                <span>SGST @ 9%:</span>
                                <span>INR {sgst.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
                              </div>
                            </>
                          ) : null}
                          <div
                            className="flex justify-between font-bold text-xs p-2 rounded-lg mt-1 text-white shadow-xs"
                            style={{ backgroundColor: "#0A1128" }}
                          >
                            <span>TOTAL PAID:</span>
                            <span>INR {total.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
                          </div>
                        </div>
                      </div>

                      {/* Footer: QR Code & Signature */}
                      <div className="grid grid-cols-2 gap-4 items-end text-[10px] border-t border-border/60 pt-4 relative z-10">
                        <div className="flex items-center gap-2">
                          <div className="w-14 h-14 border rounded-lg p-1 bg-white flex items-center justify-center shrink-0 shadow-xs">
                            <QrCode className="w-full h-full text-slate-800" />
                          </div>
                          <div>
                            <strong className="block text-[8px] uppercase tracking-wider text-muted-foreground">
                              Scan to Verify
                            </strong>
                            <span className="text-[8px] text-muted-foreground block leading-tight mt-0.5">
                              Tamper-proof GST validation on www.learnifyai.in.
                            </span>
                          </div>
                        </div>

                        <div className="text-right space-y-1">
                          <div className="h-9 flex justify-end">
                            <img
                              src="/vishwajeet fake sign.png"
                              alt="Signature"
                              className="h-full object-contain max-w-[120px]"
                              onError={(e) => {
                                (e.target as HTMLElement).style.display = "none";
                              }}
                            />
                          </div>
                          <span className="text-[9px] font-bold text-muted-foreground block">
                            Authorized Signatory · Learnify AI
                          </span>
                        </div>
                      </div>

                        {/* Bottom Brand Ribbon */}
                        <div
                          className="absolute bottom-0 left-0 right-0 h-1.5"
                          style={{ backgroundColor: brandAccent }}
                        />
                      </div>
                    </div>
                  );
                })()}

                {previewInvoice && invoicePreviewMode === "thermal" && (
                  <div className="my-2 w-full flex justify-center">
                    <ReceiptSlip
                      plan={{
                        id: previewInvoice.invoice_number || previewInvoice.id,
                        name: "TAX INVOICE",
                        tagline: `Bill To: ${(previewInvoice.user?.full_name || previewInvoice.user?.email || "Customer").slice(0, 24)}`,
                        monthly: Number(previewInvoice.total_inr || 0),
                        items: [
                          { label: "PLAN / SAC", value: "998431" },
                          { label: "CGST (9%)", value: `₹${(Number(previewInvoice.total_inr || 0) * 0.09 / 1.18).toFixed(0)}` },
                          { label: "SGST (9%)", value: `₹${(Number(previewInvoice.total_inr || 0) * 0.09 / 1.18).toFixed(0)}` },
                          { label: "STATUS", value: (previewInvoice.status || "PAID").toUpperCase() },
                          { label: "GATEWAY", value: "RAZORPAY" },
                        ],
                        cta: "Download PDF Invoice",
                        featured: true,
                      }}
                      period="monthly"
                      phase="idle"
                      delay={0}
                      index={0}
                      money={new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 })}
                      monthsFree={0}
                      merchant="LEARNIFY EDTECH PVT LTD"
                      merchantNote="GSTIN 29XXXXX1234X1Z5 · SAC 998431"
                      orderPrefix="INV"
                      stamp="GST COMPLIANT"
                      showStamp={true}
                      showBarcode={true}
                      printMs={460}
                      tearMs={200}
                      toothWidth={12}
                      toothDepth={6}
                      grain={0.06}
                      onSelect={() => handleDownloadInvoice(previewInvoice)}
                    />
                  </div>
                )}

                <DialogFooter className="w-full flex flex-row items-center justify-between gap-2 pt-2 border-t border-border/60">
                  {isAdmin && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="flex-1 gap-1.5"
                      onClick={() => {
                        setEditingInvoice({ ...previewInvoice });
                        setPreviewInvoice(null);
                      }}
                    >
                      <Pencil className="h-4 w-4" />
                      <span>Edit Invoice</span>
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="flex-1 gap-1.5"
                    onClick={() => window.print()}
                  >
                    <Printer className="h-4 w-4" />
                    <span>Print Invoice</span>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    className="flex-1 gap-1.5 bg-[#1D4ED8] hover:bg-[#1E40AF] text-white"
                    onClick={() => previewInvoice && handleDownloadInvoice(previewInvoice)}
                  >
                    <Download className="h-4 w-4" />
                    <span>Download PDF</span>
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>
                {Math.max(
                  invoices.data?.total || 0,
                  invoices.data?.invoices?.length || 0,
                  Array.isArray(invoices.data) ? (invoices.data as any).length : 0
                )}{" "}
                total invoices
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={invoicePage <= 1}
                  onClick={() => setInvoicePage((p) => p - 1)}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={(invoices.data?.invoices?.length || 0) < 20}
                  onClick={() => setInvoicePage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          </TabsContent>

          {/* ============ PAYMENTS ============ */}
          <TabsContent value="payments" className="space-y-4">
            <div className="rounded-xl border bg-card overflow-hidden">
              {payments.isLoading ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                </div>
              ) : !payments.data?.logs.length ? (
                <div className="p-8 text-center text-muted-foreground">No payment logs found.</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>User</TableHead>
                      <TableHead>Event Type</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {payments.data.logs.map((log: any) => {
                      const pu = log.user as any;
                      return (
                        <TableRow key={log.id}>
                          <TableCell>
                            <div className="text-sm">
                              {pu?.full_name || pu?.email || log.user_id?.slice(0, 8) || "—"}
                            </div>
                          </TableCell>
                          <TableCell className="text-sm">{log.event_type || "—"}</TableCell>
                          <TableCell>
                            <Badge
                              className={cn(
                                "text-xs border",
                                STATUS_BADGE[log.status] || "bg-zinc-500/10 text-zinc-500",
                              )}
                            >
                              {log.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-medium">
                            {log.amount ? inr(Number(log.amount)) : "—"}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {log.created_at
                              ? format(new Date(log.created_at), "MMM d, yyyy HH:mm")
                              : "—"}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </div>

            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>{payments.data?.total || 0} total logs</span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={paymentPage <= 1}
                  onClick={() => setPaymentPage((p) => p - 1)}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={(payments.data?.logs?.length || 0) < 20}
                  onClick={() => setPaymentPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          </TabsContent>

          {/* ============ SUBSCRIPTIONS ============ */}
          <TabsContent value="subscriptions" className="space-y-4">
            <div className="relative max-w-xs">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by user or plan..."
                value={subscriptionSearch}
                onChange={(e) => setSubscriptionSearch(e.target.value)}
                className="pl-9 h-9"
              />
            </div>

            <div className="rounded-xl border bg-card overflow-hidden">
              {subscriptionsData.isLoading ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                </div>
              ) : !subscriptionsData.data?.subscriptions.length ? (
                <div className="p-8 text-center text-muted-foreground">No subscriptions found.</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>User</TableHead>
                      <TableHead>Plan</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Start Date</TableHead>
                      <TableHead>End Date</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead className="w-32">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {subscriptionsData.data.subscriptions
                      .filter((sub: any) => {
                        if (!subscriptionSearch) return true;
                        const s = subscriptionSearch.toLowerCase();
                        const p = sub.plan as any;
                        const profile = (sub as any).profiles;
                        return (
                          (p?.name || "").toLowerCase().includes(s) ||
                          (sub.user_id || "").toLowerCase().includes(s)
                        );
                      })
                      .map((sub: any) => {
                        const plan = sub.plan as any;
                        const subProfile = sub.profiles || sub.user;
                        return (
                          <TableRow key={sub.id}>
                            <TableCell className="text-sm">
                              <div className="font-medium text-foreground">
                                {subProfile?.full_name || subProfile?.email || "Subscriber"}
                              </div>
                              <div className="font-mono text-[10px] text-muted-foreground">
                                {subProfile?.email || `${sub.user_id?.slice(0, 12)}...`}
                              </div>
                            </TableCell>
                            <TableCell className="text-sm font-medium">{plan?.name || "Unknown"}</TableCell>
                            <TableCell>
                              <Badge
                                className={cn(
                                  "text-xs border",
                                  STATUS_BADGE[sub.status] || "bg-zinc-500/10 text-zinc-500",
                                )}
                              >
                                {sub.status}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {sub.created_at
                                ? format(new Date(sub.created_at), "MMM d, yyyy")
                                : "—"}
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {sub.current_period_end
                                ? format(new Date(sub.current_period_end), "MMM d, yyyy")
                                : "—"}
                            </TableCell>
                            <TableCell className="font-medium">
                              {plan?.price_inr > 0 ? inr(plan.price_inr) : "Free"}
                            </TableCell>
                            <TableCell>
                              <SubscriptionActions sub={sub} />
                            </TableCell>
                          </TableRow>
                        );
                      })}
                  </TableBody>
                </Table>
              )}
            </div>
          </TabsContent>

          {/* ============ CREDITS ============ */}
          <TabsContent value="credits" className="space-y-4">
            {overviewData && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <StatCard
                  label="Total Credits Remaining"
                  value={overviewData.credits_remaining.toLocaleString()}
                  icon={Wallet}
                  color="text-emerald-500"
                  bgColor="bg-emerald-500/10"
                />
                <StatCard
                  label="Total Credits Used"
                  value={overviewData.credits_used.toLocaleString()}
                  icon={Layers}
                  color="text-blue-500"
                  bgColor="bg-blue-500/10"
                />
                <StatCard
                  label="Total Credits"
                  value={(
                    overviewData.credits_remaining + overviewData.credits_used
                  ).toLocaleString()}
                  icon={CreditCard}
                  color="text-violet-500"
                  bgColor="bg-violet-500/10"
                />
                <StatCard
                  label="Avg per User"
                  value={
                    overviewData.active_subscribers > 0
                      ? Math.round(
                          (overviewData.credits_remaining + overviewData.credits_used) /
                            Math.max(overviewData.active_subscribers, 1),
                        ).toLocaleString()
                      : "—"
                  }
                  icon={Activity}
                  color="text-orange-500"
                  bgColor="bg-orange-500/10"
                />
              </div>
            )}

            <div className="relative max-w-xs">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by user..."
                value={creditSearch}
                onChange={(e) => setCreditSearch(e.target.value)}
                className="pl-9 h-9"
              />
            </div>

            <div className="rounded-xl border bg-card overflow-hidden">
              {creditsQuery.isLoading ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                </div>
              ) : !creditsQuery.data?.length ? (
                <div className="p-8 text-center text-muted-foreground">
                  No credit records found.
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>User</TableHead>
                      <TableHead>Credits Remaining</TableHead>
                      <TableHead>Credits Used</TableHead>
                      <TableHead>Total</TableHead>
                      <TableHead>Last Updated</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {creditsQuery.data.map((credit: any) => (
                      <TableRow key={credit.id}>
                        <TableCell>
                          <div className="text-sm">
                            {credit.user?.full_name ||
                              credit.user?.email ||
                              credit.user_id?.slice(0, 8)}
                          </div>
                        </TableCell>
                        <TableCell className="font-medium text-emerald-500">
                          {credit.credits_remaining?.toLocaleString() || 0}
                        </TableCell>
                        <TableCell className="font-medium text-blue-500">
                          {credit.credits_used?.toLocaleString() || 0}
                        </TableCell>
                        <TableCell className="font-medium">
                          {(
                            Number(credit.credits_remaining) + Number(credit.credits_used)
                          ).toLocaleString()}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {credit.updated_at
                            ? format(new Date(credit.updated_at), "MMM d, yyyy")
                            : "—"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>
          </TabsContent>

          {/* ============ REFUNDS ============ */}
          <TabsContent value="refunds" className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <Select
                value={refundStatus}
                onValueChange={(v) => {
                  setRefundStatus(v === "all" ? "" : v);
                  setRefundPage(1);
                }}
              >
                <SelectTrigger className="w-[140px] h-9">
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="failed">Failed</SelectItem>
                </SelectContent>
              </Select>
              <Dialog open={processRefundOpen} onOpenChange={setProcessRefundOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" className="bg-[#1D4ED8] hover:bg-[#1E40AF] text-white">
                    <Plus className="h-4 w-4 mr-1" />
                    Process Refund
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-lg p-0 overflow-hidden rounded-2xl">
                  <DialogHeader className="px-6 py-4 bg-gradient-to-r from-[#0A1128] via-[#1E40AF] to-[#1D4ED8] text-white">
                    <DialogTitle className="text-base font-bold text-white flex items-center gap-2">
                      <RefreshCw className="h-4 w-4 text-[#FF8A45]" />
                      Process Refund &amp; Credit Note
                    </DialogTitle>
                    <DialogDescription className="text-xs text-[#DBEAFE]/90">
                      Issue a refund for a paid user invoice and optionally notify them via email.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 p-6">
                    <div className="space-y-1">
                      <Label>Select User</Label>
                      <div className="relative" ref={refundUserRef}>
                        <Input
                          value={refundUserSearch}
                          onChange={(e) => {
                            setRefundUserSearch(e.target.value);
                            setRefundUserOpen(true);
                            setRefundSelectedUser(null);
                          }}
                          placeholder="Search by name or email..."
                          className="pl-9"
                        />
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        {refundUserOpen && refundUserResults.length > 0 && (
                          <div className="absolute top-full left-0 right-0 mt-1 bg-card border rounded-lg shadow-lg z-50 max-h-48 overflow-y-auto">
                            {refundUserResults.map((u: any) => (
                              <button
                                key={u.id}
                                type="button"
                                className="w-full flex items-center gap-3 px-3 py-2 text-sm hover:bg-muted text-left"
                                onClick={() => {
                                  setRefundSelectedUser(u);
                                  setRefundUserSearch(`${u.full_name || u.email} (${u.email})`);
                                  setRefundUserOpen(false);
                                }}
                              >
                                <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold shrink-0">
                                  {(u.full_name || u.email || "?").charAt(0).toUpperCase()}
                                </div>
                                <div className="min-w-0">
                                  <p className="font-medium truncate">{u.full_name || "Unknown"}</p>
                                  <p className="text-xs text-muted-foreground truncate">
                                    {u.email}
                                  </p>
                                </div>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label>Invoice</Label>
                      <div className="relative" ref={refundInvoiceRef}>
                        <Input
                          value={refundInvoiceSearch}
                          onChange={(e) => {
                            setRefundInvoiceSearch(e.target.value);
                            setRefundInvoiceOpen(true);
                            setRefundSelectedInvoice(null);
                            setRefundInvoiceId("");
                          }}
                          placeholder="Search by invoice # or ID..."
                          className="pl-9"
                        />
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        {refundInvoiceOpen && refundInvoiceResults.length > 0 && (
                          <div className="absolute top-full left-0 right-0 mt-1 bg-card border rounded-lg shadow-lg z-50 max-h-48 overflow-y-auto">
                            {refundInvoiceResults.map((inv: any) => (
                              <button
                                key={inv.id}
                                type="button"
                                className="w-full flex items-center justify-between px-3 py-2 text-sm hover:bg-muted text-left"
                                onClick={() => {
                                  setRefundSelectedInvoice(inv);
                                  setRefundInvoiceId(inv.id);
                                  setRefundInvoiceSearch(
                                    `${inv.invoice_number || inv.id.slice(0, 8)} — ${inr(Number(inv.total_inr))}`,
                                  );
                                  setRefundAmount(String(inv.total_inr));
                                  setRefundInvoiceOpen(false);
                                }}
                              >
                                <div className="min-w-0">
                                  <p className="font-medium font-mono text-xs">
                                    {inv.invoice_number || inv.id.slice(0, 8)}
                                  </p>
                                  <p className="text-xs text-muted-foreground">
                                    {inv.status} ·{" "}
                                    {inv.created_at
                                      ? format(new Date(inv.created_at), "MMM d")
                                      : ""}
                                  </p>
                                </div>
                                <span className="font-medium shrink-0 ml-2">
                                  {inr(Number(inv.total_inr))}
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                      {refundSelectedInvoice && (
                        <p className="text-xs text-muted-foreground mt-1">
                          Invoice ID: <span className="font-mono">{refundSelectedInvoice.id}</span>
                        </p>
                      )}
                    </div>
                    <div className="space-y-1">
                      <Label>Amount (INR)</Label>
                      <Input
                        type="number"
                        value={refundAmount}
                        onChange={(e) => setRefundAmount(e.target.value)}
                        placeholder="1000"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>Reason</Label>
                      <div className="flex gap-2">
                        <select
                          value={REFUND_REASONS.includes(refundReason) ? refundReason : "Other"}
                          onChange={(e) => {
                            if (e.target.value === "Other") {
                              setRefundReason("");
                            } else {
                              setRefundReason(e.target.value);
                            }
                          }}
                          className="flex h-9 w-[180px] rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
                        >
                          <option value="">Select reason</option>
                          {REFUND_REASONS.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                        <Input
                          value={!REFUND_REASONS.includes(refundReason) ? refundReason : ""}
                          onChange={(e) => setRefundReason(e.target.value)}
                          placeholder="Custom reason"
                          className="flex-1"
                        />
                      </div>
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <input
                        type="checkbox"
                        id="sendRefundEmail"
                        checked={sendRefundEmail}
                        onChange={(e) => setSendRefundEmail(e.target.checked)}
                        className="rounded"
                      />
                      <Label htmlFor="sendRefundEmail" className="text-sm cursor-pointer">
                        Notify user via email
                      </Label>
                    </div>
                  </div>
                  <DialogFooter>
                    <DialogClose asChild>
                      <Button variant="outline">Cancel</Button>
                    </DialogClose>
                    <Button
                      onClick={handleProcessRefund}
                      disabled={processingRefund || !refundInvoiceId || !refundAmount}
                    >
                      {processingRefund && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}Process
                      Refund
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>

            <div className="rounded-xl border bg-card overflow-hidden">
              {refundsData.isLoading ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                </div>
              ) : !refundsData.data?.refunds.length ? (
                <div className="p-8 text-center text-muted-foreground">No refunds found.</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Invoice</TableHead>
                      <TableHead>User</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Reason</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {refundsData.data.refunds.map((ref: any) => (
                      <TableRow key={ref.id}>
                        <TableCell className="font-mono text-xs">
                          {ref.invoice?.invoice_number || ref.invoice_id?.slice(0, 8)}
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">
                            {ref.user?.full_name || ref.user?.email || ref.user_id?.slice(0, 8)}
                          </div>
                        </TableCell>
                        <TableCell className="font-medium">
                          {ref.amount_inr ? inr(Number(ref.amount_inr)) : "—"}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground max-w-[200px] truncate">
                          {ref.reason || "—"}
                        </TableCell>
                        <TableCell>
                          <Badge
                            className={cn(
                              "text-xs border",
                              STATUS_BADGE[ref.status] || "bg-zinc-500/10 text-zinc-500",
                            )}
                          >
                            {ref.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {ref.created_at ? format(new Date(ref.created_at), "MMM d, yyyy") : "—"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>

            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>{refundsData.data?.total || 0} total refunds</span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={refundPage <= 1}
                  onClick={() => setRefundPage((p) => p - 1)}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={(refundsData.data?.refunds?.length || 0) < 20}
                  onClick={() => setRefundPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          </TabsContent>

          {/* ============ TAXES ============ */}
          <TabsContent value="taxes" className="space-y-4">
            {billingSettings.isLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              </div>
            ) : (
              <div className="rounded-xl border bg-card p-6 space-y-6">
                <div>
                  <h3 className="font-semibold mb-1">GST Configuration</h3>
                  <p className="text-xs text-muted-foreground mb-4">
                    India GST tax settings for invoice generation.
                  </p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <Label>GSTIN</Label>
                    <Input
                      defaultValue={billingSettings.data?.gstin || ""}
                      onBlur={(e) => handleSaveSetting("gstin", e.target.value)}
                      placeholder="22AAAAA0000A1Z5"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>HSN Code</Label>
                    <Input
                      defaultValue={billingSettings.data?.hsn_code || ""}
                      onBlur={(e) => handleSaveSetting("hsn_code", e.target.value)}
                      placeholder="8471"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>SAC Code</Label>
                    <Input
                      defaultValue={billingSettings.data?.sac_code || ""}
                      onBlur={(e) => handleSaveSetting("sac_code", e.target.value)}
                      placeholder="9983"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>CGST Rate (%)</Label>
                    <Input
                      defaultValue={billingSettings.data?.cgst_rate || ""}
                      onBlur={(e) => handleSaveSetting("cgst_rate", e.target.value)}
                      placeholder="9"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>SGST Rate (%)</Label>
                    <Input
                      defaultValue={billingSettings.data?.sgst_rate || ""}
                      onBlur={(e) => handleSaveSetting("sgst_rate", e.target.value)}
                      placeholder="9"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>IGST Rate (%)</Label>
                    <Input
                      defaultValue={billingSettings.data?.igst_rate || ""}
                      onBlur={(e) => handleSaveSetting("igst_rate", e.target.value)}
                      placeholder="18"
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <Switch
                      defaultChecked={billingSettings.data?.tds_enabled === "true"}
                      onCheckedChange={(v) => handleSaveSetting("tds_enabled", String(v))}
                    />
                    <Label>TDS Enabled</Label>
                  </div>
                  <div className="space-y-1.5">
                    <Label>TDS Rate (%)</Label>
                    <Input
                      defaultValue={billingSettings.data?.tds_rate || ""}
                      onBlur={(e) => handleSaveSetting("tds_rate", e.target.value)}
                      placeholder="10"
                    />
                  </div>
                </div>
              </div>
            )}
          </TabsContent>

          {/* ============ COUPONS ============ */}
          <TabsContent value="coupons" className="space-y-4">
            <CouponsManager />
          </TabsContent>

          {/* ============ PAYMENT GATEWAY MANAGER ============ */}
          <TabsContent value="cashfree" className="space-y-4">
            <div>
              <h2 className="text-xl font-bold font-display flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-indigo-500" />
                Payment Gateway Settings
              </h2>
              <p className="text-sm text-muted-foreground mt-1">
                Switch between Razorpay (primary) and Cashfree (optional). All webhook functions remain active for both gateways.
              </p>
            </div>
            <PaymentGatewayManager />
          </TabsContent>

          {/* ============ SUBSCRIPTION ANALYTICS ============ */}
          <TabsContent value="analytics" className="space-y-6">
            <div className="rounded-2xl border bg-card p-6 space-y-6 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
                <div>
                  <h2 className="text-xl font-bold font-display tracking-tight flex items-center gap-2">
                    <Activity className="h-5 w-5 text-violet-500" />
                    Subscription Analytics & Database Metrics
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Real-time metrics, revenue breakdown, and usage trends across platform modules.
                  </p>
                </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <Select value={analyticsDateRange} onValueChange={setAnalyticsDateRange}>
                      <SelectTrigger className="w-[170px] h-9 text-xs font-semibold">
                        <SelectValue placeholder="Date Range" />
                      </SelectTrigger>
                      <SelectContent>
                        {[
                          "Today",
                          "Yesterday",
                          "Last 7 Days",
                          "Last Month",
                          "Last 30 Days",
                          "Last 90 Days",
                          "Last 180 Days",
                          "This Year",
                          "Custom Range",
                          "All",
                        ].map((range) => (
                          <SelectItem key={range} value={range} className="text-xs">
                            {range}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button size="sm" variant="outline" className="h-9 text-xs gap-1.5 font-bold">
                          <Download className="h-4 w-4 text-[#1D4ED8]" /> Export Report <ChevronDown className="h-3.5 w-3.5" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48">
                        <DropdownMenuItem
                          onClick={() => {
                            const rows = [
                              ["Metric", "Category Filter", "Date Range", "Value", "Unit"],
                              ["Total Revenue", analyticsCategory, analyticsDateRange, String(overviewData?.total_revenue || 0), "INR"],
                              ["MRR", analyticsCategory, analyticsDateRange, String(overviewData?.mrr || 0), "INR"],
                              ["ARR", analyticsCategory, analyticsDateRange, String(overviewData?.arr || 0), "INR"],
                              ["Active Subscriptions", analyticsCategory, analyticsDateRange, String(overviewData?.active_subscribers || 0), "Users"],
                              ["Payment Success Rate", analyticsCategory, analyticsDateRange, String(overviewData?.payment_success_rate || 0), "%"],
                              ["Credits Used", analyticsCategory, analyticsDateRange, String(overviewData?.credits_used || 0), "Credits"],
                              ["Credits Remaining", analyticsCategory, analyticsDateRange, String(overviewData?.credits_remaining || 0), "Credits"],
                            ];
                            const csv = "\uFEFF" + rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n");
                            downloadBlob(new Blob([csv], { type: "text/csv;charset=utf-8;" }), `Learnify_Analytics_${analyticsDateRange.replace(/\s+/g, "_")}.csv`);
                            toast.success("Analytics CSV exported!");
                          }}
                        >
                          <FileText className="h-4 w-4 mr-2 text-[#1D4ED8]" /> Download CSV
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => {
                            const html = `<html><head><meta charset="utf-8"/></head><body><h2>Learnify AI Billing Analytics (${analyticsDateRange})</h2><table border="1" cellspacing="0" cellpadding="6"><tr><th>Metric</th><th>Filter</th><th>Value</th></tr><tr><td>Total Revenue</td><td>${analyticsCategory}</td><td>INR ${overviewData?.total_revenue || 0}</td></tr><tr><td>MRR</td><td>${analyticsCategory}</td><td>INR ${overviewData?.mrr || 0}</td></tr><tr><td>ARR</td><td>${analyticsCategory}</td><td>INR ${overviewData?.arr || 0}</td></tr><tr><td>Active Subscriptions</td><td>${analyticsCategory}</td><td>${overviewData?.active_subscribers || 0}</td></tr><tr><td>Payment Success Rate</td><td>${analyticsCategory}</td><td>${overviewData?.payment_success_rate || 0}%</td></tr><tr><td>Credits Used</td><td>${analyticsCategory}</td><td>${overviewData?.credits_used || 0}</td></tr></table></body></html>`;
                            downloadBlob(new Blob([html], { type: "application/vnd.ms-excel" }), `Learnify_Analytics_${analyticsDateRange.replace(/\s+/g, "_")}.xls`);
                            toast.success("Analytics Excel (.xls) exported!");
                          }}
                        >
                          <FileSpreadsheet className="h-4 w-4 mr-2 text-emerald-600" /> Download Excel (.xls)
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => {
                            const payload = {
                              generatedAt: new Date().toISOString(),
                              dateRange: analyticsDateRange,
                              category: analyticsCategory,
                              metrics: overviewData || {},
                            };
                            downloadBlob(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }), `Learnify_Analytics_${analyticsDateRange.replace(/\s+/g, "_")}.json`);
                            toast.success("Analytics JSON exported!");
                          }}
                        >
                          <FileJson className="h-4 w-4 mr-2 text-blue-600" /> Download JSON
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => window.print()}>
                          <Printer className="h-4 w-4 mr-2 text-[#FF8A45]" /> Print / Save PDF
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
              </div>

              {/* Analytics Categories Filter Bar */}
              <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
                {[
                  "All",
                  "Revenue",
                  "Subscriptions",
                  "Invoices",
                  "Payments",
                  "Refunds",
                  "Credits",
                  "AI Usage",
                  "Certificates",
                  "Courses",
                  "Interviews",
                  "Resume Usage",
                  "ATS",
                ].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setAnalyticsCategory(cat)}
                    className={cn(
                      "px-3 py-1.5 rounded-full text-xs font-semibold shrink-0 transition-all cursor-pointer",
                      analyticsCategory === cat
                        ? "bg-violet-600 text-white shadow-md"
                        : "bg-muted text-muted-foreground hover:bg-accent hover:text-foreground",
                    )}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {/* Real Metrics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-2">
                <div className="p-4 rounded-xl border bg-gradient-to-br from-[#1D4ED8]/12 to-emerald-500/5 space-y-1">
                  <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">
                    Total Revenue
                  </span>
                  <div className="text-lg font-extrabold text-[#1D4ED8] dark:text-emerald-400">
                    {inr(overviewData?.total_revenue || 0)}
                  </div>
                  <span className="text-[10px] text-emerald-600 font-semibold">
                    {analyticsDateRange} · Live DB
                  </span>
                </div>
                <div className="p-4 rounded-xl border bg-card space-y-1">
                  <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">
                    Active Subs
                  </span>
                  <div className="text-lg font-extrabold text-foreground">
                    {overviewData?.active_subscribers || 0}
                  </div>
                  <span className="text-[10px] text-blue-500 font-semibold">Active mandates</span>
                </div>
                <div className="p-4 rounded-xl border bg-card space-y-1">
                  <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">
                    MRR
                  </span>
                  <div className="text-lg font-extrabold text-foreground">
                    {inr(overviewData?.mrr || 0)}
                  </div>
                  <span className="text-[10px] text-emerald-500 font-semibold">Monthly Rec.</span>
                </div>
                <div className="p-4 rounded-xl border bg-card space-y-1">
                  <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">
                    ARR
                  </span>
                  <div className="text-lg font-extrabold text-foreground">
                    {inr(overviewData?.arr || 0)}
                  </div>
                  <span className="text-[10px] text-[#1D4ED8] font-semibold">Annual Rec.</span>
                </div>
                <div className="p-4 rounded-xl border bg-card space-y-1">
                  <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">
                    Success Rate
                  </span>
                  <div className="text-lg font-extrabold text-emerald-500">
                    {overviewData?.payment_success_rate ?? 0}%
                  </div>
                  <span className="text-[10px] text-muted-foreground">Razorpay Live</span>
                </div>
                <div className="p-4 rounded-xl border bg-card space-y-1">
                  <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">
                    Credits Used
                  </span>
                  <div className="text-lg font-extrabold text-foreground">
                    {(overviewData?.credits_used || 0).toLocaleString()}
                  </div>
                  <span className="text-[10px] text-[#FF8A45] font-semibold">AI Tokens</span>
                </div>
              </div>
            </div>
          </TabsContent>

          {/* ============ SETTINGS ============ */}
          <TabsContent value="settings" className="space-y-6">
            {billingSettings.isLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              </div>
            ) : (
              <>
                {/* Branding */}
                <div className="rounded-xl border bg-card p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold">Branding</h3>
                      <p className="text-xs text-muted-foreground">
                        Company details displayed on invoices.
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const fields = [
                          "company_name",
                          "legal_name",
                          "company_logo_url",
                          "brand_color",
                        ];
                        fields.forEach((k) => {
                          const el = document.getElementById(`setting-${k}`) as HTMLInputElement;
                          if (el) handleSaveSetting(k, el.value);
                        });
                      }}
                    >
                      <Save className="h-4 w-4 mr-1" />
                      Save All
                    </Button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label>Company Name</Label>
                      <Input
                        id="setting-company_name"
                        defaultValue={cleanSetting(billingSettings.data?.company_name)}
                        placeholder="Learnify AI"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Legal Name</Label>
                      <Input
                        id="setting-legal_name"
                        defaultValue={cleanSetting(billingSettings.data?.legal_name)}
                        placeholder="Learnify EdTech Pvt. Ltd."
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Logo URL</Label>
                      <Input
                        id="setting-company_logo_url"
                        defaultValue={cleanSetting(billingSettings.data?.company_logo_url)}
                        placeholder="/logo.png"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Brand Color</Label>
                      <Input
                        id="setting-brand_color"
                        defaultValue={cleanSetting(billingSettings.data?.brand_color, "#1D4ED8")}
                        placeholder="#1D4ED8"
                      />
                    </div>
                    <div className="flex items-center gap-3 pt-1">
                      <Switch
                        checked={cleanSetting(billingSettings.data?.show_invoice_logo, "true") !== "false"}
                        onCheckedChange={(v) => handleSaveSetting("show_invoice_logo", String(v))}
                      />
                      <Label>Show Logo on Invoices</Label>
                    </div>
                    <div className="flex items-center gap-3 pt-1">
                      <Switch
                        checked={cleanSetting(billingSettings.data?.show_invoice_company_name, "true") !== "false"}
                        onCheckedChange={(v) => handleSaveSetting("show_invoice_company_name", String(v))}
                      />
                      <Label>Show Company Name on Invoices</Label>
                    </div>
                  </div>
                </div>

                {/* Invoice Defaults */}
                <div className="rounded-xl border bg-card p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold">Invoice Defaults</h3>
                      <p className="text-xs text-muted-foreground">
                        Defaults for generated invoices.
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const fields = [
                          "invoice_prefix",
                          "invoice_footer",
                          "invoice_terms",
                          "invoice_currency",
                        ];
                        fields.forEach((k) => {
                          const el = document.getElementById(`setting-${k}`) as HTMLInputElement;
                          if (el) handleSaveSetting(k, el.value);
                        });
                      }}
                    >
                      <Save className="h-4 w-4 mr-1" />
                      Save All
                    </Button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label>Invoice Prefix</Label>
                      <Input
                        id="setting-invoice_prefix"
                        defaultValue={billingSettings.data?.invoice_prefix || ""}
                        placeholder="INV"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Currency</Label>
                      <Input
                        id="setting-invoice_currency"
                        defaultValue={billingSettings.data?.invoice_currency || ""}
                        placeholder="INR"
                      />
                    </div>
                    <div className="space-y-1.5 md:col-span-2">
                      <Label>Footer Text</Label>
                      <Input
                        id="setting-invoice_footer"
                        defaultValue={billingSettings.data?.invoice_footer || ""}
                        placeholder="Thank you for your business!"
                      />
                    </div>
                    <div className="space-y-1.5 md:col-span-2">
                      <Label>Terms & Conditions</Label>
                      <Input
                        id="setting-invoice_terms"
                        defaultValue={billingSettings.data?.invoice_terms || ""}
                        placeholder="Payment due within 30 days."
                      />
                    </div>
                  </div>
                </div>

                {/* Support */}
                <div className="rounded-xl border bg-card p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold">Support Information</h3>
                      <p className="text-xs text-muted-foreground">Contact details on invoices.</p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const fields = ["support_email", "support_phone", "support_address"];
                        fields.forEach((k) => {
                          const el = document.getElementById(`setting-${k}`) as HTMLInputElement;
                          if (el) handleSaveSetting(k, el.value);
                        });
                      }}
                    >
                      <Save className="h-4 w-4 mr-1" />
                      Save All
                    </Button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label>Support Email</Label>
                      <Input
                        id="setting-support_email"
                        defaultValue={cleanSetting(billingSettings.data?.support_email)}
                        placeholder="support.learnifyai@gmail.com"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Support Phone</Label>
                      <Input
                        id="setting-support_phone"
                        defaultValue={cleanSetting(billingSettings.data?.support_phone)}
                        placeholder="+91 1800-XXX-XXXX"
                      />
                    </div>
                    <div className="space-y-1.5 md:col-span-2">
                      <Label>Address</Label>
                      <Input
                        id="setting-support_address"
                        defaultValue={cleanSetting(billingSettings.data?.support_address)}
                        placeholder="Innovation Hub, Bangalore, Karnataka - 560102"
                      />
                    </div>
                  </div>
                </div>
              </>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </AppShell>
  );
}

function CouponsManager() {
  const { user } = useAuth();
  const isFounder = (user?.email || "").trim().toLowerCase() === "vishwajeetsrk@gmail.com";
  const qc = useQueryClient();
  const [editing, setEditing] = useState<any | null>(null);
  const [open, setOpen] = useState(false);
  const doQuery = useServerFn(getCoupons);
  const doSave = useServerFn(saveCoupon);
  const doDelete = useServerFn(deleteCoupon);

  const { data: rawCoupons = [], isLoading } = useQuery({
    queryKey: ["admin-coupons"],
    queryFn: () => doQuery({ data: undefined }),
  });

  const coupons = rawCoupons.filter(
    (c: any) => String(c.code || "").trim().toUpperCase() !== "VISH100",
  );

  const handleSave = async () => {
    const code = String(editing?.code || "").trim().toUpperCase();
    if (!code) {
      toast.error("Coupon code is required");
      return;
    }
    if (code === "VISH100") {
      toast.error("Promo code VISH100 is permanently retired.");
      return;
    }
    if (code.startsWith("STUDENT") && !isFounder) {
      toast.error(`Only vishwajeetsrk@gmail.com can manage ${code}.`);
      return;
    }
    try {
      await doSave({ data: { ...editing, code } });
      toast.success("Coupon saved");
      qc.invalidateQueries({ queryKey: ["admin-coupons"] });
      setOpen(false);
      setEditing(null);
    } catch (e: any) {
      toast.error(e?.message || "Save failed");
    }
  };

  const handleDelete = async (id: string, code?: string) => {
    if (String(code || "").toUpperCase().startsWith("STUDENT") && !isFounder) {
      toast.error(`Only vishwajeetsrk@gmail.com can delete ${code}.`);
      return;
    }
    if (!confirm("Delete this coupon?")) return;
    try {
      await doDelete({ data: { id } });
      toast.success("Coupon deleted");
      qc.invalidateQueries({ queryKey: ["admin-coupons"] });
    } catch (e: any) {
      toast.error(e?.message || "Delete failed");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h3 className="text-lg font-semibold">Coupon Codes</h3>
          <p className="text-sm text-muted-foreground">
            Manage discount coupons for subscriptions. Student promos are founder-protected (vishwajeetsrk@gmail.com).
          </p>
        </div>
        <Button
          size="sm"
          onClick={() => {
            setEditing({ code: "", description: "", discount_percent: 10, active: true });
            setOpen(true);
          }}
        >
          <Plus className="h-4 w-4 mr-1" /> New Coupon
        </Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
      ) : coupons.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-10">No subscription coupons yet.</p>
      ) : (
        <div className="rounded-xl border bg-card overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Discount</TableHead>
                <TableHead>Uses</TableHead>
                <TableHead>Valid Until</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-28">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {coupons.map((c: any) => {
                const isFounderLocked =
                  String(c.code || "").toUpperCase().startsWith("STUDENT") && !isFounder;
                return (
                  <TableRow key={c.id}>
                    <TableCell className="font-mono font-semibold">
                      <div className="flex items-center gap-1.5">
                        <span>{c.code}</span>
                        {String(c.code || "").toUpperCase().startsWith("STUDENT") && (
                          <Badge variant="outline" className="text-[9px]">Founder</Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {c.discount_percent
                        ? `${c.discount_percent}%`
                        : c.discount_amount_inr
                          ? `₹${c.discount_amount_inr}`
                          : "—"}
                    </TableCell>
                    <TableCell>
                      {c.used_count ?? 0}
                      {c.max_uses ? ` / ${c.max_uses}` : ""}
                    </TableCell>
                    <TableCell>
                      {c.valid_until ? format(new Date(c.valid_until), "MMM d, yyyy") : "Never"}
                    </TableCell>
                    <TableCell>
                      <Badge variant={c.active ? "default" : "secondary"}>
                        {c.active ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {isFounderLocked ? (
                        <span className="text-[11px] text-muted-foreground">Owner only</span>
                      ) : (
                        <div className="flex gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7 cursor-pointer"
                            onClick={() => {
                              setEditing(c);
                              setOpen(true);
                            }}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7 text-destructive cursor-pointer"
                            onClick={() => handleDelete(c.id, c.code)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Coupon Dialog */}
      {open && editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-background rounded-2xl border shadow-2xl w-full max-w-md p-6 space-y-4">
            <h3 className="text-lg font-semibold">{editing.id ? "Edit" : "New"} Coupon</h3>
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label>Code *</Label>
                <Input
                  value={editing.code || ""}
                  onChange={(e) => setEditing({ ...editing, code: e.target.value.toUpperCase() })}
                  placeholder="e.g. SAVE20"
                  className="font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Description</Label>
                <Input
                  value={editing.description || ""}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  placeholder="e.g. 20% off for new users"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Percent Off (%)</Label>
                  <Input
                    type="number"
                    value={editing.discount_percent || ""}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        discount_percent: e.target.value ? Number(e.target.value) : undefined,
                        discount_amount_inr: undefined,
                      })
                    }
                    placeholder="10"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Flat Off (₹)</Label>
                  <Input
                    type="number"
                    value={editing.discount_amount_inr || ""}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        discount_amount_inr: e.target.value ? Number(e.target.value) : undefined,
                        discount_percent: undefined,
                      })
                    }
                    placeholder="50"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Max Uses</Label>
                  <Input
                    type="number"
                    value={editing.max_uses || ""}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        max_uses: e.target.value ? Number(e.target.value) : undefined,
                      })
                    }
                    placeholder="Unlimited"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Valid Until</Label>
                  <Input
                    type="date"
                    value={editing.valid_until ? editing.valid_until.slice(0, 10) : ""}
                    onChange={(e) =>
                      setEditing({ ...editing, valid_until: e.target.value || undefined })
                    }
                  />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={editing.active ?? true}
                  onChange={(e) => setEditing({ ...editing, active: e.target.checked })}
                  className="rounded"
                />
                <Label className="text-sm">Active</Label>
              </div>
            </div>
            <div className="flex justify-between gap-2 pt-2">
              <div>
                {editing?.id && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-destructive border-destructive/30"
                    onClick={() => {
                      handleDelete(editing.id, editing.code);
                      setOpen(false);
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5 mr-1" /> Delete
                  </Button>
                )}
              </div>
              <div className="flex gap-2">
                <Button
                  variant="ghost"
                  onClick={() => {
                    setOpen(false);
                    setEditing(null);
                  }}
                >
                  Cancel
                </Button>
                <Button onClick={handleSave}>Save Coupon</Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SubscriptionActions({ sub }: { sub: any }) {
  const qc = useQueryClient();
  const doUpdate = useServerFn(adminUpdateSubscription);

  const handleAction = async (
    action: "activate" | "cancel" | "pause" | "extend",
    extendDays?: number,
  ) => {
    const label = { activate: "Activate", cancel: "Cancel", pause: "Pause", extend: "Extend" }[
      action
    ];
    if (!confirm(`${label} this subscription?`)) return;
    try {
      await doUpdate({ data: { subscriptionId: sub.id, action, extendDays } });
      toast.success(`Subscription ${action}d`);
      qc.invalidateQueries({ queryKey: ["admin-subscription-data"] });
    } catch (e: any) {
      toast.error(e?.message || "Action failed");
    }
  };

  if (sub.status === "active") {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="sm" className="h-7 px-2">
            <Settings className="h-3.5 w-3.5 mr-1" /> Manage
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-40">
          <DropdownMenuItem onClick={() => handleAction("cancel")}>
            <XCircle className="h-4 w-4 mr-2 text-destructive" /> Cancel
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => handleAction("pause")}>
            <Clock className="h-4 w-4 mr-2" /> Pause
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => handleAction("extend", 30)}>
            <CalendarPlus className="h-4 w-4 mr-2" /> Extend 30d
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  if (sub.status === "cancelled" || sub.status === "expired") {
    return (
      <Button
        variant="ghost"
        size="sm"
        className="h-7 px-2 text-emerald-600"
        onClick={() => handleAction("activate")}
      >
        <CheckCircle className="h-3.5 w-3.5 mr-1" /> Reactivate
      </Button>
    );
  }

  if (sub.status === "paused") {
    return (
      <Button
        variant="ghost"
        size="sm"
        className="h-7 px-2 text-emerald-600"
        onClick={() => handleAction("activate")}
      >
        <CheckCircle className="h-3.5 w-3.5 mr-1" /> Resume
      </Button>
    );
  }

  return <span className="text-xs text-muted-foreground">—</span>;
}
