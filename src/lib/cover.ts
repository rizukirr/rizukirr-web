// The first raster image in a post's body: its cover on the home page. Posts write images as
// <img ...> tags or markdown ![alt](src). SVG diagrams are skipped, they are figures, not covers.
export interface Cover { src: string; alt: string; width: number; height: number }

const attr = (tag: string, name: string) => new RegExp(`\\b${name}="([^"]*)"`).exec(tag)?.[1]

export function coverOf(body: string): Cover | null {
  const found = [...body.matchAll(/<img\b[^>]*>|!\[([^\]]*)\]\(([^)\s]+)[^)]*\)/g)]
  for (const m of found) {
    const tag = m[0]
    const src = tag.startsWith("<") ? attr(tag, "src") : m[2]
    if (!src || /\.svg(\?|$)/i.test(src)) continue
    const alt = (tag.startsWith("<") ? attr(tag, "alt") : m[1]) ?? ""
    return { src, alt, width: Number(attr(tag, "width")) || 1600, height: Number(attr(tag, "height")) || 900 }
  }
  return null
}
