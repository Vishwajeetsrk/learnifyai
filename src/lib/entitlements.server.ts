/**
 * Learnify AI — Central Server-Side Entitlement Resolver
 *
 * Separates Payment Status (Razorpay verified) from Product Entitlement.
 * Never trusts client-provided plan names, roles, or subscription flags.
 */

import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { getCreditAccountSummary } from "./ai-credits.server";

export interface UserEntitlements {
  userId: string;
  planName: string;
  subscriptionStatus: string;
  periodEnd: string | null;
  roles: string[];
  isAdmin: boolean;
  isSuperAdmin: boolean;
  isCreator: boolean;
  isCoach: boolean;
  hasPro: boolean;
  hasCareerPro: boolean;
  hasEnterprise: boolean;
  creditsAvailable: number;
  creditsMonthlyAllowance: number;
  enrolledCourseIds: string[];
  capabilities: {
    courseAccessAll: boolean;
    aiCredits: boolean;
    careerStudioFull: boolean;
    interviewStudio: boolean;
    coachBooking: boolean;
    mentorMessaging: boolean;
    certificateIssuance: boolean;
  };
}

export async function resolveUserEntitlements(userId: string): Promise<UserEntitlements> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

  const [{ data: sub }, { data: rolesRows }, { data: enrollments }, creditSummary] =
    await Promise.all([
      (supabaseAdmin as any)
        .from("user_subscriptions")
        .select("status, current_period_end, pricing_plans(name, price_inr, max_courses)")
        .eq("user_id", userId)
        .maybeSingle(),
      supabaseAdmin.from("user_roles").select("role").eq("user_id", userId),
      supabaseAdmin.from("enrollments").select("course_id").eq("user_id", userId),
      getCreditAccountSummary(userId),
    ]);

  const roles = (rolesRows ?? []).map((r: any) => String(r.role));
  const isSuperAdmin = roles.includes("super_admin");
  const isAdmin = isSuperAdmin || roles.includes("admin");
  const isCreator = roles.includes("creator") || isAdmin;
  const isCoach = roles.includes("coach") || isAdmin;

  const rawStatus = String(sub?.status || "free").toLowerCase();
  const periodEnd: string | null = sub?.current_period_end || null;
  const periodValid = !periodEnd || new Date(periodEnd).getTime() > Date.now();
  const isSubActive =
    (rawStatus === "active" ||
      rawStatus === "cancellation_scheduled" ||
      rawStatus === "renewal_failed") &&
    periodValid;

  const planName = isSubActive ? String(sub?.pricing_plans?.name || "Free") : "Free";
  const planLower = planName.toLowerCase();

  const hasEnterprise = planLower.includes("enterprise") || isAdmin;
  const hasCareerPro = hasEnterprise || planLower.includes("career");
  const hasPro = hasCareerPro || planLower.includes("pro") || planLower.includes("student");

  const enrolledCourseIds = (enrollments ?? []).map((e: any) => e.course_id).filter(Boolean);

  return {
    userId,
    planName,
    subscriptionStatus: isSubActive ? rawStatus : "free",
    periodEnd,
    roles,
    isAdmin,
    isSuperAdmin,
    isCreator,
    isCoach,
    hasPro,
    hasCareerPro,
    hasEnterprise,
    creditsAvailable: creditSummary.available,
    creditsMonthlyAllowance: creditSummary.monthlyAllowance,
    enrolledCourseIds,
    capabilities: {
      courseAccessAll: hasPro || isAdmin,
      aiCredits: creditSummary.available > 0 || isAdmin,
      careerStudioFull: hasCareerPro || isAdmin,
      interviewStudio: hasCareerPro || hasPro || isAdmin,
      coachBooking: true,
      mentorMessaging: creditSummary.available > 0 || hasPro || isAdmin,
      certificateIssuance: hasPro || enrolledCourseIds.length > 0 || isAdmin,
    },
  };
}

export async function hasCourseAccess(userId: string, courseId: string): Promise<boolean> {
  const ent = await resolveUserEntitlements(userId);
  if (ent.capabilities.courseAccessAll) return true;
  if (ent.enrolledCourseIds.includes(courseId)) return true;

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: course } = await supabaseAdmin
    .from("courses")
    .select("price_inr, created_by")
    .eq("id", courseId)
    .maybeSingle();

  if (!course) return false;
  if (course.created_by === userId) return true;
  return Number((course as any).price_inr ?? 0) === 0;
}

export async function hasAICredits(userId: string, required = 1): Promise<boolean> {
  const ent = await resolveUserEntitlements(userId);
  if (ent.isAdmin) return true;
  return ent.creditsAvailable >= required;
}

export async function hasCareerStudio(userId: string): Promise<boolean> {
  const ent = await resolveUserEntitlements(userId);
  return ent.capabilities.careerStudioFull;
}

export async function hasInterviewStudio(userId: string): Promise<boolean> {
  const ent = await resolveUserEntitlements(userId);
  return ent.capabilities.interviewStudio;
}

export async function hasCoachAccess(userId: string): Promise<boolean> {
  const ent = await resolveUserEntitlements(userId);
  return ent.isCoach;
}

export async function hasMentorAccess(userId: string): Promise<boolean> {
  const ent = await resolveUserEntitlements(userId);
  return ent.capabilities.mentorMessaging;
}

export async function hasCertificateAccess(userId: string): Promise<boolean> {
  const ent = await resolveUserEntitlements(userId);
  return ent.capabilities.certificateIssuance;
}

export const getMyEntitlements = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    return resolveUserEntitlements(context.userId!);
  });
