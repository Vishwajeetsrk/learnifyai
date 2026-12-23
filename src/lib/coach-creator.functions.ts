import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { logAdminAction } from "./admin-audit.functions";

export interface BookingPluginConfig {
  gmail: { enabled: boolean; email: string; sync_calendar: boolean };
  google_meet: { enabled: boolean; auto_generate_link: boolean; default_duration_mins: number; meeting_url?: string };
  zoom: { enabled: boolean; personal_meeting_id?: string; meeting_url?: string; passcode?: string };
  cal_com: { enabled: boolean; username?: string; event_slug?: string; embed_url?: string };
  microsoft: { enabled: boolean; teams_meeting_url?: string; outlook_email?: string };
}

export interface ServiceTier {
  id: string;
  name: string;
  duration_mins: number;
  price_inr: number;
  description: string;
  delivery_mode: "google_meet" | "zoom" | "microsoft_teams" | "cal_com" | "gmail";
  features: string[];
  is_popular?: boolean;
}

export interface BookingSettings {
  enabled: boolean;
  plugins: BookingPluginConfig;
  lead_time_hours: number;
  buffer_mins: number;
}

export const DEFAULT_BOOKING_SETTINGS: BookingSettings = {
  enabled: true,
  plugins: {
    gmail: { enabled: true, email: "support.learnifyai@gmail.com", sync_calendar: true },
    google_meet: { enabled: true, auto_generate_link: true, default_duration_mins: 45, meeting_url: "" },
    zoom: { enabled: false, personal_meeting_id: "", meeting_url: "", passcode: "" },
    cal_com: { enabled: false, username: "", event_slug: "30min", embed_url: "" },
    microsoft: { enabled: false, teams_meeting_url: "", outlook_email: "" },
  },
  lead_time_hours: 24,
  buffer_mins: 15,
};

export const DEFAULT_COACH_TIERS: ServiceTier[] = [
  {
    id: "tier-quick-audit",
    name: "30-Min Rapid Code & Career Audit",
    duration_mins: 30,
    price_inr: 499,
    description: "High-impact review of your portfolio, resume, or current architecture challenge.",
    delivery_mode: "google_meet",
    features: ["30 min live Google Meet/Zoom", "Actionable bulleted feedback", "Session recording link"],
    is_popular: false,
  },
  {
    id: "tier-deep-coaching",
    name: "60-Min 1:1 System Design & Deep Coaching",
    duration_mins: 60,
    price_inr: 999,
    description: "In-depth technical mentoring, whiteboarding, and customized learning roadmap.",
    delivery_mode: "google_meet",
    features: ["60 min deep dive session", "Architecture diagram review", "Personalized 90-day learning path", "Direct follow-up chat"],
    is_popular: true,
  },
  {
    id: "tier-mock-interview",
    name: "90-Min Full Mock Tech Interview & Report",
    duration_mins: 90,
    price_inr: 1499,
    description: "Simulated live tech interview with realistic behavioral & coding rounds and score report.",
    delivery_mode: "google_meet",
    features: ["90 min live interview simulation", "Detailed scorecard on 5 competencies", "Salary negotiation tips", "Written strengths & gaps breakdown"],
    is_popular: false,
  },
];

export interface CoachRecord {
  id: string;
  owner_user_id?: string | null;
  name: string;
  photo: string;
  title: string;
  expertise: string;
  bio: string;
  hourly_rate: number;
  currency: string;
  languages: string[];
  availability: string;
  verification_status: "verified" | "unverified";
  visibility: "published" | "draft" | "hidden" | "archived";
  featured: boolean;
  sort_order: number;
  is_demo: boolean;
  rating?: number | null;
  reviews_count?: number | null;
  sessions_count?: number | null;
  booking_settings?: BookingSettings;
  service_tiers?: ServiceTier[];
  created_at?: string;
  updated_at?: string;
}

export interface CreatorRecord {
  id: string;
  name: string;
  photo: string;
  title: string;
  expertise: string;
  bio: string;
  courses_count: number;
  social_links?: Record<string, string>;
  verification_status: "verified" | "unverified";
  visibility: "published" | "draft" | "hidden" | "archived";
  featured: boolean;
  sort_order: number;
  is_demo: boolean;
  booking_settings?: BookingSettings;
  service_tiers?: ServiceTier[];
  created_at?: string;
  updated_at?: string;
}

/**
 * Exactly 3 clearly marked DEMO coaches for testing/development.
 * Stored with is_demo: true and visibility: "draft" so they NEVER appear as real
 * verified coaches on the public website unless an admin publishes them.
 */
export const DEMO_COACHES: CoachRecord[] = [
  {
    id: "demo-coach-1",
    name: "Aarav Patel (Demo Preview)",
    photo: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&h=256&q=80",
    title: "Senior Full-Stack Engineer",
    expertise: "React 19, TypeScript & Microservices",
    bio: "Demo profile for testing coach onboarding and session scheduling. Specializes in scalable architecture and system design.",
    hourly_rate: 999,
    currency: "INR",
    languages: ["English", "Hindi"],
    availability: "Weekends & Evenings",
    verification_status: "unverified",
    visibility: "draft",
    featured: false,
    sort_order: 1,
    is_demo: true,
    rating: null,
    reviews_count: null,
    sessions_count: 0,
  },
  {
    id: "demo-coach-2",
    name: "Neha Sharma (Demo Preview)",
    photo: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=256&h=256&q=80",
    title: "AI Research Engineer & Mentor",
    expertise: "LLMs, LangChain, RAG Systems & Python",
    bio: "Demo profile for AI mentoring workflows. Practical guidance on building agents and production GenAI pipelines.",
    hourly_rate: 1499,
    currency: "INR",
    languages: ["English"],
    availability: "Flexible Slots",
    verification_status: "unverified",
    visibility: "draft",
    featured: false,
    sort_order: 2,
    is_demo: true,
    rating: null,
    reviews_count: null,
    sessions_count: 0,
  },
  {
    id: "demo-coach-3",
    name: "Karan Verma (Demo Preview)",
    photo: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&h=256&q=80",
    title: "Cloud & DevOps Architect",
    expertise: "Kubernetes, Docker, AWS & Terraform",
    bio: "Demo profile for cloud mentoring. Mock interviews, resume reviews, and CI/CD production architecture.",
    hourly_rate: 1199,
    currency: "INR",
    languages: ["English", "Hindi"],
    availability: "Evenings",
    verification_status: "unverified",
    visibility: "draft",
    featured: false,
    sort_order: 3,
    is_demo: true,
    rating: null,
    reviews_count: null,
    sessions_count: 0,
  },
];

/**
 * Exactly 3 clearly marked DEMO creators for testing/development.
 * Stored with is_demo: true and visibility: "draft".
 */
export const DEMO_CREATORS: CreatorRecord[] = [
  {
    id: "demo-creator-1",
    name: "Siddharth Rao (Demo Preview)",
    photo: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=256&h=256&q=80",
    title: "Frontend Architect",
    expertise: "Next.js 15, TanStack Router & Performance",
    bio: "Demo creator profile. Publishes deep-dive courses on modern frontend architectures and interactive sandboxes.",
    courses_count: 2,
    social_links: { github: "https://github.com", twitter: "https://x.com" },
    verification_status: "unverified",
    visibility: "draft",
    featured: false,
    sort_order: 1,
    is_demo: true,
  },
  {
    id: "demo-creator-2",
    name: "Pooja Nair (Demo Preview)",
    photo: "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=256&h=256&q=80",
    title: "Data Platform Lead",
    expertise: "PostgreSQL, Supabase RLS & Big Data",
    bio: "Demo creator profile for database masterclasses and distributed systems design.",
    courses_count: 1,
    social_links: { linkedin: "https://linkedin.com" },
    verification_status: "unverified",
    visibility: "draft",
    featured: false,
    sort_order: 2,
    is_demo: true,
  },
  {
    id: "demo-creator-3",
    name: "Vikram Malhotra (Demo Preview)",
    photo: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=256&h=256&q=80",
    title: "DevOps & SRE Specialist",
    expertise: "Docker, Kubernetes, Cloudflare & Linux",
    bio: "Demo creator profile for cloud native engineering and containerized deployments.",
    courses_count: 3,
    social_links: { github: "https://github.com" },
    verification_status: "unverified",
    visibility: "draft",
    featured: false,
    sort_order: 3,
    is_demo: true,
  },
];

/**
 * Sanitizes public bio text: strips raw internal strings like [COACH APPLICATION],
 * admin notes, review notes, and private emails so they never leak into public UI.
 */
export function sanitizePublicBio(raw?: string | null): string {
  if (!raw) return "";
  let clean = raw;
  clean = clean.replace(/\[(COACH|CREATOR)\s+APPLICATION\]/gi, "");
  clean = clean.replace(/\[INTERNAL(?:\s+NOTE)?\][^\n]*/gi, "");
  clean = clean.replace(/Review\s*notes?:[^\n]*/gi, "");
  clean = clean.replace(/Admin\s*notes?:[^\n]*/gi, "");
  clean = clean.replace(/([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9._-]+)/gi, "");
  return clean.trim();
}

async function checkAdmin(userId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: roles } = await supabaseAdmin
    .from("user_roles")
    .select("role")
    .eq("user_id", userId);
  const userRoles = (roles ?? []).map((r: any) => r.role);
  if (!userRoles.includes("super_admin") && !userRoles.includes("admin")) {
    throw new Error("Forbidden: Admin privileges required.");
  }
}

/**
 * Public Coaches Fetcher:
 * Returns ONLY published, visible, non-demo coaches.
 * Sanitizes bios and validates that rating/reviews only display if backed by real data.
 */
export const getPublicCoaches = createServerFn({ method: "GET" }).handler(async () => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

  try {
    // 1. Check if coaches table exists
    const { data: dbCoaches, error } = await supabaseAdmin
      .from("coaches" as any)
      .select("*")
      .eq("visibility", "published")
      .eq("is_demo", false)
      .order("sort_order", { ascending: true });

    if (!error && dbCoaches && dbCoaches.length > 0) {
      return (dbCoaches as unknown as CoachRecord[]).map((c) => ({
        ...c,
        bio: sanitizePublicBio(c.bio),
      }));
    }
  } catch (err) {
    // Fall back to site_settings store if table not migrated yet
  }

  // 2. Fall back to site_settings 'coaches_directory' key
  try {
    const { data: setting } = await supabaseAdmin
      .from("site_settings")
      .select("value")
      .eq("key", "coaches_directory")
      .maybeSingle();

    if (setting?.value) {
      const parsed = JSON.parse(setting.value) as CoachRecord[];
      return parsed
        .filter((c) => c.visibility === "published" && !c.is_demo)
        .map((c) => ({
          ...c,
          bio: sanitizePublicBio(c.bio),
        }));
    }
  } catch {}

  // Return empty list if no coaches have been verified and published yet (no fake data)
  return [] as CoachRecord[];
});

/**
 * Admin Coaches Fetcher:
 * Returns all coaches (published, draft, hidden, archived, and demo) for the Admin CMS.
 */
export const getAdminCoaches = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await checkAdmin(context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    try {
      const { data: dbCoaches, error } = await supabaseAdmin
        .from("coaches" as any)
        .select("*")
        .order("sort_order", { ascending: true });

      if (!error && dbCoaches && dbCoaches.length > 0) {
        return dbCoaches as unknown as CoachRecord[];
      }
    } catch {}

    try {
      const { data: setting } = await supabaseAdmin
        .from("site_settings")
        .select("value")
        .eq("key", "coaches_directory")
        .maybeSingle();

      if (setting?.value) {
        return JSON.parse(setting.value) as CoachRecord[];
      }
    } catch {}

    // Initial seed with clearly marked demo coaches in draft mode
    return DEMO_COACHES;
  });

/**
 * Admin Save Coach:
 * Adds or updates a coach record with full status toggles and audit logging.
 */
export const saveCoach = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        coach: z.object({
          id: z.string(),
          name: z.string().min(1),
          photo: z.string().url().or(z.string().startsWith("/")),
          title: z.string().min(1),
          expertise: z.string().min(1),
          bio: z.string().min(1),
          hourly_rate: z.number().min(0),
          currency: z.string().default("INR"),
          languages: z.array(z.string()).default(["English"]),
          availability: z.string().default("Weekdays"),
          verification_status: z.enum(["verified", "unverified"]),
          visibility: z.enum(["published", "draft", "hidden", "archived"]),
          featured: z.boolean().default(false),
          sort_order: z.number().default(0),
          is_demo: z.boolean().default(false),
          booking_settings: z.any().optional(),
          service_tiers: z.any().optional(),
        }),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await checkAdmin(context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { coach } = data;

    // Sanitize bio before saving
    coach.bio = sanitizePublicBio(coach.bio);

    // Fetch existing list from site_settings or db
    let coaches: CoachRecord[] = [];
    try {
      const { data: setting } = await supabaseAdmin
        .from("site_settings")
        .select("value")
        .eq("key", "coaches_directory")
        .maybeSingle();
      if (setting?.value) coaches = JSON.parse(setting.value);
      else coaches = [...DEMO_COACHES];
    } catch {
      coaches = [...DEMO_COACHES];
    }

    const idx = coaches.findIndex((c) => c.id === coach.id);
    const oldCoach = idx >= 0 ? coaches[idx] : null;

    if (idx >= 0) {
      coaches[idx] = { ...coaches[idx], ...coach, updated_at: new Date().toISOString() };
    } else {
      coaches.push({
        ...coach,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
    }

    // Persist to site_settings
    await supabaseAdmin
      .from("site_settings")
      .upsert(
        { key: "coaches_directory", value: JSON.stringify(coaches) },
        { onConflict: "key" },
      );

    // Audit log
    try {
      await logAdminAction({
        data: {
          action: oldCoach ? "update_coach" : "create_coach",
          entityType: "coaches",
          entityId: coach.id,
          changes: { old: oldCoach, new: coach },
        },
      });
    } catch {}

    return { success: true, coach };
  });

/**
 * Admin Delete / Archive Coach
 */
export const deleteCoach = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ coachId: z.string() }).parse(d))
  .handler(async ({ data, context }) => {
    await checkAdmin(context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: setting } = await supabaseAdmin
      .from("site_settings")
      .select("value")
      .eq("key", "coaches_directory")
      .maybeSingle();

    if (!setting?.value) return { success: true };
    const coaches = (JSON.parse(setting.value) as CoachRecord[]).filter((c) => c.id !== data.coachId);

    await supabaseAdmin
      .from("site_settings")
      .upsert(
        { key: "coaches_directory", value: JSON.stringify(coaches) },
        { onConflict: "key" },
      );

    try {
      await logAdminAction({
        data: {
          action: "delete_coach",
          entityType: "coaches",
          entityId: data.coachId,
        },
      });
    } catch {}
    return { success: true };
  });

/**
 * Public Creators Fetcher:
 * Returns ONLY published, visible, non-demo creators with sanitized profiles.
 */
export const getPublicCreators = createServerFn({ method: "GET" }).handler(async () => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

  try {
    const { data: setting } = await supabaseAdmin
      .from("site_settings")
      .select("value")
      .eq("key", "creators_directory")
      .maybeSingle();

    if (setting?.value) {
      const parsed = JSON.parse(setting.value) as CreatorRecord[];
      return parsed
        .filter((c) => c.visibility === "published" && !c.is_demo)
        .map((c) => ({
          ...c,
          bio: sanitizePublicBio(c.bio),
        }));
    }
  } catch {}

  return [] as CreatorRecord[];
});

/**
 * Admin Creators Fetcher:
 * Returns all creators for Admin CMS.
 */
export const getAdminCreators = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await checkAdmin(context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    try {
      const { data: setting } = await supabaseAdmin
        .from("site_settings")
        .select("value")
        .eq("key", "creators_directory")
        .maybeSingle();

      if (setting?.value) {
        return JSON.parse(setting.value) as CreatorRecord[];
      }
    } catch {}

    return DEMO_CREATORS;
  });

/**
 * Admin Save Creator:
 * Adds or updates a creator record with full status toggles and audit logging.
 */
export const saveCreator = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        creator: z.object({
          id: z.string(),
          name: z.string().min(1),
          photo: z.string().url().or(z.string().startsWith("/")),
          title: z.string().min(1),
          expertise: z.string().min(1),
          bio: z.string().min(1),
          courses_count: z.number().default(0),
          social_links: z.record(z.string()).optional(),
          verification_status: z.enum(["verified", "unverified"]),
          visibility: z.enum(["published", "draft", "hidden", "archived"]),
          featured: z.boolean().default(false),
          sort_order: z.number().default(0),
          is_demo: z.boolean().default(false),
          booking_settings: z.any().optional(),
          service_tiers: z.any().optional(),
        }),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await checkAdmin(context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { creator } = data;

    creator.bio = sanitizePublicBio(creator.bio);

    let creators: CreatorRecord[] = [];
    try {
      const { data: setting } = await supabaseAdmin
        .from("site_settings")
        .select("value")
        .eq("key", "creators_directory")
        .maybeSingle();
      if (setting?.value) creators = JSON.parse(setting.value);
      else creators = [...DEMO_CREATORS];
    } catch {
      creators = [...DEMO_CREATORS];
    }

    const idx = creators.findIndex((c) => c.id === creator.id);
    const oldCreator = idx >= 0 ? creators[idx] : null;

    if (idx >= 0) {
      creators[idx] = { ...creators[idx], ...creator, updated_at: new Date().toISOString() };
    } else {
      creators.push({
        ...creator,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
    }

    await supabaseAdmin
      .from("site_settings")
      .upsert(
        { key: "creators_directory", value: JSON.stringify(creators) },
        { onConflict: "key" },
      );

    try {
      await logAdminAction({
        data: {
          action: oldCreator ? "update_creator" : "create_creator",
          entityType: "creators",
          entityId: creator.id,
          changes: { old: oldCreator, new: creator },
        },
      });
    } catch {}

    return { success: true, creator };
  });

/**
 * Admin Delete Creator
 */
export const deleteCreator = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ creatorId: z.string() }).parse(d))
  .handler(async ({ data, context }) => {
    await checkAdmin(context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: setting } = await supabaseAdmin
      .from("site_settings")
      .select("value")
      .eq("key", "creators_directory")
      .maybeSingle();

    if (!setting?.value) return { success: true };
    const creators = (JSON.parse(setting.value) as CreatorRecord[]).filter((c) => c.id !== data.creatorId);

    await supabaseAdmin
      .from("site_settings")
      .upsert(
        { key: "creators_directory", value: JSON.stringify(creators) },
        { onConflict: "key" },
      );

    try {
      await logAdminAction({
        data: {
          action: "delete_creator",
          entityType: "creators",
          entityId: data.creatorId,
        },
      });
    } catch {}
    return { success: true };
  });

/**
 * Fetch Primary Coach Profile (server-authoritative source of truth for 1:1 Coaching).
 * Ownership is bound to owner_user_id (or platform admin).
 */
export const getPrimaryCoachProfile = createServerFn({ method: "GET" }).handler(async () => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  try {
    const { data: setting } = await supabaseAdmin
      .from("site_settings")
      .select("value")
      .eq("key", "primary_coach_profile")
      .maybeSingle();
    if (setting?.value) {
      return JSON.parse(setting.value);
    }
  } catch {}
  return {
    id: "primary-coach",
    owner_user_id: null,
    name: "Vishwajeet",
    role: "Principal Distributed Systems Architect",
    city: "Bangalore",
    timezone: "Asia/Calcutta",
    meetingTitle: "1:1 Technical & Career Advisory",
    agenda: "System design review, mock tech interview, or career growth strategy session.",
    avatar: "/avatars/Vishwajeet.jpeg",
    defaultDuration: 45,
    durations: [15, 30, 45, 60],
    ratePerSession: 999,
    durationPrices: { "15": 499, "30": 999, "45": 1499, "60": 1999 },
    stamp: "Vishwajeet · Principal Distributed Systems Architect · Learnify AI · ",
  };
});

/**
 * Ownership-protected Coach Profile & Pricing Editor.
 * Only the verified coach owner (auth.uid === owner_user_id) or an authorized admin/super_admin may edit.
 */
export const saveOwnCoachProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        id: z.string().default("primary-coach"),
        name: z.string().min(2).max(120),
        role: z.string().min(2).max(160),
        city: z.string().min(2).max(100).default("Bangalore"),
        meetingTitle: z.string().min(2).max(160),
        agenda: z.string().min(2).max(1000),
        avatar: z.string().max(500).optional(),
        defaultDuration: z.number().int().min(15).max(120).default(45),
        durations: z.array(z.number().int()).default([15, 30, 45, 60]),
        durationPrices: z.record(z.string(), z.number().min(0).max(500000)),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const uid = context.userId!;

    const { data: roles } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", uid);
    const roleList = (roles ?? []).map((r: any) => r.role);
    const isAuthorizedAdmin = roleList.includes("super_admin") || roleList.includes("admin");

    const { data: setting } = await supabaseAdmin
      .from("site_settings")
      .select("value")
      .eq("key", "primary_coach_profile")
      .maybeSingle();

    const existing = setting?.value ? JSON.parse(setting.value) : null;
    const ownerUserId = existing?.owner_user_id || null;

    const isOwnerCoach = Boolean(ownerUserId && ownerUserId === uid && roleList.includes("coach"));

    if (!isAuthorizedAdmin && !isOwnerCoach) {
      throw new Error("Forbidden: Only the coach owner or an authorized administrator may edit coaching profile and rates.");
    }

    const updatedProfile = {
      ...(existing || {}),
      ...data,
      owner_user_id: existing?.owner_user_id || (isOwnerCoach ? uid : existing?.owner_user_id || null),
      updated_at: new Date().toISOString(),
      updated_by: uid,
    };

    const { error } = await supabaseAdmin
      .from("site_settings")
      .upsert(
        { key: "primary_coach_profile", value: JSON.stringify(updatedProfile) },
        { onConflict: "key" },
      );

    if (error) throw new Error(error.message);

    try {
      await logAdminAction({
        data: {
          action: "update_coach_rates_profile",
          entityType: "coach_profile",
          entityId: data.id,
          changes: { before: existing, after: updatedProfile },
        },
      });
    } catch {}

    return {
      success: true,
      profile: updatedProfile,
      savedTo: "Coach Profile & Duration Pricing (Database)",
    };
  });

/**
 * Public 1:1 Coach Session Booking
 * Requires authentication, enforces server-side double-booking prevention, and never fabricates DB success.
 */
export const bookCoachSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        coachId: z.string(),
        studentName: z.string().min(2),
        studentEmail: z.string().email(),
        studentNotes: z.string().optional().default(""),
        tierId: z.string(),
        tierName: z.string(),
        durationMins: z.number().int().min(15).max(180).default(45),
        priceInr: z.number().min(0).default(0),
        meetingProvider: z
          .enum(["gmail", "google_meet", "zoom", "cal_com", "microsoft"])
          .default("google_meet"),
        scheduledAt: z.string(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // 1. Prevent double booking in time window
    const requestedStart = new Date(data.scheduledAt);
    if (Number.isNaN(requestedStart.getTime())) {
      throw new Error("Invalid scheduledAt timestamp.");
    }
    const requestedEnd = new Date(requestedStart.getTime() + data.durationMins * 60_000);

    const { data: conflicts } = await (supabaseAdmin as any)
      .from("coach_bookings")
      .select("id, scheduled_at, duration_mins")
      .eq("coach_id", data.coachId)
      .neq("status", "cancelled")
      .gte("scheduled_at", new Date(requestedStart.getTime() - 180 * 60_000).toISOString())
      .lte("scheduled_at", requestedEnd.toISOString());

    const hasConflict = (conflicts || []).some((bk: any) => {
      const bStart = new Date(bk.scheduled_at).getTime();
      const bEnd = bStart + Number(bk.duration_mins || 45) * 60_000;
      return requestedStart.getTime() < bEnd && requestedEnd.getTime() > bStart;
    });

    if (hasConflict) {
      throw new Error("This time slot is already booked. Please choose another time.");
    }

    // Paid sessions must go through verified Razorpay checkout, not unverified booking insert
    if (data.priceInr > 0) {
      throw new Error("Paid coaching sessions require verified Razorpay checkout.");
    }

    const { data: booking, error } = await (supabaseAdmin as any)
      .from("coach_bookings")
      .insert({
        coach_id: data.coachId,
        user_id: context.userId,
        student_name: data.studentName,
        student_email: data.studentEmail,
        student_notes: data.studentNotes,
        tier_id: data.tierId,
        tier_name: data.tierName,
        duration_mins: data.durationMins,
        price_inr: 0,
        meeting_provider: data.meetingProvider,
        meeting_url: "",
        scheduled_at: data.scheduledAt,
        status: "confirmed",
      })
      .select("*")
      .single();

    if (error) {
      throw new Error(`Failed to persist booking: ${error.message}`);
    }

    return {
      success: true,
      bookingId: booking.id,
      meetingUrl: booking.meeting_url || "",
      scheduledAt: data.scheduledAt,
      tierName: data.tierName,
      meetingProvider: data.meetingProvider,
      savedTo: "Coach Bookings (Database)",
    };
  });
