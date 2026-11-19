import rss from "@astrojs/rss"
import type { APIContext } from "astro"
import { getNotes } from "../lib/notes"

export async function GET(context: APIContext) {
  const notes = await getNotes()
  return rss({
    title: "Rizki Rakasiwi, notes",
    description: "Notes on Android internals and low-level code.",
    site: context.site!,
    items: notes.map((n) => ({ title: n.data.title, pubDate: n.data.date, description: n.data.summary, link: `/notes/${n.id}/` })),
  })
}
