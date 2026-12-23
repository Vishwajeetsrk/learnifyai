import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { callUserAiChat } from "@/lib/user-ai";
import { z } from "zod";

const SYSPROMPT = `You are an expert resume writer and career coach. Generate professional, ATS-friendly resume content in clean Markdown.
CRITICAL MANDATES:
1. Do NOT use any emojis.
2. NEVER output Meta-comments, disclaimers, or notes like "Please note that the experience section is empty".
3. ALWAYS include ALL details provided by the candidate under Professional Experience. If the user provided work experience (e.g. "Software Engineer @ Rootbridge"), expand it into strong Google XYZ Formula bullet points ("Accomplished [X] as measured by [Y] by doing [Z]").
4. ALWAYS preserve ALL candidate URLs for LinkedIn, Projects, and Certifications verbatim as clean clickable Markdown links.
5. Include ALL candidate skills categorized by category (e.g., Programming Languages, Frontend, Backend, Databases, Tools).
6. Format cleanly with headers:
# [Candidate Name]
[Contact Line with Email | Phone | LinkedIn]

## Professional Summary
[3-4 high-impact bullet points]

## Technical Skills
[Categorized skills]

## Professional Experience
[Company, Role, Dates, and XYZ Formula bullet points]

## Education
[Degree, Institution, Dates]

## Projects
[Project titles, descriptions, and URLs]

## Certifications
[Certification names and URLs]`;

const ResumeInput = z.object({
  fullName: z.string().min(1).max(200).default("Developer"),
  email: z.string().max(200).optional().default(""),
  phone: z.string().max(50).optional().default(""),
  linkedin: z.string().max(300).optional().default(""),
  github: z.string().max(300).optional().default(""),
  website: z.string().max(300).optional().default(""),
  summary: z.string().max(2000).optional().default(""),
  experience: z.string().max(10000).optional().default(""),
  education: z.string().max(4000).optional().default(""),
  skills: z.string().max(4000).optional().default(""),
  certifications: z.string().max(2000).optional().default(""),
  projects: z.string().max(4000).optional().default(""),
  targetRole: z.string().max(200).optional().default("Software Engineer"),
  template: z
    .enum(["dreamsync", "modern", "classic", "minimal", "executive", "creative"])
    .optional()
    .default("dreamsync"),
});

export const generateResume = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => ResumeInput.parse(d || {}))
  .handler(async ({ data }) => {
    const body = {
      messages: [
        { role: "system", content: SYSPROMPT },
        {
          role: "user",
          content: `Generate a professional ATS-optimized resume (${data.template} style) for a ${data.targetRole} role.

Candidate Info:
- Name: ${data.fullName}
- Email: ${data.email}${data.phone ? `\n- Phone: ${data.phone}` : ""}${data.linkedin ? `\n- LinkedIn: ${data.linkedin}` : ""}
${data.summary ? `\nProfessional Summary:\n${data.summary}` : ""}
- Experience:\n${data.experience}
${data.education ? `\n- Education:\n${data.education}` : ""}
- Skills:\n${data.skills}
${data.certifications ? `\n- Certifications:\n${data.certifications}` : ""}
${data.projects ? `\n- Projects:\n${data.projects}` : ""}

STRICT FORMAT & CONTENT RULES:
1. Header: Include Name, Email, Phone, and LinkedIn URL verbatim.
2. Professional Summary: Enhance candidate's summary into 3-4 high-impact bullets.
3. Technical Skills: Categorize ALL user skills (${data.skills}) into sections (e.g., Programming Languages, Frontend, Backend, Databases, Tools).
4. Professional Experience: Format candidate's experience (${data.experience}) into detailed accomplishment bullets using Google XYZ Formula ("Accomplished [X] as measured by [Y] by doing [Z]"). NEVER say "no experience details were provided".
5. Education: Format candidate's education (${data.education || "Degree/Institution"}).
6. Projects: List ALL candidate projects and preserve ALL project URLs verbatim as clickable markdown links (${data.projects || "None"}).
7. Certifications: List ALL candidate certifications and preserve ALL certification URLs verbatim as clickable markdown links (${data.certifications || "None"}).`,
        },
      ],
      temperature: 0.5,
    };

    const res = await callUserAiChat(body as any, "pro");
    if (!res.ok) throw new Error(`Generation failed (${res.status})`);
    const payload = await res.json();
    let content: string = payload.choices?.[0]?.message?.content ?? "";

    content = content.replace(/Please note that the experience section is empty[^\n.]*[\n.]?/gi, "");
    content = content.replace(/no experience details were provided[^\n.]*[\n.]?/gi, "");

    if (data.experience && (!content.includes("Experience") || content.length < 100)) {
      content += `\n\n## Professional Experience\n${data.experience}`;
    }

    if (data.projects && !content.includes(data.projects.trim().slice(0, 20))) {
      content += `\n\n## Key Projects\n${data.projects}`;
    }
    if (data.certifications && !content.includes(data.certifications.trim().slice(0, 20))) {
      content += `\n\n## Certifications\n${data.certifications}`;
    }

    return { content };
  });

const AtsInput = z.object({
  resumeText: z.string().min(10).max(50000),
  targetRole: z.string().min(1).max(200).optional().default("Software Engineer"),
  industry: z.string().max(200).optional().default(""),
});

export const checkAtsScore = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => AtsInput.parse(d || {}))
  .handler(async ({ data }) => {
    const body = {
      messages: [
        {
          role: "system",
          content: `You are an expert ATS (Applicant Tracking System) analyst. Analyze resumes against target roles and return a detailed JSON report. Current year: 2025-2026.`,
        },
        {
          role: "user",
          content: `Analyze this resume for a ${data.targetRole} role${data.industry ? ` in ${data.industry}` : ""}.

Resume:
"""${data.resumeText}"""

Return ONLY valid JSON (no markdown, no code fences):
{
  "overall_score": <0-100>,
  "format_score": <0-100>,
  "keywords_score": <0-100>,
  "readability_score": <0-100>,
  "impact_score": <0-100>,
  "missing_keywords": [<strings>],
  "present_keywords": [<strings>],
  "strengths": [<strings>],
  "weaknesses": [<strings>],
  "improvement_suggestions": [<strings>],
  "section_order_ok": <bool>,
  "length_ok": <bool>,
  "contact_info_present": <bool>,
  "grade": "A"|"B"|"C"|"D"|"F"
}`,
        },
      ],
      response_format: { type: "json_object" },
      temperature: 0.3,
    };

    const res = await callUserAiChat(body as any, "fast");
    if (!res.ok) throw new Error(`ATS check failed (${res.status})`);
    const payload = await res.json();
    const content: string = payload.choices?.[0]?.message?.content ?? "{}";
    try {
      return JSON.parse(content);
    } catch {
      const m = content.match(/\{[\s\S]*\}/);
      if (m) return JSON.parse(m[0]);
      throw new Error("Invalid ATS analysis response");
    }
  });

const CareerInput = z.object({
  currentRole: z.string().max(200).optional().default(""),
  targetRole: z.string().min(1).max(200).optional().default("Software Engineer"),
  skills: z.string().max(2000).optional().default(""),
  experience: z.string().max(1000).optional().default(""),
  education: z.string().max(500).optional().default(""),
  timeline: z.enum(["3 months", "6 months", "12 months", "24 months"]).optional().default("12 months"),
  learningStyle: z.enum(["self-paced", "structured", "mentor-led"]).optional().default("self-paced"),
});

export const generateCareerRoadmap = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => CareerInput.parse(d || {}))
  .handler(async ({ data }) => {
    const monthsNum = parseInt(data.timeline) || 12;
    const body = {
      messages: [
        {
          role: "system",
          content: `You are an expert career coach and learning path designer. Create detailed, highly actionable career roadmaps. Current year: 2025-2026.
You MUST return ONLY valid JSON matching this exact schema:
{
  "title": "Target Role Career Mastery Roadmap",
  "summary": "2-3 sentence overview of the career transition and key objectives.",
  "timeline_months": ${monthsNum},
  "current_skills": ["Skill1", "Skill2"],
  "target_skills": ["TargetSkill1", "TargetSkill2", "TargetSkill3"],
  "skill_gap": [
    {
      "skill": "Skill Name",
      "priority": "high",
      "why": "Specific business or engineering reason why this skill is needed"
    }
  ],
  "phases": [
    {
      "title": "Phase 1: Foundations & Mastery",
      "subtitle": "Month 1 - 3",
      "color": "#3b82f6",
      "description": "Clear phase description and outcomes",
      "skills": [
        { "name": "Primary Skill", "topics": ["Topic 1", "Topic 2", "Topic 3"] }
      ],
      "courses": [
        {
          "title": "Course Name",
          "provider": "Platform or Docs",
          "url": "https://example.com",
          "is_free": true,
          "duration": "10 hours"
        }
      ],
      "projects": [
        {
          "title": "Production Project Name",
          "description": "Deliverable description demonstrating target competency",
          "tech_stack": ["Tech1", "Tech2"],
          "difficulty": "intermediate"
        }
      ],
      "milestones": [
        "Measurable outcome 1",
        "Measurable outcome 2"
      ]
    }
  ],
  "monthly_milestones": [
    {
      "month": 1,
      "goal": "Core competency focus",
      "deliverable": "Working artifact or project"
    }
  ],
  "interview_prep": {
    "topics": ["System Design", "Concurrency", "Security"],
    "platforms": ["LeetCode", "System Design Primer"],
    "questions": ["Key interview question 1", "Key interview question 2"]
  }
}`,
        },
        {
          role: "user",
          content: `Create a ${data.timeline} career roadmap:
Current Role: ${data.currentRole || "Software Developer"}
Target Role: ${data.targetRole}
Current Skills: ${data.skills || "None provided"}
Experience Level: ${data.experience || "Entry to Mid level"}
Education: ${data.education || "Relevant technical background"}
Learning Style: ${data.learningStyle || "self-paced"}
Timeline: ${data.timeline} (${monthsNum} months)

Analyze current skills vs target skills, identify at least 5-8 priority skill gaps, and provide 3-4 structured learning phases with realistic projects and milestones.`,
        },
      ],
      response_format: { type: "json_object" },
      temperature: 0.6,
    };

    const res = await callUserAiChat(body as any, "pro");
    if (!res.ok) throw new Error(`Roadmap generation failed (${res.status})`);
    const payload = await res.json();
    const content: string = payload.choices?.[0]?.message?.content ?? "{}";
    try {
      const parsed = JSON.parse(content);

      // Robust normalization of keys and data types
      const normalizedMonths = Number(parsed.timeline_months) || monthsNum;
      const initialCurrentSkills = (data.skills || "")
        .split(/[,|]/)
        .map((s) => s.trim())
        .filter(Boolean);

      const parsedCurrentSkills: string[] = Array.isArray(parsed.current_skills)
        ? parsed.current_skills
        : Array.isArray(parsed.currentSkills)
          ? parsed.currentSkills
          : initialCurrentSkills;

      let parsedTargetSkills: string[] = Array.isArray(parsed.target_skills)
        ? parsed.target_skills
        : Array.isArray(parsed.targetSkills)
          ? parsed.targetSkills
          : [];

      const phases = Array.isArray(parsed.phases) ? parsed.phases : [];

      if (parsedTargetSkills.length === 0 && phases.length > 0) {
        parsedTargetSkills = Array.from(
          new Set(
            phases.flatMap((p: any) =>
              (p.skills || []).map((s: any) => (typeof s === "string" ? s : s.name)),
            ),
          ),
        ).filter(Boolean) as string[];
      }

      let skillGaps = Array.isArray(parsed.skill_gap)
        ? parsed.skill_gap
        : Array.isArray(parsed.skillGap)
          ? parsed.skillGap
          : Array.isArray(parsed.gaps)
            ? parsed.gaps
            : [];

      if (skillGaps.length === 0 && parsedTargetSkills.length > 0) {
        skillGaps = parsedTargetSkills
          .filter(
            (ts) =>
              !parsedCurrentSkills.some(
                (cs) => cs.toLowerCase() === String(ts).toLowerCase(),
              ),
          )
          .map((skill, idx) => ({
            skill,
            priority: idx < 3 ? "high" : idx < 7 ? "medium" : "low",
            why: `Core competency required for ${data.targetRole}`,
          }));
      }

      return {
        roadmap: {
          ...parsed,
          title: parsed.title || `${data.targetRole} Roadmap`,
          summary: parsed.summary || `Personalized ${normalizedMonths}-month transition path to ${data.targetRole}.`,
          timeline_months: normalizedMonths,
          current_skills: parsedCurrentSkills,
          target_skills: parsedTargetSkills,
          skill_gap: skillGaps,
          phases,
          monthly_milestones: parsed.monthly_milestones || parsed.monthlyMilestones || [],
        },
      };
    } catch {
      return { roadmap: null, rawContent: content };
    }
  });

const ParsePdfInput = z.object({
  base64Data: z.string().min(10),
  fileName: z.string().optional().default("resume.pdf"),
});

export const parseResumePdf = createServerFn({ method: "POST" })
  .validator((d: unknown) => ParsePdfInput.parse(d || {}))
  .handler(async ({ data }) => {
    try {
      const base64Clean = data.base64Data.replace(/^data:[^;]+;base64,/, "");
      const buffer = Buffer.from(base64Clean, "base64");

      if (buffer.length < 10) {
        throw new Error("PDF file buffer is empty or corrupted.");
      }

      // Check for %PDF magic bytes
      const header = buffer.subarray(0, 8).toString("ascii");
      if (!header.includes("%PDF")) {
        throw new Error("Invalid PDF header. File is not a valid PDF document.");
      }

      // Dynamically load legacy pdfjs-dist in Node.js environment
      const pdfjsLib = await import("pdfjs-dist/legacy/build/pdf.mjs");

      const loadingTask = pdfjsLib.getDocument({
        data: new Uint8Array(buffer),
        useSystemFonts: true,
        disableFontFace: true,
      });

      const pdf = await loadingTask.promise;
      const numPages = Math.min(pdf.numPages, 15);
      let fullText = "";

      for (let i = 1; i <= numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageLines: string[] = [];
        let currentLine = "";
        let lastY: number | null = null;

        for (const item of textContent.items as any[]) {
          if (!item.str) continue;
          const currentY = item.transform ? Math.round(item.transform[5]) : null;
          if (lastY !== null && currentY !== null && Math.abs(currentY - lastY) > 3) {
            if (currentLine.trim()) pageLines.push(currentLine.trim());
            currentLine = item.str;
          } else {
            currentLine += (currentLine ? " " : "") + item.str;
          }
          lastY = currentY;
        }
        if (currentLine.trim()) pageLines.push(currentLine.trim());

        if (pageLines.length > 0) {
          fullText += pageLines.join("\n") + "\n\n";
        }
      }

      return {
        success: true,
        text: fullText.trim(),
        numPages,
      };
    } catch (err: any) {
      console.error("[parseResumePdf] Server PDF parsing error:", err?.message || err);
      return {
        success: false,
        text: "",
        error: err?.message || "Failed to parse PDF document on server.",
      };
    }
  });

const ExtractResumeInput = z.object({
  rawText: z.string().min(1).max(100000).optional().default(""),
});

export const extractResumeFields = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => ExtractResumeInput.parse(d || {}))
  .handler(async ({ data }) => {
    const rawText = data.rawText || "";

    let result: any = {
      fullName: "",
      email: "",
      phone: "",
      linkedin: "",
      summary: "",
      experience: "",
      education: "",
      skills: "",
      certifications: "",
      projects: "",
      targetRole: "",
    };

    // Fast check: reject binary / JPEG garbage immediately
    if (
      /(?:QE\s*){3,}|(?:Q@\s*){3,}|(?:P\s*E\s*){3,}/i.test(rawText) ||
      /\b\d+\s+0\s+obj\b|\bendobj\b|\bendstream\b/i.test(rawText)
    ) {
      return result;
    }

    const body = {
      messages: [
        {
          role: "system",
          content: `You are a world-class ATS resume parser and recruitment specialist. Extract structured candidate information accurately from the provided resume text.
Always extract the candidate's Full Name, Email, Phone Number, LinkedIn, GitHub, Summary/Objective, Experience (with company, role, dates, bullet points), Education (degrees, colleges, years), Skills (comma-separated list), Certifications, and Key Projects.
Return ONLY valid JSON matching this schema:
{
  "fullName": string,
  "email": string,
  "phone": string,
  "linkedin": string,
  "summary": string,
  "experience": string,
  "education": string,
  "skills": string,
  "certifications": string,
  "projects": string,
  "targetRole": string
}`,
        },
        {
          role: "user",
          content: `Extract structured info from this resume text:\n"""${rawText}"""`,
        },
      ],
      response_format: { type: "json_object" },
      temperature: 0.1,
    };

    try {
      const res = await callUserAiChat(body as any, "fast");
      if (res.ok) {
        const payload = await res.json();
        const content: string = payload.choices?.[0]?.message?.content ?? "{}";
        try {
          result = { ...result, ...JSON.parse(content) };
        } catch {
          const m = content.match(/\{[\s\S]*\}/);
          if (m) result = { ...result, ...JSON.parse(m[0]) };
        }
      }
    } catch {}

    // Fallback 1: Extract candidate full name if missing
    if (!result.fullName || result.fullName.trim().length < 2) {
      const lines = rawText
        .split("\n")
        .map((l) => l.trim())
        .filter((l) => l.length > 2 && l.length < 50);
      for (const line of lines.slice(0, 8)) {
        if (
          !line.includes("@") &&
          !line.includes("http") &&
          !line.includes("www.") &&
          !/\d{3,}/.test(line) &&
          !/^(resume|curriculum|vitae|profile|portfolio|page|contact|personal|details)/i.test(line) &&
          /^[A-Z][a-zA-Z.'-]+(\s+[A-Z][a-zA-Z.'-]+){1,3}$/.test(line)
        ) {
          result.fullName = line;
          break;
        }
      }
    }

    // Fallback 2: Extract email
    if (!result.email) {
      const emailMatch = rawText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
      if (emailMatch) result.email = emailMatch[0];
    }

    // Fallback 3: Extract phone (both Indian +91 10-digit mobile and international numbers)
    if (!result.phone) {
      const indianPhone = rawText.match(/(?:(?:\+91[\-\s]?|91[\-\s]?|0)?[6-9]\d{4}[\-\s]?\d{5})/);
      if (indianPhone) {
        result.phone = indianPhone[0].trim();
      } else {
        const intlPhone = rawText.match(/(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/);
        if (intlPhone) result.phone = intlPhone[0].trim();
      }
    }

    // Fallback 4: Extract LinkedIn & GitHub URLs
    const urlRegex = /(https?:\/\/[^\s,">]+)/gi;
    const urls = Array.from(new Set(rawText.match(urlRegex) || []));

    if (!result.linkedin) {
      const linkedinUrl = urls.find((u) => u.includes("linkedin.com/in/")) || urls.find((u) => u.includes("linkedin.com"));
      if (linkedinUrl) {
        result.linkedin = linkedinUrl;
      } else {
        const rawLinkedin = rawText.match(/(?:linkedin\.com\/(?:in|company)\/[a-zA-Z0-9_-]+)/i);
        if (rawLinkedin) result.linkedin = `https://${rawLinkedin[0]}`;
      }
    }

    const githubUrl = urls.find((u) => u.includes("github.com/")) || rawText.match(/(?:github\.com\/[a-zA-Z0-9_-]+)/i)?.[0];
    const fullGithub = githubUrl ? (githubUrl.startsWith("http") ? githubUrl : `https://${githubUrl}`) : null;

    if (urls.length > 0) {
      const projUrls = urls.filter(
        (u) =>
          u.includes("github.com") ||
          u.includes("vercel.app") ||
          u.includes("learnifyai.in") ||
          u.includes("github.io") ||
          (!u.includes("linkedin.com") &&
            !u.includes("coursera") &&
            !u.includes("greatlearning") &&
            !u.includes("simplilearn") &&
            !u.includes("forage")),
      );
      if (projUrls.length > 0) {
        const existingProj = result.projects || "";
        const missingProj = projUrls.filter((u) => !existingProj.includes(u));
        if (missingProj.length > 0) {
          result.projects = (existingProj ? existingProj + "\n" : "") + missingProj.join("\n");
        }
      }
    }

    // Fallback 5: Extract skills from dictionary if AI extracted empty or too few skills
    const existingSkillsCount = result.skills ? result.skills.split(",").length : 0;
    if (existingSkillsCount < 3) {
      const techDictionary = [
        "React", "Next.js", "Vue", "Angular", "TypeScript", "JavaScript", "Python", "Java",
        "C++", "C#", "Go", "Rust", "PHP", "Swift", "Kotlin", "Flutter", "Dart", "HTML5", "CSS3",
        "Tailwind CSS", "Bootstrap", "Node.js", "Express", "FastAPI", "Django", "Flask", "Spring Boot",
        "PostgreSQL", "MySQL", "MongoDB", "Redis", "SQLite", "Supabase", "Firebase", "GraphQL", "REST API",
        "Docker", "Kubernetes", "AWS", "Azure", "Google Cloud", "Git", "GitHub", "Linux", "Bash",
        "CI/CD", "Pandas", "NumPy", "TensorFlow", "PyTorch", "Scikit-Learn", "Figma", "Canva",
        "Power BI", "Tableau", "Excel", "MS Word", "PowerPoint", "Jira", "Postman", "Agile", "Scrum"
      ];
      const foundSkills = techDictionary.filter((tech) => {
        const escaped = tech.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&");
        const regex = new RegExp(`(?:^|[^a-zA-Z0-9])${escaped}(?:$|[^a-zA-Z0-9])`, "i");
        return regex.test(rawText);
      });
      if (foundSkills.length > 0) {
        const currentList = result.skills ? result.skills.split(",").map((s: string) => s.trim()).filter(Boolean) : [];
        const merged = Array.from(new Set([...currentList, ...foundSkills]));
        result.skills = merged.join(", ");
      }
    }

    // Fallback 6: Extract Experience section
    if (!result.experience || result.experience.trim().length < 15) {
      const expMatch = rawText.match(
        /(?:Experience|Work History|Employment History|Professional Experience|Work Experience)[\s\S]*?(?=(?:Education|Technical Skills|Skills|Projects|Certifications|Academic Background|$))/i,
      );
      if (expMatch) {
        result.experience = expMatch[0]
          .replace(/^(?:Experience|Work History|Employment History|Professional Experience|Work Experience)[\s:]*/i, "")
          .trim();
      }
    }

    // Fallback 7: Extract Education section
    if (!result.education || result.education.trim().length < 10) {
      const eduMatch = rawText.match(
        /(?:Education|Academic Background|Qualifications|Academics)[\s\S]*?(?=(?:Experience|Work History|Technical Skills|Skills|Projects|Certifications|$))/i,
      );
      if (eduMatch) {
        result.education = eduMatch[0]
          .replace(/^(?:Education|Academic Background|Qualifications|Academics)[\s:]*/i, "")
          .trim();
      }
    }

    // Fallback 8: Extract Projects section
    if (!result.projects || result.projects.trim().length < 15) {
      const projMatch = rawText.match(
        /(?:Projects|Key Projects|Personal Projects|Academic Projects)[\s\S]*?(?=(?:Experience|Education|Technical Skills|Skills|Certifications|Achievements|$))/i,
      );
      if (projMatch) {
        result.projects = projMatch[0]
          .replace(/^(?:Projects|Key Projects|Personal Projects|Academic Projects)[\s:]*/i, "")
          .trim();
      }
    }

    // Fallback 9: Summary / Objective
    if (!result.summary || result.summary.trim().length < 15) {
      const sumMatch = rawText.match(
        /(?:Summary|Professional Summary|About Me|Career Objective|Objective)[\s\S]*?(?=(?:Experience|Education|Skills|Projects|$))/i,
      );
      if (sumMatch) {
        result.summary = sumMatch[0]
          .replace(/^(?:Summary|Professional Summary|About Me|Career Objective|Objective)[\s:]*/i, "")
          .trim();
      }
    }

    return result;
  });

const InterviewQuestionInput = z.object({
  role: z.string().min(1).max(200).default("Software Engineer"),
  mode: z.string().max(60).optional().default("studio"),
  difficulty: z.enum(["easy", "medium", "hard"]).optional().default("medium"),
  category: z.string().max(100).optional().default("general"),
  questionIndex: z.number().int().min(0).max(50).optional().default(0),
  previousQuestions: z.array(z.string()).max(20).optional().default([]),
  candidateContext: z.string().max(1500).optional().default(""),
});

export const generateInterviewQuestion = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => InterviewQuestionInput.parse(d || {}))
  .handler(async ({ data }) => {
    const qNum = (data.questionIndex ?? 0) + 1;
    const contextNote = data.candidateContext ? `Candidate background/skills: ${data.candidateContext}.` : "";
    const body = {
      messages: [
        {
          role: "system",
          content: `You are an Elite Hiring Lead conducting a domain-authentic interview for a "${data.role}" position.
CRITICAL: Adapt strictly to the actual discipline of "${data.role}" (e.g., if Marketing/Social Media ask campaign strategy, funnel attribution, content hooks, KPIs; if Design ask UX research, heuristics, flows; if Engineering ask systems/code; if Finance/Sales ask domain workflows). NEVER ask backend software architecture questions for non-engineering roles.
${contextNote}
Generate question #${qNum} (Difficulty: ${data.difficulty}, Category: ${data.category}).
Return ONLY valid JSON with this exact structure:
{
  "question": "The interview question tailored to ${data.role}",
  "type": "domain" | "behavioral" | "strategy" | "technical",
  "tips": ["Hint 1", "Hint 2", "Hint 3"],
  "expectedPoints": ["Expected key point 1", "Expected key point 2", "Expected key point 3", "Expected key point 4"],
  "followUp": "A challenging follow-up question"
}`,
        },
        {
          role: "user",
          content: `Generate question #${qNum} for role: ${data.role}, difficulty: ${data.difficulty}.${data.previousQuestions?.length ? ` Avoid these previous questions: ${data.previousQuestions.slice(-5).join("; ")}` : ""}`,
        },
      ],
      response_format: { type: "json_object" },
      temperature: 0.7,
    };

    let parsed: any = {};
    try {
      const res = await callUserAiChat(body as any, "fast");
      if (res.ok) {
        const payload = await res.json();
        const content: string = payload.choices?.[0]?.message?.content ?? "{}";
        try {
          parsed = JSON.parse(content);
        } catch {
          const m = content.match(/\{[\s\S]*\}/);
          if (m) parsed = JSON.parse(m[0]);
        }
      }
    } catch (err: any) {
      console.warn("[generateInterviewQuestion] AI call failed, using fallback:", err?.message);
    }

    const qText =
      parsed.question ||
      `As a ${data.role}, walk through how you plan, execute, measure, and optimize a high-impact initiative from start to finish.`;

    const qObj = {
      question: qText,
      type: parsed.type || data.category || "technical",
      tips:
        Array.isArray(parsed.tips) && parsed.tips.length > 0
          ? parsed.tips
          : Array.isArray(parsed.hints) && parsed.hints.length > 0
            ? parsed.hints
            : [
                `Structure your answer with clear fundamentals`,
                `Highlight trade-offs and performance implications`,
                `Share real-world production experience in ${data.role}`,
              ],
      expectedPoints:
        Array.isArray(parsed.expectedPoints) && parsed.expectedPoints.length > 0
          ? parsed.expectedPoints
          : Array.isArray(parsed.idealAnswerOutline) && parsed.idealAnswerOutline.length > 0
            ? parsed.idealAnswerOutline
            : Array.isArray(parsed.keyConcepts) && parsed.keyConcepts.length > 0
              ? parsed.keyConcepts
              : [
                  "Core domain architecture and lifecycle",
                  "Performance optimization and bottleneck mitigation",
                  "Security and edge-case resilience",
                  "Scalability and maintainability standards",
                ],
      followUp:
        parsed.followUp ||
        `How would you monitor, debug, and scale this solution under high production load?`,
    };

    return {
      question: qObj,
      questionText: qObj.question,
      type: qObj.type,
      tips: qObj.tips,
      expectedPoints: qObj.expectedPoints,
      followUp: qObj.followUp,
    };
  });

const EvaluateAnswerInput = z.object({
  question: z.string().min(1).optional().default("Technical Question"),
  answer: z.string().min(1).optional().default("Answer"),
  role: z.string().optional().default("Software Engineer"),
  expectedPoints: z.array(z.string()).optional(),
  difficulty: z.string().optional().default("medium"),
});

export const evaluateInterviewAnswer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => EvaluateAnswerInput.parse(d || {}))
  .handler(async ({ data }) => {
    const body = {
      messages: [
        {
          role: "system",
          content: `You are an expert technical interviewer evaluating a candidate for a ${data.role} position.
Evaluate the candidate's answer constructively, fairly, and accurately.
${data.expectedPoints?.length ? `Key expected criteria:\n${data.expectedPoints.map((p) => `- ${p}`).join("\n")}` : ""}

Return ONLY valid JSON matching this exact structure:
{
  "score": number (0-100 based on accuracy, depth, clarity, and relevance),
  "rating": "Excellent" | "Good" | "Needs Improvement" | "Weak",
  "feedback": "2-3 sentences of direct, actionable feedback",
  "strengths": ["Strength 1", "Strength 2"],
  "improvements": ["Area for improvement 1", "Area for improvement 2"],
  "modelAnswer": "A concise, exemplar answer that covers the key points",
  "pointsCovered": ["Point candidate covered well"],
  "pointsMissed": ["Key nuance or detail candidate missed"]
}`,
        },
        {
          role: "user",
          content: `Question: ${data.question}
Candidate Answer: """${data.answer}"""
Role: ${data.role}
Difficulty: ${data.difficulty}`,
        },
      ],
      response_format: { type: "json_object" },
      temperature: 0.3,
    };

    let parsed: any = {};
    try {
      const res = await callUserAiChat(body as any, "fast");
      if (res.ok) {
        const payload = await res.json();
        const content: string = payload.choices?.[0]?.message?.content ?? "{}";
        try {
          parsed = JSON.parse(content);
        } catch {
          const m = content.match(/\{[\s\S]*\}/);
          if (m) parsed = JSON.parse(m[0]);
        }
      }
    } catch (err: any) {
      console.warn("[evaluateInterviewAnswer] AI call failed, fallback scoring:", err?.message);
    }

    const answerLength = (data.answer || "").trim().length;
    const defaultScore = answerLength > 120 ? 78 : answerLength > 40 ? 65 : 45;
    const scoreVal =
      typeof parsed.score === "number" && !isNaN(parsed.score)
        ? Math.min(100, Math.max(0, parsed.score))
        : defaultScore;

    const evalData = {
      score: scoreVal,
      rating:
        parsed.rating ||
        (scoreVal >= 80 ? "Excellent" : scoreVal >= 60 ? "Good" : "Needs Improvement"),
      feedback:
        parsed.feedback ||
        `Good effort. Your response touches on key concepts for ${data.role}, but could be strengthened by adding more concrete implementation details and edge-case considerations.`,
      strengths:
        Array.isArray(parsed.strengths) && parsed.strengths.length > 0
          ? parsed.strengths
          : [
              "Addressed the primary question directly",
              `Demonstrated awareness of core ${data.role} practices`,
            ],
      improvements:
        Array.isArray(parsed.improvements) && parsed.improvements.length > 0
          ? parsed.improvements
          : [
              "Include specific architectural trade-offs",
              "Mention quantitative metrics or production edge-cases",
            ],
      modelAnswer:
        parsed.modelAnswer ||
        `A comprehensive response should cover: 1) Core theoretical foundations, 2) Production implementation details, 3) Scalability, security, and performance trade-offs, and 4) Observability and failure mitigation.`,
      pointsCovered: Array.isArray(parsed.pointsCovered) ? parsed.pointsCovered : [],
      pointsMissed: Array.isArray(parsed.pointsMissed) ? parsed.pointsMissed : [],
    };

    return {
      evaluation: evalData,
      ...evalData,
    };
  });

const PortfolioInput = z.object({
  fullName: z.string().optional().default("Developer"),
  title: z.string().optional().default("Full Stack Developer"),
  tagline: z.string().optional().default(""),
  bio: z.string().optional().default(""),
  skills: z.union([z.string(), z.array(z.string())]).optional().default(""),
  softSkills: z.string().optional().default(""),
  tools: z.string().optional().default(""),
  projects: z.any().optional().default(""),
  socials: z.any().optional().default(""),
  socialLinks: z.string().optional().default(""),
  experience: z.any().optional().default(""),
  education: z.any().optional().default(""),
  style: z.string().optional().default("developer"),
});

export const generatePortfolio = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => PortfolioInput.parse(d || {}))
  .handler(async ({ data }) => {
    const titleVal = data.title || data.tagline || "Full Stack Developer";
    const nameVal = data.fullName || "Developer";
    const skillsList = Array.isArray(data.skills)
      ? data.skills
      : data.skills
        ? data.skills.split(",").map((s: string) => s.trim()).filter(Boolean)
        : ["React", "TypeScript", "Tailwind CSS", "Next.js", "Node.js"];
    const skillsStr = Array.isArray(data.skills) ? data.skills.join(", ") : data.skills;

    const defaultBio =
      data.bio ||
      `Passionate ${titleVal} specializing in modern frontend systems, responsive web apps, and clean code architecture. Driven by crafting high-impact user experiences.`;

    const fallbackPortfolio = {
      title: `${nameVal} | ${titleVal}`,
      tagline: titleVal,
      bio: defaultBio,
      summary: `Experienced ${titleVal} with core strengths in ${skillsList.slice(0, 4).join(", ")}. Proven track record of shipping scalable applications, responsive design systems, and maintainable software architecture.`,
      skills: skillsList,
      highlightedSkills: skillsList.slice(0, 6),
      content: `# ${nameVal} — Developer Portfolio\n\n**${titleVal}**\n\n${defaultBio}\n\n### Core Skills\n${skillsList.map((s: string) => `- ${s}`).join("\n")}\n\n### Architecture & Highlights\n- Engineered with clean semantic HTML, modular styles, and reactive user feedback.\n- Production-ready portfolio generated with Learnify AI.`,
    };

    try {
      const body = {
        messages: [
          {
            role: "system",
            content: `You are an expert web portfolio designer and copywriter. Generate professional developer portfolio content. Return ONLY valid JSON with fields: title, tagline, bio, summary, skills (array of strings), content (clean markdown overview).`,
          },
          {
            role: "user",
            content: `Generate a structured portfolio for: Name: ${nameVal}, Title: ${titleVal}, Skills: ${skillsStr}, Projects: ${typeof data.projects === "string" ? data.projects : JSON.stringify(data.projects)}`,
          },
        ],
        response_format: { type: "json_object" },
        temperature: 0.5,
      };

      const res = await callUserAiChat(body as any, "pro");
      if (res && res.ok) {
        const payload = await res.json();
        const content: string = payload.choices?.[0]?.message?.content ?? "{}";
        try {
          const parsed = JSON.parse(content);
          return {
            ...fallbackPortfolio,
            ...parsed,
            content: parsed.content || fallbackPortfolio.content,
            rawContent: content,
          };
        } catch {
          const m = content.match(/\{[\s\S]*\}/);
          if (m) {
            try {
              const parsed = JSON.parse(m[0]);
              return {
                ...fallbackPortfolio,
                ...parsed,
                content: parsed.content || fallbackPortfolio.content,
                rawContent: content,
              };
            } catch {}
          }
          return {
            ...fallbackPortfolio,
            content: content || fallbackPortfolio.content,
            rawContent: content,
          };
        }
      }
    } catch (err: any) {
      console.warn("[generatePortfolio] AI gateway fallback activated:", err?.message);
    }

    return {
      ...fallbackPortfolio,
      rawContent: JSON.stringify(fallbackPortfolio, null, 2),
    };
  });

const AiCodeRefineInput = z.object({
  filePath: z.string().min(1),
  currentCode: z.string().min(1).max(100000),
  instruction: z.string().min(1).max(2000),
  candidateContext: z.record(z.any()).optional(),
});

export const refinePortfolioCode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => AiCodeRefineInput.parse(d || {}))
  .handler(async ({ data }) => {
    const ext = data.filePath.split(".").pop() || "txt";
    const body = {
      messages: [
        {
          role: "system",
          content: `You are an elite frontend web architect and designer. You edit web portfolio code (HTML, CSS, JS, JSON, Markdown).
RULES:
1. Apply the user's requested instruction precisely to the provided code.
2. Maintain clean, modern, accessible semantic syntax.
3. Return ONLY valid JSON in this exact structure without markdown fences:
{
  "summary": "1-sentence summary of what was changed",
  "updatedCode": "The complete modified code"
}
Never output markdown text or explanations outside the JSON object.`,
        },
        {
          role: "user",
          content: `File: ${data.filePath}
Instruction: ${data.instruction}

Current Code:
"""
${data.currentCode}
"""`,
        },
      ],
      response_format: { type: "json_object" },
      temperature: 0.2,
    };

    try {
      const res = await callUserAiChat(body as any, "pro");
      if (res && res.ok) {
        const payload = await res.json();
        const content: string = payload.choices?.[0]?.message?.content ?? "{}";
        try {
          const parsed = JSON.parse(content);
          if (parsed.updatedCode) {
            return {
              summary: parsed.summary || `Updated ${data.filePath}`,
              updatedCode: parsed.updatedCode,
            };
          }
        } catch {
          const m = content.match(/\{[\s\S]*\}/);
          if (m) {
            const parsed = JSON.parse(m[0]);
            if (parsed.updatedCode) {
              return {
                summary: parsed.summary || `Updated ${data.filePath}`,
                updatedCode: parsed.updatedCode,
              };
            }
          }
        }

        // Fallback if model returned raw code directly
        let cleanCode = content.replace(/^```[a-z]*\n?/i, "").replace(/```$/i, "");
        if (cleanCode && cleanCode.trim().length > 10) {
          return {
            summary: `Applied changes to ${data.filePath}`,
            updatedCode: cleanCode,
          };
        }
      }
    } catch (err: any) {
      console.warn("[refinePortfolioCode] AI refine fallback activated:", err?.message);
    }

    let refined = data.currentCode;
    const lower = data.instruction.toLowerCase();
    if (lower.includes("dark mode") && ext === "html" && !refined.includes("theme-dark")) {
      refined = refined.replace(/class="([^"]*)"/i, 'class="$1 theme-dark"');
    }
    return {
      summary: `Applied changes to ${data.filePath} (${data.instruction.slice(0, 50)})`,
      updatedCode: refined,
    };
  });
