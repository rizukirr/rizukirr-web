import { defineCollection } from "astro:content"
import { glob } from "astro/loaders"
import { z } from "astro/zod"
import { parseTags } from "./lib/tags"

const notes = defineCollection({
  // init.md is a series' name and description, not a note.
  loader: glob({ pattern: ["**/*.md", "!**/init.md"], base: "./src/content/notes" }),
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

// notes/<series>/init.md: optional name and description for that series.
const seriesMeta = defineCollection({
  loader: glob({ pattern: "**/init.md", base: "./src/content/notes" }),
  schema: z.object({
    name: z.string().trim().min(1),
    description: z.string().trim().default(""),
  }),
})

export const collections = { notes, seriesMeta }
