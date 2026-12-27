import { createFileRoute, Link } from "@tanstack/react-router";
import { format, formatDistanceToNow } from "date-fns";
import { Loader2, Calendar, ArrowLeft, Heart, MessageCircle, Trash2, Pencil } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { SafeImage } from "@/components/ui/SafeImage";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useEffect, useState } from "react";
import { BlogPostContent } from "@/components/blog/BlogPostContent";
import { FREE_COURSES_GUIDE_POST } from "@/lib/canonical-blog";
import { BLOG_POSTS_DATA } from "@/lib/blog-posts-data";
import { Clock, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  getBlogEngagement,
  toggleBlogPostLike,
  addBlogPostComment,
  editBlogPostComment,
  deleteBlogPostComment,
} from "@/lib/blog-engagement.functions";

const FALLBACK_POSTS: Record<string, any> = {
  "ultimate-guide-free-courses-certificates-2026": FREE_COURSES_GUIDE_POST,
  "free-courses-certificates-guide-2026": FREE_COURSES_GUIDE_POST,
  "the-ultimate-guide-to-free-courses-free-certificates-high-value-skills-in-2026": FREE_COURSES_GUIDE_POST,
  "free-courses-certificates-skills-2026": FREE_COURSES_GUIDE_POST,
  "guide-free-courses-2026": FREE_COURSES_GUIDE_POST,
  "free-courses-2026": FREE_COURSES_GUIDE_POST,
  ...BLOG_POSTS_DATA,
};

export const Route = createFileRoute("/blog/$slug")({
  head: ({ loaderData }) => {
    const post = (loaderData as any)?.post;
    if (!post) return { meta: [{ title: "Blog Post — Learnify AI" }] };

    const canonicalUrl = `https://www.learnifyai.in/blog/${post.slug}`;
    const imageUrl = post.featured_image || "https://www.learnifyai.in/logo.png";

    // Optimized concise SEO titles (<60 chars) to prevent search snippet truncation
    const SLUG_SEO_TITLES: Record<string, string> = {
      "full-stack-ai-engineer-roadmap-2026": "Full-Stack AI Engineer Roadmap 2026 | Learnify AI",
      "ultimate-guide-free-courses-certificates-2026": "Free Courses & Certificates Guide 2026 | Learnify AI",
      "cashfree-vs-razorpay-india-saas": "Cashfree vs Razorpay for India SaaS | Learnify AI",
      "autonomous-ai-agents-langgraph-python": "Production AI Agents: LangGraph & Python | Learnify AI",
    };
    const seoTitle =
      SLUG_SEO_TITLES[post.slug] ||
      (post.title?.length > 45 ? `${post.title.slice(0, 45).trim()}... | Learnify AI` : `${post.title} | Learnify AI`);
    const seoDesc = post.excerpt
      ? post.excerpt.length > 155
        ? `${post.excerpt.slice(0, 152).trim()}...`
        : post.excerpt
      : "Read our latest article on Learnify AI.";

    return {
      meta: [
        { title: seoTitle },
        { name: "description", content: seoDesc },
        {
          name: "keywords",
          content: `${post.title}, Learnify AI, Learnify, AI Learning, Career OS, EdTech`,
        },
        { property: "og:title", content: seoTitle },
        {
          property: "og:description",
          content: seoDesc,
        },
        { property: "og:image", content: imageUrl },
        { property: "og:url", content: canonicalUrl },
        { property: "og:type", content: "article" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: seoTitle },
        {
          name: "twitter:description",
          content: seoDesc,
        },
        { name: "twitter:image", content: imageUrl },
      ],
      links: [{ rel: "canonical", href: canonicalUrl }],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BlogPosting",
            mainEntityOfPage: {
              "@type": "WebPage",
              "@id": canonicalUrl,
            },
            headline: post.title,
            image: [imageUrl],
            datePublished: post.published_at || post.created_at,
            dateModified: post.published_at || post.created_at,
            description: post.excerpt || "",
            author: {
              "@type": "Organization",
              name: post.profiles?.full_name || "Learnify AI Editorial Team",
              url: "https://www.learnifyai.in",
            },
            publisher: {
              "@type": "Organization",
              name: "Learnify AI",
              logo: {
                "@type": "ImageObject",
                url: "https://www.learnifyai.in/logo.png",
              },
            },
          }),
        },
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              {
                "@type": "ListItem",
                position: 1,
                name: "Home",
                item: "https://www.learnifyai.in",
              },
              {
                "@type": "ListItem",
                position: 2,
                name: "Blog",
                item: "https://www.learnifyai.in/blog",
              },
              {
                "@type": "ListItem",
                position: 3,
                name: post.title,
                item: canonicalUrl,
              },
            ],
          }),
        },
      ],
    };
  },
  headers: () => ({
    "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
  }),
  loader: async ({ params }) => {
    // 1. Instant in-memory cache check (eliminates 1.2s cold start / DB network roundtrip for canonical articles)
    const normalizedSlug = params.slug.toLowerCase().trim();
    const fallback =
      FALLBACK_POSTS[normalizedSlug] ||
      (normalizedSlug.includes("free-course") ? FALLBACK_POSTS["ultimate-guide-free-courses-certificates-2026"] : null);

    if (fallback) {
      return { post: fallback };
    }

    // 2. Query Supabase for dynamic user/creator blog posts
    try {
      const searchSlugs = [params.slug];
      const { data } = await supabase
        .from("blog_posts")
        .select(
          "id, title, slug, content, excerpt, featured_image, author_id, published_at, created_at, profiles!author_id(full_name)",
        )
        .in("slug", searchSlugs)
        .eq("published", true)
        .maybeSingle();

      if (data) return { post: data };
    } catch {
      // Ignore database errors
    }

    return { post: null };
  },
  component: BlogPostPage,
  notFoundComponent: () => (
    <AppShell>
      <div className="min-h-[50vh] flex flex-col items-center justify-center gap-6 px-4">
        <div className="w-48 h-48">
          <img
            src="/illustrations/404_Page_not_found.svg"
            loading="lazy"
            alt="Not found"
            className="w-full h-full"
          />
        </div>
        <h1 className="text-2xl font-bold">Post not found</h1>
        <Link to="/blog" className="text-primary hover:underline">
          ← Back to blog
        </Link>
      </div>
    </AppShell>
  ),
});

function BlogPostPage() {
  const { post } = (Route.useLoaderData() ?? {}) as { post: any };
  const { user, isAdmin } = useAuth();
  const qc = useQueryClient();
  const [commentText, setCommentText] = useState("");
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editCommentText, setEditCommentText] = useState("");
  const [likesOpen, setLikesOpen] = useState(false);
  const [nowMs, setNowMs] = useState(0);

  useEffect(() => {
    setNowMs(Date.now());
    const t = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  const getEngagementFn = useServerFn(getBlogEngagement);
  const toggleLikeFn = useServerFn(toggleBlogPostLike);
  const addCommentFn = useServerFn(addBlogPostComment);
  const editCommentFn = useServerFn(editBlogPostComment);
  const deleteCommentFn = useServerFn(deleteBlogPostComment);

  const engagementKey = ["blog-engagement", post?.slug, post?.id];
  const { data: engagement } = useQuery({
    queryKey: engagementKey,
    enabled: Boolean(post?.slug),
    queryFn: async () =>
      await getEngagementFn({
        data: { postId: post?.id, slug: post?.slug },
      }),
  });

  const likes: any[] = engagement?.likes ?? [];
  const comments: any[] = engagement?.comments ?? [];

  if (!post) {
    return (
      <AppShell>
        <div className="min-h-[50vh] flex flex-col items-center justify-center gap-6 px-4 py-16">
          <h1 className="text-2xl font-bold">Post not found</h1>
          <Link to="/blog" className="text-primary hover:underline">
            ← Back to blog
          </Link>
        </div>
      </AppShell>
    );
  }

  const userLike = likes.find((l: any) => l.user_id === user?.id);

  const toggleLike = useMutation({
    mutationFn: async () => {
      if (!user) return;
      return await toggleLikeFn({
        data: {
          postId: post.id,
          slug: post.slug,
          title: post.title,
          excerpt: post.excerpt,
          featured_image: post.featured_image,
          content: post.content,
        },
      });
    },
    onMutate: async () => {
      if (!user) return;
      await qc.cancelQueries({ queryKey: engagementKey });
      const prev = qc.getQueryData<any>(engagementKey);
      const currentLikes: any[] = prev?.likes ?? [];
      const alreadyLiked = currentLikes.some((l: any) => l.user_id === user.id);
      const nextLikes = alreadyLiked
        ? currentLikes.filter((l: any) => l.user_id !== user.id)
        : [
            ...currentLikes,
            {
              id: `temp-like-${Date.now()}`,
              user_id: user.id,
              created_at: new Date().toISOString(),
              user: { id: user.id, full_name: user.user_metadata?.full_name || "You", avatar_url: null },
            },
          ];
      qc.setQueryData(engagementKey, { ...(prev || {}), likes: nextLikes });
      return { prev };
    },
    onError: (e: any, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(engagementKey, ctx.prev);
      toast.error(e?.message || "Failed to update like");
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: engagementKey });
    },
  });

  const addComment = useMutation({
    mutationFn: async () => {
      if (!user || !commentText.trim()) return;
      return await addCommentFn({
        data: {
          postId: post.id,
          slug: post.slug,
          title: post.title,
          excerpt: post.excerpt,
          featured_image: post.featured_image,
          content: post.content,
          commentContent: commentText.trim(),
        },
      });
    },
    onSuccess: () => {
      setCommentText("");
      qc.invalidateQueries({ queryKey: engagementKey });
      toast.success("Comment posted");
    },
    onError: (e: any) => toast.error(e?.message || "Failed to post comment"),
  });

  const editComment = useMutation({
    mutationFn: async ({ id, text }: { id: string; text: string }) =>
      await editCommentFn({ data: { commentId: id, commentContent: text } }),
    onSuccess: () => {
      setEditingCommentId(null);
      qc.invalidateQueries({ queryKey: engagementKey });
      toast.success("Comment updated");
    },
    onError: (e: any) => toast.error(e?.message || "Edit window expired"),
  });

  const deleteComment = useMutation({
    mutationFn: async (commentId: string) =>
      await deleteCommentFn({ data: { commentId } }),
    onMutate: async (commentId: string) => {
      await qc.cancelQueries({ queryKey: engagementKey });
      const prev = qc.getQueryData<any>(engagementKey);
      const currentComments: any[] = prev?.comments ?? [];
      qc.setQueryData(engagementKey, {
        ...(prev || {}),
        comments: currentComments.filter((c: any) => c.id !== commentId),
      });
      if (editingCommentId === commentId) setEditingCommentId(null);
      return { prev };
    },
    onSuccess: () => {
      toast.success("Comment deleted");
    },
    onError: (e: any, _commentId, ctx) => {
      if (ctx?.prev) qc.setQueryData(engagementKey, ctx.prev);
      toast.error(e?.message || "Failed to delete comment");
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: engagementKey });
    },
  });

  if (!post) {
    return (
      <AppShell>
        <div className="min-h-[50vh] flex flex-col items-center justify-center gap-4">
          <h1 className="text-2xl font-bold">Post not found</h1>
          <Link to="/blog" className="text-primary hover:underline">
            ← Back to blog
          </Link>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="min-h-screen bg-background">
        <div className="max-w-3xl mx-auto px-4 py-16">
          <Link
            to="/blog"
            className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-8"
          >
            <ArrowLeft className="h-4 w-4" /> Back to blog
          </Link>

          <h1 className="text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight mb-5 leading-tight font-display">
            {post.title}
          </h1>

          {/* Author Header Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 text-sm text-muted-foreground mb-8 pb-6 border-b border-border/60">
            <a
              href={post.author_linkedin || "https://www.linkedin.com/in/vishwajeetsrk"}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 group/author"
            >
              <img
                src={post.author_avatar || "/assets/vishwajeet-profile.png"}
                alt={post.author_name || "Vishwajeet"}
                className="h-12 w-12 rounded-full object-cover ring-2 ring-primary/30 shadow-md group-hover/author:ring-primary transition-all"
              />
              <div>
                <div className="font-bold text-foreground text-sm flex items-center gap-2 group-hover/author:text-primary transition-colors">
                  <span>{post.author_name || (post as any).profiles?.full_name || "Vishwajeet"}</span>
                  <Badge variant="secondary" className="text-[10px] py-0 px-2 bg-primary/10 text-primary border-primary/20 font-semibold">
                    Author
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground group-hover/author:text-foreground/80 transition-colors">
                  {post.author_role || "Founder & AI Architect · Learnify AI"}
                </p>
              </div>
            </a>

            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-primary" />
                {format(new Date(post.published_at || post.created_at), "PPP")}
              </span>
              <span>·</span>
              <span className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-primary" />
                {post.reading_time || 12} min read
              </span>
            </div>
          </div>

          {post.excerpt && (
            <p className="text-lg text-muted-foreground mb-8 leading-relaxed font-medium">{post.excerpt}</p>
          )}

          <BlogPostContent content={post.content} postTitle={post.title} />

          {/* About the Author Card */}
          <div className="my-12 p-6 rounded-2xl border border-border/80 bg-gradient-to-br from-card via-card to-primary/5 shadow-sm flex flex-col sm:flex-row items-center sm:items-start gap-5">
            <img
              src="/avatars/Vishwajeet.jpeg"
              alt="Vishwajeet"
              className="h-20 w-20 rounded-2xl object-cover ring-2 ring-primary/30 shadow-md shrink-0"
            />
            <div className="text-center sm:text-left space-y-1.5">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <h3 className="font-display font-bold text-base text-foreground">Vishwajeet</h3>
                <Badge variant="outline" className="text-[10px] font-semibold text-primary border-primary/30">
                  Founder &amp; AI Architect
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Building Learnify AI to democratize hands-on software masteries, AI agent engineering, and verifiable career growth for millions of learners across India and globally.
              </p>
              <div className="pt-2 flex items-center justify-center sm:justify-start gap-3 text-xs">
                <a
                  href="https://github.com/Vishwajeetsrk/learnifyai"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-primary hover:underline inline-flex items-center gap-1"
                >
                  GitHub @Vishwajeetsrk
                </a>
                <span className="text-muted-foreground">·</span>
                <Link to="/courses" className="font-medium text-muted-foreground hover:text-foreground">
                  Explore Masteries
                </Link>
              </div>
            </div>
          </div>

          <div className="mt-12 pt-8 border-t flex flex-wrap items-center gap-4 sm:gap-6">
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant={userLike ? "default" : "outline"}
                size="sm"
                disabled={toggleLike.isPending}
                onClick={() => {
                  if (!user) {
                    toast.error("Sign in to like posts");
                    return;
                  }
                  toggleLike.mutate();
                }}
                className={`gap-1.5 rounded-full ${
                  userLike
                    ? "bg-red-500 hover:bg-red-600 text-white border-red-500"
                    : "hover:text-red-500 hover:border-red-500/40"
                }`}
                title={userLike ? "Unlike post" : "Like post"}
              >
                <Heart className={`h-4 w-4 ${userLike ? "fill-current" : ""}`} />
                <span>{userLike ? "Liked" : "Like"}</span>
                <span className="font-mono text-xs opacity-85">({likes.length})</span>
              </Button>
              {likes.length > 0 && (
                <button
                  type="button"
                  onClick={() => setLikesOpen(true)}
                  className="text-xs text-muted-foreground hover:text-foreground hover:underline cursor-pointer"
                  title="View who liked this post"
                >
                  View likers
                </button>
              )}
            </div>
            <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <MessageCircle className="h-4 w-4" />
              <span>
                {comments.length} {comments.length === 1 ? "Comment" : "Comments"}
              </span>
            </span>
          </div>

          <Dialog open={likesOpen} onOpenChange={setLikesOpen}>
            <DialogContent className="max-w-sm rounded-2xl">
              <DialogHeader>
                <DialogTitle className="text-sm font-display flex items-center gap-2">
                  <Heart className="h-4 w-4 text-red-500 fill-red-500" />
                  Liked by ({likes.length})
                </DialogTitle>
              </DialogHeader>
              {likes.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-4">No likes yet.</p>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {likes.map((l: any) => (
                    <Link
                      key={l.id}
                      to="/u/$id"
                      params={{ id: l.user_id }}
                      onClick={() => setLikesOpen(false)}
                      className="flex items-center justify-between gap-2 rounded-xl border p-2.5 bg-muted/20 hover:border-primary/40"
                    >
                      <span className="text-xs font-semibold">{l.user?.full_name || "Learner"}</span>
                      <span className="text-[11px] text-primary font-medium">View profile →</span>
                    </Link>
                  ))}
                </div>
              )}
            </DialogContent>
          </Dialog>

          {/* Comments Section */}
          <div className="mt-10">
            <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
              <MessageCircle className="h-5 w-5" />
              Comments ({comments.length})
            </h2>

            <div className="space-y-4 mb-8">
              {comments.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">
                  No comments yet. Be the first to share your thoughts!
                </p>
              ) : (
                comments.map((c: any) => {
                  const isOwn = Boolean(user?.id && user.id === c.user_id);
                  const canDelete = isOwn || isAdmin;
                  const remSec =
                    isOwn && nowMs > 0
                      ? Math.max(
                          0,
                          Math.ceil((30_000 - (nowMs - new Date(c.created_at).getTime())) / 1000),
                        )
                      : 0;
                  const canEdit = isOwn && remSec > 0;
                  const authorName = c.profiles?.full_name || "Learner";
                  return (
                    <div key={c.id} className="rounded-xl border bg-card p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2 text-sm min-w-0">
                          <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center text-xs font-medium text-primary shrink-0">
                            {authorName[0]}
                          </div>
                          {c.user_id ? (
                            <Link
                              to="/u/$id"
                              params={{ id: c.user_id }}
                              className="font-medium hover:underline truncate"
                            >
                              {authorName}
                            </Link>
                          ) : (
                            <span className="font-medium">{authorName}</span>
                          )}
                          <span className="text-xs text-muted-foreground">
                            ·{" "}
                            {nowMs > 0
                              ? formatDistanceToNow(new Date(c.created_at), { addSuffix: true })
                              : format(new Date(c.created_at), "MMM d, yyyy")}
                          </span>
                        </div>
                        {(canEdit || canDelete) && (
                          <div className="flex items-center gap-1.5">
                            {canEdit && (
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  setEditingCommentId(c.id);
                                  setEditCommentText(c.content);
                                }}
                                className="h-7 px-2 text-xs text-primary hover:bg-primary/10"
                              >
                                <Pencil className="h-3 w-3 mr-1" /> Edit ({remSec}s)
                              </Button>
                            )}
                            {canDelete && (
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                onClick={() => deleteComment.mutate(c.id)}
                                className="h-7 px-2 text-xs text-destructive hover:bg-destructive/10"
                                title="Delete comment"
                              >
                                <Trash2 className="h-3 w-3 mr-1" /> Delete
                              </Button>
                            )}
                          </div>
                        )}
                      </div>
                      {editingCommentId === c.id ? (
                        <div className="space-y-2">
                          <Textarea
                            rows={2}
                            value={editCommentText}
                            onChange={(e) => setEditCommentText(e.target.value)}
                          />
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              disabled={!editCommentText.trim() || editComment.isPending}
                              onClick={() =>
                                editComment.mutate({ id: c.id, text: editCommentText.trim() })
                              }
                            >
                              Save
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setEditingCommentId(null)}
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <p className="text-sm text-foreground/90 whitespace-pre-wrap">{c.content}</p>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {user ? (
              <div className="space-y-3">
                <Textarea
                  rows={3}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Share your thoughts..."
                />
                <Button
                  onClick={() => addComment.mutate()}
                  disabled={!commentText.trim() || addComment.isPending}
                >
                  {addComment.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  Post Comment
                </Button>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4">
                <Link to="/login" className="text-primary hover:underline">
                  Sign in
                </Link>{" "}
                to join the conversation.
              </p>
            )}
          </div>

          {/* Related Articles (SEO Internal Link Network) */}
          <RelatedArticles currentPostId={post.id} currentSlug={post.slug} />
        </div>
      </div>
    </AppShell>
  );
}

const CANONICAL_RELATED_POSTS = [
  {
    id: "canonical-roadmap",
    title: "Full-Stack AI Engineer Roadmap 2026: Master TanStack, LangGraph & Vector DBs",
    slug: "full-stack-ai-engineer-roadmap-2026",
    excerpt:
      "The definitive guide to mastering React 19, Supabase pgvector, LangChain, Groq, and autonomous agents in 2026.",
    featured_image: "/illustrations/Website_building.svg",
    published_at: "2026-07-20",
  },
  {
    id: "canonical-free-courses",
    title: "The Ultimate Guide to Free Courses, Free Certificates & High-Value Skills in 2026",
    slug: "ultimate-guide-free-courses-certificates-2026",
    excerpt:
      "Discover thousands of free learning resources and certificate opportunities from Google, Harvard CS50, freeCodeCamp, and more.",
    featured_image: "/illustrations/Check-In_Stream.svg",
    published_at: "2026-08-01",
  },
  {
    id: "canonical-agents",
    title: "Building Production Autonomous AI Agents with LangGraph & Python in 2026",
    slug: "autonomous-ai-agents-langgraph-python",
    excerpt:
      "Step-by-step architectural breakdown to engineering fault-tolerant multi-agent loops and human-in-the-loop workflows.",
    featured_image: "/illustrations/AI_Spark_Interactive_Assistant.svg",
    published_at: "2026-07-18",
  },
  {
    id: "canonical-payment",
    title: "Cashfree vs Razorpay in 2026: The Definitive Payment Gateway Guide for Indian SaaS",
    slug: "cashfree-vs-razorpay-india-saas",
    excerpt:
      "Deep comparison of fees, recurring subscriptions, international payments, and GST compliance for Indian businesses.",
    featured_image:
      "/illustrations/Payment_Card_Security_animation_Floating_Cards_Morphing_into_Padlock.svg",
    published_at: "2026-07-15",
  },
];

function RelatedArticles({
  currentPostId,
  currentSlug,
}: {
  currentPostId?: string;
  currentSlug?: string;
}) {
  const isUuid = Boolean(
    currentPostId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(currentPostId),
  );
  const { data: related = [] } = useQuery({
    queryKey: ["related-blog-posts", currentPostId, currentSlug],
    queryFn: async () => {
      let query = supabase
        .from("blog_posts")
        .select("id, title, slug, excerpt, featured_image, published_at, created_at")
        .eq("published", true);
      if (isUuid && currentPostId) {
        query = query.neq("id", currentPostId);
      } else if (currentSlug) {
        query = query.neq("slug", currentSlug);
      }
      const { data } = await query
        .order("published_at", { ascending: false })
        .limit(3);
      return data ?? [];
    },
    enabled: Boolean(currentPostId || currentSlug),
  });

  const displayPosts =
    related.length > 0
      ? related
      : CANONICAL_RELATED_POSTS.filter(
          (c) => c.slug !== currentSlug && c.id !== currentPostId,
        ).slice(0, 3);

  if (displayPosts.length === 0) return null;

  return (
    <div className="mt-16 pt-12 border-t">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-8">
        <div>
          <h3 className="text-2xl font-bold tracking-tight">Related Articles</h3>
          <p className="text-sm text-muted-foreground">
            Expand your knowledge with more posts from Learnify AI.
          </p>
        </div>
        <Link to="/blog" className="text-sm font-semibold text-primary hover:underline">
          View all blog posts →
        </Link>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {displayPosts.map((rel: any) => (
          <Link
            key={rel.id}
            to="/blog/$slug"
            params={{ slug: rel.slug }}
            className="group flex flex-col overflow-hidden rounded-2xl border border-border/60 bg-card p-4 transition-all hover:border-primary/40 hover:shadow-lg"
          >
            {rel.featured_image && (
              <div className="relative h-36 overflow-hidden rounded-xl mb-3 bg-muted">
                <img
                  src={rel.featured_image}
                  alt={rel.title}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
            )}
            <span className="text-[11px] text-muted-foreground mb-1">
              {format(new Date(rel.published_at || rel.created_at), "MMM d, yyyy")}
            </span>
            <h4 className="font-semibold text-sm line-clamp-2 group-hover:text-primary transition-colors mb-2">
              {rel.title}
            </h4>
            {rel.excerpt && (
              <p className="text-xs text-muted-foreground line-clamp-2">{rel.excerpt}</p>
            )}
          </Link>
        ))}
      </div>
    </div>
  );
}
