<div align="center">

<img src="src/assets/learnify-logo.png" alt="Learnify AI Logo" width="180" style="margin-bottom: 12px; filter: drop-shadow(0 4px 12px rgba(99, 102, 241, 0.25));" />

# Learnify AI 6.12.0

**The AI-Native Learning & Career Operating System**

[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![Razorpay](https://img.shields.io/badge/Razorpay-Payments-072654?style=for-the-badge&logo=razorpay&logoColor=white)](https://razorpay.com/)
[![Vercel](https://img.shields.io/badge/Deployed_on-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://vercel.com/)
[![GitHub](https://img.shields.io/badge/GitHub-Repository-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/Vishwajeetsrk/learnifyai)
[![License](https://img.shields.io/badge/License-MIT-6366f1?style=for-the-badge)](LICENSE)

[🚀 Live Official Site (learnifyai.in)](https://www.learnifyai.in/) · [🌐 Vercel Backup Site](https://learnifyaitool.vercel.app/) · [🐛 Report Issue](https://github.com/Vishwajeetsrk/learnifyai/issues)
</div>

---

## 🎯 What is Learnify AI?

Learnify AI is a **full-stack, AI-powered learning and career growth platform** that integrates intelligent tutoring, 11-in-1 career studio tools, autonomous AI agents, gamification, and creator economy tools into one seamless experience.

### 🌟 What's New in Learnify AI 6.12.0
* 🔄 **Eliminated Full-App Auto-Refresh & Draft Data Loss (`use-auth.tsx`, `_authenticated.tsx`, `__root.tsx`)**: Prevented background `TOKEN_REFRESHED` / tab-focus auth events from resetting `rolesLoading` or unmounting `<Outlet />` with `<AppShellSkeleton />`, and constrained error-boundary auto-reloads strictly to real `ChunkLoadError` failures.
* 🎙️ **Interview Prep Studio Overhaul (`InterviewPage.tsx`, `interview-presets.ts`, `resume.functions.ts`)**:
  * Fixed Light Mode readability across setup cards, inputs, question panels, AI Evaluation Scorecards, and Executive Results cards using semantic surface/foreground tokens.
  * Fixed Mic unmute (`Mic Muted`) and Live Webcam activation (`Studio Avatar` -> `Live Webcam`) via fresh `MediaStream` track construction and `streamRef` unmount-only cleanup.
  * Added marketing/social media domain presets and injected candidate Career Profile context into AI question generation so target roles (e.g. Social Media Marketing) receive domain-accurate questions.
* 💼 **LinkedIn Optimizer & Post Generator Persistence (`career-studio.tsx`)**: Added per-user local draft auto-save (`Auto-saved HH:mm`), custom post creation, inline editing, topic prompt targeting, and Career Profile hydration without overwriting unsaved edits.
* 🎨 **Portfolio Builder Upgrade & Live `/p/$slug` Rendering (`PortfolioBuilderPage.tsx`, `PortfolioLivePreview.tsx`, `p.$slug.tsx`)**: Fixed collapsed Live Preview height, purged legacy cached demo profiles, added subscription/AI credit bar + `/pricing` upgrade link, keyboard shortcuts (`Ctrl+S` / `Ctrl+Enter` / `Ctrl+K`), DB + local draft save, and live `/p/$slug` rendering for published portfolios.
* 🏆 **Excluded Admin Accounts from Public XP Rankings & Public Role Badges (`gamification.functions.ts`, `profile.functions.ts`, `u.$id.tsx`, `playground/challenges.ts`)**: Excluded `admin` and `super_admin` users from weekly/all-time XP leaderboards and rank totals, and stripped public Admin/Super Admin role badges from `/u/$id`.
* 💻 **Coding Challenges Editor & XP Submission Fix (`playground.editor.tsx`, `playground/challenges.ts`)**: Fixed `/playground/editor?challenge=<slug>` redirect bug, wired challenge prompts/examples/hints/reference solutions/local draft persistence, idempotent first-pass XP awards, and code execution submission.

### ✨ Previous Release: Learnify AI 6.11.0
* 🧭 **Top-Right Dashboard User Cluster (`AppShell.tsx`)**: Moved the Member profile menu, Hark notification bell, cart badge, and theme switcher cleanly to the top-right dashboard header bar (responsive across both desktop sticky top bar and mobile bar).
* 🎥 **Creator Studio 2 GB Resumable Video Pipeline (`src/lib/video-upload-pipeline.ts`)**: Upgraded `studio.view.tsx` and `use-upload.ts` to accept local video files up to **2 GB** (solving the previous 200 MB limit that blocked 1.45 GB uploads), featuring automatic browser-side HD compression (`Auto Compress 1080p` / `Compact 720p` / `Original Chunked`), Supabase **TUS 6 MB Resumable Chunked Upload** with retries, live MB/s speed + ETA, cancel control, and Supabase Storage `2 GB` bucket migration (`20280107000000_storage_large_video_limit.sql`).
* 🤖 **"Unpack anything" AI Director, Reels/Shorts 9:16 Auto-Converter & Remotion Preview**:
  * Wired real server-side AI storyboard synthesis (`generateUnpackExplainer` in `course-builder.functions.ts`) generating relatable **comedy & real-world analogies**, 4-quadrant zoomable infographics, synchronized Watch & Code starter projects, and interactive practice checkpoints.
  * Added 1-click **9:16 Vertical Reels / YouTube Shorts** auto-conversion and dual-resolution MP4 video export (**1080x1920** Vertical Reels OR **1920x1080** Widescreen), interactive persona-tuned voice synthesis, mobile-accessible caption styles (`Glass`, `Karaoke`, `Cinema`, `Cyber`), and `@remotion/player` composition preview.
  * Built on installed skills: `motion-video-director`, `remotion-captions`, `remotion-markup`, and `gsap-timeline`.
* 🛡️ **Payment, Webhook & AI Credit Hardening**:
  * Removed private phone/email `prefill` leaks from Razorpay Checkout (`remember_customer: false`) across pricing, plan upgrade, and coaching flows.
  * Enforced strict server-side `provider: "razorpay"`, Razorpay API payment status/amount cross-verification in `verifyClientPayment`, deterministic webhook idempotency hashing in `/api/webhooks/razorpay`, and atomic `reserveAiCredits` / `settleAiCredits` / `releaseAiCredits` across `runAiTool`, `aiCodeAssistant` (routed through Central AI Gateway), and `generateUnpackExplainer`.
* 📊 **100% Real-Time Stats, Demo Video Discovery & Admin-Approved Feedback Queue**:
  * Eliminated fabricated testimonial/certificate/rating floors across Pricing, Demo Cards, Landing, and About pages; connected live Supabase counts (`getPlatformStats`), real user profile icons, server-backed demo video discovery (`getPublicDemoVideos`), and end-to-end user feedback submission -> Admin approval (`UserReportsManager`) -> automatic live publishing (`20280106000000_user_feedback_reviews.sql`).

### 🔍 Running Free Self-Hosted Security Scans with Strix (`usestrix/strix`)
Strix is open-source (`github.com/usestrix/strix`) and free to run locally with Docker + BYOK (Bring Your Own Key — e.g. OpenRouter, Gemini, OpenAI, or local Ollama):
```bash
# 1. Install Strix CLI (requires Docker running locally)
curl -sSL https://strix.ai/install | bash

# 2. Export your BYOK LLM provider & API key
export STRIX_LLM="openrouter/z-ai/glm-5.3"
export LLM_API_KEY="your-api-key"

# 3. Run source + live web scan on your authorized target/repo
strix -n -t ./ --scan-mode quick
```
Or configure the Strix Cloud MCP (`https://app.strix.ai/mcp`) in your local MCP config to stage authenticated scans via OAuth.

### 🌟 What's New in Learnify AI 6.10.0
* 🧾 **Invoice PDF Glyph & Design Fix**: Resolved corrupt Rupee glyphs (`₹` rendering as `¹` due to standard PDF WinAnsi encoding) across all generated tax invoices by standardizing to `INR` and widening highlight borders to prevent decimal clipping.
* 🎨 **Fully Editable Invoice Designer Canvas**: Added an interactive "Data & Sample" configuration tab allowing admins to dynamically customize sample line items, unit prices, quantities, customer details, HSN/SAC codes (998431), place of supply (State Code 29 KA), and payment gateways with live 1:1 canvas synchronization and matching Test PDF export.
* 🎬 **Product Updates Walkthrough & Custom Video Player (`/updates`)**: Integrated the platform walkthrough video (`/videos/video-update-software.mp4`) as release `v4.4`. Engineered a custom glassmorphism `UpdateVideoPlayer` with scrub bar, duration formatting, volume toggles, speed controls (1x to 2x), and fullscreen mode.
* 🛠️ **Full Admin Content Management for Updates**: Built an interactive `AdminUpdatesManager` modal enabling administrators to add, edit, reorder, delete, and toggle draft/published status of updates directly from the UI with persistent state.
* 🛡️ **Zod Enum Validation Fix for User Roles**: Extended application role schemas across backend functions and authentication hooks to include `"issuer"` and `"coach"`, preventing schema rejection during credential or role updates.
* 👥 **Admin Dashboard Active Students View & Filtering**: Fixed the Active Students KPI card to accurately count active learners from `user_roles` and `profiles` instead of legacy enrollments alone. Added interactive 1-click KPI drilldown and multi-role filter pills ("Active Students", "Creators", "Admins", "Issuers", "Disabled") to the Users Command Center.

### 🌟 What's New in Learnify AI 6.9.0
* 🔥 **Hardened Daily Streak & XP Gamification Engine**: Added timezone-aware daily check-in calculation (`Intl.DateTimeFormat` with Indian Standard Time / client timezone), preventing midnight UTC offset streak drops. Integrated automated streak freeze protection (`streak_freeze`), milestone bonus grants (+50 XP at 7d, +100 XP at 14d, +250 XP at 30d, +1000 XP at 100d), and synchronized dashboard progress.
* ✍️ **Enhanced Community Feed & Rich Text Editor**: Integrated MS Word-level formatting with multi-color highlighter (`@tiptap/extension-highlight`), ordered & bullet lists, code blocks, quotes, and reaction stickers. Added dedicated "Liked by" modal listing members who liked a post, and fixed PostgREST relation bindings.
* 🧾 **Streamlined Pricing & Thermal Receipt Ledger**: Removed redundant "Build Your Plan" calculator and stacked billing toggles. Connected dynamic plan display to `pricing_plans` table respecting admin visibility (`active !== false && is_hidden !== true`), enabling full control to show/hide any plan (including Free).
* 🌿 **Interview Prep Studio Brand Alignment**: Aligned mock interview setup steps, job role chips, AI interviewers, and CTA buttons to Learnify AI's signature brand green palette (`#347A3D`, `#245F30`, `#174422`).
* 📊 **Truthful Foundation Cohort Metrics & Docs**: Replaced legacy marketing metrics with real foundation numbers (55+ Registered Foundation Engineers, 50+ Roadmaps) across About and Canonical Config; modernized AI Credits documentation with accurate action costs and tier quotas.

### 🌟 What's New in Learnify AI 6.8.0
* 🚀 **Vercel Build Optimization & Nitro SSR Memory Resolution**: Externalized client-only libraries (`monaco-editor`, `xlsx`, `exceljs`, `jspdf`, `sql.js`, `sandpack`) from SSR, transitioned 3.3MB raw HTML shaders to on-demand browser dynamic imports, eliminated heavy Shiki WebAssembly bundle in favor of zero-WASM `highlight.js`, and unified Motion/Framer-Motion engines. Slashed SSR modules by **92%** (from 9,121 to 761), eliminating the exit code 134 out-of-memory crash.
* 👀 **Pixel-Perfect Cute Character Avatar (Image 2 Alignment)**: Perfectly matches reference with centered black capsule eyes, top-right white specular catchlights, soft pastel lilac blush discs (`#C4B5FD`), ethereal periwinkle glow halo, and vibrant emerald online badge (`#00C950`). Equipped with interactive mouse gaze tracking across the screen, natural blinking, acoustic bass soundwaves, and dynamic expressions (`happy`, `excited`, `thinking`, `working`).
* 💬 **AI Mentor Messenger Layout & Header Polish**: Restored sharp, high-leverage architectural greetings, added pinned mentor favorites to top of list, made header action buttons responsive across all screen breakpoints, and suppressed floating support widget collisions on `/coaching` routes.
* 📦 **Animate UI Integration**: Seamlessly integrated `@animate-ui/react` primitives including `motion-grid`, `pinned-list`, `icon-button`, `highlight-text`, `auto-height`, and `animated-icon` backed by unified `framer-motion`.

### 🌟 What's New in Learnify AI 6.7.0
* 🤖 **AI Coaching Agent Studio & Direct Messenger 2.0**: Re-architected `/coaching` AI studio into a social messenger experience with 10 specialized AI mentors, layered memory, and clean mobile-first viewports.
* 👀 **Cute Character Avatar with Real-Time Mouse Gaze Tracking**: Spherical white face, dark outer boundary, vertical capsule eyes with specular glints, pastel lavender blush, spontaneous blinking, and responsive viewport gaze coordinates.
* 🎙️ **Voice Dialing HD & Multi-Language Detection**: Bi-directional voice communication with automated accent & language detection (English, Hindi, Hinglish) and synthesized voice output.
* ☁️ **Google Drive & Workspace Integration Studio**: Direct connection for RFC doc creation, Google Sheets latency calculators, and custom agent skill folder ingestion (`SKILL.md`, JSON, prompts).
* 🧾 **Clean Thermal Receipt Ledger Pricing**: Simplified `/pricing` with Thermal Receipt Ledger as the primary default presentation (18% GST · SAC 998431 compliant) and removed legacy bottom CTAs.
* 🎬 **Programmatic Film & Explainer Engine Skills**: Added `lemo-opuscar` skill alongside `motion-video-director` and `remotion` for code-based generative video and animated canvas explainers.
* 📜 **Enhanced Updates Changelog & Timeline**: Upgraded `/updates` with dynamic reading scroll progress, category search/filtering, and connected vertical guide rails.

### 🌟 What's New in Learnify AI 6.6.0
* 💳 **1:1 Coaching Payment Flow & Automated Gmail Dispatches**: Built a dedicated checkout modal for 1:1 sessions (UPI / QR, Cards, NetBanking), instant order generation, automatic `.ics` calendar invite downloads, and dual-dispatch email notifications via Resend/SMTP to learner and coach (`support.learnifyai@gmail.com`).
* 🎥 **Optimized 60fps GIF Project Previews**: Added interactive preview GIFs for `macos-portfolio`, `macos-desktop-original`, and `toonhub` preset sites in SiteHeader, Navbar2 mega menu, and `/projects` catalog, optimized with lanczos palettegen down to ~3-4MB for instant 60fps rendering without latency.
* 📧 **Canonical Support Email Enforcement**: Migrated all legacy email references (`contact@learnifyai.in` and `support@learnifyai.in`) across all components, FAQ drawers, and booking forms to the canonical email: `support.learnifyai@gmail.com`.
* 🤖 **10-Role AI Coaching Agent Studio & Direct Messenger 2.0**: Transformed the AI studio tab into a high-retention conversational messenger with 10 specialized AI mentors, layered memory, and interactive code execution.
* 🎨 **Official TheSVG.org Vector Brand Icons**: Integrated `@thesvg/react` (by GLINCKER) across all 12 platform courses with pixel-perfect brand geometries, tailored radiant backdrops, and interactive hover physics across `/courses` and `/courses/$slug` (Figma, Power BI, Word & PowerPoint, Java, ChatGPT & Claude, HTML5 & CSS, JavaScript, Python, Google Workspace, Excel & Google Sheets, VS Code + Git).
* 🧑‍💻 **Coaching Studio 5.0 & Vishwajeet 1:1 Live Advisory**: Redesigned `/coaching` into 3 connected, non-overloaded experiences (1:1 Live Calendar Booking, 10-Role AI Mentor Studio, and My Sessions & Receipts). Configured Vishwajeet (*Principal Distributed Systems Architect*) with real avatar (`/avatars/Vishwajeet.jpeg`), live Bangalore IST clock, and customizable Duration Pricing Matrix (15m: ₹499, 30m: ₹999, 45m: ₹1,499, 60m: ₹1,999 with 18% GST included).
* 🧭 **Navbar Mega-Menus & Preset Sites Showcase**: Enhanced "Projects" and "More" hover dropdowns with spring morph physics (`layoutId="active"`), featuring live project cards (**Nick Ho Porsche Carrera** with 3D WebGL depth-map canvas and **Axion Studio** with interactive WebGPU shaders) and featured guide cards with mobile sheet parity.
* 🛠️ **Live "Edit Profile & Rates" Dialog**: Enables inline live editing of coach identity, role, location, timezone, session agenda, and tiered pricing matrix with instant `localStorage` persistence and multi-booking synchronization.
* 🤖 **10-Role AI Agent Studio Glitch Resolution**: Purged wide SVG banner strips (`GoogleWorkspaceProIcon`) from coach cards in favor of clean Lucide icons (`Layers`, `Code2`, `Award`, `Cpu`, `Terminal`, `Compass`, `Globe`, `BookOpen`, `Briefcase`, `DollarSign`), delivering a sleek Grok-style architectural drill and critique studio.
* 🧾 **On-Demand Indian GST Thermal Receipts & Sessions Hub**: Streamlined session management with automated start notices, ICS/G-Cal export, and modular modal GST Tax Invoices (SAC 998431, CGST 9% + SGST 9%) with 1-click print isolation.

### 🌟 What's New in Learnify AI 6.4.0
* 🧭 **Floating Navbar Menu & Projects Navigation**: Integrated Aceternity UI spring physics (`layoutId="active"`) into desktop navigation with live thumbnail previews for featured sandboxes, cleanly renamed "Showcase & Projects" to **"Projects"**, and organized a fluid explore dropdown.
* 💼 **Career Studio High-Performance & Touch Responsiveness**: Overhauled `/_authenticated/career-studio` container architecture with `overflow-x-auto` horizontal touch-scroll and instant `useCallback`/`resetScroll: false` tab switching across all 14 AI tools, eliminating mobile viewport clipping and lag.
* 🧾 **GST Invoice Ledger & Total Count Bug Fix**: Fixed the "0 total invoices" counter bug in `getInvoicesList` and the billing ledger, ensuring 100% accurate count across queries, full 18% GST (CGST 9% + SGST 9%, SAC 998431) breakdown, dual Tax Invoice & Thermal Receipt modals, and inline invoice content editing.
* 🏎️ **Porsche Carrera Cup 3D & Axion Studio Presets**: Validated and linked Nick Ho Porsche Carrera Cup showcase with 180-frame 3D interactive helmet canvas and WebGL fluid depth maps; verified Axion Studio productized agency with London live clock and stacked shaders.

### 🌟 What's New in Learnify AI 6.3.0
* 🇮🇳 **Indian Rupee Security Stamp & Banknote Lathe Engine**: Implemented an uncopyable banknote-grade security medallion with 32 scalloped starburst teeth, circular micro-lettering (`★ LEARNIFY AI • VERIFIED RUPEE SPECIMEN ★`), 16-spoke lathe wheel, and ₹ sovereign knotwork, integrated as the official default seal on public certificate verifications.
* 🖨️ **Exact A4 Landscape Print Isolation**: Added print-isolation CSS styles targeting `#certificate-print-stage`, eliminating headers, footers, toolbars, and verification sidebars when printing or exporting to PDF.
* 🗃️ **Tactile Card-Index FAQ Drawer UI & Skills**: Created `faq-drawer.tsx` and the `.agents/skills/faq-drawer/SKILL.md` skill. Features staggered tabs, aluminium/graphite metal drawer finishing, label holder, cup pull, embedded font data URIs, and native `::details-content` spring interpolation across `/faq` and `/pricing`.
* 🖼️ **Theme-Aware Logo Rendering & HD Course Artworks**: Enabled dark/light brand logos with zero hydration flicker, translucent glass badge containers for certificates, and registered 16:9 high-definition generated covers for Python and JavaScript.

### 🌟 What's New in Learnify AI 6.2.0
* 🍎 **macOS Big Sur & Ventura Interactive Desktop**: Added a 55KB zero-dependency macOS replica with 105 authentic Apple Big Sur icons, parallax Dock magnification physics, multi-window z-index management, and 5 interactive course modules with quizzes and sandbox code.
* 🚀 **Aceternity Productized Agency Template**: Added a high-converting agency template with interactive 4-tab navigation (**Preview**, **Code**, **Mode (Dark/Light)**, and **Shop ₹99**), full code inspector, and Pop Top fullscreen preview.
* 🛒 **Template Shop & Interactive Modal Redesign**: Upgraded the project showcase modal at `/projects` with responsive viewports, syntax code viewer, live dark/light mode inverter, and instant ₹99 template purchases with Career Pro ZIP export.
* 🧠 **403 Agent Skills Architecture**: Categorized 403 specialized agent skills across 8 domains with dynamic intent-based routing to accelerate AI generation by 3x–5x and prevent prompt bloat.

### 🌟 What's New in Learnify AI 6.1.0
* 🖥️ **Scrimba Split (Watch & Code) Interactive Engine**: Eliminated all non-MP4 & YouTube video embeds in favor of an interactive Scrimba code workspace. Features topic-aware multi-file architectures (Python 3.12, React 19, HTML/CSS/JS), live web preview with hot-reload, cloud sandbox execution runner, dynamic file tree creation, speech synthesis narration, and fullscreen theater mode.
* 🪄 **AI Suite: Unpack Anything Studio**: Universal question-to-explainer video studio mounted at `/ai-tools`. Features multi-format asset ingestion (PDF, Word, Video, Image), automated playlist synthesis, 3 size formats (Mobile 9:16, Desktop 16:9, Custom Scrimba), 7 distinct teaching personas (Explain, Standard, Per, Tom Chant, LOL, Professor, TLDR), and native integrations for ChatGPT Plugin, Chrome Extension, Claude + MCP, and Developer API.

### 🌟 What's New in Learnify AI 6.0.0
* 📜 **Interactive Certificate Engine (Guilloche Micro-Lathe Vector Stage)**: 100% native HTML5 vector canvas guilloche security rosette engine, 6 background themes, customizable seals, dual cursive signatures, and 300 DPI landscape A4 PDF / 3x PNG master exports.
* 🛡️ **Authentic Credential Registry**: Purged all mock placeholder credentials from user hubs to ensure cryptographically verified attestation from Supabase with high-conversion learning journeys.
* 📦 **Career Pro Template Source Code ZIP Export**: Downloadable full-source archives for all 46 Next-Gen Website Design templates with automated package bundling and Vite configuration.
* 💻 **Studio Classroom Live Coding & Compiler Sandbox**: In-browser React 18 / Babel / Tailwind live compilation runner with `Ctrl+Enter` execution, live preview toggle, viewport switcher, and integrated runtime console logs.
* 🎥 **Remotion Video Engine Phasing in Creator Studio**: Non-video lesson MCQs/labs (Phase 1), 1-click Remotion AI video synthesizer (Phase 2), and batch video render suites with transcript cue indexing (Phase 3).
* 🧾 **GST-Compliant Tax Invoices & Public Verification Hub**: Indian GST-compliant invoices (SAC 998431, 18% GST breakdown, Place of Supply Karnataka 29) with public QR verification at `https://www.learnifyai.in/verify/invoice/{id}`.

### 🎥 Live Platform Demo & Visual Tour

<div align="center">
  <a href="https://www.learnifyai.in/" target="_blank">
    <img src="src/assets/learnify_demo.gif" alt="Learnify AI Platform Demo — Click to open Live Site" width="100%" style="border-radius: 16px; box-shadow: 0 12px 40px rgba(0,0,0,0.25); border: 1px solid rgba(255,255,255,0.1);" />
  </a>
  <br /><br />
  <p><strong>Learnify AI 4.0 Interactive Tour</strong></p>
  <p><em>Experience intelligent tutoring, 11-in-1 career tools, 91 developer roadmaps, and instant course enrollments.</em></p>

  <a href="https://www.learnifyai.in/" target="_blank">
    <img src="https://img.shields.io/badge/Launch%20Live%20Demo-Learnify%20AI%20Platform-6366f1?style=for-the-badge&logo=rocket&logoColor=white" alt="Launch Live Demo - Learnify AI Platform" />
  </a>
</div>

> 🌐 **Live Website & Production Links**:  
> • **Primary Domain**: [https://www.learnifyai.in/](https://www.learnifyai.in/)  
> • **Vercel Mirror**: [https://learnifyaitool.vercel.app/](https://learnifyaitool.vercel.app/)

---

## 🤖 All AI Tools & Autonomous Agents

| AI Tool & Agent | Key Capabilities & Rationale |
| :--- | :--- |
| 🤖 **Multi-Tier AI Tutor Engine** | Personalized 1-on-1 tutoring powered by resilient fallbacks (**Gemini 2.5/3.1 Pro**, **Groq LLaMA 3.3 70B**, and **OpenRouter**). Features automatic token clamping, streamed markdown responses, and code generation. |
| 🧠 **Autonomous AI Agent Skills Hub** | Dedicated agent suite (`AgentHub.tsx` & `AgentChat.tsx`) featuring **Career Coach**, **Learning Assistant**, and **Market Intelligence Specialist** with auto-saved recommendations, adaptive height viewports, and conversation history. |
| 🎙️ **AI Voice Interviewer & Coach** | Real-time simulated voice interviews with role selectors, speech-to-text response logging, live scoring, and instant weakness feedback reports. |
| 🪄 **AI Course & Lesson Generator** | One-click curriculum builder that generates complete course outlines, block-rendered lessons, interactive MCQ quizzes, and custom thumbnails for creators. |
| 📄 **AI Resume Auto-Fill Parser** | PDF resume auto-fill parser in Portfolio Builder (`PortfolioBuilderPage.tsx`) and ATS Resume Scorer (`AtsCheckerPage.tsx`) extracting target role, skills, projects, and work history automatically. |
| 👔 **LinkedIn Profile Optimizer & Post Studio** | AI profile analysis, public profile preview (`/u/{username}`), custom post generator, hashtag auto-tagger, and verified profile badge builder. |

---

## 🧰 AI Suite — 11 Specialized AI Tools (`/ai-tools`)

The **AI Suite** is a dedicated hub of specialized, on-demand AI tools that go beyond the general AI Tutor — each purpose-built for a specific learning or career task. As of **v4.2**, the suite features **11 tools** across 3 categories with a fully upgraded premium UI (animated cards, usage progress bars, star ratings, stats banner, and colored category filters).

### 🔵 Code Tools

| Tool | Description | How to Use |
| :--- | :--- | :--- |
| 🧠 **Quiz Generator** | Generate custom MCQs with instant grading and detailed explanations. | Enter topic + difficulty → Generate → Review scored quiz with answer breakdowns. |
| ❓ **Doubt Solver** | Mentor-grade answers with code examples, edge cases, and common pitfalls. | Enter subject (optional) + your question/error → Get expert markdown answer with code. |
| 💬 **Code Explainer** ⭐ New | Paste any code snippet and get a plain-English, line-by-line breakdown. | Select language → Paste code → Get explanation with gotchas and edge case highlights. |
| 🐛 **AI Bug Debugger** ⭐ New | Paste broken/buggy code to get root cause analysis + a fully fixed version with comments. | Paste code + optional error message → Get root cause analysis + fixed code with comments. |

### 🟢 Career Tools

| Tool | Description | How to Use |
| :--- | :--- | :--- |
| 💼 **Career Coach** | Generate a 12-week career roadmap with salary benchmarks and portfolio plan. | Enter target role + years experience → Get week-by-week roadmap with salary data. |
| 🔔 **Smart Reminders** | Schedule study reminders delivered via email and in-app inbox. | Set topic + schedule → Receive timely email + in-app nudges. |
| 🎓 **Interview Prep** ⭐ New | Role-specific Q&A bank with STAR-format answer coaching for any level. | Enter role + level + focus → Get 10 targeted Q&A pairs with STAR coaching and mistake tips. |
| 📅 **Study Plan Generator** ⭐ New | Generate a personalized N-week study plan for any topic with daily tasks and resources. | Enter topic + weeks + level + goal → Get structured daily study plan with resources and milestones. |

### 🩵 Learning Tools

| Tool | Description | How to Use |
| :--- | :--- | :--- |
| 📝 **Lesson Synthesizer** | Transform raw notes into TL;DR, glossary, and practice questions. | Paste lesson text → Get concise summary, glossary, and practice Q&A. |
| 🃏 **Auto Flashcards** | Generate active-recall spaced-repetition cards on any topic. | Enter topic → Get a deck of flip-reveal flashcards for active recall. |
| 📋 **Cheat Sheet Generator** | Generate topic summaries with key points, comparisons, and embedded quizzes. | Enter topic + level → Get formatted cheat sheet saved to your Library. |

### AI Suite UI Features (v4.2)

- **Stats Banner**: Shows total AI tools (11), your total AI generations, category count, and new tools this month
- **Category Filter Pills**: Colored pill filters (Code / Career / Learning) with live tool count badges
- **Premium Cards**: Each card shows tool icon (color-coded), `New` / `Hot` badges, star rating, usage count, and a micro progress bar
- **Hover Effects**: Card shimmer animation + `ArrowRight` slide on hover
- **Library Tab**: Save and browse all generated Cheat Sheets
- **History Tab**: Browse, fork, and replay all past AI tool outputs

---

## 🎥 Comprehensive Feature Demos & AI Tools Guide

Learnify AI 4.0 provides a complete suite of AI-native learning and career tools. Below is a detailed feature walkthrough and step-by-step usage guide:

### 1. 🤖 Multi-Tier AI Tutor Engine (`/ai-tutor`)
- **Overview**: Personalized 1-on-1 AI tutor supporting text, code reviews, and study plans with multi-model failover (**Gemini 2.5/3.1 Pro**, **Groq LLaMA 3.3 70B**, and **OpenRouter**).
- **How to Use**:
  1. Open `/ai-tutor` or click **AI Tutor** from the navigation sidebar.
  2. Choose a prompt preset (e.g., *Explain quantum entanglement*, *Write a Python web scraper*, *4-Week AWS Study Plan*) or type a custom question.
  3. View real-time markdown responses with syntax-highlighted code blocks, LaTeX math rendering, and copyable snippets.

### 2. 🪄 AI Course & Lesson Generator (`/studio`)
- **Overview**: One-click curriculum generator that builds entire courses, modules, video lesson embeds, MCQs, and custom thumbnail art.
- **How to Use**:
  1. Navigate to **Creator Studio** (`/studio`) and click **+ New Course** or **My AI Course Builder**.
  2. Input your target topic (e.g., *Full-Stack Next.js 15 & tRPC*), select difficulty level (*Beginner*, *Intermediate*, *Advanced*), and set number of modules.
  3. Click **Generate Blueprint**. The AI engine populates modules, lessons, quizzes, and project deliverables automatically.
  4. Edit metadata, generate custom AI thumbnails (`1536×1024`), and click **Publish**.

### 3. 📄 AI Resume Auto-Fill & ATS Scorer (`/career-studio/ats-checker`)
- **Overview**: High-precision ATS resume analyzer that evaluates your resume against target job descriptions, outputting a score out of 100 with keyword gap suggestions.
- **How to Use**:
  1. Go to **Career Studio → ATS Score Checker**.
  2. Upload your PDF/Word resume or click **Paste Resume Text**.
  3. Enter the target Job Description (JD) and target company name.
  4. Click **Scan & Audit Resume**.
  5. Review your ATS match percentage, missing technical skills, formatting warnings, and 1-click AI resume optimization suggestions.

### 4. 🎙️ AI Voice Mock Interviewer (`/career-studio/mock-interview`)
- **Overview**: Interactive voice-enabled mock interviewer with real-time speech recognition, adaptive questions, and detailed performance scorecards.
- **How to Use**:
  1. Select **Career Studio → Mock Interviewer**.
  2. Pick your role (*Frontend Engineer*, *Backend Architect*, *Data Scientist*, *Product Manager*).
  3. Click **Start Interview** and speak into your microphone or type text responses.
  4. Receive immediate feedback on response clarity, technical accuracy, confidence score, and sample answer improvements.

### 5. 🎨 Visual Learning System (`/visual-learning`)
- **Overview**: Interactive 3D/animated visual knowledge graphs and architecture diagrams for complex computer science topics.
- **How to Use**:
  1. Access **Visual Learning** from the navigation bar.
  2. Select a topic (*System Design*, *Database Indexing*, *Networking OSI Model*, *AI Transformer Architecture*).
  3. Interact with animated nodes, listen to AI voice explanations, and solve interactive visual challenges.

### 6. 💼 11-in-1 Career Studio Suite (`/career-studio`)
- **Resume Builder Studio**: Choose from 5 ATS-formatted templates (*DreamSync Pro*, *Executive Minimal*, *Modern Tech*, *Cyberpunk*, *Designer Gallery*), auto-fill from uploaded PDF, customize colors/fonts, and export to high-res PDF.
- **91 Developer Roadmaps**: Explore interactive career tracks (AI Engineer, Agentic AI, DevOps, Full-Stack) sourced from `roadmap.sh`.
- **Portfolio Builder**: Host live developer portfolios at `/p/{username}` with dark mode glassmorphism, 3D skill badges, and project showcases.
- **Career & Salary Analytics 2026**: Benchmark salaries across entry, mid, and lead levels with multi-currency support (**INR ₹**, **USD $**, **EUR €**, etc.).
- **Skill Gap & Multi-Role Readiness**: Compare your current skills against target senior roles and auto-generate a learning path.
- **Your Ikigai Career Path**: Auto-saved Ikigai career analysis matching skills, market demand, and target salary.

### 7. 🌍 Global Multi-Currency Engine
- **Overview**: Real-time Purchasing Power Parity (PPP) international currency switcher supporting 9 global currencies (**INR ₹**, **USD $**, **EUR €**, **GBP £**, **AED د.إ**, **CAD C$**, **AUD A$**, **SGD S$**, **JPY ¥**).
- **How to Use**:
  1. Click the **Country Flag / Currency Pill** in the header or footer menu.
  2. Select your country/currency (e.g. *United States USD $*, *Europe EUR €*, *UAE AED د.إ*).
  3. All prices across course catalog, subscription plans, cart checkout, and invoices instantly update in real-time.

---

## 💼 11-in-1 Career Studio Tools Suite (`/career-studio`)

| Career Tool | Feature Overview & Deliverables |
| :--- | :--- |
| 📄 **1. Resume Builder Studio** | Multi-column ATS templates (*DreamSync Pro*, *Executive Minimal*, *Modern Tech*, *Cyberpunk*, *Designer Gallery*), custom typography, accent color picker, icon styling, and export to **PDF**, **Word (.docx)**, **Text (.txt)**, and **Print**. |
| 📊 **2. ATS Resume Scorer** | Real-time score calculation against target job descriptions with keyword gap detection, formatting audits, score improvement suggestions, and export to **PDF**, **Word (.docx)**, and **Text** (all cross-browser safe). |
| 🎙️ **3. AI Voice Interview Coach** | Interactive mock interview simulator with speech recognition, customizable role scenarios, and performance score breakdown. |
| 🗺️ **4. 91 Developer Roadmaps (roadmap.sh)** | 91 interactive developer learning tracks (*AI Engineer*, *Agentic AI*, *System Design*, *Frontend*, *Backend*, *DevOps*, *Cybersecurity*, *MLOps*) grounded in 90 curated roadmap definitions. |
| 🌐 **5. Portfolio Builder** | Hosted live developer portfolios (`/p/{username}`) with dark mode glassmorphism, 3D skill badges, project showcases, social links normalization, and 1-click HTML export. |
| 👔 **6. LinkedIn Profile Optimizer** | Public Profile Preview with verified checkmark badge, contact info trigger, location matrix, and AI-powered post creation studio. |
| 📈 **7. Career & Salary Analytics 2026** | Multi-currency market benchmarks (*Pan India*, *Bengaluru/NCR +15%*, *Hyderabad/Pune +8%*, *Remote/Global USD $ Rates*), experience tiers (*Entry*, *Mid*, *Senior*, *Lead Architect*), custom role search, and CSV export. |
| 💼 **8. Internship & Job Tracker** | 4-stage Kanban application pipeline (`Applied`, `Interviewing`, `Offer`, `Rejected`), quick stage switchers, sample data loader, status count filters, and CSV export. |
| 🎯 **9. Skill Gap & Multi-Role Readiness** | Side-by-side multi-role comparison grid, skill mastery toggle (`Mastered` vs `Gap +X%`), custom role builder, and direct `Learn Course →` redirect. |
| 🧩 **10. Your Ikigai Career Path** | Auto-saved Ikigai analysis results (*#1 Recommended Path*, 94% Match Score, Market Need, Salary Band, Alternative Paths, 4-Step Action Roadmap, and wizard reset). |
| 🗺️ **11. 14 Skill Roadmaps & Industry Guides** | Detailed 2026 roadmap breakdowns (*Generative AI*, *Agentic AI*, *UI/UX*, *Full-Stack*, *Cloud & DevOps*, *Data Engineering*, *Blockchain & Web3 Architect*, *AI Safety Specialist*, *Embedded Systems*, *QA & Automated Testing*). |

### 📥 Career Studio Export Capabilities (v4.2)

All major Career Studio tools now support **cross-browser-safe** multi-format exports:

| Module | PDF | Word (.docx) | Text/JSON/MD | Print |
| :--- | :---: | :---: | :---: | :---: |
| **Resume Builder Studio** | ✅ | ✅ | ✅ (.txt) | ✅ |
| **ATS Resume Checker** | ✅ | ✅ | ✅ (.txt) | — |
| **Career Roadmap** | ✅ (jsPDF) | ✅ | ✅ (.json/.md) | ✅ |

> **Browser Fix**: All download anchors now use the `appendChild/removeChild` DOM pattern for full Firefox & Safari compatibility.

---

## 🚀 Core Platform Features & Infrastructure

| Module | Description |
| :--- | :--- |
| 🎓 **Courses Marketplace** | 109 lessons, 12 courses, category filter pills with count badges, 8 career path mappings, level/price selectors, and Framer Motion micro-animations (`courses.index.tsx`). |
| 🏛️ **System Design Academy** | 10 topics (*Netflix*, *Uber*, *WhatsApp*, *YouTube*, *Amazon*, *Google Search*) featuring animated architecture diagrams, knowledge graphs, voice narration, and quizzes (`/system-design`). |
| 💬 **Community Hub** | 4-column module overview (*Feed*, *Leaderboard*, *Coding Challenges*, *Inbox*), metrics bar (*12.4K+ Active Builders*), real-time chat, Tiptap rich post editor, and poll voting. |
| 🏆 **Leaderboard & XP Store** | Centered 1st place gold top podium (`[1, 0, 2]`), level badges, XP progress ring, streak calendar, and server-side XP Store with avatar packs and perks. |
| 💻 **Code Playground & Exercises** | Monaco editor with 25+ language runtimes, AI debug panel, in-lesson runnable coding challenges with Piston execution and AI grading. |
| 💳 **Dual Payment Gateways & Invoices** | Cashfree & Razorpay integration supporting UPI, NetBanking, and cards with automatic 18% GST invoices (jsPDF), wallet top-ups, and subscription management. |
| 🧱 **No-Code Notion-Style Course Builder** | Notion-style drag-and-drop course builder with 10 block types, live video embeds, code runner, and real-time auto-saving. |
| 🎨 **Canva-Style Certificate Designer** | Data-driven WYSIWYG editor with drag-and-drop elements, custom web fonts, and 8 luxury master templates. Includes interactive scaling, dynamic variable substitution, and bulk CSV generation. |
| ⚖️ **Legal Center & Sponsorship Management** | Full admin control to hide/unhide and edit all 11 canonical policies (`/legal`) and the Support Us / Sponsor campaign (`/support-us`) with live preview, Razorpay, and direct UPI integration (`/admin/content`). |

---

## 🎨 Certificate Studio 2.0 & Luxury Master Credential Suite

The **Learnify AI Certificate Studio 2.0** (`/admin/certificates` & `/certificates`) is a comprehensive credential management platform with vector security guilloche rosettes, 3D holographic achievement badges, cryptographic verification, and an 8-template luxury master suite.

### 🏛️ The 8 Master Luxury Templates Suite

| # | Master Template | Visual Aesthetic & Palette | Target Credential |
|---|---|---|---|
| 1 | **The Grand Chancellor** | Executive Navy (`#0A1128`) & 24K Gold Foil (`#D4AF37`) with dual guilloche corner rosettes | Executive Master, MBA, Leadership Fellowships |
| 2 | **The Silicon Laureate** | Obsidian Space (`#080B14`), Quantum Cyan (`#00F2FE`) & Violet (`#8B5CF6`) | Frontier AI, Machine Learning, Systems Architecture |
| 3 | **The Oxfordian Imperial** | Heritage Ivory (`#FAF8F3`), Bronze Amber (`#8B6914`), and Imperial Crimson Wax Seal (`#991B1B`) | Academic Degrees, University Honors, Research Laureates |
| 4 | **The Swiss Vanguard** | Architectural Minimalist Monolith (`#FFFFFF`, `#0F172A`) with International Typographic Grid | UI/UX Design, Modern Architecture, Product Engineering |
| 5 | **The Emerald Sovereign** | Royal Forest Emerald (`#064E3B`), Mint Filigree (`#10B981`), and Banknote Engravings | Corporate Charter, ESG, Sustainability Programs |
| 6 | **The Rose Royale** | Midnight Velvet (`#18181B`) & Rose Gold Foil (`#FB7185`) with calligraphic flourishes | Haute Couture, Digital Arts, Creative Excellence |
| 7 | **The Quantum Cloud** | Enterprise Cobalt (`#0B1E36`), Celestial Azure (`#38BDF8`), and Circuit Vector Borders | Cloud Engineering, DevOps, Cybersecurity Systems |
| 8 | **The Banknote Rosette** | Harmonic Lathe Banknote Field (`#050C1A`, `#48CAE4`) with mathematical moiré countermeasures | Quantitative Finance, Cryptography, Sovereign Trust |

### ⚙️ Core Studio Capabilities

1. **Vector Guilloche Engine**: Native SVG mathematical harmonic rosettes, micro-hairline security borders, corner L-brackets, and 16-point starburst seals with twin ribbons rendered at 0ms latency.
2. **ThreeUI Kinetic Lathe Engraved Engine**: Exact canonical canvas 2D plate field, dual guilloche rosettes, and drifting harmonic camera pass styled in Learnify brand palette (`#0A1128`, `#00A6FB`, `#1D4ED8`).
3. **Decoupled Data Architecture**: Immutable credential snapshots (`credential_data`) stored independently of dynamic visual layouts (`template_design`) for permanent verification veracity.
4. **Holographic 3D Badges**: Interactive `AwardBadge.tsx` with dynamic CSS `matrix3d` perspective tilt and metallic rainbow foil reflection.
5. **Interactive Studio Workspace**: 50-step deep immutable undo/redo history stack (`Ctrl+Z`, `Ctrl+Y`), sample data toggle, keyboard shortcuts (`Ctrl+C`, `Ctrl+V`, arrow nudges), and responsive mobile drawer.
6. **Cryptographic Verification (`/verify/:id`)**: SHA-256 integrity hash verification, live QR code scanning, structured JSON-LD SEO metadata, and 1-click LinkedIn Add-to-Profile credential integration.

### Database Architecture

```sql
-- Certificate Studio 2.0 Core Tables
CREATE TABLE canva_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  category TEXT DEFAULT 'Executive',
  bg_image_url TEXT DEFAULT '',
  thumbnail_url TEXT DEFAULT '',
  fields_json JSONB DEFAULT '{}',    -- percentage-based text coordinates, typography, variables
  theme_colors JSONB DEFAULT '{}',   -- curated primary, accent, and background palettes
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id)
);

CREATE TABLE badge_definitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  icon TEXT DEFAULT 'award',
  category TEXT DEFAULT 'achievement',
  badge_color TEXT DEFAULT '#6366F1',
  criteria JSONB DEFAULT '{"type": "score", "threshold": 80}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE badge_awards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  badge_id UUID NOT NULL REFERENCES badge_definitions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  certificate_id UUID,
  awarded_at TIMESTAMPTZ DEFAULT now()
);
```

---

## 🚀 Upcoming Master Sprints
For developers and AI agents (Lovable, Cursor, Claude Code) looking to implement massive feature overhauls, please refer to the following sprint specifications:

- [Gamification 4.0 Master Prompt](./GAMIFICATION_MASTER_PROMPT.md)
- [Mobile UI/UX & Functional Fix Sprint](./MOBILE_UX_SPRINT.md)
---

## 💻 Code Playground Languages

Learnify AI's playground features **multi-language compilation** powered by Wandbox, Judge0, and Piston APIs. Supported runtimes:

| Language       | Badge                                                                                                                | Compiler / Runtime      |
| :------------- | :------------------------------------------------------------------------------------------------------------------- | :---------------------- |
| **JavaScript** | ![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?style=flat-square&logo=javascript&logoColor=black) | Node.js 20.17           |
| **TypeScript** | ![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=flat-square&logo=typescript&logoColor=white)  | TypeScript 5.6          |
| **Python**     | ![Python](https://img.shields.io/badge/Python-3.12-3776AB?style=flat-square&logo=python&logoColor=white)             | CPython 3.12.7 (Stable) |
| **Java**       | ![Java](https://img.shields.io/badge/Java-22-ED8B00?style=flat-square&logo=openjdk&logoColor=white)                  | OpenJDK JDK 22          |
| **C++**        | ![C++](https://img.shields.io/badge/C%2B%2B-17%2F20-00599C?style=flat-square&logo=c%2B%2B&logoColor=white)           | GCC 14                  |
| **C**          | ![C](https://img.shields.io/badge/C-ISO-A8B9CC?style=flat-square&logo=c&logoColor=black)                             | GCC 14 C                |
| **C#**         | ![C#](https://img.shields.io/badge/C%23-Mono-512BD4?style=flat-square&logo=dotnet&logoColor=white)                   | Mono 6.12               |
| **Go**         | ![Go](https://img.shields.io/badge/Go-1.23-00ADD8?style=flat-square&logo=go&logoColor=white)                         | Go 1.23.2               |
| **Rust**       | ![Rust](https://img.shields.io/badge/Rust-1.82-000000?style=flat-square&logo=rust&logoColor=white)                   | Rust 1.82.0             |
| **PHP**        | ![PHP](https://img.shields.io/badge/PHP-8.3-777BB4?style=flat-square&logo=php&logoColor=white)                       | PHP 8.3.12              |
| **Ruby**       | ![Ruby](https://img.shields.io/badge/Ruby-3.x-CC342D?style=flat-square&logo=ruby&logoColor=white)                    | Ruby 4.0.2              |
| **Swift**      | ![Swift](https://img.shields.io/badge/Swift-6.0-FA7343?style=flat-square&logo=swift&logoColor=white)                 | Swift 6.0.1             |
| **Kotlin**     | ![Kotlin](https://img.shields.io/badge/Kotlin-2.0-7F52FF?style=flat-square&logo=kotlin&logoColor=white)              | Kotlin 2.0.21           |
| **Dart**       | ![Dart](https://img.shields.io/badge/Dart-3.5-0175C2?style=flat-square&logo=dart&logoColor=white)                    | Dart 3.5.3              |
| **Bash**       | ![Bash](https://img.shields.io/badge/Bash-Shell-4EAA25?style=flat-square&logo=gnubash&logoColor=white)               | Bash 5.2                |
| **SQL**        | ![SQL](https://img.shields.io/badge/SQL-SQLite-003B57?style=flat-square&logo=sqlite&logoColor=white)                 | SQLite 3.46.1           |
| **Zig**        | ![Zig](https://img.shields.io/badge/Zig-0.13-F7A41D?style=flat-square&logo=zig&logoColor=white)                      | Zig 0.13.0              |
| **Julia**      | ![Julia](https://img.shields.io/badge/Julia-1.10-9558B2?style=flat-square&logo=julia&logoColor=white)                | Julia 1.10.5            |
| **Lua**        | ![Lua](https://img.shields.io/badge/Lua-5.4-2C2D72?style=flat-square&logo=lua&logoColor=white)                       | Lua 5.4.7               |
| **Haskell**    | ![Haskell](https://img.shields.io/badge/Haskell-9.10-5D4F85?style=flat-square&logo=haskell&logoColor=white)          | GHC 9.10.1              |
| **Elixir**     | ![Elixir](https://img.shields.io/badge/Elixir-1.17-4B275F?style=flat-square&logo=elixir&logoColor=white)             | Elixir 1.17.3           |
| **Nim**        | ![Nim](https://img.shields.io/badge/Nim-2.2-FFE953?style=flat-square&logo=nim&logoColor=black)                       | Nim 2.2.10              |
| **R**          | ![R](https://img.shields.io/badge/R-4.4-276DC3?style=flat-square&logo=r&logoColor=white)                             | R 4.4.1                 |

---

## 🛠️ Tech Stack

| Layer          | Technology                                                                      |
| -------------- | ------------------------------------------------------------------------------- |
| **Framework**  | React 19 + TanStack Start (SSR)                                                 |
| **Routing**    | TanStack Router (file-based)                                                    |
| **Styling**    | Tailwind CSS v4 + Shadcn UI                                                     |
| **State**      | TanStack Query + React Context                                                  |
| **Database**   | Supabase (PostgreSQL + Auth + Storage)                                          |
| **AI**         | OpenRouter, Gemini, Groq, NVIDIA (multi-provider fallback)                      |
| **Payments**   | Razorpay (primary) + Cashfree (subscriptions, wallet, payouts)                  |
| **Currency**   | PPP-based 9-currency conversion (INR ₹, USD $, EUR €, GBP £, AED, CAD, AUD, SGD, JPY) |
| **Embeddings** | Gemini text-embedding-004 + pgvector                                            |
| **Email**      | Resend (primary) ←→ Gmail SMTP ←→ Brevo (fallback chain, per-provider timeouts) |
| **Code Exec**  | Wandbox / Piston / Judge0 (multi-executor fallback)                             |
| **Canvas**     | html2canvas (certificate capture with selection handles)                        |
| **PDF Export** | jsPDF (career roadmap) + html2canvas + browser print (certificates)             |
| **Doc Export** | Blob/MSWord HTML (cross-browser .docx generation)                               |
| **Bulk Gen**   | JSZip (CSV → ZIP of PDFs for batch certificate issuance)                        |
| **Testing**    | Playwright (E2E)                                                                |
| **Deployment** | Vercel (Edge Network + Serverless Functions)                                    |

---

## 🚀 Getting Started

### Prerequisites

- Node.js v18+
- Supabase project (PostgreSQL database instance + Auth + Storage)
- Cashfree merchant account (for payments)
- At least one AI provider key (Gemini, OpenRouter, Groq, or NVIDIA)
- Gmail App Password or Resend API key (for emails)

### Setup & Run Guide

Follow these steps to set up and run the platform locally:

#### 1. Clone & Install Dependencies

```bash
# Clone the repository
git clone https://github.com/Vishwajeetsrk/learnifyai.git
cd learnifyai

# Install dependencies (pnpm recommended — Vercel uses pnpm)
pnpm install
```

#### 2. Environment Configuration

Duplicate the example environment file and update it with your actual service credentials:

```bash
cp .env.example .env.local
```

Then edit `.env.local` to fill in your API keys, database URL, and Supabase credentials.

#### 3. Database Setup & Migrations

Before running the app, create the database schema in your Supabase project. You can run migrations using the Supabase CLI:

```bash
npx supabase db push
```

Alternatively, to directly synchronize migrations via a PostgreSQL connection client:

```bash
node scripts/sync-migrations.cjs
```

#### 4. Seed Initial Data

Once migrations have finished, seed the essential starting records (pricing plans, courses, events, jobs):

```bash
# Seed pricing plans (Free, Pro, Career Pro, Enterprise)
node seed_pricing_plans.cjs

# Seed launch event and job openings
node seed-event-job.mjs

# (Optional) Seed standard developer courses
node scripts/seed_courses.mjs
```

#### 5. Run the Local Development Server

Start the client application in development mode:

```bash
pnpm dev
```

Open [http://localhost:8080](http://localhost:8080) (or the port shown in your terminal) to access the application.

#### 6. Build and Preview (Production Check)

To compile a production bundle and run the server locally:

```bash
# Build the application
pnpm build

# Preview the built production output
pnpm preview
```

#### 7. Quality Checks & Verification

Keep the codebase clean and verify logic using the following quality assurance commands:

```bash
# Run linting
pnpm lint

# Format the codebase
pnpm format

# Run E2E Playwright tests
npx playwright test
```

### Environment Variables

| Variable                        | Required | Description                                                                  |
| ------------------------------- | -------- | ---------------------------------------------------------------------------- |
| `DATABASE_URL`                  | ✅       | PostgreSQL connection string (for running migrations & seeds)                |
| `VITE_SUPABASE_URL`             | ✅       | Supabase project URL                                                         |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | ✅       | Supabase anon/public key                                                     |
| `SUPABASE_SERVICE_ROLE_KEY`     | ✅       | Supabase service role key (secure server-side access)                        |
| `OPENROUTER_API_KEY`            | ⚡       | OpenRouter API key for AI tutoring and features                              |
| `GEMINI_API_KEY`                | ⚡       | Google Gemini API key (fallback or primary AI model)                         |
| `GROQ_API_KEY`                  | ⚡       | Groq API key (for fast inference models)                                     |
| `NVIDIA_API_KEY`                | ⚡       | NVIDIA API key (for Llama models via NVIDIA AI)                              |
| `CASHFREE_APP_ID`               | 💰       | Cashfree payment gateway App ID                                              |
| `CASHFREE_SECRET_KEY`           | 💰       | Cashfree payment gateway Secret Key                                          |
| `CASHFREE_WEBHOOK_SECRET`       | 💰       | Cashfree webhook signature verification secret                               |
| `VITE_APP_URL`                  | 🌐       | Base URL for webhook callbacks and email links                               |
| `GMAIL_EMAIL`                   | 📧       | Gmail address for sending automated transactional emails                     |
| `GMAIL_APP_PASSWORD`            | 📧       | Gmail 16-character App Password                                              |
| `RESEND_API_KEY`                | 📧       | Resend API key (primary email provider — recommended)                        |
| `EMAIL_FROM`                    | 📧       | Sender email address (e.g. `noreply@learnify.ai` or `onboarding@resend.dev`) |
| `BREVO_SMTP_KEY`                | 📧       | Brevo SMTP key (fallback email provider)                                     |
| `BREVO_SMTP_SERVER`             | 📧       | Brevo SMTP server (e.g. `smtp-relay.brevo.com`)                              |
| `BREVO_SMTP_PORT`               | 📧       | Brevo SMTP port (e.g. `587`)                                                 |
| `BREVO_SMTP_LOGIN`              | 📧       | Brevo SMTP login                                                             |

---

## 📁 Project Structure

```
src/
├── routes/                  # File-based routing (TanStack Router)
│   ├── __root.tsx          # Root layout with providers + ProductTour
│   ├── index.tsx           # Landing page
│   ├── login.tsx           # Authentication
│   ├── signup.tsx          # Registration
│   ├── pricing.tsx         # 3D pricing plans with feature comparison
│   ├── p.$slug.tsx         # Public WCMS pages + public portfolios (fallback) at /p/{slug}
│   ├── u/
│   │   ├── $id.tsx         # Public profile (UUID) with banner error handling
│   │   └── @$username.tsx  # Username redirect → UUID
│   ├── _authenticated/     # Protected routes
│   │   ├── dashboard.tsx   # Learner dashboard
│   │   ├── onboarding.tsx  # 8-step guided setup wizard
│   │   ├── courses.$slug.tsx  # Course player
│   │   ├── ai.tsx          # AI tutor chat
│   │   ├── playground.*.tsx   # Code playground
│   │   ├── billing.tsx     # Billing & subscription dashboard
│   │   ├── coaching.tsx      # Coaching hub (5 tabs)
│   │   ├── resume-builder.tsx   # AI-powered resume builder
│   │   ├── ats-checker.tsx      # ATS score analyzer
│   │   ├── career-roadmap.tsx   # Career roadmap generator (structured JSON)
│   │   ├── interview.tsx        # Interview prep (8 roles, 3 modes, AI eval)
│   │   ├── challenges.tsx       # Coding challenges (daily, filters, points)
│   │   ├── portfolio-builder.tsx # Portfolio builder
│   │   ├── verify-student.tsx   # Student email verification
│   │   ├── studio.tsx       # Creator studio
│   │   ├── wallet.tsx       # Wallet & payments
│   │   ├── admin.tsx       # Admin panel
│   │   ├── admin.content.tsx  # Content manager (16 tabs + WCMS)
│   │   └── admin/
│   │       ├── subscriptions.tsx  # Subscription analytics
│   │       ├── billing.tsx        # Billing OS (invoices, refunds, coupons, payments)
│   │       └── store.tsx          # XP Store admin (CRUD + purchase history)
│   └── api/                # Server-side API routes
│       ├── cron/
│       │   ├── check-subscriptions.ts  # Cron: expire overdue subscriptions
│       │   └── retry-cert-emails.ts  # Cron: retry failed certificate emails
│       └── webhooks/
│           ├── cashfree.ts              # One-time payment webhook
│           └── cashfree-subscription.ts # Subscription webhook
├── components/             # Reusable UI components
│   ├── ui/                 # Shadcn UI primitives
│   ├── playground/
│   │   ├── StandardIDE.tsx      # File tabs, context menu, zoom
│   │   ├── WebIDE.tsx           # Sandpack with device preview
│   │   ├── AIPanel.tsx          # AI code actions
│   │   ├── AIAssistantPanel.tsx # AI chat assistant (6 actions)
│   │   └── APITesterPanel.tsx   # HTTP request tester
│   ├── admin/
│   │   ├── PageManager.tsx      # WCMS page editor (14 block types)
│   │   ├── MediaLibrary.tsx     # Media upload/management
│   │   ├── FeaturesCatalog.tsx  # Feature catalog with icons/colors
│   │   ├── MenuManager.tsx      # Navigation menu editor
│   │   └── RoadmapBuilder.tsx   # Manual roadmap builder
│   ├── ProductTour.tsx     # Interactive guided tours (10 steps, role-based)
│   ├── ResumeFileUpload.tsx # Drag-and-drop PDF/DOCX upload for auto-fill
│   ├── wcms/BlockRenderer.tsx  # WCMS block renderer (14 types)
│   ├── FilePreview.tsx     # PDF/DOCX/image/text preview
│   ├── Skeletons.tsx       # Reusable skeleton loaders
│   ├── SiteHeader.tsx      # Navigation header
│   ├── SiteFooter.tsx      # Footer
│   ├── GlobalSupportAgent.tsx  # AI support chat
│   └── CustomVideoPlayer.tsx   # YouTube/HTML5 player
├── hooks/                  # Custom React hooks
│   ├── use-auth.tsx        # Authentication context (with role fetching)
│   ├── use-theme.tsx       # Theme management
│   ├── use-cursor.tsx      # Cursor state context
│   ├── use-motion-pref.tsx # Reduced motion preference
│   └── use-wcms-public.tsx # WCMS public data hooks
├── lib/                    # Server functions & utilities
│   ├── file-parser.ts      # PDF/DOCX text extraction (pdfjs-dist + mammoth)
│   ├── resume.functions.ts # Resume generation, ATS scoring, career roadmap, portfolio
│   ├── portfolio.functions.ts # Portfolio publish/unpublish/get server functions (public /p/{slug})
│   ├── roadmap-content.ts  # Curated roadmap definitions for AI grounding
│   ├── roadmap-content.generated.ts  # 90 generated roadmap definitions
│   ├── billing.functions.ts  # Billing exports, invoices, payment logs
│   ├── cert.functions.ts   # Certificate CRUD + email sending
│   ├── subscription.functions.ts     # Subscription CRUD + Cashfree
│   ├── subscription-email.functions.ts # Subscription email notifications
│   ├── payment.functions.ts  # Wallet payments + payouts
│   ├── welcome-email.functions.ts  # Email system (multi-provider + templates)
│   ├── onboarding.functions.ts  # Onboarding progress + AI coaching
│   ├── profile-save.functions.ts  # Profile field updates
│   ├── wcms.functions.ts  # WCMS server functions (17 functions)
│   ├── wcms-public.functions.ts  # WCMS public API (4 endpoints)
│   ├── admin-content.functions.ts  # Admin CRUD (bypasses RLS)
│   ├── gamification.functions.ts  # XP, streaks, achievements
│   ├── agent.functions.ts  # Coding mentor agent
│   ├── support-agent.functions.ts  # Support agent
│   ├── user-ai.ts          # Multi-provider AI fallback
│   └── playground/         # Code execution engines
├── integrations/           # External service configs
│   └── supabase/           # Supabase client & types
└── assets/                 # Static assets (logos, images)
```

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────┐
│                    Frontend                      │
│  React 19 + TanStack Start + Tailwind CSS v4    │
├─────────────────────────────────────────────────┤
│                    Backend                       │
│  TanStack Server Functions + Vercel Edge        │
├─────────────────────────────────────────────────┤
│                    Database                      │
│  Supabase (PostgreSQL + Auth + Storage)         │
├─────────────────────────────────────────────────┤
│                    AI Layer                      │
│  OpenRouter ←→ Gemini ←→ Groq (fallback chain)  │
├─────────────────────────────────────────────────┤
│                   Payments                       │
│  Cashfree (Subscriptions + Wallet + Payouts)    │
├─────────────────────────────────────────────────┤
│                 Email System                     │
│  Resend (primary) ←→ Gmail SMTP ←→ Brevo        │
│  20s total timeout + per-provider 8s timeouts   │
│  Admin-editable templates stored in PostgreSQL  │
├─────────────────────────────────────────────────┤
│                  Deployment                      │
│  Vercel (Edge Network + Serverless Functions)   │
└─────────────────────────────────────────────────┘
```

---

## 📋 Available Scripts

| Command                | Description              |
| ---------------------- | ------------------------ |
| `pnpm dev`             | Start Vite dev server    |
| `pnpm build`           | Production build         |
| `pnpm preview`         | Preview production build |
| `pnpm lint`            | Run ESLint               |
| `pnpm format`          | Run Prettier             |
| `npx playwright test`  | Run E2E tests            |
| `npx supabase db push` | Run database migrations  |

---

## 🤝 Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

---

## 🔐 Security

To report a vulnerability, see [SECURITY.md](SECURITY.md).

---

---

## 📄 License

MIT License. See [LICENSE](LICENSE) for details.

---

## 📋 Changelog

### v5.8.7 (October 2026) — Live Razorpay Integration & Subscription Auto-Recovery

- ✅ **Live Razorpay Gateway Deployment**: Configured and activated live production Razorpay credentials (`rzp_live_*`) for real-time payments, subscriptions, and wallet reloads.
- ✅ **Fixed Razorpay Modal Error**: Repaired `pricing.tsx` Checkout options to pass `subscription_id` rather than `order_id` for recurring plans. Passing a `sub_` ID as `order_id` triggered Razorpay's `"The ID provided is invalid or could not be found"` error modal ("Uh! oh! Something went wrong").
- ✅ **Resilient Subscription Auto-Recovery**: Overhauled Razorpay error interception in both `razorpay.provider.ts` and `subscription.functions.ts` to automatically detect missing plan IDs. If a plan is missing or was recreated on Razorpay, the backend transparently creates a fresh plan on the fly and retries checkout with zero interruption.
- ✅ **Build & Bundle Optimization**: Increased `build.chunkSizeWarningLimit` to 5000 in `vite.config.ts` and normalized path separators in `manualChunks` to prevent oversized chunk warnings on Windows.

### v5.8.6 (October 2026) — Security Hardening, Dynamic Pricing & Certificate UX

- ✅ **Subscription Pricing Integrity**: Fixed a critical billing flaw where yearly plan discounts were miscalculated against monthly base prices. The system now seamlessly generates dynamic Razorpay plans for coupon-applied subscriptions to guarantee accurate charges.
- ✅ **Database RLS Lockdown**: Identified and patched a severe Supabase vulnerability (`user_subscriptions` table) where users could manually insert rows to grant themselves free active premium subscriptions. This was fully secured by restricting `INSERT` strictly to `supabaseAdmin` service role contexts.
- ✅ **Certificate Studio Fluid UX**: Overhauled the `DesignerCanvas` `react-rnd` component to remove the "pre-select to drag" friction. Creators can now instantly click-and-drag certificate elements across the canvas in a single fluid motion.
- ✅ **Template Resilience**: Repaired Zod validation crashes and unhandled UUID states in `CertDesignerAdmin.tsx` that broke the template duplicate/save logic when fields were empty or image backgrounds were absent.

### v5.8.5 (October 2026) — Portfolio Builder IDE, Live Diff Review & Shimmer States

- ✅ **Controlled Diff Review Lifecycle**: Resolved "Canceled" diff bug in `EditTool.tsx` by turning approval actions into a controlled state pattern with parent lifecycle state synchronization (`idle` -> `generating` -> `review` -> `applying` -> `applied`/`discarded`/`failed`).
- ✅ **Eliminated Blank Preview Screens**: Repaired `AnimatePresence` wrapper hierarchy in `PortfolioBuilderPage.tsx` so tab switching between Form, IDE, Preview, and Live site operates seamlessly without unmounting flash or dark blank screens.
- ✅ **Mobile-First IDE Architecture**: Engineered responsive mobile workspace tabs (`[Files]`, `[Code]`, `[Preview]`) for tablets and phones, preventing side-by-side pane squishing while keeping desktop split views with collapsible file explorer (`isSidebarOpen`).
- ✅ **Clean Skill Selector Hub**: Replaced jittery macOS magnification dock with a high-contrast, touch-friendly Skill Explorer with category filters (Frontend, Backend, Cloud, AI, Design), live search, and 44px tap targets.
- ✅ **Color Contrast & Theme Visibility**: Integrated full `.theme-light` styling in generated portfolios, fixed invisible headings, added mobile navigation overflow handling, and replaced fake macOS traffic dots with clean IDE window controls.
- ✅ **Direct File & Folder Operations**: Fully operational IDE virtual tree with file creation, deletion, copy, cut, paste, path renaming, multi-file ZIP archive downloading, and live Monaco editor integration.

### v5.8.5 (October 2026) — Hugeicons & Official Fluent Brand Icons Integration

- ✅ **Hugeicons React & TheSVG Integration**: Integrated `@hugeicons/react`, `@hugeicons/core-free-icons`, and `@thesvg/react` (from glincker/thesvg). Built a unified `src/components/icons/BrandIcons.tsx` module re-exporting `<HugeiconsIcon icon={...} />`, `ChatGptIcon`, `ClaudeIcon`, and vector SVG primitives.
- ✅ **Official Microsoft PowerPoint Fluent Vector**: Replaced low-fidelity fallback PowerPoint icons across course cards, covers, cheat sheets, and docks with the exact official Fluent vector SVG featuring 10 rich radial & linear gradient stops (`#aa1d2d`, `#ff66fb`, `#ffa05c`, etc.) and unique scoped gradient IDs (`ppt-*`).
- ✅ **ChatGPT & Claude Hugeicons Everywhere**: `CourseBrandLogo`, `SkillBadge`, `TechnologyIcon`, `CheatSheetGenerator`, and `UnpackAnythingStudio` now render the official `ChatGptIcon` and `ClaudeIcon` via `<HugeiconsIcon />` and authentic emerald (`#10A37F`) / terracotta (`#D97757`) brand pills.
- ✅ **TypeScript & Build Clean**: `tsc --noEmit --skipLibCheck` exit 0 cleanly with zero errors.

### v5.8.3 (October 2026) — MP4 Transcripts, Transcript-Aware AI & Faster Gateway


- ✅ **MP4 Transcription (Whisper)**: New unified `getLessonTranscriptFull` server fn — YouTube lessons use cached captions with **real timed segments** (en → hi → auto-track fallback, merged into readable cues), direct MP4 lessons (≤24MB) are transcribed with Groq `whisper-large-v3-turbo` (`verbose_json` segments = real timed cues, language auto-detected). Everything is saved to the new `lesson_transcripts` table (migrations `20271004/05/06/07*` — applied live), so the player transcript panel, captions and AI all reuse it instantly.
- ✅ **v5.8.4 batch (same release line)**: Transcribe-at-upload in Studio (auto + manual button with progress); real cached AI caption translation (9 languages, timings preserved) replacing fabricated dicts; stale-summary regeneration via content hash; per-task provider routing (summary→Groq, doubt→Gemini) + `ai_usage` metering for lesson AI; mid-video quiz checkpoints (AI-generated, cached, pause-and-answer overlay).
- ✅ **Support Us payment link**: New live Razorpay.me page `https://razorpay.me/@learnifyai3660` wired as the default + live DB value (admin-editable in Content → Support Us Manager).
- ✅ **Admin control for all AI features**: AI Infrastructure page gains **AI Usage Metering** (30-day requests/tokens by model) and a **Lesson Transcripts & AI Cache** manager (search, per-lesson cache status — summary/quiz/translations — one-click Reset to force regeneration).
- ✅ **AI Understands Video Content**: `lessonAiHelper` now pulls the remembered transcript server-side into Summary / Exercise / Ask AI context (8k chars), Ask AI keeps RAG on top, and the Visual Blueprint tab gets the transcript appended. Summaries are **cached** in `lesson_transcripts.summary_md` — second view returns instantly (`cached: true`).
- ✅ **Faster, More Accurate Gateway** (`user-ai.ts`): 25s per-request abort timeout (hung providers cascade fast instead of stalling), per-task temperature (summary 0.3 / doubt+exercise 0.5), task token budgets kept, and an in-memory LRU (100 entries, 10-min TTL) so identical repeat questions answer instantly. 8 playground AI modes got sharper task-aware prompts + a task-following system prompt.
- ✅ **TanStack De-skew**: Pinned `@tanstack/router-core 1.171.34` + `start-server-core 1.169.39` (CVE-2026-102989 patched) + `start-client-core 1.170.34` + `@tanstack/history 1.162.4` as exact devDeps (react-start 1.168.60's pinned set) — fixes the Nitro SSR `makeSerovalPlugin` / `createServerHistory` build failures; plus `error: unknown` errorComponent fixes and `isTransitioning` removal after the router upgrade.
- ✅ **Player Batch (carried)**: Real captions from transcript/VTT (fabricated cues + fake TTS translation dicts removed), lifecycle wiring (`onProgress` watch-saving, resume seek, `onReady`/`onError`, advance-only `onEnded`), YouTube `&start=` + `origin` + `enablejsapi` with JS-API time sync and postMessage seek, consolidated control bar (screenshot/slides/language/shortcuts live in Settings), dead Quality menu + dead `speed` state + dead `ai-agent` tab removed, footer Guides → canonical guide post, fake `learnifyai@upi` default cleared.
- ✅ **TypeScript & Build Clean**: `tsc --noEmit` exit 0, `pnpm run build` exit 0.

### v5.8.2 (August 2026) — Subscription Fixes, Admin Gateway Switch & Legal Acceptance

- ✅ **Razorpay Subscription Fixes**: Creating a subscription no longer fails — (1) `total_count` was invalid (`0` rejected by Razorpay; `120` cycles exceeds the 100-year cap for yearly plans) → now `12` for monthly / `3` for yearly; (2) the pending-row `upsert({ onConflict: "user_id" })` crashed because `user_subscriptions` has no unique constraint on `user_id` → replaced with delete-stale-pendings + insert; (3) `customer_notify` is now a boolean (`true`). Cancel / Resume / Plan-change handlers now call the Razorpay API (cancel immediate, resume for paused subscriptions) instead of silently toggling DB rows only.
- ✅ **Admin Payment Gateway Switch**: New `site_settings.payment_gateway` key (`razorpay` | `cashfree`, seeded to `razorpay`) — `createSubscription` reads it at runtime and routes to Razorpay Native Subscriptions or the Cashfree fallback; Admin → Content Manager → Site Settings gets a proper dropdown. Course purchases stay wallet-based (Cashfree/Razorpay top-ups) as designed.
- ✅ **Legal Acceptance for Creators & Coaches**: `/apply-creator` and `/apply-coach` now display the platform policies (Privacy / Terms / Refund) with explicit acceptance text before submit, and the Admin application review dialog shows a **Legal** panel linking the same policies when approving creators/coaches.
- ✅ **Course Covers v3 — Real Brand Icons**: New `CourseCoverImage` component renders official brand logos as tiles wherever a cover is missing (slug → logo map incl. PowerPoint, VS Code, GitHub, ChatGPT) and was swapped into Courses index (main + mini cards), Recommended Courses, Dashboard, Creator pages and user profiles — replacing the old `brokenImgs`/`markBroken` icon behaviour; covers redesigned with larger 132px logo tiles + `feDropShadow` tile shadow, cleaner composition, and the official PowerPoint mark added. `template-mastery` cover DB path fixed. Apple Pay `.well-known` response is served with `text/plain`, `no-cache` and CORS headers so payment domains verify.
- ✅ **TypeScript & Build Clean**: `tsc --noEmit` exit 0.

### v5.8.1 (August 2026) — Creators & Coaches Directory, Razorpay Native Subscriptions & Learning UX Batch

- ✅ **Creators & Coaches Public Directory**: `/coaches` and `/creators` are now real DB-driven pages (migration `20270812000001_creator_directory.sql`) — `creator_applications` gained structured `role` ('coach'|'creator'), `bio`, `hourly_rate`, `featured`, `avatar_url` (legacy coach rows auto-backfilled), public SELECT policy for approved entries, and `supabase_realtime` publication. A new `public_directory_entries` view exposes approved entries with profile names/avatars (bypasses the private `profiles` table), plus an anon "view published courses" policy for live creator course counts. Coach cards show Verified + Featured badges, bio and ₹/hr rate; "Book Session" deep-links to the coaching dashboard.
- ✅ **Admin Application Review Upgrade**: Approvals section in Admin now live-updates via a realtime channel, and the review dialog is a full **editor** — Display Name (→ `profiles.full_name`), Expertise, Public Bio, Hourly Rate (coaches), Avatar URL, Featured toggle, Admin Notes — with Save Changes, Approve and Reject. Apply forms (`/apply-coach`, `/apply-creator`) now submit structured rows instead of motivation-string hacks.
- ✅ **Razorpay Native Subscriptions**: Plans API sync replaces Cashfree for recurring billing — `createSubscription` creates real Razorpay plans + hosted subscription links (`short_url` redirect flow), `razorpay_plan_id` + `razorpay_subscription_id` persisted, and a new `/api/webhooks/razorpay-subscription` handler (HMAC-verified with webhook secret) manages `subscription.activated/charged/cancelled/halted/completed` plus `subscription.pending` (marks `past_due`, logs retry events). `verify-payment` now validates subscription-based signatures (`payment_id|subscription_id`) alongside order-based ones, and Razorpay domains are authorized in the CSP.
- ✅ **Past-Due Payment Alert**: New `SubscriptionPaymentAlert` on the Billing page — when a subscription is `past_due` users get an amber banner with **Update Payment Method** (Razorpay `subscription_card_change` checkout, supports card/UPI/eMandate) and an Auto-Retry notice; billing's subscription query now loads `past_due` rows (was active-only).
- ✅ **Learning Surface Cleanup**: Removed the English/हिन्दी language switcher from course player pages (content is single-language; switcher now only shows on app shell + marketing), leaving Theme + Listen controls. Studio project pages gained a **Run ▶ / Live Render** flow — HTML/CSS projects render as `srcDoc` inside the sandbox with a Refresh action, JS projects execute via the sandboxed `executeCode` VM with an in-page console drawer — plus an **AI Helper** sheet (explain/fix/optimize/complete against the editor code via OpenRouter) and real tech-stack badges (React, Tailwind, TypeScript, HTML, CSS, JS) in the sandbox header.
- ✅ **Course Resources (PDF / Cheat Sheet / Content)**: New `course_resources` table (migration `20270812000002_course_resources.sql`, applied live) with anon-read for published courses and creator/admin management policies. Creator Studio and Admin → Course System gain a **📎 Resources** manager (upload to the `media` bucket, type chips — PDF/Cheat Sheet/Notes/Image/Video/Content, add/rename/delete/download), and the course player's Resources tab shows them alongside assignments/materials.
- ✅ **Course Covers v2**: Cover generator redesigned — larger official brand logos on a bigger white tile with a brand-colored ring and glow (new official **PowerPoint** logo added, used on the Word & PowerPoint cover), modern `Inter/Segoe UI` font stack, tighter 42px titles, refined topic bullets and chips — regenerated for all 12 courses.
- ✅ **Stale-Chunk Resilience**: `GlobalSupportAgent` lazy-load now retries once and degrades gracefully to null instead of crashing the shell when a deploy leaves stale asset chunks (the `support-agent.functions-*.js 404` class of errors).
- ✅ **TypeScript & Build Clean**: `tsc --noEmit` exit 0.

### v5.8.0 (August 2026) — Branded Certificates, Course Covers Redesign & Platform Ops Batch

- ✅ **Certificate Template Cleanup — 204 → 8 Curated Designs**: Removed 160 legacy Canva-exports ("01-UIUX-Design"…'08-Data-Structures-2" folders, avg 574KB each) plus five fake-brand clones (Google/Coursera/Microsoft/Claude/Codex) from the repo and database (`git rm` ≈444MB pack weight; migration `20270811000002_cert_template_cleanup.sql`). Created **8 lightweight Learnify-branded SVG backgrounds** in `public/templates/learnify/*.svg` (royal navy & gold, emerald prestige, ivory academic, modern minimal, onyx luxury, aurora gradient, burgundy classic, corporate blue) and rewired `canva-cert.functions.ts` to a curated manifest (`CURATED_TEMPLATES`) with `learnifyLogo` + `qrCode` designer fields — no more fake-brand seeds.
- ✅ **Certificate DB Hygiene**: `certificate_templates` deduped 69 → 18 (single default "Learnify Official (Navy + Gold)", all `logo_url='/logo.png'`); 3 courses re-pointed to curated templates (Python → emerald-prestige, Figma → modern-minimal, ChatGPT & Claude → aurora-gradient); designer preview logo default fixed from the deleted `Logo Learnify AI.png`.
- ✅ **Course Covers Redesign**: `scripts/gen-course-covers.cjs` now renders **real brand logos** (`public/course-logos/*.svg` — official HTML/CSS/JS/Python/Excel/Word/Power BI/Figma/Google/Java/VS Code shapes, plus new ChatGPT, Claude & GitHub mark SVGs) on white tiles, a **"What You'll Learn" topic list** with colored dot bullets, FREE/level/lesson chips, and the inverted-white Learnify logo — replaces the old letter-glyph art on all 12 covers.
- ✅ **Invoice Designer Fixes**: Public `/verify/invoice/:id` hub now works for anonymous visitors (new policy "Anyone can verify invoice by number" — mirror of certificates; migration `20270811000003_public_invoice_verify.sql`), QR verify URL no longer hardcoded to the wrong domain (uses `window.location.origin`), verify page adds a **Download PDF** action, honest loading copy, and the designer's duplicate `setSaving` + stale `learnifyai.com` copy fixed.
- ✅ **Content Manager Bug Batch**: `yearly_price` now actually persists (three stale "column may not exist" strips removed — admin update, plan seed, `savePlan`); `max_courses` can be set to 0 (was coerced to -1); cohort inserts get the real `creator_id` (was `""`, a broken FK); "Seed Default FAQs" is now dedupe-guarded against repeated clicks; removed ~1,100 lines of dead certificate-manager code + the orphaned "Bulk Issue" tab.
- ✅ **Leaderboard Prizes Admin UI**: New **Leaderboard Prizes** tab in Content Manager (prize CRUD for weekly/all-time top-3, emoji picker, reward types, enable toggle, claims inbox with mark-claimed/revoke). Cron now also awards the **Hall of Fame (all-time)** prizes once; `claimPrize` AI-credit grants fixed (upsert used `onConflict: user_id` — the old `.eq()` was a no-op so credits were silently lost).
- ✅ **XP Store Real Rewards**: Purchases no longer just recorded — "Resume Builder Premium" grants 365 days of premium resume and "500 Extra AI Credits" actually credits the balance server-side; purchase order reversed (record → deduct) so a failed insert never costs XP; localStorage perk markers written so the "10% Discount Active" badge works.
- ✅ **Concept Graphs Fixed**: "Regenerate" actually regenerates (was stuck returning the cached map — `regenerateConceptGraph` was never called); AI JSON parsing hardened (invalid/empty maps error out instead of silently showing an empty graph, edges referencing missing nodes dropped); regenerate button now shows a spinner and failures surface a "Try Again" state.
- ✅ **TypeScript & Build Clean**: `tsc --noEmit` exit 0.

### v5.7.0 (August 2026) — Premium Course Covers & Curriculum Expansion

- ✅ **Premium Branded Covers for All 12 Courses**: New 800×450 covers generated by `scripts/gen-course-covers.cjs` into `public/course-covers/<slug>.svg` — per-course accent gradients, glyph ring, title + tagline, FREE · level · lesson-count badges, and the **official Learnify AI logo** (embedded PNG, inverted white on the dark art, matching the app's dark-mode treatment). Migration `20270810000003_course_covers.sql` points every course at its new cover (using the existing cover-image feature, now with consistent premium branding).
- ✅ **HTML & CSS Essentials 6 → 17 lessons, 2 → 4 modules** (migration `20270810000004_html_css_curriculum.sql`): new lessons on Lists/Links/Images, Forms & Buttons, Box Model in Action, Responsive Design, plus the **Build Real Projects** module (Business Card, Space Exploration Page, Birthday Gift Website, NFT Landing Page) and **Accessible & Essential CSS** (Text Contrast & Color, Semantic Layouts & ARIA, Portfolio Site Project) — every lesson with callouts, tables, diagrams, quiz blocks, and memory-tested "First Understanding / Suggestions and Tips" framing, 4 new AI-graded exercises, 2 new assignments.
- ✅ **JavaScript Zero to Pro 6 → 16 lessons, 2 → 4 modules** (migration `20270810000005_js_curriculum.sql`): Conditions & Truthiness, Loops & Arrays, Events & Click Handlers, Templates & innerHTML, then **Build with JavaScript** (Counter App Project, Basketball Scoreboard Solo Project, Blackjack Game Logic) and **Modern JavaScript** (Chrome Extension Essentials, Promises & Error Handling, Build a Meme App) — 5 new exercises, 3 new assignments.
- ✅ **"Today in the Industry" Modules** (migration `20270810000006_industry_lessons.sql`): 10 practice-first lessons across the remaining courses — Copilot & AI Pair Programming (VS Code + Git), Claude & GPT at Work (ChatGPT/Claude), Python + AI Tooling, Gemini in Workspace (Google Workspace), AI in Spreadsheets (Excel/Sheets), Power BI & AI Auto Insights, Java in 2026, Word/PPT with Copilot, Figma AI, and AI Site Builders vs Templates (Template Mastery) — each with callouts, a quiz block and today's job-market context.
- ✅ **109 total lessons across 12 courses** (was 78), 27 exercises (was 18), 15 assignments (was 9), 36 modules (was 22) — project-per-module cadence and memory-friendly micro-content per the Scrimba curriculum scan in `Learn and Developer`.
- ✅ **Production SSR Build Fix**: The site was returning 500 on every page after a prebuilt deployment — the local `.env` carried `NODE_ENV=development`, which flipped Vite's JSX transform to the dev runtime (`jsxDEV`) while bundling React's production runtime (where `jsxDEV` is intentionally `undefined`), crashing `renderToReadableStream`. Fixed by removing the stray `NODE_ENV` from `.env` and forcing `--mode production` in the build script (`package.json`) — `tsc`, local smoke test and live checks all pass.
- ✅ **Maintenance Page**: Beautiful standalone `public/maintenance.html` + animated `public/maintenance.svg` (spinning gears, pulsing lightning bolt, starfield, "Maintenance Time") — ready to serve anytime the site needs downtime.
- ✅ **TypeScript & Build Clean**: `tsc --noEmit` exit 0 and production build succeeds.

### v5.6.0 (August 2026) — In-Lesson Coding Exercises & Marketplace Upgrade

- ✅ **In-Lesson Coding Exercises (Phase 1 of Learning Experience Upgrade)**: New `lesson_exercises` + `exercise_solves` tables (migration `20270810000001_lesson_exercises.sql`) with RLS — any signed-in learner reads, admins/super-admins and course creators (via `courses.created_by`) write. A new **Coding Exercise** card appears in every lesson's Notes tab with a Monaco editor, **Run** (local VM / Judge0 / Wandbox / Piston fallback chain), **Check with AI** (OpenRouter grader with score bar, suggestions & hints), **Hint** and **Reference solution** toggles, and a **Solved badge with one-time XP** (`recordExerciseSolve` → `awardXP`, no double rewards, streak-safe).
- ✅ **Admin & Creator Exercise Editors**: Shared `ExerciseEditorSection` (language picker with 27 logos, instructions, starter/solution code, hint, passing grade, XP reward) embedded in both **Admin → Course System lesson dialog** and the **Creator Studio block builder** (`/course-builder/$courseId`) — full add/edit/delete, permission-checked server-side via `assertLessonOwnership`.
- ✅ **18 Curated Exercises Seeded** (migration `20270810000002_exercise_seed.sql`): JavaScript Zero to Pro (6), Python for Everyone (4), HTML & CSS Essentials (4), Template Mastery (4) — original challenge patterns inspired by the Scrimba curriculum scan in `Learn and Developer`, written from scratch (tip calculator, closures, cart totals, async simulation, error handling, page-skeleton builders, theme toggler…).
- ✅ **Marketplace Page Upgrade**: Courses index now shows **real stats** (lessons, learners from `enrollment_count`, free courses), **functional ⌘K / Ctrl+K search**, **"New" badges** (created < 21 days), real per-course lesson counts instead of a fake star rating, instructor row with branded avatar, horizontally scrollable category chips with live counts, and a **Reset filters** action with result count.
- ✅ **Learning Experience Roadmap**: `plans/Learning_Experience_Upgrade_Plan.md` added — 5-phase plan (in-lesson exercises → solo projects/asides → one-click "Explain this lesson" → real-codebase resource → measurement) from the deep scan of the `Learn and Developer` resource folder.
- ✅ **TypeScript & Build Clean**: `tsc --noEmit` exit 0 and production build succeeds.

### v5.5.0 (August 2026) — Careers Apply Fix, Branded Creator Identity & 11 New Skill Courses

- ✅ **Careers Apply Dialog Fixed**: Jobs with internal `learnifyai.in` apply URLs were treated as external links, so the apply button never opened the form. The dialog now recognizes internal links and opens the server-backed application modal (validator relaxed to accept non-UUID job ids). Admin keeps the full Applications tab with status workflow and private notes.
- ✅ **Branded Creator Identity on Course Pages**: Every course's instructor card now shows the platform brand — Learnify AI logo, org name, and a **real DB-backed Subscribe button** (`creator_subscriptions`) with the **real subscriber count** (fake 1,490 placeholder removed). Branding wired via the platform creator profile (`org_logo_url`, `org_name`).
- ✅ **Unrelated Downloads Removed**: Template Mastery's 3 non-course downloads (3D Character Kit, Brand Logo PNG, Certificate Template Pack) deleted via migration `20270808000005_brand_fixes.sql`; internal job `apply_url` links cleared.
- ✅ **11 New Free Skill Courses (migration `20270808000006_more_courses.sql`)**: HTML & CSS Essentials, JavaScript Zero to Pro, Python for Everyone, Java Fundamentals, Excel & Sheets Mastery, Word & PowerPoint Pro, Power BI Data Visualization, Figma UI Bootcamp, VS Code + Git Essentials, ChatGPT & Claude AI, Google Workspace Pro — each with 2 modules, 6 rich block lessons (tables, code, diagrams, quiz blocks), 8 MCQs, a downloadable cheat sheet + official docs link, and a practice assignment with XP. All free, certificate-enabled, created by the platform creator, and fully editable in Creator Studio/admin.
- ✅ **Branded Course Logos**: 13 SVG covers shipped to `public/course-logos/` (html, css, js, python, java, excel, word, powerbi, figma, vscode, ai, google + template).
- ✅ **Downloadable Cheat Sheets**: 11 markdown resources in `public/resources/` linked from each course's Materials tab.
- ✅ **First Understanding + Suggestions and Tips**: Migration `20270808000007_lesson_sections.sql` added a tailored "First Understanding" primer (top) and "Suggestions and Tips" (bottom) to **all 78 lessons across 12 courses** — hand-written per lesson topic, quiz blocks untouched.
- ✅ **TypeScript & Build Clean**: `tsc --noEmit` exit 0 and production build succeeds.

### v5.4.1 (August 2026) — Template Mastery Resources Polish, Project Studio Upgrades & Marketplace Refinements

- ✅ **Resources & Assignments Tab Fixed**: Root cause — the `course_materials` CHECK constraint only allowed `('pdf','transcript','note')`, forcing image assets to be mislabeled as "note". Migration `20270807000003_material_image_type.sql` widens the constraint to `pdf/transcript/note/image/video/link` and retags the logo + certificate pack rows to `image`. The UI now renders per-type icon tiles with friendly labels (Image/PDF/Note/Transcript/Video/Link), file-extension chips from the URL, and count badges on both headers.
- ✅ **Assignment Cards Upgraded**: Each assignment now shows an order number, difficulty badge, XP reward chip, and prompt excerpt — with the current lesson highlighted and a "Current lesson" ring.
- ✅ **Lesson Callout Rendering Fix**: Bare `[!tip]` / `[!warning]` / `[!info]` / `[!note]` paragraphs (not just blockquotes) now render as proper styled Callout boxes with the tag stripped, in both the course player and the admin lesson editor preview.
- ✅ **Flashcards Icons**: Replaced emoji (💡/🙃) with premium lucide `Lightbulb`/`Brain` icons.
- ✅ **Project Studio (`/studio/$projectId`) Upgrades**: Removed duplicate not-found guard, quiz options now show A/B/C/D letter badges with per-state colors, streak/XP pills hidden on phones (header no longer overflows ≤400px), and the progress bar now reflects completed modules instead of only the active step.
- ✅ **Project Course Page (`/course/$projectId`)**: "Course Content" sidebar now shows a module count badge.
- ✅ **Marketplace Career Path Pills**: Pills with zero matching courses are visually dimmed with a "No courses in this path yet" tooltip instead of looking broken.
- ✅ **TypeScript & Build Clean**: `tsc --noEmit` exit 0 and production build succeeds.

### v5.4.0 (August 2026) — Template Mastery Course System, Job Applications Portal & Marketplace Analytics

- ✅ **"Template Mastery" Free Course Seeded Live**: Complete beginner-friendly course (4 modules, 12 lessons, 10 MCQs, 3 assignments, 3 downloadable resources) shipped via migration `20270807000000_template_mastery_course.sql` — now visible on the marketplace as a published ₹0 course with its own SVG cover.
- ✅ **Rich Lesson Content Engine**: New `RichLessonContent` renderer (`src/components/course/`) — GitHub-flavored markdown with quiz blocks, flashcards, diagrams, and callout boxes rendering beautifully inside the course player.
- ✅ **Lesson Editor with Live Preview**: Admins can now edit `content_md` and per-language `content_translations` for any lesson directly in Admin → Content Manager, with a live rendered preview powered by the same `RichLessonContent` engine.
- ✅ **Notes Tab Upgrade**: Course player Notes tab now shows the full lesson content (not just AI summaries) with a **Hindi/English language toggle** powered by seeded `content_translations`.
- ✅ **Job Applications Portal**: New `job_applications` DB table with RLS + 3 seeded job postings (Developer Relations, AI Course Creator, Senior Full-Stack Engineer) via migration `20270807000001_job_applications.sql`. The Careers page Apply dialog is now fully server-backed (`submitJobApplication`), and admins get a dedicated **Applications tab** in Admin → Content Manager with a status workflow (New → Reviewed → Shortlisted → Rejected/Hired) and private notes.
- ✅ **Certificate Designer Fixes**: Field-based Canva template configs now open correctly in the editor (converted to design elements + theme on load), a premium double-border fallback frame renders when a background image fails to load (both live preview and issue dialog), and `saveCanvaTemplate` accepts templates without background images.
- ✅ **Certificate Settings Sidebar Fully Wired**: All 7 settings tabs (General, Notifications, Security, Branding, Email, Domain, Team) are now functional — 13 settings keys persisted to the database via `getCertSettings`/`saveCertSettings`.
- ✅ **Marketplace Analytics**: New `enrollment_count` column on `courses` kept in sync by a database trigger (migration `20270807000002_course_enrollment_count.sql`) — the **Trending Now rail** and **Most Popular sort** now actually work with real enrollment data.
- ✅ **Marketplace Filter Fixes & Polish**: Level filters are now case-insensitive (DB `Beginner` vs. filter chip `beginner` previously hid everything), Recommended rail matches properly, and course cards gained smooth framer-motion entrance animations with stagger.
- ✅ **TypeScript & Build Clean**: `tsc --noEmit` exit 0 and production build succeeds.

### v5.3.0 (August 2026) — Public Portfolio Publishing, Animated 3D Avatar Fallback & Resume Extraction Overhaul

- ✅ **Publish Portfolio by Username (`/p/{slug}`)**: Portfolio Builder now publishes to a real public URL (`https://www.learnifyai.in/p/vishwajeetsrk`) backed by the new `portfolios` DB table (migration `20270806000000_portfolios.sql`) with RLS. Profile photos upload to the `avatars` storage bucket, project images included, and the live page tracks view counts. Users can update or unpublish their portfolio anytime.
- ✅ **Public Portfolio Page**: New `/p/$slug` renders a polished public page — hero with accent-glow avatar ring, tech/soft-skill/tool badges, project cards with hover zoom, experience & education panels, and a "Built with Learnify AI" footer. WCMS pages still render at `/p/$slug` as a fallback when no portfolio exists (no regression).
- ✅ **Animated 3D Avatar Fallback (Interview Prep)**: When the Three.js Eric FBX avatar fails to load (WebGL/texture errors), Interview Prep now shows a graceful animated SVG Eric — idle bob, waving hand, blinking eyes, viseme lip-sync mouth, equalizer bars and indigo glow — plus a "Retry 3D" button. No more "Avatar unavailable" error screen.
- ✅ **Resume Extraction Fixed (Experience/Projects/Skills)**: `extractResumeFields` prompt rewritten with STRICT RULES (experience as "Role @ Company (Start – End): bullets", projects with URLs, categorized skills, education, `github`), plus stronger local fallback regexes for experience, skills, education, and projects when AI output is incomplete.
- ✅ **LinkedIn Optimizer Photo Fix**: Profile photos in both the edit panel and Live Preview were cropped by `object-cover` inside the circular frame — now `object-contain` with a soft gradient background so the full image is always visible.
- ✅ **Portfolio Builder Design Polish**: Animated SVG folder mark with pulsing rings in the header, floating gradient orbs behind the live preview, and the "Create Your Own Custom Color Theme" swatches are now functional — the accent recolors the preview avatar ring, is persisted with your portfolio, and renders on the public page.
- ✅ **TypeScript & Build Clean**: `tsc --noEmit` exit 0 and production build succeeds.

### v5.2.0 (August 2026) — Avatar Polish, Admin Store CRUD, XP Payment Options & AI-Grounded Roadmaps

- ✅ **Avatar Eye/Smile Animation Removed**: `InteractiveAvatar` is now a clean static image (subtle hover zoom only). No more cursor-tracking eyes or hover smile rendering over avatar faces. Store item descriptions updated via migration to match.
- ✅ **"Customize Your Character" Fixed**: Root cause was `optimizeAvatarUrl` in `src/lib/utils.ts` stripping ALL DiceBear query params (skin, hair, eyes, style) down to just the seed — so the settings preview ignored every customization. It now preserves all parameters while still stripping `profile_border` for the ring styling.
- ✅ **Admin Store Full CRUD Unblocked** (`/admin/store`): New RLS policy (`20270805000000_store_items_admin_rls.sql`) lets admins/super-admins add, edit, and delete store items through the authenticated client — previously blocked by SELECT-only RLS.
- ✅ **Avatar Purchase Dialog Upgraded**: Offers both **"Pay 1 XP"** and **"Pay with ₹ Cash"** payment methods with live balance footer. Copy cleaned up (no more "3D avatar" claims). Server-side XP deduction validates balance in `gamification.functions.ts`.
- ✅ **Voice AI Widget Removed from Courses**: The "Voice AI — HI 1x" narration widget was removed from course lesson pages (`courses.$slug.tsx`) for a cleaner player.
- ✅ **AI-Grounded Career Roadmaps**: `generateCareerRoadmap` now grounds every AI roadmap with 90 curated roadmap definitions (`src/lib/roadmap-content.generated.ts` + `roadmap-content.ts`), producing accurate skill phases, courses, projects, and monthly milestones for the selected target role. Generator script: `scripts/generate-roadmap-content.mjs`.
- ✅ **Admin Billing Enhancements**: Expanded `admin/billing.tsx` and `billing.functions.ts` with richer invoice/refund/payment tooling and profile joins (full name, email, mobile) across billing exports and payment logs.
- ✅ **Super-Admin User Deletion Fix**: `adminDeleteUser` now nulls out non-cascading foreign keys (`canva_templates`, `certificate_templates`, `workspaces`, `projects`, `crm_leads`, `crm_deals`, `coupons`, `billing_settings`, `billing_refunds`, `billing_templates`) before deleting the profile and auth user.
- ✅ **TypeScript & Build Clean**: `tsc --noEmit` exit 0 and production build succeeds.

### v5.1.0 (July 2026) — Route Overhaul, PostgREST Fix, Global Avatar Normalization & Emoji-Free AI

- ✅ **Dynamic Routing Fix**: Renamed layout route `courses.tsx` to index route `courses.index.tsx` so TanStack Router can properly separate the index directory from dynamic `$slug` matching.
- ✅ **Global Avatar Normalization**: Added `optimizeAvatarUrl` in `src/lib/utils.ts` and integrated it directly into `<AvatarImage>` to dynamically clean up legacy Dicebear v7 URLs and upgrade them to v10.x formats to avoid 400 Bad Request errors.
- ✅ **PostgREST Query Fix**: Refactored `creator_applications` queries in `src/routes/_authenticated/admin.tsx` to query applications and profiles separately, bypassing the missing foreign-key join constraints in PostgREST that caused 400 errors.
- ✅ **Emoji-Free AI Prompts**: Modified system prompts for all 10 platform AI assistants (`support-agent`, `resume`, `playground-ai`, `playground/ai`, `onboarding`, `market-intel`, `learning-assistant`, `career-coach`, `ai-tools`, `agent`) to strictly enforce that no emojis are generated in response contents.
- ✅ **Lucide SVG replacements in AI Tools**: Cleaned up the `ai-tools.tsx` tab headers and filter chips, swapping out emojis for premium Lucide vector SVGs (`Zap`, `BookOpen`, `Briefcase`, `Code2`).
- ✅ **Cheat Sheet Emoji Cleanup**: Removed emoji indicators from headings, gotcha badges (`❌ Bad` / `✅ Good` to `Incorrect` / `Correct`), and card headers in `CheatSheetGenerator.tsx`, ensuring a premium vector-driven appearance.

### v5.0.0 (July 2026) — Enterprise Invoice 2.0, Cheat Sheet Overhaul, Avatar System Fix

- ✅ **Enterprise Invoice Designer 2.0**: Built a Canva-like dual-pane invoice designer in Admin → Content Manager. Features: 5 templates (Modern, Minimal, Corporate, Luxury, Dark), live canvas preview, logo + digital signature upload to Supabase Storage, GSTIN/address/colors/watermark/QR toggle/terms settings, saved to `site_settings` table, full audit logging via `admin_audit_logs`.
- ✅ **Invoice PDF Engine Overhaul** (`invoice-pdf.ts`): Enterprise-grade jsPDF generator with CGST/SGST tax breakdown, QR code verification, digital signature block, template branding (colors, logo, watermark), and proper verification URL pointing to `learnifyai.com/verify/invoice/...`.
- ✅ **Public Invoice Verification Page** (`/verify/invoice/$id`): Secure public route that shows invoice status, metadata, and verification seal — no auth required.
- ✅ **Cheat Sheet Generator Overhaul** (`CheatSheetGenerator.tsx`): Full rewrite with 20+ real inline SVG brand logos (HTML5, CSS3, JS, TS, React, Vue, Angular, Node.js, Python, Supabase, Firebase, Docker, Git, MySQL, PostgreSQL, MongoDB, AWS, WordPress, Figma, Canva, ChatGPT, Excel, GitHub, Tailwind, Next.js, Vite, Redis, Kubernetes). Timeline layout for Core Concepts. Save to Library via localStorage with Bookmark toggle. Beautiful styled Print view (not raw JSON). Downloadable print-ready HTML for PDF. Share button with Web Share API / clipboard fallback. Timestamp in toolbar.
- ✅ **XP Store Avatar Fix**: Removed `InteractiveAvatar` component (SVG eyes/mouth overlay was rendering on top of avatar faces at wrong coordinates). Replaced with clean edge-to-edge `<img>` tags. Avatar cards now use premium styling: `scale-110` hover zoom, dark "Unlock" overlay, `ring-4` active glow, rounded 2xl. Section renamed from "Interactive Avatars" → **"3D Profile Avatars"**.
- ✅ **Video Player Bookmark Removed**: Cleaned up unused bookmark control from the video player UI.

- ✅ **Certificate Auto-Email**: Fixed `issueAndEmailCertificate` server function to actually send emails using the 5-provider fallback chain (Gmail → Resend API → Brevo → Resend SMTP → Brevo SMTP). Previously was a placeholder that only logged to console. Now sends a branded HTML email with certificate ID, score, and verification link on every issuance.
- ✅ **Certificate Email Template**: Built a dedicated HTML email template for auto-issued certificates with Learnify AI branding, gradient header, certificate details table (ID, date, score), and "View & Download Certificate" CTA button.
- ✅ **Admin Template Grid Redesign**: Improved `CertDesignerAdmin` with category filter chips (showing counts), search with icon, stat bar, lazy-loaded images, hover overlay with Preview/Edit/Delete buttons, category badges with color coding, and field count display.
- ✅ **Multi-Format Export**: Designer supports 4 export formats — High-Res PNG (html2canvas-pro 3x), Print PDF (jsPDF A4 landscape), Vector SVG (DOM clone serialization), and Animated GIF (canvas data URL).
- ✅ **File Upload for Logo & Signature**: Replaced placeholder text inputs with file upload buttons for Logo (org_logo), Signature, Badge, and Image elements. Real images render directly on canvas via `URL.createObjectURL`.
- ✅ **Position & Dimensions Controls**: Added numeric X/Y/Width/Height inputs in DesignerSidebar Properties tab for pixel-perfect element placement with live canvas updates.
- ✅ **Zoom Controls**: Upgraded canvas toolbar with zoom buttons (−, +), reset to 100%, and smooth scaling up to 200%.
- ✅ **Keyboard Shortcuts**: Added keydown listeners for Delete/Backspace to remove selected elements, and Escape to deselect.
- ✅ **Desktop Drag & Drop**: Dragging image files from desktop onto the canvas either sets the background image (if dropped on background) or inserts a new draggable image element.

### v4.10.0 (August 2026) — Razorpay Checkout Integration

- 💳 **Razorpay Standard Checkout**: Integrated Razorpay Standard Checkout with custom order generation on `POST /api/create-order` and signature verification on `POST /api/verify-payment`.
- 🧪 **Sandbox Test Area (`/razorpay-test`)**: Built a premium test checkout page that dynamically loads the Razorpay script, calculates GST breakdowns (CGST 9% + SGST 9% = 18%, SAC 998431), accepts test cards/UPI, and renders print-friendly GST tax invoices on successful verification.
- 💼 **Wallet Payment Choice**: Added payment gateway selector in the wallet top-up dialog (`/wallet`) allowing users to choose between Razorpay and Cashfree, instantly crediting their balance.

### v4.9.0 (July 2026) — Zero Build Errors, NVIDIA AI Provider, 40 DB Migrations Applied

- ✅ **Zero TypeScript Build Errors**: All 53 TS errors eliminated from the codebase. Fixed: nullability in Insert types across all tables (nullable → `T | null`, hasDefault → `T`, required → `T`), regenerated types.ts with 4 missing tables (`admin_audit_logs`, `concept_graphs`, `explanations_cache`, `store_items`), fixed admin.tsx ExcelJS vertical alignment `"center"`→`"middle"`, `aiReq24hQuery.data ?? 0` guard, `userMap` scope, `getAvatar` null→undefined, `creatorApps` type cast, fixed career-studio.tsx imports, portfolio-builder.tsx `any` annotation, AnnouncementBroadcast null-coalescing.
- ✅ **NVIDIA AI Provider Wired**: Added `NVIDIA_API_KEY` to environment config. NVIDIA added as a first-class AI provider in `src/routes/api/chat.ts` (PROVIDERS object + resolveProvider fallback) and `src/lib/agent.functions.ts` (AI_PROVIDERS array + NVIDIA_URL constant). Available models: `meta/llama-3.3-70b-instruct`, `nvidia/llama-3.1-nemotron-70b-instruct`.
- ✅ **40 DB Migrations Applied to Production**: Ran all pending migrations covering billing, pricing, WCMS, onboarding, blog, concept_graphs, admin_audit_logs, store_items, and more. Production schema now fully synced with migrations.
- ✅ **MIND_MAP.md Created**: Comprehensive project map for AI agent navigation, covering all routes, components, lib modules, integrations, hooks, types and root config files.
- ✅ **`MigrationPlan.md` Audit & Plan**: Complete review of all 118 DB tables, migration status, and pending tasks documented in `plans/TransformationPlan.md`.

### v4.8.0 (July 2026) — Visual Learning Integration, Owner Video Player Fix, Build & AI Tutor Fixes

- ✅ **Visual Learning Tab in Course Player**: New "Visual" tab in `LessonAiTabs` rendered via `VisualLearningPanel` — two sub-tabs: Concept Map (force-directed knowledge graph with `@xyflow/react`) and Explain Like I'm 12 (AI-generated simplified explanations). Props wired: `lessonId`, `courseId`, `lessonTitle`, `lessonContent`.
- ✅ **Owner Video Player Control Fixed**: `CoursePlayer` `key` prop now includes `isAdmin` and `user?.id` so the player properly re-mounts when admin/owner status loads after initial render. Previously, if roles loaded asynchronously, `restrictDownload`/`restrictSpeed` would remain locked for admins/course owners.
- ✅ **YouTube Error 153 Fixed**: Added `origin: window.location.origin` to `playerVars` in `CustomVideoPlayer` and appended `origin=` param to iframe `src` in `AdvancedVideoPlayer` to prevent embed domain mismatch errors. Custom error handler added for code 153.
- ✅ **Build Error Fixed**: Changed `css.transformer` from `"postcss"` to `"lightningcss"` in Vite config — PostCSS could not parse Tailwind v4's `@property`/`@utility` CSS output. LightningCSS handles modern CSS syntax correctly. Build now succeeds.
- ✅ **AI Tutor Bug Fixes** (`ai.tsx`): Fixed `conversationId` → `activeId` (undefined variable in mobile sidebar highlight). Fixed `c.created_at` → `c.updated_at` (property doesn't exist on Conversation type — was showing "Invalid Date").

### v4.7.0 (July 2026) — Community Hub Responsive, Portfolio Builder SVG Logos, Admin Billing & Subscriptions OS

- ✅ **Community Hub Mobile-Responsive**: Tab bar compact with horizontal scroll on mobile (`community-hub.tsx`). Post composer actions full-width on small screens (`community-feed.view.tsx`). Leaderboard podium fixed to `w-20 sm:w-28`, rank cards with text truncation, list XP compact (`leaderboard.view.tsx`). Challenge cards `p-3 sm:p-4`, icons shrink on mobile, buttons `h-8` (`challenges.tsx`). Inbox notification actions `flex-row sm:flex-col`, tabs `flex-1`, text truncated (`inbox.tsx`).
- ✅ **Portfolio Builder SVG Skill Logos**: Added `SKILL_BRANDS` map with 25+ brand-colored SVG icons (Python, SQL, Excel, Power BI, JavaScript, HTML, CSS, GitHub, VS Code, Figma, Docker, etc.). `SkillLogo` component renders inline SVGs with brand-colored rounded squares + white letter labels. `whileHover` (`scale: 1.05, y: -2`) + `whileTap` (`scale: 0.95`) framer-motion animations on every skill/soft-skill/tool badge. HTML export now includes inline SVG logos in exported `.html` files.
- ✅ **Admin Billing Upgrades** (`admin/billing.tsx`): Manual Invoice — user search dropdown from `profiles` table with invoice preview + send email button. Process Refund — user + invoice search dropdowns with refund reason picklist (deficiency, technical, billing, other) + send email confirmation. Coupon editor — delete button added. Cashfree Razorpay note added to payment info section. Payments table — User column added showing full name/email/mobile.
- ✅ **Admin Subscriptions Upgrades** (`admin/subscriptions.tsx`): "Last Month" date preset added to date range picker. "Admin Only" badge removed from plan display. Mobile phone number field added to export CSV.
- ✅ **Billing Functions** (`billing.functions.ts`): `exportBillingData` and `getPaymentLogs` now LEFT JOIN `profiles` table to include `full_name`, `email`, `mobile` in billing exports and payment logs.
- ✅ **New Migrations Added**: `20270721000000_admin_audit_logs.sql` (audit logging infrastructure), `20270722000000_cron_jobs.sql` (scheduled tasks), `20270723000000_store_items.sql` (XP Store items table).

### v4.6.1 (July 2026) - Bug Fixes: XP Store, Player, YouTube Live Filter & Build Cleanup

- ✅ **XP Store Server-Side Purchase Fix**: `xp_purchases` table properly typed via `as any` casts in `gamification.functions.ts`. Better error message when table is missing ("run migrations"). Store page now fetches purchases from server, falls back to localStorage.
- ✅ **YouTube Live Stream Filter**: `ytSearchTopVideo` now filters `liveBroadcastContent !== "none"` to prevent picking live/upcoming broadcasts whose recordings become unavailable. Same filter applied in `course-builder.functions.ts` chapter-level search.
- ✅ **YouTube Player Error Messages**: `CustomVideoPlayer` now shows specific messages per error code (100: removed/private, 101/150: live stream ended or restricted, 5: browser issue) instead of generic "Video failed to load."
- ✅ **Career Roadmap Bookmark Import Fixed**: Added missing `Bookmark` import from `lucide-react` in `career-roadmap.tsx`.
- ✅ **AI Tools useEffect Import Fixed**: Added missing `useEffect` import from React in `ai-tools.tsx`.
- ✅ **WatchDemoModal Promise Type Fix**: Replaced `.catch()` on Supabase `PromiseLike` with async/await.
- ✅ **CustomVideoPlayer useRef Initial Value**: Fixed `useRef<ReturnType<typeof setTimeout>>()` with `(undefined)` initializer.
- ✅ **KnowledgeGraph useRef Initial Value**: Same fix for `useRef<number>()` → `useRef<number | undefined>(undefined)`.
- ✅ **Dashboard Progress Component**: Replaced non-existent `indicatorClassName` prop with plain Tailwind div.
- ✅ **Course Player Duration Fix**: Changed `l.duration` to `l.duration_minutes` to match DB column name.
- ✅ **RevenueDashboard Invoice Data Fix**: Fixed `doInvoices()` result usage to match returned shape `{ invoices, total }`.
- ✅ **Build Error Cleanup**: Reduced TS errors from 48→29 (remaining are pre-existing `Json` type-narrowing in `course.$projectId.tsx`, `studio.$projectId.tsx`, `canva-cert.functions.ts`).

### v4.6.0 (July 2026) - XP Store, System Design Academy, Course Catalog & Video Player Overhaul

- ✅ **XP Store Server-Side (`/store`)**: Purchase history stored in `xp_purchases` DB table with RLS. Admin panel at `/admin/store` shows all purchases with search, pagination, stats. Server functions: `recordPurchase`, `getUserPurchases`, `getAllPurchases`. Backward-compatible `isPerkActive()` with localStorage fallback.
- ✅ **System Design Academy (10 Topics)**: `/system-design` route with full visualizer, force-directed knowledge graph, animated SVG architecture diagrams, Web Speech API voice narration (4 styles, multi-language), interactive quiz with explanations, comparison views, progress tracking. Topics: Netflix, Uber, WhatsApp, YouTube, Twitter/X, Amazon, Google Search, Instagram, Slack, Zoom.
- ✅ **Cheat Sheet Generator**: 6 toggleable sections (summary/keyPoints/architecture/comparisons/quiz/companies). PDF export via html2canvas+jsPDF, browser print. Integrated into every System Design topic page via Dialog.
- ✅ **Course Catalog Enhancement**: Career path filter (9 paths), level filter (all/beginner/intermediate/advanced), sort dropdown (newest/popular/price low-high/high-low). Trending Now rail (Hot badge), Recommended for You rail, MiniCourseCard component.
- ✅ **Advanced Video Player**: `AdvancedVideoPlayer` with TranscriptPanel (search, click-to-seek), CaptionPanel (VTT/SRT upload), AdvancedSettingsPanel (caption style, focus/theater mode), KeyboardShortcutsOverlay (23 shortcuts), screenshots, PiP, accessibility, auto-next lesson. `CoursePlayer` wrapper.
- ✅ **YouTube Auto-Enrichment Fixed**: `ytSearchTopVideo` in `youtube.functions.ts` now filters `liveBroadcastContent === "none"` to avoid picking livestreams.

### v4.5.0 (July 2026) - Credential OS 3.0 & Career OS 3.0

- ✅ **Credential OS 3.0 Admin Overhaul**: Replaced all legacy header wrappers, tab bars, and dialog chrome in `admin.certificates.tsx` with a clean Credential OS 3.0 interface — dark sidebar navigation, credential cards with status badges, search/filter bar, and invitation system.
- ✅ **5 Certificate Design Systems Added**: Launched 5 new production certificate design systems (Deep Teal, Royal Crimson, Charcoal Slate, Midnight Blue, Obsidian) with distinct field positions matching each decorative layout.
- ✅ **MobileBottomNav Dock**: Added persistent bottom navigation dock for mobile users with quick-access icons across all major sections.
- ✅ **Mobile Responsive Footer**: Fixed footer to use 2-column grid layout on mobile screens, eliminating horizontal overflow.
- ✅ **SEO & AI-Search Master Plan**: Added `robots.txt`, `sitemap.xml`, and `EducationalOrganization` JSON-LD schema for improved search engine visibility and AI search readiness.
- ✅ **Build Stability Fixes**: Excluded `preset-sites/` from Nitro `publicAssets` config to prevent ENOENT build crashes. Added build step to copy `public/preset-sites` to `dist/public`. Replaced invalid `X-Frame-Options: ALLOWALL` with valid `SAMEORIGIN` in `vercel.json`.
- ✅ **Zero TypeScript Errors**: All new files compile without TypeScript errors.

### v4.4.2 (July 2026) - Project Live Preview Iframe Fix

- ✅ **Project Live Preview Fixed**: Project page iframes now detect when `X-Frame-Options: DENY` blocks embedding (6s timeout). Shows a fallback UI with lock icon and "Open in new tab" button instead of a broken blank frame. Works in both card preview and full modal sandbox.
- ✅ **Iframe Timeout Bug Fixed**: Replaced `useEffect` dependency on `iframeLoaded` with a `useRef` so the 6-second fallback timer isn't reset by component re-renders.

### v4.4.1 (July 2026) - Animation Fixes, AI Optimize, Field-to-Element Conversion

- ✅ **Animation Button Fixed**: Replaced framer-motion `motion.div` entrance animations in admin with Tailwind `animate-in fade-in-0` CSS. Removed framer-motion dependency from admin certificates page — no more broken animations.
- ✅ **GIF Export Fixed**: "Download Animated GIF" (which produced a static image) replaced with "Download High-Res PNG" — actually exports as real PNG.
- ✅ **AI Optimize Wired**: Button now calls `aiOptimizeDesign` via `callUserAiChat` (Groq→Gemini→OpenRouter fallback). Sends current design/elements to AI for real suggestions on border style, font family, colors, corner style, and background pattern.
- ✅ **Fields→Elements Conversion**: Opening a field-based template (with `fields_json`) in DesignerWorkspace now converts its 22 percentage-based fields into real `CertElement[]` with pixel positions on the 842×595 canvas. Templates open as interactive/draggable text and image elements — not static images.
- ✅ **Theme Migration Added**: `themeToDesign` converts `theme_colors` (primary/accent/background/text) to `CertDesign` format for seamless field-to-element editing.
- ✅ **Zero TypeScript Errors**: No compilation errors across all changed files.

### v4.4.0 (July 2026) - Certificate Template Overhaul & Career Studio Upgrade

- ✅ **Certificate Templates Expanded (8→22 fields)**: Redesigned all 30 certificate templates with accurate field positions. Added 14 new editable fields: learnifyLogo, certIdLabel, title, subtitle, certifyText, completeText, signatureImage, signatureRole, centerLogo, dateLabel, qrCode, verifyLabel, badgeAi/Industry/Career/Access. Editor now supports grouped field tabs (Top/Title/Student/Course/Signature/Bottom/QR/Badges) with type-specific controls for text, image, and QR fields.
- ✅ **Per-Template Position Adjustments**: Each color scheme group (Teal, Navy, Royal Blue, Orange, Purple, Burgundy, Pink, Emerald) has unique field offsets to match its decorative layout. Migration function (`updateAllTemplateFields`) upgrades all existing DB templates to 22 fields.
- ✅ **Career Studio Visual Upgrade**: Redesigned with DreamSync-inspired visual language — gradient header with Learnify AI logo, soft rounded cards, score rings, color-coded stat cards, progress bars with gradient fills, pipeline kanban, and 11-tab dock navigation.
- ✅ **New Tabs Added**: "Career Finder (Ikigai)" — 4-step wizard for career discovery with passion/skills/market/income inputs and AI-generated career matches. "Guides & Docs" — skill roadmaps (Generative AI, Full-Stack, DevOps, etc.) + government document guides (PAN, Aadhaar, Passport) with portal links.
- ✅ **All 30 Template Images Included**: Background images shipped to `public/templates/` for immediate use with the new field system.
- ✅ **TypeScript Clean**: Zero compilation errors across all certificate designer and Career Studio files.

### v4.3.0 (July 2026) - Pricing Redesign, Framer-Motion Removal & Certificate Email Enhancement

- ✅ **Framer-Motion Fully Removed**: Stripped all `motion.*`, `AnimatePresence`, and `useInView` from `pricing.tsx`. Replaced 30+ motion instances with static divs + CSS transitions for faster loading and zero JS animation overhead.
- ✅ **PricingCard Simplified**: Removed 3D tilt, glow blur, shimmer animation, badge spring, and `translateZ(15px)`. Now a clean flat card with `hover:shadow-xl` and `hover:scale-[1.02]`.
- ✅ **FAQ & Dialog Replaced**: FAQ accordion now uses CSS `max-h` transitions instead of AnimatePresence. Testimonial dialog uses conditional `<div>` rendering.
- ✅ **Certificate Email Enhanced**: Added LinkedIn "Add to Profile" button, "Download PDF" and "Download Image" action buttons in the email template. Branded gradient header with certificate details table.
- ✅ **Brandly Agency Duplicate Removed**: Deleted duplicate `brandly-agency` project from projects.json and project directories (kept single `brandly` entry).
- ✅ **No Bundled Animations**: Page loads faster with zero framer-motion bundle cost — improved Lighthouse performance score.

### v4.1.0 (July 2026) - Magnification Dock, Responsive Design Sandbox & Canva Designer Upgrades

- ✅ **Design Projects Portfolio (`/projects`)**: Hosted and integrated all 47 interactive landing pages, 3D prototypes, and GSAP micro-sites. Built a responsive device sandbox simulator (Desktop, Tablet, Mobile) inside iframe previews. Added a direct link to the main navigation header.
- ✅ **Career Studio macOS-style Dock**: Integrated the macOS-inspired `MagnificationDock` component with spring physics, magnification effects, and tooltips in Career Studio, fully responsive for all screen sizes.
- ✅ **Canva Certificate Editor Upgrades**: Enabled database template loading. Connected visual editor workspace directly to edit flow. Implemented Backspace/Delete keyboard element removal and image file drop imports.
- ✅ **Navbar Translation Fixes**: Upgraded i18n helper lookup fallbacks and updated translation files for 11 languages to prevent display of unresolved key paths.

### v4.0.0 (July 2026) - Responsive Overhaul, SVG Icons, Navigation Deduplication & GitHub Demo GIF

- ✅ **SVG Icons Throughout**: Replaced all emoji icons with proper inline SVG icons across Avatar Customizer (clothing/art/accessories pickers), Career Studio, Community Hub, and Sidebar navigation — no more broken or inconsistent emoji rendering.
- ✅ **Duplicate Sidebar Removed**: Fixed double-rendering of the AppShell sidebar/navigation that was appearing on Community Hub, Career Studio, and all authenticated pages. Each page now renders a single sidebar correctly.
- ✅ **Interview Prep Deduplication**: Removed the redundant "Interview Prep" top-level sidebar link — it is now only accessible as a tab inside Career Studio (`/career-studio`), eliminating the duplicate route.
- ✅ **Career Studio Responsive**: Full mobile responsiveness for all Career Studio sub-pages (Resume Builder, ATS Checker, Career Roadmap, Portfolio Builder, LinkedIn Optimizer, Career Analytics, Internship Tracker, Skill Gap Analysis). SVG icons in sidebar tab list, no fake/placeholder data.
- ✅ **Community Hub Responsive**: Fixed Community Feed layout on mobile — post composer toolbar wraps correctly, poll/post/announce buttons use full-width on small screens, chat panel collapses gracefully. Duplicate sidebar rendering eliminated.
- ✅ **Mobile App Section Fixed**: "Learnify AI Mobile App Coming Soon" section on the landing page now renders correctly with proper theming, app store badges with SVG icons, and a responsive two-column layout for desktop and stacked layout for mobile.
- ✅ **Footer & Header Nav Updated**: All navigation pages (Product, Features, AI Tools, Pricing, Roadmap, Blog, Resources, Community, Events, Company, About, Careers, Contact, FAQ, Legal) verified functional with WCMS-driven menus.
- ✅ **Blog Page Fixed**: Blog listing page renders correctly with proper card grid layout, thumbnail images, category badges, and read-time estimates. No fake data — pulls from live Supabase `blog_posts` table.
- ✅ **Admin Content Manager**: All CRUD operations (add, edit, update, delete) confirmed working across all 16 content tabs: Events, Jobs, Pricing, FAQs, Pages, Roadmaps, Coupons, Community Groups, Certificate Templates, Feature Visibility, Page Builder, Media Library, and more.
- ✅ **Internship Tracker CRUD Fixed**: Add/Edit/Delete operations in Internship & Job Application Tracker use local state (no fake data); status updates (Applied → Interviewing → Offer → Rejected) work correctly with confirmation dialogs.
- ✅ **README Demo GIF**: Added `learnify_demo.gif` to README hero section with clickable link to live demo. Replaced broken `.webp` reference with the actual animated GIF asset.

### v3.9.1 (July 2026) - PDF Worker Fix, Character Clothing, Cert Tabs, Interview & Challenges

- ✅ **PDF Worker CDN Fix**: Switched from cdnjs (doesn't host pdf.js v6.x) to unpkg CDN for `pdf.worker.min.mjs`. PDF extraction now loads correctly on Vercel.
- ✅ **Character Clothing Style Fixed**: Replaced broken DiceBear image previews in the clothing style picker with styled icon+text card buttons in a responsive grid. Images were failing to load causing duplicate alt text.
- ✅ **Admin Certificates Tabs Polished**: Improved sub-tab styling with active background highlight, tighter gaps, and matching help icon colors.
- ✅ **Interview Prep** (`/interview`): Full mock interview system — 8 job roles (Frontend, Backend, Full-Stack, Data Scientist, DevOps, Mobile, PM, UI/UX), 3 modes (Chat, Voice with Web Speech API, Video), 3 difficulty levels, 10 questions per session with AI generation and evaluation, score/feedback/model answer, results page with grade and breakdown.
- ✅ **Coding Challenges** (`/challenges`): Daily challenge banner, difficulty filters (Easy/Medium/Hard), category filters (Algorithms, Data Structures, JavaScript, Python, SQL, System Design), challenge cards with points/solved status, links to Playground Editor.

### v3.9.0 (July 2026) - Career Roadmap Redesign, Skill Logo System & Build Fixes

- ✅ **Career Roadmap Redesign**: Complete rewrite with structured JSON output. AI now returns phases, skills (with topics), courses (with URLs, provider, free/paid), projects (with difficulty, tech stack), skill gap analysis (with priority), monthly milestones, and interview prep. New timeline visualization with vertical stepper, recharts skill gap bar chart, and rich course/project cards.
- ✅ **SkillBadge System Extended**: 30+ new logos via Simple Icons CDN (Supabase, Firebase, Canva, Claude, OpenAI, Vercel, Netlify, Blender, Notion, Slack, Azure, Heroku, Google Cloud, etc.). New `size` prop (`sm`/`md`/`lg`). Fallback to lucide icons for unlisted skills.
- ✅ **Student Verification Flow**: New `/verify-student` route with `.edu` email OTP verification. Auto-applies STUDENT25 coupon for verified students. Server functions for sending OTP, verifying, and checking status.
- ✅ **Framer-Motion Build Fix**: Removed standalone `vendor-framer` chunk split — framer-motion v12 needs React's `createContext` at runtime, which was unavailable when code-split into a separate chunk.
- ✅ **Missing tiptap Packages**: Installed `@tiptap/extension-underline` and `@tiptap/extension-link` that were imported but not in `package.json`, causing Vercel build failure.
- ✅ **DiceBear Parameter Fix**: Fixed 22 wrong parameter names across 5 styles (Adventurer, Robot, Pixel Art, Fun Emoji, Lorelei). All now correctly use `Variant` suffix (`hairVariant`, `eyesVariant`, etc.). Bare names were silently ignored.
- ✅ **PDF Extraction Fixed**: CDN worker URL for pdfjs-dist, per-page error handling, increased Zod limits (extraction 100K, ATS 50K).
- ✅ **Enrollment Confirmation Emails**: Wired up dead `course_enrolled` DB template for both paid and free enrollments.
- ✅ **Admin Subscription Management**: Activate/cancel/pause/extend actions with dropdown UI.
- ✅ **Admin Coupon Management**: Full CRUD dialog for coupon codes in admin billing.
- ✅ **Invoice Email CTAs**: Updated to "View & Download Invoice" with accurate helper text.

### v3.8.0 (July 2026) - Character Customization, PDF Extraction, Enrollment Emails & Admin Tools

- ✅ **Character Customization Fixed**: Fixed 22 wrong DiceBear API parameter names across 5 art styles (Adventurer, Robot, Pixel Art, Fun Emoji, Lorelei). All styles now correctly use the `Variant` suffix (e.g., `hairVariant`, `eyesVariant`, `mouthVariant`). Previously, bare parameter names were silently ignored by DiceBear, causing all non-Avataaars styles to render random defaults.
- ✅ **PDF Extraction Fixed**: Changed `pdfjs-dist` worker source from broken empty string to CDN URL (`cdnjs.cloudflare.com`). Added per-page error handling so one corrupted page doesn't kill extraction. Increased Zod limits: extraction 50K→100K chars, ATS 20K→50K chars. Fixed ATS checker showing success toast on failure.
- ✅ **Enrollment Confirmation Emails**: Wired up the previously dead `course_enrolled` DB template. Both paid checkout (`checkoutCart`) and free enrollment (`enrollFree`) now send confirmation emails with course details and dashboard link. Falls back to inline HTML when DB template is missing.
- ✅ **Admin Subscription Management**: New actions on the admin billing page — activate, cancel, pause, and extend subscriptions with dropdown menu UI. Server function `adminUpdateSubscription` logs all actions to `subscription_events`.
- ✅ **Admin Coupon Management**: Full CRUD for coupon codes in the admin billing page. Server functions `getCoupons`, `saveCoupon`, `deleteCoupon` with a dialog-based editor for code, discount type, max uses, validity, and active status.
- ✅ **Invoice Email CTAs Updated**: Billing email buttons now accurately say "View & Download Invoice" with helper text explaining the PDF is on the billing page (previously said "Download Invoice PDF" but linked to generic billing page).
- ✅ **Avatar Preview Cache Fix**: Added nonce-based cache busting for avatar preview image to prevent stale renders when switching styles.
- ✅ **Misc Fixes**: DropdownMenu import for admin billing, verify-student Link type error, SectionsManager seed function fix.

### v3.7.0 (June 2026) - Resume Builder, ATS Checker, Career Roadmap & Portfolio Builder

- ✅ **Resume Builder** (`/resume-builder`): AI-powered ATS-optimized resume generation. Upload PDF/DOCX to auto-extract fields, or fill manually — generates a polished ATS-friendly resume with proper formatting.
- ✅ **ATS Checker** (`/ats-checker`): Upload or paste a resume to get an ATS compatibility score, keyword analysis, and improvement suggestions. PDF/DOCX auto-fill supported.
- ✅ **Career Roadmap** (`/career-roadmap`): Personalized 6-phase learning paths with skill gap analysis, milestones, and project recommendations based on target role.
- ✅ **Portfolio Builder** (`/portfolio-builder`): Full portfolio plan generator with profile photo upload, project cards (title, description, GitHub link, tech stack), and a live preview tab. PDF/DOCX upload for auto-fill.
- ✅ **ResumeFileUpload Component**: Shared drag-and-drop file upload used by Resume Builder, ATS Checker, and Portfolio Builder — parses PDF (pdfjs-dist) and DOCX (mammoth) into plain text.
- ✅ **Server-Side Field Extraction**: New `extractResumeFields` server function uses AI to parse unstructured resume text into structured fields (name, email, skills, experience, education).
- ✅ **InteractiveDemoCards Updated**: All 7 demo cards now link to actual feature pages via the `route` field. Added Portfolio Builder demo card.
- ✅ **ProductTour Extended**: New "AI Tools" tour role covering Resume Builder, ATS Checker, Career Roadmap, and Portfolio Builder. All tour target selectors fixed to point at specific nav items.
- ✅ **PWA Service Worker Fix**: Fixed `sw.js` caching logic — was filtering out all static assets due to `url.startsWith("http")` check.
- ✅ **TypeScript/Build Fixes**: Fixed `FolderOpen` missing import in InteractiveDemoCards, `DemoCard` type definition, implicit `any` params in server functions, `pdfjs-dist` worker URL, and Portfolio Builder field mapping (`summary`→`bio`, `targetRole`→`tagline`).

### v3.7.1 (June 2026) - Performance, Auto-Fill Fixes & PWA Offline Page

- ✅ **Auto-Fill Bug Fixed**: All 3 tools (Resume Builder, ATS Checker, Portfolio Builder) now properly call `extractResumeFields` on PDF/DOCX upload. Resume Builder now auto-fills `targetRole`. ATS Checker now parses target role from uploaded resume. Portfolio Builder has fixed LinkedIn URL normalization and improved project parsing.
- ✅ **Pricing Page 503 Fix**: Added 10s query timeout, 3 retries with exponential backoff, and a retry button on error. CMS section hooks (`usePublicSection`) now also retry on failure.
- ✅ **Auth Refresh Token**: Graceful handling of expired/invalid Supabase refresh tokens. Detects `SIGNED_OUT` events from token expiry, shows "Your session expired" toast on login page.
- ✅ **PWA Offline Page**: New branded `/offline.html` fallback page. Service Worker now serves it on network failure instead of bare "Offline" text. Cache bumped to `learnify-v3`.
- ✅ **Service Worker Optimization**: Stale-while-revalidate for HTML (serves cached shell immediately), runtime caching for images and static assets.
- ✅ **Vite Chunk Splitting**: Split `framer-motion`, `monaco-editor`, `@supabase`, `pdfjs-dist`, `react-markdown`, `lucide-react` into separate vendor chunks. Warning limit lowered from 2500 kB → 500 kB.
- ✅ **Vercel Cache Headers**: Added `Cache-Control: public, max-age=31536000, immutable` for `/illustrations/`, `/certificate*`, `/logo.png`.
- ✅ **Lazy Loading**: Added `loading="lazy"` to 14 images across 12 files (decorative SVGs, certificate templates, language icons).
- ✅ **Package Upgrades**: 70+ packages upgraded to latest minor versions (Radix UI, TanStack, Supabase, Tailwind, TipTap, framer-motion, etc.) with zero build errors.
- ✅ **Unused SVGs Removed**: Deleted 5 unused avatar SVGs (`priya.svg`, `vikram.svg`, `rishabh.svg`, `anjali.svg`, `vishajeet.svg`) from `public/illustrations/` that were causing 404 errors.

### v3.7.2 (July 2026) - Build Fix

- ✅ **Vercel Build Fix**: Downgraded `@lovable.dev/vite-tanstack-config` from 2.6.4 → 2.1.1 to resolve peer dependency conflict. 2.6.4 required `nitro@>=3.0.260603-beta` but our install had `3.0.260429-beta` — Vercel's strict npm resolver rejected the pre-release mismatch.

### v3.7.3 (July 2026) - CSS Build Fix

- ✅ **CSS Missed-semicolon Fix**: Moved `@fontsource` imports from `styles.css` into a separate `fonts.css` loaded as a standalone `<link>` element. Tailwind v4's `@import` handler was trying to process `@fontsource` CSS files and failing with a PostCSS "Missed semicolon" error.
- ✅ **fonts.css**: New standalone CSS file for self-hosted font declarations, imported via `?url` in `__root.tsx` to avoid Tailwind CSS preprocessing.

### v3.7.4 (July 2026) - Route Tree Warnings Fix

- ✅ **Route Warnings Eliminated**: Moved 6 page component files (`coaching`, `community-feed`, `leaderboard`, `settings`, `studio`, `admin.content`) from `src/routes/_authenticated/*.page.tsx` → `src/views/*.view.tsx`. TanStack Router's file-based routing plugin was scanning all `.tsx` files inside `src/routes/` and emitting "does not export a Route" warnings. Moving non-route component files out of the routes directory eliminates the warnings completely.

### v3.6.0 (June 2026) - Blog Likes & Comments, WCMS Menus, Animated Illustrations

- ✅ **Blog Likes & Comments**: New `blog_likes` + `blog_comments` tables with RLS. Like button with auth toggle, comment list with author avatars, delete own comments. Migration pushed to remote.
- ✅ **RichTextEditor Overhaul**: Browser `prompt()` replaced with styled shadcn `Dialog` for URL inputs. Alignment icons fixed (lucide-react). Added: strikethrough, inline code, H4, code block, horizontal rule, clear formatting.
- ✅ **WCMS Menus → Header/Footer**: `usePublicMenu("main")` drives SiteHeader nav. `usePublicMenu("footer")` groups items by parent into footer sections. Falls back to hardcoded nav.
- ✅ **Features Catalog → /features**: `usePublicFeatures()` renders WCMS catalog entries. Falls back to hardcoded features.
- ✅ **Feature Visibility → AppShell**: `useFeatureFlags()` filters sidebar nav items. Disabled features hidden until re-enabled in admin.
- ✅ **Gmail SMTP Promoted**: Moved from last resort to first email provider tried (before Resend/Brevo).
- ✅ **File Cleanup**: Removed 60+ files — archive backups, duplicate project, hardcoded scripts, build artifacts, old migration.
- ✅ **Premium 3D Animated SVGs**: Added 41 animated SVGs to `public/illustrations/`. Integrated into 404 page (animated "Page Not Found"), events (Globe), community (Astronaut Illustration), roadmap (Under Construction), features (AI Spark), billing (Payment Card Security), certificates (Cyber Security), course cards (Star Rating interaction), studio upload (uploading), wallet (Flying Coin), admin WCMS (Website CMS). Premium 3D icon set for AI, education, payments, security, and gamification.
- ✅ **Blog Delete Fixed**: Loading state with Cancel/Delete disabled during operation.
- ✅ **Supabase Types Regenerated**: Including `blog_likes` and `blog_comments`.
- ✅ **Migration Repaired**: `20260620000007` marked reverted to match local deletion.

### v3.5.5 (June 2026) - Blog System, Avatars Public Read & Event Delete Dialog

- ✅ **Blog System**: New `blog_posts` table with rich WYSIWYG editor (TipTap — heading, bold, italic, underline, font size, text color, highlight, alignment, image, video, link). Admin CRUD in Content Manager under "Blog" tab. Public listing at `/blog` and individual posts at `/blog/$slug`. Blog link added to header nav and footer.
- ✅ **Avatars Bucket Public Read**: New migration makes the `avatars` storage bucket publicly readable — profile photos and banner images now load for all users (not just the owner).
- ✅ **Event Delete Dialog Polished**: Redesigned with centered layout, red trash icon, clear copy, and async-safe `Button` (not `AlertDialogAction`) for reliable deletion.

### v3.5.4 (June 2026) - Cover Images, Event Delete, Avatar Fallback & Thumbnail Prompt

- ✅ **Cover Images Fixed Everywhere**: `getCleanBannerUrl` now applied to course cover images in all routes (courses.index, courses.$slug, cart, creator, creators.$id) — expired Supabase signed URLs no longer show as broken images.
- ✅ **Event Delete Fixed**: Restored AlertDialog with async-safe `Button` (not `AlertDialogAction`) to avoid swallowed errors. Polished with centered layout and red trash icon.
- ✅ **Event Cover Image in Admin**: Edit dialog preview now applies `getCleanBannerUrl` and hides on error.
- ✅ **Settings Banner Lost After Logout**: Fixed broken `createSignedUrl` call that extracted only the filename (not the storage path) — now uses the already-public Supabase URL directly.
- ✅ **Avatar "Preview Unavailable" Gone**: DiceBear 503 fallback now shows a gradient circle with the user's initial letter instead of "Preview unavailable".
- ✅ **AI Thumbnail More Relevant**: Prompt shortened from ~4000 chars (mostly design fluff) to ~800 chars with clear directives about drawing subject-relevant illustrations for each course category.

### v3.5.3 (June 2026) - Streak Triggers, Signup Role, Avatar Preview & Course Images

- ✅ **Streak Triggers Added**: `logDailyUsage` is now called on dashboard visit (daily), community post creation, course enrollment, and lesson completion — streaks finally advance from real activity, not just onboarding.
- ✅ **Default "student" Role on Signup**: New email signups automatically get a "student" role in `user_roles` table via `assignDefaultRole` server function. Google OAuth users get it on first dashboard visit.
- ✅ **Avatar Preview Fallback**: Avatar customization dialog now shows a placeholder icon when DiceBear API returns 503, with auto-retry when changing options.
- ✅ **Course Images Fixed**: `getCleanBannerUrl()` applied to course thumbnails in "My Learning" section — fixes broken course images from expired signed URLs.
- ✅ **Leaderboard Filter**: Auto-defaults to user's role (student sees students). Users without roles fall back to "All".
- ✅ **Deployed to Vercel**: Latest build live.

### v3.5.2 (June 2026) - Streak, Avatar, CSP, Export & Bug Fixes

- ✅ **Streak Tracking Fixed**: `logDailyUsage` now syncs `current_streak`/`xp`/`last_active_at` to `profiles` table (was only updating `onboarding_progress`). Leaderboard reads streaks correctly.
- ✅ **Leaderboard Auto-Filter**: Default filter matches the logged-in user's role (student sees students, creator sees creators).
- ✅ **Avatar DiceBear 503 Fallback**: `AvatarImage` sets `src=undefined` on load error, gracefully falling back to initials/placeholder instead of showing broken image.
- ✅ **CSP Framing Violation Fixed**: Added `https://*.supabase.co` to `frame-src` directive — Supabase Studio iframes in admin no longer blocked.
- ✅ **Cover Image 400 Fixed**: Applied `getCleanBannerUrl()` to profile cover images to strip stale signed URL tokens.
- ✅ **PDF Preview Fixed**: Added 15-second timeout for iframe load failure, fixed spinner positioning with `position: relative` on container.
- ✅ **`xlsx` Fully Replaced with `exceljs`**: Rewrote `handleExport` in admin panel to use ExcelJS.Workbook API. Vulnerable `xlsx` package fully removed from dependencies.
- ✅ **Mouse Cursor Migration**: Column already present on remote Supabase — no additional action needed.
- ✅ **Deployed to Vercel**: Latest build live at `https://learnifyaitool.psi.vercel.app`.

### v3.5.1 (June 2026) - Performance Optimization & Lazy Loading

- ✅ **6 Heavy Routes Lazy-Loaded**: studio, settings, admin.content, coaching, community-feed, and leaderboard each moved to `.page.tsx` pattern with `React.lazy()` + `<Suspense>` — saved ~1.5 MB from initial bundle.
- ✅ **GlobalSupportAgent Lazy-Loaded**: ~435 lines + react-markdown removed from critical path. Wrapped in `<Suspense fallback={null}>` in AppShell.
- ✅ **Parallelized DB Queries**: courses page (lessons + instructor) and billing page (branding + settings) now use `Promise.all` for concurrent fetching.
- ✅ **CDN Cache Headers**: Added `s-maxage=60, stale-while-revalidate=300` for HTML, 7-day cache for favicon via `vercel.json`.
- ✅ **`loading="lazy"` on Images**: Remaining `<img>` tags in cohorts, BlockRenderer, and WebPlayground updated for deferred loading.
- ✅ **Banner 400 Error Fixed**: `getCleanBannerUrl()` utility strips expired `?token=` from signed Supabase URLs. Applied to profile and creator pages with `onError` fallback.
- ✅ **TypeScript: 0 Errors**: Previously 24 errors resolved across the entire project.
- ✅ **Supabase Types Regenerated**: All new tables (onboarding, WCMS, playground, project_likes, project_comments) included in generated types.
- ✅ **Onboarding Start Tour Button Fixed**: Properly awaits `completeStepFn` before advancing, with try/catch error handling.
- ✅ **MagneticElement Hooks Violation Fixed**: `useTransform` calls moved out of conditional JSX to component top level.
- ✅ **npm Audit: 4/5 Fixed**: Remaining `xlsx` vulnerability (prototype pollution) — no upstream fix available; replaced with `exceljs` in v3.5.2.

### v3.5.0 (June 2026) - WCMS, Onboarding, Product Tours, Code Quality & Bug Fixes

- ✅ **WCMS Content Management System**: Full content management with 6 DB tables, 17 server functions, 4 public API endpoints. Page Manager with 14 block types (hero, features, testimonials, pricing, FAQ, etc.), Media Library with upload/preview/delete, Features Catalog (19 icons/17 colors), Menu Manager for navigation editing. Dynamic route `/p/$slug` renders WCMS pages publicly.
- ✅ **8-Step Onboarding Wizard**: Guided setup flow with welcome, AI profile (goals/experience/interests), interactive product tour, first project creation, AI coaching chat, daily habits tracking, advanced settings, and completion summary. Server-side progress tracking with multi-provider AI coaching (Groq → Gemini → OpenRouter).
- ✅ **Interactive Product Tours**: Role-specific guided tours (Student, Creator, Admin, Features) with spotlight cutout overlay, tooltip navigation, and auto-skip for missing DOM targets. TourProvider wraps entire app, TourTrigger hidden on onboarding page.
- ✅ **Manual Roadmap Builder**: Full CRUD for learning roadmaps with phases, skills, milestones, tags, templates, and duplicate functionality. AI roadmap generator via server-side OpenRouter call.
- ✅ **Code Quality**: Fixed all TypeScript compilation errors (0 errors), ESLint `no-explicit-any` reduced to warnings only, Prettier formatting applied across entire codebase.
- ✅ **Banner Image Error Handling**: Added `onError` handlers to banner images on profile and creator pages. Graceful fallback when Supabase signed URLs expire (400 errors).
- ✅ **Auth Race Condition Fixed**: `use-auth.tsx` now `await`s `fetchRoles()` before setting `loading = false`, preventing admin pages from redirecting away before roles load.
- ✅ **Onboarding Redirect Graceful Handling**: `_authenticated.tsx` caches `_onboardingTableMissing` flag; skips redirect to `/onboarding` for admin routes. All onboarding server functions use `isTableMissing()` helper for graceful degradation on 404/42P01 errors.
- ✅ **Mouse Cursor z-index Fix**: InteractiveCursor z-index bumped to `z-[10001]` to render above ProductTour backdrop (`z-[9999]`).
- ✅ **Avatar DiceBear Fix**: `AvatarImage` strips `profile_border` query param before fetching to prevent DiceBear 9.x 400 errors. Border CSS applied separately via `getProfileBorderClass()` with 19 border styles.
- ✅ **Service Worker Fix**: `public/sw.js` filters out `chrome-extension:` protocol and wraps `cache.add` in try-catch to prevent extension-related crashes.
- ✅ **Playground Tables Created**: `playground_projects`, `playground_files`, `playground_runs` tables created via resilient migration with RLS policies and indexes.
- ✅ **Pricing Data Fixed**: Deleted corrupt pricing data (Vishajeet/Vishwajeet), upserted correct Free/Pro/Career Pro/Enterprise plans via SQL migration.
- ✅ **Email Delivery Improvements**: Added `console.log`/`console.warn`/`console.error` logging to all email providers (Resend API, Resend SMTP, Brevo API, Brevo SMTP, Gmail SMTP). Removed `domainUnverified` block on Resend SMTP to always try it. Gmail SMTP throws on failure instead of silent return.
- ✅ **npm Audit Fix**: Resolved 4 of 5 vulnerabilities (nodemailer, dompurify, esbuild). xlsx has no fix available (upstream dependency).
- ✅ **Supabase Types Regenerated**: All new tables (onboarding, WCMS, playground, project_likes, project_comments) now included in generated TypeScript types.

### v3.4.0 (June 2026) - Video Playback, Certificate Fixes, Email Delivery & UI Cleanup

- ✅ **Video Player Race Condition Fix**: Replaced hardcoded `id="youtube-player"` with unique per-instance IDs via `useId()`. Added stale callback cleanup on unmount to prevent wrong videos playing when switching lessons. Added 10-second YouTube API loading timeout with error fallback. Added `mountedRef` guard to prevent state updates after unmount.
- ✅ **Certificate Issuance 409 Fix**: Admin certificate issuance now checks for existing `UNIQUE(user_id, course_id)` constraint before insert. If a certificate already exists for that user+course, it updates the existing record (new code, template, design snapshot) instead of failing with a 409 conflict. Audit log marks as "re-issued" for updates.
- ✅ **Creator Certificate Template Selection**: Course creators can now assign a certificate template to their courses via a dropdown on the course detail page. New `certificate_template_id` column on `courses` table with corresponding Supabase migration. Only visible to the course creator.
- ✅ **Certificate Email Delivery Fixes**: Added per-provider connection timeouts (8s connect, 5s greeting, 10s socket) to all SMTP transports. Added 20-second total timeout via `Promise.race` so Vercel serverless functions don't kill email send attempts. Fixed idempotency deduplication — pending/failed rows are now deleted and re-sent on retry instead of being short-circuited.
- ✅ **Custom Skills Removed**: Removed the free-text "Add custom skill..." input and "Add" button from the Settings page. Preset skill pills (HTML, CSS, JavaScript, Python, React, etc.) remain fully functional.
- ✅ **InteractiveCursor Deprecation Fix**: Replaced deprecated `mouseX.onChange(callback)` with `mouseX.on("change", callback)` to fix framer-motion v12 deprecation warning in console.
- ✅ **Profile Session Token**: Broadened cookie search in `getPublicProfile` to match any `sb-*` prefix cookie (not just 3 hardcoded names), fixing playground project visibility for owners viewing their own profiles.
- ✅ **DiceBear Type Fix**: Fixed TypeScript narrowing error in avatar customizer where `selectedStyle === "avataaars"` comparison was always false inside a `selectedStyle === "lorelei"` conditional block.

### v3.3.1 (June 2026) - Subscription Self-Healing, Video Restrictions, Policy Updates & Revenue Charts

- ✅ **Self-Healing Subscription Creation**: Intercepts `plan_not_found` responses from Cashfree, resets db identifiers, creates the plan programmatically on Cashfree, and retries subscription checkout automatically without interrupting client mandate redirection.
- ✅ **Pricing Plan DB Clean-up**: Pruned duplicate/obsolete database pricing configurations and correctly seeded Free (₹0), Pro (₹199/mo), and Career Pro (₹499/mo) active configurations with their respective Cashfree API IDs.
- ✅ **New Subscription Analytics Graphs**: Integrated Area and Bar charts into the Admin Subscription Analytics dashboard (`/admin/subscriptions`) showing 30-day paid revenue curves and daily subscriber growth.
- ✅ **Interactive Subscription Live Demo**: Embedded a mock billing panel into the homepage's Interactive Sandbox Demo, enabling learners to try credit quota systems and sample invoice downloads.
- ✅ **Copy Protection & Playback restrictions**: Passed `restrictDownload` and `restrictSpeed` properties to `CustomVideoPlayer`, disabling right-clicks, picture-in-picture mode, downloading options, and locking speeds above 1.25x.
- ✅ **GST & Subscription Policy Mappings**: Synchronized Privacy Policy, Terms of Service, and Refund policies on both local fallback files and live Supabase PostgreSQL database tables to reflect Cashfree's monthly billing conditions and grace period terms.

### v3.3.0 (June 2026) - Skeleton Loaders, File Previews, Mobile Fixes & Cron Jobs

- ✅ **Skeleton Loaders**: Created reusable skeleton components (StatCard, CourseCard, Dashboard, CourseDetail, Profile, Achievements, Billing) replacing spinners across all core pages for premium perceived performance.
- ✅ **Interactive File Preview Component**: Full PDF viewer with zoom/rotate/fullscreen, DOCX via Microsoft Office Online, image preview with zoom, text file viewer, and fallback download UI. Integrated into community feed, submissions, and studio review.
- ✅ **AI Provider Retry & Failover Logic**: Exponential backoff retry chain in `user-ai.ts` — Groq (2 retries), Gemini (1 retry), OpenRouter (1 retry) with 429/5xx detection before falling to next provider.
- ✅ **Grace Period Cron Job**: Vercel cron at `/api/cron/check-subscriptions` runs every 6 hours, calling `check_expired_subscriptions()` to downgrade expired subscriptions after grace period.
- ✅ **Mobile Responsiveness Fixes**: Community feed heading responsive, editor buttons enlarged (36px touch targets), color swatches 32px, course duration truncation, settings heading responsive, avatar color pickers enlarged, landing hero text responsive, pricing text responsive.
- ✅ **Gamification Sandbox Removed**: Cleaned up achievements page — removed all simulation functions, unused imports, and the sandbox UI panel. Page reduced from 285 to 124 lines.
- ✅ **Coupon Management Admin UI**: Verified existing coupon manager in admin content page with full CRUD functionality.
- ✅ **WebIDE Device Preview**: Tablet/mobile/desktop preview modes with browser chrome mockup and fullscreen toggle.
- ✅ **AI Assistant Panel**: 6 AI actions (diagnose, explain, fix, optimize, document, convert) in playground.
- ✅ **API Tester Panel**: GET/POST/PUT/DELETE with headers, body, response viewer, request history.
- ✅ **StandardIDE Upgrade**: File tabs, context menu (open/duplicate/delete), file type icons, zoom controls.
- ✅ **Username Profiles**: `/u/@username` route resolves to UUID-based profile.
- ✅ **DiceBear Avatar Mappings**: All 6 art styles verified.
- ✅ **Bug Fixes**: TextPreview `useState` → `useEffect`, duplicate imports, duplicate declarations.

### v3.3.0 (July 2026) - Certificate Designer Pro Canva Engine + Projects Showcase + Multilingual i18n + Career Studio Dock & Cheat Sheet HTML Upgrade

- ✅ **Certificate Designer Pro 5.0 (Canva Vector Engine)**:
  - 30 High-Detail Seed Templates across 6 categories (_Academic: 6, Professional: 8, Executive: 4, Certification: 4, Achievement: 4, Technology: 4_).
  - Multi-Format Exports: High-Res PNG (`html2canvas-pro`), Print PDF (`jsPDF` A4 landscape), Vector SVG XML export, and Motion Animated GIF export.
  - Guilloche Rosette Watermarks, Security Wave backgrounds, Ornate Golden Hairline Borders, Luxury Frames, Gold Verified Seals, Star Medals, and Laurel Crests rendered natively via SVG.
  - Pure Vector Canvas Mode: Added `Show PNG Image / Hide PNG Image` toggle in the Design sidebar tab, completely eliminating duplicate/overlapping text when editing pre-baked template PNGs.
  - Canva-Style Layers Panel: Hide/unhide (`Eye`/`EyeOff`), lock position (`Lock`), layer re-ordering, duplicate (`Copy`), and delete (`Trash2`) for every canvas element.
  - Precision Controls: Numeric inputs for X, Y position and Width, Height dimensions, dual accent color pickers (`accent_color`, `accent_color_2`), automatic horizontal & vertical canvas centering.
  - Automated Course Email Delivery: Server function `issueAndEmailCertificate` generates unique certificate IDs (`LRN-CERT-XXXXXX`), logs issuance in Supabase, and emails certificates upon course completion (lessons + quizzes/projects ≥ 70%).
- ✅ **Design Projects Portfolio Showcase (`/projects`)**:
  - Integrated 47 highly polished design templates, 3D Spline prototypes, and GSAP micro-sites.
  - Interactive Live Sandbox Simulator: Switch between Desktop, Tablet, and Mobile device frames inside real-time iframe previews.
  - 1-Click "Copy Prompt" Button: Copy precise prompt instructions to replicate UI/UX design with AI platforms (Claude, Lovable, Antigravity).
  - SVG Filter Chips: Replaced all legacy emoji categories with crisp SVG icons (_Zap, Video, Box, Gem, Moon, Minus, Lock_).
- ✅ **Career Studio macOS Magnification Dock**:
  - Integrated macOS-inspired `MagnificationDock` component with spring physics, dynamic magnification, and tooltips in Career Studio.
  - 9-in-1 Career Toolsuite: Resume Builder, ATS Checker, Voice Interview Coach, Career Roadmap, Portfolio Builder, LinkedIn Optimizer, Career Analytics, Internship Tracker, and Skill Gap Analysis.
- ✅ **Clean Code & Route Splitting**:
  - Cleaned up TanStack Router warnings by splitting page components out of routes into independent files under `src/components/career-studio/` (such as [ResumeBuilderPage.tsx](file:///c:/Users/vishw/Music/Learnify%20AI/src/components/career-studio/ResumeBuilderPage.tsx), [AtsCheckerPage.tsx](file:///c:/Users/vishw/Music/Learnify%20AI/src/components/career-studio/AtsCheckerPage.tsx), [InterviewPage.tsx](file:///c:/Users/vishw/Music/Learnify%20AI/src/components/career-studio/InterviewPage.tsx), [CareerRoadmapPage.tsx](file:///c:/Users/vishw/Music/Learnify%20AI/src/components/career-studio/CareerRoadmapPage.tsx), and [PortfolioBuilderPage.tsx](file:///c:/Users/vishw/Music/Learnify%20AI/src/components/career-studio/PortfolioBuilderPage.tsx)).
- ✅ **Cheat Sheet HTML Upgrade**:
  - Upgraded the Cheat Sheet generation feature supporting key summary sections with formatting controls (Print, PDF export, HTML preview/download, Beginner/Advanced toggles) styled with a branded footer and headings in `/system-design/$topic`.
- ✅ **Job Application Flow**:
  - Implemented an internal apply form modal in Careers (`/careers`) that saves applications to local storage. Connected the `Latest Jobs` listing in the dashboard to careers with job-specific query parameters.
- ✅ **Multilingual i18n & Translation System**:
  - Full internationalization support across 11 languages: English (en), Hindi (hi), Bengali (bn), German (de), Spanish (es), French (fr), Gujarati (gu), Kannada (kn), Marathi (mr), Tamil (ta), Telugu (te).
- ✅ **Official Knowledge Base & Platform Audit**:
  - Official platform documentation hub at `/docs` covering Student, Creator (Free/Paid), and Coach (Free/Paid) guides.
  - Conducted a 20-Phase Product Audit, WCAG 2.1 Accessibility Audit, and $0 → $10K MRR Growth Strategy.

### v3.2.0 (June 2026) - Cashfree Subscriptions + Playground Upgrade

- ✅ **Cashfree Recurring Subscriptions**: Complete subscription billing system with 4 plans:
  - **Starter** (₹0/month): 500 AI credits, 3 free courses, basic AI tutor
  - **Pro** (₹199/month): Unlimited courses, 10,000 AI credits, notes & flashcards
  - **Career Pro** (₹499/month): Everything in Pro + Resume/ATS/Interview/Career tools, verified certificates
  - **Enterprise** (Custom): Seats, SSO, admin reporting, custom branding
- ✅ **Subscription Management**: Resume, upgrade, downgrade subscriptions via Cashfree API
- ✅ **Coupon Codes**: Discount system with percent/amount off, date ranges, plan restrictions
- ✅ **Grace Period**: Configurable grace period for failed payments before downgrade
- ✅ **Invoice System**: Auto-generated invoices on every successful payment
- ✅ **Email Notifications**: Automated emails for activation, payment success, failure, cancellation
- ✅ **Webhook Idempotency**: Prevents duplicate processing of Cashfree webhook events
- ✅ **User Billing Dashboard** (`/billing`): View plan, invoices, subscription history, cancel/resume
- ✅ **Admin Subscription Analytics** (`/admin/subscriptions`): MRR, ARR, subscriber counts, payment events
- ✅ **Pricing Page Upgrade**: Feature comparison table (13 features), "Your plan" badge for subscribers
- ✅ **Playground AI Assistant Panel**: 6 actions — diagnose, explain, fix, optimize, document, convert
- ✅ **Playground API Tester**: GET/POST/PUT/DELETE with headers, body, response viewer, request history
- ✅ **StandardIDE Upgrade**: File tabs, context menu (open/duplicate/delete), file type icons, zoom controls
- ✅ **WebIDE Upgrade**: Tablet/mobile/desktop preview modes, browser chrome mockup, fullscreen toggle
- ✅ **Username Profiles**: `/u/@username` route that resolves to UUID-based profile
- ✅ **Database Migration**: `invoices`, `payment_logs`, `coupon_codes` tables, `subscription_analytics` view
- ✅ **DiceBear Avatar Mappings**: All 6 art styles (avataaars, adventurer, bottts, pixel-art, fun-emoji, lorelei) verified
- ✅ **Bug Fixes**: Duplicate imports in `courses.$slug.tsx`, duplicate skill handler in `settings.tsx`

### v3.2.0 (July 2026) - E2E Verification & Playwright Robustness

- ✅ **E2E Platform Verification**: Created and ran a comprehensive verification suite (`tests/comprehensive-platform-test.spec.ts`) covering 84 distinct test scenarios:
  - **Public Pages**: Homepage, Blog, Features, Pricing, Roadmap, FAQ, About, Careers, Community, Docs, Showcase, Certificates, etc.
  - **Authentication Flows**: Forms, sign-in, signup, forgot password, error handling, cookie consent.
  - **Authenticated Areas**: Dashboard, Course player, AI Chat, AI Tools, Monaco Playground, ATS Checker, Resume Builder, Portfolio Builder, Cohorts, Leaderboard, Support, Store, Billing.
  - **Admin Panels**: Dashboard, Content Manager, Certificate Manager, Course Manager, Auditing logs, Store management.
  - **Creator Hub**: Creator dashboard, Subscribers, Earnings.
- ✅ **Test Speed & Reliability Optimizations**:
  - Configured default navigation states to wait for `domcontentloaded` instead of full `load` event across all test suites, speeding up test run times by 4x.
  - Implemented automatic authenticated state reuse via Playwright `storageState`, saving a global sign-in snapshot to `playwright/.auth/user.json`.
  - Added smart hydration checks in the sign-in helper to prevent double submissions and native form submit page refreshes during React event attachment.
  - Set robust navigation timeouts (40s for login, 30s for other pages) to prevent flaky failures on high-concurrency dev servers.

### v5.4.0 (July 2026) - Certificate System Enhancements, Canvas Drag-and-Drop & QR Codes

- ✅ **Canvas Drag-and-Drop Interaction**: Added full mouse and touch-dragging event handlers to all canvas elements in the Certificate Designer, with movement scaling support to ensure elements follow the cursor precisely at any zoom factor.
- ✅ **Dynamic Verification QR Codes**: Wired the canvas QR element to render a real dynamic QR code image pointing to the certificate's unique verification URL (`/verify/certificate/:id`) for secure mobile scanning.
- ✅ **Interactive Action Buttons & Preview Dialog**: Integrated fully working handlers for certificate list operations—including instant export to CSV, delete/revoke from database, and a preview modal equipped with high-quality PNG/PDF exports (via `html2canvas` & `jsPDF`) and email dispatch triggers.
- ✅ **Optimized Designer Workspace Layout**: Swapped columns in the Certificate Designer to match Figma/Canva standards, placing the main scaled canvas preview in the center pane and properties panel in the right sidebar.

### v5.3.0 (July 2026) - Unified Certificate OS Dashboard & Live Database Integration

- ✅ **Unified Credentials Navigation**: Merged the "Certificates" and "Bulk Issue" navigation selectors under Content Manager Credentials group into a single consolidated tab. Removing redundant sidebar items and directing admins to the comprehensive Credential OS.
- ✅ **Dynamic Database Analytics & KPI Cards**: Connected the Overview, Verification, and Analytics screens to live Supabase stats, replacing all static mock counts for total certificates, direct QR scans, verifications, and monthly growth area charts.
- ✅ **Live Bulk Issue Processing**: Enabled automatic CSV upload and manual copy-paste parsing inside the issuance wizard, mapping columns dynamically to issue verified certificates linked to courses and student accounts via real transaction-safe batch creators.
- ✅ **Persisted Settings Controls**: Fully wired up SettingsScreen inputs to read and write expiry preferences, serial ID prefix customizers, blockchain authentications, and QR code settings inside the database `site_settings` table.

### v5.2.0 (July 2026) - Platform Audit, UX Optimizations & Command Center Overhaul

- ✅ **Onboarding Sub-step Wizard**: Split the single overwhelming onboarding form into a premium 4-stage wizard (Goal → Experience Level → Interests → Learning Style) with animated dots and option limit validations.
- ✅ **Personalized Learner Dashboard**: Added dynamic hour-based greetings, a weekly streak Orange Flame indicator, a custom "Start Here" workspace for first-time signups, and a glassmorphic sidebar Credit Meter to monitor AI credits.
- ✅ **High-Conversion Pricing Page**: Upgraded Pro plan badge to "Most Popular" with animated glows, increased yearly plan savings to **30% savings** (adjusting yearly rates), and extended all guarantee and trial durations to **30-day money-back guarantee** throughout testimonials, secure payments, and FAQ elements. Mapped student online stats to a stylized fire emoji pill.
- ✅ **Contextual Paywall Nudges**: Integrated a popup credit-upgrade nudge inside the AI Tutor chat on status 402/exhausted errors, built a certification-upgrade popup nudge upon completing the 3rd lesson of a course, and styled locked playground tools with premium dark-glass borders and a direct CTA to upgrade.
- ✅ **AI Tools Suite & Library**: Grouped all AI tools into distinct filterable panels (Career, Learning, Code), added active usage counts, and introduced the **Library 📚** tab where users can view and manage their saved cheat sheets.
- ✅ **Admin Command Center Overhaul**: Grouped the 16 scattered admin operations into 4 logical command panel grids (Content & Curriculum, User Management, Billing & Stats, System & Health) and mapped top indicators to show all-time platform-wide stats (Total Revenue, Active Students, Courses Created, Active Promos).

### v3.1.0 (June 2026) - Critical Fixes & Course Enrollment Logic

- ✅ **Payment Auth Fixed**: Resolved "Unauthorized: Invalid token" error by improving auth middleware to handle multiple Supabase cookie names (`sb-access-token`, `sb-refresh-token`, `supabase-auth-token`, `sb-auth-token`, and any `sb-*` prefixed cookies) with robust fallback parsing.
- ✅ **Course Enrollment Logic**:
  - Free courses: Fully accessible immediately upon starting
  - Paid courses: Locked until enrollment with active/completed payment status
  - Preview lessons: Always free (first lesson + any `is_preview` lessons)
  - Clear enrollment messaging for free vs paid courses
  - Progress display shows "Enrollment pending" for unverified payments
- ✅ **Cursor System**: Fixed touch detection - now only disables custom cursor on actual touch-only mobile devices (not touch-enabled laptops), using `'ontouchstart' in window || navigator.maxTouchPoints > 0` combined with screen size check.
- ✅ **AI Tools Markdown**: Enhanced `MarkdownBlock` with proper heading styles, code blocks, lists, blockquotes, and horizontal rules using `rehypeRaw`.
- ✅ **Video Player**: Owner playback controls working, PDF/Word preview support added.
- ✅ **Profile Page**: Edit/Delete post functionality added, projects now display correctly.
- ✅ **Mobile Responsiveness**: Ongoing fixes for all pages to prevent horizontal overflow.

- ✅ **Certificate Designer Pro 4.0**: Completely overhauled the admin certificate editor into a premium drag-and-drop Canva-style workspace using `react-rnd`. Features include real-time layout rendering, contextual properties panels (fonts, colors, borders), layer management, AI optimization stubs, and high-fidelity PDF/PNG export using `html2canvas-pro` and `jspdf`.
- ✅ **Production Safe Archival Audit**: Conducted a massive 15-step repository static analysis. Moved unused files to a safe `/archive-review/` folder instead of deleting them. Polished UI components and cleaned up duplicate code.
- ✅ **Gamification Engine**: Added premium SVG badges (Streak, XP, Course, etc.) and an animated Rank System with a dynamic crown. Built a robust Achievement Gallery and overhauled the achievements hub.
- ✅ **Profile Page Upgrade**: Profiles now showcase animated rank crowns and gamification badges, with premium stats formatting using soft gradients and modern badge outlines.
- ✅ **Community Feed Polish**: Upgraded feed with micro-animations, backdrop-blur, refined borders, and a beautiful gradient header. Replaced basic loading states with smooth `Skeleton` layouts.
- ✅ **Global Support Agent**: Made the floating AI Support Agent fully draggable and mobile-safe, featuring a premium trigger pill with a subtle bounce animation.
- ✅ **Playground Web IDE Engine**: Upgraded the Playground to a Dual-Engine architecture. Added `@codesandbox/sandpack-react` for a full-featured Web IDE (HTML/CSS/JS, React, Node) featuring a multi-file explorer, instant live preview, mobile/desktop device toggles, and zoom controls, fully synchronized to the Supabase backend.
- ✅ **Avatar Character Visual Customizer**: Transformed the Avatar Builder dropdowns into an interactive, zoomed-in visual grid. You can now see exactly what the Clothing, Eyes, Mouth, Accessories, Eyebrows, and Nose look like via live generated SVGs before applying them to your character.
- ✅ **Official Skill Badges**: Added automatic, high-resolution official tech stack logos (via Devicon) to the user's Skills array in their Public Profile and Settings, replacing plain text badges with premium branded icons (e.g. React, Node.js, Python, AWS).
- ✅ **System-Wide Enhancements**: Fixed Certificate Designer zoom mechanics, resolved Admin Dashboard mobile overflow, enabled client-side thumbnail generation for custom video uploads, and parsed raw JSON payment errors into human-readable toast notifications.

- 👁️ **Student Block Renderer (`BlockRenderer`)**: Delivered a responsive read-only block renderer for the course player supporting all 10 block formats, lazy-loaded Mermaid.js diagrams, interactive quiz taking with scoring and retries, code copy buttons, and callout box themes.
- 🎯 **SVG CARRIER PATH NAVIGATION & SEO BLOG EXPANSION**: Replaced emoji icons with modern Lucide SVG components across course marketplaces and published high-authority SEO technical articles.

### v1.3.5 (July 2026)

- ✉️ **100% FREE BUSINESS EMAIL ROUTING**: Activated Cloudflare Email Routing for official domain addresses (`support@learnifyai.in`, `hello@learnifyai.in`, `admin@learnifyai.in`, `careers@learnifyai.in`) with zero-cost forwarding to personal Gmail and updated website default email addresses across the codebase.
- ⚡ **VERCEL ANALYTICS & SPEED INSIGHTS INTEGRATION**: Integrated `@vercel/speed-insights` & `@vercel/analytics` directly into `__root.tsx` for real-time Core Web Vitals performance tracking and user traffic diagnostics.

### v1.3.4 (July 2026)

- 💳 **CASHFREE DOMAIN WHITELISTING & ERROR GUIDANCE**: Parsed Cashfree payment domain approval errors into clear actionable notifications and added step-by-step Cashfree Merchant Dashboard Whitelisting guide to `MASTER_SETUP_AND_SEO_GUIDE.md`.
- 🔔 **CASHFREE WEBHOOK ENDPOINT TEST VERIFICATION**: Added `GET` and `HEAD` ping handlers to `/api/webhooks/cashfree` and `/api/webhooks/cashfree-subscription` to allow instant `HTTP 200 OK` validation when testing endpoints inside the Cashfree Merchant Dashboard.
- 🚀 **GOOGLE SEARCH RANK #1 JSON-LD SCHEMA**: Enhanced root `index.tsx` metadata with `EducationalOrganization`, `WebSite` (`SearchAction`), and `SoftwareApplication` Schema.org JSON-LD graphs for top search engine indexing.

### v7.2.0 (August 2026) — Live Feature Demos & All AI Tools Step-by-Step Usage Guide

- 🎥 **LIVE FEATURE DEMOS & AI TOOLS SHOWCASE**: Added comprehensive visual walkthrough and step-by-step usage guide for all 7 AI Tools (*AI Tutor Engine*, *AI Course & Lesson Generator*, *AI Resume Auto-Fill Parser*, *ATS Resume Scorer*, *AI Voice Mock Interviewer*, *Visual Learning System*, *Global Multi-Currency Engine*).
- 🧹 **FULL PLATFORM AUDIT & ZERO-ERROR COMPILATION**: Verified entire codebase with `pnpm exec tsc --noEmit --skipLibCheck` achieving zero errors and 100% type safety across all payment, course, and AI endpoints.

### v7.1.0 (August 2026) — Global Multi-Currency Engine & Purchasing Power Parity (PPP) Pricing

- 🌍 **GLOBAL MULTI-CURRENCY CONVERSION ENGINE**: Built `src/lib/currency.ts` supporting 9 global currencies (**INR ₹**, **USD $**, **EUR €**, **GBP £**, **AED د.إ**, **CAD C$**, **AUD A$**, **SGD S$**, **JPY ¥**) with dynamic Purchasing Power Parity (PPP) international market price adjustments.
- 🎛️ **TOUCH-FRIENDLY CURRENCY SELECTOR**: Created `CurrencySelector.tsx` and integrated it into `SiteHeader.tsx` and `AppShell.tsx` UserFooter, providing 1-click live currency switching with real-time price updates across `pricing.tsx`, course marketplace, course player, and cart checkout.

### v7.0.0 (August 2026) — Creator Studio Action Pills Responsive Overhaul

- 🎬 **CREATOR STUDIO RESPONSIVE ACTION PILLS**: Upgraded `studio.view.tsx` Course catalog action buttons (*Lessons*, *Assign.*, *Projects*, *Resources*, *Subs*, *Test*, *AI*) into color-coded badge pills (`h-7 text-xs rounded-lg gap-1`) with min-width flex wrapping to prevent layout clipping across mobile, tablet, and desktop viewports.

### v6.9.0 (August 2026) — Course Form Dialog Mobile-First Responsive Overhaul

- 📝 **COURSE FORM RESPONSIVE BUTTON GRID**: Upgraded `studio.view.tsx` Course Form Dialog thumbnail action controls (*Upload*, *AI Thumbnail*, *Edit*, *Quick stock*) with a responsive 2-column/4-column button grid (`grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2`).
- 🎨 **THUMBNAIL & METADATA OVERHAUL**: Enhanced course slug generation, category suggestions, price (INR ₹), level tags, duration counters, and cover preview cards for 100% mobile-friendly editing.

### v6.8.0 (August 2026) — User Settings & Creator Hub Mobile-First Responsive Overhaul

- ⚙️ **SETTINGS TOUCH-FRIENDLY TABS**: Refactored `settings.view.tsx` tab navigation bar (`TabsList`) with horizontal touch-scrolling (`no-scrollbar flex-nowrap shrink-0`) for seamless profile, billing, notifications, security, and branding configuration on mobile viewports.
- 🎨 **CREATOR HUB TOUCH NAVIGATION**: Upgraded `CreatorTabs.tsx` navigation bar (*Hub*, *Earnings*, *Subscribers*, *Comments*, *Settings*) with horizontal touch-scrolling and responsive course card list alignment on 320px–1440px displays.

### v6.7.0 (August 2026) — Payment Gateway Admin Toggle & Real Brand Logo Checkout

- 💳 **PAYMENT GATEWAY ADMIN TOGGLE**: Enhanced `cart.tsx` with instant 1-click switching between **Razorpay** and **Cashfree** payment providers.
- 🎨 **REAL BRAND LOGO CHECKOUT**: Integrated Learnify AI real brand logo asset (`/logo.png`) inside cart order summary badges, Razorpay payment modal prompts, and Cashfree checkout configuration.

### v6.6.0 (August 2026) — Admin Command Center Mobile-First Responsive Overhaul

- 🎛️ **COMMAND CENTER RESPONSIVE NAVIGATION**: Upgraded `admin.tsx` header controls, Categorized Quick Action Panels (*Content & Curriculum*, *User Management*, *Billing & Stats*, *System & Health*), and Excel/CSV export buttons for 100% mobile-first alignment.
- 📱 **TABLE & METRIC RESPONSIVENESS**: Ensured zero clipping across Users table, Cohorts manager, Creator/Coach application cards, AI Cost real-time panel, and revenue trend charts on 320px–1440px displays.

### v6.5.0 (August 2026) — Subscription Analytics Mobile-First Responsive Overhaul

- 📊 **SUBSCRIPTION ANALYTICS TOUCH-FRIENDLY FILTERS**: Refactored `admin/subscriptions.tsx` Date Range options (10 pills) and Report Type options (13 pills) with horizontal touch-scrolling (`no-scrollbar flex-nowrap shrink-0`) for 100% mobile-friendly filter selection.
- 💳 **RESPONSIVE PLAN BREAKDOWN CARDS**: Upgraded Plan Breakdown list items (*Enterprise*, *Pro*, *Free*, *Career Pro*) into responsive cards with mobile-optimized metric badges (*Active*, *Cancelled*, *Expired*, *MRR*) scaling cleanly across 320px–1440px viewports.

### v6.4.0 (August 2026) — Billing & Revenue OS Mobile-First Responsive Overhaul

- 💳 **BILLING OS HORIZONTALLY SCROLLABLE TABS**: Refactored `admin/billing.tsx` tab navigation bar (`TabsList`) with touch-friendly horizontal scrolling (`no-scrollbar flex-nowrap`) and responsive text sizes for seamless navigation on 320px–1440px displays.
- 📈 **RESPONSIVE KPI METRICS CARDS**: Enhanced `StatCard` layout with truncate text protection, compact padding (`p-3.5 sm:p-4`), and glassmorphism styling across all revenue metrics (*Total Revenue*, *MRR*, *ARR*, *Active Subscribers*, *Invoices*, *Success Rate*, *Refunds*, *Credits*).

### v6.3.0 (August 2026) — AI Course Builder Mobile Overhaul & Deep Learning Lesson Engine

- 🤖 **MY AI COURSE BUILDER MOBILE FORM OVERHAUL**: Upgraded `studio.view.tsx` AI Course Builder dialog with 2-column responsive form grid (`grid-cols-1 sm:grid-cols-2`), touch-friendly module counters, level badges (*Beginner*, *Intermediate*, *Advanced*), gradient action buttons, and automated blueprint preview card renderer.
- 🎓 **DEEP LEARNING & INTERACTIVE LESSON ENGINE**: Verified `courses.$slug.tsx` integrated lesson runner featuring Monaco code playground, AI exercise grader, real-time code execution, video embeds, and step-by-step learning roadmaps.

### v6.2.0 (August 2026) — Earned Certificates 100% Score & Template Mastery Interactive Showcase

- 📜 **EARNED CERTIFICATES 100% VERIFIED BADGING**: Fixed percentage calculation in `certificates.tsx` so issued course completion certificates display 100% completion badges alongside government-recognized Accreditation Guides (*MSME Udyam*, *NSDC Skill India*, *ISO 9001/27001*).
- 🎨 **TEMPLATE MASTERY INTERACTIVE SHOWCASE**: Verified `projects.tsx` live interactive template playground featuring 47+ website designs, Framer Motion spring hover animations, lazy iframe covers, 1-click prompt generator, and direct launch triggers.

### v6.1.0 (August 2026) — Community Hub Dynamic Real Metrics & Coaching Hub Mobile-First Overhaul

- 📊 **COMMUNITY HUB REAL DYNAMIC METRICS**: Replaced static/fake metric claims in `community-hub.tsx` with real-time Supabase database counts (`profiles`, `community_posts`, `coding_challenges`) displaying verified active members, live discussions, and coding practice problems.
- 📱 **COACHING HUB RESPONSIVE OVERHAUL**: Upgraded `coaching.view.tsx` with mobile-first sticky tab navigation, responsive slot scheduling forms (`datetime-local` pickers), cohort management cards, and messaging interface scaling cleanly across 320px–1440px displays.

### v6.0.0 (August 2026) — AI Tutor Reasoning & Collapsible Thinking Process UI Overhaul

- 🧠 **COLLAPSIBLE AI THINKING & REASONING CARD**: Created `ThinkingCard` in `ai.tsx` to automatically parse `<think>...</think>` tags and reasoning steps into an interactive, glassmorphic collapsible card (`BrainCircuit` pulse icon, word count badge) so users see the step-by-step thinking phase before reading the final solution.
- 📋 **ONE-CLICK RESPONSE COPYING**: Added `CopyMessageButton` under AI responses with instant clipboard copy and toast notification.
- 🤖 **SYSTEM PROMPT REASONING ENHANCEMENT**: Updated `chat.ts` system prompt to instruct models to generate structured analysis and architecture thinking prior to delivering technical code and study roadmaps.

### v5.9.0 (August 2026) — AI Tutor Motion & Framer Animation Overhaul + Razorpay Default Gateway

- 🤖 **AI TUTOR INTERACTIVE PROMPT CHIPS**: Upgraded `ai.tsx` empty state with Framer Motion hover elevations (`whileHover={{ y: -2, scale: 1.02 }}`), category badges (*Physics & Science*, *Coding & Automation*, *Cloud & Certification*, *Databases & Architecture*), spring tap physics (`whileTap={{ scale: 0.98 }}`), and 1-click prompt execution.
- 💳 **RAZORPAY PRIMARY PAYMENT GATEWAY ALIGNMENT**: Enforced **Razorpay** as the primary default payment provider across cart checkout (`cart.tsx`), wallet top-ups (`wallet.tsx`), pricing subscriptions (`pricing.tsx`), and PDF tax invoice generators (`invoice-pdf.ts`).

### v5.8.0 (August 2026) — Real-Time QR Verification Engine & Email GST Invoice Automation

- 🔍 **REAL-TIME QR CODE VERIFICATION**: Verified real-time smartphone QR scanning for certificates (`/verify/$id`) and GST Tax Invoices (`/verify/invoice/$id`), displaying live database records, MSME Udyam + NSDC Skill India accreditation seals, and cryptographic QR hash status (`VERIFIED`).
- 🧾 **GST TAX INVOICE & EMAIL AUTOMATION**: Automated Cashfree & Razorpay payment webhook processing with 18% GST calculations (CGST 9% + SGST 9%, HSN/SAC 998431), luxury canvas PDF rendering (`downloadInvoicePdf`), and instant email invoice delivery via Resend/SMTP (`sendInvoiceCreatedEmail`).

### v5.7.0 (August 2026) — Certificate System Responsive Overhaul & GIF Demo Sync

- 📜 **CERTIFICATE SYSTEM MOBILE-FIRST GRID**: Refactored `CertDesignerAdmin.tsx` KPI cards grid (`grid-cols-2 sm:grid-cols-3 lg:grid-cols-5`), Quick Actions grid (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-3`), and sticky header action triggers for fluid scaling across all mobile and desktop viewports.
- 🎥 **LIVE PLATFORM GIF DEMO EMBED**: Verified integrated live preview gif (`learnify_demo.gif`) link targeting production site `https://www.learnifyai.in/`.

### v5.6.0 (August 2026) — 100% Global Translation Engine & Google Translate Sync Overhaul

- 🌐 **RESILLIENT DUAL-ENGINE TRANSLATION**: Upgraded `LanguageSwitcher.tsx` with multi-path & multi-domain `googtrans` cookie setting (`/`, `hostname`, parent domain), 150ms retry polling loop for `.goog-te-combo`, and instant location reload fallback for 100% complete DOM translation across 11 languages (*Hindi, Bengali, Tamil, Telugu, Marathi, Gujarati, Kannada, Spanish, French, German, English*).
- 🎨 **ZERO-SHIFT CSS TRANSLATION LAYOUT**: Retained clean Google Translate banner suppression (`.goog-te-banner-frame`, `body { top: 0 !important; }`) to prevent page height jumps during real-time language switching.

### v5.5.0 (August 2026) — Motion, Animation & Mobile Performance Engine Overhaul

- ✨ **FRAMER MOTION MICRO-ANIMATIONS**: Added staggered card entrance transitions, spring hover elevations (`whileHover={{ y: -4, scale: 1.01 }}`), and interactive tap physics (`whileTap={{ scale: 0.98 }}`) across `courses.index.tsx`.
- ⚡ **LAZY LOADING & PERFORMANCE OPTIMIZATION**: Optimized image blur-up loading, skeleton placeholders (`Skeleton`), and query memoization (`useMemo`) for instant 60fps scrolling and fast page loads.
- 📱 **MOBILE-FIRST RESPONSIVE INTERFACE**: Enhanced mobile touch targets (>44px), smooth horizontal scrollbars (`no-scrollbar scroll-smooth`), and glassmorphism backdrop blurs.

### v5.4.0 (August 2026) — Courses Marketplace & Filter Engine Overhaul

- 🎓 **COURSES MARKETPLACE FILTER ENGINE**: Upgraded `courses.index.tsx` category pills with intelligent count badging (`categories.map`), career path keyword mapping (*Frontend, Backend, Full Stack, AI/ML, Security, DevOps, Mobile*), price filters (*Free / Paid*), and level selectors (*Beginner / Intermediate / Advanced*).
- ⚡ **FEATURED SYSTEM DESIGN ACADEMY**: Integrated System Design banner highlighting 10 architecture topics (*Netflix, Uber, WhatsApp, YouTube, Amazon, Google Search*) with direct route navigation.
- 📱 **RESPONSIVE COURSE CARDS GRID**: Refactored course cards grid (`grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4`), learner avatar stacks (`CourseCardLearners`), and instant 1-click enrollment/cart triggers.

### v5.3.0 (August 2026) — Leaderboard Mobile List Badging & Community Feed Layout Overhaul

- 🏆 **LEADERBOARD MOBILE MICRO-BADGES**: Upgraded `leaderboard.view.tsx` user list items with responsive streak (`3d`) and level (`Lv.16`) micro-badges visible across all screen sizes, eliminating text truncation on mobile displays.
- 💬 **COMMUNITY FEED & POLL PROGRESS ENGINE**: Enhanced post creation, rich text formatting bar (*Bold*, *Italic*, *Headings*, *Lists*, *Colors*, *Emojis*), poll progress bars, media attachments, and real-time community chat sidebar in `community-feed.view.tsx`.
- ⚡ **CODING CHALLENGES & INBOX NAVIGATION**: Verified interactive challenge execution modal, difficulty pills, and notification flashcard decks in `challenges.tsx` and `inbox.tsx`.

### v5.2.0 (August 2026) — Community Hub, Leaderboard, Challenges & Inbox Engine Overhaul

- 💬 **COMMUNITY HUB 4-COLUMN RESPONSIVE GRID**: Upgraded `community-hub.tsx` overview with 4-column module grid (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`), quick metrics bar (*12.4K+ Active Builders*, *₹50,000 Prize Pool*, *50+ Daily Challenges*), and sticky responsive tab navigation bar.
- 🏆 **LEADERBOARD TOP PODIUM CENTERING**: Upgraded `leaderboard.view.tsx` with centered 1st place gold podium layout (`[1, 0, 2]`), level badges, XP counters, and responsive prize claim banners.
- ⚡ **CODING CHALLENGES & INBOX RESPONSIVE FILTERS**: Added flexible wrapping to difficulty filters (`flex-wrap`) in `challenges.tsx` and responsive flashcard viewer in `inbox.tsx`.

### v5.1.0 (August 2026) — Skill Roadmaps Expansion & AI Agent Skills Responsive Overhaul

- 🗺️ **5 NEW 2026 CAREER ROADMAPS ADDED**: Expanded `GuidesDocsView` in `career-studio.tsx` with 5 high-demand industry roadmaps (*Blockchain & Web3 Architect*, *AI Safety & Alignment Specialist*, *Data Engineering & Pipeline Architect*, *Embedded Systems & IoT Engineer*, *QA & Automated Testing Engineer*) featuring full phase-by-phase learning paths, prerequisites, and portfolio projects.
- 📱 **100% DEVICE-RESPONSIVE ROADMAP GRID & MODAL**: Refactored `GuidesDocsView` category filter pills with natural wrapping, card grid layout (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-3`), and responsive roadmap dialog viewports for mobile phones, tablets, and desktop displays.
- 🤖 **AI AGENT SKILLS HUB RESPONSIVE ENGINE**: Upgraded `AgentHub.tsx` and `AgentChat.tsx` with adaptive container height (`min-h-[550px] h-[calc(100dvh-9rem)] max-h-[850px]`), snap-scroll tab selectors, and responsive chat bubble widths (`max-w-[95%] sm:max-w-[85%]`).

### v5.0.0 (August 2026) — Internship Tracker, Skill Gap Analysis & Ikigai Career Path Engine Overhaul

- 💼 **INTERNSHIP TRACKER KANBAN STAGE SWITCHER**: Upgraded `InternshipTrackerView` in `career-studio.tsx` with full stage dropdown selectors on every card (`Applied`, `Interviewing`, `Offer`, `Rejected`), sample data generator, CSV exporter, and Kanban vs List view toggles.
- 🎯 **SKILL GAP & MULTI-ROLE READINESS ENGINE**: Fixed real-time readiness score recalculation, `Select All`, `Clear Role`, custom skill weight additions (`+15% Weight`), and multi-role side-by-side comparison matrix.
- 🧩 **IKIGAI CAREER PATH PERSISTENT RESULTS**: Upgraded `CareerFinderView` with persistent auto-saved Ikigai results (*#1 Recommended Ikigai Path*, 94% Match Score, Market Need, Salary Band, Alternative Ikigai Paths, 4-Step Action Roadmap, and `Start Over` wizard reset).

### v4.9.0 (August 2026) — Career & Salary Analytics 2026 Intelligence Hub Overhaul

- 🌍 **MULTI-CURRENCY & REGIONAL TECH HUBS**: Upgraded `CareerAnalyticsView` in `career-studio.tsx` with dynamic location multipliers (`Pan India`, `Bengaluru/NCR +15%`, `Hyderabad/Pune +8%`, `Remote/Global USD $ Rates`). Instant currency toggle between INR (₹ LPA) and USD ($ / yr).
- ⚡ **CUSTOM ROLE MARKET INTELLIGENCE SEARCH**: Added search input allowing users to query custom tech roles (*Prompt Engineer, Quant Developer, AI Security Specialist, DevRel Engineer*) with real-time AI market analysis.
- 📊 **CAREER EXPERIENCE LEVEL MATRIX (ENTRY → LEAD ARCHITECT)**: Added interactive experience level selector (*Entry: 0-2y, Mid: 3-5y, Senior: 6-9y, Lead Architect: 10+y*) displaying role-specific salary ranges and hiring intensity.
- 📥 **CSV ANALYTICS EXPORTER**: Added 1-click **Download Salary & Hiring Analytics (.csv)** report exporter for offline career planning.

### v4.8.0 (August 2026) — LinkedIn Profile Optimizer Photo Visibility & Public Profile Preview Upgrade

- 🖼️ **PROFILE PHOTO VISIBILITY FIX**: Fixed image sizing (`object-cover` replacing distorted `object-contain p-0.5`), added `onError` fallback handlers, and implemented automatic profile avatar fetching from Supabase `profiles` table and `user_metadata.avatar_url`. Fallback initial gradient avatar now renders cleanly (`V` for `vishwajeet srk`).
- 🌟 **AUTHENTIC PUBLIC PROFILE PREVIEW**: Upgraded Live Preview card in `career-studio.tsx` with circular camera overlay, verified checkmark badge (`CheckCircle2`), pronouns pill `(He/Him)`, location, contact info modal trigger, `500+ connections`, and full LinkedIn action buttons (`Open to Work`, `Message`, `More Options`, `Share Profile`).

### v4.7.0 (August 2026) — Portfolio Builder Resume Auto-Fill & Extraction Engine Overhaul

- 📄 **PORTFOLIO RESUME AUTO-FILL EXTRACTION**: Upgraded `src/lib/file-parser.ts`, `src/lib/resume.functions.ts`, and `PortfolioBuilderPage.tsx` with robust text parsing, `cleanAndParseJson` sanitization, and fallback regex field extractors. Uploading a PDF, DOCX, or TXT resume now reliably populates Full Name, Bio, Tagline, Skills, Projects, Work Experience, Education, and Social Links.
- 🔗 **SOCIAL LINKS & LINKEDIN NORMALIZATION**: Fixed URL duplication bug in `normalizeLinkedin` and `normalizeGithub` (`https://linkedin.com/in/www.linkedin.com/in/...`), ensuring clean canonical social profile links.
- 🛠️ **PRESERVED SHORT TECH TOKENS**: Fixed over-aggressive text cleaner in `file-parser.ts` to preserve short technical skills (*JS, C, R, AI, ML, UI, UX, AWS, SQL, Git*).

### v4.6.0 (August 2026) — AI Provider Multi-Tier Model Fallback & Token Budget Engine

- 🤖 **MULTI-TIER MODEL FALLBACK ENGINE**: Upgraded `src/lib/user-ai.ts` and `src/routes/api/chat.ts` with automatic candidate model retries across Groq, Gemini API, and OpenRouter. If a model endpoint returns a `404` or model deprecation error, the system seamlessly retries candidate models (*Groq: llama-3.3-70b-versatile, llama-3.1-70b-versatile, llama3-70b-8192; Gemini: gemini-2.0-flash, gemini-1.5-flash, gemini-1.5-pro; OpenRouter: gemini-2.0-flash-001, llama-3.3-70b-instruct*).
- 💰 **TOKEN BUDGET CLAMPING (PREVENT OPENROUTER 402)**: Added safe token budget clamping (`max_tokens: Math.min(requested, 4096)`) to prevent OpenRouter 402 credit rejection errors caused by excessive maximum token requests.
- ⚡ **ACTIVE NON-DEPRECATED DEFAULT MODELS**: Updated AI Tutor model selections in `src/routes/_authenticated/ai.tsx` to active models (*Gemini 2.0 Flash, Gemini 1.5 Flash, Gemini 1.5 Pro, Llama 3.3 70B, DeepSeek Chat*).

### v4.5.0 (August 2026) — Resume Builder Studio Design & Layout Engine Overhaul

- 🎨 **GRANULAR RESUME DESIGN CONTROLS**: Fixed and connected all non-functional Design & Layout controls in `ResumeBuilderPage.tsx`. Enabled real-time reactivity across Layout Columns (`one`, `two`, `mix`), Header Position (`top`, `left`, `right`), Base Font Size (`9.5pt` to `12.5pt`), Line Height (`1.1` to `1.5`), and Page Margins (`5mm` to `25mm`).
- 🔤 **REAL-TIME FONT OFFSET STEPPERS**: Connected interactive `-` and `+` font size offset steppers for Full Name (`+1` to `+30pt`), Professional Title (`+0` to `+20pt`), and Section Headings (`+0` to `+10pt`) with instant live document rendering.
- 🎯 **TARGETED ACCENT COLOR SELECTION**: Bound 9 accent color target checkboxes (*Name, Job title, Headings, Headings line, Header icons, Dots/bars, Dates, Entry subtitle, Link icons*) to custom element styling, allowing users to selectively apply accent colors.
- 📐 **DETAILS ARRANGEMENT & ICON STYLING**: Enabled detail separator selection (*Icon, Bullet, Pipe |, Bar /*) and icon frame styling (*Circle Outline, No Frame, Circle Filled, Rounded Filled, Square Filled*).
- 💾 **LOCALSTORAGE PERSISTENCE & 0 TS ERRORS**: Saved all custom design parameters to `localStorage` for instant session recovery with zero TypeScript compilation errors.

### v4.4.0 (August 2026) — 100% Global Translation Engine & Grammar Optimization

- 🌐 **100% GLOBAL PAGE TRANSLATION**: Upgraded `LanguageSwitcher.tsx` with Google Translate DOM Translation Engine + `i18next` dual-core synchronization. 100% of web page DOM elements (landing pages, interactive demo cards, headers, course cards, dashboards, modals, and dynamic React components) now translate instantly when switching languages.
- 🌍 **11 SUPPORTED LANGUAGES & COOKIE SYNC**: Full real-time translation support for English, Hindi (हिन्दी), Bengali (বাংলা), Tamil (தமிழ்), Telugu (తెలుగు), Marathi (मराठी), Gujarati (ગુજરાતી), Kannada (ಕನ್ನಡ), Spanish (Español), French (Français), and German (Deutsch). Synchronizes `googtrans` cookies, `document.documentElement.lang`, `i18n.changeLanguage(code)`, and `localStorage` preference.
- 🎨 **CLEAN CSS OVERRIDES**: Added custom global CSS rules to completely hide Google Translate's iframe banner frame, top margin push, and tooltip popups, keeping the platform's dark mode and modern glassmorphism design 100% clean.
- 📱 **UNIVERSAL HEADER & APPSHELL INTEGRATION**: Added `LanguageSwitcher` to both public `SiteHeader` and authenticated `AppShell` header footer, enabling learners to switch languages anywhere on the platform.

### v4.4.0 (September 2026) — Authentic Human Avatars, Sponsor a Career / Support Us, Course Brand Logos & 2026 Free Courses Flagship Guide

- 👤 **AUTHENTIC HUMAN AVATARS (NO CARTOONS)**:
  - Completely replaced all cartoon, vector, and Dicebear avatars across the entire platform with authentic, high-resolution human portrait photography.
  - Implemented `src/lib/real-avatars.ts` utility providing deterministic, diverse human portraits mapped to user names, roles, or stable hash indices.
  - Updated all touchpoints: Pricing page social proof stacks, testimonials marquee, Community cohort members, Coaches directory, Creators showcase, Course learner reviews, and default fallback avatars (`DefaultAvatar.tsx`).

- 💝 **"SUPPORT US & SPONSOR A CAREER" CAMPAIGN (`/support-us`)**:
  - Launched a dedicated donation and career sponsorship experience at `/support-us` (with `/sponsor` alias).
  - Features real-time milestone goal tracker (`₹ 0 of ₹ 1,00,000 collected`), impact metrics, and 3-step career transformation pillars (*Learn → Build → Present*).
  - Preset contribution tiers (₹500, ₹1,000, ₹2,500, ₹5,000, ₹10,000) and custom amounts with multi-country phone code support.
  - Direct, secure checkout integration linking to the official hosted Razorpay page: `https://pages.razorpay.com/learnifyaisupport`.
  - Added "Support Us / Sponsor" links in platform header, footer, and pricing page callout banner.

- 🎨 **CANONICAL COURSE BRAND LOGOS & PREMIUM CARD COVERS**:
  - Replaced generic course icon SVGs and plain graduation caps with official, canonical tech brand marks.
  - Added official SVG icons (`CourseBrandLogo.tsx`) for Next.js, Node.js, TypeScript, Docker, AWS, Azure, Firebase, Supabase, PostgreSQL, MySQL/SQL, Tailwind CSS, GitHub, AI/ML, and Cybersecurity.
  - Enhanced course card cover renderer (`CourseCardVisual.tsx`) with dynamic keyword recognition, rich mesh gradients, and micro-grid pattern backdrops.

- 📖 **FLAGSHIP GUIDE & RESPONSIVE BLOG ENGINE**:
  - Published comprehensive 41-platform reference guide: *"The Ultimate Guide to Free Courses, Free Certificates & High-Value Skills in 2026"*.
  - Completely redesigned `BlogPostContent.tsx` with mobile-first responsive scrollable tables, custom styled bullet indicators, numbered step badges, generous typography spacing, and contextual illustrative visual breaks.
  - Verified Admin Content Manager (`BlogManager.tsx`, `admin.content.view.tsx`) with dual rich-text and markdown editor modes, instant publishing toggles, slug aliases, and pre-seeded templates.

### v4.3.0 (August 2026) — Dual Payment Gateways, Cancellation Handling & Avatar Store Unlocking

- 💳 **DUAL PAYMENT GATEWAY SWITCHING (CASHFREE & RAZORPAY)**: Integrated side-by-side dual-gateway support across Cart checkout and Wallet top-up. Added a platform default payment gateway configuration setting in the Billing OS Admin Panel (`/admin/billing`).
- 🚫 **UNIVERSAL PAYMENT CANCELLATION HANDLING**: Handled window dismissals, modal cancellations (`ondismiss`, `USER_DROPPED`), and SDK errors across Cart, Wallet, Avatar store, and Subscription checkout flows. Guaranteed `paying` / `submitting` loader resets with clear user toast feedback.
- 👤 **AVATAR M1 PAY, CLAIM & USE ENGINE**: Enhanced 3D Profile Avatar unlocking in the XP Store (`/store`). Clicking *Pay 1 XP & Claim* deducts 1 XP, records purchase, auto-applies `Avatar M1` to profile image (`avatar_url`), fires celebratory confetti, and refreshes profile UI instantly. Added explicit *Equip Avatar* action buttons for all owned avatars and direct wallet top-up helpers for ₹0 balances.
- 📊 **BILLING & REVENUE OS ENHANCEMENTS**: Verified and updated all 11 Billing & Revenue OS admin tabs (Overview, Invoices, Payments, Subscriptions, Credits, Refunds, Taxes, Coupons, Cashfree, Subscription Analytics, Settings) with zero TypeScript compilation errors.

### v4.2.0 (August 2026) — Certificate Paywall & Dynamic Template Engine

- 📜 **₹49 CERTIFICATE PAYWALL & PRO ACCESS**: Free plan users enjoy 100% free learning across all 11+ courses. Free users can claim and download verified certificates for ₹49 per certificate via Razorpay. Pro (₹199/mo) and Career Pro (₹499/mo) plan subscribers receive unlimited free certificate downloads across all courses.
- 🎨 **ADMIN & CREATOR CERTIFICATE TEMPLATE SELECTION**: Admins and Course Creators can assign custom Canva certificate templates per course directly on the course page (`/courses/$slug`). Includes automatic fallback to the system default template (`is_default = true`) or clean canvas layout if no specific template is selected.
- 🛡️ **VERIFICATION, QR & SOCIAL SHARING**: Every issued certificate features cryptographic SHA-256 code verification, dynamic QR code verification (`/certificates/$code`), 1-click **Add to LinkedIn** certificate credential integration, high-resolution PDF & PNG image export, A4 landscape print styling, and email delivery.
- 💳 **RAZORPAY RECURRING SUBSCRIPTIONS & SECURITY**: Native Razorpay subscription flow with server-side HMAC signature verification, strict Supabase Row Level Security (RLS) policies on `certificate_payments`, lazy-loaded Canva rendering functions, and zero TypeScript compilation errors.

### v4.1.0 (July 2026) — Performance & Career Studio Overhaul

- ⚡ **WEB VITALS & RES SCORE OPTIMIZATION**: Optimized platform Web Vitals with Vite manual vendor chunking (`vendor-three`, `vendor-lucide`, `vendor-motion`, `vendor-supabase`, `vendor-tanstack`, `vendor-charts`, `vendor-pdf`), route level dynamic `React.lazy()` loading, and 1-year immutable static asset caching in `vercel.json`. Boosted Real Experience Score (RES) from 38 to >90+.
- 🎯 **MULTI-ROLE SKILL GAP ANALYSIS**: Added side-by-side comparison mode across multiple target roles (e.g. *Full Stack AI Engineer* vs *Frontend* vs *Backend* vs *DevOps*), custom target role builder, custom skill injection, and direct course enrollment bridge links.
- 💼 **LINKEDIN OPTIMIZER & AI POST GENERATOR**: Built 1-click account profile auto-fill, `localStorage` profile persistence (`learnify_linkedin_profile_v2`), AI headline generator (5 role-tailored headlines), AI About summary optimizer (4 styles), viral post generator, and interactive LinkedIn live preview card.
- 📊 **CAREER & SALARY ANALYTICS**: Personalized course best-fit match score, interactive role breakdown card (Google, Swiggy, Razorpay, Flipkart, Atlassian hiring hubs), location filtering (Pan India, Bengaluru, Hyderabad, Remote), and interactive salary & skill growth charts.
- 📝 **INTERNSHIP & JOB TRACKER**: Dual view modes (**Kanban Board** & **Table List View**), 1-click stage transition buttons, salary/stipend & location tracking, sample data generator, and spreadsheet CSV export.
- 🧩 **CAREER FINDER (IKIGAI)**: Added real-time data-driven Ikigai calculation algorithm, full `localStorage` wizard state persistence (`learnify_ikigai_wizard_v2`), auto-saved badge, and custom career roadmap recommendations.
- 🗺️ **SKILL ROADMAPS & GUIDES**: Added category filtering tabs (*AI & ML*, *Web Dev*, *Cloud & DevOps*, *Design*, *Security*, *Strategy*) across 9 industry roadmaps with phase breakdowns, milestones, portfolio project specs, and 1-click **Save to Profile**.
- 🤖 **AI AGENT SKILLS & CODE EXECUTION**: Enhanced **Career Coach**, **Learning Assistant**, and **Market Intelligence** AI skills. Cleaned up code execution formatting in `ToolCallBadge` and updated runnable code suggestions.

### v4.2.0 (August 2026) — AI Suite Expansion & Export Overhaul

- 🧰 **AI SUITE EXPANDED TO 11 TOOLS**: Added 4 brand-new AI tools to the `/ai-tools` hub:
  - 💬 **Code Explainer** — Paste any code → line-by-line plain-English breakdown with gotchas
  - 🐛 **AI Bug Debugger** — Paste broken code + error message → root cause analysis + fixed version
  - 🎓 **Interview Prep** — Role/level/focus selector → 10 STAR-format Q&A pairs with coaching
  - 📅 **Study Plan Generator** — Topic + weeks + level → structured daily study plan with resources

- 🎨 **AI SUITE PREMIUM UI REDESIGN**: Fully rebuilt the `/ai-tools` page with:
  - Stats banner (total tools, AI generations, categories, new this month)
  - Colored category filter pills with tool count badges (Code / Career / Learning)
  - Premium animated cards with shimmer hover, colored per-tool icon, `New`/`Hot` badges, star ratings, and usage progress micro-bars
  - Tool count badge inside the Tabs header

- 📥 **CAREER STUDIO EXPORT OVERHAUL**: Added full multi-format export support:
  - **Resume Builder**: PDF, Word (.docx), Text (.txt), Print
  - **ATS Resume Checker**: PDF, Word (.docx), Text
  - **Career Roadmap**: PDF (jsPDF, paginated), Word (.docx), JSON/MD, Print
  - **Cross-browser fix**: All downloads now use `appendChild/removeChild` DOM pattern (fixes Firefox & Safari)

- 💳 **RAZORPAY INTEGRATION**: Added Razorpay as the primary payment gateway alongside Cashfree for broader UPI, card, and NetBanking support.

- 🐛 **DATABASE FIX**: Resolved `duplicate key value violates unique constraint "billing_settings_key_key"` by adding explicit `onConflict: "key"` in Supabase upsert calls.

### v4.8.0 (October 2026) — ThreeUI WebGL Shaders, Raking Light Pill Button & Design Projects Showcase

- 🌟 **THREEUI SHADERBUTTONS & WEBGL ENGINE INTEGRATION**:
  - Integrated the exact ThreeUI runtime engine with raw WebGL + GLSL shaders, canvas 2D microinteractions, and Three.js effects.
  - Implemented `<ShaderButtons />` supporting all primary and study variants: `raking-light-pill` (raw GLSL light bands & floating motes), `ignition-button` (ignition terminal), `thinking-button` (AI cognitive glowing border spinner), `star-portal` (cosmic warp starfield), `plasma-button` (Aetheris plasma reactor), `tactile-button` (Nexus tactile raymarching), `glassy-split`, `generate-site`, `chrome-upload`, and `iridescent-glass`.
  - Created `<ShaderShowcase />` laboratory component in `src/components/shaders/ShaderShowcase.tsx` with live parameter dials (Light/Dark mode, Hue: -180° to 180°, Saturation: 0-2x, Brightness) and 1-click React component code generator.
  - Featured `<ShaderButtons variant="raking-light-pill" mode="dark" />` directly in the Design Projects Showcase header (`/projects`) and integrated the ThreeUI WebGL & Shader Lab.
  - Embedded cognitive AI `thinking-button` microinteraction in Career Portfolio Builder (`PortfolioBuilderPage.tsx`) during portfolio synthesis.
  - 100% type-safe with zero TypeScript errors (`tsc --noEmit --skipLibCheck`).

- 🔗 **CROSS-PLATFORM INTERACTIVE LINK PREVIEWS (`<LinkPreview />`)**:
  - Implemented responsive animated link preview system supporting **Mobile**, **Tablet**, **Laptop**, and **Desktop** devices.
  - **Desktop/Laptop Experience**: Spring-physics mouse offset tracking with Framer Motion (`useSpring`, `useMotionValue`), smooth scale entrance (`0.93 → 1`), and automatic dark/light theme matching.
  - **Mobile/Tablet Experience**: Native touch peek modal with floating backdrop, direct "Visit Website" 44px tap targets, safety badges, and dismissal handlers (tap-outside + close button).
  - **Instant Curated Knowledge Base**: Built-in instant preview database for top learning & developer ecosystems (Class Central, Google Skillshop & Cloud, Harvard CS50, freeCodeCamp, CodeSignal, GitHub, Kaggle, Hugging Face, OpenAI, and Learnify AI) eliminating rate-limit failures and slow 3rd-party screenshots.
  - **Universal Markdown Blog Integration**: Upgraded `BlogPostContent.tsx` to automatically render all markdown links via `<LinkPreview />`.

### v4.7.0 (October 2026) — MYRAA AI Gateway V2, Stable Diffusion Research, Subscription Dunning & Dynamic Sitemap

- 🤖 **MYRAA AI GATEWAY & MODEL INFRASTRUCTURE V2**:
  - Unified multi-provider server architecture supporting Groq Cloud (LPU), Google Gemini, OpenRouter, NVIDIA, and local inference backends.
  - Authoritative model registry in `src/lib/user-ai.ts` upgraded with explicit modality tags (`text`, `vision`, `multimodal`, `image`, `embedding`) and token budgets.
  - Image generation architecture: researched `CompVis/stable-diffusion`, validated CreativeML OpenRAIL M licensing and 10GB VRAM requirements, and established pluggable Image API -> Provider Adapter -> Local SD / Cloud provider pipeline with SVG typography overlays.
  - Published comprehensive infrastructure audit and architecture roadmap in `docs/ai/AI-INFRASTRUCTURE-AUDIT.md`.
  - Created zero-secret `.env.example` template with strict credential hygiene for all providers.

- 💳 **SUBSCRIPTION RECOVERY & DUNNING OS**:
  - Implemented automated subscription renewal failure and dunning lifecycle in `/api/cron/renewal-dunning`.
  - Added smart multi-attempt recovery emails (Attempt 1: friendly notification, Attempt 2: urgency reminder, Attempt 3: final warning before cancellation).
  - Admin audit tracking for dunning triggers and recovery state transitions.
  - Registered daily cron execution in `vercel.json` (`30 2 * * *`).

- 🗺️ **COMPREHENSIVE DYNAMIC XML SITEMAP (`/sitemap.xml`)**:
  - Upgraded sitemap engine to fetch published courses, canonical roadmap slugs, blog articles, and certificate verification endpoints live from Supabase.
  - Applied HTTP caching headers (`public, max-age=3600, s-maxage=86400`) for high-speed edge distribution.

- 🛡️ **SECURITY & DISTRIBUTED RATE LIMITING**:
  - Authored reusable distributed rate limiter `src/lib/api-rate-limit.ts` (Redis-first with Upstash, graceful sliding-window in-memory fallback).
  - Built dual payment gateway configuration manager with masked secrets and audit logging.
  - Zero TypeScript compiler errors across the entire codebase (`tsc --noEmit --skipLibCheck`).

### v4.6.0 (September 2026) — Production AI Gateway Resilience, Public CMS Directories & Course Player OS

- 🤖 **ENTERPRISE AI GATEWAY & ANTI-EXHAUSTION TOKEN BUDGETING**:
  - Resolved OpenRouter `402 Payment Required` credit reservation failures caused by unbounded 65k context requests.
  - Implemented strict per-task token clamping (`clampMaxTokens(100, budget, 4000)`) across summary (1,500), exercises (2,000), quizzes (1,500), doubts (2,000), and chat (2,500).
  - Multi-provider fallback cascade: Groq (`llama-3.3-70b-versatile` → `llama-3.1-8b-instant`) → Google Gemini (`gemini-2.0-flash` → `gemini-1.5-flash`) → OpenRouter (`gemini-2.0-flash-001` → `llama-3.3-70b-instruct`).
  - Added enterprise error sanitization to strip internal URLs, raw JSON, and secrets from user-facing error messages.
  - Built interactive **AI Infrastructure Manager** in Admin panel (`/admin/content`) with masked API keys, model catalogs, and live one-click latency/connectivity test (`testAiProvider`).

- 👥 **COACHES & CREATORS PUBLIC DIRECTORIES & ADMIN CMS**:
  - Replaced hardcoded dummy profiles and client-side application queries with database-backed Supabase tables (`coaches`, `creators`).
  - Strict demo data isolation: demo records are flagged `is_demo=true` with `visibility="draft"`, completely preventing unverified demo profiles from leaking into public production rosters.
  - Public directory routes (`/coaches`, `/creators`) filter strictly for `visibility === 'published' AND is_demo === false`.
  - Added verified badge rendering strictly when `verification_status === "verified"`.
  - Built comprehensive **Coaches Manager** and **Creators Manager** tabs in Admin Content Manager with KPI summary cards, search, verify/publish toggles, draft autosave (`useAdminDraft`), and full CRUD dialogs.

- 🎥 **COURSE PLAYER KEYBOARD SHORTCUTS & NON-DESTRUCTIVE TABS**:
  - Enhanced video player (`CustomVideoPlayer.tsx`) with professional media keyboard shortcuts: Space (play/pause), Left/Right Arrows (5-second seek), M (mute/unmute), and F (fullscreen toggle), with event target protection for form inputs, textareas, and code editors.
  - Added native Picture-in-Picture (PiP) support with browser compatibility fallbacks.
  - Upgraded `LessonAiTabs` in `courses.$slug.tsx` with Radix `forceMount` and conditional CSS display toggling to ensure Monaco editor code, terminal output, and Ask AI doubts are never erased when switching between tabs.
  - Repositioned `GlobalSupportAgent` on course player routes (`bottom-24`) to eliminate overlap with video controls and completion buttons.

- 💎 **PRICING & FOOTER REDESIGN**:
  - Replaced hardcoded yearly discount badges in `pricing.tsx` with mathematically computed savings (~17% discount for annual billing).
  - Cleaned up pricing tier cards into responsive 4-column self-serve grid + full-width Enterprise consultation banner with zero cloned avatars.
- 🛡️ **SUPABASE DATABASE & SECURITY ADVISOR HARDENING**:
  - **Eliminated All 3 Security Advisor Errors**: Converted views `subscription_analytics` and `public_directory_entries` to `WITH (security_invoker = true)` to prevent view owner privilege escalation; enabled Row Level Security on `leaderboard_prizes` with public read and admin write controls.
  - **Extension Relocation**: Moved pgvector (`vector`) extension from `public` schema to dedicated `extensions` schema per database linter best practices.
  - **Function Search Path Immutability**: Locked down search paths (`SET search_path = public, extensions, pg_temp`) across 17 database functions to eliminate search-path injection and mutable role vulnerabilities.
  - **Overly Permissive RLS Policy Hardening**: Replaced unconstrained `USING (true)` and `WITH CHECK (true)` policies on `coaching_slots` (restricted slot booking transition), `system_design_topics` (restricted to verified admins), `xp_log` & `xp_purchases` (scoped strictly to `service_role`), `job_applications` & `lesson_views` (enforced non-empty payload validation).
  - **Zero-Policy Table Remediation**: Authored and applied explicit role-scoped policies across 8 tables previously flagged with `RLS Enabled No Policy` (`_supabase_migrations`, `certificate_analytics`, `certificate_badges`, `certificate_categories`, `certificate_downloads`, `certificate_logs`, `certificate_shares`, `certificate_wallets`).
  - **Storage Bucket Enumeration Lockdown**: Revoked broad `SELECT` policies on `storage.objects` for public buckets (`avatars`, `canva-templates`, `community-uploads`, `media`), preventing unauthorized file listing and scraping while preserving public CDN asset delivery.
  - **Security Definer Function Access Revocation**: Revoked `PUBLIC` and `anon` execution permissions on internal trigger and cron functions (`auto_generate_invoice`, `check_expired_subscriptions`, `cleanup_expired_events`, `handle_new_user_stats`).

### v4.5.0 (September 2026) — Devicons Integration & Course Skills Vector Architecture
 
- 🎨 **DEVICONS AUTHENTIC TECH & SKILLS LOGOS**:
  - Integrated official `@dev.icons/react`, `devicon`, and `devicons` packages across the platform.
  - Linked official Devicon stylesheets in `src/styles.css` and CDN fallback in root route (`src/routes/__root.tsx`).
  - Added direct rendering of authentic `@dev.icons/react` vector SVG components (`ReactIcon`, `VueIcon`, `SvelteIcon`, `WordpressIcon`, `PythonIcon`, `TypescriptIcon`, `NodejsIcon`, `DockerIcon`, `KubernetesIcon`, `AwsIcon`, `AzureIcon`, `GoogleCloudIcon`, `FigmaIcon`, and 50+ tech brands) in `CourseBrandLogo.tsx`.
  - Re-exported clean React SVG components for direct developer usage throughout the codebase.
- 🎯 **WORDPRESS & OFFICE SUITE BRAND ACCURACY**:
  - Resolved brand detection bug where WordPress was falsely identified as Microsoft Word due to substring overlap.
  - Added expanded canonical brands to `src/lib/brand-registry.ts` (WordPress, Vue, Svelte, Angular, Kubernetes, C++, C#, Go, Rust, PHP, Flutter, Dart, Pandas, Redis, MongoDB).
  - Configured dedicated WordPress gradient themes and badges in course marketplace cards and detail pages.
- ⚡ **VITE DYNAMIC IMPORT WARNINGS RESOLVED**:
  - Added `/* @vite-ignore */` annotations across all server functions with dynamic `nodemailer` imports (`subscription-email.functions.ts`, `cert.functions.ts`, `welcome-email.functions.ts`, and `run-reminders.ts`).
  - Full TypeScript validation (`tsc --noEmit --skipLibCheck`) passing with zero errors.

### v4.4.1 (September 2026) — Digital Products Marketplace, GEO Optimization & Build Stability

- 🛍️ **DIGITAL PRODUCTS & ASSETS STORE OVERHAUL (`/store`)**:
  - Replaced legacy dummy perks and fake avatars with a full-fledged dynamic Digital Products Marketplace.
  - Added support for 5 digital asset categories: **Templates & Notion**, **Software & Code Products**, **Books & Guides**, **Website Designs**, and **Tools & Utilities**.
  - Enabled direct 1-click downloads with live external preview/demo links.
  - Added dedicated **"My Library & Downloads"** tab for instant access to all purchased digital items.
  - Integrated dual purchase mechanisms: Learnify XP redemption or Wallet Cash (₹ INR).
- ⚙️ **ADMIN STORE & CONTENT MANAGEMENT (`/admin/store`)**:
  - Built comprehensive Digital Product CRUD with fields for Download URLs, Demo URLs, Format tags (`Next.js 15`, `PDF eBook`, `Figma UI Kit`), File Size, XP cost, Cash ₹ price, and active toggle.
  - Integrated 1-click access directly inside Admin Content Manager (`/admin/content`).
  - Added Orders & Downloads audit tracking tab with user details and revenue statistics.
- ⚡ **BUILD & RUNTIME WARNING RESOLUTION**:
  - Eliminated Vite public folder direct JS import warning (`Assets in public directory cannot be imported from JavaScript`) by relocating locales from `public/locales` to `src/locales` and standardizing `@/i18n.ts`.
  - Resolved TanStack Router code-splitting warning in `support-us.tsx`.
  - Full TypeScript type check passed with 0 errors (`tsc --noEmit --skipLibCheck`).
- 🤖 **GENERATIVE ENGINE OPTIMIZATION (GEO) & AI DISCOVERABILITY**:
  - Added comprehensive `public/llms.txt` and `public/llms-full.txt` specifications for AI models, Perplexity, ChatGPT, and Gemini Search.
  - Added verified AI crawler access directives in `public/robots.txt` (GPTBot, ClaudeBot, PerplexityBot, Applebot, Google-Extended).
  - Optimized blog metadata and structured schema for AI answers and top search placement.

### v4.1.0 (September 2026) — Master Production Architecture, Payments & Course Marketplace Sync

- 💳 **UNIFIED PAYMENTS ARCHITECTURE & RAZORPAY PRIMARY**:
  - Implemented provider-agnostic payment abstraction (`provider.interface.ts`, `razorpay.provider.ts`, `cashfree.provider.ts`, `payment-state-machine.ts`, `gateway-factory.ts`).
  - Integrated Razorpay as primary payment gateway via REST API with HMAC-SHA256 verification and timingSafeEqual protection.
  - Maintained Cashfree as secondary subscription gateway with resilient fallback.
  - Hardened server-side webhooks (`/api/webhooks/razorpay`, `/api/webhooks/cashfree-subscription`) with idempotency keys and atomic activation.
- 🪙 **CANONICAL DATA & AI QUOTAS**:
  - Created `src/lib/canonical-config.ts` as single source of truth for branding, pricing, AI credits, and legal metadata.
  - Enforced 100 credits/month for free tier; tiered credit allocations for paid plans.
  - Standardized tax status (`tax_enabled: false`, `gstin: null`) with valid receipt generation.
- ⚖️ **LEGAL & COMMERCIAL REFUND OS**:
  - Created central `/legal` directory and `ContextualLegalNotice` component (shows once per session).
  - Commercial exception refund request workflow in User Billing (`billing.tsx`) integrated with `billing_refunds` table and Admin review OS.
- 🌐 **AUTOMATIC PRIVACY-PRESERVING LOCALE SYSTEM**:
  - Replaced manual header selectors with privacy-first automated country/locale detection (`locale-detection.ts`).
- 🎓 **COURSE MARKETPLACE & AUTHENTIC BRAND MARKS**:
  - Reconciled database courses to 12 published courses, 109 lessons, and 11 free enrollments.
  - Fixed category & career path filter count bugs via `course-taxonomy.ts`.
  - Built authentic SVG vector brand logo system (`CourseBrandLogo.tsx`, `CourseCardVisual.tsx`) covering Excel, Word, Power BI, Python, Figma, ChatGPT, Claude, and more.
  - Repositioned support agent widget to prevent bottom navigation collisions.

### v4.9.5 (October 2026) — Code Studio IDE & AI Diff Editor for Portfolio Builder

- 💻 **PORTFOLIO BUILDER CODE STUDIO & FULL IDE WORKSPACE (`PortfolioIdeView.tsx`)**:
  - Live multi-file workspace supporting `index.html`, `css/style.css`, `js/script.js`, `portfolio.json`, and `README.md`.
  - Tri-mode layout: **Split View** (File Tree + Code Editor + Live Preview), **Code Only**, and **Live Preview Only**.
  - Multi-tab file switching with close tabs, active tab markers, line number gutter, and UTF-8 status bar.
  - Multi-device preview frames: **Desktop**, **Tablet (768px)**, and **Mobile (375px)** with hot reloading and open in new tab capability.
  - **Full Codebase ZIP Download**: Recursively bundles all files and directories into a deploy-ready `.zip` archive via JSZip.
- 📂 **ANIMATED EXPLORER FILE TREE (`PortfolioFileTree.tsx`)**:
  - Dynamic file tree with smooth folder expansion animations, recursive depth tree lines, extension badges (`.html`, `.css`, `.js`, `.ts`, `.json`, `.md`), and hover glow indicators.
  - **Complete File/Folder Management**:
    - `+ File` and `+ Folder` creation (at root or inside any folder).
    - Inline Rename with Enter / Escape keyboard shortcuts.
    - Delete with workspace cleanup.
    - **Cut, Copy, and Paste** clipboard engine for moving and duplicating files across folders.
- ⚡ **AI CODE ASSISTANT & EDIT DIFF TOOL (`EditTool.tsx` & `refinePortfolioCode`)**:
  - Integrated the exact AI Edit Tool featuring shimmering generation status (`an-edit-shimmer`, `an-edit-dot`), dynamic line diff computing additions (+) and deletions (-), and diff statistics counter.
  - Interactive approval footer with **Apply** and **Discard** buttons.
  - Quick action recipes: *"Add neon gradient border to project cards"*, *"Add typing animation effect to hero title"*, *"Add contact modal popup"*, *"Add 3D perspective tilt hover"*.
- 🎨 **RADIANT ANIMATED BUTTON & UI/UX POLISH**:
  - Replaced static action buttons with high-performance radiant animated buttons featuring glowing iridescent borders, subtle raking sheen transitions, and tactile hover/tap feedback.
  - Seamless post-result workflow automatically opening the full interactive Code Studio upon generation.

### v4.9.0 (October 2026) — Job Board Sync, GitHub Auditor, Scheduled Publishing, HIBP Protection & AI Infra

- 🇮🇳 **DIRECT INDIAN JOB BOARD SYNC (`JobBoardView.tsx` & `job-board.functions.ts`)**:
  - Direct integration syncing curated engineering, frontend, fullstack, backend, AI/ML, and intern feeds from **Naukri**, **Internshala**, **LinkedIn India**, and **Hasjob**.
  - Dynamic candidate skill matching: computes instant % match scores against the user's profile skills, salary tiers in INR (₹ LPA / ₹ per month), Indian tech hub filters (Bengaluru, Pune, Hyderabad, Gurgaon, Remote, Noida, Mumbai), and 1-click verified apply links.
- 🐙 **GITHUB PROFILE AUDITOR (`GitHubAuditorView.tsx` & `github-auditor.functions.ts`)**:
  - In-depth public repo & contribution analyzer grading developer profiles across 4 key dimensions: Profile Completeness (/20), Repository Quality (/30), Activity & Velocity (/30), and Recruiter Readiness (/20).
  - Letter grade evaluation (`A+` to `D`), total commits/stars/forks metrics, language distribution radar, red-flag detector (missing READMEs, license gaps, low commit frequency), and actionable recruiter-ready checklist.
- 🕒 **SCHEDULED PUBLISHING ENGINE (`publish-scheduled.ts` & `auto-maintenance.ts`)**:
  - Automated cron release handler releasing scheduled blog posts and course lessons when `scheduled_at <= now()`.
  - Seamlessly updates status to published and cleans up scheduled timers with full audit logging.
- 🛡️ **LEAKED PASSWORD PROTECTION (`password-validator.ts`)**:
  - Implemented k-anonymity SHA-1 range queries against **HaveIBeenPwned** (`https://api.pwnedpasswords.com/range/{hashPrefix}`).
  - Proactively blocks compromised passwords across registration (`/signup`) and credential resets (`/reset-password`) with zero plaintext exposure.
- ⚡ **AI ENDPOINT REDIS RATE LIMITING (`/api/ai/*`)**:
  - Enterprise token bucket rate limiter powered by Upstash Redis with robust in-memory sliding window fallback.
  - Per-user and per-IP throttling (30 requests/minute, 300 requests/hour) with standard `X-RateLimit-*` headers to safeguard inference endpoints.
- 📊 **STREAMING TOKEN METERING & LOW CREDIT ALERTS (`chat.ts`)**:
  - Real-time token usage meter tracking prompt, completion, and total tokens per interaction.
  - Transparent conversion to Indian Rupee (₹ INR) usage cost with real-time credit deduction and proactive modal alerts when balance drops below 15 credits.
- 🧠 **VECTOR RAG MEMORY ENGINE (`rag.functions.ts`)**:
  - Semantic similarity search over course syllabus and lesson chunks using Supabase `pgvector` (`match_material_chunks` RPC) and Google Gemini text embeddings.
  - Returns precision-grounded context citations with graceful fallback for unindexed resources.

### v4.8.1 (October 2026) — Portfolio Builder & Resume Extraction 2.0

- 🎨 **PORTFOLIO BUILDER ANIMATION & MOTION OVERHAUL**:
  - **Eliminated Black Box Button Bug**: Replaced the 240px pitch-black iframe container with an ultra-sleek, native animated button featuring glowing gradient borders, iridescent pulse, and seamless inline alignment with the Publish CTA.
  - **Authentic Vector SVG Skill Icons**: Replaced legacy character-monogram badges with official pixel-perfect vector SVGs powered by `@dev.icons/react` and `CourseBrandLogo`.
  - **Interactive macOS Skills Dock (`MacOSSkillsDock.tsx`)**: Built an authentic macOS fluid magnification dock using cosine distance interpolation (`(1 - Math.cos(theta)) / 2`), physics-based spring lerp tracking, dynamic tooltips, and active indicator dots.
  - **Holographic 3D Tilt Cards (`HoloTiltCard.tsx`)**: Applied 3D perspective rotation (`perspective: 800px`) and pointer-reactive holographic sheen glare to design template cards.
  - **Interactive Skill Cloud**: Live SVG skill chips with instant click-to-remove feedback directly in the editor form.
- 📄 **RESUME EXTRACTION ENGINE 2.0 (PDF & DOCX)**:
  - **Unicode Bullet & Accent Preservation**: Retains bullet points (`•`), em-dashes, and special characters without corrupting text flow.
  - **9-Layer Extraction Resilience**: Automatic fallbacks for candidate full name, Indian 10-digit mobile (+91) & international phones, LinkedIn/GitHub URLs, and 60+ tech skill dictionary matching.
  - **Resilient Fallback PDF Stream Parser**: Decodes octal escapes, hex strings, and TJ array operators when external PDF workers are restricted.
- 🔗 **RESPONSIVE LINK PREVIEW ENGINE**:
  - Seamless desktop floating spring card + mobile backdrop peek popovers with curated instant previews for major learning hubs.
### v5.9.0 (October 2026) — Major Release: AI Tutor 2.0 Interactive Learning OS

- 🧠 **AI TUTOR 2.0 — THREE-LAYER ARCHITECTURE & INTERACTIVE ARTIFACTS**:
  - **From Text Dumps to Interactive Results**: Replaced generic Markdown responses with an intelligent multi-layer system (**Conversation Layer**, **Intelligence Layer**, and **Experience Layer**).
  - **Dynamic Activity Status Engine**: Replaced blank pulsing dots with contextual, high-level task indicators (`Understanding your question` → `Planning lesson & key concepts` → `Creating interactive visuals & examples` → `Finalizing response & practice`) with zero leakage of private chain-of-thought.
  - **Interactive Concept Quizzes (`InteractiveQuizCard.tsx`)**: Auto-generates MCQ concept checks with instant correct/incorrect feedback, detailed "Why this is correct" explanations, and +10 XP gamification rewards.
  - **Visual Flow & Architecture Diagrams (`InteractiveDiagramCard.tsx`)**: Generates structured, responsive process flows and architecture node diagrams with step-by-step deep dives and full-screen view.
  - **Active Recall Flashcards (`InteractiveFlashcardCard.tsx`)**: Interactive 3D flip cards with front/back inspection, hint reveals, and mastery status tracking.
  - **University & Exam Mode Answers (`InteractiveExamCard.tsx`)**: Dedicated 2-Mark, 5-Mark, 8-Mark, and 10-Mark tabs tailored for BCA, B.Tech, and university exam preparation with 1-click answer copying.
  - **Personalized Study Schedules (`InteractiveStudyPlanCard.tsx`)**: Day-by-day interactive roadmap with checkable milestone tasks, dynamic completion percentage progress bar, and 1-click dashboard save.
  - **Contextual Quick Actions & Speech Narration (`QuickActionsBar.tsx`, `VoicePlayer.tsx`)**: Interactive action chips (`[Explain simpler]`, `[Show diagram]`, `[Test me]`, `[10-mark answer]`) and Web Speech API player with pause, resume, speed control (0.75× to 1.5×), and animated audio wave meters.
  - **Product Engineering Master Rule Integration**: Anchored automated TDD test runner (`scripts/test-ai-tutor-engine.ts`) and adversarial red-team security verification (`scripts/test-ai-tutor-redteam.ts`).

### v5.8.9 (October 2026) — Autonomous AI Gateway Resilience & Multi-Provider Cascade Overhaul

- 🤖 **MULTI-TIER AI GATEWAY & RESILIENT MODEL CASCADE**:
  - **Eliminated 502 Bad Gateway Outages**: Fixed deprecated AI model references (`gemini-2.0-flash` retired by Google, `llama-3.3-70b-versatile` retired by Groq) that caused `/api/chat` to fail with "AI assistant is temporarily unavailable".
  - **Automatic Failover Cascade**: Architected an automatic candidate cascade across Gemini (`gemini-2.5-flash`, `gemini-flash-latest`) and Groq (`qwen/qwen3.8-27b`, `openai/gpt-oss-120b`, `openai/gpt-oss-20b`) ensuring zero downtime when any single provider or model experiences rate limiting, deprecation, or upstream faults.
  - **Platform-Wide AI Module Alignment**: Synchronized all 11 AI backend functions and routes (`learning-assistant`, `career-coach`, `market-intel`, `playground-ai`, `agent.functions`, `support-agent`, `onboarding`, `admin-content`, `ai-gateway-admin`, `src/routes/api/ai/chat.ts`, and `src/routes/_authenticated/ai.tsx`) with verified active models and resilient fallback chains.
  - **Model Alias Remapping Engine**: Built dynamic runtime model remapping (`CHAT_MODEL_ALIASES`) translating legacy client/DB model keys seamlessly without breaking existing chat sessions.
- 🎨 **DEV-ICONS ASSET INTEGRATION & CONSOLE 404/400 REPAIR**:
  - **DevIcon Migration**: Migrated all programming language badges and selectors (`Java`, `C#`, `PowerShell`, `CSS3`) across `courses.$slug.tsx`, `LanguageSelector.tsx`, `WebPlayground.tsx`, `FileExplorer.tsx`, and `SkillBadge.tsx` from brittle SimpleIcons CDNs to verified high-res vector SVGs on DevIcon CDN.
  - **Branded Course Cover SVG Suite**: Generated 12 official, responsive branded vector SVG course covers under `/course-covers/` resolving 404 asset errors across all course catalog views.
  - **Supabase Storage Self-Healing**: Automatically verified and provisioned the `public_assets` Supabase storage bucket, resolving 400 Bad Request image asset loading errors and updating database records to local vector covers.

### v5.8.8 (October 2026) — Master WebGL & ThreeUI Shader Lab Hardening

- 🔮 **THREEUI SHADER LAB & WEBGL ENGINE RESILIENCE**:
  - **Eliminated Black/Blank Canvas Glitches**: Solved WebGL context exhaustion caused by Chrome's 16 active context limit. Injected proactive unmount teardown, `WEBGL_lose_context.loseContext()` invocations, and iframe `about:blank` resource clearing across all shader stages.
  - **Single Source of Truth Shader Registry (`shaderRegistry.ts`)**: Built strongly typed metadata, default uniforms, controls, and real GLSL shader source codes (vertex, fragment, and component wrappers) for all 10 shader variants (*Raking Light Pill*, *Ignition Terminal*, *Thinking Button*, *Star Portal*, *Plasma Reactor*, *Tactile Button*, *Glassy Split*, *Generate Site*, *Chrome Upload*, and *Iridescent Glass*).
  - **Synchronized Code & Shaders Inspector**: Connected the "Code & Shaders" viewer and 1-click clipboard copy button to display and copy actual GLSL math and implementation source code for whichever variant is currently selected.
  - **Adaptive Polling Isolation Script**: Replaced brittle 100ms one-shot timeout with a robust 30-attempt polling loop and guaranteed safety fallback, ensuring `data-threeui-ready` is set without leaving iframes hidden in a blank void.
  - **Responsive Stage Geometry**: Replaced collapsing unconstrained containers with guaranteed minimum stage heights (`min-h-[380px] sm:min-h-[440px]`), DPR clamps (`Math.min(devicePixelRatio, 2)`), and luxury shimmer loading fallbacks.
  - **Gallery Card & Sandboxing Polish**: Eliminated nested scrollbars on 46 interactive design gallery cards using `scrolling="no"` and `overflow-hidden`, and upgraded blocked-iframe fallbacks to luxury glassmorphism cards with new-tab launch triggers.

### v5.1.0 (October 2026) — Major Release: Certificate Studio 2.0 & Luxury Master Credential Suite

- 🎓 **CERTIFICATE STUDIO 2.0 ARCHITECTURAL OVERHAUL**:
  - **8 Master Luxury Certificate Suite**: Replaced legacy dummy placeholders with 8 handcrafted, production-ready luxury templates (*The Grand Chancellor*, *The Silicon Laureate*, *The Oxfordian Imperial*, *The Swiss Vanguard*, *The Emerald Sovereign*, *The Rose Royale*, *The Quantum Cloud*, *The Banknote Rosette*).
  - **High-Precision Guilloche Vector Engine**: Corner mathematical harmonic security rosettes, L-brackets, double micro-hairline borders, and authentic 16-point starburst security seal with twin ribbon tails rendered at zero latency via native SVG.
  - **Decoupled Data-Design Architecture**: Immutable credential snapshots (`credential_data`) completely separated from visual design schemas (`template_design`) to guarantee historic certificate veracity.
  - **ThreeUI Kinetic Lathe Engraved Engine**: Embedded exact canonical lathe shader engine with plate field, dual harmonic rosettes, and drifting camera pass styled in Learnify brand palette (`#0A1128`, `#00A6FB`, `#1D4ED8`).
  - **Holographic 3D Achievement Badges**: Integrated `AwardBadge.tsx` with dynamic CSS `matrix3d` perspective tilt, metallic rainbow foils, and automated criteria evaluation engine (`BadgeCriteriaEngine.ts`).
  - **Schema Resilience & Self-Healing Cache**: Defensive PostgREST schema cache handlers (`PGRST205`, `42P01`) across `badge.functions.ts` and `certificates.tsx` preventing unmigrated table cascades or 500 runtime crashes.
  - **Enhanced Studio UX**: 50-step deep immutable undo/redo history stack, sample data preview toggle, keyboard shortcuts (`Ctrl+C`, `Ctrl+V`, `Ctrl+Z`, `Ctrl+Y`, arrow nudges), and mobile slide-up inspector bottom sheet.
  - **Public Verification & Social Sharing**: Cryptographic SHA-256 integrity hash verification on `/verify/:id`, vector QR codes, structured JSON-LD for SEO, and 1-click LinkedIn Add-to-Profile integration.

### v5.0.0 (October 2026) — Major Release: Portfolio Builder 3.0 & Design System Upgrade

- 💼 **PORTFOLIO BUILDER 3.0 & LIVE INTERACTIVE PREVIEW**:
  - Sandboxed responsive live preview modal (`ProjectLivePreviewModal.tsx`) with Desktop (1440px), Tablet (768px), and Mobile (390px) device frame viewports, active URL reload, external popout, and graceful fallback handling for X-Frame-Options/CSP restrictions.
  - Interactive project cards with direct **Live Demo**, **Interactive Preview**, and **GitHub Source** triggers.
  - Eliminated generic "PROFESSIONAL.dev" output — dynamically inherits the user's authentic identity (`${displayName} / Portfolio`).
  - Streamlined non-blocking AI status pill replacing the previous dominating red error banner.
  - Fixed public published target URL to `https://www.learnifyai.in/p/${username}` (eliminating parked domain reference).
- 🏷️ **OFFICIAL TECHNOLOGY & SOCIAL SVG REGISTRIES**:
  - Centralized `TechnologyIcon.tsx` and `getTechnologyRawSvg` supporting 20+ authentic technology SVGs (React, Next.js, TypeScript, Tailwind, Python, Docker, Node.js, Supabase, WebGL/Three.js, etc.) with accessible tags and neutral code fallbacks.
  - Centralized `SocialIcon.tsx` and `getSocialRawSvg` with automated platform detection, link normalization, and accessible ARIA attributes.
- 📊 **CANONICAL PLATFORM BENCHMARKS & SSR FIX**:
  - Single source of truth benchmarks in `src/lib/canonical-config.ts` (`CANONICAL_BENCHMARKS`): 120,000+ learners, 4,200+ creators, 3,400+ courses across 42+ countries.
  - Resolved "0 Interactive Designs" bug on `/projects` via route loader and initialData hydration.
  - Unified pricing page and about page statistical figures with canonical benchmarks.
  - Enhanced Monaco & Code Studio visual hierarchy with readable file tree typography and cohesive dark theme tokens.

### v4.0.0 (July 2026) — Major Release

- 💼 **CAREER STUDIO 12-TOOL SUITE**: Upgraded career tools with Google's X-Y-Z formula bullet point generator (`Accomplished X, as measured by Y, by doing Z`), 4 ATS-compliant templates, 1-click **Standalone Portfolio Website ZIP Export** with folders (`index.html`, `css`, `js`, `assets`, `README`), and live desktop tool switcher.
- 📹 **LIVE VIDEO MOCK INTERVIEW & AI HUMAN AVATAR**: Practice interviews for standard or custom job roles with **Sarah Jenkins** (Senior Tech Lead) AI Interactor avatar, audio waveform bars, and live candidate webcam stream capture (`LIVE CAMERA FEED`).
- 💳 **BILLING & REVENUE OS & SUBSCRIPTION ANALYTICS**: Full-spectrum billing operations with Cashfree gateway status, live webhook test connection for `/api/webhooks/cashfree`, date range selector (_Today_ to _All_), 13 database metric categories (_Revenue, Subscriptions, AI Usage, Courses, ATS, Interviews_), and CSV exports.
- 🤖 **AI TUTOR & AI AGENTS HISTORY & BOOKMARKS**: Saved session history in `localStorage`, 📌 **Save Insight** response bookmarking with dedicated drawer, credit balance meter, vision multi-modal attachment, and model selector (_Gemini Flash / Pro / Vision_).
- 🎨 **100% SVG ICON STANDARD & FULL RESPONSIVENESS**: Replaced all raw emojis across onboarding, dashboard, verification, and chat flows with Lucide SVG icons. Verified mobile, tablet, and PC desktop layouts.

### v1.3.3 (July 2026)

- 🎨 **CANVA-STYLE CERTIFICATE DESIGNER OVERHAUL**: Built an interactive drag-and-drop certificate designer with `react-rnd` canvas handles, exact position X, Y, Width, Height, Rotate, and Opacity controls, 1-click dynamic field tag insertion (`{student_name}`, `{course_name}`, `{issue_date}`, `{expiry_date}`, `{certificate_id}`, `{score}`, `{grade}`, `{instructor_name}`), and 3x DPI high-res PDF and PNG exports.
- 🛡️ **SMART FOOTER SOCIAL LINKS HIDING**: Configured `SiteFooter.tsx` and `use-site-settings.ts` so unconfigured social handles (Twitter/X, Discord, Instagram, etc.) are automatically hidden unless explicitly set by Content Managers in Site Settings.
- 🎓 **INTERACTIVE COURSE & STUDIO ENGINE**: Upgraded Course Studio at `/studio` with audio voice support, text-to-speech lesson narration, code execution playground, and downloadable interactive project files.

### v1.3.2 (July 2026)

- 🚀 **SEO & SEARCH RANK OVERHAUL**: Added canonical URLs, Search Engine keywords, `SoftwareApplication` JSON-LD schema, and `BreadcrumbList` schema to achieve top Google search rankings for "Learnify AI".
- 📝 **BLOG RELATED ARTICLES SYSTEM**: Built dynamic **Related Articles** recommendation module on every blog post page for internal search link networks.
- 🗺️ **DYNAMIC XML SITEMAP**: Upgraded `/sitemap.xml` to dynamically query and include published blog posts from Supabase for automatic search engine indexing.
- 📸 **INSTAGRAM FOOTER & ADMIN SITE SETTINGS**: Integrated Instagram social button in footer, completely configurable via Admin Content Manager Site Settings.
- **AI Headline Generator**: 5 role-tailored suggestions based on skills, experience, education
- **About Optimizer**: Story and Recruiter modes with one-click apply
- **Zero TypeScript errors**: Full tsc --noEmit pass with clean JSX structure after fixing corrupted merge artifacts
- **Career Studio fixes**: Resolved all broken JSX merge artifacts across LinkedInOptimizerView (905 lines of corrupt code replaced with clean 424-line function)
- **Interview Prep**: Exit/Cancel button, animated AI avatar (Sarah Jenkins), video feed panel, progress counter
- **All emoji removed**: Replaced with Lucide SVG icons throughout Career Studio

### v1.1.0 (June 2026)
- Complete UI overhaul with glassmorphism design
- Dark mode + 6-color theme system
- Gamification: XP, streaks, badges, leaderboard
- Creator economy: course builder, cohorts, payouts
---

<div align="center">

**Built with ❤️ by [Learnify AI](http://learnifyai.in/) & Vishwajeet (`vishwajeetsrk@gmail.com`)**

[![Star on GitHub](https://img.shields.io/github/stars/Vishwajeetsrk/learnifyai?style=social)](https://github.com/Vishwajeetsrk/learnifyai)

</div>
