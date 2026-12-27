import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const COMMENT_EDIT_WINDOW_MS = 30_000;

async function isUserAdmin(supabaseAdmin: any, userId: string): Promise<boolean> {
  const { data } = await supabaseAdmin.from("user_roles").select("role").eq("user_id", userId);
  return (data || []).some((r: any) => r.role === "admin" || r.role === "super_admin");
}

export const getPublicProfile = createServerFn({ method: "GET" })
  .validator((input: { id: string }) =>
    z.object({ id: z.string().min(1).max(100) }).parse(input)
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const rawId = data.id.trim();

    const request = getRequest();
    let currentUserId: string | null = null;
    if (request?.headers) {
      const cookieHeader = request.headers.get("cookie") || "";
      const cookiesMap: Record<string, string> = {};
      cookieHeader.split(";").forEach((c) => {
        const eqIndex = c.indexOf("=");
        if (eqIndex > -1) {
          cookiesMap[c.substring(0, eqIndex).trim()] = c.substring(eqIndex + 1).trim();
        }
      });
      const token =
        cookiesMap["sb-access-token"] ||
        cookiesMap["supabase-auth-token"] ||
        cookiesMap["sb-auth-token"] ||
        cookiesMap["sb-refresh-token"] ||
        Object.keys(cookiesMap).find((k) => k.startsWith("sb-") && k.endsWith("-auth-token")) ||
        Object.keys(cookiesMap).find((k) => k.startsWith("sb-") && !k.endsWith("-refresh-token"));
      if (token) {
        try {
          const {
            data: { user },
          } = await supabaseAdmin.auth.getUser(token);
          if (user) {
            currentUserId = user.id;
          }
        } catch (err) {
          console.error("Error parsing user token in getPublicProfile:", err);
        }
      }
    }

    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawId);

    // Resolve profile
    let profileData: any = null;
    if (isUuid) {
      const { data } = await supabaseAdmin
        .from("profiles")
        .select(
          "id, full_name, avatar_url, bio, created_at, banner_url, social_links, username, location, work, education, skills, email, website, xp, current_streak, ui_prefs"
        )
        .eq("id", rawId)
        .maybeSingle();
      profileData = data;
    } else {
      // Lookup by username (limit 1 so multiple matches never throw PGRST116)
      const { data } = await supabaseAdmin
        .from("profiles")
        .select(
          "id, full_name, avatar_url, bio, created_at, banner_url, social_links, username, location, work, education, skills, email, website, xp, current_streak, ui_prefs"
        )
        .ilike("username", rawId)
        .limit(1)
        .maybeSingle();
      profileData = data;

      // Check username_aliases for renamed handles
      if (!profileData) {
        try {
          const { data: alias } = await (supabaseAdmin as any)
            .from("username_aliases")
            .select("user_id")
            .ilike("old_username", rawId)
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle();
          if (alias?.user_id) {
            const { data: targetProfile } = await supabaseAdmin
              .from("profiles")
              .select(
                "id, full_name, avatar_url, bio, created_at, banner_url, social_links, username, location, work, education, skills, email, website, xp, current_streak, ui_prefs"
              )
              .eq("id", alias.user_id)
              .maybeSingle();
            profileData = targetProfile;
          }
        } catch {}
      }

      // Fallback: search by name, email prefix, or spaced handle
      if (!profileData) {
        const spaced = rawId.replace(/[-_]+/g, " ");
        const { data: fallback } = await supabaseAdmin
          .from("profiles")
          .select(
            "id, full_name, avatar_url, bio, created_at, banner_url, social_links, username, location, work, education, skills, email, website, xp, current_streak, ui_prefs"
          )
          .or(
            `username.ilike.${rawId},full_name.ilike.${rawId},full_name.ilike.%${spaced}%,email.ilike.${rawId}@%`,
          )
          .order("xp", { ascending: false })
          .limit(1)
          .maybeSingle();
        profileData = fallback;
      }
    }

    if (!profileData) return null;

    const id = profileData.id;
    const isOwner = currentUserId === id;
    const isPrivate = (profileData as any).is_private === true || (profileData.ui_prefs as any)?.is_private === true;

    // If profile is set to Private and visitor is not the owner, hide confidential activity
    if (isPrivate && !isOwner) {
      return {
        profile: {
          id: profileData.id,
          full_name: profileData.full_name,
          avatar_url: profileData.avatar_url,
          username: profileData.username,
          bio: "This profile is private.",
          created_at: profileData.created_at,
          is_private: true,
          social_links: null,
          skills: [],
          location: null,
          work: null,
          education: null,
          email: null,
          website: null,
          xp: 0,
          current_streak: 0,
          banner_url: profileData.banner_url,
        },
        is_private: true,
        subscribers: 0,
        likes: 0,
        certificates: 0,
        enrolled: [],
        created: [],
        projects: [],
        posts: [],
        roles: [],
      };
    }

    const [
      subRes,
      likesRes,
      enrollRes,
      createdRes,
      certsRes,
      projectsRes,
      postsRes,
      rolesRes,
      viewerRolesRes,
    ] = await Promise.all([
      supabaseAdmin
        .from("creator_subscriptions")
        .select("*", { count: "exact", head: true })
        .eq("creator_id", id),
      supabaseAdmin
        .from("lesson_likes")
        .select("*", { count: "exact", head: true })
        .eq("user_id", id),
      supabaseAdmin
        .from("enrollments")
        .select("course_id, enrolled_at, courses!inner(id, slug, title, cover_url, category)")
        .eq("user_id", id)
        .order("enrolled_at", { ascending: false })
        .limit(24),
      supabaseAdmin
        .from("courses")
        .select("id, slug, title, cover_url, category")
        .eq("created_by", id)
        .eq("published", true)
        .order("created_at", { ascending: false })
        .limit(24),
      supabaseAdmin
        .from("certificates")
        .select("*", { count: "exact", head: true })
        .eq("user_id", id),
      (() => {
        let query = supabaseAdmin
          .from("playground_projects")
          .select(
            "id, user_id, title, description, language, template, is_public, tags, screenshot_url, created_at, updated_at, github, image_url",
          )
          .eq("user_id", id);
        if (currentUserId !== id) {
          query = query.eq("is_public", true);
        }
        return query.order("updated_at", { ascending: false }).limit(24);
      })(),
      supabaseAdmin
        .from("posts" as any)
        .select(
          `
          *,
          author:profiles!posts_author_id_fkey (id, full_name, avatar_url),
          likes:post_likes(id, user_id, user:user_id(id, full_name, avatar_url)),
          comments:post_comments(id, content, author_id, created_at, author:author_id(id, full_name, avatar_url)),
          saves:post_saves(id, user_id)
        `
        )
        .eq("author_id", id)
        .order("created_at", { ascending: false })
        .limit(24),
      supabaseAdmin.from("user_roles").select("role").eq("user_id", id),
      currentUserId
        ? supabaseAdmin.from("user_roles").select("role").eq("user_id", currentUserId)
        : Promise.resolve({ data: [] }),
    ]);

    const rawRoles = rolesRes.data?.map((r: any) => r.role) ?? [];
    const viewerIsAdmin = (viewerRolesRes.data ?? []).some(
      (r: any) => r.role === "admin" || r.role === "super_admin"
    );
    const sanitizedRoles = viewerIsAdmin
      ? rawRoles
      : rawRoles.filter((r: string) => r !== "admin" && r !== "super_admin");

    const sanitizedProfile = {
      ...profileData,
      email: isOwner || profileData.ui_prefs?.show_email === true ? profileData.email : null,
    };

    const rawProjects: any[] = projectsRes.data ?? [];
    let hydratedProjects = rawProjects;

    if (rawProjects.length > 0) {
      const pIds = rawProjects.map((p) => p.id);
      const [pLikesRes, pCommentsRes, pFilesRes] = await Promise.all([
        supabaseAdmin
          .from("project_likes")
          .select("id, project_id, user_id, created_at")
          .in("project_id", pIds),
        supabaseAdmin
          .from("project_comments")
          .select("id, project_id, user_id, content, created_at")
          .in("project_id", pIds)
          .order("created_at", { ascending: true }),
        supabaseAdmin
          .from("playground_files")
          .select("id, project_id, name, language")
          .in("project_id", pIds),
      ]);

      const actorIds = Array.from(
        new Set(
          [
            ...(pLikesRes.data || []).map((l: any) => l.user_id),
            ...(pCommentsRes.data || []).map((c: any) => c.user_id),
          ].filter(Boolean),
        ),
      );
      const actorMap = new Map<string, { id: string; full_name: string | null; avatar_url: string | null }>();
      if (actorIds.length > 0) {
        const { data: actorProfiles } = await supabaseAdmin
          .from("profiles")
          .select("id, full_name, avatar_url")
          .in("id", actorIds);
        for (const ap of actorProfiles || []) {
          actorMap.set(ap.id, ap);
        }
      }

      const likesByProj = new Map<string, any[]>();
      for (const l of pLikesRes.data || []) {
        const list = likesByProj.get(l.project_id) || [];
        list.push({
          ...l,
          user: actorMap.get(l.user_id) || { id: l.user_id, full_name: "Learner", avatar_url: null },
        });
        likesByProj.set(l.project_id, list);
      }

      const commentsByProj = new Map<string, any[]>();
      for (const c of pCommentsRes.data || []) {
        const list = commentsByProj.get(c.project_id) || [];
        list.push({
          ...c,
          author: actorMap.get(c.user_id) || { id: c.user_id, full_name: "Learner", avatar_url: null },
        });
        commentsByProj.set(c.project_id, list);
      }

      const filesCountByProj = new Map<string, number>();
      for (const f of pFilesRes.data || []) {
        filesCountByProj.set(f.project_id, (filesCountByProj.get(f.project_id) || 0) + 1);
      }

      hydratedProjects = rawProjects.map((p) => ({
        ...p,
        project_likes: likesByProj.get(p.id) || [],
        project_comments: commentsByProj.get(p.id) || [],
        file_count: filesCountByProj.get(p.id) || 0,
      }));
    }

    return {
      profile: sanitizedProfile,
      is_private: false,
      subscribers: subRes.count ?? 0,
      likes: likesRes.count ?? 0,
      certificates: certsRes.count ?? 0,
      enrolled: (enrollRes.data ?? []).map((e: any) => e.courses).filter(Boolean),
      created: createdRes.data ?? [],
      projects: hydratedProjects,
      posts: postsRes.data ?? [],
      roles: sanitizedRoles,
    };
  });

export const toggleProfilePostLike = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => z.object({ postId: z.string().uuid() }).parse(input))
  .handler(async ({ context, data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: existing } = await (supabaseAdmin as any)
      .from("post_likes")
      .select("id")
      .eq("post_id", data.postId)
      .eq("user_id", context.userId)
      .maybeSingle();

    if (existing?.id) {
      await (supabaseAdmin as any).from("post_likes").delete().eq("id", existing.id);
      return { liked: false };
    }
    const { error } = await (supabaseAdmin as any)
      .from("post_likes")
      .insert({ post_id: data.postId, user_id: context.userId });
    if (error) throw new Error(error.message);
    return { liked: true };
  });

export const addProfilePostComment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) =>
    z.object({ postId: z.string().uuid(), content: z.string().trim().min(1).max(2000) }).parse(input),
  )
  .handler(async ({ context, data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: inserted, error } = await (supabaseAdmin as any)
      .from("post_comments")
      .insert({
        post_id: data.postId,
        author_id: context.userId,
        content: data.content,
      })
      .select("id, created_at")
      .single();
    if (error) throw new Error(error.message);
    return inserted;
  });

export const editProfilePostComment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) =>
    z.object({ commentId: z.string().uuid(), content: z.string().trim().min(1).max(2000) }).parse(input),
  )
  .handler(async ({ context, data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: existing, error: fetchErr } = await (supabaseAdmin as any)
      .from("post_comments")
      .select("id, author_id, created_at")
      .eq("id", data.commentId)
      .maybeSingle();
    if (fetchErr || !existing) throw new Error("Comment not found.");
    if (existing.author_id !== context.userId) {
      throw new Error("Only the comment author can edit this comment.");
    }
    const elapsed = Date.now() - new Date(existing.created_at).getTime();
    if (elapsed > COMMENT_EDIT_WINDOW_MS) {
      throw new Error("Edit window expired (comments can only be edited within 30 seconds of posting).");
    }
    const { error } = await (supabaseAdmin as any)
      .from("post_comments")
      .update({ content: data.content, updated_at: new Date().toISOString() })
      .eq("id", data.commentId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteProfilePostComment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => z.object({ commentId: z.string().uuid() }).parse(input))
  .handler(async ({ context, data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: comment } = await (supabaseAdmin as any)
      .from("post_comments")
      .select("id, author_id, post_id")
      .eq("id", data.commentId)
      .maybeSingle();
    if (!comment) throw new Error("Comment not found.");
    const { data: post } = await (supabaseAdmin as any)
      .from("posts")
      .select("author_id")
      .eq("id", comment.post_id)
      .maybeSingle();
    const admin = await isUserAdmin(supabaseAdmin, context.userId);
    if (comment.author_id !== context.userId && post?.author_id !== context.userId && !admin) {
      throw new Error("Not authorized to delete this comment.");
    }
    const { error } = await (supabaseAdmin as any).from("post_comments").delete().eq("id", data.commentId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const toggleProfileProjectLike = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => z.object({ projectId: z.string().uuid() }).parse(input))
  .handler(async ({ context, data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: existing } = await supabaseAdmin
      .from("project_likes")
      .select("id")
      .eq("project_id", data.projectId)
      .eq("user_id", context.userId)
      .maybeSingle();

    if (existing?.id) {
      await supabaseAdmin.from("project_likes").delete().eq("id", existing.id);
      return { liked: false };
    }
    const { error } = await supabaseAdmin
      .from("project_likes")
      .insert({ project_id: data.projectId, user_id: context.userId });
    if (error) throw new Error(error.message);
    return { liked: true };
  });

export const addProfileProjectComment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) =>
    z.object({ projectId: z.string().uuid(), content: z.string().trim().min(1).max(2000) }).parse(input),
  )
  .handler(async ({ context, data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: inserted, error } = await supabaseAdmin
      .from("project_comments")
      .insert({
        project_id: data.projectId,
        user_id: context.userId,
        content: data.content,
      })
      .select("id, created_at")
      .single();
    if (error) throw new Error(error.message);
    return inserted;
  });

export const editProfileProjectComment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) =>
    z.object({ commentId: z.string().uuid(), content: z.string().trim().min(1).max(2000) }).parse(input),
  )
  .handler(async ({ context, data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: existing, error: fetchErr } = await supabaseAdmin
      .from("project_comments")
      .select("id, user_id, created_at")
      .eq("id", data.commentId)
      .maybeSingle();
    if (fetchErr || !existing) throw new Error("Comment not found.");
    if (existing.user_id !== context.userId) {
      throw new Error("Only the comment author can edit this comment.");
    }
    const elapsed = Date.now() - new Date(existing.created_at).getTime();
    if (elapsed > COMMENT_EDIT_WINDOW_MS) {
      throw new Error("Edit window expired (comments can only be edited within 30 seconds of posting).");
    }
    const { error } = await supabaseAdmin
      .from("project_comments")
      .update({ content: data.content })
      .eq("id", data.commentId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteProfileProjectComment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => z.object({ commentId: z.string().uuid() }).parse(input))
  .handler(async ({ context, data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: comment } = await supabaseAdmin
      .from("project_comments")
      .select("id, user_id, project_id")
      .eq("id", data.commentId)
      .maybeSingle();
    if (!comment) throw new Error("Comment not found.");
    const { data: proj } = await supabaseAdmin
      .from("playground_projects")
      .select("user_id")
      .eq("id", comment.project_id)
      .maybeSingle();
    const admin = await isUserAdmin(supabaseAdmin, context.userId);
    if (comment.user_id !== context.userId && proj?.user_id !== context.userId && !admin) {
      throw new Error("Not authorized to delete this comment.");
    }
    const { error } = await supabaseAdmin.from("project_comments").delete().eq("id", data.commentId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const getPublicProjectPreview = createServerFn({ method: "GET" })
  .validator((input: unknown) => z.object({ projectId: z.string().uuid() }).parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const request = getRequest();
    let viewerId: string | null = null;
    if (request?.headers) {
      const cookieHeader = request.headers.get("cookie") || "";
      const tokenMatch = cookieHeader.match(/(?:^|;\s*)sb-[^=]+-auth-token=([^;]+)/) ||
        cookieHeader.match(/(?:^|;\s*)sb-access-token=([^;]+)/);
      if (tokenMatch?.[1]) {
        try {
          const { data: authRes } = await supabaseAdmin.auth.getUser(tokenMatch[1]);
          viewerId = authRes?.user?.id || null;
        } catch {}
      }
    }

    const { data: project, error } = await supabaseAdmin
      .from("playground_projects")
      .select("id, user_id, title, description, language, template, is_public, github, image_url, screenshot_url")
      .eq("id", data.projectId)
      .maybeSingle();
    if (error || !project) throw new Error("Project not found.");
    if (!project.is_public && project.user_id !== viewerId) {
      throw new Error("This project is private.");
    }

    const { data: files } = await supabaseAdmin
      .from("playground_files")
      .select("id, name, path, language, content")
      .eq("project_id", data.projectId)
      .order("name", { ascending: true });

    return {
      project,
      files: files || [],
    };
  });

export const getCreatorAnalytics = createServerFn({ method: "GET" })
  .validator((input: { id: string }) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const id = data.id;

    // Get creator's courses with lesson ids
    const { data: courses } = await supabaseAdmin
      .from("courses")
      .select("id, slug, title, cover_url")
      .eq("created_by", id);
    const courseIds = (courses ?? []).map((c) => c.id);

    if (courseIds.length === 0) {
      return { subscribers: 0, totalLikes: 0, totalViews: 0, totalEnrollments: 0, courses: [] };
    }

    const { data: lessons } = await supabaseAdmin
      .from("lessons")
      .select("id, course_id")
      .in("course_id", courseIds);
    const lessonIds = (lessons ?? []).map((l) => l.id);
    const lessonsByCourse = new Map<string, string[]>();
    for (const l of lessons ?? []) {
      const arr = lessonsByCourse.get(l.course_id) ?? [];
      arr.push(l.id);
      lessonsByCourse.set(l.course_id, arr);
    }

    const [subRes, enrollRes, likesRes, viewsRes] = await Promise.all([
      supabaseAdmin
        .from("creator_subscriptions")
        .select("*", { count: "exact", head: true })
        .eq("creator_id", id),
      supabaseAdmin.from("enrollments").select("course_id").in("course_id", courseIds),
      lessonIds.length
        ? supabaseAdmin.from("lesson_likes").select("lesson_id").in("lesson_id", lessonIds)
        : Promise.resolve({ data: [] as any[] }),
      lessonIds.length
        ? supabaseAdmin.from("lesson_views").select("lesson_id").in("lesson_id", lessonIds)
        : Promise.resolve({ data: [] as any[] }),
    ]);

    const enrollByCourse = new Map<string, number>();
    for (const e of enrollRes.data ?? [])
      enrollByCourse.set(e.course_id, (enrollByCourse.get(e.course_id) ?? 0) + 1);

    const likesByLesson = new Map<string, number>();
    for (const l of (likesRes.data ?? []) as any[])
      likesByLesson.set(l.lesson_id, (likesByLesson.get(l.lesson_id) ?? 0) + 1);

    const viewsByLesson = new Map<string, number>();
    for (const v of (viewsRes.data ?? []) as any[])
      viewsByLesson.set(v.lesson_id, (viewsByLesson.get(v.lesson_id) ?? 0) + 1);

    const perCourse = (courses ?? []).map((c) => {
      const lids = lessonsByCourse.get(c.id) ?? [];
      const likes = lids.reduce((s, lid) => s + (likesByLesson.get(lid) ?? 0), 0);
      const views = lids.reduce((s, lid) => s + (viewsByLesson.get(lid) ?? 0), 0);
      return {
        id: c.id,
        slug: c.slug,
        title: c.title,
        cover_url: c.cover_url,
        lessons: lids.length,
        likes,
        views,
        enrollments: enrollByCourse.get(c.id) ?? 0,
      };
    });

    return {
      subscribers: subRes.count ?? 0,
      totalLikes: perCourse.reduce((s, c) => s + c.likes, 0),
      totalViews: perCourse.reduce((s, c) => s + c.views, 0),
      totalEnrollments: perCourse.reduce((s, c) => s + c.enrollments, 0),
      courses: perCourse.sort((a, b) => b.views - a.views),
    };
  });
