import { defineConfig } from "vite";
import { sveltekit } from "@sveltejs/kit/vite";
import adapter from "@sveltejs/adapter-static";
import { vitePreprocess } from "@sveltejs/vite-plugin-svelte";
import tailwindcss from "@tailwindcss/vite";
import { readFileSync } from "node:fs";

const host = process.env.TAURI_DEV_HOST;
const pkg = JSON.parse(
  readFileSync(new URL("./package.json", import.meta.url), "utf8"),
);

export default defineConfig(async () => ({
  plugins: [
    tailwindcss(),
    // SvelteKit 3 takes its configuration here and refuses a svelte.config.js.
    // Tauri has no Node.js server to do SSR, so adapter-static with an
    // index.html fallback puts the site in SPA mode:
    // https://svelte.dev/docs/kit/single-page-apps
    // https://v2.tauri.app/start/frontend/sveltekit/
    sveltekit({
      preprocess: vitePreprocess(),
      adapter: adapter({
        fallback: "index.html",
      }),
      // SvelteKit 3 replaced `$lib` with `#lib`. Three hundred files import
      // `$lib`, so the alias keeps them building; moving to `#lib` is its own
      // change.
      alias: { $lib: "src/lib" },
    }),
  ],
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  clearScreen: false,
  build: {
    // Single known webview target (Tauri WebView2 / server-mode Chromium);
    // no need to transpile down or polyfill module preload.
    target: "esnext",
    modulePreload: { polyfill: false },
    reportCompressedSize: false,
  },
  server: {
    port: 1420,
    strictPort: true,
    host: host || false,
    fs: {
      allow: ["."],
    },
    hmr: host
      ? {
          protocol: "ws",
          host,
          port: 1421,
        }
      : undefined,
    watch: {
      // `.boite/worktrees` holds whole checkouts of this repository, made and
      // rewritten by the worktree pool while the dev server is up. Watched,
      // every spare warm is a source tree appearing under the root and the page
      // reloads on work nobody did.
      // `target/**` holds Rust build outputs and DLLs that Windows locks while compiling.
      ignored: ["**/src-tauri/**", "**/.boite/**", "**/target/**"],
    },
  },
}));
