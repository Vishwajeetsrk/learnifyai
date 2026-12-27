import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Award,
  BookOpen,
  Calendar,
  GraduationCap,
  Heart,
  Loader2,
  Users,
  Bell,
  BellOff,
  Link as LinkIcon,
  Twitter,
  Github,
  Linkedin,
  Youtube,
  Globe,
  Instagram,
  FileCode,
  ExternalLink,
  Megaphone,
  MessageSquare,
  Flame,
  Code2,
  Sparkles,
  Brain,
  MoreHorizontal,
  Trash2,
  FileText,
  X,
  Plus,
  Gamepad2,
  Music2,
  Shield,
  Eye,
  Pencil,
  Lock,
  Monitor,
  Smartphone,
  Trophy,
  CheckCircle2,
  Clock,
} from "lucide-react";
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
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Textarea } from "@/components/ui/textarea";
import { formatDistanceToNow } from "date-fns";
import { format } from "date-fns";
import { AppShell } from "@/components/AppShell";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { SkillBadge } from "@/components/SkillBadge";
import { Button } from "@/components/ui/button";
import {
  getPublicProfile,
  toggleProfilePostLike,
  addProfilePostComment,
  editProfilePostComment,
  deleteProfilePostComment,
  toggleProfileProjectLike,
  addProfileProjectComment,
  editProfileProjectComment,
  deleteProfileProjectComment,
  getPublicProjectPreview,
} from "@/lib/profile.functions";
import { getUserAchievements, xpToLevel, levelToRank } from "@/lib/gamification.functions";
import { createProject } from "@/lib/playground/projects";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { getProfileBorderClass } from "@/components/ui/avatar";
import { ProfileSkeleton } from "@/components/Skeletons";
import { AnimatedRankCrown } from "@/components/RankSystem";
import {
  StreakBadge,
  XpBadge,
  CourseBadge,
  TestBadge,
  ChallengeBadge,
} from "@/components/GamificationBadges";
import { FilePreview } from "@/components/FilePreview";
import { SafeImage } from "@/components/ui/SafeImage";
import { getCleanBannerUrl } from "@/lib/utils";
import { getEffectiveCourseCover } from "@/components/courses/CourseCardVisual";

export const Route = createFileRoute("/u/$id")({
  head: ({ params }) => ({
    meta: [
      { title: `Profile — Learnify AI` },
      { name: "description", content: `Public profile on Learnify AI.` },
    ],
  }),
  component: PublicProfilePage,
});

function BannerImage({ src }: { src: string }) {
  const [error, setError] = useState(false);
  const cleanSrc = getCleanBannerUrl(src) ?? src;
  if (error) return null;
  return (
    <div className="h-48 md:h-56 lg:h-64 w-full bg-muted relative overflow-hidden">
      <SafeImage
        src={cleanSrc}
        alt="Banner"
        className="w-full h-full object-cover"
        onError={() => setError(true)}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-background/80 via-transparent to-transparent" />
    </div>
  );
}

function SocialIcon({ url, size = 16 }: { url: string; size?: number }) {
  const s = size;
  const props = { width: s, height: s, viewBox: "0 0 24 24", fill: "currentColor" };

  if (url.includes("github.com"))
    return (
      <span className="text-foreground">
        <svg {...props}>
          <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
        </svg>
      </span>
    );
  if (url.includes("twitter.com") || url.includes("x.com"))
    return (
      <span className="text-sky-500">
        <svg {...props}>
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      </span>
    );
  if (url.includes("linkedin.com"))
    return (
      <span className="text-[#0A66C2]">
        <svg {...props}>
          <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
        </svg>
      </span>
    );
  if (url.includes("youtube.com"))
    return (
      <span className="text-red-500">
        <svg {...props}>
          <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
        </svg>
      </span>
    );
  if (url.includes("instagram.com"))
    return (
      <span className="text-pink-500">
        <svg {...props}>
          <path d="M12 0C8.74 0 8.333.015 7.053.072 5.775.132 4.905.333 4.14.63c-.789.306-1.459.717-2.126 1.384S.935 3.35.63 4.14C.333 4.905.131 5.775.072 7.053.012 8.333 0 8.74 0 12s.015 3.667.072 4.947c.06 1.277.261 2.148.558 2.913.306.788.717 1.459 1.384 2.126.667.666 1.336 1.079 2.126 1.384.766.296 1.636.499 2.913.558C8.333 23.988 8.74 24 12 24s3.667-.015 4.947-.072c1.277-.06 2.148-.262 2.913-.558.788-.306 1.459-.718 2.126-1.384.666-.667 1.079-1.335 1.384-2.126.296-.765.499-1.636.558-2.913.06-1.28.072-1.687.072-4.947s-.015-3.667-.072-4.947c-.06-1.277-.262-2.149-.558-2.913-.306-.789-.718-1.459-1.384-2.126C21.319 1.347 20.651.935 19.86.63c-.765-.297-1.636-.499-2.913-.558C15.667.012 15.26 0 12 0zm0 2.16c3.203 0 3.585.016 4.85.071 1.17.055 1.805.249 2.227.415.562.217.96.477 1.382.896.419.42.679.819.896 1.381.164.422.36 1.057.413 2.227.057 1.266.07 1.646.07 4.85s-.015 3.585-.074 4.85c-.061 1.17-.256 1.805-.421 2.227-.224.562-.479.96-.899 1.382-.419.419-.824.679-1.38.896-.42.164-1.065.36-2.235.413-1.274.057-1.649.07-4.859.07-3.211 0-3.586-.015-4.859-.074-1.171-.061-1.816-.256-2.236-.421-.569-.224-.96-.479-1.379-.899-.421-.419-.69-.824-.9-1.38-.165-.42-.359-1.065-.42-2.235-.045-1.26-.061-1.649-.061-4.844 0-3.196.016-3.586.061-4.861.061-1.17.255-1.814.42-2.234.21-.57.479-.96.9-1.381.419-.419.81-.689 1.379-.898.42-.166 1.051-.361 2.221-.421 1.275-.045 1.65-.06 4.859-.06l.045.03zm0 3.678c-3.405 0-6.162 2.76-6.162 6.162 0 3.405 2.76 6.162 6.162 6.162 3.405 0 6.162-2.76 6.162-6.162 0-3.405-2.757-6.162-6.162-6.162zM12 16c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4zm7.846-10.405c0 .795-.646 1.44-1.44 1.44-.795 0-1.44-.646-1.44-1.44 0-.794.646-1.439 1.44-1.439.793-.001 1.44.645 1.44 1.439z" />
        </svg>
      </span>
    );
  if (url.includes("twitch.tv"))
    return (
      <span className="text-[#9146FF]">
        <svg {...props}>
          <path d="M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714z" />
        </svg>
      </span>
    );
  if (url.includes("tiktok.com"))
    return (
      <span className="text-foreground">
        <svg {...props}>
          <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" />
        </svg>
      </span>
    );
  if (url.includes("discord.") || url.includes("discordapp."))
    return (
      <span className="text-[#5865F2]">
        <svg {...props}>
          <path d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189z" />
        </svg>
      </span>
    );
  return (
    <span className="text-muted-foreground">
      <svg {...props}>
        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z" />
      </svg>
    </span>
  );
}

function getSocialLinks(profile: any): Array<{ url: string; platform: string }> {
  const links: Array<{ url: string; platform: string }> = [];
  if (profile.website) links.push({ url: profile.website, platform: "website" });
  if (profile.social_links) {
    const sl =
      typeof profile.social_links === "string"
        ? JSON.parse(profile.social_links)
        : profile.social_links;
    for (const [key, val] of Object.entries(sl || {})) {
      if (val && typeof val === "string" && val.startsWith("http")) {
        links.push({ url: val, platform: key });
      }
    }
  }
  return links;
}

function getRemainingEditSec(createdAt: string | null | undefined, nowMs: number): number {
  if (!createdAt) return 0;
  const elapsed = nowMs - new Date(createdAt).getTime();
  if (elapsed < 0) return 30;
  const remaining = Math.ceil((30_000 - elapsed) / 1000);
  return remaining > 0 ? remaining : 0;
}

function ProjectCard({
  project,
  isOwner,
  isAdminViewer,
  viewerId,
  nowMs,
  editingProjectId,
  setEditingProjectId,
  editProjectTitle,
  setEditProjectTitle,
  editProjectDescription,
  setEditProjectDescription,
  onPreviewProject,
  onOpenLikes,
  onToggleLike,
  onAddComment,
  onEditComment,
  onDeleteComment,
  qc,
  id,
}: {
  project: any;
  isOwner: boolean;
  isAdminViewer: boolean;
  viewerId?: string;
  nowMs: number;
  editingProjectId: string | null;
  setEditingProjectId: (id: string | null) => void;
  editProjectTitle: string;
  setEditProjectTitle: (v: string) => void;
  editProjectDescription: string;
  setEditProjectDescription: (v: string) => void;
  onPreviewProject: (project: any) => void;
  onOpenLikes: (title: string, likes: any[]) => void;
  onToggleLike: (projectId: string) => Promise<void>;
  onAddComment: (projectId: string, content: string) => Promise<boolean>;
  onEditComment: (commentId: string, content: string) => Promise<boolean>;
  onDeleteComment: (commentId: string) => Promise<void>;
  qc: any;
  id: string;
}) {
  const isEditing = editingProjectId === project.id;
  const [showComments, setShowComments] = useState(false);
  const [newComment, setNewComment] = useState("");
  const [commentBusy, setCommentBusy] = useState(false);
  const [editingCid, setEditingCid] = useState<string | null>(null);
  const [editCtext, setEditCtext] = useState("");
  const likesList: any[] = project.project_likes ?? [];
  const commentsList: any[] = project.project_comments ?? [];
  const isLikedByViewer = Boolean(viewerId && likesList.some((l) => l.user_id === viewerId));

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -2 }}
      className="rounded-2xl border bg-card hover:shadow-lg hover:border-[#1D4ED8]/30 transition-all group flex flex-col justify-between overflow-hidden"
    >
      {project.screenshot_url || project.image_url ? (
        <div
          onClick={() => onPreviewProject(project)}
          className="relative h-40 bg-muted overflow-hidden cursor-pointer group/shot"
        >
          <img
            src={project.screenshot_url || project.image_url}
            alt={project.title}
            className="w-full h-full object-cover transition-transform duration-300 group-hover/shot:scale-105"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-[#0A1128]/45 opacity-0 group-hover/shot:opacity-100 transition-opacity flex items-center justify-center">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white text-[#0A1128] text-xs font-bold shadow">
              <Eye className="h-3.5 w-3.5" /> Live Preview
            </span>
          </div>
        </div>
      ) : null}
      <div className="p-4 flex-1">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-[#1D4ED8]/10 flex items-center justify-center shrink-0">
            <FileCode className="h-4 w-4 text-[#1D4ED8]" />
          </div>
          <button
            type="button"
            onClick={() => onPreviewProject(project)}
            className="font-semibold text-sm truncate hover:text-[#1D4ED8] transition text-left cursor-pointer flex-1 min-w-0"
          >
            {project.title}
          </button>
          {!project.is_public && (
            <Badge variant="outline" className="text-[9px] shrink-0">
              Private
            </Badge>
          )}
          {isOwner && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="ml-auto opacity-80 group-hover:opacity-100 transition-opacity cursor-pointer">
                  <MoreHorizontal className="h-4 w-4 text-muted-foreground" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-40">
                <DropdownMenuItem
                  onClick={async () => {
                    const { error } = await supabase
                      .from("playground_projects" as any)
                      .update({ is_public: !project.is_public })
                      .eq("id", project.id);
                    if (error) return toast.error(error.message);
                    toast.success(
                      !project.is_public
                        ? "Project is now Public on your profile!"
                        : "Project set to Private",
                    );
                    qc.invalidateQueries({ queryKey: ["public-profile", id] });
                  }}
                >
                  <Globe className="h-3.5 w-3.5 mr-2" />
                  {project.is_public ? "Make Private" : "Make Public"}
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => {
                    setEditingProjectId(project.id);
                    setEditProjectTitle(project.title);
                    setEditProjectDescription(project.description || "");
                  }}
                >
                  <FileText className="h-3.5 w-3.5 mr-2" /> Edit
                </DropdownMenuItem>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <DropdownMenuItem
                      className="text-destructive focus:bg-destructive/10"
                      onSelect={(e) => e.preventDefault()}
                    >
                      <Trash2 className="h-3.5 w-3.5 mr-2" /> Delete
                    </DropdownMenuItem>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete project?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This will permanently delete "{project.title}". This cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={async () => {
                          const { error } = await supabase
                            .from("playground_projects" as any)
                            .delete()
                            .eq("id", project.id);
                          if (error) return toast.error(error.message);
                          toast.success("Project deleted");
                          qc.invalidateQueries({ queryKey: ["public-profile", id] });
                        }}
                      >
                        Delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
        {isEditing ? (
          <div className="mt-2 space-y-2">
            <input
              value={editProjectTitle}
              onChange={(e) => setEditProjectTitle(e.target.value)}
              className="w-full text-xs p-2 rounded-lg border bg-background"
              placeholder="Project title"
            />
            <Textarea
              value={editProjectDescription}
              onChange={(e) => setEditProjectDescription(e.target.value)}
              rows={2}
              className="text-xs resize-none"
              placeholder="Description (optional)"
            />
            <div className="flex gap-2">
              <Button
                size="sm"
                className="h-6 text-[9px] px-2"
                onClick={async () => {
                  if (!editProjectTitle.trim()) return toast.error("Title required");
                  const { error } = await supabase
                    .from("playground_projects" as any)
                    .update({
                      title: editProjectTitle.trim(),
                      description: editProjectDescription.trim(),
                    })
                    .eq("id", project.id);
                  if (error) return toast.error(error.message);
                  toast.success("Project updated");
                  setEditingProjectId(null);
                  qc.invalidateQueries({ queryKey: ["public-profile", id] });
                }}
              >
                Save
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="h-6 text-[9px] px-2"
                onClick={() => setEditingProjectId(null)}
              >
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <>
            {project.description && (
              <p className="text-xs text-muted-foreground mt-2 line-clamp-2 leading-relaxed">
                {project.description}
              </p>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => onPreviewProject(project)}
                className="h-7 px-2.5 text-[11px] font-semibold gap-1 border-[#1D4ED8]/30 text-[#1D4ED8] hover:bg-[#1D4ED8]/10 cursor-pointer"
              >
                <Eye className="h-3 w-3" /> Preview
              </Button>
              {project.github && (
                <a
                  href={project.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-primary px-2 py-1 rounded-md border border-border/60"
                >
                  <Github className="h-3 w-3" /> Repo
                </a>
              )}
            </div>
          </>
        )}
      </div>

      {/* Interactive Footer: Language, Like, Who Liked, Comments */}
      <div className="px-4 pb-3 pt-2.5 border-t border-border/50 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] text-muted-foreground uppercase bg-muted px-2 py-0.5 rounded-full font-mono font-medium">
            {project.language || "web"}
          </span>
          <div className="flex items-center gap-2.5 text-muted-foreground">
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => void onToggleLike(project.id)}
                className={cn(
                  "inline-flex items-center gap-1 text-xs cursor-pointer transition-colors",
                  isLikedByViewer ? "text-pink-500 font-semibold" : "hover:text-pink-500",
                )}
                title={isLikedByViewer ? "Unlike project" : "Like project"}
              >
                <Heart className={cn("h-3.5 w-3.5", isLikedByViewer && "fill-pink-500")} />
              </button>
              <button
                type="button"
                onClick={() => onOpenLikes(`Liked "${project.title}"`, likesList)}
                className="text-[11px] hover:underline hover:text-foreground cursor-pointer"
                title="View who liked this project"
              >
                {likesList.length}
              </button>
            </div>
            <button
              type="button"
              onClick={() => setShowComments((v) => !v)}
              className={cn(
                "inline-flex items-center gap-1 text-[11px] cursor-pointer transition-colors",
                showComments ? "text-[#1D4ED8] font-semibold" : "hover:text-primary",
              )}
              title="View or add project comments"
            >
              <MessageSquare className="h-3.5 w-3.5" /> {commentsList.length}
            </button>
            <span className="text-[10px] text-muted-foreground/70 hidden sm:inline">
              {project.updated_at
                ? formatDistanceToNow(new Date(project.updated_at), { addSuffix: true })
                : ""}
            </span>
          </div>
        </div>

        {/* Project Comments Drawer */}
        {showComments && (
          <div className="pt-2 border-t border-border/50 space-y-2.5">
            {commentsList.length === 0 ? (
              <p className="text-[11px] text-muted-foreground text-center py-1">No comments yet.</p>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {commentsList.map((c: any) => {
                  const isCommentAuthor = Boolean(viewerId && viewerId === c.user_id);
                  const canDelete = isCommentAuthor || isOwner || isAdminViewer;
                  const remSec = isCommentAuthor ? getRemainingEditSec(c.created_at, nowMs) : 0;
                  const commenterName = c.author?.full_name || "Learner";

                  return (
                    <div key={c.id} className="flex gap-2 text-[11px]">
                      {c.user_id ? (
                        <Link to="/u/$id" params={{ id: c.user_id }} className="shrink-0 mt-0.5">
                          <Avatar className="h-5 w-5">
                            <AvatarImage src={c.author?.avatar_url} />
                            <AvatarFallback className="text-[8px]">
                              {commenterName.charAt(0)}
                            </AvatarFallback>
                          </Avatar>
                        </Link>
                      ) : null}
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {c.user_id ? (
                            <Link
                              to="/u/$id"
                              params={{ id: c.user_id }}
                              className="font-semibold hover:underline"
                            >
                              {commenterName}
                            </Link>
                          ) : (
                            <span className="font-semibold">{commenterName}</span>
                          )}
                          <span className="text-[10px] text-muted-foreground">
                            {c.created_at
                              ? formatDistanceToNow(new Date(c.created_at), { addSuffix: true })
                              : ""}
                          </span>
                          {remSec > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingCid(c.id);
                                setEditCtext(c.content);
                              }}
                              className="text-[10px] text-[#1D4ED8] hover:underline font-medium inline-flex items-center gap-0.5 cursor-pointer"
                            >
                              <Pencil className="h-2.5 w-2.5" /> Edit ({remSec}s)
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => void onDeleteComment(c.id)}
                              className="text-[10px] text-destructive hover:underline ml-auto inline-flex items-center gap-0.5 cursor-pointer"
                              title="Delete comment"
                            >
                              <Trash2 className="h-2.5 w-2.5" />
                            </button>
                          )}
                        </div>
                        {editingCid === c.id ? (
                          <div className="mt-1 space-y-1.5">
                            <Textarea
                              value={editCtext}
                              onChange={(e) => setEditCtext(e.target.value)}
                              rows={2}
                              className="min-h-[44px] text-[11px] resize-none"
                            />
                            <div className="flex gap-1.5">
                              <Button
                                type="button"
                                size="sm"
                                className="h-6 text-[10px] px-2"
                                onClick={async () => {
                                  const ok = await onEditComment(c.id, editCtext);
                                  if (ok) setEditingCid(null);
                                }}
                              >
                                Save
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="h-6 text-[10px] px-2"
                                onClick={() => setEditingCid(null)}
                              >
                                Cancel
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <p className="text-foreground/85 break-words mt-0.5">{c.content}</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex gap-1.5 items-center pt-1">
              <input
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                onKeyDown={async (e) => {
                  if (e.key === "Enter" && newComment.trim() && !commentBusy) {
                    setCommentBusy(true);
                    const ok = await onAddComment(project.id, newComment.trim());
                    setCommentBusy(false);
                    if (ok) setNewComment("");
                  }
                }}
                placeholder={viewerId ? "Comment on project..." : "Sign in to comment..."}
                className="flex-1 h-8 px-2.5 rounded-lg border bg-background text-[11px]"
              />
              <Button
                type="button"
                size="sm"
                disabled={commentBusy || !newComment.trim()}
                className="h-8 text-[10px] px-2.5 bg-[#1D4ED8] hover:bg-[#1E40AF] text-white"
                onClick={async () => {
                  setCommentBusy(true);
                  const ok = await onAddComment(project.id, newComment.trim());
                  setCommentBusy(false);
                  if (ok) setNewComment("");
                }}
              >
                Post
              </Button>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}

function PublicProfilePage() {
  const { id } = Route.useParams();
  const { user, isAdmin } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const [expandedPostId, setExpandedPostId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState("");
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editCommentText, setEditCommentText] = useState("");
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [editProjectTitle, setEditProjectTitle] = useState("");
  const [editProjectDescription, setEditProjectDescription] = useState("");
  const [showNewProject, setShowNewProject] = useState(false);
  const [newProjectTitle, setNewProjectTitle] = useState("");
  const [newProjectDescription, setNewProjectDescription] = useState("");
  const [newProjectGithub, setNewProjectGithub] = useState("");
  const [newProjectImageUrl, setNewProjectImageUrl] = useState<string | null>(null);
  const [projectImageUploading, setProjectImageUploading] = useState(false);
  const [isEditingSkills, setIsEditingSkills] = useState(false);
  const [editingSkillIdx, setEditingSkillIdx] = useState<number | null>(null);
  const [editSkillValue, setEditSkillValue] = useState("");
  const [newSkill, setNewSkill] = useState("");
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [likesDialog, setLikesDialog] = useState<{ title: string; likes: any[] } | null>(null);
  const [previewProjectModal, setPreviewProjectModal] = useState<{
    project: any;
    loading: boolean;
    files: any[];
    viewport: "desktop" | "mobile";
  } | null>(null);
  const [achievementFilter, setAchievementFilter] = useState<"earned" | "all">("earned");
  const [selectedBadge, setSelectedBadge] = useState<any | null>(null);

  useEffect(() => {
    const t = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  const togglePostLikeFn = useServerFn(toggleProfilePostLike);
  const addPostCommentFn = useServerFn(addProfilePostComment);
  const editPostCommentFn = useServerFn(editProfilePostComment);
  const deletePostCommentFn = useServerFn(deleteProfilePostComment);
  const toggleProjLikeFn = useServerFn(toggleProfileProjectLike);
  const addProjCommentFn = useServerFn(addProfileProjectComment);
  const editProjCommentFn = useServerFn(editProfileProjectComment);
  const deleteProjCommentFn = useServerFn(deleteProfileProjectComment);
  const getProjectPreviewFn = useServerFn(getPublicProjectPreview);

  const requireSignedIn = () => {
    if (user) return true;
    toast.info("Please sign in to like or comment");
    navigate({ to: "/login" });
    return false;
  };

  const handleTogglePostLike = async (postId: string) => {
    if (!requireSignedIn()) return;
    try {
      await togglePostLikeFn({ data: { postId } });
      qc.invalidateQueries({ queryKey: ["public-profile", id] });
    } catch (e: any) {
      toast.error(e?.message || "Failed to update like");
    }
  };

  const handleToggleProjectLike = async (projectId: string) => {
    if (!requireSignedIn()) return;
    try {
      await toggleProjLikeFn({ data: { projectId } });
      qc.invalidateQueries({ queryKey: ["public-profile", id] });
    } catch (e: any) {
      toast.error(e?.message || "Failed to update like");
    }
  };

  const handleOpenProjectPreview = async (project: any) => {
    setPreviewProjectModal({ project, loading: true, files: [], viewport: "desktop" });
    try {
      const res = await getProjectPreviewFn({ data: { projectId: project.id } });
      setPreviewProjectModal({
        project: res.project || project,
        loading: false,
        files: res.files || [],
        viewport: "desktop",
      });
    } catch (e: any) {
      setPreviewProjectModal((prev) => (prev ? { ...prev, loading: false } : null));
      toast.error(e?.message || "Could not load project preview");
    }
  };

  const deletePost = async (postId: string) => {
    if (!window.confirm("Delete this post?")) return;
    const { error } = await supabase.from("posts").delete().eq("id", postId);
    if (error) {
      toast.error("Failed to delete post");
    } else {
      toast.success("Post deleted");
      qc.invalidateQueries({ queryKey: ["public-profile", id] });
    }
  };
  const fetchProfile = useServerFn(getPublicProfile);
  const createProjectFn = useServerFn(createProject);
  const q = useQuery({
    queryKey: ["public-profile", id],
    queryFn: () => fetchProfile({ data: { id } }),
  });

  const resolvedProfileId = q.data?.profile?.id || id;
  const fetchAchievements = useServerFn(getUserAchievements);
  const achievementsQ = useQuery({
    enabled: !!resolvedProfileId && /^[0-9a-f-]{36}$/i.test(resolvedProfileId),
    queryKey: ["public-profile-achievements", resolvedProfileId],
    queryFn: () => fetchAchievements({ data: { userId: resolvedProfileId } }),
  });

  const mySubQuery = useQuery({
    enabled: !!user && user.id !== id,
    queryKey: ["my-sub-to-creator", id, user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("creator_subscriptions")
        .select("id")
        .eq("subscriber_id", user!.id)
        .eq("creator_id", id)
        .maybeSingle();
      return !!data;
    },
  });

  const toggleCreatorSub = async () => {
    if (!user) return navigate({ to: "/login" });
    if (user.id === id) return;

    const isSubscribed = !!mySubQuery.data;
    if (isSubscribed) {
      const { error } = await supabase
        .from("creator_subscriptions")
        .delete()
        .eq("subscriber_id", user.id)
        .eq("creator_id", id);
      if (error) return toast.error(error.message);
      toast.success("Unsubscribed");
    } else {
      const { error } = await supabase
        .from("creator_subscriptions")
        .insert({ subscriber_id: user.id, creator_id: id });
      if (error) return toast.error(error.message);
      toast.success("Subscribed — you'll get notified for new lessons");
    }
    qc.invalidateQueries({ queryKey: ["my-sub-to-creator", id, user.id] });
    qc.invalidateQueries({ queryKey: ["public-profile", id] });
  };

  if (q.isLoading)
    return (
      <AppShell>
        <div className="px-4 md:px-10 py-8">
          <ProfileSkeleton />
        </div>
      </AppShell>
    );
  if (!q.data)
    return (
      <AppShell>
        <div className="py-20 text-center text-sm text-muted-foreground">Profile not found.</div>
      </AppShell>
    );

  const {
    profile,
    subscribers,
    likes,
    certificates,
    enrolled,
    created,
    projects,
    posts,
    roles = [],
  } = q.data;
  const name = profile.full_name ?? "Learner";
  const initials = name
    .split(" ")
    .map((s: string) => s[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const xp = (profile as any).xp ?? 0;
  const streak = (profile as any).current_streak ?? 0;
  const level = xpToLevel(xp);
  const rankInfo = levelToRank(level);

  const socialLinks = getSocialLinks(profile);

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto pb-10">
        {/* Banner */}
        {profile.banner_url && (profile as any).show_banner !== false ? (
          <BannerImage src={profile.banner_url} />
        ) : (
          <div className="h-44 md:h-56 w-full bg-gradient-to-r from-indigo-900 via-purple-900 to-slate-900 rounded-b-2xl relative overflow-hidden shadow-sm">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-500/20 via-transparent to-transparent" />
          </div>
        )}

        {/* Profile Info */}
        <div className="px-4 sm:px-6 lg:px-10 -mt-14 relative z-10">
          <div className="flex flex-col sm:flex-row items-start sm:items-end gap-5">
            {/* Avatar with background shield */}
            <div className="relative">
              <div className="absolute -inset-1 rounded-full bg-background shadow-lg" />
              <Avatar
                className={cn(
                  "relative h-28 w-28 border-4 border-background shadow-lg",
                  getProfileBorderClass(profile.avatar_url),
                )}
              >
                {profile.avatar_url && <AvatarImage src={profile.avatar_url} alt="" />}
                <AvatarFallback className="text-3xl bg-primary/10 text-primary border-2 border-primary/20">
                  {initials}
                </AvatarFallback>
              </Avatar>
            </div>

            <div className="flex-1 min-w-0 mt-4 sm:mt-0">
              <div className="bg-background/80 backdrop-blur-xl rounded-2xl border border-border/40 p-4 sm:bg-transparent sm:backdrop-blur-none sm:border-0 sm:p-0 shadow-sm sm:shadow-none">
                <h1
                  className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-foreground"
                  style={
                    (profile as any).name_color ? { color: (profile as any).name_color } : undefined
                  }
                >
                  {name}
                </h1>

                {/* Gamification Stats — compact card */}
                <div className="flex flex-wrap items-center gap-2 mt-3">
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border bg-card shadow-sm hover:shadow-md transition-shadow">
                    <AnimatedRankCrown rankName={rankInfo.name} className="scale-50 -my-4 -mx-2" />
                    <span className={cn("text-xs font-bold", rankInfo.color)}>{rankInfo.name}</span>
                  </div>
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border bg-indigo-50 dark:bg-indigo-950/30 shadow-sm">
                    <span className="text-xs">⚡</span>
                    <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                      Lv. {level}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border bg-amber-50 dark:bg-amber-950/30 shadow-sm">
                    <span className="text-xs">⭐</span>
                    <span className="text-xs font-bold text-amber-600 dark:text-amber-400">
                      {xp.toLocaleString()} XP
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border bg-orange-50 dark:bg-orange-950/30 shadow-sm">
                    <span className="text-xs">🔥</span>
                    <span className="text-xs font-bold text-orange-600 dark:text-orange-400">
                      {streak} {streak === 1 ? "day" : "days"}
                    </span>
                  </div>
                  {roles.includes("creator") && (
                    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border bg-purple-50 dark:bg-purple-950/30 shadow-sm">
                      <Sparkles className="h-3 w-3 text-purple-500" />
                      <span className="text-xs font-bold text-purple-600 dark:text-purple-400">
                        Creator
                      </span>
                    </div>
                  )}
                  {roles.includes("admin") && (
                    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border bg-red-50 dark:bg-red-950/30 shadow-sm">
                      <Shield className="h-3 w-3 text-red-500" />
                      <span className="text-xs font-bold text-red-600 dark:text-red-400">
                        Admin
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-3 text-sm text-muted-foreground">
                  <span className="font-semibold text-foreground">{subscribers} subscribers</span>
                  <span className="text-muted-foreground/30">·</span>
                  <span className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-muted-foreground/60" /> Joined{" "}
                    {format(new Date(profile.created_at), "MMM yyyy")}
                  </span>
                  {socialLinks.length > 0 && (
                    <>
                      <span className="text-muted-foreground/30">·</span>
                      <div className="flex items-center gap-2.5">
                        {socialLinks.map((link, i) => (
                          <a
                            key={i}
                            href={link.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:scale-110 transition-transform"
                            title={link.platform}
                          >
                            <SocialIcon url={link.url} size={16} />
                          </a>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>

            {user?.id !== id && (
              <div className="sm:mb-2 w-full sm:w-auto mt-4 sm:mt-0">
                <Button
                  onClick={toggleCreatorSub}
                  variant={mySubQuery.data ? "outline" : "default"}
                  className="w-full sm:w-auto rounded-full px-6 gap-2"
                >
                  {mySubQuery.data ? (
                    <>
                      <BellOff className="h-4 w-4" /> Subscribed
                    </>
                  ) : (
                    <>
                      <Bell className="h-4 w-4" /> Subscribe
                    </>
                  )}
                </Button>
              </div>
            )}
          </div>

        {/* Profile Content or Private Profile Notice */}
        {(q.data as any).is_private ? (
          <div className="mt-8 px-4 sm:px-6 lg:px-10">
            <div className="p-8 sm:p-12 rounded-2xl border border-border/80 bg-card/60 backdrop-blur-sm text-center max-w-lg mx-auto shadow-sm space-y-4">
              <div className="h-16 w-16 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto text-primary">
                <Shield className="h-8 w-8" />
              </div>
              <h2 className="text-xl font-bold tracking-tight text-foreground">This Profile is Private</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {profile.full_name || "This user"} has chosen to protect their courses, certifications, achievements, and activity from public view.
              </p>
              <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                <Link to="/courses">
                  <Button variant="outline" size="sm" className="rounded-xl">
                    <GraduationCap className="h-4 w-4 mr-1.5" /> Explore Courses
                  </Button>
                </Link>
                <Link to="/">
                  <Button size="sm" className="rounded-xl">
                    Back to Home
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-8 border-t pt-8">
            {/* Left Column: Bio, Tabs */}
            <div className="lg:col-span-8 space-y-6">
              {profile.bio && (
                <div className="bg-card rounded-2xl border p-6 shadow-sm hover:shadow-md transition-shadow">
                  <h3 className="font-display font-semibold text-base mb-3 flex items-center gap-2">
                    <span className="h-1 w-1 rounded-full bg-primary" />
                    About
                  </h3>
                  <p className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">
                    {profile.bio}
                  </p>
                </div>
              )}

              <Tabs defaultValue="courses" className="w-full">
                <TabsList className="w-full justify-start border-b rounded-none h-auto p-0 bg-transparent gap-6">
                  <TabsTrigger
                    value="courses"
                    className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-1 pb-3 text-sm font-semibold text-muted-foreground data-[state=active]:text-foreground transition-all"
                  >
                    <GraduationCap className="h-4 w-4 mr-1.5" /> Courses
                  </TabsTrigger>
                  <TabsTrigger
                    value="projects"
                    className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-1 pb-3 text-sm font-semibold text-muted-foreground data-[state=active]:text-foreground transition-all"
                  >
                    <FileCode className="h-4 w-4 mr-1.5" /> Projects
                  </TabsTrigger>
                  <TabsTrigger
                    value="posts"
                    className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-1 pb-3 text-sm font-semibold text-muted-foreground data-[state=active]:text-foreground transition-all"
                  >
                    <MessageSquare className="h-4 w-4 mr-1.5" /> Posts
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="courses" className="space-y-8 pt-6">
                  {created.length > 0 && (
                    <section>
                      <h2 className="font-display text-lg font-semibold mb-4 flex items-center gap-2">
                        <GraduationCap className="h-4 w-4 text-primary" /> Courses created
                      </h2>
                      <CourseGrid courses={created} />
                    </section>
                  )}

                  <section>
                    <h2 className="font-display text-lg font-semibold mb-4 flex items-center gap-2">
                      <BookOpen className="h-4 w-4 text-primary" /> Enrolled courses
                    </h2>
                    {enrolled.length === 0 ? (
                      <div className="rounded-2xl border bg-card p-10 text-center text-sm text-muted-foreground">
                        No enrolled courses yet.
                      </div>
                    ) : (
                      <CourseGrid courses={enrolled} />
                    )}
                  </section>
                </TabsContent>

                <TabsContent value="projects" className="space-y-6 pt-6">
                  {user?.id === id && (
                    <div className="flex justify-end">
                      <Dialog open={showNewProject} onOpenChange={setShowNewProject}>
                        <DialogTrigger asChild>
                          <Button size="sm" className="gap-1.5">
                            <Plus className="h-4 w-4" /> New Project
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Create Project</DialogTitle>
                          </DialogHeader>
                          <div className="space-y-4 pt-2">
                            <input
                              value={newProjectTitle}
                              onChange={(e) => setNewProjectTitle(e.target.value)}
                              className="w-full text-sm p-2 rounded-lg border bg-background"
                              placeholder="Project title"
                            />
                            <Textarea
                              value={newProjectDescription}
                              onChange={(e) => setNewProjectDescription(e.target.value)}
                              rows={3}
                              className="text-sm resize-none"
                              placeholder="Description (optional)"
                            />
                            <input
                              type="text"
                              value={newProjectGithub}
                              onChange={(e) => setNewProjectGithub(e.target.value)}
                              className="w-full text-sm p-2 rounded-lg border bg-background"
                              placeholder="GitHub repository URL (optional)"
                            />
                            <div className="space-y-2">
                              <label className="text-xs text-muted-foreground">
                                Project image (optional)
                              </label>
                              <div className="flex items-center gap-3">
                                <div className="h-12 w-12 rounded-lg bg-muted flex items-center justify-center">
                                  <FileCode className="h-6 w-6 text-muted-foreground" />
                                </div>
                                <div className="flex-1">
                                  <input
                                    type="file"
                                    id="project-image-upload"
                                    className="hidden"
                                    accept="image/*,.gif"
                                    onChange={async (e) => {
                                      const file = e.target.files?.[0];
                                      if (!file) return;
                                      if (file.size > 5 * 1024 * 1024) {
                                        return toast.error("Image must be < 5MB");
                                      }
                                      if (!file.type.startsWith("image/")) {
                                        return toast.error("Pick an image file");
                                      }
                                      setProjectImageUploading(true);
                                      try {
                                        const formData = new FormData();
                                        formData.append("file", file);
                                        const response = await fetch("/api/upload", {
                                          method: "POST",
                                          body: formData,
                                        });
                                        if (!response.ok) throw new Error("Upload failed");
                                        const { url } = await response.json();
                                        setNewProjectImageUrl(url);
                                        toast.success("Image uploaded");
                                      } catch (e: any) {
                                        return toast.error(e?.message || "Failed to upload image");
                                      } finally {
                                        setProjectImageUploading(false);
                                      }
                                    }}
                                  />
                                  <label
                                    htmlFor="project-image-upload"
                                    className="cursor-pointer inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border bg-background hover:bg-muted transition-colors text-sm font-medium"
                                  >
                                    <Plus className="h-4 w-4" /> Upload Image
                                  </label>
                                  {newProjectImageUrl && (
                                    <div className="mt-2">
                                      <img
                                        src={newProjectImageUrl}
                                        alt="Project preview"
                                        className="h-16 rounded-lg object-cover"
                                      />
                                    </div>
                                  )}
                                  {projectImageUploading && (
                                    <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                                  )}
                                </div>
                              </div>
                            </div>
                            <div className="flex justify-end gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setShowNewProject(false);
                                  setNewProjectTitle("");
                                  setNewProjectDescription("");
                                  setNewProjectGithub("");
                                  setNewProjectImageUrl(null);
                                }}
                              >
                                Cancel
                              </Button>
                              <Button
                                size="sm"
                                onClick={async () => {
                                  if (!newProjectTitle.trim()) return toast.error("Title required");
                                  try {
                                    await createProjectFn({
                                      data: {
                                        title: newProjectTitle.trim(),
                                        description: newProjectDescription.trim(),
                                        github: newProjectGithub.trim() || null,
                                        image_url: newProjectImageUrl || null,
                                      },
                                    });
                                  } catch (e: any) {
                                    return toast.error(e?.message || "Failed to create project");
                                  }
                                  toast.success("Project created");
                                  setShowNewProject(false);
                                  setNewProjectTitle("");
                                  setNewProjectDescription("");
                                  setNewProjectGithub("");
                                  setNewProjectImageUrl(null);
                                  qc.invalidateQueries({ queryKey: ["public-profile", id] });
                                }}
                              >
                                Create
                              </Button>
                            </div>
                          </div>
                        </DialogContent>
                      </Dialog>
                    </div>
                  )}
                  {projects.length === 0 ? (
                    <div className="rounded-2xl border bg-card p-12 text-center flex flex-col items-center gap-3">
                      <FileCode className="h-10 w-10 text-muted-foreground/40" />
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">
                          No public projects yet
                        </p>
                        <p className="text-xs text-muted-foreground/60 mt-1">
                          Projects saved in the Playground will appear here.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {projects.map((p: any) => (
                        <ProjectCard
                          key={p.id}
                          project={p}
                          isOwner={user?.id === p.user_id}
                          isAdminViewer={isAdmin}
                          viewerId={user?.id}
                          nowMs={nowMs}
                          editingProjectId={editingProjectId}
                          setEditingProjectId={setEditingProjectId}
                          editProjectTitle={editProjectTitle}
                          setEditProjectTitle={setEditProjectTitle}
                          editProjectDescription={editProjectDescription}
                          setEditProjectDescription={setEditProjectDescription}
                          onPreviewProject={handleOpenProjectPreview}
                          onOpenLikes={(title, likesList) => setLikesDialog({ title, likes: likesList })}
                          onToggleLike={handleToggleProjectLike}
                          onAddComment={async (projectId, content) => {
                            if (!requireSignedIn()) return false;
                            try {
                              await addProjCommentFn({ data: { projectId, content } });
                              qc.invalidateQueries({ queryKey: ["public-profile", id] });
                              return true;
                            } catch (e: any) {
                              toast.error(e?.message || "Failed to add comment");
                              return false;
                            }
                          }}
                          onEditComment={async (commentId, content) => {
                            try {
                              await editProjCommentFn({ data: { commentId, content } });
                              toast.success("Comment updated");
                              qc.invalidateQueries({ queryKey: ["public-profile", id] });
                              return true;
                            } catch (e: any) {
                              toast.error(e?.message || "Edit window expired");
                              return false;
                            }
                          }}
                          onDeleteComment={async (commentId) => {
                            try {
                              await deleteProjCommentFn({ data: { commentId } });
                              toast.success("Comment deleted");
                              qc.invalidateQueries({ queryKey: ["public-profile", id] });
                            } catch (e: any) {
                              toast.error(e?.message || "Failed to delete comment");
                            }
                          }}
                          qc={qc}
                          id={id}
                        />
                      ))}
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="posts" className="space-y-6 pt-6">
                  {posts.length === 0 ? (
                    <div className="rounded-2xl border bg-card p-12 text-center flex flex-col items-center gap-3">
                      <MessageSquare className="h-10 w-10 text-muted-foreground/40" />
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">
                          No community posts yet
                        </p>
                        <p className="text-xs text-muted-foreground/60 mt-1">
                          Posts in the Community Feed will appear here.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {posts.map((post: any) => {
                        const isPoll = post.post_type === "poll";
                        const isAnnouncement = post.post_type === "announcement";
                        let pollData: any = null;
                        if (isPoll && post.content) {
                          try {
                            pollData = JSON.parse(post.content);
                          } catch {}
                        }

                        return (
                          <article
                            key={post.id}
                            className={cn(
                              "bg-card rounded-2xl border shadow-sm p-5 hover:shadow-md transition-all",
                              isAnnouncement ? "border-primary/30 ring-1 ring-primary/10" : "",
                            )}
                          >
                            <div className="flex items-center gap-3 mb-3">
                              <Avatar className="h-8 w-8 border-2 border-background shadow-sm">
                                <AvatarImage src={post.author?.avatar_url} />
                                <AvatarFallback className="text-xs">
                                  {post.author?.full_name?.charAt(0) || "U"}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <div className="font-semibold text-xs flex items-center gap-1.5">
                                  {post.author?.full_name || "User"}
                                  {isAnnouncement && (
                                    <Badge className="text-[9px] h-4">
                                      <Megaphone className="h-2.5 w-2.5 mr-0.5" /> Announcement
                                    </Badge>
                                  )}
                                </div>
                                <div className="text-[10px] text-muted-foreground">
                                  {formatDistanceToNow(new Date(post.created_at), {
                                    addSuffix: true,
                                  })}
                                </div>
                              </div>
                              <div className="ml-auto flex items-center gap-3 text-muted-foreground">
                                {(() => {
                                  const postLikes: any[] = post.likes ?? [];
                                  const postLikedByMe = Boolean(
                                    user?.id && postLikes.some((l) => l.user_id === user.id),
                                  );
                                  return (
                                    <div className="inline-flex items-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() => void handleTogglePostLike(post.id)}
                                        className={cn(
                                          "inline-flex items-center gap-1 text-xs cursor-pointer transition-colors",
                                          postLikedByMe
                                            ? "text-pink-500 font-semibold"
                                            : "hover:text-pink-500",
                                        )}
                                        title={postLikedByMe ? "Unlike post" : "Like post"}
                                      >
                                        <Heart
                                          className={cn(
                                            "h-3.5 w-3.5",
                                            postLikedByMe && "fill-pink-500",
                                          )}
                                        />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setLikesDialog({
                                            title: "Liked by",
                                            likes: postLikes,
                                          })
                                        }
                                        className="text-[11px] hover:underline hover:text-foreground cursor-pointer"
                                        title="View who liked this post"
                                      >
                                        {postLikes.length}
                                      </button>
                                    </div>
                                  );
                                })()}
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedPostId(expandedPostId === post.id ? null : post.id)
                                  }
                                  className={cn(
                                    "flex items-center gap-1 text-[11px] hover:text-primary transition-colors cursor-pointer",
                                    expandedPostId === post.id && "text-primary font-semibold",
                                  )}
                                >
                                  <MessageSquare className="h-3.5 w-3.5" />{" "}
                                  {post.comments?.length ?? 0}
                                </button>
                                {(user?.id === post.author_id ||
                                  roles.includes("admin") ||
                                  roles.includes("super_admin")) && (
                                  <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-6 w-6 text-muted-foreground hover:text-foreground rounded-full"
                                      >
                                        <MoreHorizontal className="h-3.5 w-3.5" />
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
                                          <FileText className="h-3.5 w-3.5 mr-2" /> Edit Post
                                        </DropdownMenuItem>
                                      )}
                                      <DropdownMenuItem
                                        className="text-destructive focus:bg-destructive/10"
                                        onClick={() => deletePost(post.id)}
                                      >
                                        <Trash2 className="h-3.5 w-3.5 mr-2" /> Delete Post
                                      </DropdownMenuItem>
                                    </DropdownMenuContent>
                                  </DropdownMenu>
                                )}
                              </div>
                            </div>
                            {isPoll && pollData ? (
                              <div className="mb-3 space-y-1.5">
                                <p className="font-semibold text-xs">{pollData.question}</p>
                                <div className="space-y-1">
                                  {pollData.options.map((option: string, optIdx: number) => (
                                    <div
                                      key={optIdx}
                                      className="p-2 border rounded-lg text-xs bg-muted/30 flex items-center gap-2"
                                    >
                                      <span className="h-2 w-2 rounded-full border border-muted-foreground/40" />
                                      {option}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ) : editingPostId === post.id ? (
                              <div className="mb-3 space-y-2">
                                <textarea
                                  value={editContent}
                                  onChange={(e) => setEditContent(e.target.value)}
                                  rows={4}
                                  className="w-full text-xs p-2.5 rounded-xl border bg-background resize-none focus:outline-none focus:ring-1 focus:ring-primary"
                                />
                                <div className="flex gap-2">
                                  <Button
                                    size="sm"
                                    className="h-7 text-[10px]"
                                    onClick={async () => {
                                      if (!editContent.trim())
                                        return toast.error("Content cannot be empty");
                                      const { error } = await supabase
                                        .from("posts")
                                        .update({ content: editContent.trim() })
                                        .eq("id", post.id);
                                      if (error) return toast.error(error.message);
                                      toast.success("Post updated");
                                      setEditingPostId(null);
                                      qc.invalidateQueries({ queryKey: ["public-profile", id] });
                                    }}
                                  >
                                    Save
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-7 text-[10px]"
                                    onClick={() => setEditingPostId(null)}
                                  >
                                    Cancel
                                  </Button>
                                </div>
                              </div>
                            ) : (
                              <div
                                className="text-xs prose prose-sm dark:prose-invert max-w-none mb-3"
                                dangerouslySetInnerHTML={{ __html: post.content }}
                              />
                            )}
                            {post.media_url && (
                              <div className="mb-3 rounded-lg overflow-hidden border bg-muted/20">
                                {post.media_type === "image" && (
                                  <img
                                    src={post.media_url}
                                    alt=""
                                    className="max-h-[300px] w-full object-contain"
                                    loading="lazy"
                                    decoding="async"
                                  />
                                )}
                                {post.media_type === "video" && (
                                  <video
                                    src={post.media_url}
                                    controls
                                    className="max-h-[300px] w-full"
                                  />
                                )}
                                {post.media_type === "pdf" && <FilePreview url={post.media_url} />}
                              </div>
                            )}
                            {/* Comments section - expandable */}
                            {expandedPostId === post.id && (
                              <div className="mt-3 pt-3 border-t space-y-3">
                                {post.comments?.length > 0 ? (
                                  post.comments.map((comment: any) => {
                                    const isCommentAuthor = Boolean(user?.id && user.id === comment.author_id);
                                    const canDeleteComment =
                                      isCommentAuthor ||
                                      user?.id === post.author_id ||
                                      isAdmin;
                                    const remSec = isCommentAuthor
                                      ? getRemainingEditSec(comment.created_at, nowMs)
                                      : 0;
                                    const cName = comment.author?.full_name || "Learner";

                                    return (
                                      <div
                                        key={comment.id}
                                        className="flex gap-2 text-[11px] group"
                                      >
                                        {comment.author_id ? (
                                          <Link
                                            to="/u/$id"
                                            params={{ id: comment.author_id }}
                                            className="shrink-0 mt-0.5"
                                          >
                                            <Avatar className="h-5 w-5">
                                              <AvatarImage src={comment.author?.avatar_url} />
                                              <AvatarFallback className="text-[8px]">
                                                {cName.charAt(0)}
                                              </AvatarFallback>
                                            </Avatar>
                                          </Link>
                                        ) : null}
                                        <div className="flex-1 min-w-0">
                                          <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                                            {comment.author_id ? (
                                              <Link
                                                to="/u/$id"
                                                params={{ id: comment.author_id }}
                                                className="font-semibold hover:underline"
                                              >
                                                {cName}
                                              </Link>
                                            ) : (
                                              <span className="font-semibold">{cName}</span>
                                            )}
                                            <span className="text-muted-foreground text-[10px]">
                                              {comment.created_at
                                                ? formatDistanceToNow(
                                                    new Date(comment.created_at),
                                                    { addSuffix: true },
                                                  )
                                                : ""}
                                            </span>
                                            {remSec > 0 && (
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  setEditingCommentId(comment.id);
                                                  setEditCommentText(comment.content);
                                                }}
                                                className="text-[10px] text-[#1D4ED8] hover:underline font-medium inline-flex items-center gap-0.5 cursor-pointer"
                                              >
                                                <Pencil className="h-2.5 w-2.5" /> Edit ({remSec}s)
                                              </button>
                                            )}
                                            {canDeleteComment && (
                                              <button
                                                type="button"
                                                onClick={async () => {
                                                  try {
                                                    await deletePostCommentFn({
                                                      data: { commentId: comment.id },
                                                    });
                                                    toast.success("Comment deleted");
                                                    qc.invalidateQueries({
                                                      queryKey: ["public-profile", id],
                                                    });
                                                  } catch (e: any) {
                                                    toast.error(
                                                      e?.message || "Failed to delete comment",
                                                    );
                                                  }
                                                }}
                                                className="ml-auto text-[10px] text-destructive hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                                                title="Delete comment"
                                              >
                                                <Trash2 className="h-2.5 w-2.5" /> Delete
                                              </button>
                                            )}
                                          </div>
                                          {editingCommentId === comment.id ? (
                                            <div className="space-y-1.5">
                                              <Textarea
                                                value={editCommentText}
                                                onChange={(e) => setEditCommentText(e.target.value)}
                                                rows={2}
                                                className="min-h-[50px] text-[11px] resize-none"
                                              />
                                              <div className="flex gap-1.5">
                                                <Button
                                                  size="sm"
                                                  className="h-6 text-[9px] px-2"
                                                  onClick={async () => {
                                                    if (!editCommentText.trim())
                                                      return toast.error("Comment cannot be empty");
                                                    try {
                                                      await editPostCommentFn({
                                                        data: {
                                                          commentId: comment.id,
                                                          content: editCommentText.trim(),
                                                        },
                                                      });
                                                      toast.success("Comment updated");
                                                      setEditingCommentId(null);
                                                      qc.invalidateQueries({
                                                        queryKey: ["public-profile", id],
                                                      });
                                                    } catch (e: any) {
                                                      toast.error(
                                                        e?.message || "Edit window expired",
                                                      );
                                                      setEditingCommentId(null);
                                                    }
                                                  }}
                                                >
                                                  Save
                                                </Button>
                                                <Button
                                                  size="sm"
                                                  variant="outline"
                                                  className="h-6 text-[9px] px-2"
                                                  onClick={() => setEditingCommentId(null)}
                                                >
                                                  Cancel
                                                </Button>
                                              </div>
                                            </div>
                                          ) : (
                                            <p className="text-foreground/85 break-words">
                                              {comment.content}
                                            </p>
                                          )}
                                        </div>
                                      </div>
                                    );
                                  })
                                ) : (
                                  <p className="text-[10px] text-muted-foreground text-center py-2">
                                    No comments yet
                                  </p>
                                )}
                                {/* Add comment input */}
                                <div className="flex gap-2 items-end">
                                  <Textarea
                                    value={commentText}
                                    onChange={(e) => setCommentText(e.target.value)}
                                    placeholder={
                                      user ? "Write a comment..." : "Sign in to write a comment..."
                                    }
                                    className="min-h-[34px] h-[34px] text-[11px] resize-none"
                                    rows={1}
                                  />
                                  <Button
                                    size="sm"
                                    className="h-8 text-[10px] px-3 bg-[#1D4ED8] hover:bg-[#1E40AF] text-white"
                                    onClick={async () => {
                                      if (!requireSignedIn() || !commentText.trim()) return;
                                      try {
                                        await addPostCommentFn({
                                          data: {
                                            postId: post.id,
                                            content: commentText.trim(),
                                          },
                                        });
                                        setCommentText("");
                                        qc.invalidateQueries({ queryKey: ["public-profile", id] });
                                      } catch (e: any) {
                                        toast.error(e?.message || "Failed to add comment");
                                      }
                                    }}
                                    disabled={!commentText.trim()}
                                  >
                                    Post
                                  </Button>
                                </div>
                              </div>
                            )}
                          </article>
                        );
                      })}
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </div>

            {/* Right Column: Profile Details & Achievements Box */}
            <div className="lg:col-span-4 space-y-6">
              {/* Profile Details Box */}
              <div className="bg-card rounded-2xl border p-6 shadow-sm hover:shadow-md transition-shadow space-y-4">
                <h3 className="font-display font-semibold text-base border-b pb-2 flex items-center gap-2">
                  <span className="h-1 w-1 rounded-full bg-primary" />
                  Profile Details
                </h3>

                <div className="space-y-4 text-sm">
                  {/* Name */}
                  <div>
                    <div className="text-xs text-muted-foreground font-medium">Name</div>
                    <div className="text-foreground mt-0.5 font-semibold">
                      {profile.full_name || "Learner"}
                    </div>
                  </div>

                  {/* Public Roles (admin/super_admin excluded from public badges) */}
                  {(() => {
                    const publicRoles = (roles ?? []).filter(
                      (r: string) => r !== "admin" && r !== "super_admin"
                    );
                    if (publicRoles.length === 0) return null;
                    return (
                      <div>
                        <div className="text-xs text-muted-foreground font-medium mb-1">Role</div>
                        <div className="flex flex-wrap gap-1">
                          {publicRoles.map((r: string) => {
                            const isCreatorRole = r === "creator";
                            return (
                              <Badge
                                key={r}
                                className={cn(
                                  "text-[10px] font-semibold px-2 py-0.5 uppercase tracking-wider",
                                  isCreatorRole
                                    ? "bg-gradient-to-r from-amber-500 to-orange-600 text-white border-0 shadow-sm"
                                    : "bg-secondary text-secondary-foreground",
                                )}
                              >
                                {r === "creator" ? "Creator" : r}
                              </Badge>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}

                  {/* Username */}
                  {profile.username && (
                    <div>
                      <div className="text-xs text-muted-foreground font-medium">Username</div>
                      <div className="font-mono text-foreground mt-0.5">@{profile.username}</div>
                    </div>
                  )}

                  {/* Email */}
                  {profile.email && (
                    <div>
                      <div className="text-xs text-muted-foreground font-medium">Email</div>
                      <div className="text-foreground mt-0.5 break-all">{profile.email}</div>
                    </div>
                  )}

                  {/* Website */}
                  {profile.website && (
                    <div>
                      <div className="text-xs text-muted-foreground font-medium">Website</div>
                      <a
                        href={
                          profile.website.startsWith("http")
                            ? profile.website
                            : `https://${profile.website}`
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary hover:underline flex items-center gap-1 mt-0.5"
                      >
                        <Globe className="h-3.5 w-3.5" />
                        {profile.website.replace(/^https?:\/\/(www\.)?/, "")}
                      </a>
                    </div>
                  )}

                  {/* Location */}
                  {profile.location && (
                    <div>
                      <div className="text-xs text-muted-foreground font-medium">Location</div>
                      <div className="text-foreground mt-0.5">{profile.location}</div>
                    </div>
                  )}

                  {/* Work */}
                  {profile.work && (
                    <div>
                      <div className="text-xs text-muted-foreground font-medium">Work</div>
                      <div className="text-foreground mt-0.5">{profile.work}</div>
                    </div>
                  )}

                  {/* Education */}
                  {profile.education && (
                    <div>
                      <div className="text-xs text-muted-foreground font-medium">Education</div>
                      <div className="text-foreground mt-0.5">{profile.education}</div>
                    </div>
                  )}

                  {/* Bio */}
                  {profile.bio && (
                    <div>
                      <div className="text-xs text-muted-foreground font-medium">Bio</div>
                      <div className="text-foreground text-xs mt-0.5 whitespace-pre-wrap leading-relaxed">
                        {profile.bio}
                      </div>
                    </div>
                  )}

                  {/* Skills */}
                  {profile.skills && profile.skills.length > 0 && (
                    <div className="pt-3 border-t">
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="text-xs text-muted-foreground font-medium">Skills</div>
                        {user?.id === profile.id && (
                          <button
                            onClick={() => setIsEditingSkills(!isEditingSkills)}
                            className="text-[10px] text-primary hover:underline"
                          >
                            {isEditingSkills ? "Done" : "Edit"}
                          </button>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {profile.skills.map((skill: string, idx: number) => (
                          <div key={skill} className="relative group/skill">
                            {editingSkillIdx === idx ? (
                              <div className="flex items-center gap-1">
                                <input
                                  value={editSkillValue}
                                  onChange={(e) => setEditSkillValue(e.target.value)}
                                  className="w-20 text-[10px] p-1 rounded border bg-background"
                                  autoFocus
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter" && editSkillValue.trim()) {
                                      const updated = [...(profile.skills || [])];
                                      updated[idx] = editSkillValue.trim();
                                      supabase
                                        .from("profiles")
                                        .update({ skills: updated })
                                        .eq("id", user!.id);
                                      setEditingSkillIdx(null);
                                      qc.invalidateQueries({ queryKey: ["public-profile", id] });
                                    }
                                    if (e.key === "Escape") setEditingSkillIdx(null);
                                  }}
                                />
                                <button
                                  onClick={async () => {
                                    if (!editSkillValue.trim()) return;
                                    const updated = [...(profile.skills || [])];
                                    updated[idx] = editSkillValue.trim();
                                    await supabase
                                      .from("profiles")
                                      .update({ skills: updated })
                                      .eq("id", user!.id);
                                    setEditingSkillIdx(null);
                                    qc.invalidateQueries({ queryKey: ["public-profile", id] });
                                  }}
                                  className="text-[10px] text-green-500 hover:underline"
                                >
                                  Save
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-0.5">
                                <SkillBadge skill={skill} className="text-[10px]" />
                                {isEditingSkills && (
                                  <>
                                    <button
                                      onClick={() => {
                                        setEditingSkillIdx(idx);
                                        setEditSkillValue(skill);
                                      }}
                                      className="opacity-0 group-hover/skill:opacity-100 text-muted-foreground hover:text-foreground transition-opacity"
                                    >
                                      <FileText className="h-2.5 w-2.5" />
                                    </button>
                                    <button
                                      onClick={async () => {
                                        const updated = (profile.skills || []).filter(
                                          (_: string, i: number) => i !== idx,
                                        );
                                        await supabase
                                          .from("profiles")
                                          .update({ skills: updated })
                                          .eq("id", user!.id);
                                        qc.invalidateQueries({ queryKey: ["public-profile", id] });
                                      }}
                                      className="opacity-0 group-hover/skill:opacity-100 text-muted-foreground hover:text-destructive transition-opacity"
                                    >
                                      <X className="h-2.5 w-2.5" />
                                    </button>
                                  </>
                                )}
                              </div>
                            )}
                          </div>
                        ))}
                        {isEditingSkills && (
                          <div className="flex items-center gap-1">
                            <input
                              value={newSkill}
                              onChange={(e) => setNewSkill(e.target.value)}
                              placeholder="Add skill..."
                              className="w-24 text-[10px] p-1 rounded border bg-background"
                              onKeyDown={async (e) => {
                                if (e.key === "Enter" && newSkill.trim()) {
                                  const updated = [...(profile.skills || []), newSkill.trim()];
                                  await supabase
                                    .from("profiles")
                                    .update({ skills: updated })
                                    .eq("id", user!.id);
                                  setNewSkill("");
                                  qc.invalidateQueries({ queryKey: ["public-profile", id] });
                                }
                              }}
                            />
                            <button
                              onClick={async () => {
                                if (!newSkill.trim()) return;
                                const updated = [...(profile.skills || []), newSkill.trim()];
                                await supabase
                                  .from("profiles")
                                  .update({ skills: updated })
                                  .eq("id", user!.id);
                                setNewSkill("");
                                qc.invalidateQueries({ queryKey: ["public-profile", id] });
                              }}
                              className="text-[10px] text-primary hover:underline"
                            >
                              Add
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Social links */}
                  {profile.social_links && typeof profile.social_links === "object" && (
                    <div className="pt-3 border-t space-y-2">
                      <div className="text-xs text-muted-foreground font-medium">Social media</div>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        {Object.entries(profile.social_links).map(([platform, url]) => {
                          if (!url || typeof url !== "string" || url.trim() === "") return null;
                          let displayName = platform.charAt(0).toUpperCase() + platform.slice(1);
                          if (platform === "twitter" || platform === "x")
                            displayName = "X (Twitter)";
                          else if (platform === "github") displayName = "GitHub";
                          else if (platform === "linkedin") displayName = "LinkedIn";
                          else if (platform === "youtube") displayName = "YouTube";
                          else if (platform === "instagram") displayName = "Instagram";
                          else if (platform === "twitch") displayName = "Twitch";
                          else if (platform === "tiktok") displayName = "TikTok";

                          return (
                            <a
                              key={platform}
                              href={url.startsWith("http") ? url : `https://${url}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-1.5 text-muted-foreground hover:text-primary transition-colors truncate p-1.5 rounded-lg hover:bg-secondary/40 border border-transparent hover:border-border"
                            >
                              <SocialIcon url={url} size={14} />
                              <div className="truncate leading-tight">
                                <div className="font-semibold text-foreground text-[11px]">
                                  {displayName}
                                </div>
                                <div className="text-[9px] text-muted-foreground truncate">
                                  {url.replace(/^https?:\/\/(www\.)?/, "")}
                                </div>
                              </div>
                            </a>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Interactive & Animated Achievements Box */}
              <div className="bg-card rounded-2xl border border-[#1D4ED8]/15 p-5 shadow-sm hover:shadow-md transition-shadow space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
                  <div className="flex items-center gap-2">
                    <div className="h-7 w-7 rounded-lg bg-[#1D4ED8]/12 text-[#1D4ED8] flex items-center justify-center">
                      <Trophy className="h-4 w-4" />
                    </div>
                    <h3 className="font-display font-bold text-base">Achievements</h3>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setAchievementFilter("earned")}
                      className={cn(
                        "text-[10px] font-bold px-2 py-1 rounded-full border transition cursor-pointer",
                        achievementFilter === "earned"
                          ? "bg-[#1D4ED8] text-white border-[#1D4ED8]"
                          : "bg-muted/40 text-muted-foreground border-border",
                      )}
                    >
                      {achievementsQ.data?.filter((b: any) => b.earned).length ?? 0} Earned
                    </button>
                    <button
                      type="button"
                      onClick={() => setAchievementFilter("all")}
                      className={cn(
                        "text-[10px] font-bold px-2 py-1 rounded-full border transition cursor-pointer",
                        achievementFilter === "all"
                          ? "bg-[#1D4ED8] text-white border-[#1D4ED8]"
                          : "bg-muted/40 text-muted-foreground border-border",
                      )}
                    >
                      All ({achievementsQ.data?.length ?? 0})
                    </button>
                  </div>
                </div>

                {achievementsQ.isLoading ? (
                  <div className="py-6 flex justify-center">
                    <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                  </div>
                ) : !achievementsQ.data ||
                  (achievementFilter === "earned" &&
                    achievementsQ.data.filter((b: any) => b.earned).length === 0) ? (
                  <div className="text-center py-6 text-xs text-muted-foreground">
                    No badges earned yet.
                  </div>
                ) : (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                    {achievementsQ.data
                      .filter((b: any) => (achievementFilter === "all" ? true : b.earned))
                      .map((badge: any, idx: number) => {
                        let BadgeSVG = CourseBadge;
                        if (badge.category === "xp") BadgeSVG = XpBadge;
                        else if (badge.category === "streak") BadgeSVG = StreakBadge;
                        else if (badge.category === "test") BadgeSVG = TestBadge;
                        else if (badge.category === "challenge") BadgeSVG = ChallengeBadge;

                        const tierAccent =
                          badge.category === "xp"
                            ? "from-[#1D4ED8]/15 to-[#00A6FB]/10 border-[#00A6FB]/30"
                            : badge.category === "streak"
                              ? "from-[#FF8A45]/18 to-amber-500/10 border-[#FF8A45]/35"
                              : "from-[#1D4ED8]/12 to-indigo-500/10 border-[#1D4ED8]/25";

                        return (
                          <motion.button
                            type="button"
                            key={badge.id}
                            initial={{ opacity: 0, scale: 0.92 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: Math.min(idx * 0.03, 0.35) }}
                            whileHover={{ scale: 1.06, y: -3 }}
                            whileTap={{ scale: 0.96 }}
                            onClick={() => setSelectedBadge(badge)}
                            className={cn(
                              "group relative flex flex-col items-center justify-center p-2.5 rounded-2xl border transition-all text-center cursor-pointer overflow-hidden",
                              badge.earned
                                ? `bg-gradient-to-br ${tierAccent} shadow-xs hover:shadow-md`
                                : "bg-muted/30 border-border/50 opacity-50 grayscale",
                            )}
                            title={`${badge.name} — Click for details`}
                          >
                            {badge.earned && (
                              <span className="pointer-events-none absolute -top-6 -right-6 h-12 w-12 rounded-full bg-[#00A6FB]/15 blur-xl group-hover:bg-[#00A6FB]/30 transition-colors" />
                            )}
                            <BadgeSVG className="w-10 h-10 mb-1.5 drop-shadow-xs transition-transform duration-300 group-hover:rotate-3" />
                            <span className="text-[10px] font-bold truncate w-full leading-tight text-foreground">
                              {badge.name}
                            </span>
                            {!badge.earned && (
                              <Lock className="h-2.5 w-2.5 text-muted-foreground mt-0.5" />
                            )}
                          </motion.button>
                        );
                      })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
        </div>
      </div>

      {/* Who Liked Modal (Posts & Projects) */}
      <Dialog open={Boolean(likesDialog)} onOpenChange={(o) => !o && setLikesDialog(null)}>
        <DialogContent className="max-w-sm rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-sm font-display flex items-center gap-2">
              <Heart className="h-4 w-4 text-pink-500 fill-pink-500" />
              {likesDialog?.title || "Liked by"} ({likesDialog?.likes.length ?? 0})
            </DialogTitle>
          </DialogHeader>
          {!likesDialog?.likes.length ? (
            <p className="text-xs text-muted-foreground py-4 text-center">No likes yet.</p>
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {likesDialog.likes.map((l: any) => {
                const lName = l.user?.full_name || "Learner";
                const uid = l.user_id || l.user?.id;
                return (
                  <div
                    key={l.id}
                    className="flex items-center justify-between gap-2 rounded-xl border p-2.5 bg-muted/20"
                  >
                    {uid ? (
                      <Link
                        to="/u/$id"
                        params={{ id: uid }}
                        onClick={() => setLikesDialog(null)}
                        className="flex items-center gap-2.5 min-w-0 hover:text-[#1D4ED8]"
                      >
                        <Avatar className="h-7 w-7">
                          <AvatarImage src={l.user?.avatar_url} />
                          <AvatarFallback className="text-[10px]">{lName.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <span className="text-xs font-semibold truncate">{lName}</span>
                      </Link>
                    ) : (
                      <span className="text-xs font-semibold truncate">{lName}</span>
                    )}
                    {uid && (
                      <Link
                        to="/u/$id"
                        params={{ id: uid }}
                        onClick={() => setLikesDialog(null)}
                        className="text-[11px] font-semibold text-[#1D4ED8] hover:underline shrink-0"
                      >
                        Profile →
                      </Link>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Interactive Achievement Details Modal */}
      <Dialog open={Boolean(selectedBadge)} onOpenChange={(o) => !o && setSelectedBadge(null)}>
        <DialogContent className="max-w-sm rounded-2xl">
          {selectedBadge && (
            <div className="text-center space-y-3 py-2">
              <div className="mx-auto w-20 h-20 rounded-2xl bg-[#1D4ED8]/10 border border-[#1D4ED8]/25 flex items-center justify-center">
                {selectedBadge.category === "xp" ? (
                  <XpBadge className="w-14 h-14" />
                ) : selectedBadge.category === "streak" ? (
                  <StreakBadge className="w-14 h-14" />
                ) : selectedBadge.category === "test" ? (
                  <TestBadge className="w-14 h-14" />
                ) : selectedBadge.category === "challenge" ? (
                  <ChallengeBadge className="w-14 h-14" />
                ) : (
                  <CourseBadge className="w-14 h-14" />
                )}
              </div>
              <div>
                <h3 className="font-display font-bold text-lg">{selectedBadge.name}</h3>
                <Badge
                  variant={selectedBadge.earned ? "default" : "secondary"}
                  className={cn(
                    "mt-1 text-[10px]",
                    selectedBadge.earned && "bg-[#1D4ED8] text-white",
                  )}
                >
                  {selectedBadge.earned ? "Unlocked Achievement" : "Locked Badge"}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {selectedBadge.description || "Complete platform milestones to earn this credential."}
              </p>
              <div className="rounded-xl border bg-muted/30 p-3 text-xs flex items-center justify-around">
                {Number(selectedBadge.xp_required) > 0 && (
                  <div>
                    <div className="text-[10px] text-muted-foreground uppercase">Target XP</div>
                    <div className="font-bold">{Number(selectedBadge.xp_required).toLocaleString()} XP</div>
                  </div>
                )}
                {Number(selectedBadge.streak_required) > 0 && (
                  <div>
                    <div className="text-[10px] text-muted-foreground uppercase">Streak Goal</div>
                    <div className="font-bold">{selectedBadge.streak_required} Days</div>
                  </div>
                )}
                {selectedBadge.earned_at && (
                  <div>
                    <div className="text-[10px] text-muted-foreground uppercase">Earned On</div>
                    <div className="font-bold">{format(new Date(selectedBadge.earned_at), "d MMM yyyy")}</div>
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Live Project Preview Modal (HTML/CSS/JS Playground + Media) */}
      <Dialog
        open={Boolean(previewProjectModal)}
        onOpenChange={(o) => !o && setPreviewProjectModal(null)}
      >
        <DialogContent className="w-[calc(100vw-1rem)] max-w-4xl max-h-[90vh] overflow-y-auto p-0 rounded-2xl">
          {previewProjectModal && (
            <>
              <div className="px-5 py-4 bg-gradient-to-r from-[#0A1128] to-[#1D4ED8] text-white flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display font-bold text-base">
                    {previewProjectModal.project.title}
                  </h3>
                  <p className="text-xs text-[#DBEAFE]/85">
                    {previewProjectModal.project.description || "Interactive Playground Project"}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      setPreviewProjectModal((p) => (p ? { ...p, viewport: "desktop" } : null))
                    }
                    className={cn(
                      "h-7 text-[11px] px-2 cursor-pointer",
                      previewProjectModal.viewport === "desktop"
                        ? "bg-white text-[#0A1128]"
                        : "bg-white/15 text-white",
                    )}
                  >
                    <Monitor className="h-3.5 w-3.5 mr-1" /> Desktop
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      setPreviewProjectModal((p) => (p ? { ...p, viewport: "mobile" } : null))
                    }
                    className={cn(
                      "h-7 text-[11px] px-2 cursor-pointer",
                      previewProjectModal.viewport === "mobile"
                        ? "bg-white text-[#0A1128]"
                        : "bg-white/15 text-white",
                    )}
                  >
                    <Smartphone className="h-3.5 w-3.5 mr-1" /> Mobile
                  </Button>
                </div>
              </div>

              <div className="p-4 sm:p-5 space-y-4">
                {previewProjectModal.loading ? (
                  <div className="py-16 flex flex-col items-center gap-2 text-xs text-muted-foreground">
                    <Loader2 className="h-6 w-6 animate-spin text-[#1D4ED8]" />
                    <span>Building live project preview...</span>
                  </div>
                ) : (() => {
                  const files = previewProjectModal.files || [];
                  const htmlFile = files.find((f: any) => /\.html?$/i.test(f.name));
                  const cssFile = files.find((f: any) => /\.css$/i.test(f.name));
                  const jsFile = files.find((f: any) => /\.(js|mjs)$/i.test(f.name));

                  if (htmlFile) {
                    const srcDoc = `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${
                      cssFile ? `<style>${cssFile.content || ""}</style>` : ""
                    }</head><body>${htmlFile.content || ""}${
                      jsFile ? `<script>${jsFile.content || ""}<\/script>` : ""
                    }</body></html>`;

                    return (
                      <div className="flex justify-center bg-muted/40 rounded-xl border p-3">
                        <iframe
                          title={previewProjectModal.project.title}
                          sandbox="allow-scripts"
                          srcDoc={srcDoc}
                          className={cn(
                            "rounded-lg border bg-white shadow-inner transition-all",
                            previewProjectModal.viewport === "mobile"
                              ? "w-[360px] h-[520px]"
                              : "w-full h-[460px]",
                          )}
                        />
                      </div>
                    );
                  }

                  if (previewProjectModal.project.screenshot_url || previewProjectModal.project.image_url) {
                    return (
                      <img
                        src={
                          previewProjectModal.project.screenshot_url ||
                          previewProjectModal.project.image_url
                        }
                        alt={previewProjectModal.project.title}
                        className="w-full max-h-[420px] object-contain rounded-xl border bg-muted/20"
                      />
                    );
                  }

                  if (files.length > 0) {
                    return (
                      <div className="space-y-2 max-h-[400px] overflow-y-auto">
                        {files.map((f: any) => (
                          <div key={f.id} className="rounded-xl border overflow-hidden">
                            <div className="px-3 py-1.5 bg-muted text-xs font-mono font-semibold">
                              {f.name}
                            </div>
                            <pre className="p-3 text-xs overflow-x-auto bg-card">
                              <code>{f.content}</code>
                            </pre>
                          </div>
                        ))}
                      </div>
                    );
                  }

                  return (
                    <div className="py-12 text-center text-xs text-muted-foreground space-y-2">
                      <FileCode className="h-8 w-8 mx-auto opacity-40" />
                      <p>No previewable HTML/CSS files saved in this project yet.</p>
                    </div>
                  );
                })()}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}

function CourseGrid({
  courses,
}: {
  courses: Array<{
    id: string;
    slug: string;
    title: string;
    cover_url: string | null;
    category?: string | null;
  }>;
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {courses.map((c) => (
        <Link
          key={c.id}
          to="/courses/$slug"
          params={{ slug: c.slug }}
          className="group rounded-2xl border bg-card overflow-hidden shadow-card hover:shadow-lg transition"
        >
          <div className="aspect-video bg-muted overflow-hidden">
            {(() => {
              const cover = getEffectiveCourseCover(c.slug, c.cover_url);
              return cover ? (
                <SafeImage
                  src={cover}
                  alt=""
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                />
              ) : (
                <div className="w-full h-full grid place-items-center">
                  <GraduationCap className="h-10 w-10 text-muted-foreground" />
                </div>
              );
            })()}
          </div>
          <div className="p-4">
            {c.category && (
              <Badge variant="secondary" className="text-[10px]">
                {c.category}
              </Badge>
            )}
            <h3 className="mt-2 font-display font-semibold leading-snug line-clamp-2 group-hover:text-primary">
              {c.title}
            </h3>
          </div>
        </Link>
      ))}
    </div>
  );
}
