import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { buildProductPerks, parseProductMetadata } from "./store-products";

const STORE_ROLES_ALLOWED = new Set(["admin", "super_admin", "creator", "coach"]);

async function resolveSellerAccess(userId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

  const [{ data: rolesData }, { data: creatorApp }, { data: coachApp }, { data: profile }] =
    await Promise.all([
      supabaseAdmin.from("user_roles").select("role").eq("user_id", userId),
      supabaseAdmin
        .from("creator_applications")
        .select("status")
        .eq("user_id", userId)
        .eq("status", "approved")
        .limit(1)
        .maybeSingle(),
      (supabaseAdmin as any)
        .from("coach_applications")
        .select("status")
        .eq("user_id", userId)
        .eq("status", "approved")
        .limit(1)
        .maybeSingle(),
      supabaseAdmin.from("profiles").select("full_name").eq("id", userId).maybeSingle(),
    ]);

  const roles = ((rolesData ?? []) as Array<{ role: string }>).map((r) =>
    String(r.role).toLowerCase(),
  );
  const isAdmin = roles.includes("admin") || roles.includes("super_admin");
  const isCreator = roles.includes("creator") || creatorApp?.status === "approved";
  const isCoach = roles.includes("coach") || coachApp?.status === "approved";

  // Check published coach listing fallback
  let ownsCoachProfile = isCoach;
  if (!ownsCoachProfile) {
    const { data: cRow } = await (supabaseAdmin as any)
      .from("coaches")
      .select("id")
      .eq("owner_user_id", userId)
      .limit(1)
      .maybeSingle();
    if (cRow?.id) ownsCoachProfile = true;
  }

  const canSell =
    isAdmin ||
    isCreator ||
    ownsCoachProfile ||
    roles.some((r) => STORE_ROLES_ALLOWED.has(r));

  return {
    supabaseAdmin,
    isAdmin,
    isCreator,
    isCoach: ownsCoachProfile,
    canSell,
    sellerRole: isAdmin ? "admin" : ownsCoachProfile && !isCreator ? "coach" : "creator",
    sellerName: profile?.full_name || "Learnify Creator",
  };
}

const ProductInputSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2).max(160),
  description: z.string().trim().max(2000).optional().default(""),
  category: z.string().trim().min(2).max(60),
  cost: z.number().int().min(0).max(1_000_000).default(0),
  prime_price: z.number().min(0).max(1_000_000).default(0),
  is_prime: z.boolean().default(true),
  auto_claim: z.boolean().default(true),
  enabled: z.boolean().default(true),
  image_url: z.string().trim().max(1000).optional().default(""),
  downloadUrl: z.string().trim().max(1000).optional().default(""),
  demoUrl: z.string().trim().max(1000).optional().default(""),
  format: z.string().trim().max(120).optional().default(""),
  size: z.string().trim().max(60).optional().default(""),
  stock: z.number().int().positive().nullable().optional().default(null),
  tags: z.array(z.string().trim().min(1).max(40)).max(15).default([]),
});

export const listMyManageableStoreProducts = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const access = await resolveSellerAccess(context.userId);
    if (!access.canSell) {
      return { canSell: false, isAdmin: false, role: "student", items: [] as any[] };
    }

    const { data, error } = await access.supabaseAdmin
      .from("store_items")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw new Error(error.message);

    const rows = data ?? [];
    const items = access.isAdmin
      ? rows
      : rows.filter((item: any) => {
          const meta = parseProductMetadata(item.perks);
          return meta.ownerId === context.userId;
        });

    return {
      canSell: true,
      isAdmin: access.isAdmin,
      role: access.sellerRole,
      items,
    };
  });

export const upsertStoreProduct = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => ProductInputSchema.parse(input))
  .handler(async ({ data, context }) => {
    const access = await resolveSellerAccess(context.userId);
    if (!access.canSell) {
      throw new Error(
        "Only approved Creators, Coaches, or Admins can publish Digital Store products.",
      );
    }

    let ownerId = context.userId;
    let ownerName = access.sellerName;
    let ownerRole = access.sellerRole;

    if (data.id) {
      const { data: existing, error: fetchErr } = await access.supabaseAdmin
        .from("store_items")
        .select("id, perks")
        .eq("id", data.id)
        .maybeSingle();

      if (fetchErr || !existing) throw new Error("Product not found");

      const existingMeta = parseProductMetadata(existing.perks);
      if (!access.isAdmin && existingMeta.ownerId !== context.userId) {
        throw new Error("Forbidden: you can only edit digital products you created.");
      }
      if (existingMeta.ownerId) {
        ownerId = existingMeta.ownerId;
        ownerName = existingMeta.ownerName || ownerName;
        ownerRole = existingMeta.ownerRole || ownerRole;
      }
    }

    const perksArray = buildProductPerks({
      downloadUrl: data.downloadUrl,
      demoUrl: data.demoUrl,
      format: data.format,
      size: data.size,
      ownerId,
      ownerName,
      ownerRole,
    });

    const payload = {
      name: data.name,
      description: data.description || "",
      category: data.category,
      cost: Math.max(0, data.cost),
      is_prime: data.is_prime || data.prime_price > 0,
      prime_price: Math.max(0, Math.round(data.prime_price)),
      auto_claim: data.auto_claim,
      enabled: data.enabled,
      image_url: data.image_url || null,
      stock: data.stock ?? null,
      tags: data.tags,
      perks: perksArray,
      icon: "Package",
      color: "from-[#0A1128] to-[#1D4ED8]",
    };

    if (data.id) {
      const { data: updated, error } = await access.supabaseAdmin
        .from("store_items")
        .update(payload)
        .eq("id", data.id)
        .select("*")
        .single();
      if (error) throw new Error(error.message);
      return updated;
    }

    const { data: inserted, error } = await access.supabaseAdmin
      .from("store_items")
      .insert(payload)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return inserted;
  });

export const toggleStoreProductEnabled = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) =>
    z.object({ id: z.string().uuid(), enabled: z.boolean() }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const access = await resolveSellerAccess(context.userId);
    if (!access.canSell) throw new Error("Forbidden");

    const { data: existing } = await access.supabaseAdmin
      .from("store_items")
      .select("id, perks")
      .eq("id", data.id)
      .maybeSingle();

    if (!existing) throw new Error("Product not found");
    const meta = parseProductMetadata(existing.perks);
    if (!access.isAdmin && meta.ownerId !== context.userId) {
      throw new Error("Forbidden: cannot modify another seller's product.");
    }

    const { error } = await access.supabaseAdmin
      .from("store_items")
      .update({ enabled: data.enabled })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { success: true };
  });

export const deleteStoreProduct = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const access = await resolveSellerAccess(context.userId);
    if (!access.canSell) throw new Error("Forbidden");

    const { data: existing } = await access.supabaseAdmin
      .from("store_items")
      .select("id, perks")
      .eq("id", data.id)
      .maybeSingle();

    if (!existing) throw new Error("Product not found");
    const meta = parseProductMetadata(existing.perks);
    if (!access.isAdmin && meta.ownerId !== context.userId) {
      throw new Error("Forbidden: cannot delete another seller's product.");
    }

    const { error } = await access.supabaseAdmin
      .from("store_items")
      .delete()
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { success: true };
  });

export const seedStarterStoreCatalog = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const access = await resolveSellerAccess(context.userId);
    if (!access.isAdmin) {
      throw new Error("Only admins can seed the starter store catalog.");
    }

    const { count } = await access.supabaseAdmin
      .from("store_items")
      .select("*", { count: "exact", head: true });

    if ((count ?? 0) > 0) {
      return { seeded: 0, message: "Catalog already has products." };
    }

    const starterItems = [
      {
        name: "Full-Stack SaaS Boilerplate (React 19 + Supabase)",
        description:
          "Production-ready multi-tenant starter kit with Razorpay billing hooks, RBAC guards, dark mode, and transactional emails.",
        category: "software",
        cost: 1200,
        prime_price: 299,
        is_prime: true,
        auto_claim: true,
        enabled: true,
        icon: "Code2",
        color: "from-[#0A1128] to-[#1D4ED8]",
        tags: ["react19", "supabase", "saas", "starter"],
        perks: buildProductPerks({
          downloadUrl: "https://www.learnifyai.in/projects",
          demoUrl: "https://www.learnifyai.in/projects",
          format: "ZIP + Git Repo",
          size: "18 MB",
          ownerId: context.userId,
          ownerName: "Learnify AI Engineering",
          ownerRole: "admin",
        }),
      },
      {
        name: "System Design & DSA Interview Mastery Handbook",
        description:
          "180-page illustrated engineering field manual covering distributed caches, queues, database sharding, and top 75 DSA patterns.",
        category: "books_guides",
        cost: 500,
        prime_price: 99,
        is_prime: true,
        auto_claim: true,
        enabled: true,
        icon: "BookOpen",
        color: "from-[#1D4ED8] to-[#00A6FB]",
        tags: ["pdf", "system-design", "dsa", "interview"],
        perks: buildProductPerks({
          downloadUrl: "https://www.learnifyai.in/docs",
          format: "High-Res PDF",
          size: "24 MB",
          ownerId: context.userId,
          ownerName: "Learnify AI Curriculum",
          ownerRole: "admin",
        }),
      },
      {
        name: "Executive Developer Portfolio & Resume Notion OS",
        description:
          "All-in-one Notion job pipeline tracker, ATS bullet bank, and portfolio project specification worksheet.",
        category: "templates",
        cost: 350,
        prime_price: 49,
        is_prime: true,
        auto_claim: true,
        enabled: true,
        icon: "LayoutTemplate",
        color: "from-[#0A1128] to-[#00A6FB]",
        tags: ["notion", "resume", "job-tracker"],
        perks: buildProductPerks({
          downloadUrl: "https://www.learnifyai.in/career-studio",
          format: "Notion Template + Checklist",
          size: "4 MB",
          ownerId: context.userId,
          ownerName: "Learnify AI Career Studio",
          ownerRole: "admin",
        }),
      },
      {
        name: "Modern Bento & SaaS Figma UI Design System",
        description:
          "250+ WCAG-accessible Auto-Layout components, responsive breakpoints, and multi-brand design tokens.",
        category: "website_designs",
        cost: 800,
        prime_price: 199,
        is_prime: true,
        auto_claim: true,
        enabled: true,
        icon: "Palette",
        color: "from-[#1D4ED8] to-[#FF8A45]",
        tags: ["figma", "ui-kit", "design-system"],
        perks: buildProductPerks({
          downloadUrl: "https://www.learnifyai.in/projects",
          demoUrl: "https://www.learnifyai.in/features",
          format: "Figma (.fig) + Tokens JSON",
          size: "42 MB",
          ownerId: context.userId,
          ownerName: "Learnify AI Design",
          ownerRole: "admin",
        }),
      },
    ];

    const { error } = await access.supabaseAdmin.from("store_items").insert(starterItems);
    if (error) throw new Error(error.message);
    return { seeded: starterItems.length, message: `Seeded ${starterItems.length} starter products.` };
  });
