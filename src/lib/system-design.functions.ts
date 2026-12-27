import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { TOPICS } from "@/components/system-design/content";
import type { Topic, Section, QuizQuestion, ArchitectureDiagram } from "@/components/system-design/types";
import { logAdminAction } from "./admin-audit.functions";

async function requireAdmin(userId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: roles } = await supabaseAdmin
    .from("user_roles")
    .select("role")
    .eq("user_id", userId);
  const userRoles = (roles ?? []).map((r: any) => r.role);
  if (!userRoles.includes("super_admin") && !userRoles.includes("admin")) {
    throw new Error("Forbidden: Admin privileges required");
  }
  return supabaseAdmin;
}

/**
 * Rich architectural blueprints & quiz MCQs for famous real-world system design case studies
 * so any seeded stub rows (Netflix, Uber, WhatsApp, YouTube, Twitter/X, Amazon, Google Search,
 * Instagram, Slack, Zoom) can be populated with full interactive lessons and quizzes.
 */
function buildCaseStudyCurriculum(topicId: string, title: string, subtitle?: string): {
  companies: string[];
  prerequisites: string[];
  sections: Section[];
  quiz: QuizQuestion[];
  architecture: ArchitectureDiagram;
} {
  const slug = topicId.toLowerCase();
  const baseLabel = title || slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

  const PRESETS: Record<
    string,
    {
      companies: string[];
      prerequisites: string[];
      nodes: ArchitectureDiagram["nodes"];
      edges: ArchitectureDiagram["edges"];
      story: { context: string; analogy: string; transition: string };
      deepDive: string;
      scaleTargets: string;
      quiz: Omit<QuizQuestion, "id">[];
    }
  > = {
    netflix: {
      companies: ["Netflix", "Prime Video", "Disney+"],
      prerequisites: ["Content Delivery Network", "Microservices Architecture", "Caching"],
      nodes: [
        { id: "users", label: "260M+ Viewers", type: "user" },
        { id: "cdn", label: "Open Connect OCA", type: "cdn" },
        { id: "gateway", label: "Zuul API Gateway", type: "gateway" },
        { id: "playback", label: "Playback & DRM", type: "service" },
        { id: "encode", label: "Adaptive Transcoder", type: "queue" },
        { id: "catalog", label: "Cassandra / EVCache", type: "database" },
      ],
      edges: [
        { from: "users", to: "cdn", label: "HLS / DASH Video", animated: true },
        { from: "users", to: "gateway", label: "Browse & Play API", animated: true },
        { from: "gateway", to: "playback", label: "Auth & Steering" },
        { from: "playback", to: "catalog", label: "Metadata Read" },
        { from: "encode", to: "cdn", label: "ABR Chunks", animated: true },
      ],
      story: {
        context:
          "Streaming 4K HDR video simultaneously to millions of households saturates transit ISP links if served from a central origin cloud.",
        analogy:
          "Instead of shipping fresh pizza from one city to every town each night, place miniature neighborhood kitchens right inside every local post office.",
        transition:
          "Netflix Open Connect deploys custom hardware appliances inside local ISPs so 95%+ of video bytes travel only a single network hop.",
      },
      deepDive:
        "Video ingestion runs an asynchronous DAG pipeline splitting master mezzanine files into 4-second chunks across multiple bitrates and codecs (AV1, HEVC, H.264). Client players run ABR (Adaptive Bitrate) control loops every chunk to smoothly step bitrate up or down based on measured throughput and buffer health, completely decoupling control-plane metadata (AWS microservices) from the heavy data plane (Open Connect Appliances).",
      scaleTargets:
        "- Peak Traffic: 15%+ of global downstream consumer internet bandwidth\n- Availability: 99.99% multi-region active-active failover in AWS\n- Bitrate Adaptation: Per-shot encoding saves 20–40% bandwidth at identical visual quality",
      quiz: [
        {
          question: "Why does Netflix place Open Connect Appliances (OCAs) directly inside ISP networks?",
          options: [
            "To offload heavy video byte delivery out of AWS and reduce last-mile latency",
            "To run SQL transactions closer to the user's browser",
            "To bypass TLS encryption on mobile devices",
            "To store user credit card numbers locally",
          ],
          correctIndex: 0,
          explanation:
            "Serving pre-positioned popular video chunks directly from ISP-embedded OCAs eliminates massive cloud egress traffic and avoids congested peering links.",
          difficulty: "easy",
        },
        {
          question: "How does Adaptive Bitrate (ABR) streaming prevent buffering on fluctuating Wi-Fi?",
          options: [
            "It pauses the movie for 10 minutes to download the entire MP4 first",
            "It dynamically requests the next 2–4 second chunk at a bitrate matching current network speed",
            "It forces all users to stay on 480p resolution permanently",
            "It switches transport from TCP/QUIC to SMTP",
          ],
          correctIndex: 1,
          explanation:
            "Because video is segmented into independent short GOP chunks at multiple quality tiers, the player smoothly steps down before the buffer runs dry.",
          difficulty: "medium",
        },
      ],
    },
    uber: {
      companies: ["Uber", "Ola", "Lyft", "Grab"],
      prerequisites: ["Load Balancer", "Caching", "Message Queues"],
      nodes: [
        { id: "users", label: "Riders & Drivers", type: "user" },
        { id: "gateway", label: "Edge Gateway (gRPC)", type: "gateway" },
        { id: "loc", label: "DISCO Geo Service", type: "service" },
        { id: "h3", label: "Uber H3 Hex Index", type: "cache" },
        { id: "match", label: "Dispatch Matching", type: "service" },
        { id: "kafka", label: "Kafka Event Bus", type: "queue" },
      ],
      edges: [
        { from: "users", to: "gateway", label: "4s GPS Ping", animated: true },
        { from: "gateway", to: "loc", label: "Update Cell" },
        { from: "loc", to: "h3", label: "In-Memory Hex", animated: true },
        { from: "match", to: "h3", label: "K-Ring Query" },
        { from: "match", to: "kafka", label: "Trip Events", animated: true },
      ],
      story: {
        context:
          "Millions of drivers emit GPS coordinates every 4 seconds; running traditional SQL bounding-box queries on disk would melt under millions of writes per second.",
        analogy:
          "Imagine dividing an entire city into tiny hexagonal beehive cells so finding the nearest taxi means checking just 7 adjacent buckets instead of measuring distances to every car on Earth.",
        transition:
          "Uber created the open-source H3 hexagonal spatial index stored in sharded in-memory ringpop/consistent-hashing clusters.",
      },
      deepDive:
        "Riders and drivers communicate over persistent WebSocket/gRPC connections. Location updates write to volatile in-memory H3 cell shards (avoiding slow B-Tree disk writes), while trip state transitions (`REQUESTED -> ACCEPTED -> IN_PROGRESS -> COMPLETED`) are durably logged across partitioned Kafka topics and replicated relational/NoSQL stores with strict idempotency keys.",
      scaleTargets:
        "- Location Writes: 1M+ GPS coordinates per second\n- Dispatch SLA: Sub-200ms ETA matrix lookup via road-graph contraction hierarchies\n- Hex Resolution: Uniform 6-neighbor distance distortion across H3 cells",
      quiz: [
        {
          question: "Why are hexagonal cells (Uber H3) preferred over square grids for geospatial matching?",
          options: [
            "All 6 neighbors of a hexagon share an equal center-to-center distance",
            "Squares cannot represent latitude and longitude coordinates",
            "Hexagons require zero RAM to index",
            "Hexagons eliminate the need for GPS hardware",
          ],
          correctIndex: 0,
          explanation:
            "In square grids, diagonal neighbors are 1.414x farther than edge neighbors; hexagons make radial k-ring proximity lookups uniform.",
          difficulty: "medium",
        },
        {
          question: "Why should ephemeral driver GPS pings bypass primary ACID disk databases?",
          options: [
            "Location expires every 4 seconds and would cause extreme disk write amplification",
            "Relational databases do not support floating-point coordinates",
            "GPS data must be public on CDN edge servers",
            "Drivers do not need real-time matching",
          ],
          correctIndex: 0,
          explanation:
            "Only completed trip checkpoints and billing events need durable disk persistence; live 4-second GPS telemetry belongs in sharded RAM.",
          difficulty: "easy",
        },
      ],
    },
    whatsapp: {
      companies: ["WhatsApp", "Telegram", "Signal"],
      prerequisites: ["Load Balancer", "Databases", "Consistent Hashing"],
      nodes: [
        { id: "users", label: "2B+ Devices", type: "user" },
        { id: "edge", label: "Erlang Socket Edge", type: "gateway" },
        { id: "router", label: "Session Router", type: "service" },
        { id: "mnesia", label: "Online Routing Store", type: "cache" },
        { id: "queue", label: "Offline Undelivered Queue", type: "queue" },
        { id: "cdn", label: "Encrypted Media Blob", type: "cdn" },
      ],
      edges: [
        { from: "users", to: "edge", label: "Noise/TLS Socket", animated: true },
        { from: "edge", to: "router", label: "Deliver Frame" },
        { from: "router", to: "mnesia", label: "Lookup Node" },
        { from: "router", to: "queue", label: "If Offline" },
        { from: "users", to: "cdn", label: "E2EE Media", animated: true },
      ],
      story: {
        context:
          "Polling servers via HTTP every second from billions of phones drains batteries and floods edge servers with wasted empty responses.",
        analogy:
          "Instead of walking to your mailbox every 10 seconds to check if a letter arrived, keep an open intercom line where only real mail rings the bell.",
        transition:
          "WhatsApp maintains lightweight persistent TCP connections (Erlang/BEAM actors) handling millions of concurrent sockets per beefy FreeBSD server.",
      },
      deepDive:
        "Messages use the Signal Protocol for end-to-end encryption so servers only inspect routing envelopes, never plaintext. When a recipient is offline, messages sit in an encrypted transient store and are deleted immediately after delivery ACKs arrive. Large photos/videos upload separately to HTTPS blob CDNs with client-side AES keys sent inside the lightweight chat message.",
      scaleTargets:
        "- Scale: 100B+ messages delivered per day with ~2M sockets per edge node\n- Delivery Model: Ephemeral server storage + device-local SQLite persistence\n- Group Fan-out: Bounded group size to cap O(N) sender/server amplification",
      quiz: [
        {
          question: "How does WhatsApp minimize server storage costs despite delivering 100B+ messages daily?",
          options: [
            "Messages are deleted from relay queues once the recipient ACK confirms delivery",
            "It compresses all messages into yearly CSV archives on one server",
            "It drops every 10th message automatically",
            "It stores chat history inside DNS TXT records",
          ],
          correctIndex: 0,
          explanation:
            "With ephemeral relay queues and on-device encrypted SQLite history, the server never acts as an infinite historical inbox for delivered 1:1 chats.",
          difficulty: "easy",
        },
        {
          question: "Why are large video attachments uploaded out-of-band to blob storage instead of inline inside chat WebSocket frames?",
          options: [
            "To prevent head-of-line blocking on small text acknowledgments and leverage edge CDNs",
            "WebSockets cannot transmit binary data",
            "Because blob storage ignores TLS encryption",
            "Text messages cannot contain URLs",
          ],
          correctIndex: 0,
          explanation:
            "Uploading encrypted blobs via HTTP lets high-throughput CDNs cache/serve multi-MB downloads without stalling low-latency typing/read receipts.",
          difficulty: "medium",
        },
      ],
    },
  };

  const preset = PRESETS[slug];
  if (preset) {
    return {
      companies: preset.companies,
      prerequisites: preset.prerequisites,
      architecture: {
        description: `${baseLabel} production distributed architecture`,
        nodes: preset.nodes,
        edges: preset.edges,
      },
      sections: [
        {
          id: `${slug}-story`,
          title: "1. Core Architectural Bottleneck",
          type: "story",
          content: `${preset.story.context}\n\n${preset.story.transition}`,
          story: preset.story,
        },
        {
          id: `${slug}-visual`,
          title: "2. End-to-End System Topology",
          type: "visual",
          content: `Inspect how requests and async events flow through ${baseLabel} at planetary scale.`,
          visual: {
            description: `${baseLabel} high-level data & control plane`,
            nodes: preset.nodes,
            edges: preset.edges,
          },
        },
        {
          id: `${slug}-deep-dive`,
          title: "3. Deep Dive & Scale Targets",
          type: "text",
          content: `${preset.deepDive}\n\n**Production Numbers & SLAs:**\n${preset.scaleTargets}`,
        },
      ],
      quiz: preset.quiz.map((q, idx) => ({ id: `${slug}-q${idx + 1}`, ...q })),
    };
  }

  // Generic rich architectural blueprint for other named case studies (YouTube, Twitter, Amazon, etc.)
  const nodes: ArchitectureDiagram["nodes"] = [
    { id: "clients", label: "Global Clients", type: "user" },
    { id: "cdn", label: "Edge CDN / WAF", type: "cdn" },
    { id: "gw", label: "API Gateway", type: "gateway" },
    { id: "core", label: `${baseLabel} Core Service`, type: "service" },
    { id: "cache", label: "Redis Hot Cache", type: "cache" },
    { id: "mq", label: "Async Event Queue", type: "queue" },
    { id: "db", label: "Sharded Primary DB", type: "database" },
  ];
  const edges: ArchitectureDiagram["edges"] = [
    { from: "clients", to: "cdn", label: "Static & Media", animated: true },
    { from: "clients", to: "gw", label: "HTTPS / gRPC", animated: true },
    { from: "gw", to: "core", label: "Auth & Rate Limit" },
    { from: "core", to: "cache", label: "Sub-ms Read" },
    { from: "core", to: "db", label: "Durable Write" },
    { from: "core", to: "mq", label: "Fan-out / Index", animated: true },
  ];

  const sections: Section[] = [
    {
      id: `${slug}-story`,
      title: `1. Designing ${baseLabel}: The Core Challenge`,
      type: "story",
      content: `${subtitle || `${baseLabel} production architecture`} must balance extreme read/write throughput, strict tail-latency SLAs, and fault isolation across regions.`,
      story: {
        context: `At planetary scale, naive monolithic request handling breaks when traffic spikes 10x or a downstream database slows down.`,
        analogy: `Separate fast front-desk reception from heavy back-office fulfillment using a ticket conveyor belt.`,
        transition: `${baseLabel} separates low-latency edge reads (CDN + Redis) from asynchronous write fan-out over durable event queues.`,
      },
    },
    {
      id: `${slug}-visual`,
      title: "2. Production System Architecture",
      type: "visual",
      content: `Trace how ${baseLabel} routes traffic through edge caching, stateless compute microservices, event queues, and sharded persistence.`,
      visual: {
        description: `${baseLabel} Reference Architecture`,
        nodes,
        edges,
      },
    },
    {
      id: `${slug}-tradeoffs`,
      title: "3. Bottlenecks, Partitioning & Resilience",
      type: "text",
      content: `Key architectural decisions for ${baseLabel}:\n\n- **Read Scaling**: Serve 90%+ of hot reads from Distributed Redis / Edge CDN with jittered TTLs to avoid cache stampedes.\n- **Write Path & Sharding**: Partition primary state by consistent-hashing tenant/entity keys across regional shards.\n- **Backpressure & Resilience**: Protect databases with token-bucket rate limiting at the API Gateway, circuit breakers, and dead-letter queues for failed background jobs.`,
    },
  ];

  const quiz: QuizQuestion[] = [
    {
      id: `${slug}-q1`,
      question: `In ${baseLabel}, why are heavy downstream tasks (notifications, analytics, search indexing) pushed to an async message queue?`,
      options: [
        "To keep user-facing write API latency low and isolate failures with retries",
        "Because relational databases reject HTTPS requests",
        "To force every user request to take at least 10 seconds",
        "To eliminate the need for load balancers",
      ],
      correctIndex: 0,
      explanation:
        "Decoupling non-critical side effects via Kafka/SQS ensures slow workers do not block API threads and lets consumers absorb traffic spikes.",
      difficulty: "easy",
    },
    {
      id: `${slug}-q2`,
      question: `What protects ${baseLabel}'s primary database when a popular cache key expires under sudden viral load?`,
      options: [
        "Singleflight request coalescing, jittered TTLs, and read-through Redis caching",
        "Disabling indexes on the primary database",
        "Removing TLS from the API gateway",
        "Storing session tokens in client CSS files",
      ],
      correctIndex: 0,
      explanation:
        "Request coalescing (only one cache miss hits the DB while concurrent callers await it) and jittered expiration prevent thundering-herd DB outages.",
      difficulty: "medium",
    },
  ];

  return {
    companies: [baseLabel, "Google", "Meta", "Amazon"],
    prerequisites: ["Load Balancer", "Caching", "Databases"],
    architecture: {
      description: `${baseLabel} production distributed architecture`,
      nodes,
      edges,
    },
    sections,
    quiz,
  };
}

function rowToTopic(row: any): Topic {
  const staticMatch = TOPICS.find((t) => t.id === row.topic_id);
  const hasDbSections = Array.isArray(row.sections) && row.sections.length > 0;
  const hasDbQuiz = Array.isArray(row.quiz) && row.quiz.length > 0;

  const fallbackCase =
    !staticMatch && (!hasDbSections || !hasDbQuiz)
      ? buildCaseStudyCurriculum(row.topic_id, row.title, row.subtitle)
      : null;

  return {
    id: row.topic_id,
    title: row.title || staticMatch?.title || row.topic_id,
    subtitle: row.subtitle || staticMatch?.subtitle || "",
    description: row.description || staticMatch?.description || "",
    icon: row.icon || staticMatch?.icon || "box",
    difficulty: (row.difficulty as any) || staticMatch?.difficulty || "intermediate",
    duration: row.duration || staticMatch?.duration || "30 min",
    companies:
      Array.isArray(row.companies) && row.companies.length > 0
        ? row.companies
        : staticMatch?.companies || fallbackCase?.companies || ["System Design"],
    prerequisites:
      Array.isArray(row.prerequisites) && row.prerequisites.length > 0
        ? row.prerequisites
        : staticMatch?.prerequisites || fallbackCase?.prerequisites || [],
    sections: hasDbSections
      ? row.sections
      : staticMatch?.sections || fallbackCase?.sections || [],
    quiz: hasDbQuiz ? row.quiz : staticMatch?.quiz || fallbackCase?.quiz || [],
    architecture:
      row.architecture || staticMatch?.architecture || fallbackCase?.architecture,
    comparisons:
      Array.isArray(row.comparisons) && row.comparisons.length > 0
        ? row.comparisons
        : staticMatch?.comparisons,
    caseStudies:
      Array.isArray(row.case_studies) && row.case_studies.length > 0
        ? row.case_studies
        : staticMatch?.caseStudies,
  };
}

export const getPublicSystemDesignTopics = createServerFn({ method: "GET" }).handler(
  async () => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("system_design_topics")
      .select("*")
      .eq("enabled", true)
      .order("sort_order", { ascending: true });

    if (error || !data || data.length === 0) {
      return TOPICS;
    }

    const dbTopics = data.map(rowToTopic);
    const seenIds = new Set(dbTopics.map((t) => t.id));
    // Also merge any built-in foundational topics not yet imported if needed
    const remainingBuiltIns = TOPICS.filter((t) => !seenIds.has(t.id));
    return [...dbTopics, ...remainingBuiltIns];
  },
);

export const adminListSystemDesignTopics = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = await requireAdmin(context.userId!);
    const { data, error } = await db
      .from("system_design_topics")
      .select("*")
      .order("sort_order", { ascending: true });
    if (error) throw new Error(error.message);
    return data ?? [];
  });

const upsertSchema = z.object({
  id: z.string().uuid().optional(),
  topic_id: z.string().min(2).max(100),
  title: z.string().min(2).max(200),
  subtitle: z.string().max(400).default(""),
  description: z.string().max(5000).default(""),
  icon: z.string().max(80).default("MonitorPlay"),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]).default("intermediate"),
  duration: z.string().max(60).default("30 min"),
  companies: z.array(z.string()).default([]),
  prerequisites: z.array(z.string()).default([]),
  sections: z.array(z.any()).default([]),
  quiz: z.array(z.any()).default([]),
  architecture: z.any().optional(),
  comparisons: z.any().optional(),
  case_studies: z.any().optional(),
  enabled: z.boolean().default(true),
  sort_order: z.number().int().min(0).default(0),
});

export const adminUpsertSystemDesignTopic = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => upsertSchema.parse(d))
  .handler(async ({ data, context }) => {
    const db = await requireAdmin(context.userId!);
    const { id, ...fields } = data;
    const payload = {
      ...fields,
      topic_id: fields.topic_id.trim().toLowerCase().replace(/\s+/g, "-"),
      title: fields.title.trim(),
      subtitle: fields.subtitle.trim(),
      description: fields.description.trim(),
      updated_at: new Date().toISOString(),
    };

    if (id) {
      const { error } = await db
        .from("system_design_topics")
        .update(payload)
        .eq("id", id);
      if (error) throw new Error(error.message);
    } else {
      const { error } = await db
        .from("system_design_topics")
        .upsert(payload, { onConflict: "topic_id" });
      if (error) throw new Error(error.message);
    }

    logAdminAction({
      data: {
        action: id ? "update" : "upsert",
        entityType: "system_design_topics",
        entityId: id || payload.topic_id,
        metadata: { title: payload.title, sections: payload.sections.length, quiz: payload.quiz.length },
      },
    }).catch(() => {});

    return { ok: true };
  });

export const adminDeleteSystemDesignTopic = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await requireAdmin(context.userId!);
    const { error } = await db.from("system_design_topics").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminToggleSystemDesignTopic = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ id: z.string().uuid(), enabled: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    const db = await requireAdmin(context.userId!);
    const { error } = await db
      .from("system_design_topics")
      .update({ enabled: data.enabled, updated_at: new Date().toISOString() })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/**
 * Populates empty existing DB topics (e.g. Netflix, Uber, WhatsApp, etc.) with rich
 * architectural sections, diagrams, and quiz MCQs, and imports any missing built-in
 * foundational topics from TOPICS. Preserves admin-edited non-empty content!
 */
export const adminSyncSystemDesignCurriculum = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = await requireAdmin(context.userId!);
    const { data: existingRows, error } = await db
      .from("system_design_topics")
      .select("*")
      .order("sort_order", { ascending: true });
    if (error) throw new Error(error.message);

    const rows = existingRows ?? [];
    let enriched = 0;
    let inserted = 0;

    // 1. Enrich any existing DB rows that currently have 0 sections or 0 quiz MCQs
    for (const row of rows) {
      const staticMatch = TOPICS.find((t) => t.id === row.topic_id);
      const needsSections = !Array.isArray(row.sections) || row.sections.length === 0;
      const needsQuiz = !Array.isArray(row.quiz) || row.quiz.length === 0;

      if (needsSections || needsQuiz) {
        const curriculum = staticMatch || buildCaseStudyCurriculum(row.topic_id, row.title, row.subtitle);
        const updates: Record<string, any> = {
          updated_at: new Date().toISOString(),
        };
        if (needsSections) updates.sections = curriculum.sections;
        if (needsQuiz) updates.quiz = curriculum.quiz;
        if (!row.architecture && curriculum.architecture) updates.architecture = curriculum.architecture;
        if ((!row.companies || row.companies.length === 0) && curriculum.companies) {
          updates.companies = curriculum.companies;
        }
        if ((!row.prerequisites || row.prerequisites.length === 0) && curriculum.prerequisites) {
          updates.prerequisites = curriculum.prerequisites;
        }

        const { error: uErr } = await (db.from("system_design_topics") as any)
          .update(updates)
          .eq("id", row.id);
        if (!uErr) enriched++;
      }
    }

    // 2. Insert built-in architectural topics from TOPICS if not already present
    const existingIds = new Set(rows.map((r: any) => r.topic_id));
    let nextOrder = rows.length;
    for (const topic of TOPICS) {
      if (!existingIds.has(topic.id)) {
        const { error: iErr } = await db.from("system_design_topics").insert({
          topic_id: topic.id,
          title: topic.title,
          subtitle: topic.subtitle,
          description: topic.description,
          icon: topic.icon,
          difficulty: topic.difficulty,
          duration: topic.duration,
          companies: topic.companies,
          prerequisites: topic.prerequisites,
          sections: topic.sections,
          quiz: topic.quiz,
          architecture: topic.architecture ?? null,
          comparisons: topic.comparisons ?? null,
          case_studies: topic.caseStudies ?? null,
          enabled: true,
          sort_order: nextOrder++,
        });
        if (!iErr) inserted++;
      }
    }

    return { ok: true, enriched, inserted };
  });
