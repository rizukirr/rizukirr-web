import { defineConfig } from "astro/config"
import sitemap from "@astrojs/sitemap"
import theme from "./src/styles/ghostty-shiki.json" with { type: "json" }

export default defineConfig({
  site: "https://rizukirr.vercel.app",
  integrations: [sitemap()],
  // Posts moved from /notes/ to /blog/. Old links keep working (vercel.json adds a real 301 on Vercel).
  redirects: {
    "/notes": "/blog",
    "/notes/[series]": "/blog/[series]",
    "/notes/[...slug]": "/blog/[...slug]",
    "/blog/terminal/03-escape-sequence-part-2": "/blog/terminal/02-escape-sequences",
    "/blog/terminal/04-escape-sequence-part-3": "/blog/terminal/02-escape-sequences",
    "/blog/terminal/05-escape-sequence-part-4": "/blog/terminal/02-escape-sequences",
    "/blog/terminal/06-terminal-as-state-machine": "/blog/terminal/03-terminal-as-state-machine",
    "/blog/terminal/07-bytes-vs-cells": "/blog/terminal/03-terminal-as-state-machine",
  },
  markdown: { shikiConfig: { theme } },
})
