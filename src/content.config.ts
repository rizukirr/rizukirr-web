import { defineCollection } from "astro:content"
import { glob } from "astro/loaders"
import { z } from "astro/zod"

const notes = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/notes" }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    tag: z.enum(["mobile", "systems"]),
    summary: z.string(),
    draft: z.boolean().default(false),
  }),
})

export const collections = { notes }
