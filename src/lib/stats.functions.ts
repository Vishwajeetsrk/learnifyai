import { createServerFn } from "@tanstack/react-start";

export type PlatformLearnerAvatar = {
  id: string;
  full_name: string;
  avatar_url: string | null;
};

export type CreatorShowcaseCard = {
  label: string;
  value: string;
};

export type PlatformStats = {
  learners: number;
  courses: number;
  creators: number;
  enrollments: number;
  certificates: number;
  countries: number;
  approvedReviewsCount: number;
  averageRating: number | null;
  recentLearners: PlatformLearnerAvatar[];
  totalXp: number;
  monthlyRevenueInr: number;
  lessonProgressCount: number;
  creatorShowcaseVisible: boolean;
  creatorShowcaseCards?: CreatorShowcaseCard[];
};

export const getPlatformStats = createServerFn({ method: "GET" }).handler(
  async (): Promise<PlatformStats> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const safeCount = async (table: string, filter?: (q: any) => any): Promise<number> => {
      try {
        const client = supabaseAdmin as any;
        let q = client.from(table).select("*", { count: "exact", head: true });
        if (filter) q = filter(q);
        const { count, error } = await q;
        if (error) return 0;
        return count ?? 0;
      } catch {
        return 0;
      }
    };

    const startOfMonth = new Date();
    startOfMonth.setUTCDate(1);
    startOfMonth.setUTCHours(0, 0, 0, 0);
    const monthIso = startOfMonth.toISOString();

    const [
      dbLearners,
      dbCourses,
      dbCreators,
      enrollments,
      certificates,
      lessonProgressCount,
      recentProfilesRes,
      feedbackTableRes,
      feedbackSettingsRes,
      xpRes,
      paymentsRes,
      showcaseConfigRes,
    ] = await Promise.all([
      safeCount("profiles"),
      safeCount("courses", (q) => q.eq("published", true)),
      safeCount("user_roles", (q) => q.eq("role", "creator")),
      safeCount("enrollments"),
      safeCount("certificates"),
      safeCount("lesson_progress"),
      (supabaseAdmin as any)
        .from("profiles")
        .select("id, full_name, avatar_url")
        .not("full_name", "is", null)
        .order("created_at", { ascending: false })
        .limit(6),
      (supabaseAdmin as any)
        .from("user_feedback_reviews")
        .select("rating, status")
        .eq("status", "approved"),
      (supabaseAdmin as any)
        .from("site_settings")
        .select("value")
        .eq("key", "user_feedback_reviews_store")
        .maybeSingle(),
      (supabaseAdmin as any)
        .from("profiles")
        .select("xp")
        .limit(1000),
      (supabaseAdmin as any)
        .from("payments")
        .select("amount, created_at, status")
        .eq("status", "paid")
        .gte("created_at", monthIso),
      (supabaseAdmin as any)
        .from("site_settings")
        .select("value")
        .eq("key", "creator_showcase_config")
        .maybeSingle(),
    ]);

    let approvedRatings: number[] = [];
    if (!feedbackTableRes?.error && Array.isArray(feedbackTableRes?.data)) {
      approvedRatings = feedbackTableRes.data
        .map((r: any) => Number(r.rating))
        .filter((n: number) => Number.isFinite(n) && n >= 1 && n <= 5);
    } else if (feedbackSettingsRes?.data?.value) {
      try {
        const arr =
          typeof feedbackSettingsRes.data.value === "string"
            ? JSON.parse(feedbackSettingsRes.data.value)
            : feedbackSettingsRes.data.value;
        if (Array.isArray(arr)) {
          approvedRatings = arr
            .filter((r: any) => r?.status === "approved")
            .map((r: any) => Number(r.rating))
            .filter((n: number) => Number.isFinite(n) && n >= 1 && n <= 5);
        }
      } catch {
        // ignore invalid json
      }
    }

    const approvedReviewsCount = approvedRatings.length;
    const averageRating =
      approvedReviewsCount > 0
        ? Number((approvedRatings.reduce((a, b) => a + b, 0) / approvedReviewsCount).toFixed(1))
        : null;

    const recentLearners: PlatformLearnerAvatar[] = Array.isArray(recentProfilesRes?.data)
      ? recentProfilesRes.data.map((p: any) => ({
          id: String(p.id),
          full_name: String(p.full_name || "Learner"),
          avatar_url: p.avatar_url || null,
        }))
      : [];

    const totalXp = Array.isArray(xpRes?.data)
      ? xpRes.data.reduce((sum: number, r: any) => sum + (Number(r?.xp) || 0), 0)
      : 0;

    const monthlyRevenueInr = Array.isArray(paymentsRes?.data)
      ? paymentsRes.data.reduce((sum: number, p: any) => sum + (Number(p?.amount) || 0), 0)
      : 0;

    let creatorShowcaseVisible = true;
    let creatorShowcaseCards: CreatorShowcaseCard[] | undefined;
    if (showcaseConfigRes?.data?.value) {
      try {
        const parsed =
          typeof showcaseConfigRes.data.value === "string"
            ? JSON.parse(showcaseConfigRes.data.value)
            : showcaseConfigRes.data.value;
        if (parsed && typeof parsed === "object") {
          if (typeof parsed.visible === "boolean") {
            creatorShowcaseVisible = parsed.visible;
          }
          if (Array.isArray(parsed.cards) && parsed.cards.length === 4) {
            creatorShowcaseCards = parsed.cards.map((c: any) => ({
              label: String(c?.label || ""),
              value: String(c?.value || "0"),
            }));
          }
        }
      } catch {
        // ignore invalid json
      }
    }

    return {
      learners: dbLearners,
      courses: dbCourses,
      creators: dbCreators,
      enrollments,
      certificates,
      countries: dbLearners > 0 ? 1 : 0,
      approvedReviewsCount,
      averageRating,
      recentLearners,
      totalXp,
      monthlyRevenueInr,
      lessonProgressCount,
      creatorShowcaseVisible,
      creatorShowcaseCards,
    };
  },
);
