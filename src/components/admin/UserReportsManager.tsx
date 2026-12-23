import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  Flag,
  CheckCircle2,
  XCircle,
  Trash2,
  Maximize2,
  Clock,
  Star,
  MessageSquare,
  User,
  Globe,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  getExplainerReports,
  updateReportStatus,
  deleteExplainerReport,
  ExplainerReport,
} from "@/lib/reportsStore";
import {
  getAdminFeedbackList,
  moderateFeedbackSubmission,
  type FeedbackRecord,
} from "@/lib/feedback.functions";

export default function UserReportsManager() {
  const qc = useQueryClient();
  const [activeSubTab, setActiveSubTab] = useState<"feedback" | "explainer">("feedback");
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "approved" | "rejected">("all");
  const [reports, setReports] = useState<ExplainerReport[]>([]);
  const [selectedScreenshot, setSelectedScreenshot] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const fetchFeedback = useServerFn(getAdminFeedbackList);
  const doModerate = useServerFn(moderateFeedbackSubmission);

  const { data: feedbackItems = [], isLoading: feedbackLoading } = useQuery({
    queryKey: ["admin-feedback-list"],
    queryFn: () => fetchFeedback(),
  });

  const refreshReports = () => {
    setReports(getExplainerReports());
  };

  useEffect(() => {
    refreshReports();
    window.addEventListener("learnify_reports_changed", refreshReports);
    return () => window.removeEventListener("learnify_reports_changed", refreshReports);
  }, []);

  const handleModerate = async (
    id: string,
    action: "approve" | "reject" | "pending" | "delete",
  ) => {
    if (action === "delete" && !window.confirm("Delete this feedback entry permanently?")) {
      return;
    }
    setBusyId(id);
    try {
      await doModerate({ data: { id, action } });
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["admin-feedback-list"] }),
        qc.invalidateQueries({ queryKey: ["approved-public-feedback"] }),
        qc.invalidateQueries({ queryKey: ["platform-stats"] }),
      ]);
      toast.success(
        action === "approve"
          ? "Approved! Now automatically visible on the live website."
          : action === "reject"
          ? "Feedback rejected and hidden from public view."
          : action === "pending"
          ? "Moved back to pending review."
          : "Feedback deleted.",
      );
    } catch (err: any) {
      toast.error(err?.message || "Moderation action failed");
    } finally {
      setBusyId(null);
    }
  };

  const handleStatusChange = (id: string, status: "pending" | "resolved" | "dismissed") => {
    updateReportStatus(id, status);
    toast.success(`Report marked as ${status}`);
  };

  const handleDelete = (id: string) => {
    if (confirm("Delete this report?")) {
      deleteExplainerReport(id);
      toast.success("Report deleted");
    }
  };

  const filteredFeedback = feedbackItems.filter((item: FeedbackRecord) =>
    statusFilter === "all" ? true : item.status === statusFilter,
  );
  const pendingCount = feedbackItems.filter((f: FeedbackRecord) => f.status === "pending").length;
  const approvedCount = feedbackItems.filter((f: FeedbackRecord) => f.status === "approved").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-border/40 pb-5">
        <div>
          <h2 className="text-xl font-bold font-display text-foreground flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-primary" />
            User Feedback Approvals &amp; Bug Reports
          </h2>
          <p className="text-xs text-muted-foreground mt-1">
            Approve user feedback &amp; reviews to automatically publish them on the live Pricing &amp; Landing pages, or triage player bug reports.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            size="sm"
            variant={activeSubTab === "feedback" ? "default" : "outline"}
            onClick={() => setActiveSubTab("feedback")}
            className="text-xs gap-1.5 cursor-pointer"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            Feedback Queue ({feedbackItems.length})
            {pendingCount > 0 && (
              <span className="ml-1 px-1.5 py-0.2 rounded-full bg-amber-500 text-white text-[10px] font-bold">
                {pendingCount} pending
              </span>
            )}
          </Button>
          <Button
            size="sm"
            variant={activeSubTab === "explainer" ? "default" : "outline"}
            onClick={() => setActiveSubTab("explainer")}
            className="text-xs gap-1.5 cursor-pointer"
          >
            <Flag className="h-3.5 w-3.5" />
            Video Reports ({reports.length})
          </Button>
        </div>
      </div>

      {activeSubTab === "feedback" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 flex-wrap">
              {(["all", "pending", "approved", "rejected"] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1 rounded-full text-xs font-medium capitalize transition-colors cursor-pointer ${
                    statusFilter === st
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
            <div className="text-xs text-muted-foreground flex items-center gap-1.5">
              <Globe className="h-3.5 w-3.5 text-emerald-500" />
              <span>{approvedCount} Approved &amp; Live on Website</span>
            </div>
          </div>

          {feedbackLoading ? (
            <div className="py-12 text-center text-xs text-muted-foreground">
              Loading user feedback submissions...
            </div>
          ) : filteredFeedback.length === 0 ? (
            <div className="text-center py-16 border border-dashed rounded-2xl bg-card/30">
              <MessageSquare className="h-10 w-10 text-muted-foreground mx-auto mb-3 opacity-40" />
              <h3 className="font-semibold text-base text-foreground">No feedback in this view</h3>
              <p className="text-xs text-muted-foreground mt-1">
                User suggestions, reviews, and screenshots submitted via the Feedback modal appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredFeedback.map((item: FeedbackRecord) => (
                <div
                  key={item.id}
                  className="p-5 rounded-2xl border border-border/80 bg-card/60 hover:border-border transition-all flex flex-col lg:flex-row gap-5 items-start justify-between shadow-sm"
                >
                  <div className="space-y-2.5 flex-1 min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      {item.user_avatar ? (
                        <img
                          src={item.user_avatar}
                          alt={item.user_name}
                          className="h-8 w-8 rounded-full object-cover border border-primary/20"
                        />
                      ) : (
                        <div className="h-8 w-8 rounded-full bg-primary/10 border border-primary/20 text-primary flex items-center justify-center">
                          <User className="h-4 w-4" />
                        </div>
                      )}
                      <div>
                        <div className="text-sm font-semibold text-foreground leading-none">
                          {item.user_name || "Learner"}
                        </div>
                        <div className="text-[11px] text-muted-foreground mt-0.5">
                          {item.user_role || "Learner"}
                          {item.user_email ? ` · ${item.user_email}` : ""}
                        </div>
                      </div>

                      <Badge
                        variant={
                          item.status === "approved"
                            ? "default"
                            : item.status === "rejected"
                            ? "destructive"
                            : "secondary"
                        }
                        className="text-[10px] capitalize font-mono ml-auto sm:ml-2"
                      >
                        {item.status === "approved" ? "Approved · Live" : item.status}
                      </Badge>

                      <Badge variant="outline" className="text-[10px] capitalize">
                        {item.category.replace("_", " ")}
                      </Badge>

                      {item.rating != null && (
                        <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-amber-500">
                          {Array.from({ length: item.rating }).map((_, idx) => (
                            <Star key={idx} className="h-3 w-3 fill-amber-400 text-amber-400" />
                          ))}
                        </span>
                      )}

                      <span className="text-[11px] text-muted-foreground flex items-center gap-1 font-mono">
                        <Clock className="h-3 w-3" />
                        {new Date(item.created_at).toLocaleString("en-IN", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </span>
                    </div>

                    <div>
                      <h4 className="font-bold text-sm text-foreground">{item.subject}</h4>
                      <p className="text-xs text-muted-foreground mt-1 bg-background/50 p-3 rounded-lg border border-border/60 whitespace-pre-wrap leading-relaxed">
                        {item.message}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {item.status !== "approved" && (
                        <Button
                          size="sm"
                          disabled={busyId === item.id}
                          onClick={() => handleModerate(item.id, "approve")}
                          className="h-7 text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          <span>Approve &amp; Publish</span>
                        </Button>
                      )}
                      {item.status === "approved" && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busyId === item.id}
                          onClick={() => handleModerate(item.id, "pending")}
                          className="h-7 text-xs gap-1 cursor-pointer"
                        >
                          <RotateCcw className="h-3 w-3" />
                          <span>Unpublish</span>
                        </Button>
                      )}
                      {item.status !== "rejected" && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busyId === item.id}
                          onClick={() => handleModerate(item.id, "reject")}
                          className="h-7 text-xs gap-1 cursor-pointer"
                        >
                          <XCircle className="h-3 w-3" />
                          <span>Reject</span>
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={busyId === item.id}
                        onClick={() => handleModerate(item.id, "delete")}
                        className="h-7 text-xs text-rose-400 hover:text-rose-300 cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>

                  {item.screenshot_url && (
                    <div className="shrink-0 space-y-1">
                      <span className="text-[10px] font-mono font-bold text-muted-foreground uppercase block">
                        Attached Screenshot:
                      </span>
                      <div
                        onClick={() => setSelectedScreenshot(item.screenshot_url!)}
                        className="relative w-48 h-28 rounded-xl overflow-hidden border border-border bg-black group cursor-pointer shadow-md hover:border-primary/50 transition-all"
                        title="Click to view full screenshot"
                      >
                        <img
                          src={item.screenshot_url}
                          alt="User feedback screenshot"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        />
                        <div className="absolute inset-0 bg-black/30 group-hover:bg-black/10 flex items-center justify-center transition-colors">
                          <div className="p-1.5 rounded-md bg-black/60 text-white">
                            <Maximize2 className="h-3.5 w-3.5" />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      ) : reports.length === 0 ? (
        <div className="text-center py-16 border border-dashed rounded-2xl bg-card/30">
          <Flag className="h-10 w-10 text-muted-foreground mx-auto mb-3 opacity-40" />
          <h3 className="font-semibold text-base text-foreground">No video reports logged</h3>
          <p className="text-xs text-muted-foreground mt-1">
            When users click &quot;Report&quot; on the video player, reports with player screenshots appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {reports.map((report) => (
            <div
              key={report.id}
              className="p-5 rounded-2xl border border-border/80 bg-card/60 hover:border-border transition-all flex flex-col lg:flex-row gap-5 items-start justify-between shadow-sm"
            >
              <div className="space-y-2.5 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge
                    variant={
                      report.status === "resolved"
                        ? "default"
                        : report.status === "dismissed"
                        ? "outline"
                        : "destructive"
                    }
                    className="text-[10px] capitalize font-mono"
                  >
                    {report.status}
                  </Badge>

                  <span className="text-xs font-semibold text-rose-400 bg-rose-500/10 border border-rose-500/20 px-2 py-0.5 rounded">
                    {report.reason}
                  </span>

                  <span className="text-xs text-muted-foreground flex items-center gap-1 font-mono">
                    <Clock className="h-3 w-3" /> {report.createdAt}
                  </span>
                </div>

                <div>
                  <h4 className="font-bold text-sm text-foreground">
                    Topic: {report.topicTitle} &middot;{" "}
                    <span className="text-sky-400 font-normal">
                      {report.chapterTitle} ({report.videoTimestamp})
                    </span>
                  </h4>
                  {report.comment && (
                    <p className="text-xs text-muted-foreground mt-1 bg-background/50 p-2.5 rounded-lg border border-border/60">
                      &ldquo;{report.comment}&rdquo;
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 pt-1">
                  {report.status !== "resolved" && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleStatusChange(report.id, "resolved")}
                      className="h-7 text-xs gap-1 border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/10"
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      <span>Resolve</span>
                    </Button>
                  )}
                  {report.status !== "dismissed" && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleStatusChange(report.id, "dismissed")}
                      className="h-7 text-xs gap-1"
                    >
                      <XCircle className="h-3 w-3" />
                      <span>Dismiss</span>
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleDelete(report.id)}
                    className="h-7 text-xs text-rose-400 hover:text-rose-300"
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </div>

              {report.screenshotUrl && (
                <div className="shrink-0 space-y-1">
                  <span className="text-[10px] font-mono font-bold text-muted-foreground uppercase block">
                    Attached Player Screenshot:
                  </span>
                  <div
                    onClick={() => setSelectedScreenshot(report.screenshotUrl!)}
                    className="relative w-48 h-28 rounded-xl overflow-hidden border border-border bg-black group cursor-pointer shadow-md hover:border-sky-500/50 transition-all"
                    title="Click to view full screenshot"
                  >
                    <img
                      src={report.screenshotUrl}
                      alt="Player screenshot at report time"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                    <div className="absolute inset-0 bg-black/30 group-hover:bg-black/10 flex items-center justify-center transition-colors">
                      <div className="p-1.5 rounded-md bg-black/60 text-white">
                        <Maximize2 className="h-3.5 w-3.5" />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Full Resolution Screenshot Modal */}
      <Dialog open={Boolean(selectedScreenshot)} onOpenChange={() => setSelectedScreenshot(null)}>
        <DialogContent className="max-w-4xl p-2 bg-black border-slate-800">
          <DialogHeader className="p-2">
            <DialogTitle className="text-sm font-mono text-slate-300 flex items-center gap-2">
              <Maximize2 className="h-4 w-4 text-sky-400" />
              Submitted Screenshot Preview
            </DialogTitle>
          </DialogHeader>
          {selectedScreenshot && (
            <div className="relative rounded-lg overflow-hidden border border-white/10 max-h-[75vh] flex items-center justify-center">
              <img
                src={selectedScreenshot}
                alt="Full resolution screenshot"
                className="w-full h-auto max-h-[75vh] object-contain"
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
