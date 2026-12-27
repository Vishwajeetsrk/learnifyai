import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

async function getAdminDb(userId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: roles } = await supabaseAdmin
    .from("user_roles")
    .select("role")
    .eq("user_id", userId);
  const userRoles = (roles ?? []).map((r: any) => r.role);
  if (!userRoles.includes("super_admin") && !userRoles.includes("admin")) {
    throw new Error("Forbidden: Admin privileges required.");
  }
  return supabaseAdmin;
}

/* ─── List all courses (admin) ─── */
export const adminListCourses = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = await getAdminDb(context.userId);
    const { data, error } = await db
      .from("courses")
      .select("*, modules:course_modules(count), lessons(count), enrollments(count)")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map((c: any) => ({
      ...c,
      modules_count: Number(c.modules?.[0]?.count ?? (Array.isArray(c.modules) ? c.modules.length : 0)),
      lessons_count: Number(c.lessons?.[0]?.count ?? (Array.isArray(c.lessons) ? c.lessons.length : 0)),
      enrolled_count: Number(
        c.enrollments?.[0]?.count ?? (Array.isArray(c.enrollments) ? c.enrollments.length : 0),
      ),
    }));
  });

/* ─── Get course detail with modules + lessons ─── */
export const adminGetCourse = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ courseId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await getAdminDb(context.userId);
    const { data: course, error: cErr } = await db
      .from("courses")
      .select("*")
      .eq("id", data.courseId)
      .single();
    if (cErr) throw new Error(cErr.message);

    const [{ data: modules }, { data: lessons }, { data: enrollments }] = await Promise.all([
      db
        .from("course_modules")
        .select("*")
        .eq("course_id", data.courseId)
        .order("order_index"),
      db
        .from("lessons")
        .select("*")
        .eq("course_id", data.courseId)
        .order("order_index"),
      db
        .from("enrollments")
        .select(
          "id, user_id, status, progress_pct, enrolled_at, completed_at, profiles:user_id(full_name, email)",
        )
        .eq("course_id", data.courseId)
        .order("enrolled_at", { ascending: false }),
    ]);

    return {
      course,
      modules: modules ?? [],
      lessons: lessons ?? [],
      enrollments: enrollments ?? [],
    };
  });

/* ─── Create course ─── */
export const adminCreateCourse = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        title: z.string().min(2).max(200),
        slug: z.string().min(2).max(200),
        description: z.string().max(2000).optional(),
        category: z.string().max(100).default("General"),
        level: z.enum(["beginner", "intermediate", "advanced"]).default("beginner"),
        price_inr: z.number().min(0).default(0),
        instructor: z.string().max(100).default("Learnify AI"),
        cover_url: z.string().max(500).optional(),
        duration_minutes: z.number().min(0).default(0),
        published: z.boolean().default(false),
        certificate_template_id: z.string().uuid().nullable().optional(),
        technology: z.string().max(100).nullable().optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const db = await getAdminDb(context.userId);
    const { technology, ...insertData } = data;
    const { error } = await db.from("courses").insert({
      ...insertData,
      created_by: context.userId,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/* ─── Update course ─── */
export const adminUpdateCourse = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        courseId: z.string().uuid(),
        title: z.string().min(2).max(200).optional(),
        slug: z.string().min(2).max(200).optional(),
        description: z.string().max(2000).optional(),
        category: z.string().max(100).optional(),
        level: z.enum(["beginner", "intermediate", "advanced"]).optional(),
        price_inr: z.number().min(0).optional(),
        instructor: z.string().max(100).optional(),
        cover_url: z.string().max(500).optional(),
        duration_minutes: z.number().min(0).optional(),
        published: z.boolean().optional(),
        certificate_template_id: z.string().uuid().nullable().optional(),
        technology: z.string().max(100).nullable().optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const db = await getAdminDb(context.userId);
    const { courseId, technology, ...updates } = data;
    const { error } = await db.from("courses").update(updates).eq("id", courseId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/* ─── Delete course ─── */
export const adminDeleteCourse = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ courseId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await getAdminDb(context.userId);
    const { error } = await db.from("courses").delete().eq("id", data.courseId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/* ─── Add module ─── */
export const adminAddModule = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        courseId: z.string().uuid(),
        title: z.string().min(2).max(200),
        description: z.string().max(1000).optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const db = await getAdminDb(context.userId);
    const { count } = await db
      .from("course_modules")
      .select("*", { count: "exact", head: true })
      .eq("course_id", data.courseId);
    const { error } = await db.from("course_modules").insert({
      course_id: data.courseId,
      title: data.title,
      description: data.description ?? "",
      order_index: count ?? 0,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/* ─── Update module ─── */
export const adminUpdateModule = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        moduleId: z.string().uuid(),
        title: z.string().min(2).max(200).optional(),
        description: z.string().max(1000).optional(),
        order_index: z.number().min(0).optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const db = await getAdminDb(context.userId);
    const { moduleId, ...updates } = data;
    const { error } = await db.from("course_modules").update(updates).eq("id", moduleId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/* ─── Delete module ─── */
export const adminDeleteModule = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ moduleId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await getAdminDb(context.userId);
    const { error } = await db.from("course_modules").delete().eq("id", data.moduleId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/* ─── Add lesson ─── */
export const adminAddLesson = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        courseId: z.string().uuid(),
        moduleId: z.string().uuid(),
        title: z.string().min(2).max(200),
        description: z.string().max(1000).optional(),
        video_url: z.string().max(500).optional(),
        duration_minutes: z.number().min(0).default(0),
        is_preview: z.boolean().default(false),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const db = await getAdminDb(context.userId);
    const { count } = await db
      .from("lessons")
      .select("*", { count: "exact", head: true })
      .eq("course_id", data.courseId);
    const { error } = await db.from("lessons").insert({
      course_id: data.courseId,
      module_id: data.moduleId,
      title: data.title,
      description: data.description ?? "",
      video_url: data.video_url ?? "",
      duration_minutes: data.duration_minutes,
      is_preview: data.is_preview,
      order_index: count ?? 0,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/* ─── Update lesson ─── */
export const adminUpdateLesson = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        lessonId: z.string().uuid(),
        title: z.string().min(2).max(200).optional(),
        description: z.string().max(1000).optional(),
        video_url: z.string().max(500).optional(),
        content_md: z.string().max(50000).optional(),
        duration_minutes: z.number().min(0).optional(),
        is_preview: z.boolean().optional(),
        order_index: z.number().min(0).optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const db = await getAdminDb(context.userId);
    const { lessonId, ...updates } = data;
    const { error } = await db.from("lessons").update(updates).eq("id", lessonId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/* ─── Delete lesson ─── */
export const adminDeleteLesson = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ lessonId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await getAdminDb(context.userId);
    const { error } = await db.from("lessons").delete().eq("id", data.lessonId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/* ─── Course analytics ─── */
export const adminCourseAnalytics = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = await getAdminDb(context.userId);
    const { data: courses, error } = await db
      .from("courses")
      .select("id, title, published, created_at")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);

    const results = await Promise.all(
      (courses ?? []).map(async (c: any) => {
        const [{ count: enrolled }, { count: completed }, { count: totalLessons }] =
          await Promise.all([
            db
              .from("enrollments")
              .select("*", { count: "exact", head: true })
              .eq("course_id", c.id),
            db
              .from("enrollments")
              .select("*", { count: "exact", head: true })
              .eq("course_id", c.id)
              .eq("status", "completed"),
            db
              .from("lessons")
              .select("*", { count: "exact", head: true })
              .eq("course_id", c.id),
          ]);
        return {
          ...c,
          enrolled: enrolled ?? 0,
          completed: completed ?? 0,
          totalLessons: totalLessons ?? 0,
        };
      }),
    );
    return results;
  });
