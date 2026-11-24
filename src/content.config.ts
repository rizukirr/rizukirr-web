import { defineCollection } from "astro:content"
import { glob } from "astro/loaders"
import { z } from "astro/zod"
import { parseTags } from "./lib/tags"

const notes = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/notes" }),
  schema: z
    .object({
      title: z.string(),
      date: z.coerce.date(),
      tag: z.union([z.string(), z.array(z.string())]).default([]).transform(parseTags),
      summary: z.string().default(""),
      // Series title, for notes in a folder. Optional, the folder name is used without it.
      series: z.string().optional(),
      // Position in the series. Optional, parts without it are ordered by date.
      part: z.number().int().positive().optional(),
      draft: z.boolean().default(false),
    })
    // Drafts may leave these empty, a published note may not.
    .superRefine((n, ctx) => {
      if (n.draft) return
      if (!n.tag.length) ctx.addIssue({ code: "custom", path: ["tag"], message: "a published note needs at least one tag" })
      if (!n.summary.trim()) ctx.addIssue({ code: "custom", path: ["summary"], message: "a published note needs a summary" })
    }),
})

export const collections = { notes }
