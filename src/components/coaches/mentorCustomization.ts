export type MentorTone = "candid" | "encouraging" | "socratic" | "concise" | "deep_dive";

export interface CustomSkillFile {
  id: string;
  name: string;
  size: string;
  content: string;
  uploadedAt: string;
}

export interface MentorPluginsConfig {
  gmail: boolean;
  googleDocs: boolean;
  googleSheets: boolean;
  googleSlides: boolean;
  github: boolean;
  webSearch: boolean;
}

export interface MentorCustomization {
  mentorId: string;
  customName?: string;
  customTitle?: string;
  customAvatarColor?: string;
  learnerBackground: string;
  careerGoal: string;
  preferredTone: MentorTone;
  customPrompt: string;
  plugins: MentorPluginsConfig;
  googleConnected?: boolean;
  googleAccountEmail?: string;
  googleDriveEnabled?: boolean;
  customSkills?: CustomSkillFile[];
  mentorLevel: number;
  mentorXp: number;
  updatedAt: string;
}

export const DEFAULT_PLUGINS: MentorPluginsConfig = {
  gmail: true,
  googleDocs: true,
  googleSheets: true,
  googleSlides: true,
  github: true,
  webSearch: true,
};

export const DEFAULT_CUSTOMIZATION = (mentorId: string): MentorCustomization => ({
  mentorId,
  customName: "",
  customTitle: "",
  customAvatarColor: "",
  learnerBackground: "",
  careerGoal: "",
  preferredTone: "candid",
  customPrompt: "",
  plugins: { ...DEFAULT_PLUGINS },
  googleConnected: false,
  googleAccountEmail: "",
  googleDriveEnabled: false,
  customSkills: [],
  mentorLevel: 1,
  mentorXp: 0,
  updatedAt: new Date().toISOString(),
});

export function getMentorCustomization(mentorId: string): MentorCustomization {
  try {
    const raw = localStorage.getItem(`learnify_mentor_config_${mentorId}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        ...DEFAULT_CUSTOMIZATION(mentorId),
        ...parsed,
        plugins: { ...DEFAULT_PLUGINS, ...parsed.plugins },
      };
    }
  } catch {}
  return DEFAULT_CUSTOMIZATION(mentorId);
}

export function saveMentorCustomization(config: MentorCustomization): void {
  try {
    localStorage.setItem(
      `learnify_mentor_config_${config.mentorId}`,
      JSON.stringify({ ...config, updatedAt: new Date().toISOString() })
    );
  } catch (err) {
    console.error("Failed to persist mentor customization:", err);
  }
}

// ==========================================
// REAL PLUGIN WORKING UTILITIES & EXPORTERS
// ==========================================

export function openGmailCompose(opts: { to?: string; subject: string; body: string }): void {
  const params = new URLSearchParams();
  params.set("view", "cm");
  params.set("fs", "1");
  if (opts.to) params.set("to", opts.to);
  params.set("su", opts.subject);
  params.set("body", opts.body);
  const url = `https://mail.google.com/mail/?${params.toString()}`;
  window.open(url, "_blank", "noopener,noreferrer");
}

export function parseCsvRows(csvData: string): string[][] {
  return csvData
    .trim()
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0)
    .map((line) => {
      const cells: string[] = [];
      let current = "";
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
          if (inQuotes && line[i + 1] === '"') {
            current += '"';
            i++;
          } else {
            inQuotes = !inQuotes;
          }
        } else if (ch === "," && !inQuotes) {
          cells.push(current.trim());
          current = "";
        } else {
          current += ch;
        }
      }
      cells.push(current.trim());
      return cells;
    });
}

export function openGoogleDocsWithContent(title: string, markdownContent: string): void {
  // Copy formatted text to clipboard so user can paste cleanly into a new Doc
  navigator.clipboard?.writeText(`# ${title}\n\n${markdownContent}`).catch(() => {});
  window.open("https://docs.google.com/document/create", "_blank", "noopener,noreferrer");
}

export function openGoogleSheetsWithData(title: string, csvData: string): void {
  // Preserve commas inside quoted fields (e.g. "₹85,00,000") by building true TSV rows
  const rows = parseCsvRows(csvData);
  const tsv = rows.map((r) => r.join("\t")).join("\n");
  navigator.clipboard?.writeText(tsv).catch(() => {});
  window.open("https://sheets.new", "_blank", "noopener,noreferrer");
}

export function openGoogleSlidesWithDeck(title: string, slidesOutline: string): void {
  // 1. Copy presentation outline to clipboard
  navigator.clipboard.writeText(`PRESENTATION: ${title}\n\n${slidesOutline}`);
  // 2. Open new Google Slides presentation
  window.open("https://slides.new", "_blank", "noopener,noreferrer");
}

export function downloadFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
