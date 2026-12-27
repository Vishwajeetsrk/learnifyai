// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - tanstackStart, viteReact, tailwindcss, tsConfigPaths, nitro (build-only using cloudflare as a default target),
//     componentTagger (dev-only), VITE_* env injection, @ path alias, React/TanStack dedupe,
//     error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Force production environment during Vercel builds to prevent jsxDEV runtime errors
if (process.env.VERCEL || !process.env.NODE_ENV) {
  process.env.NODE_ENV = "production";
}

export default defineConfig({
  nitro: {
    preset: process.env.VERCEL ? "vercel" : "node-server",
    output: process.env.VERCEL ? undefined : { dir: "dist", serverDir: "dist/server" },
    // @ts-ignore — passed straight through to Nitro v3 config
    sourcemap: false,
    minify: false,
    vercel: {
      functions: {
        memory: 1024,
        maxDuration: 60,
      },
    },
    publicAssets: [
      {
        dir: "public",
        maxAge: 31536000,
        ignore: ["**/preset-sites/**"],
      },
    ],
    serveStatic: true,
  } as any,
  vite: {
    resolve: {
      alias: {
        "@designcodeio/threeui/style.css": path.resolve(__dirname, "src/shaders/threeui.css"),
        "@designcodeio/threeui": path.resolve(__dirname, "src/shaders/threeui-entry.ts"),
        "motion/react": "framer-motion",
        "motion": "framer-motion",
      },
    },
    css: {
      transformer: "lightningcss",
    },
    envPrefix: ["VITE_", "NEXT_PUBLIC_"],
    // Exclude nodemailer from client-side pre-bundling (dev server)
    optimizeDeps: {
      exclude: ["nodemailer"],
    },
    // Mark heavy browser-only tools and nodemailer as external for SSR
    ssr: {
      external: [
        "nodemailer",
        "monaco-editor",
        "@monaco-editor/react",
        "xlsx",
        "exceljs",
        "sql.js",
        "highlight.js",
        "shiki",
        "mermaid",
        "cytoscape",
        "recharts",
        "@thesvg/react",
        "@hugeicons/core-free-icons",
        "@hugeicons/react",
        "@dev.icons/react",
        "@codesandbox/sandpack-react",
        "@codesandbox/sandpack-themes",
        "jspdf",
        "jspdf-autotable",
        "html2canvas",
        "html2canvas-pro",
        "html-to-image",
        "pdfjs-dist",
        "pdf-lib",
        "canvas-confetti",
        "konva",
        "react-konva",
        "three",
        "@react-three/fiber",
        "@react-three/drei",
        "@xyflow/react",
        "@remotion/player",
        "remotion",
      ],
    },
    build: {
      sourcemap: false,
      minify: "esbuild",
      cssMinify: "lightningcss",
      reportCompressedSize: false,
      chunkSizeWarningLimit: 5000,
      rollupOptions: {
        maxParallelFileOps: 1,
        external: ["nodemailer", "nodemailer/lib/mailer/index.js"],
        onwarn(warning, warn) {
          if (warning.code === "MODULE_LEVEL_DIRECTIVE") {
            return;
          }
          warn(warning);
        },
        output: {
          manualChunks(id) {
            const normalizedId = id.replace(/\\/g, "/");
            if (!normalizedId.includes("node_modules")) return;

            // Core React runtime must be initialized together
            if (
              normalizedId.includes("/node_modules/react/") ||
              normalizedId.includes("/node_modules/react-dom/") ||
              normalizedId.includes("/node_modules/scheduler/")
            ) {
              return "vendor-react";
            }

            // Heavy 3D Canvas libraries
            if (
              normalizedId.includes("/node_modules/three/") ||
              normalizedId.includes("/node_modules/@react-three/")
            ) {
              return "vendor-three";
            }

            // Heavy PDF & Canvas Export tools
            if (
              normalizedId.includes("/node_modules/jspdf/") ||
              normalizedId.includes("/node_modules/html2canvas/") ||
              normalizedId.includes("/node_modules/html2canvas-pro/") ||
              normalizedId.includes("/node_modules/html-to-image/")
            ) {
              return "vendor-pdf";
            }
            if (normalizedId.includes("/node_modules/pdfjs-dist/")) return "vendor-pdfjs";

            // Code & Data Table Editors
            if (
              normalizedId.includes("/node_modules/monaco-editor/") ||
              normalizedId.includes("/node_modules/@monaco-editor/")
            ) {
              return "vendor-monaco";
            }
            if (normalizedId.includes("/node_modules/xlsx/") || normalizedId.includes("/node_modules/exceljs/")) {
              return "vendor-excel";
            }
            if (normalizedId.includes("/node_modules/sql.js/")) return "vendor-sql";
            if (normalizedId.includes("/node_modules/highlight.js/")) return "vendor-highlight";
            if (normalizedId.includes("/node_modules/@tiptap/")) return "vendor-editor";
            if (
              normalizedId.includes("/node_modules/@codesandbox/") ||
              normalizedId.includes("/node_modules/sandpack")
            ) {
              return "vendor-sandpack";
            }
            if (normalizedId.includes("/node_modules/mermaid/") || normalizedId.includes("/node_modules/cytoscape/")) {
              return "vendor-mermaid";
            }
            if (normalizedId.includes("/node_modules/recharts/") || normalizedId.includes("/node_modules/d3-")) {
              return "vendor-charts";
            }
            if (normalizedId.includes("/node_modules/@remotion/")) {
              return "vendor-remotion";
            }
            if (normalizedId.includes("/node_modules/framer-motion/")) {
              return "vendor-motion";
            }
            if (normalizedId.includes("/node_modules/@hugeicons/") || normalizedId.includes("/node_modules/@dev.icons/")) {
              return "vendor-icons-extra";
            }
          },
        },
      },
    },
  },
  tanstackStart: {},
});
