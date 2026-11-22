import { defineCollection } from "astro:content"
import { glob } from "astro/loaders"
import { z } from "astro/zod"
import { parseTags } from "./lib/tags"

const notes = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/notes" }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    tag: z.union([z.string(), z.array(z.string())]).transform(parseTags).pipe(z.array(z.string()).min(1)),
    summary: z.string(),
    draft: z.boolean().default(false),
  }),
})

export const collections = { notes }
