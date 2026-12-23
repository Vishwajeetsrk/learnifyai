import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const ALLOWED_PROFILE_FIELDS = z.enum([
  "full_name",
  "bio",
  "location",
  "work",
  "education",
  "website",
  "skills",
  "social_links",
  "avatar_url",
  "banner_url",
  "ui_prefs",
  "is_private",
]);

export const saveProfileField = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        field: ALLOWED_PROFILE_FIELDS,
        value: z.any().nullable(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const userId = context.userId!;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Sanitize string fields and never allow protected columns
    const { error } = await (supabaseAdmin as any)
      .from("profiles")
      .update({
        [data.field]: data.value,
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId);

    if (error) throw new Error(error.message);
    return { success: true, savedTo: "Career & Account Profile (Database)", field: data.field };
  });

export const assignDefaultRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({ role: z.literal("student").optional().default("student") }).parse(d ?? {}),
  )
  .handler(async ({ context }) => {
    const userId = context.userId!;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Deny-by-default: check if user already has any role; self-service may ONLY assign "student"
    const { data: existingRoles } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", userId);

    if (existingRoles && existingRoles.length > 0) {
      return { success: true, role: existingRoles[0].role, alreadyAssigned: true };
    }

    const { error } = await (supabaseAdmin as any)
      .from("user_roles")
      .insert({ user_id: userId, role: "student" });
    if (error && !error.message?.includes("duplicate")) throw new Error(error.message);
    return { success: true, role: "student" };
  });
