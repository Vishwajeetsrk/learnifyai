import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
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
  Film,
  Check,
  X,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  getSystemHealth,
  getQueueStatus,
  autoBackfillMissingUsernames,
  saveAdminLinkedInConfig,
  saveAdminRedisConfig,
  type SystemDiagnosticIssue,
} from "@/lib/system-health.functions";
import {
  getAdminStorageHealthOverview,
  reviewCreatorStorageRequest,
  saveVideoPlatformPolicy,
  testCloudflareR2Connection,
  type CreatorStorageRequest,
  type VideoUploadDiagnostic,
} from "@/lib/creator-storage.functions";
import {
  adminListCreatorDrives,
  adminSaveCreatorDriveOAuthConfig,
  adminSetCreatorDriveAccess,
  type CreatorDriveRegistryEntry,
} from "@/lib/creator-drive.functions";
import {
  getAdminFeatureTelemetryAndWaitlist,
  type FeatureTelemetryMetric,
  type MobileWaitlistEntry,
} from "@/lib/mobile-waitlist.functions";
import {
  getAdminContactMessages,
  updateContactMessageStatus,
  type ContactMessageRecord,
} from "@/lib/feedback.functions";
import { Input } from "@/components/ui/input";
import { formatBytesCompact } from "@/lib/video-upload-pipeline";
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
  const qc = useQueryClient();
  const healthFn = useServerFn(getSystemHealth);
  const queueFn = useServerFn(getQueueStatus);
  const storageOverviewFn = useServerFn(getAdminStorageHealthOverview);
  const reviewRequestFn = useServerFn(reviewCreatorStorageRequest);
  const savePolicyFn = useServerFn(saveVideoPlatformPolicy);
  const testR2Fn = useServerFn(testCloudflareR2Connection);
  const [severityFilter, setSeverityFilter] = useState<string>("ALL");
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [testingR2, setTestingR2] = useState(false);
  const [r2TestResult, setR2TestResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [savingPolicy, setSavingPolicy] = useState(false);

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

  const { data: storageOverview } = useQuery({
    queryKey: ["admin-storage-health"],
    queryFn: () => storageOverviewFn({}),
    refetchInterval: 30000,
  });

  const listDrivesFn = useServerFn(adminListCreatorDrives);
  const setDriveAccessFn = useServerFn(adminSetCreatorDriveAccess);
  const saveDriveOAuthFn = useServerFn(adminSaveCreatorDriveOAuthConfig);
  const telemetryWaitlistFn = useServerFn(getAdminFeatureTelemetryAndWaitlist);
  const contactInboxFn = useServerFn(getAdminContactMessages);
  const updateContactFn = useServerFn(updateContactMessageStatus);
  const backfillUsernamesFn = useServerFn(autoBackfillMissingUsernames);
  const saveLinkedInFn = useServerFn(saveAdminLinkedInConfig);
  const saveRedisFn = useServerFn(saveAdminRedisConfig);

  const [fixingIssueId, setFixingIssueId] = useState<string | null>(null);
  const [showLinkedInSetup, setShowLinkedInSetup] = useState(false);
  const [linkedInClientId, setLinkedInClientId] = useState("");
  const [linkedInClientSecret, setLinkedInClientSecret] = useState("");
  const [showRedisSetup, setShowRedisSetup] = useState(false);
  const [redisUrl, setRedisUrl] = useState("");
  const [redisToken, setRedisToken] = useState("");
  const [driveActingId, setDriveActingId] = useState<string | null>(null);
  const [showDriveOAuthForm, setShowDriveOAuthForm] = useState(false);
  const [driveClientId, setDriveClientId] = useState("");
  const [driveClientSecret, setDriveClientSecret] = useState("");
  const [driveRedirectUri, setDriveRedirectUri] = useState("");
  const [savingDriveOAuth, setSavingDriveOAuth] = useState(false);
  const { data: driveOverview } = useQuery({
    queryKey: ["admin-creator-drives"],
    queryFn: () => listDrivesFn({}),
    refetchInterval: 30000,
  });
  const { data: telemetryData } = useQuery({
    queryKey: ["admin-feature-telemetry-waitlist"],
    queryFn: () => telemetryWaitlistFn({}),
    refetchInterval: 60000,
  });
  const { data: contactInbox = [] } = useQuery({
    queryKey: ["admin-contact-inbox"],
    queryFn: () => contactInboxFn({}),
    refetchInterval: 30000,
  });

  async function handleSaveDriveOAuth() {
    setSavingDriveOAuth(true);
    try {
      await saveDriveOAuthFn({
        data: {
          clientId: driveClientId.trim() || undefined,
          clientSecret: driveClientSecret.trim() || undefined,
          redirectUri: driveRedirectUri.trim(),
        },
      });
      toast.success("Google Drive OAuth settings updated! Creators can now connect.");
      setDriveClientSecret("");
      setShowDriveOAuthForm(false);
      qc.invalidateQueries({ queryKey: ["admin-creator-drives"] });
    } catch (e: any) {
      toast.error(e?.message || "Failed to save Google Drive OAuth config");
    } finally {
      setSavingDriveOAuth(false);
    }
  }

  async function handleDriveAccessAction(
    entry: CreatorDriveRegistryEntry,
    action: "approve" | "suspend" | "revoke",
  ) {
    setDriveActingId(entry.userId);
    try {
      await setDriveAccessFn({ data: { targetUserId: entry.userId, action } });
      toast.success(
        action === "approve"
          ? `Restored Google Drive access for ${entry.creatorName}`
          : action === "suspend"
            ? `Suspended Google Drive sync for ${entry.creatorName}`
            : `Revoked Google Drive tokens for ${entry.creatorName}`,
      );
      qc.invalidateQueries({ queryKey: ["admin-creator-drives"] });
    } catch (e: any) {
      toast.error(e?.message || "Failed to update creator Drive permission");
    } finally {
      setDriveActingId(null);
    }
  }

  async function handleReviewRequest(req: CreatorStorageRequest, decision: "approved" | "declined") {
    setReviewingId(req.id);
    try {
      await reviewRequestFn({
        data: {
          requestId: req.id,
          decision,
          approvedMb: decision === "approved" ? req.requestedMb : undefined,
        },
      });
      toast.success(
        decision === "approved"
          ? `Approved ${req.creatorName} for ${(req.requestedMb / 1024).toFixed(1)} GB quota`
          : `Declined storage request from ${req.creatorName}`,
      );
      qc.invalidateQueries({ queryKey: ["admin-storage-health"] });
      qc.invalidateQueries({ queryKey: ["system-health"] });
    } catch (e: any) {
      toast.error(e?.message || "Failed to update request");
    } finally {
      setReviewingId(null);
    }
  }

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

                {/* 1-Click Fix Center Resolution Actions */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {issue.id === "dq-missing-usernames" && (
                    <Button
                      size="sm"
                      disabled={fixingIssueId === issue.id}
                      onClick={async () => {
                        setFixingIssueId(issue.id);
                        try {
                          const res = await backfillUsernamesFn({});
                          toast.success(
                            `Auto-backfilled ${res.updatedCount} unique public usernames!`,
                          );
                          qc.invalidateQueries({ queryKey: ["system-health"] });
                          qc.invalidateQueries({ queryKey: ["admin", "users"] });
                        } catch (e: any) {
                          toast.error(e?.message || "Failed to backfill usernames");
                        } finally {
                          setFixingIssueId(null);
                        }
                      }}
                      className="h-8 text-xs bg-[#1D4ED8] hover:bg-[#1E40AF] text-white cursor-pointer"
                    >
                      {fixingIssueId === issue.id ? (
                        <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                      ) : (
                        <Wrench className="h-3.5 w-3.5 mr-1.5" />
                      )}
                      Auto-Backfill All Usernames ({issue.count})
                    </Button>
                  )}

                  {issue.id === "linkedin-not-configured" && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setShowLinkedInSetup((v) => !v)}
                      className="h-8 text-xs cursor-pointer"
                    >
                      <Share2 className="h-3.5 w-3.5 mr-1.5 text-[#1D4ED8]" />
                      {showLinkedInSetup ? "Hide LinkedIn Setup" : "Configure LinkedIn OAuth"}
                    </Button>
                  )}

                  {issue.id === "redis-unreachable" && (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setShowRedisSetup((v) => !v)}
                        className="h-8 text-xs cursor-pointer"
                      >
                        <Server className="h-3.5 w-3.5 mr-1.5 text-[#1D4ED8]" />
                        {showRedisSetup ? "Hide Redis Config" : "Update Upstash Redis"}
                      </Button>
                      <Button
                        size="sm"
                        disabled={fixingIssueId === "redis-in-memory"}
                        onClick={async () => {
                          setFixingIssueId("redis-in-memory");
                          try {
                            await saveRedisFn({ data: { mode: "in_memory" } });
                            toast.success("Switched explicitly to Built-In In-Memory Rate Limiter");
                            qc.invalidateQueries({ queryKey: ["system-health"] });
                          } catch (e: any) {
                            toast.error(e?.message || "Failed to update rate-limit mode");
                          } finally {
                            setFixingIssueId(null);
                          }
                        }}
                        className="h-8 text-xs bg-[#1D4ED8] hover:bg-[#1E40AF] text-white cursor-pointer"
                      >
                        {fixingIssueId === "redis-in-memory" ? (
                          <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                        ) : (
                          <Check className="h-3.5 w-3.5 mr-1.5" />
                        )}
                        Use Built-In In-Memory Limiter
                      </Button>
                    </>
                  )}
                </div>

                {issue.id === "linkedin-not-configured" && showLinkedInSetup && (
                  <div className="mt-2 rounded-xl border bg-background p-3.5 space-y-3 text-xs">
                    <div className="text-[11px] text-muted-foreground space-y-1">
                      <p>
                        Register a LinkedIn Developer App with products{" "}
                        <span className="font-mono font-semibold text-foreground">
                          Sign In with LinkedIn using OpenID Connect
                        </span>{" "}
                        &amp;{" "}
                        <span className="font-mono font-semibold text-foreground">
                          Share on LinkedIn
                        </span>{" "}
                        and add Authorized Redirect URL:
                      </p>
                      <code className="block px-2 py-1 rounded bg-muted font-mono text-[11px] select-all">
                        https://www.learnifyai.in/api/auth/linkedin/callback
                      </code>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-2.5">
                      <Input
                        placeholder="LinkedIn Client ID"
                        value={linkedInClientId}
                        onChange={(e) => setLinkedInClientId(e.target.value)}
                        className="h-8 text-xs"
                      />
                      <Input
                        type="password"
                        placeholder="LinkedIn Client Secret"
                        value={linkedInClientSecret}
                        onChange={(e) => setLinkedInClientSecret(e.target.value)}
                        className="h-8 text-xs"
                      />
                    </div>
                    <Button
                      size="sm"
                      disabled={fixingIssueId === "save-linkedin"}
                      onClick={async () => {
                        if (!linkedInClientId.trim() || !linkedInClientSecret.trim()) {
                          return toast.error("Enter both LinkedIn Client ID & Client Secret");
                        }
                        setFixingIssueId("save-linkedin");
                        try {
                          await saveLinkedInFn({
                            data: {
                              clientId: linkedInClientId.trim(),
                              clientSecret: linkedInClientSecret.trim(),
                            },
                          });
                          toast.success("LinkedIn OAuth credentials saved!");
                          setLinkedInClientSecret("");
                          setShowLinkedInSetup(false);
                          qc.invalidateQueries({ queryKey: ["system-health"] });
                        } catch (e: any) {
                          toast.error(e?.message || "Failed to save LinkedIn OAuth");
                        } finally {
                          setFixingIssueId(null);
                        }
                      }}
                      className="h-8 text-xs cursor-pointer"
                    >
                      Save LinkedIn OAuth
                    </Button>
                  </div>
                )}

                {issue.id === "redis-unreachable" && showRedisSetup && (
                  <div className="mt-2 rounded-xl border bg-background p-3.5 space-y-3 text-xs">
                    <p className="text-[11px] text-muted-foreground">
                      Paste your Upstash Redis REST URL &amp; Token (we verify with live{" "}
                      <span className="font-mono">/ping</span> before saving).
                    </p>
                    <div className="grid sm:grid-cols-2 gap-2.5">
                      <Input
                        placeholder="https://xxxx.upstash.io"
                        value={redisUrl}
                        onChange={(e) => setRedisUrl(e.target.value)}
                        className="h-8 text-xs font-mono"
                      />
                      <Input
                        type="password"
                        placeholder="Upstash REST Token"
                        value={redisToken}
                        onChange={(e) => setRedisToken(e.target.value)}
                        className="h-8 text-xs font-mono"
                      />
                    </div>
                    <Button
                      size="sm"
                      disabled={fixingIssueId === "save-redis"}
                      onClick={async () => {
                        setFixingIssueId("save-redis");
                        try {
                          await saveRedisFn({
                            data: {
                              mode: "upstash",
                              url: redisUrl.trim(),
                              token: redisToken.trim(),
                            },
                          });
                          toast.success("Upstash Redis verified & connected!");
                          setRedisToken("");
                          setShowRedisSetup(false);
                          qc.invalidateQueries({ queryKey: ["system-health"] });
                        } catch (e: any) {
                          toast.error(e?.message || "Redis connection test failed");
                        } finally {
                          setFixingIssueId(null);
                        }
                      }}
                      className="h-8 text-xs cursor-pointer"
                    >
                      Test &amp; Save Redis Config
                    </Button>
                  </div>
                )}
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

      {/* Video & Storage Scale Center: Buckets, Creator Space Applications & Live Failure Diagnostics */}
      {storageOverview && (
        <Card className="p-5 rounded-xl border shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-bold flex items-center gap-2">
                <Film className="h-4 w-4 text-primary" /> Video &amp; Storage Scale Center
              </h4>
              <p className="text-xs text-muted-foreground">
                Monitor active storage caps, review creator quota requests, and inspect exact upload failure causes.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant="outline"
                className={cn(
                  "text-[11px]",
                  storageOverview.r2Enabled
                    ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
                    : "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30",
                )}
              >
                {storageOverview.r2Enabled
                  ? "Cloudflare R2 Active · 5 GB/file · 0 Egress"
                  : "Supabase Storage Mode · Add R2 env vars for 10 GB Free + 5 GB/file"}
              </Badge>
              <Button
                size="sm"
                variant="outline"
                className="h-8 text-xs"
                disabled={testingR2}
                onClick={async () => {
                  setTestingR2(true);
                  try {
                    const res = await testR2Fn({});
                    setR2TestResult({ ok: res.ok, message: res.message });
                    if (res.ok) toast.success(res.message);
                    else toast.error(res.message);
                  } catch (e: any) {
                    toast.error(e?.message || "R2 check failed");
                  } finally {
                    setTestingR2(false);
                  }
                }}
              >
                {testingR2 ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : <RefreshCw className="h-3.5 w-3.5 mr-1" />}
                Test R2 Connection
              </Button>
            </div>
          </div>

          {/* Cloudflare R2 Environment Checklist & Admin Video Policy */}
          {storageOverview.r2EnvStatus && (
            <div className="rounded-xl border bg-muted/20 p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold">Cloudflare R2 Environment Variables (Vercel / Server .env)</span>
                {r2TestResult && (
                  <span className={cn("text-[11px] font-medium", r2TestResult.ok ? "text-emerald-600" : "text-red-500")}>
                    {r2TestResult.message}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {Object.entries(storageOverview.r2EnvStatus).map(([k, present]) => (
                  <Badge
                    key={k}
                    variant="outline"
                    className={cn(
                      "font-mono text-[10px]",
                      present
                        ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
                        : "bg-muted text-muted-foreground",
                    )}
                  >
                    {present ? "✓" : "○"} {k}
                  </Badge>
                ))}
              </div>
              {storageOverview.policy && (
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t text-xs">
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={storageOverview.policy.allowGoogleDriveLinks}
                        disabled={savingPolicy}
                        onChange={async (e) => {
                          setSavingPolicy(true);
                          try {
                            await savePolicyFn({
                              data: {
                                ...storageOverview.policy!,
                                allowGoogleDriveLinks: e.target.checked,
                              },
                            });
                            toast.success("Video policy updated");
                            qc.invalidateQueries({ queryKey: ["admin-storage-health"] });
                          } finally {
                            setSavingPolicy(false);
                          }
                        }}
                      />
                      <span>Allow Google Drive Videos (/preview)</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={storageOverview.policy.allowYoutubeLinks}
                        disabled={savingPolicy}
                        onChange={async (e) => {
                          setSavingPolicy(true);
                          try {
                            await savePolicyFn({
                              data: {
                                ...storageOverview.policy!,
                                allowYoutubeLinks: e.target.checked,
                              },
                            });
                            toast.success("Video policy updated");
                            qc.invalidateQueries({ queryKey: ["admin-storage-health"] });
                          } finally {
                            setSavingPolicy(false);
                          }
                        }}
                      />
                      <span>Allow Unlisted YouTube</span>
                    </label>
                  </div>
                  <span className="text-[11px] text-muted-foreground">
                    Google Drive links play with adaptive 360p/720p/1080p quality & speed controls automatically.
                  </span>
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {storageOverview.buckets.map((b) => (
              <div key={b.id} className="rounded-xl border bg-muted/30 p-3 text-xs space-y-1">
                <div className="flex items-center justify-between font-bold">
                  <span className="font-mono">{b.name}</span>
                  <Badge variant="secondary" className="text-[10px]">
                    {b.public ? "Public" : "Private"}
                  </Badge>
                </div>
                <div className="text-muted-foreground">
                  Max Object:{" "}
                  <strong className="text-foreground">
                    {b.fileSizeLimitBytes ? formatBytesCompact(b.fileSizeLimitBytes) : "Plan Default (50 MB Free)"}
                  </strong>
                </div>
              </div>
            ))}
          </div>

          {/* Pending & Recent Creator Storage Requests */}
          <div className="space-y-2.5">
            <h5 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Creator Storage Requests ({storageOverview.requests.length})
            </h5>
            {storageOverview.requests.length === 0 ? (
              <p className="text-xs text-muted-foreground">No creator storage upgrade requests yet.</p>
            ) : (
              <div className="space-y-2">
                {storageOverview.requests.slice(0, 10).map((req) => (
                  <div
                    key={req.id}
                    className="rounded-xl border bg-background p-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-0.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold">{req.creatorName}</span>
                        <span className="text-muted-foreground font-mono">{req.creatorEmail}</span>
                        <Badge
                          variant={
                            req.status === "approved"
                              ? "default"
                              : req.status === "declined"
                                ? "destructive"
                                : "secondary"
                          }
                          className="text-[10px] uppercase"
                        >
                          {req.status}
                        </Badge>
                      </div>
                      <p className="text-muted-foreground">
                        Used {formatBytesCompact(req.usedBytes)} / {req.currentQuotaMb} MB → Requests{" "}
                        <strong className="text-foreground">{(req.requestedMb / 1024).toFixed(1)} GB</strong> · &ldquo;{req.reason}&rdquo;
                      </p>
                    </div>
                    {req.status === "pending" && (
                      <div className="flex items-center gap-2 shrink-0">
                        <Button
                          size="sm"
                          className="h-8 text-xs bg-[#1D4ED8] hover:bg-[#1E40AF] text-white"
                          disabled={reviewingId === req.id}
                          onClick={() => handleReviewRequest(req, "approved")}
                        >
                          <Check className="h-3.5 w-3.5 mr-1" /> Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 text-xs text-destructive"
                          disabled={reviewingId === req.id}
                          onClick={() => handleReviewRequest(req, "declined")}
                        >
                          <X className="h-3.5 w-3.5 mr-1" /> Decline
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Live Upload Failure & Telemetry Feed */}
          <div className="space-y-2.5">
            <h5 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Recent Video Upload Telemetry ({storageOverview.diagnostics.length})
            </h5>
            {storageOverview.diagnostics.length === 0 ? (
              <p className="text-xs text-muted-foreground">No video upload telemetry recorded yet.</p>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {storageOverview.diagnostics.slice(0, 15).map((log: VideoUploadDiagnostic) => (
                  <div
                    key={log.id}
                    className={cn(
                      "rounded-xl border p-3 text-xs space-y-1",
                      log.status === "failed"
                        ? "border-red-500/30 bg-red-500/5"
                        : "border-emerald-500/20 bg-emerald-500/5",
                    )}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Badge
                          variant={log.status === "failed" ? "destructive" : "default"}
                          className="text-[10px] uppercase"
                        >
                          {log.status === "failed" ? log.errorCode || "FAILED" : log.backend.toUpperCase()}
                        </Badge>
                        <span className="font-semibold truncate max-w-[240px]">{log.fileName}</span>
                        <span className="text-muted-foreground font-mono">
                          ({formatBytesCompact(log.originalBytes)}
                          {log.uploadedBytes > 0 && log.uploadedBytes !== log.originalBytes
                            ? ` → ${formatBytesCompact(log.uploadedBytes)}`
                            : ""}
                          )
                        </span>
                      </div>
                      <span className="text-[10px] text-muted-foreground font-mono">
                        {log.userEmail} · {new Date(log.timestamp).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-muted-foreground">{log.message}</p>
                    {log.howToFix && (
                      <p className="text-primary font-medium">Fix: {log.howToFix}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>
      )}

      {/* Creator & Coach Google Drive Access Control */}
      {driveOverview && (
        <Card className="p-4 sm:p-5 rounded-xl border shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-bold flex items-center gap-2">
                <Share2 className="h-4 w-4 text-[#1D4ED8]" /> Creator &amp; Coach Google Drive Access Control
              </h4>
              <p className="text-xs text-muted-foreground mt-0.5">
                Approve, suspend, or revoke isolated Creator/Coach Google Drive accounts. Creators only ever access their own <code className="font-mono">drive.file</code> course folders.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Badge
                variant={driveOverview.configured ? "default" : "secondary"}
                className="text-[10px]"
              >
                {driveOverview.configured ? "OAuth Configured" : "OAuth Keys Missing"}
              </Badge>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-7 text-[11px]"
                onClick={() => {
                  setDriveRedirectUri((driveOverview as any).pinnedRedirectUri || (driveOverview as any).activeRedirectUri || "");
                  setShowDriveOAuthForm((v) => !v);
                }}
              >
                <Wrench className="h-3 w-3 mr-1" />
                {showDriveOAuthForm ? "Close Setup" : "OAuth Setup & Redirect Fix"}
              </Button>
            </div>
          </div>

          {/* Exact Redirect URI to whitelist + Inline OAuth Override */}
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-foreground">
                Active Callback URI (register in Google Cloud Console → Authorized redirect URIs):
              </span>
              {(driveOverview as any).maskedClientId && (
                <span className="font-mono text-[10px] text-muted-foreground">
                  Client ID: {(driveOverview as any).maskedClientId}
                </span>
              )}
            </div>
            <div className="flex items-center justify-between gap-2 rounded-lg border bg-background px-2.5 py-1.5 font-mono text-[11px]">
              <span className="truncate">
                {(driveOverview as any).activeRedirectUri || "https://www.learnifyai.in/api/google-drive/callback"}
              </span>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="h-6 px-2 text-[10px]"
                onClick={async () => {
                  const uri = (driveOverview as any).activeRedirectUri || "https://www.learnifyai.in/api/google-drive/callback";
                  await navigator.clipboard?.writeText(uri);
                  toast.success("Copied callback URI");
                }}
              >
                Copy URI
              </Button>
            </div>

            {showDriveOAuthForm && (
              <div className="pt-2 border-t border-amber-500/20 grid gap-2.5 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold">Google OAuth Client ID (optional override)</label>
                  <Input
                    value={driveClientId}
                    onChange={(e) => setDriveClientId(e.target.value)}
                    placeholder="123456-abc.apps.googleusercontent.com"
                    className="h-8 text-xs font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold">Google OAuth Client Secret</label>
                  <Input
                    type="password"
                    value={driveClientSecret}
                    onChange={(e) => setDriveClientSecret(e.target.value)}
                    placeholder={(driveOverview as any).hasCustomSecret ? "•••••••• (saved)" : "GOCSPX-..."}
                    className="h-8 text-xs font-mono"
                  />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <label className="text-[11px] font-semibold">Pinned Redirect URI (recommended: https://www.learnifyai.in/api/google-drive/callback)</label>
                  <Input
                    value={driveRedirectUri}
                    onChange={(e) => setDriveRedirectUri(e.target.value)}
                    placeholder="https://www.learnifyai.in/api/google-drive/callback"
                    className="h-8 text-xs font-mono"
                  />
                </div>
                <div className="sm:col-span-2 flex justify-end gap-2">
                  <Button
                    type="button"
                    size="sm"
                    disabled={savingDriveOAuth}
                    onClick={handleSaveDriveOAuth}
                    className="h-8 text-xs bg-[#1D4ED8] hover:bg-[#1E40AF] text-white"
                  >
                    {savingDriveOAuth ? <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" /> : null}
                    Save Drive OAuth Config
                  </Button>
                </div>
              </div>
            )}
          </div>

          {driveOverview.entries.length === 0 ? (
            <p className="text-xs text-muted-foreground py-2">
              No Creators or Coaches have linked a Google Drive vault yet.
            </p>
          ) : (
            <div className="space-y-2">
              {driveOverview.entries.map((entry: CreatorDriveRegistryEntry) => (
                <div
                  key={entry.userId}
                  className="rounded-xl border border-border/60 bg-muted/20 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                      <span>{entry.creatorName || entry.creatorEmail || entry.userId.slice(0, 8)}</span>
                      <Badge variant="outline" className="text-[10px] uppercase">
                        {entry.role}
                      </Badge>
                      {entry.suspended ? (
                        <Badge variant="destructive" className="text-[10px]">
                          Suspended
                        </Badge>
                      ) : entry.connected ? (
                        <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 text-[10px]">
                          Connected · {entry.googleEmail}
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-[10px]">
                          Disconnected
                        </Badge>
                      )}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      Course Folders Synced: <strong>{entry.folderCount}</strong> · Account: {entry.creatorEmail || "N/A"}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {entry.suspended ? (
                      <Button
                        size="sm"
                        className="h-8 text-xs bg-[#1D4ED8] hover:bg-[#1E40AF] text-white"
                        disabled={driveActingId === entry.userId}
                        onClick={() => handleDriveAccessAction(entry, "approve")}
                      >
                        <Check className="h-3.5 w-3.5 mr-1" /> Approve / Restore
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 text-xs"
                        disabled={driveActingId === entry.userId}
                        onClick={() => handleDriveAccessAction(entry, "suspend")}
                      >
                        Suspend Sync
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 text-xs text-destructive hover:text-destructive"
                      disabled={driveActingId === entry.userId}
                      onClick={() => handleDriveAccessAction(entry, "revoke")}
                    >
                      <X className="h-3.5 w-3.5 mr-1" /> Revoke Tokens
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Real Feature Usage Telemetry & Mobile App Waitlist */}
      {telemetryData && (
        <Card className="p-4 sm:p-5 rounded-xl border shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-bold flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#1D4ED8]" /> Live Feature Usage Telemetry &amp; Mobile App Waitlist
              </h4>
              <p className="text-xs text-muted-foreground mt-0.5">
                See which platform tools students actually use most to decide feature priorities &amp; mobile launch readiness.
                Waitlist alerts go straight to <code className="font-mono">{telemetryData.adminInbox}</code>.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-[10px]">
                {telemetryData.totalUsers} Registered Users
              </Badge>
              <Badge className="bg-[#1D4ED8]/12 text-[#1D4ED8] border-[#1D4ED8]/30 text-[10px]">
                {telemetryData.totalWaitlist} Waitlist Signups
              </Badge>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Ranked Feature Usage */}
            <div className="lg:col-span-7 space-y-2">
              <h5 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Most Used Features (Live DB Counts)
              </h5>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {telemetryData.featureRankings.map((item: FeatureTelemetryMetric, idx: number) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-border/60 bg-muted/20 p-3 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-bold text-[#1D4ED8]">#{idx + 1}</span>
                        <span className="text-xs font-semibold truncate">{item.label}</span>
                      </div>
                      <p className="text-[10px] text-muted-foreground truncate mt-0.5">{item.detail}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-sm font-black">{item.count.toLocaleString()}</div>
                      <div className="text-[9px] uppercase text-muted-foreground">{item.category}</div>
                    </div>
                  </div>
                ))}
              </div>
              {telemetryData.customTags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {telemetryData.customTags.map((t) => (
                    <Badge key={t.tag} variant="outline" className="text-[10px]">
                      {t.tag}: {t.count}
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            {/* Mobile App Notify Me Waitlist */}
            <div className="lg:col-span-5 space-y-2">
              <h5 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Mobile App Waitlist ({telemetryData.waitlist.length})
              </h5>
              {telemetryData.waitlist.length === 0 ? (
                <div className="rounded-xl border border-dashed p-4 text-xs text-muted-foreground">
                  No waitlist signups yet. Emails submitted via the Mobile App Banner (&ldquo;Notify Me&rdquo;) are saved here and emailed to {telemetryData.adminInbox}.
                </div>
              ) : (
                <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                  {telemetryData.waitlist.map((entry: MobileWaitlistEntry) => (
                    <div
                      key={entry.email}
                      className="rounded-lg border bg-background px-3 py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold truncate">{entry.email}</div>
                        <div className="text-[10px] text-muted-foreground">
                          {entry.platformInterest || "Android & iOS"} · {new Date(entry.joinedAt).toLocaleDateString()}
                        </div>
                      </div>
                      <Badge variant="outline" className="text-[9px] shrink-0">
                        {entry.source}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </Card>
      )}

      {/* Contact & Support Messages Inbox */}
      <Card className="p-5 rounded-xl border shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-bold flex items-center gap-2">
              <Mail className="h-4 w-4 text-[#1D4ED8]" /> Contact &amp; Support Inbox ({contactInbox.length})
            </h4>
            <p className="text-xs text-muted-foreground">
              Every inquiry submitted from <span className="font-mono">/contact</span> is saved here and emailed to{" "}
              <span className="font-medium text-foreground">vishwajeetsrk@gmail.com</span>.
            </p>
          </div>
          <Badge variant="outline" className="text-[10px]">
            {contactInbox.filter((m: ContactMessageRecord) => m.status === "unread").length} Unread
          </Badge>
        </div>
        {contactInbox.length === 0 ? (
          <div className="rounded-xl border border-dashed p-4 text-xs text-muted-foreground text-center">
            No contact inquiries yet. Messages from the Contact page appear here immediately.
          </div>
        ) : (
          <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
            {contactInbox.map((msg: ContactMessageRecord) => (
              <div
                key={msg.id}
                className="rounded-xl border bg-background p-3.5 space-y-2 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-foreground">{msg.name}</span>
                    <span className="text-muted-foreground font-mono text-[11px]">{msg.email}</span>
                    <Badge
                      variant={msg.status === "unread" ? "default" : "secondary"}
                      className="text-[10px] capitalize"
                    >
                      {msg.status}
                    </Badge>
                  </div>
                  <span className="text-[10px] text-muted-foreground">
                    {new Date(msg.created_at).toLocaleString()}
                  </span>
                </div>
                <div className="font-semibold text-foreground/90">{msg.subject}</div>
                <p className="text-muted-foreground whitespace-pre-wrap leading-relaxed">{msg.message}</p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Button asChild size="sm" variant="outline" className="h-7 text-[11px]">
                    <a
                      href={`mailto:${msg.email}?subject=${encodeURIComponent(`Re: ${msg.subject}`)}`}
                      onClick={() => {
                        updateContactFn({ data: { id: msg.id, status: "replied" } }).then(() =>
                          qc.invalidateQueries({ queryKey: ["admin-contact-inbox"] }),
                        );
                      }}
                    >
                      Reply via Email
                    </a>
                  </Button>
                  {msg.status !== "resolved" && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 text-[11px] text-emerald-600 cursor-pointer"
                      onClick={async () => {
                        await updateContactFn({ data: { id: msg.id, status: "resolved" } });
                        qc.invalidateQueries({ queryKey: ["admin-contact-inbox"] });
                        toast.success("Marked resolved");
                      }}
                    >
                      <Check className="h-3 w-3 mr-1" /> Resolve
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 text-[11px] text-destructive cursor-pointer ml-auto"
                    onClick={async () => {
                      await updateContactFn({ data: { id: msg.id, status: "delete" } });
                      qc.invalidateQueries({ queryKey: ["admin-contact-inbox"] });
                      toast.success("Message removed");
                    }}
                  >
                    <X className="h-3 w-3 mr-1" /> Delete
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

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
