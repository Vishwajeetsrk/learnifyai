import { useState } from "react";
import {
  FileText,
  Presentation,
  FileSpreadsheet,
  Sparkles,
  Download,
  Eye,
  ExternalLink,
  Paperclip,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { CheatSheetRenderer } from "@/components/cheat-sheet/CheatSheetGenerator";
import type { LessonResourceItem, LessonResourceKind } from "@/lib/lesson-resources.functions";
import { cn } from "@/lib/utils";

function formatFileSize(bytes?: number) {
  if (!bytes || bytes <= 0) return null;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function detectResourceKind(fileName: string, mimeType?: string): LessonResourceKind {
  const lowerName = (fileName || "").toLowerCase();
  const lowerMime = (mimeType || "").toLowerCase();
  if (lowerName.endsWith(".pdf") || lowerMime.includes("pdf")) return "pdf";
  if (
    lowerName.endsWith(".ppt") ||
    lowerName.endsWith(".pptx") ||
    lowerMime.includes("presentation") ||
    lowerMime.includes("powerpoint")
  ) {
    return "ppt";
  }
  if (
    lowerName.endsWith(".doc") ||
    lowerName.endsWith(".docx") ||
    lowerMime.includes("word") ||
    lowerMime.includes("msword")
  ) {
    return "word";
  }
  return "other";
}

function getKindMeta(kind: LessonResourceKind) {
  switch (kind) {
    case "pdf":
      return {
        label: "PDF",
        icon: FileText,
        badgeClass: "bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/25",
        iconBoxClass: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20",
      };
    case "ppt":
      return {
        label: "PPT",
        icon: Presentation,
        badgeClass: "bg-[#FF8A45]/15 text-orange-700 dark:text-orange-300 border-[#FF8A45]/35",
        iconBoxClass: "bg-[#FF8A45]/12 text-[#FF8A45] border-[#FF8A45]/30",
      };
    case "word":
      return {
        label: "WORD",
        icon: FileSpreadsheet,
        badgeClass: "bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/25",
        iconBoxClass: "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20",
      };
    case "cheatsheet":
      return {
        label: "CHEATSHEET",
        icon: Sparkles,
        badgeClass: "bg-[#347A3D]/15 text-[#245F30] dark:text-emerald-300 border-[#347A3D]/30",
        iconBoxClass: "bg-[#347A3D]/12 text-[#347A3D] border-[#347A3D]/25",
      };
    default:
      return {
        label: "FILE",
        icon: Paperclip,
        badgeClass: "bg-muted text-muted-foreground border-border",
        iconBoxClass: "bg-muted text-foreground border-border",
      };
  }
}

function buildEmbedUrl(url: string, kind: LessonResourceKind, engine: "office" | "google") {
  if (kind === "pdf") {
    return engine === "google"
      ? `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(url)}`
      : `${url}#view=FitH`;
  }
  if (kind === "ppt" || kind === "word") {
    return engine === "office"
      ? `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(url)}`
      : `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(url)}`;
  }
  return url;
}

export function LessonResourcesPanel({
  resources,
  loading = false,
}: {
  resources: LessonResourceItem[];
  loading?: boolean;
}) {
  const [previewItem, setPreviewItem] = useState<LessonResourceItem | null>(null);
  const [viewerEngine, setViewerEngine] = useState<"office" | "google">("office");

  if (loading) {
    return (
      <div className="rounded-xl border border-border/60 bg-muted/20 p-4 space-y-2 animate-pulse">
        <div className="h-4 w-44 rounded bg-muted" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="h-16 rounded-xl bg-muted/70" />
          <div className="h-16 rounded-xl bg-muted/70" />
        </div>
      </div>
    );
  }

  if (!resources || resources.length === 0) return null;

  return (
    <div className="rounded-2xl border border-[#DDE8DC] dark:border-border/70 bg-[#FFFCF8] dark:bg-muted/20 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-lg bg-[#347A3D]/12 text-[#347A3D] grid place-items-center border border-[#347A3D]/25">
            <Paperclip className="h-3.5 w-3.5" />
          </div>
          <div>
            <h4 className="font-display font-bold text-xs sm:text-sm text-foreground">
              Lesson Resources &amp; Study Material
            </h4>
            <p className="text-[11px] text-muted-foreground">
              Preview PDF, PPT slides, Word docs &amp; interactive CheatSheets
            </p>
          </div>
        </div>
        <Badge
          variant="outline"
          className="text-[10px] font-bold border-[#347A3D]/30 text-[#245F30] dark:text-emerald-300 bg-[#347A3D]/8"
        >
          {resources.length} {resources.length === 1 ? "Attachment" : "Attachments"}
        </Badge>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {resources.map((res) => {
          const meta = getKindMeta(res.kind);
          const Icon = meta.icon;
          const sizeLabel = formatFileSize(res.fileSizeBytes);

          return (
            <div
              key={res.id}
              className="group rounded-xl border border-[#DDE8DC] dark:border-border/60 bg-card p-3 flex items-center justify-between gap-3 hover:border-[#347A3D]/50 transition-all shadow-2xs"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={cn(
                    "h-10 w-10 rounded-xl border flex items-center justify-center shrink-0",
                    meta.iconBoxClass,
                  )}
                >
                  <Icon className="h-4.5 w-4.5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span
                      className={cn(
                        "text-[9px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded border",
                        meta.badgeClass,
                      )}
                    >
                      {meta.label}
                    </span>
                    {sizeLabel && (
                      <span className="text-[10px] text-muted-foreground font-mono">
                        {sizeLabel}
                      </span>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm font-semibold text-foreground truncate mt-0.5">
                    {res.title}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setViewerEngine("office");
                    setPreviewItem(res);
                  }}
                  className="min-h-[38px] px-2.5 text-xs font-semibold border-[#347A3D]/35 text-[#245F30] dark:text-emerald-300 hover:bg-[#347A3D]/10 gap-1 cursor-pointer"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Preview</span>
                </Button>
                {res.fileUrl && (
                  <a
                    href={res.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    download={res.fileName || true}
                    aria-label={`Download ${res.title}`}
                    className="inline-flex items-center justify-center h-[38px] w-[38px] rounded-lg border border-border bg-background hover:bg-muted text-foreground transition-colors"
                  >
                    <Download className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Interactive Preview Dialog */}
      <Dialog open={!!previewItem} onOpenChange={(o) => !o && setPreviewItem(null)}>
        <DialogContent className="max-w-5xl w-[95vw] max-h-[90dvh] flex flex-col p-0 overflow-hidden">
          {previewItem && (
            <>
              <DialogHeader className="px-4 sm:px-6 py-3.5 border-b border-border/60 shrink-0 bg-muted/20">
                <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
                  <div className="min-w-0">
                    <DialogTitle className="text-sm sm:text-base font-display font-bold truncate">
                      {previewItem.title}
                    </DialogTitle>
                    <DialogDescription className="text-xs">
                      {previewItem.kind === "cheatsheet"
                        ? "Interactive Learnify AI Study CheatSheet"
                        : `${getKindMeta(previewItem.kind).label} Resource Preview`}
                    </DialogDescription>
                  </div>
                  {previewItem.fileUrl && (
                    <div className="flex flex-wrap items-center gap-2">
                      {(previewItem.kind === "ppt" ||
                        previewItem.kind === "word" ||
                        previewItem.kind === "pdf") && (
                        <div className="inline-flex rounded-lg border border-border p-0.5 bg-background text-[11px]">
                          <button
                            type="button"
                            onClick={() => setViewerEngine("office")}
                            className={cn(
                              "px-2 py-1 rounded-md font-medium cursor-pointer",
                              viewerEngine === "office"
                                ? "bg-[#347A3D] text-white"
                                : "text-muted-foreground",
                            )}
                          >
                            {previewItem.kind === "pdf" ? "Native PDF" : "Office Viewer"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setViewerEngine("google")}
                            className={cn(
                              "px-2 py-1 rounded-md font-medium cursor-pointer",
                              viewerEngine === "google"
                                ? "bg-[#347A3D] text-white"
                                : "text-muted-foreground",
                            )}
                          >
                            Google Viewer
                          </button>
                        </div>
                      )}
                      <a
                        href={previewItem.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#347A3D] text-white text-xs font-semibold hover:bg-[#245F30]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" /> Open / Download
                      </a>
                    </div>
                  )}
                </div>
              </DialogHeader>

              <div className="flex-1 min-h-0 overflow-y-auto bg-muted/10 p-3 sm:p-5">
                {previewItem.kind === "cheatsheet" && previewItem.cheatSheet ? (
                  <CheatSheetRenderer
                    data={previewItem.cheatSheet}
                    rawJson={JSON.stringify(previewItem.cheatSheet, null, 2)}
                  />
                ) : previewItem.fileUrl ? (
                  <div className="w-full h-[65dvh] rounded-xl border border-border overflow-hidden bg-white">
                    <iframe
                      src={buildEmbedUrl(previewItem.fileUrl, previewItem.kind, viewerEngine)}
                      title={previewItem.title}
                      className="w-full h-full border-0"
                    />
                  </div>
                ) : (
                  <div className="p-8 text-center text-sm text-muted-foreground">
                    Resource preview unavailable.
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
