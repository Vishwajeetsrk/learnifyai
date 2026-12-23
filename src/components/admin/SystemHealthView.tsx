import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  Activity,
  Server,
  Database,
  Globe,
  HardDrive,
  Cpu,
  RefreshCw,
  Loader2,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  CreditCard,
  Mail,
  Calendar,
  Share2,
  ShieldAlert,
  Wrench,
  Sparkles,
  FileText,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getSystemHealth, getQueueStatus, type SystemDiagnosticIssue } from "@/lib/system-health.functions";
import { cn } from "@/lib/utils";

function StatusBadge({ status }: { status: string }) {
  const norm = String(status || "unknown").toUpperCase();
  if (norm === "HEALTHY" || norm === "CONNECTED")
    return (
      <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800 text-[10px]">
        <CheckCircle2 className="h-3 w-3 mr-1" /> {norm}
      </Badge>
    );
  if (norm === "ERROR" || norm === "UNREACHABLE" || norm === "FAILING" || norm === "EXPIRED")
    return (
      <Badge className="bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300 border-red-200 dark:border-red-800 text-[10px]">
        <XCircle className="h-3 w-3 mr-1" /> {norm}
      </Badge>
    );
  if (norm === "NOT_CONFIGURED" || norm === "DEGRADED" || norm === "MISCONFIGURED")
    return (
      <Badge className="bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300 border-amber-200 dark:border-amber-800 text-[10px]">
        <AlertTriangle className="h-3 w-3 mr-1" /> {norm.replace("_", " ")}
      </Badge>
    );
  return (
    <Badge variant="outline" className="text-[10px]">
      <AlertTriangle className="h-3 w-3 mr-1" /> {norm}
    </Badge>
  );
}

const SERVICE_CONFIG = [
  { key: "supabase", label: "Supabase DB", icon: Database, color: "text-blue-600" },
  { key: "database", label: "DB Pool", icon: Server, color: "text-blue-600" },
  { key: "auth", label: "Auth Provider", icon: Cpu, color: "text-indigo-600" },
  { key: "storage", label: "File Storage", icon: HardDrive, color: "text-amber-600" },
  { key: "Groq", label: "Groq AI", icon: Globe, color: "text-blue-600" },
  { key: "Gemini", label: "Gemini AI", icon: Globe, color: "text-blue-600" },
  { key: "OpenRouter", label: "OpenRouter AI", icon: Globe, color: "text-indigo-600" },
  { key: "razorpay", label: "Razorpay Billing", icon: CreditCard, color: "text-blue-600" },
  { key: "email", label: "Email (Resend)", icon: Mail, color: "text-sky-600" },
  { key: "google_calendar", label: "Google Calendar", icon: Calendar, color: "text-indigo-600" },
  { key: "linkedin", label: "LinkedIn OAuth", icon: Share2, color: "text-sky-600" },
  { key: "redis", label: "Redis Rate Limit", icon: Server, color: "text-cyan-600" },
  { key: "cron", label: "Scheduled Jobs", icon: Clock, color: "text-slate-600" },
];

export function SystemHealthView() {
  const healthFn = useServerFn(getSystemHealth);
  const queueFn = useServerFn(getQueueStatus);
  const [severityFilter, setSeverityFilter] = useState<string>("ALL");

  const {
    data: health,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ["system-health"],
    queryFn: () => healthFn({}),
    refetchInterval: 60000,
  });

  const { data: queue } = useQuery({
    queryKey: ["system-queue"],
    queryFn: () => queueFn({}),
    refetchInterval: 30000,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const fixCenter = health?.fixCenter || { counts: { critical: 0, high: 0, medium: 0, low: 0 }, issues: [] };
  const issues: SystemDiagnosticIssue[] = fixCenter.issues || [];
  const filteredIssues =
    severityFilter === "ALL" ? issues : issues.filter((i) => i.severity === severityFilter);

  const hasCritical = fixCenter.counts.critical > 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div
            className={cn(
              "p-2.5 rounded-xl border",
              hasCritical
                ? "bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800"
                : "bg-primary/10 border-primary/20",
            )}
          >
            <Activity className={cn("h-5 w-5", hasCritical ? "text-red-600" : "text-primary")} />
          </div>
          <div>
            <h3 className="font-bold text-lg">System Health Center &amp; Fix Center</h3>
            <p className="text-xs text-muted-foreground">
              Live integration pings, gateway verification, and actionable operational diagnostics.
            </p>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={() => refetch()} className="h-9">
          <RefreshCw className="h-3.5 w-3.5 mr-1.5" /> Run Live Diagnostics
        </Button>
      </div>

      {/* What Needs Attention? (Fix Center Summary Cards) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {(
          [
            { key: "CRITICAL", label: "Critical", count: fixCenter.counts.critical, color: "text-red-600 bg-red-500/10 border-red-500/30" },
            { key: "HIGH", label: "High", count: fixCenter.counts.high, color: "text-orange-600 bg-orange-500/10 border-orange-500/30" },
            { key: "MEDIUM", label: "Medium", count: fixCenter.counts.medium, color: "text-amber-600 bg-amber-500/10 border-amber-500/30" },
            { key: "LOW", label: "Low", count: fixCenter.counts.low, color: "text-blue-600 bg-blue-500/10 border-blue-500/30" },
          ] as const
        ).map((c) => (
          <button
            key={c.key}
            onClick={() => setSeverityFilter((prev) => (prev === c.key ? "ALL" : c.key))}
            className={cn(
              "p-3.5 rounded-xl border text-left transition cursor-pointer",
              c.color,
              severityFilter === c.key ? "ring-2 ring-primary" : "",
            )}
          >
            <div className="text-[10px] font-bold uppercase tracking-wider">{c.label}</div>
            <div className="text-2xl font-black mt-1">{c.count}</div>
          </button>
        ))}
      </div>

      {/* Service Health Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        {SERVICE_CONFIG.map((svc) => {
          const svcHealth = health?.[svc.key];
          const Icon = svc.icon;
          const displayState = svcHealth?.state || svcHealth?.status || "UNKNOWN";
          return (
            <Card key={svc.key} className="p-4 rounded-xl border shadow-sm space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Icon className={`h-4 w-4 shrink-0 ${svc.color}`} />
                  <span className="text-xs font-bold truncate">{svc.label}</span>
                </div>
                <StatusBadge status={displayState} />
              </div>
              {svcHealth?.latency !== undefined && svcHealth.latency !== null && (
                <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                  <Clock className="h-3 w-3" />
                  <span>{svcHealth.latency}ms latency</span>
                </div>
              )}
              {svcHealth?.mode && (
                <Badge variant="outline" className="text-[10px]">
                  Mode: {svcHealth.mode} {svcHealth.webhookSecretConfigured ? "· Webhook HMAC OK" : "· Fallback HMAC"}
                </Badge>
              )}
              {(svcHealth?.note || svcHealth?.message) && (
                <p className="text-[11px] text-muted-foreground leading-snug">
                  {svcHealth.note || svcHealth.message}
                </p>
              )}
              {svcHealth?.error && (
                <p className="text-[11px] text-red-500 line-clamp-2" title={svcHealth.error}>
                  {svcHealth.error}
                </p>
              )}
            </Card>
          );
        })}
      </div>

      {/* Fix Center Issue Queue */}
      <Card className="p-5 rounded-xl border shadow-sm space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h4 className="text-sm font-bold flex items-center gap-2">
            <Wrench className="h-4 w-4 text-primary" /> Fix Center — Actionable Issues ({filteredIssues.length})
          </h4>
          {severityFilter !== "ALL" && (
            <Button size="sm" variant="ghost" onClick={() => setSeverityFilter("ALL")}>
              Show All
            </Button>
          )}
        </div>
        {filteredIssues.length === 0 ? (
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs font-medium text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" /> No active issues matching filter.
          </div>
        ) : (
          <div className="space-y-3">
            {filteredIssues.map((issue) => (
              <div key={issue.id} className="p-4 rounded-xl border bg-muted/20 space-y-2">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <Badge
                      className={cn(
                        "text-[10px] font-bold",
                        issue.severity === "CRITICAL"
                          ? "bg-red-600 text-white"
                          : issue.severity === "HIGH"
                            ? "bg-orange-600 text-white"
                            : issue.severity === "MEDIUM"
                              ? "bg-amber-500 text-white"
                              : "bg-blue-600 text-white",
                      )}
                    >
                      {issue.severity}
                    </Badge>
                    <span className="font-bold text-xs text-foreground">{issue.title}</span>
                  </div>
                  <Badge variant="outline" className="text-[10px]">
                    {issue.category}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  <strong>What:</strong> {issue.whatIsWrong} <strong>Impact:</strong> {issue.whyItMatters}
                </p>
                <p className="text-xs text-primary font-medium">
                  <strong>Fix:</strong> {issue.howToFix} ({issue.affectedUsers})
                </p>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* AI Skills & Export vs Live API Capabilities Registry */}
      <div className="grid md:grid-cols-2 gap-4">
        <Card className="p-4 rounded-xl border shadow-sm space-y-3">
          <h4 className="text-xs font-bold flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" /> AI Skills Registry
          </h4>
          <div className="space-y-2">
            {(health?.skillsRegistry || []).map((sk: any) => (
              <div key={sk.id} className="flex items-center justify-between p-2.5 rounded-lg bg-muted/40 text-xs">
                <div>
                  <div className="font-bold">{sk.name}</div>
                  <div className="text-[10px] text-muted-foreground">v{sk.version} · Model: {sk.model}</div>
                </div>
                <StatusBadge status={sk.status} />
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-4 rounded-xl border shadow-sm space-y-3">
          <h4 className="text-xs font-bold flex items-center gap-2">
            <FileText className="h-4 w-4 text-primary" /> Export vs Live Connector Classification
          </h4>
          <div className="space-y-2">
            {(health?.exportConnectors || []).map((ex: any) => (
              <div key={ex.id} className="p-2.5 rounded-lg bg-muted/40 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold">{ex.name}</span>
                  <Badge variant="outline" className="text-[10px]">
                    {ex.liveApi ? "Live API" : ex.type}
                  </Badge>
                </div>
                <p className="text-[10px] text-muted-foreground">{ex.note}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {queue && (
        <Card className="p-4 rounded-xl border shadow-sm">
          <h4 className="text-xs font-bold mb-3 flex items-center gap-2">
            <Activity className="h-3.5 w-3.5 text-primary" /> Queue Status
          </h4>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-lg bg-muted/50">
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                Pending Emails
              </p>
              <p
                className={`text-lg font-bold mt-1 ${queue.pendingEmails > 100 ? "text-amber-600" : "text-foreground"}`}
              >
                {queue.pendingEmails}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-muted/50">
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                Failed (24h)
              </p>
              <p
                className={`text-lg font-bold mt-1 ${queue.failedEmails24h > 0 ? "text-red-600" : "text-emerald-600"}`}
              >
                {queue.failedEmails24h}
              </p>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
