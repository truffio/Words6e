import { defineConfig, type Plugin } from "vite";
import { SITE_MODE_META_NAME, parseSiteMode, type SiteMode } from "./src/shared/site-mode.ts";

/** Marks the built index.html with the site mode, so a plain HTTP request can check it. */
function siteModeMarker(mode: SiteMode): Plugin {
  return {
    name: "words6e-site-mode-marker",
    transformIndexHtml(html) {
      return {
        html: html.replace("<html", `<html data-site-mode="${mode}"`),
        tags: [
          {
            tag: "meta",
            attrs: { name: SITE_MODE_META_NAME, content: mode },
            injectTo: "head-prepend",
          },
        ],
      };
    },
  };
}

// Site mode: VITE_SITE_MODE=test|prod (default test), read when the config is loaded.
export default defineConfig(() => {
  const mode = parseSiteMode(process.env.VITE_SITE_MODE);
  return {
    define: {
      "import.meta.env.VITE_SITE_MODE": JSON.stringify(mode),
    },
    plugins: [siteModeMarker(mode)],
    build: {
      target: "es2022",
    },
  };
});
