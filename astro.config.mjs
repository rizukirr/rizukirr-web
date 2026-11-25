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
  },
  markdown: { shikiConfig: { theme } },
})
