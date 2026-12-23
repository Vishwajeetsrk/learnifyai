/**
 * Learnify AI — Career OS 5.0 Canonical Source-of-Truth Domain Service
 *
 * Unifies Career Profile, Skill Evidence, Career Overview metrics, Next Best Action,
 * Roadmaps, ATS Analyses, Interviews, Username System, Privacy Visibility,
 * and OAuth Connection States.
 *
 * Zero fabricated metrics, zero silent auto-selections, explicit save destinations.
 */

import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { MENTORS } from "@/components/coaches/mentorData";
import { getCreditAccountSummary } from "./ai-credits.server";

export type SkillState =
  | "unknown"
  | "self_reported"
  | "resume_detected"
  | "course_verified"
  | "project_verified"
  | "mentor_verified"
  | "assessment_verified"
  | "mastered";

export type ProvenanceSource =
  | "user_entered"
  | "resume_parsed"
  | "linkedin_imported"
  | "course_verified"
  | "mentor_verified"
  | "admin_verified"
  | "ai_inferred";

export const RESERVED_USERNAMES = new Set([
  "admin",
  "super_admin",
  "superadmin",
  "administrator",
  "root",
  "system",
  "support",
  "help",
  "security",
  "billing",
  "official",
  "staff",
  "moderator",
  "mod",
  "learnify",
  "learnifyai",
  "api",
  "auth",
  "login",
  "signup",
  "settings",
  "dashboard",
  "career",
  "courses",
  "coaching",
  "creator",
  "mentor",
  "null",
  "undefined",
]);

export const ROLE_SKILL_BENCHMARKS: Record<string, Array<{ skill: string; weight: number }>> = {
  "Full Stack AI Engineer": [
    { skill: "React", weight: 20 },
    { skill: "TypeScript", weight: 15 },
    { skill: "Next.js", weight: 15 },
    { skill: "Python", weight: 15 },
    { skill: "OpenAI", weight: 15 },
    { skill: "PostgreSQL", weight: 20 },
  ],
  "Frontend Developer": [
    { skill: "React", weight: 25 },
    { skill: "TypeScript", weight: 25 },
    { skill: "Tailwind CSS", weight: 20 },
    { skill: "Next.js", weight: 15 },
    { skill: "Figma", weight: 15 },
  ],
  "Backend Developer": [
    { skill: "Node.js", weight: 25 },
    { skill: "Python", weight: 20 },
    { skill: "PostgreSQL", weight: 20 },
    { skill: "Redis", weight: 15 },
    { skill: "Docker", weight: 20 },
  ],
  "DevOps Engineer": [
    { skill: "Docker", weight: 25 },
    { skill: "Kubernetes", weight: 20 },
    { skill: "AWS", weight: 20 },
    { skill: "Linux", weight: 18 },
    { skill: "Terraform", weight: 17 },
  ],
  "Data Scientist": [
    { skill: "Python", weight: 30 },
    { skill: "Machine Learning", weight: 25 },
    { skill: "SQL", weight: 20 },
    { skill: "Deep Learning", weight: 15 },
    { skill: "Data Viz", weight: 10 },
  ],
};

function computeWeightedReadiness(params: {
  targetRole: string;
  confirmedSkills: Array<{ skill_name: string; state: string }>;
  latestAtsScore: number | null;
  roadmapProgress: number | null;
  completedInterviews: number;
  completedCourses: number;
}) {
  if (!params.targetRole || params.confirmedSkills.length === 0) {
    return {
      score: null as number | null,
      formula: "Requires target role and at least 1 confirmed/verified skill.",
      components: null,
    };
  }

  const benchmark =
    ROLE_SKILL_BENCHMARKS[params.targetRole] || ROLE_SKILL_BENCHMARKS["Full Stack AI Engineer"];
  const totalWeight = benchmark.reduce((s, r) => s + r.weight, 0) || 100;

  let matchedWeight = 0;
  const lowerSkills = new Set(params.confirmedSkills.map((s) => s.skill_name.toLowerCase()));
  for (const req of benchmark) {
    if (lowerSkills.has(req.skill.toLowerCase())) {
      matchedWeight += req.weight;
    }
  }

  // Strictly capped component scores summing max to 100
  const skillComponent = Math.min(50, Math.round((matchedWeight / totalWeight) * 50));
  const atsComponent =
    params.latestAtsScore !== null
      ? Math.min(20, Math.round((Math.min(100, params.latestAtsScore) / 100) * 20))
      : 0;
  const roadmapComponent =
    params.roadmapProgress !== null
      ? Math.min(15, Math.round((Math.min(100, params.roadmapProgress) / 100) * 15))
      : 0;
  const proofCount = Math.min(3, params.completedInterviews + params.completedCourses);
  const evidenceComponent = Math.min(15, Math.round((proofCount / 3) * 15));

  const total = Math.min(100, Math.max(0, skillComponent + atsComponent + roadmapComponent + evidenceComponent));

  return {
    score: total,
    formula:
      "50% Confirmed Target Role Skills + 20% Latest ATS Score + 15% Active Roadmap Progress + 15% Completed Courses & Mock Interviews (capped at 100%).",
    components: {
      skillComponent,
      atsComponent,
      roadmapComponent,
      evidenceComponent,
    },
  };
}

export const getCanonicalCareerOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const uid = context.userId!;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const [
      { data: profile },
      { data: careerProfile },
      { data: skillRows },
      { data: latestAts },
      { data: roadmaps },
      { data: interviews },
      { count: completedCoursesCount },
      { count: openJobsCount },
      creditSummary,
      { data: integrations },
    ] = await Promise.all([
      supabaseAdmin
        .from("profiles")
        .select("id, full_name, username, skills, work, education, location, bio")
        .eq("id", uid)
        .maybeSingle(),
      (supabaseAdmin as any).from("career_profiles").select("*").eq("user_id", uid).maybeSingle(),
      (supabaseAdmin as any).from("user_skill_evidence").select("*").eq("user_id", uid),
      (supabaseAdmin as any)
        .from("ats_analyses")
        .select("overall_score, target_role, grade, created_at")
        .eq("user_id", uid)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      (supabaseAdmin as any)
        .from("career_roadmaps")
        .select("id, title, target_role, progress_percent, updated_at")
        .eq("user_id", uid)
        .order("updated_at", { ascending: false })
        .limit(5),
      (supabaseAdmin as any)
        .from("interview_sessions")
        .select("id, overall_score, role, status, created_at")
        .eq("user_id", uid)
        .order("created_at", { ascending: false })
        .limit(5),
      supabaseAdmin
        .from("enrollments")
        .select("*", { count: "exact", head: true })
        .eq("user_id", uid),
      (supabaseAdmin as any).from("jobs" as any).select("*", { count: "exact", head: true }),
      getCreditAccountSummary(uid),
      (supabaseAdmin as any)
        .from("integration_connections")
        .select("provider, status, last_checked_at, expires_at")
        .eq("user_id", uid),
    ]);

    const confirmedSkills = (skillRows || []).filter(
      (s: any) => s.confirmed || s.state !== "unknown",
    );
    const targetRole: string =
      careerProfile?.target_roles?.[0] || latestAts?.target_role || "";
    const latestAtsScore: number | null =
      typeof latestAts?.overall_score === "number" ? latestAts.overall_score : null;
    const latestRoadmapProgress: number | null =
      roadmaps && roadmaps.length > 0 ? Number(roadmaps[0].progress_percent ?? 0) : null;
    const completedInterviews = (interviews || []).filter((i: any) => i.status === "completed").length;

    const readiness = computeWeightedReadiness({
      targetRole,
      confirmedSkills,
      latestAtsScore,
      roadmapProgress: latestRoadmapProgress,
      completedInterviews,
      completedCourses: completedCoursesCount ?? 0,
    });

    const hasResume = Boolean(careerProfile?.latest_resume_text?.trim());
    const hasTargetRole = Boolean(targetRole.trim());

    // Deterministic Next Best Action from real user state
    let nextAction = {
      title: "Build or Upload Your Resume",
      description: "Upload your resume or build one in Resume Studio to unlock ATS scoring and gap detection.",
      ctaLabel: "Build Resume",
      tabId: "resume",
    };

    if (!hasTargetRole || confirmedSkills.length === 0) {
      nextAction = {
        title: "Select Target Role & Confirm Skills",
        description: "Choose your target engineering role and confirm skills you have real evidence for.",
        ctaLabel: "Confirm Skills",
        tabId: "skillgap",
      };
    } else if (!hasResume) {
      nextAction = {
        title: "Upload or Create Your Canonical Resume",
        description: `Create a tailored resume for ${targetRole} to unlock real ATS scoring.`,
        ctaLabel: "Build Resume",
        tabId: "resume",
      };
    } else if (latestAtsScore === null) {
      nextAction = {
        title: "Run ATS Resume Scan",
        description: "Measure keyword alignment and formatting readiness against your target role.",
        ctaLabel: "Run ATS Scan",
        tabId: "ats",
      };
    } else if (!roadmaps || roadmaps.length === 0) {
      nextAction = {
        title: "Generate Your Career Roadmap",
        description: `Turn your ${confirmedSkills.length} confirmed skills and ATS insights into a sequenced plan.`,
        ctaLabel: "Build Roadmap",
        tabId: "roadmap",
      };
    } else if (completedInterviews === 0) {
      nextAction = {
        title: "Complete Your First Mock Interview",
        description: `Practice role-specific technical and behavioral interviews for ${targetRole}.`,
        ctaLabel: "Start Mock Interview",
        tabId: "interview",
      };
    } else {
      nextAction = {
        title: "Explore Role-Matched Tech Jobs",
        description: "Your Career OS profile is populated. Review jobs matched against your verified skills.",
        ctaLabel: "Find Matching Jobs",
        tabId: "job-board",
      };
    }

    return {
      user: {
        id: uid,
        fullName: profile?.full_name || null,
        username: profile?.username || null,
        hasTargetRole,
        targetRole: targetRole || null,
        hasResume,
      },
      metrics: {
        readinessScore: readiness.score,
        readinessFormula: readiness.formula,
        readinessComponents: readiness.components,
        confirmedSkillsCount: confirmedSkills.length,
        latestAtsScore,
        latestAtsGrade: latestAts?.grade || null,
        latestAtsAt: latestAts?.created_at || null,
        activeMentorsCount: MENTORS.length,
        openJobsCount: typeof openJobsCount === "number" ? openJobsCount : 0,
        roadmapsCount: (roadmaps || []).length,
        latestRoadmapProgress,
        completedInterviews,
        creditsAvailable: creditSummary.available,
        creditsAllowance: creditSummary.monthlyAllowance,
        creditUsagePercent: creditSummary.usagePercent,
        creditWarningLevel: creditSummary.warningLevel,
      },
      nextAction,
      integrations: integrations || [],
    };
  });

export const getCareerProfileData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const uid = context.userId!;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const [{ data: profile }, { data: cp }, { data: skills }] = await Promise.all([
      supabaseAdmin
        .from("profiles")
        .select("id, full_name, username, bio, location, work, education, website, skills, social_links, avatar_url")
        .eq("id", uid)
        .maybeSingle(),
      (supabaseAdmin as any).from("career_profiles").select("*").eq("user_id", uid).maybeSingle(),
      (supabaseAdmin as any).from("user_skill_evidence").select("*").eq("user_id", uid).order("updated_at", { ascending: false }),
    ]);

    return {
      profile: profile || null,
      careerProfile: cp || null,
      skills: skills || [],
    };
  });

export const saveCareerProfileSection = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        headline: z.string().max(300).optional(),
        target_roles: z.array(z.string().max(120)).max(10).optional(),
        career_goals: z.string().max(2000).optional(),
        location: z.string().max(200).optional(),
        work_preferences: z.record(z.any()).optional(),
        salary_preferences: z.record(z.any()).optional(),
        education: z.array(z.any()).optional(),
        experience: z.array(z.any()).optional(),
        projects: z.array(z.any()).optional(),
        latest_resume_text: z.string().max(50000).optional(),
        field_visibility: z.record(z.boolean()).optional(),
        ai_memory_enabled: z.boolean().optional(),
        source: z
          .enum([
            "user_entered",
            "resume_parsed",
            "linkedin_imported",
            "course_verified",
            "mentor_verified",
            "admin_verified",
            "ai_inferred",
          ])
          .optional()
          .default("user_entered"),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const uid = context.userId!;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: existing } = await (supabaseAdmin as any)
      .from("career_profiles")
      .select("*")
      .eq("user_id", uid)
      .maybeSingle();

    const mergedSourceLabels = { ...(existing?.source_labels || {}) };
    const now = new Date().toISOString();
    Object.keys(data).forEach((key) => {
      if (key !== "source") {
        mergedSourceLabels[key] = { source: data.source, updatedAt: now };
      }
    });

    const { source: _ignored, ...fields } = data;
    const payload = {
      user_id: uid,
      ...(existing || {}),
      ...fields,
      source_labels: mergedSourceLabels,
      updated_at: now,
    };

    const { data: saved, error } = await (supabaseAdmin as any)
      .from("career_profiles")
      .upsert(payload, { onConflict: "user_id" })
      .select("*")
      .single();

    if (error) throw new Error(error.message);

    return {
      success: true,
      careerProfile: saved,
      savedTo: "Career Profile (Database)",
      savedAt: now,
    };
  });

export const upsertUserSkillEvidence = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        skillName: z.string().min(1).max(80),
        category: z.string().max(60).optional().default("General"),
        state: z
          .enum([
            "unknown",
            "self_reported",
            "resume_detected",
            "course_verified",
            "project_verified",
            "mentor_verified",
            "assessment_verified",
            "mastered",
          ])
          .optional()
          .default("self_reported"),
        source: z
          .enum([
            "user_entered",
            "resume_parsed",
            "linkedin_imported",
            "course_verified",
            "mentor_verified",
            "admin_verified",
            "ai_inferred",
          ])
          .optional()
          .default("user_entered"),
        proficiency: z.number().int().min(0).max(5).optional().default(2),
        confirmed: z.boolean().optional().default(true),
        evidenceRef: z.string().max(300).optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const uid = context.userId!;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Never allow self-escalation to course_verified / mentor_verified / admin_verified
    const safeSource =
      data.source === "admin_verified" || data.source === "mentor_verified" || data.source === "course_verified"
        ? "user_entered"
        : data.source;
    const safeState =
      data.state === "course_verified" || data.state === "mentor_verified" || data.state === "assessment_verified"
        ? "self_reported"
        : data.state;

    const cleanName = data.skillName.trim();
    const { data: existing } = await (supabaseAdmin as any)
      .from("user_skill_evidence")
      .select("id")
      .eq("user_id", uid)
      .ilike("skill_name", cleanName)
      .maybeSingle();

    const now = new Date().toISOString();
    if (existing) {
      const { error } = await (supabaseAdmin as any)
        .from("user_skill_evidence")
        .update({
          category: data.category,
          state: safeState,
          source: safeSource,
          proficiency: data.proficiency,
          confirmed: data.confirmed,
          evidence_ref: data.evidenceRef || null,
          updated_at: now,
        })
        .eq("id", existing.id);
      if (error) throw new Error(error.message);
    } else {
      const { error } = await (supabaseAdmin as any).from("user_skill_evidence").insert({
        user_id: uid,
        skill_name: cleanName,
        category: data.category,
        state: safeState,
        source: safeSource,
        proficiency: data.proficiency,
        confirmed: data.confirmed,
        evidence_ref: data.evidenceRef || null,
        updated_at: now,
      });
      if (error) throw new Error(error.message);
    }

    return {
      success: true,
      savedTo: "Career Profile → Skill Evidence (Database)",
      savedAt: now,
    };
  });

export const removeUserSkillEvidence = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ skillName: z.string().min(1).max(80) }).parse(d))
  .handler(async ({ data, context }) => {
    const uid = context.userId!;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await (supabaseAdmin as any)
      .from("user_skill_evidence")
      .delete()
      .eq("user_id", uid)
      .ilike("skill_name", data.skillName.trim());
    if (error) throw new Error(error.message);
    return { success: true, savedTo: "Career Profile → Skill Evidence (Database)" };
  });

export const saveAtsAnalysisRecord = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        targetRole: z.string().min(1).max(200),
        industry: z.string().max(200).optional().default(""),
        resumeText: z.string().min(20).max(50000),
        overallScore: z.number().min(0).max(100),
        formatScore: z.number().min(0).max(100).optional(),
        keywordsScore: z.number().min(0).max(100).optional(),
        readabilityScore: z.number().min(0).max(100).optional(),
        impactScore: z.number().min(0).max(100).optional(),
        grade: z.string().max(4).optional(),
        presentKeywords: z.array(z.string()).optional().default([]),
        missingKeywords: z.array(z.string()).optional().default([]),
        analysisPayload: z.record(z.any()).optional().default({}),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const uid = context.userId!;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    await Promise.all([
      (supabaseAdmin as any).from("ats_analyses").insert({
        user_id: uid,
        target_role: data.targetRole,
        industry: data.industry,
        overall_score: Math.round(data.overallScore),
        format_score: data.formatScore !== undefined ? Math.round(data.formatScore) : null,
        keywords_score: data.keywordsScore !== undefined ? Math.round(data.keywordsScore) : null,
        readability_score: data.readabilityScore !== undefined ? Math.round(data.readabilityScore) : null,
        impact_score: data.impactScore !== undefined ? Math.round(data.impactScore) : null,
        grade: data.grade || null,
        present_keywords: data.presentKeywords,
        missing_keywords: data.missingKeywords,
        analysis_payload: data.analysisPayload,
      }),
      (supabaseAdmin as any).from("career_profiles").upsert(
        {
          user_id: uid,
          latest_resume_text: data.resumeText,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" },
      ),
    ]);

    return {
      success: true,
      savedTo: "ATS Analyses & Career Profile (Database)",
    };
  });

export const saveCareerRoadmapRecord = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        title: z.string().min(1).max(200),
        targetRole: z.string().min(1).max(200),
        sourceType: z.enum(["manual", "ai_mentor", "human_coach"]).optional().default("ai_mentor"),
        sourceLabel: z.string().max(150).optional(),
        timelineMonths: z.number().int().min(1).max(48).optional().default(12),
        data: z.record(z.any()),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const uid = context.userId!;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const phases = Array.isArray(data.data?.phases) ? data.data.phases : [];
    const totalMilestones = phases.reduce(
      (sum: number, p: any) => sum + (Array.isArray(p?.milestones) ? p.milestones.length : 0),
      0,
    );

    const { data: saved, error } = await (supabaseAdmin as any)
      .from("career_roadmaps")
      .insert({
        user_id: uid,
        title: data.title,
        target_role: data.targetRole,
        source_type: data.sourceType,
        source_label: data.sourceLabel || null,
        timeline_months: data.timelineMonths,
        data: data.data,
        total_milestones: totalMilestones,
        progress_percent: 0,
      })
      .select("*")
      .single();

    if (error) throw new Error(error.message);

    return {
      success: true,
      roadmap: saved,
      savedTo: "Career Roadmap (Database)",
    };
  });

export const listCareerRoadmaps = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const uid = context.userId!;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await (supabaseAdmin as any)
      .from("career_roadmaps")
      .select("*")
      .eq("user_id", uid)
      .order("updated_at", { ascending: false })
      .limit(20);
    if (error) return [];
    return data || [];
  });

export const checkUsernameAvailability = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ username: z.string().min(1).max(60) }).parse(d))
  .handler(async ({ data, context }) => {
    const raw = data.username.trim();
    const normalized = raw.toLowerCase();

    if (!/^[a-z0-9_]{3,24}$/.test(normalized)) {
      return {
        status: "invalid" as const,
        available: false,
        normalized,
        message: "Use 3–24 lowercase letters, numbers, or underscores.",
      };
    }

    if (RESERVED_USERNAMES.has(normalized)) {
      return {
        status: "reserved" as const,
        available: false,
        normalized,
        message: "This username is reserved for platform accounts.",
      };
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: taken } = await supabaseAdmin
      .from("profiles")
      .select("id")
      .ilike("username", normalized)
      .neq("id", context.userId!)
      .limit(1)
      .maybeSingle();

    if (taken) {
      return {
        status: "taken" as const,
        available: false,
        normalized,
        message: "Already taken by another learner.",
      };
    }

    return {
      status: "available" as const,
      available: true,
      normalized,
      message: "Username is available.",
    };
  });

export const changeUsername = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ username: z.string().min(3).max(24) }).parse(d))
  .handler(async ({ data, context }) => {
    const uid = context.userId!;
    const normalized = data.username.trim().toLowerCase();

    if (!/^[a-z0-9_]{3,24}$/.test(normalized)) {
      throw new Error("Invalid username format. Use 3–24 lowercase letters, numbers, or underscores.");
    }
    if (RESERVED_USERNAMES.has(normalized)) {
      throw new Error("That username is reserved.");
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Rate limit username edits: max 3 per 24h
    const since = new Date(Date.now() - 86_400_000).toISOString();
    const { count: recentChanges } = await (supabaseAdmin as any)
      .from("username_aliases")
      .select("*", { count: "exact", head: true })
      .eq("user_id", uid)
      .gte("created_at", since);

    if ((recentChanges ?? 0) >= 3) {
      throw new Error("Rate limit: You can change your username at most 3 times per 24 hours.");
    }

    const { data: taken } = await supabaseAdmin
      .from("profiles")
      .select("id")
      .ilike("username", normalized)
      .neq("id", uid)
      .maybeSingle();

    if (taken) {
      throw new Error("Username is already taken.");
    }

    const { data: currentProfile } = await supabaseAdmin
      .from("profiles")
      .select("username")
      .eq("id", uid)
      .maybeSingle();

    const oldUsername = currentProfile?.username || "";

    const { error: updErr } = await supabaseAdmin
      .from("profiles")
      .update({ username: normalized, updated_at: new Date().toISOString() })
      .eq("id", uid);

    if (updErr) throw new Error(updErr.message);

    if (oldUsername && oldUsername.toLowerCase() !== normalized) {
      try {
        await (supabaseAdmin as any).from("username_aliases").insert({
          user_id: uid,
          old_username: oldUsername.toLowerCase(),
          new_username: normalized,
          actor_id: uid,
        });
      } catch {}
    }

    try {
      await supabaseAdmin.from("admin_audit_logs").insert({
        admin_id: uid,
        action: "username_change",
        entity_type: "profiles",
        entity_id: uid,
        changes: { before: oldUsername, after: normalized },
      } as any);
    } catch {}

    return {
      success: true,
      username: normalized,
      publicUrl: `/u/@${normalized}`,
      savedTo: "Account Profile & Public URL Alias (Database)",
    };
  });

export const getUserIntegrationStatuses = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const uid = context.userId!;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: rows } = await (supabaseAdmin as any)
      .from("integration_connections")
      .select("provider, provider_member_id, status, scopes, expires_at, last_checked_at, last_error, metadata")
      .eq("user_id", uid);

    const byProvider: Record<string, any> = {};
    (rows || []).forEach((r: any) => {
      byProvider[r.provider] = r;
    });

    const hasLinkedInAppConfig = Boolean(process.env.LINKEDIN_CLIENT_ID?.trim());
    const hasGoogleCalendarConfig = Boolean(process.env.GOOGLE_CLIENT_ID?.trim());

    return {
      linkedin: {
        ...(byProvider.linkedin || {}),
        status: byProvider.linkedin?.status || "disconnected",
        appConfigured: hasLinkedInAppConfig,
        note: hasLinkedInAppConfig
          ? "LinkedIn OIDC / Posts API ready for user authorization."
          : "LinkedIn OAuth client credentials (LINKEDIN_CLIENT_ID) not configured on server.",
      },
      google_calendar: {
        ...(byProvider.google_calendar || {}),
        status: byProvider.google_calendar?.status || "disconnected",
        appConfigured: hasGoogleCalendarConfig,
        note: hasGoogleCalendarConfig
          ? "Google Calendar OAuth ready for user authorization."
          : "Google OAuth client credentials (GOOGLE_CLIENT_ID) not configured on server. .ICS export remains available.",
      },
    };
  });
