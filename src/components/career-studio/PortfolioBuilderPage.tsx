import { useState, useRef, useEffect, useMemo } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  FolderOpen,
  Loader2,
  Sparkles,
  Download,
  Check,
  ChevronRight,
  Upload,
  ImagePlus,
  Github,
  ExternalLink,
  Heart,
  Settings,
  Code2,
  Camera,
  Send,
  Trash2,
  Plus,
  X,
  Eye,
  Globe,
  Copy,
  Layers,
  Layout,
  Palette,
  Type,
  Rocket,
  FileText,
  CheckCircle2,
  ShieldCheck,
  RefreshCw,
  Terminal,
  Lock,
  Unlock,
  ArrowRight,
  FileCode,
  Target,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { generatePortfolio, extractResumeFields } from "@/lib/resume.functions";
import { getCareerProfileData, saveCareerProfileSection } from "@/lib/career-os.functions";
import { getMyEntitlements } from "@/lib/entitlements.server";
import { useAuth } from "@/hooks/use-auth";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ResumeFileUpload } from "@/components/ResumeFileUpload";
import { motion, AnimatePresence } from "framer-motion";
import { CourseBrandLogo } from "@/components/courses/CourseBrandLogo";
import { MacOSSkillsDock } from "./MacOSSkillsDock";
import { HoloTiltCard } from "./HoloTiltCard";
import { PortfolioIdeView } from "./PortfolioIdeView";
import { PortfolioLivePreview } from "./portfolio/PortfolioLivePreview";
import { PortfolioFactoryControls } from "./portfolio/PortfolioFactoryControls";
import {
  DESIGN_FAMILIES,
  COLOR_PALETTES,
  TYPOGRAPHY_PAIRINGS,
  detectPersona,
  type FactoryGenerationConfig,
  type DesignLocks,
  type DesignFamilyId,
  type ColorPaletteId,
  type TypographyPairingId,
} from "@/lib/portfolio-factory";
import { generateCanonicalPortfolioFiles, compilePortfolioToSingleHtml } from "@/lib/portfolioRenderer";
import { LearnifyMascot } from "@/components/brand/LearnifyMascot";
import { TechnologyIcon, getTechnologyRawSvg } from "@/components/icons/TechnologyIcon";
import { SocialIcon, detectSocialPlatform, normalizeSocialUrl } from "@/components/icons/SocialIcon";

const STYLES = [
  { value: "developer", label: "Developer" },
  { value: "designer", label: "Designer" },
  { value: "minimal", label: "Minimal" },
  { value: "creative", label: "Creative" },
];

type ProjectEntry = {
  name: string;
  description: string;
  techStack: string;
  githubUrl: string;
  liveUrl?: string;
  imageUrl?: string;
};

export function parseProjectsFromResumeText(rawText: string): ProjectEntry[] {
  if (!rawText || !rawText.trim()) return [];

  const lines = rawText.split("\n").map((l) => l.trim()).filter(Boolean);
  const projects: ProjectEntry[] = [];
  let current: ProjectEntry | null = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Detect if this line is tech stack
    const techMatch = line.match(/^(?:Tech Stack|Technologies|Stack|Built with)[:\s]+(.+)/i);
    if (techMatch) {
      if (current) {
        current.techStack = techMatch[1].trim();
      }
      continue;
    }

    // Detect GitHub or Live demo URLs
    const urlMatch = line.match(/(https?:\/\/[^\s]+)/);
    const githubUrlMatch = line.match(/(?:github(?:\.com)?[\s/:]+)([a-zA-Z0-9_\-./]+)/i);

    if (githubUrlMatch && !line.startsWith("•") && !line.startsWith("-")) {
      if (current) {
        current.githubUrl = urlMatch ? urlMatch[1] : `https://github.com/${githubUrlMatch[1].replace(/^[/: ]+/, "")}`;
        continue;
      }
    }

    // Check if line is a bullet point description
    const isBullet = /^[-*•·]/.test(line);
    if (isBullet) {
      const cleanBullet = line.replace(/^[-*•·]\s*/, "").trim();
      if (current) {
        if (/github/i.test(cleanBullet)) {
          const m = cleanBullet.match(/github\s*[:\-]?\s*([a-zA-Z0-9_\-./]+)/i);
          if (m) {
            current.githubUrl = m[1].startsWith("http") ? m[1] : `https://github.com/${m[1].replace(/^[/: ]+/, "")}`;
            continue;
          }
        }
        current.description = current.description
          ? `${current.description}\n• ${cleanBullet}`
          : cleanBullet;
      }
      continue;
    }

    // Check if this line looks like a project title:
    const isTitleCandidate =
      !isBullet &&
      !line.toLowerCase().startsWith("tech stack") &&
      !line.toLowerCase().startsWith("live demo") &&
      line.length > 2 &&
      line.length < 120;

    if (isTitleCandidate) {
      const cleanTitle = line
        .replace(/\s*(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|\d{4})\s*[-–]\s*(?:Present|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|\d{4}).*$/i, "")
        .replace(/[:\-–]\s*$/, "")
        .trim();

      if (current && current.name) {
        projects.push(current);
      }
      current = {
        name: cleanTitle || line,
        description: "",
        techStack: "",
        githubUrl: urlMatch ? urlMatch[1] : "",
        liveUrl: "",
        imageUrl: "",
      };
      continue;
    }

    if (current) {
      current.description = current.description ? `${current.description} ${line}` : line;
    }
  }

  if (current && current.name) {
    projects.push(current);
  }

  return projects.filter((p) => p.name.trim().length > 1);
}

function SkillLogo({
  name,
  size = 16,
  className,
}: {
  name: string;
  size?: number | string;
  className?: string;
}) {
  return (
    <div
      className={cn("inline-flex items-center justify-center shrink-0", className)}
      style={{ width: size, height: size }}
    >
      <TechnologyIcon name={name} size={size} />
    </div>
  );
}

function skillHtmlLogo(name: string): string {
  return getTechnologyRawSvg(name, 16);
}

export function PortfolioBuilderPage({ embedded = false }: { embedded?: boolean }) {
  const { user } = useAuth();
  const generateFn = useServerFn(generatePortfolio);
  const extractFn = useServerFn(extractResumeFields);
  const fetchCareerDataFn = useServerFn(getCareerProfileData);
  const saveCareerDataFn = useServerFn(saveCareerProfileSection);
  const fetchEntitlementsFn = useServerFn(getMyEntitlements);
  const hydratedPortfolioUserRef = useRef<string | null>(null);
  const [savingDraft, setSavingDraft] = useState(false);

  const { data: entitlements } = useQuery({
    enabled: !!user,
    queryKey: ["my-entitlements", user?.id],
    queryFn: () => fetchEntitlementsFn(),
    staleTime: 1000 * 60 * 5,
  });
  const [tab, setTab] = useState(() => {
    if (typeof window !== "undefined") {
      const search = new URLSearchParams(window.location.search);
      const urlTab = search.get("builderTab") || search.get("subtab");
      if (urlTab && ["form", "ide", "plan", "live"].includes(urlTab)) {
        return urlTab;
      }
    }
    return "form";
  });
  const [loading, setLoading] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("portfolio_builder_form");
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          // Clear legacy demo seed so logged-in user gets their real profile
          if (parsed?.fullName?.toLowerCase() !== "linus torvalds") {
            return parsed;
          }
        } catch {}
      }
    }
    return {
      fullName: "",
      tagline: "",
      bio: "",
      skills: "",
      softSkills: "",
      tools: "",
      projects: "",
      socialLinks: "",
      experience: "",
      education: "",
      style: "developer",
    };
  });

  // Hydrate Portfolio Builder once per logged-in user from Canonical Career Profile
  const currentUserId = user?.id ?? null;
  useEffect(() => {
    if (!currentUserId || hydratedPortfolioUserRef.current === currentUserId) return;
    hydratedPortfolioUserRef.current = currentUserId;
    let active = true;
    fetchCareerDataFn({})
      .then((res: any) => {
        if (!active || !res) return;
        const p = res.profile;
        const cp = res.careerProfile;
        const dbSkills = (res.skills || []).map((s: any) => s.skill_name).filter(Boolean);
        setForm((prev: any) => ({
          ...prev,
          fullName: prev.fullName || p?.full_name || user?.user_metadata?.full_name || "",
          tagline: prev.tagline || cp?.headline || "",
          bio: prev.bio || p?.bio || "",
          skills: prev.skills || dbSkills.join(", "),
          experience:
            prev.experience ||
            (Array.isArray(cp?.experience)
              ? cp.experience.map((e: any) => `${e.role} @ ${e.company} (${e.period || ""})`).join("\n")
              : ""),
          education:
            prev.education ||
            (Array.isArray(cp?.education)
              ? cp.education.map((e: any) => `${e.degree} — ${e.institution}`).join("\n")
              : ""),
        }));
        if (p?.avatar_url) {
          setPhotoPreview((prev) => prev || p.avatar_url);
        }
        if (Array.isArray(cp?.projects) && cp.projects.length > 0) {
          setProjects((prev) => (prev.length > 0 ? prev : cp.projects));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [currentUserId, user, fetchCareerDataFn]);

  const [projects, setProjects] = useState<ProjectEntry[]>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("portfolio_builder_projects");
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {}
      }
    }
    return [];
  });
  const [published, setPublished] = useState(false);
  const [factoryConfig, setFactoryConfig] = useState<FactoryGenerationConfig>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("portfolio_factory_config");
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {}
      }
    }
    return {};
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    localStorage.setItem("portfolio_factory_config", JSON.stringify(factoryConfig));
  }, [factoryConfig]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const handleDataUpdate = () => {
      try {
        const savedForm = localStorage.getItem("portfolio_builder_form");
        if (savedForm) setForm(JSON.parse(savedForm));
        const savedProjects = localStorage.getItem("portfolio_builder_projects");
        if (savedProjects) setProjects(JSON.parse(savedProjects));
      } catch {}
    };
    window.addEventListener("portfolio_data_updated", handleDataUpdate);
    return () => window.removeEventListener("portfolio_data_updated", handleDataUpdate);
  }, []);

  const canonicalFiles = generateCanonicalPortfolioFiles(form, projects, photoPreview, factoryConfig);
  const canonicalSrcDoc = compilePortfolioToSingleHtml(canonicalFiles);
  const [exportFormat, setExportFormat] = useState<"md" | "html">("md");
  const [planViewMode, setPlanViewMode] = useState<"blueprint" | "markdown">("blueprint");

  const personaInfo = useMemo(
    () => detectPersona({ ...form, projects }),
    [form, projects],
  );

  const activeFamilyId = (factoryConfig.familyId || personaInfo.recommendedFamily) as DesignFamilyId;
  const activeFamily = DESIGN_FAMILIES[activeFamilyId] || DESIGN_FAMILIES["full-stack-dev"] || DESIGN_FAMILIES["premium-saas"];
  const activePaletteId = (factoryConfig.paletteId || activeFamily?.defaultPalette || "learnify-brand") as ColorPaletteId;
  const activePalette = COLOR_PALETTES[activePaletteId] || COLOR_PALETTES["learnify-brand"];
  const activeTypographyId = (factoryConfig.typographyId || activeFamily?.defaultTypography || "modern-sans") as TypographyPairingId;
  const activeTypography = TYPOGRAPHY_PAIRINGS[activeTypographyId] || TYPOGRAPHY_PAIRINGS["modern-sans"];
  const designLocks: DesignLocks = factoryConfig.locks || { content: true };

  const parsedSkillsList = useMemo(() => {
    return form.skills
      ? form.skills.split(",").map((s: string) => s.trim()).filter(Boolean)
      : [];
  }, [form.skills]);

  const activeProjectsList = useMemo(() => {
    return projects.filter((p: ProjectEntry) => p.name);
  }, [projects]);

  const effectivePlan = useMemo(() => {
    if (result) return result;

    return `# ${form.fullName || "Developer"} — Portfolio Architecture Blueprint
**Target Persona:** ${personaInfo.label} (${Math.round(personaInfo.confidence * 100)}% match)  
**Engineering Focus:** ${personaInfo.reasoning}  
**Positioning Headline:** ${form.tagline || "Full-Stack Software Engineer"}  

---

## 1. Design System & Visual Strategy
- **Design Family:** **${activeFamily?.name || activeFamilyId}** — *"${activeFamily?.subtitle || ""}"*
- **Aesthetic Description:** ${activeFamily?.description || "Curated modern developer interface."}
- **Color Palette:** **${activePaletteId}**
  - Primary Accent: \`${activePalette.primary}\`
  - Background: \`${activePalette.background}\`
  - Text: \`${activePalette.text}\`
  - Border: \`${activePalette.border}\`
- **Typography Pairing:** **${activeTypographyId}**
  - Display / Headings: \`${activeTypography.displayFont}\`
  - Body Copy: \`${activeTypography.bodyFont}\`
  - Code / Terminal: \`${activeTypography.codeFont}\`
- **Design Locks:**
  - Color Lock: ${designLocks.color ? "Locked" : "Dynamic"}
  - Font Lock: ${designLocks.font ? "Locked" : "Dynamic"}
  - Layout Lock: ${designLocks.layout ? "Locked" : "Dynamic"}

---

## 2. Information Architecture & Section Matrix
1. **Hero Header:**
   - Identity: **${form.fullName || "Your Name"}**
   - Value Proposition: *${form.tagline || "Software Engineer & Builder"}*
   - Bio: ${form.bio || "Crafting robust frontend systems and modern software."}
   - Avatar / Profile Photo: ${photoPreview ? "Custom uploaded profile photograph" : "Initials monogram badge"}
   - Direct Actions: Quick contact trigger, GitHub/LinkedIn external badges

2. **Technical Skills Cloud:**
   - Total Core Technologies: ${parsedSkillsList.length}
   - Active Stack: ${parsedSkillsList.length > 0 ? parsedSkillsList.join(", ") : "React, TypeScript, Next.js, Node.js"}

3. **Featured Projects Showcase:**
   - Total Active Showcase Projects: ${activeProjectsList.length}
${
  activeProjectsList.length > 0
    ? activeProjectsList
        .map(
          (p: ProjectEntry, i: number) => `   - **Project ${i + 1}: ${p.name}**  
     - Stack: \`${p.techStack || "TypeScript, React"}\`  
     - Overview: ${p.description || "Production-ready web application"}  
     - Repos / Links: ${p.githubUrl ? `[GitHub](${p.githubUrl})` : "Local"} ${p.liveUrl ? `| [Live Demo](${p.liveUrl})` : ""}`,
        )
        .join("\n")
    : "   - *No projects added yet — add projects in Build tab*"
}

4. **Experience & Milestones:**
   - Summary: ${form.experience || "Engineering leadership, product development, and full-stack architecture."}

5. **Education & Verification:**
   - Academic Record: ${form.education || "Computer Science / Software Engineering degree."}
   - Verifiable Credentials: Live certificate verification supported.

---

## 3. Codebase File Manifest
- \`index.html\`: Semantic HTML5, accessible tags, viewport meta, SEO OpenGraph tags
- \`css/style.css\`: Design tokens, responsive CSS Grid / Flexbox, dark/light theme variables
- \`js/script.js\`: Navigation scroll, micro-animations, copy button feedback
- \`README.md\`: Setup instructions, deployment guide, and build metadata

---

## 4. Deployment Strategy
- **Static Hosting:** Compatible with GitHub Pages, Vercel, Netlify, Cloudflare Pages.
- **Learnify AI Live Subpath:** Publishable at \`https://www.learnifyai.in/p/${
      form.fullName
        ? form.fullName
            .toLowerCase()
            .replace(/\s+/g, "-")
            .replace(/[^a-z0-9-]/g, "")
        : "username"
    }\`.
- **Standalone ZIP:** 1-click download with organized folders (\`index.html\`, \`css/\`, \`js/\`, \`assets/\`).
`;
  }, [
    result,
    form,
    projects,
    activeFamily,
    activeFamilyId,
    activePalette,
    activePaletteId,
    activeTypography,
    activeTypographyId,
    designLocks,
    personaInfo,
    photoPreview,
    parsedSkillsList,
    activeProjectsList,
  ]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    localStorage.setItem("portfolio_builder_form", JSON.stringify(form));
  }, [form]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    localStorage.setItem("portfolio_builder_projects", JSON.stringify(projects));
  }, [projects]);

  const update = (field: string, value: string) => setForm((f: any) => ({ ...f, [field]: value }));

  const handleToggleSkill = (skillName: string) => {
    const currentList = form.skills
      ? form.skills
          .split(",")
          .map((s: string) => s.trim())
          .filter(Boolean)
      : [];
    const lower = skillName.toLowerCase();
    const exists = currentList.some((s: string) => s.toLowerCase() === lower);
    let updated: string[];
    if (exists) {
      updated = currentList.filter((s: string) => s.toLowerCase() !== lower);
      toast.info(`Removed ${skillName}`);
    } else {
      updated = [...currentList, skillName];
      toast.success(`Added ${skillName} to Tech Skills`);
    }
    update("skills", updated.join(", "));
  };

  const handleFileExtracted = async (text: string) => {
    setExtracting(true);
    try {
      const fields = await extractFn({ data: { rawText: text } });

      const normalizeLinkedin = (val: string) => {
        if (!val) return "";
        const cleaned = val
          .replace(/^https?:\/\//, "")
          .replace(/^linkedin\.com\/in\//, "")
          .replace(/\/$/, "");
        return cleaned ? `https://linkedin.com/in/${cleaned}` : "";
      };

      setForm((f: any) => ({
        ...f,
        fullName: fields.fullName || f.fullName,
        bio: fields.summary || f.bio,
        tagline: fields.targetRole || f.tagline,
        socialLinks: fields.linkedin
          ? [
              ...new Set([
                normalizeLinkedin(fields.linkedin),
                ...f.socialLinks.split("\n").filter(Boolean),
              ]),
            ]
              .filter(Boolean)
              .join("\n")
          : f.socialLinks,
        skills: fields.skills || f.skills,
        experience: fields.experience || f.experience,
        education: fields.education || f.education,
        projects: fields.projects || f.projects,
      }));

      if (fields.projects) {
        const parsedProjects = parseProjectsFromResumeText(fields.projects);
        if (parsedProjects.length > 0) {
          setProjects(parsedProjects);
        }
      }

      toast.success("Profile auto-filled from uploaded resume!");
    } catch (err: any) {
      toast.error(err.message || "Failed to parse resume");
    } finally {
      setExtracting(false);
    }
  };

  const addProject = () => {
    setProjects((p) => [
      ...p,
      { name: "", description: "", techStack: "", githubUrl: "", liveUrl: "", imageUrl: "" },
    ]);
  };

  const updateProject = (idx: number, field: keyof ProjectEntry, value: string) => {
    setProjects((p) => p.map((proj, i) => (i === idx ? { ...proj, [field]: value } : proj)));
  };

  const removeProject = (idx: number) => {
    setProjects((p) => p.filter((_, i) => i !== idx));
  };

  const handleProjectImage = (idx: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => updateProject(idx, "imageUrl", ev.target?.result as string);
    reader.readAsDataURL(file);
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast.error("Please select an image file");
    if (file.size > 5 * 1024 * 1024) return toast.error("Image too large. Max 5MB.");
    const reader = new FileReader();
    reader.onload = (ev) => setPhotoPreview(ev.target?.result as string);
    reader.readAsDataURL(file);
    toast.success("Photo uploaded!");
  };

  const projectsText = projects
    .filter((p) => p.name)
    .map(
      (p) =>
        `${p.name}${p.githubUrl ? ` (${p.githubUrl})` : ""}: ${p.description} [${p.techStack}]`,
    )
    .join("\n");

  const fullProjectsValue = [form.projects, projectsText].filter(Boolean).join("\n");

  const handleGenerate = async () => {
    if (!form.fullName.trim()) return toast.error("Enter your full name");
    if (!form.skills.trim()) return toast.error("Enter your skills");
    if (
      entitlements &&
      !entitlements.hasCareerPro &&
      !entitlements.hasPro &&
      entitlements.creditsAvailable <= 0
    ) {
      toast.error("Your monthly AI credits are used up. Upgrade your plan for unlimited portfolio generation.", {
        action: {
          label: "View Plans",
          onClick: () => {
            if (typeof window !== "undefined") window.location.assign("/pricing");
          },
        },
      });
      return;
    }

    const portfolioForm = {
      ...form,
      title: form.tagline || "Full Stack Developer",
      projects: fullProjectsValue,
    };
    setLoading(true);
    try {
      const res = await generateFn({ data: portfolioForm });
      setResult(res.content || (res as any).rawContent);
      if (tab === "form") {
        setTab("ide");
        toast.success("Portfolio generated! Workspace loaded in Code Studio.");
      } else {
        toast.success("AI Strategic Plan generated! Architecture updated.");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to generate portfolio");
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    const textToDownload = effectivePlan || result;
    if (!textToDownload) return;
    const blob = new Blob([textToDownload], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(form.fullName || "Developer").replace(/\s+/g, "_")}_Portfolio_Plan.md`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Portfolio plan downloaded!");
  };

  const handleExportHtml = () => {
    const skills = form.skills
      .split(",")
      .map((s: string) => s.trim())
      .filter(Boolean);
    const projectCards = projects
      .filter((p: ProjectEntry) => p.name)
      .map((p: ProjectEntry) => {
        const img = p.imageUrl
          ? '<img src="' + p.imageUrl + '" alt="' + p.name + '" class="project-img" />'
          : "";
        const tags = p.techStack
          ? '<div class="tags">' +
            p.techStack
              .split(",")
              .map((t: string) => '<span class="tag">' + t.trim() + "</span>")
              .join("") +
            "</div>"
          : "";
        const gh = p.githubUrl
          ? '<a href="' + p.githubUrl + '" target="_blank" class="btn">View on GitHub</a>'
          : "";
        return (
          '<div class="project-card">' +
          img +
          "<h3>" +
          p.name +
          "</h3><p>" +
          (p.description || "") +
          "</p>" +
          tags +
          gh +
          "</div>"
        );
      })
      .join("\n");
    const socialHtml = form.socialLinks
      ? '<div class="social">' +
        form.socialLinks
          .split("\n")
          .filter(Boolean)
          .map((l: string) => l.trim())
          .map(
            (l: string) =>
              '<a href="' +
              l +
              '" target="_blank">' +
              l.replace(/https?:\/\//, "").split("/")[0] +
              "</a>",
          )
          .join("") +
        "</div>"
      : "";
    const avatarHtml = photoPreview
      ? '<img src="' + photoPreview + '" alt="' + form.fullName + '" class="avatar" />'
      : '<div class="avatar" style="background:#e2e8f0;display:flex;align-items:center;justify-content:center;font-size:2.5rem;color:#94a3b8;">' +
        (form.fullName?.charAt(0) || "?") +
        "</div>";
    const expHtml = form.experience
      ? '<section class="section"><h2>Experience</h2><p>' +
        form.experience.replace(/\n/g, "<br>") +
        "</p></section>"
      : "";
    const eduHtml = form.education
      ? '<section class="section"><h2>Education</h2><p>' + form.education + "</p></section>"
      : "";
    const skillsHtml =
      skills.length > 0
        ? '<section class="section"><h2>Skills</h2><div class="skills">' +
          skills
            .map(
              (s: string) =>
                '<span class="skill" style="display:inline-flex;align-items:center;gap:6px;padding:6px 14px;background:#f1f5f9;border-radius:9999px;font-size:.875rem;font-weight:500">' +
                skillHtmlLogo(s) +
                "<span>" +
                s +
                "</span></span>",
            )
            .join("") +
          "</div></section>"
        : "";
    const projHtml = projectCards
      ? '<section class="section"><h2>Projects</h2>' + projectCards + "</section>"
      : "";

    const html =
      '<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="UTF-8">\n<meta name="viewport" content="width=device-width, initial-scale=1.0">\n<title>' +
      form.fullName +
      ' | Portfolio</title>\n<style>\n*{margin:0;padding:0;box-sizing:border-box}\nbody{font-family:-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif;background:#f8fafc;color:#0f172a;line-height:1.6}\n.container{max-width:1000px;margin:0 auto;padding:2rem}\nheader{text-align:center;padding:3rem 0}\n.avatar{width:120px;height:120px;border-radius:50%;object-fit:cover;margin-bottom:1rem;border:4px solid #e2e8f0}\nh1{font-size:2.5rem;font-weight:700}\n.tagline{color:#64748b;font-size:1.1rem;margin-top:.25rem}\n.bio{color:#475569;max-width:600px;margin:1rem auto}\n.section{margin:3rem 0}\n.section h2{font-size:1.5rem;font-weight:600;margin-bottom:1.5rem;border-bottom:2px solid #e2e8f0;padding-bottom:.5rem}\n.skills{display:flex;flex-wrap:wrap;gap:.75rem}\n.skill{background:#f1f5f9;padding:.5rem 1rem;border-radius:9999px;font-size:.875rem;font-weight:500}\n.project-card{background:#fff;border:1px solid #e2e8f0;border-radius:1rem;padding:1.5rem;margin-bottom:1.5rem}\n.project-img{width:100%;height:200px;object-fit:cover;border-radius:.75rem;margin-bottom:1rem}\n.project-card h3{font-size:1.25rem;font-weight:600}\n.tags{display:flex;flex-wrap:wrap;gap:.5rem;margin:.75rem 0}\n.tag{background:#e0f2fe;color:#0369a1;padding:.25rem .75rem;border-radius:9999px;font-size:.75rem;font-weight:500}\n.btn{display:inline-block;background:#0f172a;color:#fff;padding:.5rem 1.5rem;border-radius:.5rem;text-decoration:none;font-size:.875rem;font-weight:500;margin-top:.5rem}\n.social{display:flex;justify-content:center;gap:1rem;margin-top:1rem}\n.social a{color:#64748b;text-decoration:none;font-size:.875rem}\n.social a:hover{color:#0f172a}\nfooter{text-align:center;padding:2rem 0;color:#94a3b8;font-size:.875rem}\n</style>\n</head>\n<body>\n<div class="container">\n<header>\n' +
      avatarHtml +
      "\n<h1>" +
      (form.fullName || "Your Name") +
      "</h1>\n" +
      (form.tagline ? '<p class="tagline">' + form.tagline + "</p>" : "") +
      "\n" +
      (form.bio ? '<p class="bio">' + form.bio + "</p>" : "") +
      "\n" +
      socialHtml +
      "\n</header>\n" +
      skillsHtml +
      "\n" +
      projHtml +
      "\n" +
      expHtml +
      "\n" +
      eduHtml +
      "\n<footer>Built with Learnify AI Portfolio Builder &copy; " +
      new Date().getFullYear() +
      "</footer>\n</div>\n</body>\n</html>";

    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = form.fullName.replace(/\s+/g, "_") + "_Portfolio.html";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Portfolio HTML exported!");
  };

  const handleExportZip = async () => {
    try {
      const JSZip = (await import("jszip")).default;
      const zip = new JSZip();

      const skills = form.skills
        .split(",")
        .map((s: string) => s.trim())
        .filter(Boolean);

      const projectCards = projects
        .filter((p: ProjectEntry) => p.name)
        .map(
          (p: ProjectEntry) => `
        <div class="project-card border border-slate-800 bg-slate-900/80 p-6 rounded-2xl shadow-lg hover:border-indigo-500/50 transition duration-300">
          ${p.imageUrl ? `<img src="${p.imageUrl}" alt="${p.name}" class="w-full h-48 object-cover rounded-xl mb-4" />` : ""}
          <h3 class="text-xl font-bold text-slate-100 mb-2">${p.name}</h3>
          <p class="text-sm text-slate-400 mb-4 leading-relaxed">${p.description || ""}</p>
          <div class="flex flex-wrap gap-1.5 mb-4">
            ${
              p.techStack
                ? p.techStack
                    .split(",")
                    .map(
                      (t: string) =>
                        `<span class="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">${t.trim()}</span>`,
                    )
                    .join("")
                : ""
            }
          </div>
          ${p.githubUrl ? `<a href="${p.githubUrl}" target="_blank" class="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-400 hover:underline">View Source Code &rarr;</a>` : ""}
        </div>
      `,
        )
        .join("\n");

      const skillsHtml = skills
        .map(
          (s: string) => `
        <div class="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-sm font-semibold text-slate-200 hover:border-indigo-500/50 transition">
          <span>${s}</span>
        </div>
      `,
        )
        .join("\n");

      const indexHtml = `<!DOCTYPE html>
<html lang="en" class="dark">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${form.fullName || "Portfolio"} | Developer Portfolio</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="stylesheet" href="./css/style.css">
</head>
<body class="bg-slate-950 text-slate-100 min-h-screen font-sans antialiased">
  <div class="max-w-5xl mx-auto px-6 py-12">
    <!-- HERO HEADER -->
    <header class="text-center py-16 space-y-4">
      ${photoPreview ? `<img src="./assets/avatar.png" alt="${form.fullName}" class="w-28 h-28 rounded-full mx-auto object-cover border-4 border-indigo-500/30 shadow-xl" />` : `<div class="w-28 h-28 rounded-full bg-indigo-600/20 border-2 border-indigo-500 flex items-center justify-center text-4xl font-extrabold text-indigo-400 mx-auto">${form.fullName?.charAt(0) || "P"}</div>`}
      <h1 class="text-4xl sm:text-6xl font-extrabold tracking-tight bg-gradient-to-r from-indigo-400 via-purple-400 to-emerald-400 bg-clip-text text-transparent">${form.fullName || "Your Name"}</h1>
      <p class="text-lg text-indigo-300 font-semibold max-w-xl mx-auto">${form.tagline || "Software Engineer & Builder"}</p>
      <p class="text-sm text-slate-400 max-w-2xl mx-auto leading-relaxed">${form.bio || ""}</p>
    </header>

    <!-- SKILLS SECTION -->
    ${
      skills.length > 0
        ? `
    <section className="py-10">
      <h2 className="text-xl font-bold text-slate-200 mb-6 flex items-center gap-2"><span className="text-indigo-500">#</span> Technical Skills</h2>
      <div className="flex flex-wrap gap-3">${skillsHtml}</div>
    </section>`
        : ""
    }

    <!-- PROJECTS SECTION -->
    ${
      projectCards
        ? `
    <section className="py-10">
      <h2 className="text-xl font-bold text-slate-200 mb-6 flex items-center gap-2"><span className="text-indigo-500">#</span> Featured Projects</h2>
      <div className="grid sm:grid-cols-2 gap-6">${projectCards}</div>
    </section>`
        : ""
    }

    <!-- EXPERIENCE SECTION -->
    ${
      form.experience
        ? `
    <section className="py-10">
      <h2 className="text-xl font-bold text-slate-200 mb-6 flex items-center gap-2"><span className="text-indigo-500">#</span> Experience</h2>
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 text-sm text-slate-300 whitespace-pre-wrap leading-relaxed">${form.experience}</div>
    </section>`
        : ""
    }

    <!-- FOOTER -->
    <footer class="text-center py-12 border-t border-slate-900 text-xs text-slate-500">
      &copy; ${new Date().getFullYear()} ${form.fullName}. Built with Learnify AI Portfolio Builder.
    </footer>
  </div>
  <script src="./js/script.js"></script>
</body>
</html>`;

      const styleCss = `/* Custom Portfolio CSS */
@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;600;700&display=swap');
body { font-family: 'Space Grotesk', sans-serif; }
.project-card:hover { transform: translateY(-4px); }
`;

      const scriptJs = `// Interactive Scroll Reveal & Animations
console.log("Loaded ${form.fullName} Portfolio!");
`;

      const readmeMd = `# ${form.fullName} — Portfolio Website

This portfolio website was generated with Learnify AI Portfolio Builder.

## Folder Structure
- \`index.html\` - Primary portfolio webpage
- \`css/style.css\` - Custom styling
- \`js/script.js\` - Interactivity script
- \`assets/\` - Portfolio assets

## How to Deploy
1. **GitHub Pages**: Upload all files to a repository named \`username.github.io\`.
2. **Vercel / Netlify**: Drag & drop this folder directly to Vercel dashboard.
`;

      zip.file("index.html", indexHtml);
      zip.folder("css")?.file("style.css", styleCss);
      zip.folder("js")?.file("script.js", scriptJs);
      zip.file("README.md", readmeMd);

      if (photoPreview) {
        const base64Data = photoPreview.replace(/^data:image\/(png|jpeg|jpg|webp);base64,/, "");
        zip.folder("assets")?.file("avatar.png", base64Data, { base64: true });
      }

      const content = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(content);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${form.fullName.replace(/\s+/g, "_")}_Portfolio_Website.zip`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Full Website ZIP with Folders downloaded!");
    } catch (err: any) {
      console.error("ZIP creation failed:", err);
      toast.error(err.message || "Failed to generate ZIP");
    }
  };

  const handleSavePortfolioDraft = async () => {
    setSavingDraft(true);
    try {
      if (typeof window !== "undefined") {
        localStorage.setItem("portfolio_builder_form", JSON.stringify(form));
        localStorage.setItem("portfolio_builder_projects", JSON.stringify(projects));
      }
      if (user) {
        await saveCareerDataFn({
          data: {
            headline: form.tagline,
            projects,
            source: "user_entered",
          },
        });
      }
      toast.success("Portfolio draft saved & synced!");
    } catch (err: any) {
      toast.error(err?.message || "Failed to save draft");
    } finally {
      setSavingDraft(false);
    }
  };

  const handlePublish = async () => {
    if (!form.fullName.trim()) {
      toast.error("Enter your name first");
      return;
    }
    try {
      const portfolio = {
        ...form,
        projects,
        photoPreview,
        compiledHtml: canonicalSrcDoc,
        publishedAt: new Date().toISOString(),
      };
      const username = form.fullName
        .toLowerCase()
        .replace(/\s+/g, "-")
        .replace(/[^a-z0-9-]/g, "");
      localStorage.setItem(`learnify_portfolio_${username}`, JSON.stringify(portfolio));
      if (user) {
        await saveCareerDataFn({
          data: {
            headline: form.tagline,
            projects,
            portfolio_url: `https://www.learnifyai.in/p/${username}`,
            source: "user_entered",
          },
        }).catch(() => {});
      }
      setPublished(true);
      toast.success(`Portfolio deployed! Live link: https://www.learnifyai.in/p/${username}`);
    } catch {
      toast.error("Publish failed");
    }
  };

  // Global keyboard shortcuts inside Portfolio Builder (Ctrl+S Save, Ctrl+Enter Preview, Ctrl+K AI Studio)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        handleSavePortfolioDraft();
      } else if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        setTab("live");
        toast.info("Switched to Live Preview");
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setTab("ide");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [form, projects, user]);

  const activeSlug = form.fullName
    ? form.fullName.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "")
    : "your-name";
  const deployUrl = `https://www.learnifyai.in/p/${activeSlug}`;

  const mainContent = (
    <div
      className={cn(
        "transition-all duration-200",
        tab === "ide"
          ? "w-full max-w-full px-2 sm:px-4 py-2 sm:py-3"
          : "px-4 sm:px-6 lg:px-10 py-6 sm:py-10 max-w-7xl mx-auto"
      )}
    >
      {tab !== "ide" && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4 mb-6"
        >
          <div className="flex items-end justify-between gap-4 flex-wrap">
            <div>
              <div className="text-xs uppercase tracking-widest text-primary font-medium flex items-center gap-1.5">
                <FolderOpen className="h-3.5 w-3.5" /> Career Tools
              </div>
              <h1 className="mt-1 text-2xl sm:text-3xl font-display font-semibold tracking-tight">
                Portfolio Builder
              </h1>
              <p className="text-muted-foreground mt-1 text-sm">
                Personalized from your Career Profile — edit sections, optimize with AI, preview across devices &amp; deploy.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={savingDraft}
                onClick={handleSavePortfolioDraft}
                className="h-8 text-xs gap-1.5 cursor-pointer"
              >
                {savingDraft ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5 text-emerald-500" />}
                Save Draft (Ctrl+S)
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handlePublish}
                className="h-8 text-xs gap-1.5 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" /> {published ? "Update Deploy" : "Deploy Portfolio"}
              </Button>
              {published && (
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(deployUrl);
                    toast.success("Copied deploy link: " + deployUrl);
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-xs font-medium cursor-pointer"
                >
                  <Copy className="h-3 w-3" /> {deployUrl.replace("https://www.", "")}
                </button>
              )}
            </div>
          </div>

          {/* Subscription Plan, AI Credits & Shortcuts Bar */}
          <div className="rounded-2xl border border-border/80 bg-card/80 p-3 sm:px-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge variant={entitlements?.hasCareerPro || entitlements?.hasPro ? "default" : "secondary"} className="text-[11px] font-bold">
                Plan: {entitlements?.planName || "Free"}
              </Badge>
              <span className="text-muted-foreground">
                AI Credits: <strong className="text-foreground font-mono">{entitlements?.creditsAvailable ?? 100}</strong> remaining
              </span>
              {!(entitlements?.hasCareerPro || entitlements?.hasPro) && (
                <Link to="/pricing" className="text-primary font-semibold hover:underline inline-flex items-center gap-1">
                  Upgrade to Pro / Career Pro <ArrowRight className="h-3 w-3" />
                </Link>
              )}
            </div>
            <div className="hidden sm:flex items-center gap-2 text-[11px] font-mono text-muted-foreground">
              <span className="px-1.5 py-0.5 rounded bg-muted border">Ctrl+S</span> Save
              <span className="px-1.5 py-0.5 rounded bg-muted border">Ctrl+Enter</span> Preview
              <span className="px-1.5 py-0.5 rounded bg-muted border">Ctrl+K</span> Code IDE
            </div>
          </div>
        </motion.div>
      )}

      {tab !== "ide" && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-5"
        >
          <PortfolioFactoryControls
            portfolioData={{ ...form, projects }}
            config={factoryConfig}
            onChangeConfig={setFactoryConfig}
          />
        </motion.div>
      )}

      <Tabs value={tab} onValueChange={setTab} className={cn(tab === "ide" ? "mt-0" : "mt-2")}>
        <div className={cn("flex items-center justify-between gap-2 flex-wrap", tab === "ide" ? "mb-2" : "mb-0")}>
          <TabsList className="bg-muted/90 dark:bg-slate-900/90 border border-border/80 p-1 rounded-xl max-w-full overflow-x-auto justify-start sm:justify-center flex-nowrap scrollbar-none shadow-xs">
            <TabsTrigger
              value="form"
              className="text-xs sm:text-sm shrink-0 font-medium text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white data-[state=active]:bg-white dark:data-[state=active]:bg-slate-800 data-[state=active]:text-slate-950 dark:data-[state=active]:text-white data-[state=active]:shadow-xs transition-all"
            >
              <Sparkles className="h-3.5 w-3.5 mr-1.5 text-primary" /> Build
            </TabsTrigger>
            <TabsTrigger
              value="ide"
              className="text-xs sm:text-sm shrink-0 font-medium text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white data-[state=active]:bg-white dark:data-[state=active]:bg-slate-800 data-[state=active]:text-slate-950 dark:data-[state=active]:text-white data-[state=active]:shadow-xs transition-all"
            >
              <Code2 className="h-3.5 w-3.5 mr-1.5 text-indigo-500 dark:text-indigo-400" /> Code Studio (IDE)
            </TabsTrigger>
            <TabsTrigger
              value="plan"
              className="text-xs sm:text-sm shrink-0 font-medium text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white data-[state=active]:bg-white dark:data-[state=active]:bg-slate-800 data-[state=active]:text-slate-950 dark:data-[state=active]:text-white data-[state=active]:shadow-xs transition-all"
            >
              <FolderOpen className="h-3.5 w-3.5 mr-1.5 text-amber-500 dark:text-amber-400" /> Plan
            </TabsTrigger>
            <TabsTrigger
              value="live"
              className="text-xs sm:text-sm shrink-0 font-medium text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white data-[state=active]:bg-white dark:data-[state=active]:bg-slate-800 data-[state=active]:text-slate-950 dark:data-[state=active]:text-white data-[state=active]:shadow-xs transition-all"
            >
              <Eye className="h-3.5 w-3.5 mr-1.5 text-emerald-500 dark:text-emerald-400" /> Live Preview
            </TabsTrigger>
          </TabsList>
          {tab === "ide" && (
            <div className="hidden sm:flex items-center gap-2 text-xs text-muted-foreground">
              <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-muted/60 border border-border/50">
                {form.fullName ? `${form.fullName}'s Codebase` : "Active Codebase"}
              </span>
            </div>
          )}
        </div>

        <TabsContent value="form" className="pt-4 space-y-6 max-w-3xl">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="space-y-6"
          >
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-xl border border-primary/20 bg-primary/5 p-4 sm:p-5 space-y-3"
              >
                <div className="flex items-center gap-2 text-sm font-medium">
                  <Upload className="h-4 w-4 text-primary" />
                  Upload resume to auto-fill
                  {extracting && <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />}
                </div>
                <ResumeFileUpload onTextExtracted={handleFileExtracted} />
                {extracting && (
                  <div className="text-xs text-muted-foreground flex items-center gap-2">
                    <Loader2 className="h-3 w-3 animate-spin" /> Extracting info...
                  </div>
                )}
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 }}
              >
                <Card>
                  <CardContent className="p-4 sm:p-5 space-y-3">
                    <Label className="flex items-center gap-1.5">
                      <Camera className="h-3.5 w-3.5" /> Profile Photo
                    </Label>
                    <div className="flex items-center gap-4">
                      <Avatar className="h-16 w-16 rounded-full border-2 border-border ring-2 ring-primary/10">
                        {photoPreview ? (
                          <AvatarImage src={photoPreview} alt="Profile" />
                        ) : (
                          <AvatarFallback className="text-lg bg-gradient-to-br from-primary/10 to-primary/5 text-primary">
                            {form.fullName ? form.fullName.charAt(0).toUpperCase() : "?"}
                          </AvatarFallback>
                        )}
                      </Avatar>
                      <div>
                        <input
                          ref={photoInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handlePhotoChange}
                          className="hidden"
                        />
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => photoInputRef.current?.click()}
                        >
                          <ImagePlus className="h-4 w-4 mr-1.5" />
                          {photoPreview ? "Change" : "Upload Photo"}
                        </Button>
                        <p className="text-[10px] text-muted-foreground mt-1">PNG, JPG up to 5MB</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="space-y-4"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>Full Name *</Label>
                    <Input
                      placeholder="Jane Doe"
                      value={form.fullName}
                      onChange={(e) => update("fullName", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Tagline</Label>
                    <Input
                      placeholder="Full-Stack Developer | UI/UX Enthusiast"
                      value={form.tagline}
                      onChange={(e) => update("tagline", e.target.value)}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Bio / About Me</Label>
                  <Textarea
                    rows={3}
                    placeholder="Tell visitors about yourself, your passion, and what you do"
                    value={form.bio}
                    onChange={(e) => update("bio", e.target.value)}
                  />
                </div>

                {/* macOS Magnification Skills Dock */}
                <MacOSSkillsDock
                  activeSkills={form.skills.split(",").map((s: string) => s.trim()).filter(Boolean)}
                  onToggleSkill={handleToggleSkill}
                  className="py-1"
                />

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-2">
                    <Label className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <Code2 className="h-3 w-3 text-blue-500" /> Tech Skills
                      </span>
                      <span className="text-[10px] text-muted-foreground font-mono">
                        {form.skills ? form.skills.split(",").filter(Boolean).length : 0} skills
                      </span>
                    </Label>
                    <Textarea
                      rows={2}
                      placeholder="React, Node.js, Python..."
                      value={form.skills}
                      onChange={(e) => update("skills", e.target.value)}
                    />
                    {form.skills && (
                      <div className="flex flex-wrap gap-1.5 pt-1 max-h-24 overflow-y-auto">
                        {form.skills
                          .split(",")
                          .map((s: string) => s.trim())
                          .filter(Boolean)
                          .map((s: string, idx: number) => (
                            <Badge
                              key={idx}
                              variant="secondary"
                              className="text-[10px] px-2 py-0.5 gap-1.5 bg-muted/70 hover:bg-muted border border-border/60 transition group cursor-pointer"
                              onClick={() => handleToggleSkill(s)}
                              title="Click to remove"
                            >
                              <SkillLogo name={s} size={12} />
                              <span>{s}</span>
                              <X className="h-2.5 w-2.5 opacity-50 group-hover:opacity-100 transition-opacity" />
                            </Badge>
                          ))}
                      </div>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label className="flex items-center gap-1.5">
                      <Heart className="h-3 w-3 text-rose-500" /> Soft Skills
                    </Label>
                    <Textarea
                      rows={2}
                      placeholder="Leadership, Communication..."
                      value={form.softSkills}
                      onChange={(e) => update("softSkills", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="flex items-center gap-1.5">
                      <Settings className="h-3 w-3 text-amber-500" /> Tools
                    </Label>
                    <Textarea
                      rows={2}
                      placeholder="Figma, VS Code, Git..."
                      value={form.tools}
                      onChange={(e) => update("tools", e.target.value)}
                    />
                  </div>
                </div>

                {/* Projects */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label className="flex items-center gap-1.5">
                      <FolderOpen className="h-3.5 w-3.5 text-primary" /> Projects
                    </Label>
                    <Button variant="outline" size="sm" onClick={addProject}>
                      <Plus className="h-3.5 w-3.5 mr-1" /> Add
                    </Button>
                  </div>
                  <AnimatePresence>
                    {projects.map((proj, idx) => (
                      <motion.div
                        key={idx}
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                      >
                        <Card className="overflow-hidden">
                          <CardContent className="p-3 sm:p-4 space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-medium text-muted-foreground">
                                Project {idx + 1}
                              </span>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-6 text-xs text-destructive"
                                onClick={() => removeProject(idx)}
                              >
                                <Trash2 className="h-3 w-3 mr-1" /> Remove
                              </Button>
                            </div>
                            {proj.imageUrl && (
                              <div className="relative rounded-lg overflow-hidden h-24 bg-muted">
                                <img
                                  src={proj.imageUrl}
                                  alt={proj.name}
                                  className="w-full h-full object-cover"
                                />
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="absolute top-1 right-1 h-6 w-6 bg-background/80"
                                  onClick={() => updateProject(idx, "imageUrl", "")}
                                >
                                  <X className="h-3 w-3" />
                                </Button>
                              </div>
                            )}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                              <Input
                                placeholder="Project name"
                                value={proj.name}
                                onChange={(e) => updateProject(idx, "name", e.target.value)}
                              />
                              <Input
                                placeholder="Live Demo URL (https://...)"
                                value={proj.liveUrl || ""}
                                onChange={(e) => updateProject(idx, "liveUrl", e.target.value)}
                              />
                              <Input
                                placeholder="GitHub URL"
                                value={proj.githubUrl}
                                onChange={(e) => updateProject(idx, "githubUrl", e.target.value)}
                              />
                            </div>
                            <div className="flex gap-2">
                              <Input
                                placeholder="Tech stack (e.g. React, Node)"
                                value={proj.techStack}
                                onChange={(e) => updateProject(idx, "techStack", e.target.value)}
                                className="flex-1"
                              />
                              <input
                                type="file"
                                accept="image/*"
                                id={`proj-img-${idx}`}
                                className="hidden"
                                onChange={(e) => handleProjectImage(idx, e)}
                              />
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-9 shrink-0"
                                onClick={() => document.getElementById(`proj-img-${idx}`)?.click()}
                              >
                                <ImagePlus className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                            <Textarea
                              rows={1}
                              placeholder="Brief description"
                              value={proj.description}
                              onChange={(e) => updateProject(idx, "description", e.target.value)}
                            />
                          </CardContent>
                        </Card>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                  <Textarea
                    rows={2}
                    placeholder="Or paste projects as free text..."
                    value={form.projects}
                    onChange={(e) => update("projects", e.target.value)}
                    className="text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>Social Links</Label>
                    <Textarea
                      rows={2}
                      placeholder="GitHub, LinkedIn, Twitter URLs..."
                      value={form.socialLinks}
                      onChange={(e) => update("socialLinks", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Work Experience</Label>
                    <Textarea
                      rows={2}
                      placeholder="Company, role, duration, achievements"
                      value={form.experience}
                      onChange={(e) => update("experience", e.target.value)}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>Education</Label>
                    <Input
                      placeholder="Degree, University, Year"
                      value={form.education}
                      onChange={(e) => update("education", e.target.value)}
                    />
                  </div>
                </div>
                <div className="space-y-3 pt-2">
                  <Label className="flex items-center justify-between">
                    <span className="font-bold text-sm">
                      Select Design Template or Create Your Own
                    </span>
                    <span className="text-[10px] text-primary font-bold bg-primary/10 px-2 py-0.5 rounded-full">
                      5 Design Modes
                    </span>
                  </Label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    {[
                      {
                        value: "developer",
                        label: "Cyberpunk Tech",
                        desc: "Dark mode + glassmorphism glow",
                        badge: "Popular",
                      },
                      {
                        value: "minimal",
                        label: "Executive Minimal",
                        desc: "Clean serif/sans typography",
                        badge: "Clean",
                      },
                      {
                        value: "creative",
                        label: "3D Creative",
                        desc: "Motion cards & skill badges",
                        badge: "3D Motion",
                      },
                      {
                        value: "designer",
                        label: "Designer Gallery",
                        desc: "Portfolio grid & media focus",
                        badge: "Visual",
                      },
                    ].map((t) => (
                      <HoloTiltCard
                        key={t.value}
                        selected={form.style === t.value}
                        onClick={() => update("style", t.value)}
                        className="h-full flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-1 mb-1">
                            <span className="font-bold text-xs text-foreground">{t.label}</span>
                            <span className="text-[9px] font-medium px-1.5 py-0.5 rounded-full bg-primary/10 text-primary">
                              {t.badge}
                            </span>
                          </div>
                          <div className="text-[10px] text-muted-foreground line-clamp-2">
                            {t.desc}
                          </div>
                        </div>
                      </HoloTiltCard>
                    ))}
                  </div>

                  {/* Custom Create Your Own Theme Accent Picker */}
                  <div className="p-3 bg-muted/30 border border-border/70 rounded-xl space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-foreground flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5 text-primary" /> Create Your Own Custom
                        Color Theme
                      </span>
                      <span className="text-[10px] text-muted-foreground font-mono">
                        CSS Colors
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {["#6366f1", "#06b6d4", "#10b981", "#f59e0b", "#ec4899", "#8b5cf6"].map(
                        (hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => toast.success(`Custom theme accent set to ${hex}`)}
                            className="w-6 h-6 rounded-full border border-white/20 shadow-sm transition hover:scale-110 cursor-pointer"
                            style={{ backgroundColor: hex }}
                          />
                        ),
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* High-Performance Radiant Animated Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-3 items-center pt-2">
                {loading ? (
                  <div className="flex-1 w-full h-12 p-[1.5px] rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 animate-pulse shadow-lg shadow-indigo-500/25">
                    <div className="w-full h-full bg-slate-950/95 rounded-[10px] flex items-center justify-center gap-2.5 px-4 text-white">
                      <Loader2 className="h-4 w-4 animate-spin text-indigo-400 shrink-0" />
                      <span className="text-xs font-semibold tracking-wide font-mono bg-gradient-to-r from-indigo-300 via-purple-200 to-pink-300 bg-clip-text text-transparent">
                        Synthesizing AI Portfolio Codebase...
                      </span>
                    </div>
                  </div>
                ) : (
                  <motion.div
                    whileHover={{ scale: 1.015 }}
                    whileTap={{ scale: 0.985 }}
                    className="flex-1 w-full relative group"
                  >
                    {/* Glowing outer halo */}
                    <div className="absolute -inset-0.5 rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 opacity-60 group-hover:opacity-100 blur-xs transition duration-300 group-hover:blur-sm" />
                    <button
                      type="button"
                      onClick={handleGenerate}
                      className="relative w-full h-12 rounded-xl bg-gradient-to-r from-indigo-600 via-primary to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-semibold flex items-center justify-center gap-2 px-6 shadow-md transition-all cursor-pointer overflow-hidden"
                    >
                      {/* Raking Light Pill Sheen */}
                      <span className="absolute inset-0 w-1/2 h-full bg-white/15 skew-x-[-25deg] transform -translate-x-full group-hover:translate-x-[300%] transition-transform duration-1000 ease-out pointer-events-none" />
                      <Sparkles className="h-4 w-4 animate-pulse text-indigo-200" />
                      <span className="tracking-wide">Generate Portfolio</span>
                    </button>
                  </motion.div>
                )}

                <Button
                  size="lg"
                  variant="outline"
                  onClick={() => setTab("ide")}
                  disabled={!form.fullName}
                  className="gap-2 w-full sm:w-auto h-12 px-5 font-semibold border-indigo-500/30 hover:border-indigo-500/60 hover:bg-indigo-500/10 text-indigo-400 hover:text-indigo-300 transition-all duration-200 cursor-pointer shadow-xs"
                >
                  <Code2 className="h-4 w-4" /> Open Code Studio (IDE)
                </Button>

                <Button
                  size="lg"
                  variant="outline"
                  onClick={handlePublish}
                  className="gap-2 w-full sm:w-auto h-12 px-5 font-semibold hover:bg-muted/60 transition-all duration-200 cursor-pointer"
                >
                  <Send className="h-4 w-4" /> Publish
                </Button>
              </div>
          </motion.div>
        </TabsContent>

        {/* CODE STUDIO & AI IDE TAB */}
        <TabsContent value="ide" className="pt-1 mt-0">
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.15 }}
          >
            <PortfolioIdeView
              portfolioData={form}
              projectsList={projects}
              photoPreview={photoPreview}
              onPublish={handlePublish}
            />
          </motion.div>
        </TabsContent>

        <TabsContent value="plan" className="pt-2 sm:pt-4 space-y-4">
          {/* TOP TOOLBAR */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-card border rounded-xl p-3 px-4 shadow-2xs">
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex gap-1 bg-muted rounded-lg p-0.5 border border-border/40">
                <Button
                  size="sm"
                  variant={planViewMode === "blueprint" ? "default" : "ghost"}
                  onClick={() => setPlanViewMode("blueprint")}
                  className="text-xs h-7 gap-1.5 font-medium cursor-pointer"
                >
                  <Layout className="h-3.5 w-3.5" />
                  Visual Blueprint
                </Button>
                <Button
                  size="sm"
                  variant={planViewMode === "markdown" ? "default" : "ghost"}
                  onClick={() => setPlanViewMode("markdown")}
                  className="text-xs h-7 gap-1.5 font-medium cursor-pointer"
                >
                  <FileText className="h-3.5 w-3.5" />
                  Markdown Spec
                </Button>
              </div>

              {planViewMode === "markdown" && (
                <div className="flex gap-1 bg-muted/70 rounded-lg p-0.5 border border-border/30">
                  <Button
                    size="sm"
                    variant={exportFormat === "md" ? "secondary" : "ghost"}
                    onClick={() => setExportFormat("md")}
                    className="text-xs h-6 px-2 text-[11px] cursor-pointer"
                  >
                    MD
                  </Button>
                  <Button
                    size="sm"
                    variant={exportFormat === "html" ? "secondary" : "ghost"}
                    onClick={() => setExportFormat("html")}
                    className="text-xs h-6 px-2 text-[11px] cursor-pointer"
                  >
                    HTML
                  </Button>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <Button
                size="sm"
                variant="outline"
                onClick={handleGenerate}
                disabled={loading}
                className="h-8 text-xs gap-1.5 bg-gradient-to-r from-primary/10 to-indigo-500/10 hover:from-primary/20 hover:to-indigo-500/20 text-primary border-primary/30 cursor-pointer"
              >
                {loading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                {result ? "Regenerate AI Strategy" : "Enhance with AI"}
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  navigator.clipboard.writeText(effectivePlan);
                  toast.success("Portfolio plan copied to clipboard!");
                }}
                className="h-8 text-xs gap-1.5 cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" /> Copy
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={exportFormat === "html" ? handleExportHtml : handleDownload}
                className="h-8 text-xs gap-1.5 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" /> Export {exportFormat === "html" ? "HTML" : "MD"}
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setTab("ide")}
                className="h-8 text-xs gap-1.5 text-indigo-400 border-indigo-500/30 hover:bg-indigo-500/10 cursor-pointer"
              >
                <Code2 className="h-3.5 w-3.5" /> Code Studio (IDE)
              </Button>

              <Button
                size="sm"
                variant="outline"
                onClick={() => setTab("live")}
                className="h-8 text-xs gap-1.5 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/10 cursor-pointer"
              >
                <Eye className="h-3.5 w-3.5" /> Live Preview
              </Button>
            </div>
          </div>

          {/* VIEW: VISUAL BLUEPRINT */}
          {planViewMode === "blueprint" ? (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18 }}
              className="space-y-4"
            >
              {/* TOP PERSONA INTELLIGENCE BANNER */}
              <div className="relative overflow-hidden rounded-2xl border border-primary/25 bg-gradient-to-r from-primary/10 via-indigo-500/5 to-purple-500/10 p-4 sm:p-5 shadow-2xs">
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Target className="h-5 w-5 text-primary shrink-0" />
                      <h2 className="text-base sm:text-lg font-bold tracking-tight text-foreground font-display">
                        {personaInfo.label}
                      </h2>
                      <Badge
                        variant="secondary"
                        className="bg-emerald-500/15 text-emerald-500 dark:text-emerald-400 border border-emerald-500/30 font-mono text-xs px-2.5 py-0.5"
                      >
                        {Math.round(personaInfo.confidence * 100)}% match
                      </Badge>
                      {result ? (
                        <Badge
                          variant="outline"
                          className="bg-indigo-500/10 text-indigo-400 border-indigo-500/30 text-xs px-2.5 py-0.5 gap-1"
                        >
                          <CheckCircle2 className="h-3 w-3" /> AI Deep Strategy Synced
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="bg-amber-500/10 text-amber-500 dark:text-amber-400 border-amber-500/30 text-xs px-2.5 py-0.5 gap-1"
                        >
                          <Sparkles className="h-3 w-3" /> Real-Time Factory Blueprint
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed max-w-2xl">
                      {personaInfo.reasoning}
                    </p>
                    {((personaInfo.matchedKeywords && personaInfo.matchedKeywords.length > 0) || parsedSkillsList.length > 0) && (
                      <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                        <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider mr-1">
                          Identified Focus:
                        </span>
                        {(personaInfo.matchedKeywords && personaInfo.matchedKeywords.length > 0
                          ? personaInfo.matchedKeywords
                          : parsedSkillsList.slice(0, 4)
                        ).map((kw: string) => (
                          <Badge
                            key={kw}
                            variant="secondary"
                            className="text-[11px] font-mono px-2 py-0 bg-muted/80 text-foreground border border-border/40"
                          >
                            {kw}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-row md:flex-col items-center md:items-end gap-2 shrink-0">
                    <Button
                      size="sm"
                      onClick={() => setTab("form")}
                      variant="outline"
                      className="text-xs h-8 gap-1.5 cursor-pointer"
                    >
                      <RefreshCw className="h-3.5 w-3.5" /> Adjust Details
                    </Button>
                    <div className="text-[11px] text-muted-foreground text-right hidden md:block">
                      {form.fullName || "Developer"} • {activeProjectsList.length} Projects
                    </div>
                  </div>
                </div>
              </div>

              {/* 4-PILLAR ARCHITECTURE BLUEPRINT GRID */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* PILLAR 1: DESIGN SYSTEM STRATEGY */}
                <Card className="border-border/70 bg-card/80 backdrop-blur-sm shadow-2xs">
                  <CardContent className="p-4 sm:p-5 space-y-3.5">
                    <div className="flex items-center justify-between border-b border-border/40 pb-2.5">
                      <div className="flex items-center gap-2">
                        <Palette className="h-4 w-4 text-primary" />
                        <h3 className="text-sm font-bold text-foreground">
                          Design System & Visual Strategy
                        </h3>
                      </div>
                      <Badge variant="outline" className="text-[10px] font-mono uppercase">
                        {activeFamily.category}
                      </Badge>
                    </div>

                    <div className="space-y-3 text-xs">
                      <div className="flex items-start justify-between gap-2 p-2.5 rounded-lg bg-muted/40 border border-border/30">
                        <div>
                          <div className="font-semibold text-foreground flex items-center gap-1.5">
                            <Layers className="h-3.5 w-3.5 text-primary" />
                            {activeFamily.name}
                          </div>
                          <div className="text-[11px] text-muted-foreground mt-0.5">
                            {activeFamily.subtitle}
                          </div>
                        </div>
                      </div>

                      {/* PALETTE SWATCHES */}
                      <div className="space-y-1.5 p-2.5 rounded-lg bg-muted/40 border border-border/30">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-medium text-foreground">Color Palette</span>
                          <span className="font-mono text-muted-foreground">{activePaletteId}</span>
                        </div>
                        <div className="grid grid-cols-4 gap-2 pt-1">
                          <div className="flex flex-col items-center gap-1 text-[10px]">
                            <div
                              className="h-7 w-full rounded-md border border-white/20 shadow-xs"
                              style={{ backgroundColor: activePalette.primary }}
                            />
                            <span className="font-mono text-[9px] text-muted-foreground">Primary</span>
                          </div>
                          <div className="flex flex-col items-center gap-1 text-[10px]">
                            <div
                              className="h-7 w-full rounded-md border border-white/20 shadow-xs"
                              style={{ backgroundColor: activePalette.background }}
                            />
                            <span className="font-mono text-[9px] text-muted-foreground">Surface</span>
                          </div>
                          <div className="flex flex-col items-center gap-1 text-[10px]">
                            <div
                              className="h-7 w-full rounded-md border border-white/20 shadow-xs"
                              style={{ backgroundColor: activePalette.text }}
                            />
                            <span className="font-mono text-[9px] text-muted-foreground">Text</span>
                          </div>
                          <div className="flex flex-col items-center gap-1 text-[10px]">
                            <div
                              className="h-7 w-full rounded-md border border-white/20 shadow-xs"
                              style={{ backgroundColor: activePalette.border }}
                            />
                            <span className="font-mono text-[9px] text-muted-foreground">Border</span>
                          </div>
                        </div>
                      </div>

                      {/* TYPOGRAPHY */}
                      <div className="flex items-center justify-between p-2.5 rounded-lg bg-muted/40 border border-border/30">
                        <div className="flex items-center gap-2">
                          <Type className="h-3.5 w-3.5 text-primary" />
                          <div>
                            <div className="font-semibold text-foreground">
                              {activeTypography.displayFont} + {activeTypography.bodyFont}
                            </div>
                            <div className="text-[10px] text-muted-foreground font-mono">
                              Terminal / Code: {activeTypography.codeFont}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* DESIGN LOCKS STATUS */}
                      <div className="flex items-center justify-between text-[11px] pt-1 px-1">
                        <span className="text-muted-foreground">Design Locks:</span>
                        <div className="flex items-center gap-2">
                          <span className={cn("flex items-center gap-1 text-[10px] font-mono", designLocks.color ? "text-amber-400" : "text-muted-foreground")}>
                            {designLocks.color ? <Lock className="h-2.5 w-2.5" /> : <Unlock className="h-2.5 w-2.5" />} Color
                          </span>
                          <span className={cn("flex items-center gap-1 text-[10px] font-mono", designLocks.font ? "text-amber-400" : "text-muted-foreground")}>
                            {designLocks.font ? <Lock className="h-2.5 w-2.5" /> : <Unlock className="h-2.5 w-2.5" />} Font
                          </span>
                          <span className={cn("flex items-center gap-1 text-[10px] font-mono", designLocks.layout ? "text-amber-400" : "text-muted-foreground")}>
                            {designLocks.layout ? <Lock className="h-2.5 w-2.5" /> : <Unlock className="h-2.5 w-2.5" />} Layout
                          </span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* PILLAR 2: INFORMATION ARCHITECTURE */}
                <Card className="border-border/70 bg-card/80 backdrop-blur-sm shadow-2xs">
                  <CardContent className="p-4 sm:p-5 space-y-3.5">
                    <div className="flex items-center justify-between border-b border-border/40 pb-2.5">
                      <div className="flex items-center gap-2">
                        <Layout className="h-4 w-4 text-emerald-400" />
                        <h3 className="text-sm font-bold text-foreground">
                          Information Architecture (6 Sections)
                        </h3>
                      </div>
                      <Badge variant="secondary" className="text-[10px] font-mono">
                        {parsedSkillsList.length} Skills • {activeProjectsList.length} Projects
                      </Badge>
                    </div>

                    <div className="space-y-2 text-xs">
                      {/* SECTION 1: HERO */}
                      <div className="flex items-center justify-between p-2 rounded-lg bg-muted/40 border border-border/30">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                          <span className="font-semibold text-foreground">1. Hero Header & Bio</span>
                        </div>
                        <span className="text-[11px] text-muted-foreground truncate max-w-[140px]">
                          {form.fullName || "Name pending"}
                        </span>
                      </div>

                      {/* SECTION 2: SKILLS */}
                      <div className="flex items-center justify-between p-2 rounded-lg bg-muted/40 border border-border/30">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                          <span className="font-semibold text-foreground">2. Technical Skills Cloud</span>
                        </div>
                        <span className="text-[11px] text-muted-foreground">
                          {parsedSkillsList.length} Technologies
                        </span>
                      </div>

                      {/* SECTION 3: PROJECTS */}
                      <div className="flex items-center justify-between p-2 rounded-lg bg-muted/40 border border-border/30">
                        <div className="flex items-center gap-2">
                          {activeProjectsList.length > 0 ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                          ) : (
                            <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                          )}
                          <span className="font-semibold text-foreground">3. Featured Projects Showcase</span>
                        </div>
                        <span className="text-[11px] text-muted-foreground">
                          {activeProjectsList.length} Showcased
                        </span>
                      </div>

                      {/* SECTION 4: EXPERIENCE */}
                      <div className="flex items-center justify-between p-2 rounded-lg bg-muted/40 border border-border/30">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                          <span className="font-semibold text-foreground">4. Professional Experience</span>
                        </div>
                        <span className="text-[11px] text-muted-foreground">
                          {form.experience ? "Configured" : "Auto-filled"}
                        </span>
                      </div>

                      {/* SECTION 5: EDUCATION */}
                      <div className="flex items-center justify-between p-2 rounded-lg bg-muted/40 border border-border/30">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                          <span className="font-semibold text-foreground">5. Education & Verification</span>
                        </div>
                        <span className="text-[11px] text-muted-foreground">
                          Credentials Ready
                        </span>
                      </div>

                      {/* SECTION 6: CONTACT */}
                      <div className="flex items-center justify-between p-2 rounded-lg bg-muted/40 border border-border/30">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                          <span className="font-semibold text-foreground">6. Direct Reach & Social Links</span>
                        </div>
                        <span className="text-[11px] text-muted-foreground">
                          Socials Connected
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* PILLAR 3: CODEBASE MANIFEST */}
                <Card className="border-border/70 bg-card/80 backdrop-blur-sm shadow-2xs">
                  <CardContent className="p-4 sm:p-5 space-y-3.5">
                    <div className="flex items-center justify-between border-b border-border/40 pb-2.5">
                      <div className="flex items-center gap-2">
                        <Code2 className="h-4 w-4 text-indigo-400" />
                        <h3 className="text-sm font-bold text-foreground">
                          Codebase Manifest & Bundler
                        </h3>
                      </div>
                      <Badge variant="outline" className="text-[10px] font-mono">
                        4 Files • Zero Dependencies
                      </Badge>
                    </div>

                    <div className="space-y-2 text-xs font-mono">
                      <div className="flex items-center justify-between p-2 rounded-lg bg-muted/40 border border-border/30">
                        <span className="text-indigo-400 flex items-center gap-1.5">
                          <FileCode className="h-3.5 w-3.5" /> index.html
                        </span>
                        <span className="text-[11px] text-muted-foreground font-sans">
                          Semantic HTML5, ARIA, SEO
                        </span>
                      </div>
                      <div className="flex items-center justify-between p-2 rounded-lg bg-muted/40 border border-border/30">
                        <span className="text-emerald-400 flex items-center gap-1.5">
                          <Palette className="h-3.5 w-3.5" /> css/style.css
                        </span>
                        <span className="text-[11px] text-muted-foreground font-sans">
                          Tokens, responsive grid, theme
                        </span>
                      </div>
                      <div className="flex items-center justify-between p-2 rounded-lg bg-muted/40 border border-border/30">
                        <span className="text-amber-400 flex items-center gap-1.5">
                          <Terminal className="h-3.5 w-3.5" /> js/script.js
                        </span>
                        <span className="text-[11px] text-muted-foreground font-sans">
                          Interactions, mobile drawer
                        </span>
                      </div>
                      <div className="flex items-center justify-between p-2 rounded-lg bg-muted/40 border border-border/30">
                        <span className="text-sky-400 flex items-center gap-1.5">
                          <FileText className="h-3.5 w-3.5" /> README.md
                        </span>
                        <span className="text-[11px] text-muted-foreground font-sans">
                          Deployment instructions & docs
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setTab("ide")}
                        className="text-xs h-8 gap-1.5 flex-1 cursor-pointer"
                      >
                        <Terminal className="h-3.5 w-3.5 text-indigo-400" /> Open Code Studio
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={handleExportZip}
                        className="text-xs h-8 gap-1.5 flex-1 cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5" /> Download ZIP
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {/* PILLAR 4: DEPLOYMENT ROADMAP */}
                <Card className="border-border/70 bg-card/80 backdrop-blur-sm shadow-2xs">
                  <CardContent className="p-4 sm:p-5 space-y-3.5">
                    <div className="flex items-center justify-between border-b border-border/40 pb-2.5">
                      <div className="flex items-center gap-2">
                        <Rocket className="h-4 w-4 text-purple-400" />
                        <h3 className="text-sm font-bold text-foreground">
                          Deployment & Distribution
                        </h3>
                      </div>
                      <Badge variant="secondary" className="text-[10px] font-mono">
                        Global CDN Ready
                      </Badge>
                    </div>

                    <div className="space-y-2.5 text-xs">
                      <div className="p-3 rounded-lg bg-primary/5 border border-primary/20 space-y-1.5">
                        <div className="font-semibold text-foreground flex items-center gap-1.5">
                          <Globe className="h-3.5 w-3.5 text-primary" />
                          Learnify AI Live Subpath
                        </div>
                        <p className="text-[11px] text-muted-foreground font-mono truncate">
                          https://www.learnifyai.in/p/
                          {form.fullName
                            ? form.fullName
                                .toLowerCase()
                                .replace(/\s+/g, "-")
                                .replace(/[^a-z0-9-]/g, "")
                            : "developer"}
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        <div className="p-2.5 rounded-lg bg-muted/40 border border-border/30">
                          <div className="font-medium text-foreground">GitHub Pages</div>
                          <div className="text-[10px] text-muted-foreground">
                            Static commit ready
                          </div>
                        </div>
                        <div className="p-2.5 rounded-lg bg-muted/40 border border-border/30">
                          <div className="font-medium text-foreground">Vercel / Netlify</div>
                          <div className="text-[10px] text-muted-foreground">
                            1-Click drag & drop
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="pt-1">
                      <Button
                        size="sm"
                        onClick={handlePublish}
                        className="w-full text-xs h-8 gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground font-medium cursor-pointer"
                      >
                        <Send className="h-3.5 w-3.5" /> {published ? "Update Live Portfolio" : "Publish to Learnify AI Live"}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </motion.div>
          ) : (
            /* VIEW: MARKDOWN SPECIFICATION */
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18 }}
              className="space-y-4"
            >
              <div className="border rounded-xl p-6 bg-card prose prose-sm dark:prose-invert max-w-none shadow-2xs">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{effectivePlan}</ReactMarkdown>
              </div>
            </motion.div>
          )}
        </TabsContent>

        <TabsContent value="live" className="pt-2">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-card border rounded-xl p-3 px-4 shadow-2xs">
              <div className="flex items-center gap-2.5">
                <Globe className="h-4 w-4 text-primary" />
                <div>
                  <div className="text-xs font-semibold text-foreground">
                    Canonical Live Preview
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    Unified preview compiled with your active details, skills, and projects
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setTab("plan")}
                  className="h-8 text-xs gap-1.5"
                >
                  <FolderOpen className="h-3.5 w-3.5 text-amber-500" /> Plan
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setTab("ide")}
                  className="h-8 text-xs gap-1.5"
                >
                  <Code2 className="h-3.5 w-3.5 text-primary" /> Code Studio (IDE)
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleExportZip}
                  className="h-8 text-xs gap-1.5"
                >
                  <Download className="h-3.5 w-3.5" /> Download ZIP
                </Button>
                <Button
                  size="sm"
                  onClick={handlePublish}
                  className="h-8 text-xs gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground font-medium"
                >
                  <Send className="h-3.5 w-3.5" /> {published ? "Update Live URL" : "Publish Portfolio"}
                </Button>
              </div>
            </div>

            <PortfolioLivePreview
              compiledSrcDoc={canonicalSrcDoc}
              portfolioData={form}
              mode="standalone"
              onRunRebuild={() => {
                toast.success("Live preview synced with current portfolio details");
              }}
              onOpenPublished={handlePublish}
            />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );

  if (embedded) return mainContent;
  return <AppShell>{mainContent}</AppShell>;
}
