import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EDIT_WINDOW_MS = 30_000;

async function resolveOrCreateBlogPostUuid(
  supabaseAdmin: any,
  opts: {
    postId?: string;
    slug?: string;
    title?: string;
    excerpt?: string;
    featured_image?: string;
    content?: string;
  },
): Promise<string | null> {
  if (opts.postId && UUID_REGEX.test(opts.postId)) {
    return opts.postId;
  }

  const slug = (opts.slug || opts.postId || "").trim().toLowerCase();
  if (!slug) return null;

  const { data: existing } = await supabaseAdmin
    .from("blog_posts")
    .select("id")
    .eq("slug", slug)
    .maybeSingle();

  if (existing?.id) return existing.id;

  // Materialize canonical/static article into blog_posts so likes & comments persist in Postgres cleanly
  const { data: created, error } = await supabaseAdmin
    .from("blog_posts")
    .insert({
      slug,
      title: (opts.title || slug.replace(/-/g, " ")).slice(0, 200),
      excerpt: (opts.excerpt || "").slice(0, 500) || null,
      featured_image: opts.featured_image || null,
      content: (opts.content || opts.title || slug).slice(0, 25_000),
      published: true,
      published_at: new Date().toISOString(),
    })
    .select("id")
    .maybeSingle();

  if (!error && created?.id) return created.id;

  // Retry read on race condition
  const { data: retry } = await supabaseAdmin
    .from("blog_posts")
    .select("id")
    .eq("slug", slug)
    .maybeSingle();
  return retry?.id || null;
}

export const getBlogEngagement = createServerFn({ method: "GET" })
  .validator((input: unknown) =>
    z
      .object({
        postId: z.string().optional(),
        slug: z.string().min(1),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    let targetId: string | null =
      data.postId && UUID_REGEX.test(data.postId) ? data.postId : null;

    if (!targetId) {
      const { data: row } = await supabaseAdmin
        .from("blog_posts")
        .select("id")
        .eq("slug", data.slug.trim().toLowerCase())
        .maybeSingle();
      targetId = row?.id || null;
    }

    if (!targetId) {
      return { resolvedPostId: null, likes: [], comments: [] };
    }

    const [likesRes, commentsRes] = await Promise.all([
      supabaseAdmin
        .from("blog_likes")
        .select("id, user_id, created_at")
        .eq("post_id", targetId),
      supabaseAdmin
        .from("blog_comments")
        .select("id, content, user_id, created_at")
        .eq("post_id", targetId)
        .order("created_at", { ascending: true }),
    ]);

    const userIds = Array.from(
      new Set(
        [
          ...(likesRes.data || []).map((l: any) => l.user_id),
          ...(commentsRes.data || []).map((c: any) => c.user_id),
        ].filter(Boolean),
      ),
    );

    const profileMap = new Map<string, { id: string; full_name: string | null; avatar_url: string | null }>();
    if (userIds.length > 0) {
      const { data: profiles } = await supabaseAdmin
        .from("profiles")
        .select("id, full_name, avatar_url")
        .in("id", userIds);
      for (const p of profiles || []) {
        profileMap.set(p.id, p);
      }
    }

    return {
      resolvedPostId: targetId,
      likes: (likesRes.data || []).map((l: any) => ({
        ...l,
        user: profileMap.get(l.user_id) || { id: l.user_id, full_name: "Learner", avatar_url: null },
      })),
      comments: (commentsRes.data || []).map((c: any) => ({
        ...c,
        profiles: c.user_id
          ? profileMap.get(c.user_id) || { id: c.user_id, full_name: "Learner", avatar_url: null }
          : { id: null, full_name: "Learner", avatar_url: null },
      })),
    };
  });

export const toggleBlogPostLike = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) =>
    z
      .object({
        postId: z.string().optional(),
        slug: z.string().min(1),
        title: z.string().optional(),
        excerpt: z.string().optional(),
        featured_image: z.string().optional(),
        content: z.string().optional(),
      })
      .parse(input),
  )
  .handler(async ({ context, data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const targetId = await resolveOrCreateBlogPostUuid(supabaseAdmin, data);
    if (!targetId) throw new Error("Unable to resolve article record.");

    const { data: existing } = await supabaseAdmin
      .from("blog_likes")
      .select("id")
      .eq("post_id", targetId)
      .eq("user_id", context.userId)
      .maybeSingle();

    if (existing?.id) {
      await supabaseAdmin.from("blog_likes").delete().eq("id", existing.id);
      return { liked: false };
    }

    const { error } = await supabaseAdmin
      .from("blog_likes")
      .insert({ post_id: targetId, user_id: context.userId });
    if (error) throw new Error(error.message);
    return { liked: true };
  });

export const addBlogPostComment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) =>
    z
      .object({
        postId: z.string().optional(),
        slug: z.string().min(1),
        title: z.string().optional(),
        excerpt: z.string().optional(),
        featured_image: z.string().optional(),
        content: z.string().optional(),
        commentContent: z.string().trim().min(1).max(2000),
      })
      .parse(input),
  )
  .handler(async ({ context, data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const targetId = await resolveOrCreateBlogPostUuid(supabaseAdmin, data);
    if (!targetId) throw new Error("Unable to resolve article record.");

    const { data: inserted, error } = await supabaseAdmin
      .from("blog_comments")
      .insert({
        post_id: targetId,
        user_id: context.userId,
        content: data.commentContent,
      })
      .select("id, created_at")
      .single();

    if (error) throw new Error(error.message);
    return inserted;
  });

export const editBlogPostComment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) =>
    z
      .object({
        commentId: z.string().uuid(),
        commentContent: z.string().trim().min(1).max(2000),
      })
      .parse(input),
  )
  .handler(async ({ context, data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: existing } = await supabaseAdmin
      .from("blog_comments")
      .select("id, user_id, created_at")
      .eq("id", data.commentId)
      .maybeSingle();

    if (!existing) throw new Error("Comment not found.");
    if (existing.user_id !== context.userId) {
      throw new Error("Only the comment author can edit this comment.");
    }
    if (Date.now() - new Date(existing.created_at).getTime() > EDIT_WINDOW_MS) {
      throw new Error("Edit window expired (comments can be edited within 30 seconds of posting).");
    }

    const { error } = await supabaseAdmin
      .from("blog_comments")
      .update({ content: data.commentContent })
      .eq("id", data.commentId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteBlogPostComment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => z.object({ commentId: z.string().uuid() }).parse(input))
  .handler(async ({ context, data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: existing } = await supabaseAdmin
      .from("blog_comments")
      .select("id, user_id")
      .eq("id", data.commentId)
      .maybeSingle();
    if (!existing) throw new Error("Comment not found.");

    const { data: roleRows } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId);
    const isAdmin = (roleRows || []).some(
      (r: any) => r.role === "admin" || r.role === "super_admin",
    );

    if (existing.user_id !== context.userId && !isAdmin) {
      throw new Error("Not authorized to delete this comment.");
    }

    const { error } = await supabaseAdmin.from("blog_comments").delete().eq("id", data.commentId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
