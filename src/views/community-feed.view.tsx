import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { useServerFn } from "@tanstack/react-start";
import {
  MessageSquare,
  Heart,
  Bookmark,
  Image as ImageIcon,
  Video,
  FileText,
  Send,
  MoreHorizontal,
  Trash2,
  Bold,
  Italic,
  List,
  Heading1,
  Heading2,
  Heading3,
  Heading4,
  Loader2,
  BarChart3,
  Megaphone,
  Check,
  Underline,
  Palette,
  AlignLeft,
  AlignCenter,
  AlignRight,
  ListOrdered,
  Type,
  SmilePlus,
  ChevronDown,
  Highlighter,
  Strikethrough,
  Code,
  Quote,
  Sparkles,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { CommunityChat } from "@/components/CommunityChat";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { FilePreview } from "@/components/FilePreview";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { logDailyUsage } from "@/lib/onboarding.functions";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import UnderlineExt from "@tiptap/extension-underline";
import Highlight from "@tiptap/extension-highlight";
import { TextStyle, FontFamily } from "@tiptap/extension-text-style";
import Color from "@tiptap/extension-color";
import TextAlign from "@tiptap/extension-text-align";

type PollData = { question: string; options: string[] };

export default function CommunityPage() {
  const { user, isAdmin } = useAuth();
  const qc = useQueryClient();
  const logDailyFn = useServerFn(logDailyUsage);
  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => setIsMounted(true), []);
  const [content, setContent] = useState("");
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [expandedPostId, setExpandedPostId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState("");
  const [postType, setPostType] = useState<"post" | "poll" | "announcement">("post");
  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOptions, setPollOptions] = useState<string[]>(["", ""]);
  const [announceTag, setAnnounceTag] = useState("General Update");
  const [feedFilter, setFeedFilter] = useState<"all" | "post" | "poll" | "announcement" | "saved" | "pdf">("all");
  const [searchFeed, setSearchFeed] = useState("");
  const [previewPdfUrl, setPreviewPdfUrl] = useState<string | null>(null);
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editCommentText, setEditCommentText] = useState("");
  const [likedByPost, setLikedByPost] = useState<any | null>(null);

  const [colorOpen, setColorOpen] = useState(false);
  const [highlightOpen, setHighlightOpen] = useState(false);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [headingOpen, setHeadingOpen] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const [customColor, setCustomColor] = useState("");

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        orderedList: {},
        bulletList: {},
        codeBlock: {},
        blockquote: {},
        underline: false,
      }),
      Highlight.configure({ multicolor: true }),
      UnderlineExt,
      TextStyle,
      Color,
      FontFamily,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Placeholder.configure({
        placeholder: "Share your progress, ask a question, or post a resource...",
      }),
    ],
    content: "",
    editorProps: {
      attributes: {
        class:
          "min-h-[100px] w-full resize-none bg-transparent px-2 py-2 text-base outline-none prose prose-sm dark:prose-invert max-w-none focus:outline-none",
      },
    },
    onUpdate: ({ editor }) => {
      setContent(editor.getHTML());
    },
  });

  const { data: profile } = useQuery({
    enabled: !!user,
    queryKey: ["profile", user?.id],
    queryFn: async () => {
      const { data } = await supabase.from("profiles").select("*").eq("id", user!.id).single();
      return data;
    },
  });

  const { data: posts = [], isLoading } = useQuery({
    queryKey: ["community-posts"],
    queryFn: async () => {
      try {
        const { data, error } = await supabase
          .from("posts" as any)
          .select(
            `
            *,
            author:profiles!posts_author_id_fkey (id, full_name, avatar_url),
            likes:post_likes(id, user_id, user:profiles(id, full_name, avatar_url)),
            comments:post_comments(id, content, author_id, created_at, author:profiles(id, full_name, avatar_url)),
            saves:post_saves(id, user_id)
          `,
          )
          .order("created_at", { ascending: false });

        if (error) throw error;

        // Try to get poll_votes separately (table may not exist)
        let pollVotes: any[] = [];
        try {
          const { data: pv } = await supabase
            .from("post_poll_votes" as any)
            .select("id, post_id, user_id, option_index");
          if (pv) pollVotes = pv;
        } catch {}

        // Attach poll_votes to matching posts
        return (data || []).map((post: any) => ({
          ...post,
          poll_votes: pollVotes.filter((v: any) => v.post_id === post.id),
        })) as any[];
      } catch (error: any) {
        console.error("Posts fetch error:", error);
        return [];
      }
    },
  });

  const createPost = async () => {
    const textContent = editor?.getText() || "";
    if (!user) return;
    if (postType === "post" && !textContent.trim() && !mediaFile) return;
    if (
      postType === "poll" &&
      (!pollQuestion.trim() || pollOptions.filter((o) => o.trim()).length < 2)
    )
      return toast.error("Poll needs a question and at least 2 options");

    setIsUploading(true);
    try {
      let mediaUrl = null;
      let mediaType = null;

      if (mediaFile) {
        const fileExt = mediaFile.name.split(".").pop();
        const fileName = `${Math.random().toString(36).substring(2)}-${Date.now()}.${fileExt}`;
        const filePath = `${user.id}/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from("community-uploads")
          .upload(filePath, mediaFile);

        if (uploadError) throw uploadError;

        const {
          data: { publicUrl },
        } = supabase.storage.from("community-uploads").getPublicUrl(filePath);
        mediaUrl = publicUrl;

        if (mediaFile.type.startsWith("image/")) mediaType = "image";
        else if (mediaFile.type.startsWith("video/")) mediaType = "video";
        else mediaType = "pdf";
      }

      const payload: any = {
        author_id: user.id,
        post_type: postType,
      };

      if (postType === "poll") {
        payload.content = JSON.stringify({
          question: pollQuestion.trim(),
          options: pollOptions.filter((o) => o.trim()),
        } as PollData);
      } else {
        const prefixBadge =
          postType === "announcement" && announceTag
            ? `<p><strong>[${announceTag}]</strong></p>`
            : "";
        payload.content = `${prefixBadge}${content.trim()}`;
        payload.media_url = mediaUrl;
        payload.media_type = mediaType;
      }

      const { error } = await supabase.from("posts" as any).insert(payload);
      if (error) throw error;

      setContent("");
      editor?.commands.setContent("");
      setMediaFile(null);
      setPostType("post");
      setPollQuestion("");
      setPollOptions(["", ""]);
      toast.success(postType === "announcement" ? "Announcement posted" : "Post created");
      qc.invalidateQueries({ queryKey: ["community-posts"] });
      logDailyFn({
        data: {
          actions_count: 1,
          features_used: ["community-post"],
          xp_earned: 5,
          notes: "Created a community post",
        },
      }).catch(() => {});
    } catch (error: any) {
      toast.error(error.message || "Failed to create post");
    } finally {
      setIsUploading(false);
    }
  };

  const deletePost = async (postId: string) => {
    if (!window.confirm("Delete this post?")) return;
    const { error } = await supabase
      .from("posts" as any)
      .delete()
      .eq("id", postId);
    if (error) {
      toast.error("Failed to delete post");
    } else {
      toast.success("Post deleted");
      qc.invalidateQueries({ queryKey: ["community-posts"] });
    }
  };

  const toggleLike = async (postId: string, isLiked: boolean) => {
    if (!user) return;
    try {
      if (isLiked) {
        const { error } = await supabase
          .from("post_likes" as any)
          .delete()
          .match({ post_id: postId, user_id: user.id });
        if (error) return toast.error("Failed to unlike post");
      } else {
        const { error } = await supabase
          .from("post_likes" as any)
          .insert({ post_id: postId, user_id: user.id });
        if (error) return toast.error("Failed to like post");
      }
      qc.invalidateQueries({ queryKey: ["community-posts"] });
    } catch (err: any) {
      toast.error(err?.message || "Failed to toggle like");
    }
  };

  const toggleSave = async (postId: string, isSaved: boolean) => {
    if (!user) return;
    try {
      if (isSaved) {
        const { error } = await supabase
          .from("post_saves" as any)
          .delete()
          .match({ post_id: postId, user_id: user.id });
        if (error) return toast.error("Failed to unsave post");
      } else {
        const { error } = await supabase
          .from("post_saves" as any)
          .insert({ post_id: postId, user_id: user.id });
        if (error) return toast.error("Failed to save post");
      }
      qc.invalidateQueries({ queryKey: ["community-posts"] });
    } catch (err: any) {
      toast.error(err?.message || "Failed to toggle save");
    }
  };

  const addComment = async (postId: string) => {
    if (!user || !commentText.trim()) return;
    const { error } = await supabase.from("post_comments" as any).insert({
      post_id: postId,
      author_id: user.id,
      content: commentText.trim(),
    });
    if (error) {
      toast.error(error.message || "Failed to add comment");
    } else {
      setCommentText("");
      qc.invalidateQueries({ queryKey: ["community-posts"] });
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="flex items-center gap-3 mb-6">
        <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-[#1D4ED8] to-[#1E40AF] grid place-items-center shadow-lg relative overflow-hidden">
          <div className="absolute inset-0 bg-white/10 hover:bg-transparent transition-colors" />
          <MessageSquare className="h-6 w-6 text-white drop-shadow-md" />
        </div>
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold tracking-tight">
            Community Hub
          </h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            Connect, share code, PDF notes, polls &amp; builder updates
          </p>
        </div>
      </div>

      {/* Create Post Box */}
      <div className="bg-card/85 backdrop-blur-md rounded-3xl border border-[#DBEAFE] dark:border-border p-5 sm:p-6 mb-6 shadow-sm focus-within:shadow-md focus-within:ring-1 focus-within:ring-[#1D4ED8]/40 transition-all">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setPostType("post")}
              className={cn(
                "text-xs px-3.5 py-1.5 rounded-full border font-semibold transition cursor-pointer",
                postType === "post"
                  ? "bg-[#1D4ED8] text-white border-[#1D4ED8] shadow-xs"
                  : "hover:bg-accent border-border/70",
              )}
            >
              <MessageSquare className="h-3.5 w-3.5 inline mr-1.5" /> Post
            </button>
            <button
              type="button"
              onClick={() => setPostType("poll")}
              className={cn(
                "text-xs px-3.5 py-1.5 rounded-full border font-semibold transition cursor-pointer",
                postType === "poll"
                  ? "bg-[#1D4ED8] text-white border-[#1D4ED8] shadow-xs"
                  : "hover:bg-accent border-border/70",
              )}
            >
              <BarChart3 className="h-3.5 w-3.5 inline mr-1.5" /> Poll
            </button>
            <button
              type="button"
              onClick={() => setPostType("announcement")}
              className={cn(
                "text-xs px-3.5 py-1.5 rounded-full border font-semibold transition cursor-pointer",
                postType === "announcement"
                  ? "bg-[#FF8A45] text-white border-[#FF8A45] shadow-xs"
                  : "hover:bg-accent border-border/70",
              )}
            >
              <Megaphone className="h-3.5 w-3.5 inline mr-1.5" /> Announce
            </button>
          </div>
          {postType === "announcement" && (
            <select
              value={announceTag}
              onChange={(e) => setAnnounceTag(e.target.value)}
              aria-label="Announcement category"
              className="h-8 rounded-full border border-[#FF8A45]/40 bg-[#FF8A45]/10 px-3 text-xs font-semibold text-orange-700 dark:text-orange-300 cursor-pointer"
            >
              <option value="General Update">General Update</option>
              <option value="Study Group">Study Group</option>
              <option value="Workshop / AMA">Workshop / AMA</option>
              <option value="Project Showcase">Project Showcase</option>
              <option value="Hiring / Opportunity">Hiring / Opportunity</option>
            </select>
          )}
        </div>
        <div className="flex gap-4">
          <Avatar className="h-12 w-12 mt-1 border-2 border-background shadow-sm ring-2 ring-primary/10">
            <AvatarImage src={profile?.avatar_url || ""} />
            <AvatarFallback className="bg-primary/5 text-primary font-semibold">
              {profile?.full_name?.charAt(0) || user?.email?.charAt(0)}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            {postType === "poll" ? (
              <div className="space-y-4 mb-3">
                <Input
                  value={pollQuestion}
                  onChange={(e) => setPollQuestion(e.target.value)}
                  placeholder="Ask a question..."
                  className="font-medium"
                />
                {pollOptions.map((opt, i) => (
                  <div key={i} className="flex gap-2 items-center">
                    <Input
                      value={opt}
                      onChange={(e) => {
                        const next = [...pollOptions];
                        next[i] = e.target.value;
                        setPollOptions(next);
                      }}
                      placeholder={`Option ${i + 1}`}
                    />
                    {pollOptions.length > 2 && (
                      <button
                        onClick={() => setPollOptions(pollOptions.filter((_, idx) => idx !== i))}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPollOptions([...pollOptions, ""])}
                >
                  + Add option
                </Button>
                <div className="flex justify-end pt-2">
                  <Button
                    onClick={createPost}
                    disabled={
                      isUploading ||
                      !pollQuestion.trim() ||
                      pollOptions.filter((o) => o.trim()).length < 2
                    }
                    className="rounded-full px-8 shadow-sm"
                  >
                    {isUploading ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Posting...
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4 mr-2" /> Post
                      </>
                    )}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="bg-transparent mb-2">
                <EditorContent
                  editor={editor}
                  className="cursor-text"
                  onClick={() => editor?.commands.focus()}
                />
              </div>
            )}

            {mediaFile && postType !== "poll" && (
              <div className="mb-4 rounded-xl border border-[#DBEAFE] dark:border-border bg-muted/40 p-2.5 flex items-center justify-between gap-3 max-w-md">
                <div className="flex items-center gap-2.5 min-w-0">
                  {mediaFile.type.startsWith("image/") ? (
                    <img
                      src={URL.createObjectURL(mediaFile)}
                      alt={mediaFile.name}
                      className="h-11 w-11 rounded-lg object-cover border shrink-0"
                    />
                  ) : (
                    <div className="h-10 w-10 rounded-lg bg-[#1D4ED8]/12 text-[#1D4ED8] grid place-items-center shrink-0">
                      <FileText className="h-5 w-5" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-semibold truncate text-foreground">
                      {mediaFile.name}
                    </div>
                    <div className="text-[10px] font-mono text-muted-foreground">
                      {(mediaFile.size / 1024).toFixed(0)} KB · Ready to attach
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMediaFile(null)}
                  className="text-muted-foreground hover:text-destructive rounded-full p-1.5 transition-colors cursor-pointer shrink-0"
                  aria-label="Remove attachment"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            )}

            {postType !== "poll" && (
              <div className="flex flex-col gap-3 border-t pt-3">
                <div className="flex flex-wrap items-center gap-0.5 sm:gap-1">
                  <div className="flex items-center gap-0.5 pr-2 mr-1 border-r">
                    <button
                      type="button"
                      onClick={() => editor?.chain().focus().toggleBold().run()}
                      className={`p-2 min-h-[36px] min-w-[36px] rounded-lg transition-colors ${editor?.isActive("bold") ? "bg-primary/10 text-primary font-bold" : "text-muted-foreground hover:bg-accent hover:text-foreground"}`}
                      title="Bold (Ctrl+B)"
                    >
                      <Bold className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => editor?.chain().focus().toggleItalic().run()}
                      className={`p-2 min-h-[36px] min-w-[36px] rounded-lg transition-colors ${editor?.isActive("italic") ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-accent hover:text-foreground"}`}
                      title="Italic (Ctrl+I)"
                    >
                      <Italic className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => editor?.chain().focus().toggleUnderline().run()}
                      className={`p-2 min-h-[36px] min-w-[36px] rounded-lg transition-colors ${editor?.isActive("underline") ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-accent hover:text-foreground"}`}
                      title="Underline (Ctrl+U)"
                    >
                      <Underline className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => editor?.chain().focus().toggleStrike().run()}
                      className={`p-2 min-h-[36px] min-w-[36px] rounded-lg transition-colors ${editor?.isActive("strike") ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-accent hover:text-foreground"}`}
                      title="Strikethrough"
                    >
                      <Strikethrough className="h-4 w-4" />
                    </button>

                    {/* Text Highlighter */}
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setHighlightOpen(!highlightOpen)}
                        className={`p-2 min-h-[36px] min-w-[36px] rounded-lg transition-colors ${editor?.isActive("highlight") ? "bg-amber-500/20 text-amber-600 dark:text-amber-400 font-bold" : "text-muted-foreground hover:bg-accent hover:text-foreground"}`}
                        title="Text Highlighter"
                      >
                        <Highlighter className="h-4 w-4" />
                      </button>
                      {highlightOpen && (
                        <div
                          className="absolute top-full left-0 mt-1 z-50 p-2 rounded-xl border bg-popover shadow-xl flex items-center gap-1.5"
                          onMouseLeave={() => setHighlightOpen(false)}
                        >
                          {[
                            { color: "#fef08a", label: "Yellow" },
                            { color: "#a7f3d0", label: "Mint" },
                            { color: "#bae6fd", label: "Sky" },
                            { color: "#fed7aa", label: "Peach" },
                            { color: "#fbcfe8", label: "Pink" },
                          ].map((h) => (
                            <button
                              key={h.color}
                              type="button"
                              title={h.label}
                              onClick={() => {
                                editor?.chain().focus().toggleHighlight({ color: h.color }).run();
                                setHighlightOpen(false);
                              }}
                              className="w-6 h-6 rounded-full border border-black/10 hover:scale-110 transition-transform shadow-xs cursor-pointer"
                              style={{ backgroundColor: h.color }}
                            />
                          ))}
                          <button
                            type="button"
                            title="Remove Highlight"
                            onClick={() => {
                              editor?.chain().focus().unsetHighlight().run();
                              setHighlightOpen(false);
                            }}
                            className="px-2 py-0.5 text-[10px] font-semibold text-muted-foreground hover:text-destructive transition-colors ml-1 border rounded cursor-pointer"
                          >
                            Clear
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Headings */}
                  <div className="flex items-center gap-0.5 pr-2 mr-1 border-r">
                    <button
                      type="button"
                      onClick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()}
                      className={`p-2 min-h-[36px] min-w-[36px] rounded-lg transition-colors ${editor?.isActive("heading", { level: 1 }) ? "bg-primary/10 text-primary font-bold" : "text-muted-foreground hover:bg-accent hover:text-foreground"}`}
                      title="Heading 1"
                    >
                      <Heading1 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
                      className={`p-2 min-h-[36px] min-w-[36px] rounded-lg transition-colors ${editor?.isActive("heading", { level: 2 }) ? "bg-primary/10 text-primary font-bold" : "text-muted-foreground hover:bg-accent hover:text-foreground"}`}
                      title="Heading 2"
                    >
                      <Heading2 className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Lists: Ordered & Unordered */}
                  <div className="flex items-center gap-0.5 pr-2 mr-1 border-r">
                    <button
                      type="button"
                      onClick={() => editor?.chain().focus().toggleBulletList().run()}
                      className={`p-2 min-h-[36px] min-w-[36px] rounded-lg transition-colors ${editor?.isActive("bulletList") ? "bg-primary/10 text-primary font-bold" : "text-muted-foreground hover:bg-accent hover:text-foreground"}`}
                      title="Bullet List (Unordered)"
                    >
                      <List className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => editor?.chain().focus().toggleOrderedList().run()}
                      className={`p-2 min-h-[36px] min-w-[36px] rounded-lg transition-colors ${editor?.isActive("orderedList") ? "bg-primary/10 text-primary font-bold" : "text-muted-foreground hover:bg-accent hover:text-foreground"}`}
                      title="Numbered List (Ordered)"
                    >
                      <ListOrdered className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Code & Quote */}
                  <div className="flex items-center gap-0.5 pr-2 mr-1 border-r">
                    <button
                      type="button"
                      onClick={() => editor?.chain().focus().toggleCodeBlock().run()}
                      className={`p-2 min-h-[36px] min-w-[36px] rounded-lg transition-colors ${editor?.isActive("codeBlock") ? "bg-primary/10 text-primary font-bold" : "text-muted-foreground hover:bg-accent hover:text-foreground"}`}
                      title="Code Block"
                    >
                      <Code className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => editor?.chain().focus().toggleBlockquote().run()}
                      className={`p-2 min-h-[36px] min-w-[36px] rounded-lg transition-colors ${editor?.isActive("blockquote") ? "bg-primary/10 text-primary font-bold" : "text-muted-foreground hover:bg-accent hover:text-foreground"}`}
                      title="Blockquote"
                    >
                      <Quote className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Alignment */}
                  <div className="flex items-center gap-0.5 pr-2 mr-1 border-r">
                    <button
                      type="button"
                      onClick={() => editor?.chain().focus().setTextAlign("left").run()}
                      className={`p-1.5 rounded-lg transition-colors ${editor?.isActive({ textAlign: "left" }) ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-accent hover:text-foreground"}`}
                      title="Align Left"
                    >
                      <AlignLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => editor?.chain().focus().setTextAlign("center").run()}
                      className={`p-1.5 rounded-lg transition-colors ${editor?.isActive({ textAlign: "center" }) ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-accent hover:text-foreground"}`}
                      title="Align Center"
                    >
                      <AlignCenter className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => editor?.chain().focus().setTextAlign("right").run()}
                      className={`p-1.5 rounded-lg transition-colors ${editor?.isActive({ textAlign: "right" }) ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-accent hover:text-foreground"}`}
                      title="Align Right"
                    >
                      <AlignRight className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Color picker */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setColorOpen(!colorOpen)}
                      className={`p-1.5 rounded-lg transition-colors ${colorOpen ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-accent hover:text-foreground"}`}
                      title="Text Color"
                    >
                      <Palette className="h-4 w-4" />
                    </button>
                    {colorOpen && (
                      <div
                        className="absolute top-full left-1/2 -translate-x-1/2 mt-1 z-50 p-2 rounded-lg border bg-popover shadow-lg w-44 max-w-[90vw]"
                        onMouseLeave={() => setColorOpen(false)}
                      >
                        <div className="grid grid-cols-7 gap-1 mb-2">
                          {[
                            "#000000",
                            "#1D4ED8",
                            "#ef4444",
                            "#f97316",
                            "#eab308",
                            "#22c55e",
                            "#06b6d4",
                            "#3b82f6",
                            "#8b5cf6",
                            "#ec4899",
                            "#14b8a6",
                            "#a855f7",
                            "#f43f5e",
                            "#84cc16",
                            "#0ea5e9",
                            "#64748b",
                            "#dc2626",
                            "#d97706",
                            "#7c3aed",
                            "#059669",
                            "#0284c7",
                          ].map((c) => (
                            <button
                              key={c}
                              type="button"
                              onClick={() => {
                                editor?.chain().focus().setColor(c).run();
                                setColorOpen(false);
                              }}
                              className="h-8 w-8 rounded-full border shrink-0 cursor-pointer"
                              style={{ backgroundColor: c }}
                              title={c}
                            />
                          ))}
                        </div>
                        <div className="flex items-center gap-1 border-t pt-1.5">
                          <Input
                            type="color"
                            value={customColor || "#000000"}
                            onChange={(e) => {
                              setCustomColor(e.target.value);
                              editor?.chain().focus().setColor(e.target.value).run();
                            }}
                            className="!w-8 !h-8 !p-0.5 border rounded cursor-pointer"
                          />
                          <Input
                            value={customColor}
                            onChange={(e) => {
                              setCustomColor(e.target.value);
                              if (e.target.value.match(/^#[0-9a-fA-F]{6}$/))
                                editor?.chain().focus().setColor(e.target.value).run();
                            }}
                            placeholder="#hex"
                            className="h-8 text-[10px] flex-1"
                            maxLength={7}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Font size */}
                  <div className="flex items-center gap-0.5">
                    <input
                      type="number"
                      min="8"
                      max="72"
                      defaultValue="16"
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        if (v >= 8 && v <= 72)
                          editor
                            ?.chain()
                            .focus()
                            .setMark("textStyle", { fontSize: v + "px" })
                            .run();
                      }}
                      className="w-12 h-7 p-0.5 rounded text-[10px] bg-transparent border text-center text-muted-foreground [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      title="Font Size (px)"
                    />
                    <span className="text-[10px] text-muted-foreground">px</span>
                  </div>

                  {/* Font family */}
                  <select
                    onChange={(e) => editor?.chain().focus().setFontFamily(e.target.value).run()}
                    className="p-1 rounded text-[10px] bg-transparent border text-muted-foreground cursor-pointer hover:text-foreground max-w-[80px]"
                    title="Font Family"
                  >
                    <option value="Inter">Inter</option>
                    <option value="Arial">Arial</option>
                    <option value="Georgia">Georgia</option>
                    <option value="monospace">Monospace</option>
                    <option value="Times New Roman">Times</option>
                    <option value="Courier New">Courier</option>
                    <option value="Verdana">Verdana</option>
                    <option value="Trebuchet MS">Trebuchet</option>
                    <option value="Impact">Impact</option>
                    <option value="Comic Sans MS">Comic Sans</option>
                  </select>

                  {/* Emoji & Stickers Picker */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setEmojiOpen(!emojiOpen)}
                      className={`p-1.5 rounded-lg transition-colors ${emojiOpen ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-accent hover:text-foreground"}`}
                      title="Emoji & Stickers"
                    >
                      <SmilePlus className="h-4 w-4" />
                    </button>
                    {emojiOpen && (
                      <div
                        className="absolute top-full left-1/2 -translate-x-1/2 mt-1 z-50 p-3 rounded-xl border bg-popover shadow-xl w-72 max-w-[90vw] space-y-3"
                        onMouseLeave={() => setEmojiOpen(false)}
                      >
                        <div>
                          <p className="text-[10px] font-semibold text-muted-foreground mb-1.5 uppercase tracking-wider">
                            Reaction Stickers:
                          </p>
                          <div className="flex flex-wrap gap-1">
                            {[
                              { label: "🚀 Shipped", text: " 🚀 **[Shipped]** " },
                              { label: "💡 Idea", text: " 💡 **[Idea]** " },
                              { label: "🎉 Kudos", text: " 🎉 **[Kudos]** " },
                              { label: "🔥 Trending", text: " 🔥 **[Trending]** " },
                              { label: "💻 Code", text: " 💻 **[Code]** " },
                              { label: "🧠 Deep Dive", text: " 🧠 **[Deep Dive]** " },
                              { label: "🏆 Win", text: " 🏆 **[Milestone]** " },
                              { label: "💯 100%", text: " 💯 **[100%]** " },
                            ].map((s) => (
                              <button
                                key={s.label}
                                type="button"
                                onClick={() => {
                                  editor?.chain().focus().insertContent(s.text).run();
                                  setEmojiOpen(false);
                                }}
                                className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-muted hover:bg-primary/10 hover:text-primary transition-colors cursor-pointer border border-border/50"
                              >
                                {s.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <p className="text-[10px] font-semibold text-muted-foreground mb-1.5 uppercase tracking-wider">
                            Emojis:
                          </p>
                          <div className="grid grid-cols-8 gap-0.5">
                            {[
                              "👍", "❤️", "🎉", "🔥", "⭐", "✅", "💯", "🚀",
                              "💻", "📚", "🎯", "💡", "🙏", "👏", "✨", "🌟",
                              "🙌", "💪", "🎓", "🛠️", "⚡", "🤝", "👀", "💎",
                            ].map((e) => (
                              <button
                                key={e}
                                type="button"
                                onClick={() => {
                                  editor?.chain().focus().insertContent(e).run();
                                  setEmojiOpen(false);
                                }}
                                className="hover:bg-accent rounded p-1 text-lg leading-none cursor-pointer text-center"
                              >
                                {e}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1 pl-2 border-l">
                    <label
                      className="p-1.5 text-indigo-500 hover:bg-indigo-500/10 rounded-lg cursor-pointer transition-colors"
                      title="Add Image"
                    >
                      <ImageIcon className="h-4 w-4" />
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => setMediaFile(e.target.files?.[0] || null)}
                      />
                    </label>
                    <label
                      className="p-1.5 text-rose-500 hover:bg-rose-500/10 rounded-lg cursor-pointer transition-colors"
                      title="Add Video"
                    >
                      <Video className="h-4 w-4" />
                      <input
                        type="file"
                        accept="video/*"
                        className="hidden"
                        onChange={(e) => setMediaFile(e.target.files?.[0] || null)}
                      />
                    </label>
                    <label
                      className="p-1.5 text-amber-500 hover:bg-amber-500/10 rounded-lg cursor-pointer transition-colors"
                      title="Add Document"
                    >
                      <FileText className="h-4 w-4" />
                      <input
                        type="file"
                        accept=".pdf,.doc,.docx"
                        className="hidden"
                        onChange={(e) => setMediaFile(e.target.files?.[0] || null)}
                      />
                    </label>
                  </div>
                </div>

                <Button
                  onClick={createPost}
                  disabled={
                    isUploading || (postType === "post" && !editor?.getText().trim() && !mediaFile)
                  }
                  className="rounded-full px-6 sm:px-8 w-full sm:w-auto self-stretch sm:self-end shadow-sm bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold cursor-pointer"
                >
                  {isUploading ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Posting...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4 mr-2" />{" "}
                      {postType === "announcement" ? "Announce" : "Post"}
                    </>
                  )}
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Feed Filter Bar & Search */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: "all", label: "All" },
              { id: "post", label: "Posts" },
              { id: "poll", label: "Polls" },
              { id: "announcement", label: "Announcements" },
              { id: "pdf", label: "PDF / Docs" },
              { id: "saved", label: "Saved" },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFeedFilter(f.id)}
              className={cn(
                "px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer",
                feedFilter === f.id
                  ? "bg-[#1D4ED8] text-white border-[#1D4ED8]"
                  : "bg-card text-muted-foreground hover:text-foreground border-border/70",
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
        <Input
          value={searchFeed}
          onChange={(e) => setSearchFeed(e.target.value)}
          placeholder="Search posts..."
          className="h-8 w-full sm:w-52 rounded-full text-xs"
        />
      </div>

      {/* Feed */}
      <div className="space-y-6">
        {isLoading ? (
          <div className="space-y-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-card rounded-3xl border shadow-sm p-6 space-y-4">
                <div className="flex gap-4">
                  <Skeleton className="h-12 w-12 rounded-full" />
                  <div className="space-y-2 flex-1 pt-1">
                    <Skeleton className="h-4 w-[150px]" />
                    <Skeleton className="h-3 w-[100px]" />
                  </div>
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-[90%]" />
                  <Skeleton className="h-4 w-[80%]" />
                </div>
                <div className="flex gap-4 pt-4 border-t border-border/50">
                  <Skeleton className="h-5 w-5" />
                  <Skeleton className="h-5 w-5" />
                  <Skeleton className="h-5 w-5 ml-auto" />
                </div>
              </div>
            ))}
          </div>
        ) : posts.filter((p) => {
            if (feedFilter === "saved" && !p.saves?.some((s: any) => s.user_id === user?.id)) return false;
            if (feedFilter === "pdf" && p.media_type !== "pdf") return false;
            if (["post", "poll", "announcement"].includes(feedFilter) && (p.post_type || "post") !== feedFilter) return false;
            if (searchFeed.trim()) {
              const q = searchFeed.toLowerCase();
              const hay = `${p.content || ""} ${p.author?.full_name || ""}`.toLowerCase();
              if (!hay.includes(q)) return false;
            }
            return true;
          }).length === 0 ? (
          <div className="text-center py-20 text-muted-foreground">
            <MessageSquare className="h-12 w-12 mx-auto mb-4 opacity-20" />
            <p className="text-lg">No matching posts yet.</p>
          </div>
        ) : (
          posts
            .filter((p) => {
              if (feedFilter === "saved" && !p.saves?.some((s: any) => s.user_id === user?.id)) return false;
              if (feedFilter === "pdf" && p.media_type !== "pdf") return false;
              if (["post", "poll", "announcement"].includes(feedFilter) && (p.post_type || "post") !== feedFilter) return false;
              if (searchFeed.trim()) {
                const q = searchFeed.toLowerCase();
                const hay = `${p.content || ""} ${p.author?.full_name || ""}`.toLowerCase();
                if (!hay.includes(q)) return false;
              }
              return true;
            })
            .map((post) => {
            const isLiked = post.likes?.some((l: any) => l.user_id === user?.id);
            const isSaved = post.saves?.some((s: any) => s.user_id === user?.id);
            const isPoll = post.post_type === "poll";
            const isAnnouncement = post.post_type === "announcement";
            let pollData: PollData | null = null;
            if (isPoll && post.content) {
              try {
                pollData = JSON.parse(post.content);
              } catch {}
            }

            return (
              <article
                key={post.id}
                className={cn(
                  "bg-card rounded-3xl border shadow-sm p-6 transition-all hover:shadow-lg hover:-translate-y-0.5",
                  isAnnouncement
                    ? "border-primary/40 ring-1 ring-primary/20 bg-primary/[0.02]"
                    : "border-border/50",
                )}
              >
                <div className="flex items-start justify-between">
                  <div className="flex gap-3.5 mb-5">
                    <Avatar className="h-10 w-10 border-2 border-background shadow-sm">
                      <AvatarImage src={post.author?.avatar_url} />
                      <AvatarFallback className="font-medium">
                        {post.author?.full_name?.charAt(0) || "U"}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <div className="font-semibold flex items-center gap-2">
                        {post.author?.full_name || "Anonymous User"}
                        {isAnnouncement && (
                          <Badge className="text-[10px] h-5">
                            <Megaphone className="h-3 w-3 mr-1" /> Announcement
                          </Badge>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
                      </div>
                    </div>
                  </div>
                  {(user?.id === post.author_id || isAdmin) && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground"
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {user?.id === post.author_id && post.post_type !== "poll" && (
                          <DropdownMenuItem
                            onClick={() => {
                              setEditingPostId(post.id);
                              setEditContent(post.content);
                            }}
                          >
                            <FileText className="h-4 w-4 mr-2" /> Edit Post
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem
                          className="text-destructive focus:bg-destructive/10"
                          onClick={() => deletePost(post.id)}
                        >
                          <Trash2 className="h-4 w-4 mr-2" /> Delete Post
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </div>

                {isPoll && pollData ? (
                  <PollRenderer
                    postId={post.id}
                    pollData={pollData}
                    votes={post.poll_votes ?? []}
                    userId={user?.id}
                  />
                ) : editingPostId === post.id ? (
                  <div className="mb-4 space-y-2">
                    <Textarea
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                      rows={4}
                    />
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={async () => {
                          if (!editContent.trim()) return toast.error("Content cannot be empty");
                          const { error } = await supabase
                            .from("posts" as any)
                            .update({ content: editContent.trim() })
                            .eq("id", post.id);
                          if (error) return toast.error(error.message);
                          toast.success("Post updated");
                          setEditingPostId(null);
                          qc.invalidateQueries({ queryKey: ["community-posts"] });
                        }}
                      >
                        Save
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => setEditingPostId(null)}>
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div
                    className="text-sm prose prose-sm dark:prose-invert max-w-none mb-4"
                    dangerouslySetInnerHTML={{ __html: post.content }}
                  />
                )}

                {post.media_url && (
                  <div className="mb-4 rounded-xl overflow-hidden bg-accent/30 border">
                    {post.media_type === "image" && (
                      <img
                        src={post.media_url}
                        alt="Post media"
                        className="max-h-[500px] w-full object-contain"
                        loading="lazy"
                        decoding="async"
                      />
                    )}
                    {post.media_type === "video" && isMounted && (
                      <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black">
                        <video
                          src={post.media_url}
                          controls
                          className="w-full h-full object-cover"
                          controlsList="nodownload"
                        />
                      </div>
                    )}
                    {post.media_type === "pdf" && (
                      <div className="h-[460px] flex flex-col">
                        <FilePreview url={post.media_url} />
                      </div>
                    )}
                  </div>
                )}

                {!isPoll && (
                  <div className="flex items-center gap-6 pt-4 border-t border-border/50 text-muted-foreground mt-2">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => toggleLike(post.id, isLiked)}
                        aria-label={isLiked ? "Unlike post" : "Like post"}
                        className={`p-1.5 rounded-lg hover:text-rose-500 hover:bg-rose-500/10 transition-colors group cursor-pointer ${isLiked ? "text-rose-500 font-medium" : ""}`}
                      >
                        <Heart
                          className={`h-5 w-5 transition-transform group-hover:scale-110 ${isLiked ? "fill-current scale-110" : ""}`}
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if ((post.likes?.length || 0) > 0) {
                            setLikedByPost(post);
                          }
                        }}
                        className="text-xs sm:text-sm font-medium hover:underline text-muted-foreground hover:text-foreground cursor-pointer px-1 py-0.5 rounded"
                        title="View who liked this post"
                      >
                        {post.likes?.length || 0} {post.likes?.length === 1 ? "like" : "likes"}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setExpandedPostId(expandedPostId === post.id ? null : post.id)}
                      className="flex items-center gap-1.5 hover:text-indigo-500 transition-colors group cursor-pointer"
                    >
                      <MessageSquare className="h-5 w-5 transition-transform group-hover:scale-110" />
                      <span className="text-sm">{post.comments?.length || 0}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleSave(post.id, isSaved)}
                      className={`flex items-center gap-1.5 ml-auto hover:text-amber-500 transition-colors group cursor-pointer ${isSaved ? "text-amber-500 font-medium" : ""}`}
                    >
                      <Bookmark
                        className={`h-5 w-5 transition-transform group-hover:scale-110 ${isSaved ? "fill-current" : ""}`}
                      />
                    </button>
                  </div>
                )}

                {expandedPostId === post.id && (
                  <div className="mt-4 pt-4 border-t space-y-4">
                    {post.comments?.length > 0 ? (
                      <div className="space-y-3">
                        {post.comments.map((comment: any) => {
                          const isCommentAuthor = user?.id === comment.author_id;
                          return (
                            <div key={comment.id} className="flex gap-2 text-sm group">
                              <Avatar className="h-6 w-6 mt-0.5 shrink-0">
                                <AvatarImage src={comment.author?.avatar_url} />
                                <AvatarFallback>
                                  {comment.author?.full_name?.charAt(0) || "U"}
                                </AvatarFallback>
                              </Avatar>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-0.5">
                                  <span className="text-xs font-semibold">
                                    {comment.author?.full_name || "User"}
                                  </span>
                                  <span className="text-[10px] text-muted-foreground">
                                    {comment.created_at
                                      ? formatDistanceToNow(new Date(comment.created_at), {
                                          addSuffix: true,
                                        })
                                      : ""}
                                  </span>
                                  {(isCommentAuthor || isAdmin) && (
                                    <div className="ml-auto flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                      {isCommentAuthor && (
                                        <button
                                          onClick={() => {
                                            setEditingCommentId(comment.id);
                                            setEditCommentText(comment.content);
                                          }}
                                          className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-accent"
                                          title="Edit"
                                        >
                                          <FileText className="h-3 w-3" />
                                        </button>
                                      )}
                                      <button
                                        onClick={async () => {
                                          if (!window.confirm("Delete this comment?")) return;
                                          const { error } = await supabase
                                            .from("post_comments" as any)
                                            .delete()
                                            .eq("id", comment.id);
                                          if (error) return toast.error(error.message);
                                          qc.invalidateQueries({ queryKey: ["community-posts"] });
                                        }}
                                        className="p-1 rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                                        title="Delete"
                                      >
                                        <Trash2 className="h-3 w-3" />
                                      </button>
                                    </div>
                                  )}
                                </div>
                                {editingCommentId === comment.id ? (
                                  <div className="space-y-1.5">
                                    <Textarea
                                      value={editCommentText}
                                      onChange={(e) => setEditCommentText(e.target.value)}
                                      rows={2}
                                      className="min-h-[60px]"
                                    />
                                    <div className="flex gap-1.5">
                                      <Button
                                        size="sm"
                                        className="h-7 text-xs"
                                        onClick={async () => {
                                          if (!editCommentText.trim())
                                            return toast.error("Comment cannot be empty");
                                          const { error } = await supabase
                                            .from("post_comments" as any)
                                            .update({ content: editCommentText.trim() })
                                            .eq("id", comment.id);
                                          if (error) return toast.error(error.message);
                                          toast.success("Comment updated");
                                          setEditingCommentId(null);
                                          qc.invalidateQueries({ queryKey: ["community-posts"] });
                                        }}
                                      >
                                        Save
                                      </Button>
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        className="h-7 text-xs"
                                        onClick={() => setEditingCommentId(null)}
                                      >
                                        Cancel
                                      </Button>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="bg-accent/30 rounded-lg p-2.5">
                                    <p className="text-muted-foreground whitespace-pre-wrap">
                                      {comment.content || "..."}
                                    </p>
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground text-center py-2">
                        No comments yet. Start the conversation!
                      </p>
                    )}
                    <div className="flex gap-2 items-end">
                      <Textarea
                        value={commentText}
                        onChange={(e) => setCommentText(e.target.value)}
                        placeholder="Write a comment..."
                        className="min-h-[40px] h-[40px] resize-none"
                      />
                      <Button
                        size="sm"
                        onClick={() => addComment(post.id)}
                        disabled={!commentText.trim()}
                      >
                        Post
                      </Button>
                    </div>
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>

      {/* Community Real-Time Chat */}
      <div className="mt-10">
        <CommunityChat />
      </div>

      {/* Liked By Popup Dialog */}
      {likedByPost && (
        <Dialog open={!!likedByPost} onOpenChange={(open) => !open && setLikedByPost(null)}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-base font-semibold">
                <Heart className="h-4 w-4 fill-rose-500 text-rose-500" />
                Liked by ({likedByPost.likes?.length || 0})
              </DialogTitle>
            </DialogHeader>
            <div className="max-h-72 overflow-y-auto space-y-3 pt-2 pr-1">
              {(!likedByPost.likes || likedByPost.likes.length === 0) ? (
                <p className="text-sm text-muted-foreground py-6 text-center">No likes on this post yet.</p>
              ) : (
                likedByPost.likes.map((likeItem: any, idx: number) => {
                  const liker = likeItem.user;
                  const likerName = liker?.full_name || "Community Member";
                  return (
                    <div
                      key={likeItem.id || likeItem.user_id || idx}
                      className="flex items-center justify-between gap-3 p-2 rounded-xl hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar className="h-9 w-9 border border-border/60 shrink-0">
                          <AvatarImage src={liker?.avatar_url} />
                          <AvatarFallback className="font-semibold text-xs bg-primary/10 text-primary">
                            {likerName.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-foreground truncate">
                            {likerName}
                          </div>
                          <div className="text-[11px] text-muted-foreground truncate">
                            Foundation Engineer
                          </div>
                        </div>
                      </div>
                      <Badge variant="outline" className="text-[10px] text-muted-foreground border-border/60 shrink-0">
                        Learner
                      </Badge>
                    </div>
                  );
                })
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

function PollRenderer({
  postId,
  pollData,
  votes,
  userId,
}: {
  postId: string;
  pollData: PollData;
  votes: any[];
  userId?: string;
}) {
  const qc = useQueryClient();
  const userVote = userId ? votes.find((v: any) => v.user_id === userId) : null;
  const totalVotes = votes.length;
  const maxCount = Math.max(
    ...pollData.options.map((_, i) => votes.filter((v: any) => v.option_index === i).length),
    1,
  );

  const castVote = async (optionIndex: number) => {
    if (!userId || userVote) return;
    const { error } = await supabase
      .from("post_poll_votes" as any)
      .insert({ post_id: postId, user_id: userId, option_index: optionIndex });
    if (error) return toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["community-posts"] });
  };

  const removeVote = async () => {
    if (!userId || !userVote) return;
    const { error } = await supabase
      .from("post_poll_votes" as any)
      .delete()
      .match({ post_id: postId, user_id: userId });
    if (!error) qc.invalidateQueries({ queryKey: ["community-posts"] });
  };

  return (
    <div className="mb-4 space-y-2">
      <p className="font-semibold text-sm">{pollData.question}</p>
      <div className="space-y-1.5">
        {pollData.options.map((option, i) => {
          const count = votes.filter((v: any) => v.option_index === i).length;
          const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
          const isMyVote = userVote?.option_index === i;
          return (
            <button
              key={i}
              onClick={() => castVote(i)}
              disabled={!!userVote}
              className={cn(
                "relative w-full text-left p-3 rounded-xl border transition-all overflow-hidden",
                isMyVote
                  ? "border-primary bg-primary/5 font-medium"
                  : "hover:bg-accent/50 border-border/60",
                !!userVote ? "cursor-default" : "cursor-pointer",
              )}
            >
              <div
                className="absolute inset-0 transition-all"
                style={{
                  width: `${pct}%`,
                  background: isMyVote ? "var(--primary-50, #eef2ff)" : "var(--accent-50, #f5f5f5)",
                }}
              />
              <div className="relative flex items-center justify-between">
                <span className="text-sm flex items-center gap-2">
                  {isMyVote && <Check className="h-4 w-4 text-primary" />}
                  {option}
                </span>
                {!!userVote && (
                  <span className="text-xs font-semibold tabular-nums">
                    {pct}% ({count})
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>
          {totalVotes} vote{totalVotes !== 1 ? "s" : ""}
        </span>
        {userVote && (
          <button onClick={removeVote} className="text-primary hover:underline">
            Remove vote
          </button>
        )}
      </div>
    </div>
  );
}
