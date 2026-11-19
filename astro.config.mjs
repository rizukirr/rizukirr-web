import { defineConfig } from "astro/config"
import sitemap from "@astrojs/sitemap"
import theme from "./src/styles/ghostty-shiki.json" with { type: "json" }

export default defineConfig({
  site: "https://rizukirr.vercel.app",
  integrations: [sitemap()],
  markdown: { shikiConfig: { theme } },
})
