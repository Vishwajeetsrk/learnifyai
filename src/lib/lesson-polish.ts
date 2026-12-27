/**
 * Smart Visual Lesson Presentation & UI/UX Course Polisher
 * Transforms flat plain-text course overviews and lesson notes into structured,
 * infographic-rich, icon-ready Markdown + custom blocks (zero decorative emojis).
 */

export function polishLessonPresentation(
  rawContent: string,
  lessonTitle?: string,
  courseTitle?: string,
): string {
  const input = (rawContent || "").trim();
  if (!input) {
    return buildStarterUiUxOverview(lessonTitle, courseTitle);
  }

  // Unescape accidental markdown underscores in external URLs (e.g. ...uUedy\_Q -> ...uUedy_Q)
  const sanitizedInput = input.replace(/https?:\/\/[^\s)]+/g, (url) =>
    url.replace(/\\_/g, "_"),
  );

  // Avoid double-wrapping if already enriched with custom infographic/metrics blocks
  if (sanitizedInput.includes(":::infographic") && sanitizedInput.includes(":::metrics")) {
    return sanitizedInput;
  }

  const lower = `${sanitizedInput} ${lessonTitle || ""} ${courseTitle || ""}`.toLowerCase();
  const isUiUxOverview =
    (lower.includes("designing user interfaces") || lower.includes("ui/ux")) &&
    (lower.includes("course overview") ||
      lower.includes("module 1") ||
      lower.includes("how to make the most"));

  if (isUiUxOverview) {
    return buildEnrichedUiUxOverview(sanitizedInput);
  }

  // Design Thinking / Herbert Simon lesson enrichment
  if (lower.includes("design thinking") || lower.includes("herbert simon")) {
    return buildEnrichedDesignThinking(sanitizedInput, lessonTitle);
  }

  // Generic smart polish for any course lesson
  const lines = sanitizedInput.split(/\r?\n/);
  const out: string[] = [];
  let addedIntro = false;

  if (lessonTitle && !sanitizedInput.startsWith("#")) {
    out.push(`# ${lessonTitle.replace(/^\d+\.\s*/, "")}`);
    out.push("");
    out.push(
      `:::metrics\nFocus | Concept Walkthrough & Practice\nFormat | Interactive Study Guide\nLevel | Self-Paced Mastery\nAction | Editable in Creator Studio\n:::`,
    );
    out.push("");
    addedIntro = true;
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) {
      out.push("");
      continue;
    }

    // Turn standalone bold lines into clean H2 section headings
    if (/^\*\*[^*]{3,80}\*\*$/.test(line) && !addedIntro && i === 0) {
      out.push(`# ${line.replace(/\*\*/g, "").trim()}`);
      addedIntro = true;
      continue;
    }
    if (/^\*\*[^*]{3,80}\*\*$/.test(line)) {
      out.push(`## ${line.replace(/\*\*/g, "").trim()}`);
      continue;
    }

    // Elevate "Module X:" lines to crisp H3 headers
    if (/^module\s*\d+\s*:/i.test(line)) {
      out.push(`### ${line}`);
      continue;
    }

    out.push(lines[i]);
  }

  if (!sanitizedInput.includes("> [!TIP]") && !sanitizedInput.includes(":::quiz")) {
    out.push("");
    out.push(
      `> [!TIP]\n> **Key Takeaway:** Review each visual summary above, experiment inside the interactive cards, and verify your mastery before moving to the next lesson.`,
    );
  }

  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

function buildStarterUiUxOverview(lessonTitle?: string, courseTitle?: string): string {
  return buildEnrichedUiUxOverview(
    lessonTitle ? `Lesson focus: ${lessonTitle} (${courseTitle || "Curriculum"})` : "",
  );
}

function buildEnrichedDesignThinking(originalText: string, lessonTitle?: string): string {
  const cleanTitle = (lessonTitle || "Design Thinking Framework").replace(/^\d+\.\s*/, "");
  return `# ${cleanTitle}

:::metrics
Origin | Herbert A. Simon (1969)
Approach | Human-Centered Problem Solving
Stages | 5 Iterative Phases
Outcome | User-Validated Prototypes
:::

> [!NOTE]
> **"Design is concerned with how things ought to be." — Herbert A. Simon**
> Nobel laureate Herbert Simon framed design as transforming existing situations into preferred ones — the intellectual foundation of modern UX engineering.

## 5-Stage Design Thinking Workflow

:::infographic
Empathize | Research Real Users | Conduct interviews, observe user friction, and build empathy maps without assumptions. | Stage 01
Define | Frame the Core Problem | Synthesize findings into an actionable Point-of-View (POV) problem statement. | Stage 02
Ideate | Explore Multiple Angles | Sketch wireframes, Crazy-8 concepts, and divergent flows before locking UI pixels. | Stage 03
Prototype | Build Fast Testable Screens | Turn sketches into interactive Figma wireframes or clickable low-fidelity flows. | Stage 04
Test | Validate with Real Feedback | Run usability sessions, inspect drop-offs, and iterate back into earlier stages. | Stage 05
:::

## Detailed Lesson Notes

${originalText}`.trim();
}

function buildEnrichedUiUxOverview(originalText: string): string {
  const hasModule1 = /module\s*1/i.test(originalText);
  const hasObjectives = /course objectives/i.test(originalText);

  return `# Welcome to Designing User Interfaces & Experiences (UI & UX)

Start with strong visual foundations and build real, interactive prototypes step by step — **no prior coding or design degree required**.

:::metrics
Duration | 4 Weeks (2–3 hrs/week)
Difficulty | Beginner Friendly
Core Software | Free Figma & FigJam
Certification | Verified QR Credential
:::

## Course Overview & Learning Path

In this course, you will master the fundamentals of **UI (User Interface)** and **UX (User Experience)** design — from User-Centered Design (UCD), typography, color theory, and visual hierarchy to responsive layouts, Progressive Web Apps (PWAs), and hands-on prototyping in **Figma**.

:::compare
**Well-Designed Interface (UI/UX)** | **Poorly Designed Interface**
- Clear visual hierarchy & generous spacing | - Cluttered elements with competing buttons
- Accessible typography & 4.5:1 color contrast | - Tiny unreadable fonts & jarring colors
- Mobile-first responsive adaptation | - Broken mobile overflow & horizontal scroll
- Fast feedback states & intuitive navigation | - Confusing dead-ends with zero feedback
:::

## Course Objectives (What You Will Master)

<ul data-list-style="check">
<li><strong>Evaluate Interface Quality:</strong> Differentiate between well-designed and poorly designed user interfaces using proven UX heuristics.</li>
<li><strong>Apply Visual Design Principles:</strong> Use alignment, hierarchy, contrast, repetition, proximity, balance, and whitespace effectively.</li>
<li><strong>Implement Modern Web Methodologies:</strong> Build mobile-first responsive layouts, Single Page Applications (SPAs), and Progressive Web Apps (PWAs).</li>
<li><strong>Prototype with Figma:</strong> Design interactive components, Auto Layout systems, grids, and clickable flows inside Figma.</li>
<li><strong>Ship an End-to-End Project:</strong> Combine Figma prototyping with Thunkable no-code interactions for your capstone UI/UX project.</li>
</ul>

## 4-Week Course Roadmap Infographic

:::infographic
Module 1 | Designing Intuitive Front Ends & Mockup Principles | Master User-Centered Design (UCD), Design Thinking, alignment, hierarchy, contrast, repetition, proximity, typography, and color theory. | Week 1
Module 2 | Modern Web Design Methodologies & PWAs | Explore Responsive Web Design, Media Queries, Mobile-First thinking, Service Workers, Single Page Apps (SPAs), and cross-device testing. | Week 2
Module 3 | UI Architecture & Design Systems in Figma | Learn FigJam, frames, components, Auto Layout, Smart Animate, Boolean ops, styles, libraries, cards, and 12-column grids. | Week 3
Module 4 | Capstone Project, Thunkable & Certification | Design a complete interactive prototype in Figma, wire real interactions with Thunkable, pass the final exam, and earn your certificate. | Week 4
:::

## Tools & Platforms Covered

:::tools
Figma | Free Plan Included | Interactive frames, Auto Layout, components & clickable prototypes
FigJam | Real-Time Whiteboard | User flows, empathy maps, wireframes & brainstorming
PWA & Web Standards | Modern Web | Responsive media queries, offline service workers & SPAs
Thunkable | No-Code Builder | Convert UI screens into interactive mobile prototypes
:::

## Prerequisites & Weekly Study Rhythm

<ul data-list-style="arrow">
<li><strong>Prerequisites:</strong> Basic computer literacy only — no prior degree, programming, or design experience required.</li>
<li><strong>Weekly Pace:</strong> Dedicate <strong>2–3 hours per week</strong> to complete all 4 modules smoothly within 4 weeks.</li>
<li><strong>How to Succeed:</strong> Watch the walkthroughs, practice every Figma lab hands-on, and complete each module checkpoint quiz.</li>
</ul>

> [!TIP]
> **100% Free Tools:** Every activity in this curriculum uses the **free tier of Figma** — you do not need to purchase any paid license to complete labs or earn your verified Learnify AI certificate.

${!hasModule1 && !hasObjectives && originalText ? `## Instructor Notes\n\n${originalText}` : ""}`.trim();
}
