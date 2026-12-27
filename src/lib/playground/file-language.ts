export const EXTENSION_TO_LANGUAGE: Record<string, string> = {
  js: "javascript",
  mjs: "javascript",
  cjs: "javascript",
  jsx: "javascript",
  ts: "typescript",
  tsx: "typescript",
  py: "python",
  html: "html",
  htm: "html",
  css: "css",
  scss: "css",
  less: "css",
  json: "json",
  sql: "sql",
  java: "java",
  cpp: "cpp",
  cc: "cpp",
  cxx: "cpp",
  hpp: "cpp",
  c: "c",
  h: "c",
  cs: "csharp",
  go: "go",
  rs: "rust",
  php: "php",
  rb: "ruby",
  swift: "swift",
  kt: "kotlin",
  kts: "kotlin",
  scala: "scala",
  dart: "dart",
  ex: "elixir",
  exs: "elixir",
  hs: "haskell",
  lua: "lua",
  r: "r",
  pl: "perl",
  sh: "bash",
  bash: "bash",
  ps1: "powershell",
  zig: "zig",
  jl: "julia",
  nim: "nim",
  groovy: "groovy",
  md: "markdown",
  txt: "plaintext",
};

export const LANGUAGE_TO_EXTENSION: Record<string, string> = {
  javascript: "js",
  typescript: "ts",
  python: "py",
  html: "html",
  css: "css",
  json: "json",
  sql: "sql",
  java: "java",
  cpp: "cpp",
  c: "c",
  csharp: "cs",
  go: "go",
  rust: "rs",
  php: "php",
  ruby: "rb",
  swift: "swift",
  kotlin: "kt",
  scala: "scala",
  dart: "dart",
  elixir: "ex",
  haskell: "hs",
  lua: "lua",
  r: "r",
  perl: "pl",
  bash: "sh",
  powershell: "ps1",
  zig: "zig",
  julia: "jl",
  nim: "nim",
  groovy: "groovy",
  markdown: "md",
};

export function detectLanguageFromFilename(filename: string): string | null {
  const clean = String(filename || "").trim().toLowerCase();
  if (!clean.includes(".")) return null;
  const ext = clean.split(".").pop() || "";
  return EXTENSION_TO_LANGUAGE[ext] || null;
}

export function extensionForLanguage(lang: string): string {
  return LANGUAGE_TO_EXTENSION[String(lang || "").toLowerCase()] || "txt";
}

export function rewriteFilenameExtension(filename: string, nextLanguage: string): string {
  const ext = extensionForLanguage(nextLanguage);
  const trimmed = String(filename || "").trim() || "main";
  const lastDot = trimmed.lastIndexOf(".");
  const base = lastDot > 0 ? trimmed.slice(0, lastDot) : trimmed;
  return `${base}.${ext}`;
}
