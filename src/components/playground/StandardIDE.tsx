import { useState, useCallback, useRef } from "react";
import { CodeEditor } from "./CodeEditor";
import { OutputConsole, EmptyOutput } from "./OutputConsole";
import { LanguageSelector } from "./LanguageSelector";
import { Button } from "@/components/ui/button";
import {
  FileCode,
  Plus,
  Trash2,
  Play,
  Loader2,
  Save,
  ZoomIn,
  ZoomOut,
  X,
  Copy,
  FolderOpen,
  Terminal,
  Code2,
  LayoutGrid,
  Columns2,
  Rows2,
  PanelLeftClose,
  PanelLeftOpen,
  GripVertical,
  Pencil,
  Upload,
  Download,
  Check,
} from "lucide-react";
import { cn } from "@/lib/utils";
import * as ResizablePrimitive from "react-resizable-panels";
import { DraggableWidgetGrid, type WidgetItem } from "@/components/ui/draggable-widget-grid";
import { CopiedIcon } from "@/components/ui/animated-state-icons";
import {
  detectLanguageFromFilename,
  rewriteFilenameExtension,
} from "@/lib/playground/file-language";
import { toast } from "sonner";

interface File {
  id: string;
  name: string;
  path: string;
  content: string;
  language: string;
}

export function StandardIDE({
  files,
  activeFileId,
  setActiveFileId,
  onAddFile,
  onDeleteFile,
  onUpdateFile,
  onDuplicateFile,
  onRenameFile,
  onUploadFile,
  onReorderFiles,
  language,
  setLanguage,
  run,
  running,
  output,
  timeMs,
  saving,
  onSaveProject,
  isMobile = false,
}: {
  files: File[];
  activeFileId: string | null;
  setActiveFileId: (id: string) => void;
  onAddFile: () => void;
  onDeleteFile: (id: string) => void;
  onUpdateFile: (id: string, content: string) => void;
  onDuplicateFile?: (file: File) => void;
  onRenameFile?: (id: string, nextName: string, nextLanguage?: string) => void;
  onUploadFile?: (file: { name: string; content: string; language: string }) => void;
  onReorderFiles?: (nextFiles: File[]) => void;
  language: string;
  setLanguage: (l: string) => void;
  run: (code: string) => void;
  running: boolean;
  output: { stdout: string; stderr: string; code: number } | null;
  timeMs?: number;
  saving: boolean;
  onSaveProject: () => void;
  isMobile?: boolean;
}) {
  const [fontSize, setFontSize] = useState(14);
  const [openTabs, setOpenTabs] = useState<string[]>([]);
  const [contextMenu, setContextMenu] = useState<{
    fileId: string;
    x: number;
    y: number;
  } | null>(null);
  const [renamingFileId, setRenamingFileId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const [outputTab, setOutputTab] = useState<"output" | "terminal">("output");
  const [showExplorer, setShowExplorer] = useState(true);
  const [layoutMode, setLayoutMode] = useState<"standard" | "bottom" | "grid">("standard");
  const [draggedFileId, setDraggedFileId] = useState<string | null>(null);
  const [copiedOutput, setCopiedOutput] = useState(false);
  const [gridWidgets, setGridWidgets] = useState<WidgetItem[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem("learnify_ide_widget_layout");
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length === 3) return parsed;
        }
      } catch {}
    }
    return [
      { id: "explorer", size: "sm", label: "File Explorer" },
      { id: "editor", size: "lg", label: "Code Editor" },
      { id: "output", size: "wide", label: "Output Console" },
    ];
  });

  const activeFile = files.find((f) => f.id === activeFileId) || files[0];

  // Open file in tab and auto-detect language from filename
  const openInTab = useCallback(
    (fileId: string) => {
      setActiveFileId(fileId);
      const target = files.find((f) => f.id === fileId);
      if (target) {
        const detected = detectLanguageFromFilename(target.name);
        if (detected && detected !== "plaintext") {
          setLanguage(detected);
        } else if (target.language && target.language !== "plaintext") {
          setLanguage(target.language);
        }
      }
      setOpenTabs((prev) => {
        if (prev.includes(fileId)) return prev;
        return [...prev, fileId];
      });
    },
    [files, setActiveFileId, setLanguage],
  );

  const startFileRename = useCallback(
    (file: File) => {
      setRenamingFileId(file.id);
      setRenameValue(file.name);
      closeContextMenu();
    },
    [],
  );

  const commitFileRename = useCallback(() => {
    if (!renamingFileId) return;
    const trimmed = renameValue.trim();
    if (!trimmed) {
      setRenamingFileId(null);
      return;
    }
    const detected = detectLanguageFromFilename(trimmed);
    const nextLang = detected && detected !== "plaintext" ? detected : language;
    if (onRenameFile) {
      onRenameFile(renamingFileId, trimmed, nextLang);
    }
    if (detected && detected !== "plaintext") {
      setLanguage(detected);
    }
    setRenamingFileId(null);
  }, [renamingFileId, renameValue, language, onRenameFile, setLanguage]);

  const handleLanguageChange = useCallback(
    (nextLang: string) => {
      setLanguage(nextLang);
      if (activeFile && onRenameFile) {
        const currentDetected = detectLanguageFromFilename(activeFile.name);
        const isGeneric =
          !currentDetected ||
          currentDetected === "plaintext" ||
          activeFile.name.startsWith("main.") ||
          activeFile.name.startsWith("untitled.");
        if (isGeneric && currentDetected !== nextLang) {
          const renamed = rewriteFilenameExtension(activeFile.name, nextLang);
          onRenameFile(activeFile.id, renamed, nextLang);
          toast.success(`Synced ${activeFile.name} → ${renamed} (${nextLang})`);
        }
      }
    },
    [activeFile, onRenameFile, setLanguage],
  );

  const handleUploadLocalFile = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const f = e.target.files?.[0];
      e.target.value = "";
      if (!f) return;
      if (f.size > 1024 * 1024) {
        toast.error("Code file must be under 1 MB");
        return;
      }
      const content = await f.text();
      const detected = detectLanguageFromFilename(f.name) || language;
      if (onUploadFile) {
        onUploadFile({ name: f.name, content, language: detected });
      }
      if (detected !== "plaintext") {
        setLanguage(detected);
      }
      toast.success(`Imported ${f.name} (${detected})`);
    },
    [language, onUploadFile, setLanguage],
  );

  const handleDownloadActiveFile = useCallback(() => {
    if (!activeFile) return;
    const blob = new Blob([activeFile.content || ""], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = activeFile.name || "code.txt";
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Downloaded ${activeFile.name}`);
  }, [activeFile]);

  // Close tab
  const closeTab = useCallback(
    (fileId: string) => {
      setOpenTabs((prev) => {
        const next = prev.filter((id) => id !== fileId);
        // If closing active file, switch to adjacent tab
        if (fileId === activeFileId && next.length > 0) {
          const closedIndex = prev.indexOf(fileId);
          const newIndex = Math.min(closedIndex, next.length - 1);
          setActiveFileId(next[newIndex]);
        }
        return next;
      });
    },
    [activeFileId, setActiveFileId],
  );

  // Context menu for file operations
  const handleContextMenu = useCallback((e: React.MouseEvent, fileId: string) => {
    e.preventDefault();
    setContextMenu({ fileId, x: e.clientX, y: e.clientY });
  }, []);

  // Close context menu
  const closeContextMenu = useCallback(() => {
    setContextMenu(null);
  }, []);

  // Handle duplicate file
  const handleDuplicateFile = useCallback(
    (fileId: string) => {
      const file = files.find((f) => f.id === fileId);
      if (file) {
        if (onDuplicateFile) {
          onDuplicateFile(file);
        } else {
          onAddFile();
        }
      }
      closeContextMenu();
    },
    [files, onDuplicateFile, onAddFile, closeContextMenu],
  );

  const handleDropFileOn = (targetId: string) => {
    if (!draggedFileId || draggedFileId === targetId || !onReorderFiles) return;
    const fromIdx = files.findIndex((f) => f.id === draggedFileId);
    const toIdx = files.findIndex((f) => f.id === targetId);
    if (fromIdx < 0 || toIdx < 0) return;
    const next = [...files];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    onReorderFiles(next);
    setDraggedFileId(null);
  };

  // Get file icon based on extension
  const getFileIcon = (fileName: string) => {
    const ext = fileName.split(".").pop()?.toLowerCase();
    switch (ext) {
      case "js":
      case "jsx":
      case "ts":
      case "tsx":
        return <Code2 className="h-4 w-4 text-yellow-500" />;
      case "html":
      case "htm":
        return <FileCode className="h-4 w-4 text-orange-500" />;
      case "css":
      case "scss":
      case "less":
        return <FileCode className="h-4 w-4 text-blue-500" />;
      case "json":
        return <FileCode className="h-4 w-4 text-green-500" />;
      case "md":
      case "txt":
        return <FileCode className="h-4 w-4 text-gray-500" />;
      default:
        return <FileCode className="h-4 w-4 text-muted-foreground" />;
    }
  };

  // Run all files (concatenated)
  const runAll = useCallback(() => {
    const allCode = files.map((f) => f.content || "").join("\n");
    run(allCode);
  }, [files, run]);

  return (
    <div className="h-full flex flex-col bg-background">
      {/* Toolbar */}
      <div className="flex items-center gap-2 p-2 border-b bg-card flex-wrap">
        <Button
          onClick={onSaveProject}
          disabled={saving}
          size="sm"
          variant="outline"
          className="cursor-pointer"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
          ) : (
            <Save className="h-4 w-4 mr-1.5 text-[#1D4ED8]" />
          )}
          Save
        </Button>

        <Button onClick={onAddFile} size="sm" variant="outline" className="cursor-pointer">
          <Plus className="h-4 w-4 mr-1 text-[#1D4ED8]" />
          New File
        </Button>

        <input
          ref={uploadInputRef}
          type="file"
          className="hidden"
          onChange={handleUploadLocalFile}
        />
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="cursor-pointer hidden sm:inline-flex"
          onClick={() => uploadInputRef.current?.click()}
          title="Upload local code file (auto-detects type & language)"
        >
          <Upload className="h-3.5 w-3.5 mr-1 text-[#1D4ED8]" />
          Import
        </Button>
        {activeFile && (
          <>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="cursor-pointer hidden sm:inline-flex"
              onClick={() => startFileRename(activeFile)}
              title="Rename active file & update extension"
            >
              <Pencil className="h-3.5 w-3.5 mr-1 text-[#1D4ED8]" />
              Rename
            </Button>
            <Button
              type="button"
              size="icon"
              variant="outline"
              className="h-8 w-8 cursor-pointer hidden md:inline-flex"
              onClick={handleDownloadActiveFile}
              title={`Download ${activeFile.name}`}
            >
              <Download className="h-3.5 w-3.5" />
            </Button>
          </>
        )}

        {!isMobile && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setShowExplorer((v) => !v)}
            className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
            title={showExplorer ? "Hide Explorer" : "Show Explorer"}
          >
            {showExplorer ? (
              <PanelLeftClose className="h-4 w-4" />
            ) : (
              <PanelLeftOpen className="h-4 w-4" />
            )}
          </Button>
        )}

        <div className="h-6 w-px bg-border mx-0.5 hidden sm:block" />

        <LanguageSelector value={language} onChange={handleLanguageChange} />

        {/* IDE Layout Switcher & Drag Customizer */}
        {!isMobile && (
          <div className="inline-flex items-center rounded-lg border bg-muted/40 p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setLayoutMode("standard")}
              title="Side-by-Side Resizable IDE"
              className={cn(
                "px-2 py-1 rounded flex items-center gap-1 font-medium cursor-pointer",
                layoutMode === "standard" ? "bg-[#1D4ED8] text-white" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Columns2 className="h-3 w-3" /> Split
            </button>
            <button
              type="button"
              onClick={() => setLayoutMode("bottom")}
              title="Editor Top + Terminal Bottom"
              className={cn(
                "px-2 py-1 rounded flex items-center gap-1 font-medium cursor-pointer",
                layoutMode === "bottom" ? "bg-[#1D4ED8] text-white" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Rows2 className="h-3 w-3" /> Stacked
            </button>
            <button
              type="button"
              onClick={() => setLayoutMode("grid")}
              title="Drag & Drop Customizable Widget Grid"
              className={cn(
                "px-2 py-1 rounded flex items-center gap-1 font-medium cursor-pointer",
                layoutMode === "grid" ? "bg-[#FF8A45] text-white font-semibold" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <LayoutGrid className="h-3 w-3" /> Drag Layout
            </button>
          </div>
        )}

        {isMobile && files.length > 0 && (
          <select
            value={activeFileId || ""}
            onChange={(e) => setActiveFileId(e.target.value)}
            className="text-xs bg-muted border rounded-md px-2 py-1.5 outline-none max-w-[130px]"
          >
            {files.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        )}

        {!isMobile && (
          <div className="flex items-center border rounded-md mx-2 bg-muted/30">
            <Button
              variant="ghost"
              size="sm"
              className="h-8 px-2 rounded-none rounded-l-md hover:bg-accent"
              onClick={() => setFontSize(Math.max(10, fontSize - 1))}
              title="Zoom Out (Ctrl+-)"
            >
              <ZoomOut className="h-4 w-4" />
            </Button>
            <span className="text-xs font-mono px-2 min-w-[40px] text-center select-none">
              {fontSize}px
            </span>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 px-2 rounded-none rounded-r-md hover:bg-accent"
              onClick={() => setFontSize(Math.min(30, fontSize + 1))}
              title="Zoom In (Ctrl+Plus)"
            >
              <ZoomIn className="h-4 w-4" />
            </Button>
          </div>
        )}

        <div className="flex-1" />

        <Button
          onClick={() => (activeFile ? run(activeFile.content || "") : runAll())}
          disabled={running || !activeFile}
          size="sm"
          className="bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold cursor-pointer"
          title="Run (Ctrl+Enter)"
        >
          {running ? (
            <Loader2 className="h-4 w-4 animate-spin mr-1" />
          ) : (
            <Play className="h-4 w-4 mr-1" />
          )}
          Run
        </Button>
      </div>

      <div className="flex-1 overflow-hidden">
        {layoutMode === "grid" && !isMobile ? (
          <div className="h-full overflow-y-auto p-3 bg-muted/20">
            <div className="flex items-center justify-between mb-2 px-1">
              <span className="text-xs font-medium text-muted-foreground">
                Drag any widget card header to rearrange your IDE layout (or Alt + Arrow keys).
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 text-xs"
                onClick={() => {
                  const def: WidgetItem[] = [
                    { id: "explorer", size: "sm", label: "File Explorer" },
                    { id: "editor", size: "lg", label: "Code Editor" },
                    { id: "output", size: "wide", label: "Output Console" },
                  ];
                  setGridWidgets(def);
                  localStorage.removeItem("learnify_ide_widget_layout");
                }}
              >
                Reset Layout
              </Button>
            </div>
            <DraggableWidgetGrid
              items={gridWidgets}
              maxColumns={3}
              cellSize={260}
              gap={12}
              radius={16}
              onChange={(next) => {
                setGridWidgets(next);
                try {
                  localStorage.setItem("learnify_ide_widget_layout", JSON.stringify(next));
                } catch {}
              }}
              renderItem={(item) => {
                if (item.id === "explorer") {
                  return (
                    <div className="h-full flex flex-col bg-card">
                      <div className="flex items-center justify-between px-3 py-2 border-b bg-muted/30">
                        <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                          <GripVertical className="h-3.5 w-3.5 text-muted-foreground" />
                          Explorer ({files.length})
                        </span>
                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={onAddFile}>
                          <Plus className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                      <div className="flex-1 overflow-y-auto p-2 space-y-1" data-no-drag>
                        {files.map((f) => (
                          <div
                            key={f.id}
                            onClick={() => openInTab(f.id)}
                            className={cn(
                              "flex items-center justify-between px-2 py-1.5 rounded-lg text-xs cursor-pointer",
                              activeFile?.id === f.id
                                ? "bg-[#1D4ED8]/15 text-[#1E40AF] dark:text-emerald-300 font-semibold"
                                : "hover:bg-muted text-muted-foreground",
                            )}
                          >
                            <span className="flex items-center gap-1.5 truncate">
                              {getFileIcon(f.name)}
                              <span className="truncate">{f.name}</span>
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                }
                if (item.id === "editor") {
                  return (
                    <div className="h-full flex flex-col bg-card">
                      <div className="flex items-center justify-between px-3 py-2 border-b bg-muted/30">
                        <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                          <GripVertical className="h-3.5 w-3.5 text-muted-foreground" />
                          {activeFile?.name || "Editor"}
                        </span>
                      </div>
                      <div className="flex-1 min-h-0" data-no-drag>
                        {activeFile && (
                          <CodeEditor
                            language={language}
                            value={activeFile.content || ""}
                            onChange={(val) => onUpdateFile(activeFile.id, val)}
                            fontSize={fontSize}
                          />
                        )}
                      </div>
                    </div>
                  );
                }
                return (
                  <div className="h-full flex flex-col bg-[#1e1e1e] text-white">
                    <div className="flex items-center justify-between px-3 py-2 border-b border-zinc-700/60 bg-[#2d2d2d]">
                      <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                        <GripVertical className="h-3.5 w-3.5 text-zinc-400" />
                        Output / Terminal
                      </span>
                    </div>
                    <div className="flex-1 overflow-hidden" data-no-drag>
                      {output ? (
                        <OutputConsole
                          stdout={output.stdout}
                          stderr={output.stderr}
                          exitCode={output.code}
                          executionTimeMs={timeMs}
                          isRunning={running}
                          onClear={() => {}}
                        />
                      ) : (
                        <EmptyOutput
                          isRunning={running}
                          onRun={() => (activeFile ? run(activeFile.content || "") : runAll())}
                        />
                      )}
                    </div>
                  </div>
                );
              }}
            />
          </div>
        ) : (
        <ResizablePrimitive.Group
          orientation={isMobile || layoutMode === "bottom" ? "vertical" : "horizontal"}
        >
          {/* File Explorer — percentages required in react-resizable-panels v4 */}
          {!isMobile && showExplorer && (
            <>
              <ResizablePrimitive.Panel defaultSize="20%" minSize="14%" maxSize="32%">
                <div className="h-full border-r bg-card flex flex-col min-w-[160px]">
                  <div className="flex items-center justify-between px-3 py-2 border-b">
                    <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                      <FolderOpen className="h-4 w-4 text-[#1D4ED8]" />
                      Explorer
                    </span>
                    <Button variant="ghost" size="icon" className="h-7 w-7 cursor-pointer" onClick={onAddFile} title="Add New File">
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="flex-1 overflow-y-auto p-2 space-y-1">
                    {files.map((f) => (
                      <div
                        key={f.id}
                        draggable={Boolean(onReorderFiles) && renamingFileId !== f.id}
                        onDragStart={() => setDraggedFileId(f.id)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => handleDropFileOn(f.id)}
                        className={cn(
                          "flex items-center justify-between group px-2 py-1.5 rounded-lg cursor-pointer text-xs transition-colors gap-1",
                          activeFileId === f.id
                            ? "bg-[#1D4ED8]/12 text-[#1E40AF] dark:text-[#60A5FA] font-semibold"
                            : "hover:bg-muted text-muted-foreground",
                        )}
                        onClick={() => {
                          if (renamingFileId !== f.id) openInTab(f.id);
                        }}
                        onDoubleClick={(e) => {
                          e.stopPropagation();
                          startFileRename(f);
                        }}
                        onContextMenu={(e) => handleContextMenu(e, f.id)}
                      >
                        <div className="flex items-center gap-2 overflow-hidden flex-1 min-w-0">
                          {getFileIcon(f.name)}
                          {renamingFileId === f.id ? (
                            <div className="flex items-center gap-1 flex-1 min-w-0" onClick={(e) => e.stopPropagation()}>
                              <input
                                autoFocus
                                value={renameValue}
                                onChange={(e) => setRenameValue(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") commitFileRename();
                                  if (e.key === "Escape") setRenamingFileId(null);
                                }}
                                onBlur={commitFileRename}
                                className="w-full h-6 px-1.5 rounded border border-[#1D4ED8] bg-background text-foreground font-mono text-[11px] outline-none"
                              />
                              <button
                                type="button"
                                onClick={commitFileRename}
                                className="text-emerald-600 hover:text-emerald-500 shrink-0"
                                title="Confirm rename"
                              >
                                <Check className="h-3 w-3" />
                              </button>
                            </div>
                          ) : (
                            <span className="truncate">{f.name}</span>
                          )}
                        </div>
                        {renamingFileId !== f.id && (
                          <div className="flex items-center gap-0.5 shrink-0">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-5 w-5 opacity-0 group-hover:opacity-100 hover:text-[#1D4ED8] transition-opacity"
                              title="Rename file"
                              onClick={(e) => {
                                e.stopPropagation();
                                startFileRename(f);
                              }}
                            >
                              <Pencil className="h-2.5 w-2.5" />
                            </Button>
                            {files.length > 1 && (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-5 w-5 opacity-0 group-hover:opacity-100 hover:text-destructive transition-opacity"
                                title="Delete file"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDeleteFile(f.id);
                                }}
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </ResizablePrimitive.Panel>
              <ResizablePrimitive.Separator className={layoutMode === "bottom" ? "h-1 bg-border hover:bg-[#1D4ED8] transition-colors cursor-row-resize" : "w-1.5 bg-border hover:bg-[#1D4ED8] transition-colors cursor-col-resize"} />
            </>
          )}

          {/* Editor with Tabs */}
          <ResizablePrimitive.Panel defaultSize={layoutMode === "bottom" ? "65%" : "50%"} minSize="30%">
            <div className="h-full flex flex-col">
              {/* File Tabs */}
              {!isMobile && openTabs.length > 0 && (
                <div className="flex items-center border-b bg-card overflow-x-auto">
                  {openTabs.map((fileId) => {
                    const file = files.find((f) => f.id === fileId);
                    if (!file) return null;
                    return (
                      <div
                        key={fileId}
                        className={cn(
                          "flex items-center gap-2 px-3 py-2 border-r cursor-pointer text-sm min-w-[120px] max-w-[200px] group",
                          activeFileId === fileId
                            ? "bg-background text-foreground font-medium"
                            : "bg-muted/50 text-muted-foreground hover:bg-muted",
                        )}
                        onClick={() => setActiveFileId(fileId)}
                        onContextMenu={(e) => handleContextMenu(e, fileId)}
                      >
                        {getFileIcon(file.name)}
                        <span className="truncate flex-1">{file.name}</span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-4 w-4 opacity-0 group-hover:opacity-100 hover:text-destructive"
                          onClick={(e) => {
                            e.stopPropagation();
                            closeTab(fileId);
                          }}
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Editor */}
              <div className="flex-1 relative">
                {activeFile ? (
                  <CodeEditor
                    language={language}
                    value={activeFile.content || ""}
                    onChange={(val) => onUpdateFile(activeFile.id, val)}
                    fontSize={fontSize}
                  />
                ) : (
                  <div className="h-full grid place-items-center text-muted-foreground text-sm">
                    <div className="text-center">
                      <Code2 className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>No file selected</p>
                      <p className="text-xs mt-2">
                        Create a new file or select one from the explorer
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </ResizablePrimitive.Panel>
          <ResizablePrimitive.Separator className={layoutMode === "bottom" ? "h-1.5 bg-border hover:bg-[#1D4ED8] transition-colors cursor-row-resize" : "w-1.5 bg-border hover:bg-[#1D4ED8] transition-colors cursor-col-resize"} />

          {/* Output / Terminal */}
          <ResizablePrimitive.Panel defaultSize={layoutMode === "bottom" ? "35%" : "30%"} minSize="20%">
            <div className="h-full flex flex-col bg-[#1e1e1e]">
              <div className="flex items-center px-4 py-2 bg-[#2d2d2d] border-b border-zinc-700/50">
                <Button
                  variant="ghost"
                  size="sm"
                  className={cn(
                    "h-7 px-3 text-xs font-semibold rounded-none border-b-2 -mb-[1px]",
                    outputTab === "output"
                      ? "text-zinc-200 border-[#1D4ED8]"
                      : "text-zinc-400 border-transparent hover:text-zinc-300",
                  )}
                  onClick={() => setOutputTab("output")}
                >
                  Output
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className={cn(
                    "h-7 px-3 text-xs font-semibold rounded-none border-b-2 -mb-[1px]",
                    outputTab === "terminal"
                      ? "text-zinc-200 border-[#1D4ED8]"
                      : "text-zinc-400 border-transparent hover:text-zinc-300",
                  )}
                  onClick={() => setOutputTab("terminal")}
                >
                  <Terminal className="h-3 w-3 mr-1" />
                  Terminal
                </Button>
                <div className="flex-1" />
                {output && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 px-2 text-xs text-zinc-400 hover:text-zinc-200 gap-1"
                    onClick={() => {
                      navigator.clipboard.writeText(output.stdout + output.stderr);
                      setCopiedOutput(true);
                      setTimeout(() => setCopiedOutput(false), 1800);
                    }}
                  >
                    <CopiedIcon size={14} active={copiedOutput} />
                    <span>{copiedOutput ? "Copied" : "Copy"}</span>
                  </Button>
                )}
              </div>
              <div className="flex-1 overflow-hidden">
                {output ? (
                  <OutputConsole
                    stdout={output.stdout}
                    stderr={output.stderr}
                    exitCode={output.code}
                    executionTimeMs={timeMs}
                    isRunning={running}
                    onClear={() => {}}
                  />
                ) : (
                  <EmptyOutput
                    isRunning={running}
                    onRun={() => (activeFile ? run(activeFile.content || "") : runAll())}
                  />
                )}
              </div>
            </div>
          </ResizablePrimitive.Panel>
        </ResizablePrimitive.Group>
        )}
      </div>

      {/* Context Menu */}
      {contextMenu && (
        <>
          <div className="fixed inset-0 z-50" onClick={closeContextMenu} />
          <div
            className="fixed z-50 bg-popover border rounded-md shadow-lg py-1 min-w-[160px]"
            style={{ left: contextMenu.x, top: contextMenu.y }}
          >
            <button
              className="w-full px-3 py-1.5 text-sm text-left hover:bg-accent flex items-center gap-2"
              onClick={() => {
                openInTab(contextMenu.fileId);
                closeContextMenu();
              }}
            >
              <FolderOpen className="h-4 w-4" />
              Open in Tab
            </button>
            <button
              className="w-full px-3 py-1.5 text-sm text-left hover:bg-accent flex items-center gap-2"
              onClick={() => {
                const target = files.find((f) => f.id === contextMenu.fileId);
                if (target) startFileRename(target);
              }}
            >
              <Pencil className="h-4 w-4" />
              Rename File
            </button>
            <button
              className="w-full px-3 py-1.5 text-sm text-left hover:bg-accent flex items-center gap-2"
              onClick={() => handleDuplicateFile(contextMenu.fileId)}
            >
              <Copy className="h-4 w-4" />
              Duplicate
            </button>
            <div className="h-px bg-border my-1" />
            <button
              className="w-full px-3 py-1.5 text-sm text-left hover:bg-destructive/10 text-destructive flex items-center gap-2"
              onClick={() => {
                onDeleteFile(contextMenu.fileId);
                closeContextMenu();
              }}
            >
              <Trash2 className="h-4 w-4" />
              Delete
            </button>
          </div>
        </>
      )}
    </div>
  );
}
