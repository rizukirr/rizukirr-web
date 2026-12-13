import { readdirSync, readFileSync, statSync } from "node:fs"
import { join } from "node:path"
import { gzipSync } from "node:zlib"

const BUDGET = { html: 45 * 1024, js: 6 * 1024, css: 15 * 1024 }
const DIST = "dist"
const gz = (p) => gzipSync(readFileSync(p)).length

function pages(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) return pages(p)
    return name === "index.html" ? [p] : []
  })
}

let failed = false
for (const page of pages(DIST)) {
  const html = readFileSync(page, "utf8")
  const assets = [...html.matchAll(/(?:src|href)="(\/_astro\/[^"]+\.(js|css))"/g)]
  const sum = { html: gz(page), js: 0, css: 0 }
  for (const [, url, ext] of new Map(assets.map((m) => [m[1], m])).values()) sum[ext] += gz(join(DIST, url))
  const over = Object.keys(BUDGET).filter((k) => sum[k] > BUDGET[k])
  const fmt = (k) => `${k} ${(sum[k] / 1024).toFixed(1)}KB/${BUDGET[k] / 1024}KB`
  console.log(`${over.length ? "FAIL" : "ok  "} ${page}  ${["html", "js", "css"].map(fmt).join("  ")}`)
  if (over.length) failed = true
}
process.exit(failed ? 1 : 0)
