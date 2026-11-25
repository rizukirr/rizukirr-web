// `tag: systems, terminal, c` and `tag: [systems, terminal]` both become ["systems", "terminal", "c"].
export function parseTags(v: string | string[]): string[] {
  const raw = Array.isArray(v) ? v : v.split(",")
  const tags = raw.map((t) => t.trim().toLowerCase().replace(/\s+/g, "-")).filter(Boolean)
  return [...new Set(tags)]
}

const fixed: Record<string, string> = { mobile: "var(--green)", systems: "var(--magenta)" }
const palette = ["var(--blue)", "var(--cyan)", "var(--yellow)", "var(--red)", "var(--green)", "var(--magenta)"]

// Same tag, same color on every build, with no list to maintain.
export function tagColor(tag: string): string {
  if (fixed[tag]) return fixed[tag]
  let h = 0
  for (const ch of tag) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return palette[h % palette.length]
}

// Every tag in use, most used first, then alphabetical.
export function tagCounts(lists: string[][]): [string, number][] {
  const counts = new Map<string, number>()
  for (const tags of lists) for (const t of tags) counts.set(t, (counts.get(t) ?? 0) + 1)
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
}

// The notes list filtered to one tag. The notes page reads ?tag= on load.
export function tagHref(tag: string): string {
  return `/blog/?tag=${encodeURIComponent(tag)}`
}
