/**
 * Learnify AI — Product Updates & Changelog Data Store
 * Powers /updates and Admin Content Manager.
 */

export interface ProductUpdate {
  id: string;
  version: string;
  releaseDate: string; // e.g. "Oct 26, 2026" or "Jul 24, 2026"
  title: string;
  summary?: string;
  mediaType: "video" | "image";
  mediaUrl: string;
  badge?: string;
  bulletPoints: string[];
  isPublished: boolean;
  order: number;
}

export const DEFAULT_PRODUCT_UPDATES: ProductUpdate[] = [
  {
    id: "update-v4-4",
    version: "v4.4",
    releaseDate: "Nov 22, 2026",
    title: "Learnify AI 4.4 — Next-Gen AI Learning & Career Ecosystem (Full Platform & Software Walkthrough)",
    summary: "Complete platform walkthrough showcasing our interactive code runner, high-fidelity AI interview studio, GST-compliant invoicing engine, and real-time career advancement OS.",
    mediaType: "video",
    mediaUrl: "/videos/video-update-software.mp4",
    badge: "Latest Release",
    bulletPoints: [
      "Full website & software architecture walkthrough featuring the AI-powered learning playground",
      "Interactive Interview Prep Studio with realistic AI interviewers, speech recognition & instant scoring",
      "Official GST Tax Invoice Designer (18% GST · SAC 998431) with real-time PDF canvas preview and tamper-proof verification",
      "Admin Command Center with live student tracking, AI credit management, and audit logs",
      "Daily streak check-in system with dynamic XP rewards and career milestone progress",
      "Seamless Razorpay payments integration with instant 18% GST tax invoice generation",
    ],
    isPublished: true,
    order: 0,
  },
  {
    id: "update-v4-3",
    version: "v4.3",
    releaseDate: "Nov 17, 2026",
    title: "10-Role AI Coaching Agent Studio 2.0, Cute Avatar Eye-Tracking & Voice Dialing HD",
    summary: "Transforming career mentorship into a real-time conversational social messenger with mouse gaze tracking, multi-language speech dialing, and Google Workspace skill engine.",
    mediaType: "video",
    mediaUrl: "/videos/lesson-explainer.mp4",
    badge: "Major Release",
    bulletPoints: [
      "10-Role AI Coaching Agent Studio & Direct Messenger 2.0 with real-time streaming replies & threaded conversations",
      "Interactive cute character avatar with spontaneous blinking, ambient breathing, and responsive mouse gaze tracking",
      "Multi-language Voice Dialing HD with automatic language detection (English, Hindi, Hinglish)",
      "Google Workspace & Drive Studio: 1-click RFC docs, spreadsheets, slides, and custom skill engine folder integration",
      "Indian GST Thermal Receipt Ledger (18% GST · SAC 998431) with itemized tax breakdowns and instant print",
      "Clean single-column mobile messenger view with 1-tap touch navigation",
    ],
    isPublished: true,
    order: 1,
  },
  {
    id: "update-v4-2",
    version: "v4.2",
    releaseDate: "Oct 26, 2026",
    title: "Learnify Studio, Multi-Video Playlists & Realtime Explainer Engine",
    summary: "Introducing continuous multi-video curriculums, cute practice checkpoints, and instant video download.",
    mediaType: "video",
    mediaUrl: "https://assets.mixkit.co/videos/preview/mixkit-code-on-a-computer-screen-40763-large.mp4",
    badge: "Major Release",
    bulletPoints: [
      "Continuous multi-video playlist engine for complete curriculums (HTML, Java, Python, React, AI)",
      "Cute practice checkpoints (⭐, 🎯, ⚡) with auto-pause, hint assistant, and solutions",
      "Full 1080p MP4 lesson video exporter rendering all storyboard scenes with narration",
      "Real-time canvas screenshot reporting for instant admin triage with visual feedback",
      "AI Knowledge Cache with sub-second accuracy and verified specs",
      "Brand-new ultra-sleek footer with watermark typography and creator badge",
    ],
    isPublished: true,
    order: 2,
  },
  {
    id: "update-v4-1",
    version: "v4.1",
    releaseDate: "Oct 12, 2026",
    title: "Synchronized Captions, Multi-Language Audio & Studio Drag-and-Drop",
    summary: "Multilingual narration in 6 languages and visual caption modes.",
    mediaType: "image",
    mediaUrl: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=80",
    badge: "Feature Drop",
    bulletPoints: [
      "Voice narration in 6 languages: English, Hindi/Hinglish, Spanish, French, German, Japanese",
      "4 visual caption styles: Glass Pill, Viral Karaoke, Cinema Bar, Cyber Terminal",
      "Drag-and-drop workspace layout with customizable panel split ratios",
      "Interactive code runner with live browser DOM reload",
      "Ambient drone synthesizer with Web Audio API harmonic drones",
    ],
    isPublished: true,
    order: 3,
  },
  {
    id: "update-v4-0",
    version: "v4.0",
    releaseDate: "Sep 28, 2026",
    title: "Learnify AI 4.0 — The AI-Native Learning & Career Operating System",
    summary: "The next evolution of developer education in India.",
    mediaType: "image",
    mediaUrl: "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=1200&q=80",
    badge: "Genesis Release",
    bulletPoints: [
      "Verified QR-code digital certificates with LinkedIn one-click license sharing",
      "24/7 AI tutor embedded inside lessons with real-time code fixes",
      "Automated ATS resume matching and full-stack placement roadmaps",
      "Digital Store with XP redeemable software kits and developer boilerplates",
      "GST-compliant automated invoicing with Cashfree and UPI payments",
    ],
    isPublished: true,
    order: 4,
  },
];

const STORAGE_KEY = "learnify_product_updates";

export function getProductUpdates(): ProductUpdate[] {
  if (typeof window === "undefined") return DEFAULT_PRODUCT_UPDATES;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PRODUCT_UPDATES;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_PRODUCT_UPDATES;

    // Ensure newly added default updates are automatically merged in
    const existingIds = new Set(parsed.map((p: any) => p.id));
    const missing = DEFAULT_PRODUCT_UPDATES.filter((d) => !existingIds.has(d.id));
    if (missing.length > 0) {
      const merged = [...missing, ...parsed].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
      return merged;
    }

    return parsed.sort((a: any, b: any) => (a.order ?? 0) - (b.order ?? 0));
  } catch {
    return DEFAULT_PRODUCT_UPDATES;
  }
}

export function saveProductUpdates(updates: ProductUpdate[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updates));
    window.dispatchEvent(new Event("learnify_updates_changed"));
  } catch (e) {
    console.error("Failed to save product updates", e);
  }
}
