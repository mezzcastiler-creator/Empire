import { readFileSync } from "node:fs";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

// The version shown in the site footer, so anyone can see which release is live.
const appVersion = (JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8")) as { version: string }).version;

// The fonts are self-hosted (src/fonts.css). Preloading them lets them arrive alongside the app
// code, so the first paint already uses them: no font swap, no layout shift, no re-layout.
function preloadFonts(): Plugin {
  return {
    name: "preload-fonts",
    apply: "build",
    transformIndexHtml(_html, ctx) {
      return Object.keys(ctx.bundle ?? {})
        .filter((name) => /(?:^|\/)(?:inter-tight-latin|inter-tight-peso|instrument-serif-latin-italic)-[\w-]+\.woff2$/.test(name))
        .sort()
        .map((file) => ({ tag: "link", attrs: { rel: "preload", href: `/${file}`, as: "font", type: "font/woff2", crossorigin: "" }, injectTo: "head" as const }));
    },
  };
}

export default defineConfig({
  plugins: [react(), preloadFonts()],
  define: { "import.meta.env.VITE_APP_VERSION": JSON.stringify(appVersion) },
  build: {
    target: "es2022",
    sourcemap: false,
    // Fonts stay separate files (never inlined as data: URLs): the security policy allows fonts
    // only from this site, and separate files can be preloaded and cached for a year.
    assetsInlineLimit: (file: string) => (file.endsWith(".woff2") ? false : undefined),
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
  },
} as Parameters<typeof defineConfig>[0]);
