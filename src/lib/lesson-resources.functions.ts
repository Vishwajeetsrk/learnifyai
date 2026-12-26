import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { CheatSheetData } from "@/components/cheat-sheet/CheatSheetGenerator";

export type LessonResourceKind = "pdf" | "ppt" | "word" | "cheatsheet" | "other";

export interface LessonResourceItem {
  id: string;
  kind: LessonResourceKind;
  title: string;
  fileUrl?: string;
  fileName?: string;
  fileSizeBytes?: number;
  mimeType?: string;
  cheatSheet?: CheatSheetData;
  createdAt: string;
  uploadedBy?: string;
}

const ResourceSchema = z.object({
  id: z.string().min(1).max(120),
  kind: z.enum(["pdf", "ppt", "word", "cheatsheet", "other"]),
  title: z.string().min(1).max(180),
  fileUrl: z.string().max(2048).optional(),
  fileName: z.string().max(260).optional(),
  fileSizeBytes: z.number().nonnegative().optional(),
  mimeType: z.string().max(160).optional(),
  cheatSheet: z.any().optional(),
  createdAt: z.string().max(80),
  uploadedBy: z.string().max(120).optional(),
});

async function checkIsAdmin(supabaseAdmin: any, userId: string): Promise<boolean> {
  const { data: roles } = await supabaseAdmin
    .from("user_roles")
    .select("role")
    .eq("user_id", userId);
  const roleList = (roles || []).map((r: any) => String(r.role || "").toLowerCase());
  return roleList.includes("super_admin") || roleList.includes("admin");
}

function resourceKey(lessonId: string) {
  return `lesson_resources:${lessonId}`;
}

export const getLessonResources = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      lessonId: z.string().uuid(),
      courseId: z.string().uuid(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const userId = context.userId;

    const [{ data: course }, { data: lesson }, isAdmin] = await Promise.all([
      supabaseAdmin
        .from("courses")
        .select("id, created_by, price_inr")
        .eq("id", data.courseId)
        .maybeSingle(),
      supabaseAdmin
        .from("lessons")
        .select("id, course_id, is_preview")
        .eq("id", data.lessonId)
        .maybeSingle(),
      checkIsAdmin(supabaseAdmin, userId),
    ]);

    if (!course || !lesson || lesson.course_id !== course.id) {
      return { resources: [] as LessonResourceItem[], locked: true };
    }

    const isCreator = course.created_by === userId;
    const isFreeOrPreview = (course.price_inr ?? 0) === 0 || Boolean(lesson.is_preview);

    let hasEnrollment = false;
    if (!isAdmin && !isCreator && !isFreeOrPreview) {
      const { data: enrollment } = await supabaseAdmin
        .from("enrollments")
        .select("id, status")
        .eq("user_id", userId)
        .eq("course_id", course.id)
        .maybeSingle();
      hasEnrollment = Boolean(
        enrollment && (enrollment.status === "active" || enrollment.status === "completed"),
      );
    }

    if (!isAdmin && !isCreator && !isFreeOrPreview && !hasEnrollment) {
      return { resources: [] as LessonResourceItem[], locked: true };
    }

    const { data: row } = await supabaseAdmin
      .from("site_settings")
      .select("value")
      .eq("key", resourceKey(data.lessonId))
      .maybeSingle();

    if (!row?.value) {
      return { resources: [] as LessonResourceItem[], locked: false };
    }

    try {
      const parsed = JSON.parse(row.value);
      const list = Array.isArray(parsed) ? (parsed as LessonResourceItem[]) : [];
      return { resources: list, locked: false };
    } catch {
      return { resources: [] as LessonResourceItem[], locked: false };
    }
  });

export const saveLessonResources = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      lessonId: z.string().uuid(),
      courseId: z.string().uuid(),
      resources: z.array(ResourceSchema).max(40),
    }),
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const userId = context.userId;

    const [{ data: course }, { data: lesson }, isAdmin] = await Promise.all([
      supabaseAdmin
        .from("courses")
        .select("id, created_by")
        .eq("id", data.courseId)
        .maybeSingle(),
      supabaseAdmin
        .from("lessons")
        .select("id, course_id")
        .eq("id", data.lessonId)
        .maybeSingle(),
      checkIsAdmin(supabaseAdmin, userId),
    ]);

    if (!course || !lesson || lesson.course_id !== course.id) {
      throw new Error("Lesson or course not found.");
    }

    if (!isAdmin && course.created_by !== userId) {
      throw new Error(
        "Forbidden: Creators can only manage lesson resources for their own courses.",
      );
    }

    const normalized: LessonResourceItem[] = data.resources.map((item) => ({
      ...item,
      uploadedBy: item.uploadedBy || userId,
    }));

    const { error } = await supabaseAdmin.from("site_settings").upsert(
      {
        key: resourceKey(data.lessonId),
        value: JSON.stringify(normalized),
        updated_at: new Date().toISOString(),
      },
      { onConflict: "key" },
    );

    if (error) {
      throw new Error(error.message || "Failed to save lesson resources");
    }

    return { ok: true, count: normalized.length };
  });

export const listMySavedCheatSheets = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const userId = context.userId;

    const { data: rows, error } = await supabaseAdmin
      .from("ai_outputs")
      .select("id, title, payload, created_at")
      .eq("user_id", userId)
      .eq("tool", "cheatsheet")
      .order("created_at", { ascending: false })
      .limit(40);

    if (error) {
      throw new Error(error.message);
    }

    const items: Array<{
      id: string;
      title: string;
      createdAt: string;
      data: CheatSheetData;
    }> = [];

    for (const row of rows ?? []) {
      const rawJson = (row as any)?.payload?.output?.json;
      if (!rawJson) continue;
      try {
        const parsed = typeof rawJson === "string" ? JSON.parse(rawJson) : rawJson;
        if (parsed && Array.isArray(parsed.sections)) {
          items.push({
            id: String(row.id),
            title: String(row.title || parsed.topic || "Cheat Sheet"),
            createdAt: String(row.created_at),
            data: parsed as CheatSheetData,
          });
        }
      } catch {
        // skip invalid JSON
      }
    }

    return { items };
  });
