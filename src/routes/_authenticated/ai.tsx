import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Loader2,
  Plus,
  Send,
  Sparkles,
  Trash2,
  MessageSquare,
  ImagePlus,
  X,
  Zap,
  GraduationCap,
  Layers,
  Calendar,
  Pin,
  PinOff,
  FolderPlus,
  Folder,
  FolderInput,
  Search,
  Tag,
  Pencil,
  MoreVertical,
} from "lucide-react";
import { ChatGptBadgeLogo } from "@/components/icons/BrandIcons";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import "highlight.js/styles/github-dark.css";

import { ArtifactRenderer } from "@/components/ai-tutor/ArtifactRenderer";
import { ActivityStatusIndicator } from "@/components/ai-tutor/ActivityStatusIndicator";

import { AppShell } from "@/components/AppShell";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetClose,
} from "@/components/ui/sheet";

import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/_authenticated/ai")({
  head: () => ({ meta: [{ title: "AI Tutor — Learnify AI" }] }),
  component: AIPage,
});

type Message = { id: string; role: "user" | "assistant"; content: string };
type Conversation = { id: string; title: string; updated_at: string };
type ChatFolder = { id: string; name: string };
type TutorOrgState = {
  pinnedIds: string[];
  folders: ChatFolder[];
  folderMap: Record<string, string>;
  tagMap: Record<string, string[]>;
  renameMap: Record<string, string>;
};

const MODELS = [
  {
    id: "gemini/gemini-2.5-flash",
    provider: "gemini" as const,
    label: "Gemini 2.5 Flash — Fast & Multimodal",
    vision: true,
  },
  {
    id: "groq/qwen/qwen3.8-27b",
    provider: "qwen" as const,
    label: "Groq · Qwen 3.8 27B (Ultra Fast)",
    vision: false,
  },
  {
    id: "groq/openai/gpt-oss-120b",
    provider: "openai" as const,
    label: "Groq · GPT-OSS 120B (High Precision)",
    vision: false,
  },
  {
    id: "groq/openai/gpt-oss-20b",
    provider: "openai" as const,
    label: "Groq · GPT-OSS 20B (Instant)",
    vision: false,
  },
  {
    id: "openrouter/google/gemini-2.5-flash",
    provider: "openrouter" as const,
    label: "OpenRouter · Gemini 2.5 Flash",
    vision: true,
  },
];

function AiModelIcon({ provider }: { provider: "gemini" | "qwen" | "openai" | "openrouter" }) {
  if (provider === "gemini") {
    return (
      <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-sky-500/12 text-sky-600 dark:text-sky-400 shrink-0">
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current" aria-label="Gemini">
          <path d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z" />
        </svg>
      </span>
    );
  }
  if (provider === "openai") {
    return (
      <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-emerald-500/12 shrink-0 overflow-hidden">
        <ChatGptBadgeLogo size={16} />
      </span>
    );
  }
  if (provider === "qwen") {
    return (
      <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-300 shrink-0">
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" aria-label="Qwen">
          <polygon points="12 2 21 7 21 17 12 22 3 17 3 7" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      </span>
    );
  }
  return (
    <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-purple-500/15 text-purple-600 dark:text-purple-300 shrink-0">
      <Zap className="h-3.5 w-3.5" />
    </span>
  );
}

function AIPage() {
  const { user } = useAuth();
  const userAvatar = (user?.user_metadata?.avatar_url as string | undefined) ?? undefined;
  const userName =
    (user?.user_metadata?.full_name as string | undefined) ?? user?.email?.split("@")[0] ?? "You";
  const userInitial = userName.trim().charAt(0).toUpperCase() || "Y";

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [model, setModel] = useState(MODELS[0].id);
  const [streaming, setStreaming] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const [credits, setCredits] = useState<number | null>(null);
  const [creditLimitModalOpen, setCreditLimitModalOpen] = useState(false);
  const [activeFolderFilter, setActiveFolderFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeKeywordFilter, setActiveKeywordFilter] = useState<string | null>(null);
  const [newFolderName, setNewFolderName] = useState("");
  const [showNewFolderInput, setShowNewFolderInput] = useState(false);
  const [moveMenuConvoId, setMoveMenuConvoId] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    convoId: string;
  } | null>(null);
  const [renamingConvoId, setRenamingConvoId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [taggingConvoId, setTaggingConvoId] = useState<string | null>(null);
  const [tagDraft, setTagDraft] = useState("");
  const [orgState, setOrgState] = useState<TutorOrgState>({
    pinnedIds: [],
    folders: [],
    folderMap: {},
    tagMap: {},
    renameMap: {},
  });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const orgStorageKey = user?.id ? `learnify_ai_tutor_org_${user.id}` : null;

  useEffect(() => {
    if (!orgStorageKey || typeof window === "undefined") return;
    try {
      const raw = localStorage.getItem(orgStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        setOrgState({
          pinnedIds: Array.isArray(parsed.pinnedIds) ? parsed.pinnedIds : [],
          folders: Array.isArray(parsed.folders) ? parsed.folders : [],
          folderMap: parsed.folderMap && typeof parsed.folderMap === "object" ? parsed.folderMap : {},
          tagMap: parsed.tagMap && typeof parsed.tagMap === "object" ? parsed.tagMap : {},
          renameMap: parsed.renameMap && typeof parsed.renameMap === "object" ? parsed.renameMap : {},
        });
      }
    } catch {}
  }, [orgStorageKey]);

  useEffect(() => {
    if (!contextMenu) return;
    const close = () => setContextMenu(null);
    window.addEventListener("click", close);
    window.addEventListener("scroll", close, true);
    return () => {
      window.removeEventListener("click", close);
      window.removeEventListener("scroll", close, true);
    };
  }, [contextMenu]);

  const persistOrg = (updater: (prev: TutorOrgState) => TutorOrgState) => {
    setOrgState((prev) => {
      const next = updater(prev);
      if (orgStorageKey && typeof window !== "undefined") {
        try {
          localStorage.setItem(orgStorageKey, JSON.stringify(next));
        } catch {}
      }
      return next;
    });
  };

  const getDisplayTitle = (c: Conversation) =>
    orgState.renameMap[c.id] || c.title || `Chat ${c.id.slice(0, 6)}`;

  const saveRenameChat = async (convoId: string) => {
    const clean = renameDraft.trim();
    if (!clean) {
      setRenamingConvoId(null);
      return;
    }
    persistOrg((prev) => ({
      ...prev,
      renameMap: { ...prev.renameMap, [convoId]: clean },
    }));
    setConversations((prev) => prev.map((c) => (c.id === convoId ? { ...c, title: clean } : c)));
    setRenamingConvoId(null);
    if (user) {
      await supabase
        .from("chat_conversations")
        .update({ title: clean })
        .eq("id", convoId)
        .eq("user_id", user.id);
    }
    toast.success("Chat renamed");
  };

  const addKeywordTag = (convoId: string, rawTag?: string) => {
    const clean = (rawTag ?? tagDraft).trim().toLowerCase().replace(/^#/, "");
    if (!clean) return;
    persistOrg((prev) => {
      const cur = prev.tagMap[convoId] ?? [];
      if (cur.includes(clean)) return prev;
      return {
        ...prev,
        tagMap: { ...prev.tagMap, [convoId]: [...cur, clean] },
      };
    });
    setTagDraft("");
    setTaggingConvoId(null);
    toast.success(`Added keyword #${clean}`);
  };

  const removeKeywordTag = (convoId: string, tag: string) => {
    persistOrg((prev) => ({
      ...prev,
      tagMap: {
        ...prev.tagMap,
        [convoId]: (prev.tagMap[convoId] ?? []).filter((t) => t !== tag),
      },
    }));
  };

  const allKeywords = useMemo(() => {
    const set = new Set<string>();
    Object.values(orgState.tagMap).forEach((arr) => arr.forEach((t) => set.add(t)));
    return Array.from(set).sort();
  }, [orgState.tagMap]);

  const togglePinChat = (id: string) => {
    const isPinned = orgState.pinnedIds.includes(id);
    persistOrg((prev) => ({
      ...prev,
      pinnedIds: isPinned
        ? prev.pinnedIds.filter((x) => x !== id)
        : [id, ...prev.pinnedIds],
    }));
    toast.success(isPinned ? "Unpinned chat" : "Pinned chat to top");
  };

  const createFolder = () => {
    const clean = newFolderName.trim();
    if (!clean) return;
    const id = `fld_${Date.now()}`;
    persistOrg((prev) => ({
      ...prev,
      folders: [...prev.folders, { id, name: clean }],
    }));
    setNewFolderName("");
    setShowNewFolderInput(false);
    setActiveFolderFilter(id);
    toast.success(`Folder "${clean}" created`);
  };

  const deleteFolder = (folderId: string) => {
    persistOrg((prev) => {
      const nextMap = { ...prev.folderMap };
      Object.keys(nextMap).forEach((cid) => {
        if (nextMap[cid] === folderId) delete nextMap[cid];
      });
      return {
        ...prev,
        folders: prev.folders.filter((f) => f.id !== folderId),
        folderMap: nextMap,
      };
    });
    if (activeFolderFilter === folderId) setActiveFolderFilter("all");
    toast.success("Folder removed (chats kept)");
  };

  const moveChatToFolder = (convoId: string, folderId: string | null) => {
    persistOrg((prev) => {
      const nextMap = { ...prev.folderMap };
      if (!folderId) {
        delete nextMap[convoId];
      } else {
        nextMap[convoId] = folderId;
      }
      return { ...prev, folderMap: nextMap };
    });
    setMoveMenuConvoId(null);
    toast.success(folderId ? "Moved to folder" : "Removed from folder");
  };

  const visibleConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = conversations.filter((c) => {
      if (activeFolderFilter === "pinned" && !orgState.pinnedIds.includes(c.id)) return false;
      if (
        activeFolderFilter !== "all" &&
        activeFolderFilter !== "pinned" &&
        orgState.folderMap[c.id] !== activeFolderFilter
      ) {
        return false;
      }
      const tags = orgState.tagMap[c.id] ?? [];
      if (activeKeywordFilter && !tags.includes(activeKeywordFilter)) return false;
      if (q) {
        const title = getDisplayTitle(c).toLowerCase();
        const folderName =
          orgState.folders.find((f) => f.id === orgState.folderMap[c.id])?.name.toLowerCase() ?? "";
        const tagMatch = tags.some((t) => t.includes(q));
        if (!title.includes(q) && !folderName.includes(q) && !tagMatch) return false;
      }
      return true;
    });
    return [...list].sort((a, b) => {
      const ap = orgState.pinnedIds.includes(a.id) ? 1 : 0;
      const bp = orgState.pinnedIds.includes(b.id) ? 1 : 0;
      if (ap !== bp) return bp - ap;
      return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
    });
  }, [conversations, activeFolderFilter, activeKeywordFilter, searchQuery, orgState]);

  const loadCredits = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("ai_credits")
      .select("credits_remaining")
      .eq("user_id", user.id)
      .maybeSingle();
    setCredits(data?.credits_remaining ?? 500);
  };

  const onPickPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      toast.error("Image too large (max 4MB)");
      return;
    }
    const img = new Image();
    const reader = new FileReader();
    reader.onload = () => {
      img.onload = () => {
        const max = 720;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        canvas.getContext("2d")?.drawImage(img, 0, 0, w, h);
        setAttachedImage(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  };

  // Load conversations + credits
  useEffect(() => {
    void loadConversations();
    void loadCredits();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, streaming]);

  const loadConversations = async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from("chat_conversations")
      .select("id, title, updated_at")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false });
    if (error) return toast.error(error.message);
    setConversations(data ?? []);
  };

  const loadMessages = async (conversationId: string) => {
    setLoadingMessages(true);
    const { data, error } = await supabase
      .from("chat_messages")
      .select("id, role, content")
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: true });
    setLoadingMessages(false);
    if (error) return toast.error(error.message);
    setMessages(
      (data ?? []).map((m) => ({
        id: m.id,
        role: m.role as "user" | "assistant",
        content: m.content,
      })),
    );
  };

  const selectConversation = async (id: string) => {
    setActiveId(id);
    await loadMessages(id);
  };

  const newChat = () => {
    setActiveId(null);
    setMessages([]);
    setInput("");
  };

  const deleteConversation = async (id: string) => {
    if (!user) return;
    try {
      const { error: msgErr } = await supabase
        .from("chat_messages")
        .delete()
        .eq("conversation_id", id)
        .eq("user_id", user.id);
      if (msgErr) console.error("[deleteConversation] msgs:", msgErr);
      const { error } = await supabase
        .from("chat_conversations")
        .delete()
        .eq("id", id)
        .eq("user_id", user.id);
      if (error) {
        toast.error("Failed to delete: " + error.message);
        return;
      }
      toast.success("Conversation deleted");
      if (activeId === id) newChat();
      setConversations((prev) => prev.filter((c) => c.id !== id));
    } catch (e: any) {
      toast.error(e?.message || "Failed to delete conversation");
    }
  };

  const deleteAllChats = async () => {
    if (!user) return;
    try {
      // First delete all messages belonging to user's conversations
      const { data: convs } = await supabase
        .from("chat_conversations")
        .select("id")
        .eq("user_id", user.id);
      const ids = (convs ?? []).map((c) => c.id);
      if (ids.length === 0) {
        toast.info("No chats to delete");
        return;
      }
      // Delete messages first (foreign key constraint)
      const { error: msgError } = await supabase
        .from("chat_messages")
        .delete()
        .in("conversation_id", ids)
        .eq("user_id", user.id);
      if (msgError) {
        console.error("[deleteAllChats] messages:", msgError);
        toast.error("Failed to delete messages: " + msgError.message);
        return;
      }
      // Then delete conversations
      const { error } = await supabase.from("chat_conversations").delete().eq("user_id", user.id);
      if (error) {
        console.error("[deleteAllChats] conversations:", error);
        toast.error("Failed to delete conversations: " + error.message);
        return;
      }
      toast.success(`Deleted ${ids.length} conversation${ids.length === 1 ? "" : "s"}`);
      newChat();
      setConversations([]);
    } catch (e: any) {
      console.error("[deleteAllChats] unexpected:", e);
      toast.error(e?.message || "Failed to delete chats");
    }
  };

  const send = async (overridePrompt?: string) => {
    const text = (overridePrompt ?? input).trim();
    if ((!text && !attachedImage) || streaming) return;
    const photo = attachedImage;
    // Auto-switch to first vision-capable model when image is attached
    let activeModel = model;
    if (photo) {
      const current = MODELS.find((m) => m.id === activeModel);
      if (current && !current.vision) {
        const fallback = MODELS.find((m) => m.vision);
        if (fallback) {
          activeModel = fallback.id;
          setModel(fallback.id);
          toast.info(`Switched to ${fallback.label} — ${current.label} doesn't support images`);
        }
      }
    }
    setInput("");
    setAttachedImage(null);
    setStreaming(true);

    // Embed image as markdown so it shows in bubble and gives assistant context.
    const content = photo
      ? `![attached photo from ${userName}](${photo})\n\n${text || "(Please look at the attached photo.)"}`
      : text;

    const tempUserId = crypto.randomUUID();
    const tempAssistantId = crypto.randomUUID();
    setMessages((m) => [
      ...m,
      { id: tempUserId, role: "user", content },
      { id: tempAssistantId, role: "assistant", content: "" },
    ]);

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) throw new Error("Not authenticated");

      const resp = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ conversationId: activeId, model: activeModel, content }),
      });

      if (!resp.ok || !resp.body) {
        const errBody = await resp.text();
        let cleanMsg = errBody;
        try {
          const parsed = JSON.parse(errBody);
          if (parsed.error) cleanMsg = parsed.error;
        } catch {}

        if (
          resp.status === 402 ||
          cleanMsg.toLowerCase().includes("credits") ||
          cleanMsg.toLowerCase().includes("limit")
        ) {
          setCreditLimitModalOpen(true);
        }
        throw new Error(cleanMsg || `Request failed (${resp.status})`);
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let convoId = activeId;

      // eslint-disable-next-line no-constant-condition
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let nl: number;
        while ((nl = buffer.indexOf("\n")) !== -1) {
          let line = buffer.slice(0, nl);
          buffer = buffer.slice(nl + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (!line.startsWith("data: ")) continue;
          const payload = line.slice(6).trim();
          if (!payload || payload === "[DONE]") continue;
          try {
            const json = JSON.parse(payload);
            if (json.conversationId && !convoId) {
              convoId = json.conversationId;
              setActiveId(convoId);
            }
            if (json.delta) {
              setMessages((m) =>
                m.map((msg) =>
                  msg.id === tempAssistantId ? { ...msg, content: msg.content + json.delta } : msg,
                ),
              );
            }
            if (typeof json.credits_remaining === "number") {
              setCredits(json.credits_remaining);
            }
            if (json.error) throw new Error(json.error);
          } catch {
            // ignore partial json
          }
        }
      }
      void loadConversations();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Something went wrong";
      toast.error(msg);
      setMessages((m) => m.filter((x) => x.id !== tempAssistantId));
    } finally {
      setStreaming(false);
    }
  };

  return (
    <AppShell>
      <Dialog open={creditLimitModalOpen} onOpenChange={setCreditLimitModalOpen}>
        <DialogContent className="max-w-md rounded-3xl p-6 text-center">
          <DialogHeader className="flex flex-col items-center">
            <div className="h-16 w-16 rounded-2xl bg-indigo-500/10 flex items-center justify-center mb-4">
              <Sparkles className="h-8 w-8 text-primary animate-pulse" />
            </div>
            <DialogTitle className="text-2xl font-bold tracking-tight">
              Out of AI Credits
            </DialogTitle>
            <DialogDescription className="text-muted-foreground mt-2">
              You've used all your complimentary AI credits for this month. Upgrade to Pro or Career
              Pro to get up to 25,000 credits/month and continue using our advanced AI tutor.
            </DialogDescription>
          </DialogHeader>

          <div className="bg-muted/50 rounded-2xl p-4 my-4 flex items-center gap-3 text-left">
            <Zap className="h-5 w-5 text-amber-500 shrink-0" />
            <div className="text-xs">
              <span className="font-semibold block text-foreground">
                Pro plans start at just ₹199/month
              </span>
              Get unlimited courses, verified certificates, and more.
            </div>
          </div>

          <DialogFooter className="flex flex-col sm:flex-row gap-2 pt-2">
            <Button
              variant="outline"
              className="rounded-xl flex-1"
              onClick={() => setCreditLimitModalOpen(false)}
            >
              Cancel
            </Button>
            <Link to="/pricing" className="flex-1">
              <Button className="rounded-xl w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg font-bold">
                Upgrade Plan
              </Button>
            </Link>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <div className="flex h-[calc(100dvh-4rem)] lg:h-screen">
        {/* Mobile conversation toggle */}
        <div className="lg:hidden fixed bottom-20 left-4 z-50">
          <Sheet>
            <SheetTrigger asChild>
              <Button
                size="icon"
                variant="outline"
                className="h-10 w-10 rounded-full shadow-lg bg-background/95 backdrop-blur border-primary/30"
              >
                <MessageSquare className="h-4 w-4" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 p-0">
              <SheetHeader className="p-4 border-b">
                <SheetTitle>Conversations</SheetTitle>
              </SheetHeader>
              <div className="p-3 space-y-2">
                <Button
                  onClick={() => {
                    newChat();
                    document
                      .querySelector('[data-state="open"]')
                      ?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
                  }}
                  className="w-full justify-start gap-2"
                  variant="outline"
                >
                  <Plus className="h-4 w-4" /> New chat
                </Button>
                {conversations.length > 0 && (
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        className="w-full justify-start gap-2 text-destructive hover:text-destructive"
                        variant="ghost"
                        size="sm"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete all history
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete all chat conversations?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This will permanently remove all {conversations.length} conversations.
                          This cannot be undone.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => void deleteAllChats()}
                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                          Yes, delete everything
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                )}
              </div>
              <ScrollArea className="flex-1 px-2 pb-4">
                <div className="space-y-1">
                  {visibleConversations.length === 0 ? (
                    <p className="text-xs text-muted-foreground px-2 py-4 text-center">
                      No conversations here yet.
                    </p>
                  ) : (
                    visibleConversations.map((c) => {
                      const isPinned = orgState.pinnedIds.includes(c.id);
                      return (
                        <div key={c.id} className="px-1.5 flex items-center gap-1">
                          <SheetClose asChild>
                            <button
                              onClick={() => selectConversation(c.id)}
                              className={cn(
                                "flex-1 min-w-0 text-left p-2 rounded-lg text-xs transition-colors hover:bg-muted/50 flex items-start gap-2",
                                activeId === c.id ? "bg-[#1D4ED8]/12 text-[#1E40AF] dark:text-emerald-300 font-semibold" : "",
                              )}
                            >
                              {isPinned ? (
                                <Pin className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[#FF8A45]" />
                              ) : (
                                <MessageSquare className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                              )}
                              <div className="min-w-0 flex-1">
                                <div className="truncate">
                                  {c.title || `Chat ${c.id.slice(0, 6)}`}
                                </div>
                                <div className="text-[10px] text-muted-foreground mt-0.5">
                                  {new Date(c.updated_at).toLocaleDateString()}
                                </div>
                              </div>
                            </button>
                          </SheetClose>
                          <button
                            type="button"
                            onClick={() => togglePinChat(c.id)}
                            className="p-1.5 rounded text-muted-foreground hover:text-[#FF8A45]"
                            aria-label={isPinned ? "Unpin chat" : "Pin chat"}
                          >
                            {isPinned ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => void deleteConversation(c.id)}
                            className="p-1.5 rounded text-muted-foreground hover:text-destructive"
                            aria-label="Delete chat"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </ScrollArea>
            </SheetContent>
          </Sheet>
        </div>

        {/* Conversations sidebar */}
        <aside className="hidden lg:flex w-72 flex-col border-r bg-card/30">
          <div className="p-3 space-y-2 border-b border-border/50">
            <div className="flex items-center gap-1.5">
              <Button onClick={newChat} className="flex-1 justify-start gap-2 cursor-pointer" variant="outline">
                <Plus className="h-4 w-4 text-[#1D4ED8]" /> New chat
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => setShowNewFolderInput((v) => !v)}
                title="Create Folder"
                aria-label="Create Folder"
                className="shrink-0 cursor-pointer"
              >
                <FolderPlus className="h-4 w-4 text-[#FF8A45]" />
              </Button>
            </div>

            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search chats & keywords..."
                className="w-full h-8 rounded-lg border border-input bg-background pl-8 pr-7 text-xs focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/40"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            {showNewFolderInput && (
              <div className="flex items-center gap-1.5 pt-1">
                <input
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && createFolder()}
                  placeholder="Folder name (e.g. DSA)"
                  className="flex-1 h-8 rounded-lg border border-input bg-background px-2 text-xs"
                />
                <Button type="button" size="sm" onClick={createFolder} className="h-8 px-2.5 text-xs bg-[#1D4ED8] hover:bg-[#1E40AF] text-white cursor-pointer">
                  Add
                </Button>
              </div>
            )}

            {/* Folder & Pin Filter Chips */}
            <div className="flex flex-wrap gap-1 pt-1">
              <button
                type="button"
                onClick={() => setActiveFolderFilter("all")}
                className={cn(
                  "px-2 py-0.5 rounded-md text-[11px] font-semibold cursor-pointer transition-colors",
                  activeFolderFilter === "all"
                    ? "bg-[#1D4ED8] text-white"
                    : "bg-muted text-muted-foreground hover:text-foreground",
                )}
              >
                All ({conversations.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveFolderFilter("pinned")}
                className={cn(
                  "inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold cursor-pointer transition-colors",
                  activeFolderFilter === "pinned"
                    ? "bg-[#FF8A45] text-white"
                    : "bg-muted text-muted-foreground hover:text-foreground",
                )}
              >
                <Pin className="h-2.5 w-2.5" /> Pinned ({orgState.pinnedIds.filter((id) => conversations.some((c) => c.id === id)).length})
              </button>
              {orgState.folders.map((fld) => (
                <span
                  key={fld.id}
                  className={cn(
                    "inline-flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-md text-[11px] font-semibold transition-colors",
                    activeFolderFilter === fld.id
                      ? "bg-[#1D4ED8] text-white"
                      : "bg-muted text-muted-foreground hover:text-foreground",
                  )}
                >
                  <button
                    type="button"
                    onClick={() => setActiveFolderFilter(fld.id)}
                    className="inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Folder className="h-2.5 w-2.5" />
                    <span className="max-w-[78px] truncate">{fld.name}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteFolder(fld.id)}
                    aria-label={`Delete folder ${fld.name}`}
                    className="opacity-70 hover:opacity-100 cursor-pointer"
                  >
                    <X className="h-2.5 w-2.5" />
                  </button>
                </span>
              ))}
            </div>

            {allKeywords.length > 0 && (
              <div className="flex flex-wrap items-center gap-1 pt-0.5">
                <Tag className="h-3 w-3 text-[#00A6FB] shrink-0" />
                {allKeywords.map((kw) => (
                  <button
                    key={kw}
                    type="button"
                    onClick={() => setActiveKeywordFilter((cur) => (cur === kw ? null : kw))}
                    className={cn(
                      "px-1.5 py-0.5 rounded text-[10px] font-mono cursor-pointer transition-colors",
                      activeKeywordFilter === kw
                        ? "bg-[#00A6FB] text-white"
                        : "bg-[#1D4ED8]/10 text-[#1D4ED8] dark:text-[#38BDF8] hover:bg-[#1D4ED8]/20",
                    )}
                  >
                    #{kw}
                  </button>
                ))}
              </div>
            )}

            <p className="text-[10px] text-muted-foreground px-0.5">
              Tip: Right-click any chat to pin, add keywords, move folders, or delete.
            </p>

            {conversations.length > 0 && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    className="w-full justify-start gap-2 text-destructive hover:text-destructive h-8 text-xs cursor-pointer"
                    variant="ghost"
                    size="sm"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete all history
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete all chat conversations?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This will permanently remove all {conversations.length} conversation
                      {conversations.length === 1 ? "" : "s"} and their messages. This cannot be
                      undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={() => void deleteAllChats()}
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                      Yes, delete everything
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>
          <ScrollArea className="flex-1 px-2 pt-2">
            <div className="space-y-1 pb-4">
              {visibleConversations.length === 0 ? (
                <p className="text-xs text-muted-foreground px-2 py-4 text-center">
                  No conversations match this filter.
                </p>
              ) : (
                visibleConversations.map((c) => {
                  const isPinned = orgState.pinnedIds.includes(c.id);
                  const folderId = orgState.folderMap[c.id];
                  const folderObj = orgState.folders.find((f) => f.id === folderId);
                  const tags = orgState.tagMap[c.id] ?? [];
                  const displayTitle = getDisplayTitle(c);
                  return (
                    <div key={c.id} className="space-y-1">
                      <div
                        className={cn(
                          "group flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs cursor-pointer transition-colors hover:bg-accent",
                          activeId === c.id && "bg-[#1D4ED8]/12 text-[#1D4ED8] dark:text-[#38BDF8] font-semibold",
                        )}
                        onClick={() => void selectConversation(c.id)}
                        onContextMenu={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setContextMenu({
                            x: Math.min(e.clientX, window.innerWidth - 220),
                            y: Math.min(e.clientY, window.innerHeight - 260),
                            convoId: c.id,
                          });
                        }}
                      >
                        {isPinned ? (
                          <Pin className="h-3.5 w-3.5 shrink-0 text-[#FF8A45]" />
                        ) : (
                          <MessageSquare className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                        )}
                        <div className="min-w-0 flex-1">
                          {renamingConvoId === c.id ? (
                            <input
                              autoFocus
                              value={renameDraft}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) => setRenameDraft(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") void saveRenameChat(c.id);
                                if (e.key === "Escape") setRenamingConvoId(null);
                              }}
                              onBlur={() => void saveRenameChat(c.id)}
                              className="w-full h-6 rounded border border-[#1D4ED8] bg-background px-1.5 text-xs"
                            />
                          ) : (
                            <span className="truncate block">{displayTitle}</span>
                          )}
                          {(folderObj || tags.length > 0) && (
                            <div className="flex flex-wrap items-center gap-1 mt-0.5">
                              {folderObj && (
                                <span className="text-[10px] text-muted-foreground inline-flex items-center gap-0.5">
                                  <Folder className="h-2.5 w-2.5" /> {folderObj.name}
                                </span>
                              )}
                              {tags.map((kw) => (
                                <span
                                  key={kw}
                                  onClick={(e) => e.stopPropagation()}
                                  className="inline-flex items-center gap-0.5 px-1 rounded bg-[#1D4ED8]/10 text-[#1D4ED8] dark:text-[#38BDF8] text-[9px] font-mono"
                                >
                                  #{kw}
                                  <button
                                    type="button"
                                    onClick={() => removeKeywordTag(c.id, kw)}
                                    aria-label={`Remove keyword ${kw}`}
                                    className="hover:text-destructive"
                                  >
                                    ×
                                  </button>
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              const rect = e.currentTarget.getBoundingClientRect();
                              setContextMenu({
                                x: Math.min(rect.left, window.innerWidth - 220),
                                y: Math.min(rect.bottom + 4, window.innerHeight - 260),
                                convoId: c.id,
                              });
                            }}
                            title="Chat options (Pin, Move, Keywords, Rename, Delete)"
                            aria-label="Chat options"
                            className="p-1 rounded hover:bg-background text-muted-foreground hover:text-foreground cursor-pointer"
                          >
                            <MoreVertical className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      {taggingConvoId === c.id && (
                        <div className="ml-4 flex items-center gap-1 rounded-lg border bg-card p-1.5 shadow-sm">
                          <input
                            autoFocus
                            value={tagDraft}
                            onChange={(e) => setTagDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") addKeywordTag(c.id);
                              if (e.key === "Escape") setTaggingConvoId(null);
                            }}
                            placeholder="Keyword (e.g. react, exam)"
                            className="flex-1 h-6 rounded border px-1.5 text-[11px] bg-background"
                          />
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => addKeywordTag(c.id)}
                            className="h-6 px-2 text-[10px] bg-[#1D4ED8] text-white"
                          >
                            Add
                          </Button>
                        </div>
                      )}
                      {moveMenuConvoId === c.id && (
                        <div className="ml-4 rounded-lg border bg-card p-1.5 shadow-sm flex flex-wrap gap-1">
                          {orgState.folders.map((fld) => (
                            <button
                              key={fld.id}
                              type="button"
                              onClick={() => moveChatToFolder(c.id, fld.id)}
                              className={cn(
                                "px-2 py-0.5 rounded text-[10px] font-medium cursor-pointer",
                                folderId === fld.id
                                  ? "bg-[#1D4ED8] text-white"
                                  : "bg-muted hover:bg-muted/80 text-foreground",
                              )}
                            >
                              {fld.name}
                            </button>
                          ))}
                          {folderId && (
                            <button
                              type="button"
                              onClick={() => moveChatToFolder(c.id, null)}
                              className="px-2 py-0.5 rounded text-[10px] font-medium text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                            >
                              Unfile
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </ScrollArea>
        </aside>

        {/* Chat area */}
        <div className="flex-1 flex flex-col min-w-0">
          <header className="flex items-center justify-between gap-2 border-b px-4 sm:px-6 h-16 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <Sparkles className="h-4 w-4 text-primary shrink-0" />
              <h1 className="font-display font-semibold truncate">AI Tutor</h1>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "hidden sm:inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium",
                  credits === null
                    ? "text-muted-foreground"
                    : credits <= 0
                      ? "border-destructive/40 bg-destructive/10 text-destructive"
                      : credits < 50
                        ? "border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400"
                        : "border-[#00A6FB]/35 bg-[#1D4ED8]/10 text-[#1D4ED8] dark:text-[#38BDF8]",
                )}
                title="AI credits remaining (free 500 / account)"
              >
                <Sparkles className="h-3 w-3" />
                {credits === null ? "…" : credits.toLocaleString("en-IN")} credits
              </span>
              <Select value={model} onValueChange={setModel}>
                <SelectTrigger className="w-[180px] sm:w-[290px] text-xs sm:text-sm cursor-pointer">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MODELS.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      <span className="flex items-center gap-2">
                        <AiModelIcon provider={m.provider} />
                        <span className="truncate">{m.label}</span>
                        {m.vision && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-[#1D4ED8]/12 text-[#1E40AF] dark:text-emerald-300 font-semibold">
                            Vision
                          </span>
                        )}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </header>

          <div ref={scrollRef} className="flex-1 overflow-y-auto">
            <div className="max-w-3xl mx-auto px-6 py-8 space-y-6">
              {loadingMessages ? (
                <div className="space-y-6">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className={`flex gap-3 ${i % 2 === 1 ? "justify-end" : ""}`}>
                      {i % 2 === 0 && <Skeleton className="h-8 w-8 rounded-full shrink-0" />}
                      <div className="space-y-2 max-w-[70%] flex-1">
                        <Skeleton className="h-4 w-3/4 rounded" />
                        <Skeleton className="h-12 w-full rounded-2xl" />
                      </div>
                      {i % 2 === 1 && <Skeleton className="h-8 w-8 rounded-full shrink-0" />}
                    </div>
                  ))}
                </div>
              ) : messages.length === 0 ? (
                <div className="py-12 max-w-2xl mx-auto text-center space-y-6">
                  <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>AI Tutor 2.0 • Interactive Learning OS</span>
                  </div>

                  <div>
                    <h2 className="text-2xl sm:text-3xl font-display font-bold text-foreground tracking-tight">
                      Learn faster with interactive artifacts
                    </h2>
                    <p className="text-sm text-muted-foreground mt-2 max-w-lg mx-auto">
                      Ask any question to generate structured visual diagrams, active recall quizzes,
                      flashcards, exam-ready answers, and customized study schedules.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left pt-2">
                    {[
                      {
                        title: "Visual Architecture Flow",
                        desc: "Explain TCP/IP 4-layer architecture with a visual diagram",
                        icon: Layers,
                        badge: "Diagram",
                      },
                      {
                        title: "Active Recall Quiz",
                        desc: "Quiz me with 3 challenging questions on Python generators",
                        icon: Sparkles,
                        badge: "Interactive Quiz",
                      },
                      {
                        title: "Exam Preparation",
                        desc: "Give me a 10-mark BCA exam answer for Process Synchronization",
                        icon: GraduationCap,
                        badge: "Exam Mode",
                      },
                      {
                        title: "Personalized Roadmap",
                        desc: "Create a 7-day study plan to master SQL and Database Indexing",
                        icon: Calendar,
                        badge: "Study Plan",
                      },
                    ].map((card, i) => {
                      const Icon = card.icon;
                      return (
                        <button
                          key={i}
                          onClick={() => void send(card.desc)}
                          className="group flex flex-col justify-between rounded-2xl border border-border/80 bg-card/60 p-4 transition-all duration-200 hover:border-primary/40 hover:bg-card hover:shadow-md cursor-pointer text-left"
                        >
                          <div className="flex items-center justify-between w-full mb-2">
                            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary group-hover:scale-105 transition-transform">
                              <Icon className="h-4 w-4" />
                            </div>
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground px-2 py-0.5 rounded-full bg-muted">
                              {card.badge}
                            </span>
                          </div>
                          <span className="text-xs font-semibold text-foreground group-hover:text-primary transition-colors">
                            {card.title}
                          </span>
                          <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                            {card.desc}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                messages.map((m) => (
                  <div
                    key={m.id}
                    className={cn("flex gap-3", m.role === "user" && "flex-row-reverse")}
                  >
                    {m.role === "user" ? (
                      <Avatar className="h-8 w-8 shrink-0 ring-2 ring-primary/20">
                        {userAvatar && <AvatarImage src={userAvatar} alt={userName} />}
                        <AvatarFallback className="bg-foreground text-background text-xs font-semibold">
                          {userInitial}
                        </AvatarFallback>
                      </Avatar>
                    ) : (
                      <div className="h-8 w-8 shrink-0 rounded-full grid place-items-center text-xs font-semibold bg-gradient-to-br from-primary to-indigo-600 text-white shadow-xs">
                        AI
                      </div>
                    )}
                    <div
                      className={cn(
                        "rounded-2xl px-4 py-3.5 shadow-xs transition-all",
                        m.role === "user"
                          ? "max-w-[85%] bg-primary text-primary-foreground"
                          : "max-w-[92%] sm:max-w-[90%] w-full sm:w-auto bg-card border border-border/70",
                      )}
                    >
                      {m.role === "user" ? (
                        <div className="prose prose-sm max-w-none prose-invert prose-p:text-primary-foreground">
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {m.content}
                          </ReactMarkdown>
                        </div>
                      ) : !m.content ? (
                        <ActivityStatusIndicator />
                      ) : (
                        <ArtifactRenderer
                          content={m.content}
                          isStreaming={streaming && m.id === messages[messages.length - 1]?.id}
                          onSendQuery={(query) => void send(query)}
                        />
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="border-t bg-background p-4">
            <div className="max-w-3xl mx-auto">
              {attachedImage && (
                <div className="mb-2 inline-flex items-center gap-2 rounded-lg border bg-card p-2 pr-3 shadow-sm">
                  <img
                    src={attachedImage}
                    alt="attached"
                    className="h-12 w-12 rounded object-cover"
                    loading="lazy"
                    decoding="async"
                  />
                  <span className="text-xs text-muted-foreground">Photo attached</span>
                  <button
                    onClick={() => setAttachedImage(null)}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}
              <div className="relative rounded-2xl border bg-card focus-within:ring-2 focus-within:ring-primary/40">
                <Textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      void send();
                    }
                  }}
                  placeholder="Ask your AI tutor… (Shift+Enter for newline)"
                  rows={2}
                  className="resize-none border-0 focus-visible:ring-0 pl-12 pr-14 bg-transparent"
                  disabled={streaming}
                />
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={onPickPhoto}
                />
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="absolute left-2 bottom-2"
                  onClick={() => {
                    const current = MODELS.find((m) => m.id === model);
                    if (current && !current.vision) {
                      const fallback = MODELS.find((m) => m.vision);
                      if (fallback) {
                        setModel(fallback.id);
                        toast.info(`Switched to ${fallback.label} for photo support`);
                      }
                    }
                    fileInputRef.current?.click();
                  }}
                  disabled={streaming}
                  title={
                    MODELS.find((m) => m.id === model)?.vision
                      ? "Attach a photo"
                      : "Switch to a Vision-capable model to attach photos"
                  }
                >
                  <ImagePlus className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  className="absolute right-2 bottom-2"
                  onClick={() => void send()}
                  disabled={streaming || (!input.trim() && !attachedImage)}
                >
                  {streaming ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                </Button>
              </div>
              <p className="mt-2 text-[10px] text-muted-foreground text-center">
                AI can make mistakes. Verify important information.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Right-Click / Three-Dot Floating Context Menu */}
      {contextMenu && (() => {
        const target = conversations.find((c) => c.id === contextMenu.convoId);
        if (!target) return null;
        const isPinned = orgState.pinnedIds.includes(target.id);
        return (
          <div
            className="fixed z-50 w-52 rounded-xl border border-[#1D4ED8]/25 bg-popover text-popover-foreground shadow-xl p-1.5 space-y-0.5 text-xs"
            style={{ left: contextMenu.x, top: contextMenu.y }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => {
                setRenamingConvoId(target.id);
                setRenameDraft(getDisplayTitle(target));
                setContextMenu(null);
              }}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-accent text-left cursor-pointer"
            >
              <Pencil className="h-3.5 w-3.5 text-[#1D4ED8]" /> Rename Chat
            </button>
            <button
              type="button"
              onClick={() => {
                togglePinChat(target.id);
                setContextMenu(null);
              }}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-accent text-left cursor-pointer"
            >
              {isPinned ? (
                <>
                  <PinOff className="h-3.5 w-3.5 text-[#FF8A45]" /> Unpin Chat
                </>
              ) : (
                <>
                  <Pin className="h-3.5 w-3.5 text-[#FF8A45]" /> Pin to Top
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setTaggingConvoId(target.id);
                setTagDraft("");
                setContextMenu(null);
              }}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-accent text-left cursor-pointer"
            >
              <Tag className="h-3.5 w-3.5 text-[#00A6FB]" /> Add Keyword Tag
            </button>
            <button
              type="button"
              onClick={() => {
                if (orgState.folders.length === 0) {
                  setShowNewFolderInput(true);
                  toast.info("Create a folder first using the sidebar + folder button");
                } else {
                  setMoveMenuConvoId(target.id);
                }
                setContextMenu(null);
              }}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-accent text-left cursor-pointer"
            >
              <FolderInput className="h-3.5 w-3.5 text-[#1D4ED8]" /> Move to Folder
            </button>
            <div className="my-1 border-t border-border/60" />
            <button
              type="button"
              onClick={() => {
                setContextMenu(null);
                void deleteConversation(target.id);
              }}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-destructive/10 text-destructive text-left cursor-pointer font-medium"
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete Chat
            </button>
          </div>
        );
      })()}
    </AppShell>
  );
}
