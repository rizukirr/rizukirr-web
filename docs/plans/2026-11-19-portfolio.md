# rizukirr-web portfolio and blog: Implementation Plan

**Spec:** docs/specs/2026-11-19-portfolio-design.md
**Goal:** Ship the approved v4 terminal portfolio and blog as a static Astro site on rizukirr.vercel.app.
**Architecture:** Astro 7 static output with TypeScript strict and no UI framework. Repo data is fetched from the GitHub REST API at build time with a committed JSON fallback, and blog posts are a Markdown content collection. Interactivity is three small TypeScript modules (picker, notes search, keyboard shortcuts) loaded through Astro `<script>` tags, and every pure piece of logic lives in `src/lib` with Vitest tests.

## Global constraints

- Exact versions, all observed with `npm view` and installed together in a probe on 2026-11-19: `astro@7.4.13`, `@astrojs/rss@4.0.19`, `@astrojs/sitemap@3.7.6`, `@fontsource/jetbrains-mono@5.3.0`, dev `@astrojs/check@0.9.12`, `typescript@6.0.3`, `vitest@5.1.1`. TypeScript 7 is refused by `@astrojs/check@0.9.12` (peer range `^5.0.0 || ^6.0.0`), so TypeScript stays on 6.
- Node `>=22.23.4` (the `engines` range of astro 7.4.13). The local machine runs v26.13.1.
- No other runtime or dev dependency.
- `tsconfig.json` extends `astro/tsconfigs/strict`.
- `npm run build` is `astro check && astro build` and must exit 0 at the end of every task.
- Every colour and font goes through a CSS variable in `src/styles/tokens.css`. Palette: bg `#0B0F19`, raised `#0F1422`, line `#2A3150`, sel `#1E2437`, fg `#D8D9F7`, bright `#F1F5FF`, dim `#5C6589`, blue `#7AA2F7`, green `#8BD5A8`, magenta `#B49CF5`, yellow `#F2C47E`, cyan `#38BDF8`, red `#F27A9B`.
- One font: JetBrains Mono Regular and Bold, Latin subset, via `@fontsource/jetbrains-mono/latin-400.css` and `latin-700.css`. Star and fork marks are the Unicode characters ★ and ⑂.
- Square corners. One breakpoint at 760px. Container max 1440px with 48px gutters on desktop and 20px below 760px. Post body 16px, line height 1.75, max 72ch.
- Animate only `transform`, `opacity` and colours. Every animation has a `prefers-reduced-motion: reduce` fallback.
- Commit messages are plain, with no `Co-Authored-By` or any attribution trailer.
- Work happens in `/home/rizukirr/Projects/rizukirr-web` (git repo already initialised on `main` with the spec committed).

### Task 1: Scaffold, tokens, layout shell → verify: `npm run build` exits 0 and `dist/index.html` exists

**Files:**
- Create: `package.json`, `tsconfig.json`, `astro.config.mjs`, `.gitignore`, `src/env.d.ts`
- Create: `src/styles/tokens.css`, `src/styles/base.css`, `src/styles/ghostty-shiki.json`
- Create: `src/layouts/Terminal.astro`, `src/components/TmuxBar.astro`, `src/components/Pager.astro`
- Create: `src/lib/assets.ts`, `src/pages/index.astro`
- Create: `public/resume.pdf`, `public/rizki.png`, `public/rizki-terminal.png`

- [x] Step 1: Write `package.json`:

```json
{
  "name": "rizukirr-web",
  "type": "module",
  "private": true,
  "engines": { "node": ">=22.23.4" },
  "scripts": {
    "dev": "astro dev",
    "build": "astro check && astro build",
    "preview": "astro preview",
    "test": "vitest run",
    "size": "node scripts/size.mjs",
    "snapshot": "node scripts/snapshot-repos.mjs"
  },
  "dependencies": {
    "astro": "7.4.13",
    "@astrojs/rss": "4.0.19",
    "@astrojs/sitemap": "3.7.6",
    "@fontsource/jetbrains-mono": "5.3.0"
  },
  "devDependencies": {
    "@astrojs/check": "0.9.12",
    "typescript": "6.0.3",
    "vitest": "5.1.1"
  }
}
```

- [x] Step 2: Write `tsconfig.json`:

```json
{
  "extends": "astro/tsconfigs/strict",
  "include": [".astro/types.d.ts", "**/*"],
  "exclude": ["dist"]
}
```

- [x] Step 3: Write `.gitignore`:

```
node_modules/
dist/
.astro/
.vercel/
```

- [x] Step 4: Write `src/env.d.ts`:

```ts
/// <reference types="astro/client" />
```

- [x] Step 5: Write `src/styles/ghostty-shiki.json` (Shiki theme from the Ghostty palette):

```json
{
  "name": "ghostty",
  "type": "dark",
  "colors": { "editor.background": "#0F1422", "editor.foreground": "#D8D9F7" },
  "tokenColors": [
    { "scope": ["comment", "punctuation.definition.comment"], "settings": { "foreground": "#5C6589" } },
    { "scope": ["keyword", "storage", "storage.type", "storage.modifier"], "settings": { "foreground": "#B49CF5" } },
    { "scope": ["constant.numeric", "constant.language", "entity.name.type", "support.type", "entity.name.class"], "settings": { "foreground": "#F2C47E" } },
    { "scope": ["entity.name.function", "support.function", "meta.function-call"], "settings": { "foreground": "#7AA2F7" } },
    { "scope": ["string", "string.quoted"], "settings": { "foreground": "#8BD5A8" } },
    { "scope": ["variable", "variable.other"], "settings": { "foreground": "#D8D9F7" } }
  ]
}
```

- [x] Step 6: Write `astro.config.mjs`:

```js
import { defineConfig } from "astro/config"
import sitemap from "@astrojs/sitemap"
import theme from "./src/styles/ghostty-shiki.json" with { type: "json" }

export default defineConfig({
  site: "https://rizukirr.vercel.app",
  integrations: [sitemap()],
  markdown: { shikiConfig: { theme } },
})
```

- [x] Step 7: Write `src/styles/tokens.css`:

```css
:root {
  --bg: #0B0F19;
  --bg-raised: #0F1422;
  --line: #2A3150;
  --sel: #1E2437;
  --fg: #D8D9F7;
  --fg-soft: #B9BCE0;
  --fg-muted: #8C93BA;
  --bright: #F1F5FF;
  --dim: #5C6589;
  --blue: #7AA2F7;
  --green: #8BD5A8;
  --magenta: #B49CF5;
  --yellow: #F2C47E;
  --cyan: #38BDF8;
  --red: #F27A9B;
  --mint: #A6E8C2;
  --font: "JetBrains Mono", ui-monospace, monospace;
  --s-13: 0.8125rem;
  --s-15: 0.9375rem;
  --s-16: 1rem;
  --s-22: 1.375rem;
  --s-38: 2.375rem;
  --s-46: 2.875rem;
  --gutter: 48px;
  --max: 1440px;
}
@media (max-width: 760px) {
  :root { --gutter: 20px; --s-38: 1.625rem; --s-46: 1.875rem; }
}
```

- [x] Step 8: Write `src/styles/base.css`:

```css
*, *::before, *::after { box-sizing: border-box; }
html, body { overflow-x: clip; }
body {
  margin: 0;
  background: var(--bg);
  color: var(--fg);
  font-family: var(--font);
  font-size: var(--s-15);
  line-height: 1.6;
  font-synthesis: none;
}
a { color: var(--cyan); text-underline-offset: 3px; }
a:hover { color: var(--bright); }
:focus-visible { outline: none; text-decoration: underline; text-decoration-thickness: 2px; box-shadow: 0 2px 0 var(--bright); }
h1, h2, h3 { color: var(--bright); margin: 0; line-height: 1.15; overflow-wrap: break-word; min-width: 0; }
p { margin: 0; }
.wrap { max-width: var(--max); margin: 0 auto; padding: 0 var(--gutter); }
.dim { color: var(--dim); }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.pane { position: relative; border: 1px solid var(--line); margin-top: 12px; }
.pane > .pane-title {
  position: absolute; top: -0.75em; left: 12px; padding: 0 8px;
  background: var(--bg); font-size: var(--s-15); font-weight: 700;
}
.kbd { color: var(--dim); font-size: var(--s-13); }
@media (hover: none) { .kbd, .key-hints { display: none; } }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { transition: none !important; animation: none !important; }
}
```

- [x] Step 9: Write `src/lib/assets.ts` (fails the build when a required file is missing):

```ts
import { existsSync } from "node:fs"

export const REQUIRED_ASSETS = ["public/resume.pdf", "public/rizki.png", "public/rizki-terminal.png"]

export function assertAssets(root: string = process.cwd()): void {
  const missing = REQUIRED_ASSETS.filter((p) => !existsSync(`${root}/${p}`))
  if (missing.length > 0) throw new Error(`Missing required assets: ${missing.join(", ")}`)
}
```

- [x] Step 10: Write `src/components/TmuxBar.astro`:

```astro
---
interface Props { active: 0 | 1 | 2 | 3 }
const { active } = Astro.props
const windows = [
  { n: 0, name: "about", href: "/" },
  { n: 1, name: "projects", href: "/#projects" },
  { n: 2, name: "writing", href: "/notes/" },
  { n: 3, name: "contact", href: "/#contact" },
] as const
---
<nav class="bar" aria-label="Main">
  <div class="left">
    <a class="session" href="/">rizukirr</a>
    {windows.map((w) => (
      <a class:list={["win", { on: w.n === active }]} href={w.href} aria-current={w.n === active ? "page" : undefined}>
        <span>{w.n}</span><span class="name">:{w.name}</span>
      </a>
    ))}
  </div>
  <div class="right">
    <a href="/resume.pdf">resume.pdf</a>
    <span class="dim" id="clock">Bekasi</span>
  </div>
</nav>
<script>
  const el = document.getElementById("clock")
  const fmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" })
  const tick = () => { if (el) el.textContent = `Bekasi ${fmt.format(new Date())}` }
  tick()
  setInterval(tick, 30_000)
</script>
<style>
  .bar { display: flex; justify-content: space-between; align-items: center; background: var(--sel); font-size: 14px; position: sticky; top: 0; z-index: 10; }
  .left, .right { display: flex; align-items: center; }
  .right { gap: 24px; padding-right: 24px; }
  .session, .win { padding: 7px 14px; text-decoration: none; color: var(--fg); }
  .session { background: var(--green); color: var(--bg); font-weight: 700; }
  .win.on { background: var(--blue); color: var(--bg); font-weight: 700; }
  @media (max-width: 760px) {
    .win { padding: 7px 9px; }
    .win:not(.on) .name { display: none; }
    .right a { display: none; }
    .right { padding-right: 12px; }
  }
</style>
```

- [x] Step 11: Write `src/components/Pager.astro`:

```astro
---
interface Props { text: string; right?: string; id?: string }
const { text, right, id } = Astro.props
---
<footer class="pager">
  <span id={id}>{text}</span>
  {right && <span class="right">{right}</span>}
</footer>
<style>
  .pager { display: flex; justify-content: space-between; background: var(--fg); color: var(--bg); padding: 6px 24px; font-size: 14px; }
  .right { color: var(--sel); }
  @media (max-width: 760px) { .pager { padding: 6px 12px; font-size: 12px; } .right { display: none; } }
</style>
```

- [x] Step 12: Write `src/layouts/Terminal.astro`:

```astro
---
import "@fontsource/jetbrains-mono/latin-400.css"
import "@fontsource/jetbrains-mono/latin-700.css"
import "../styles/tokens.css"
import "../styles/base.css"
import TmuxBar from "../components/TmuxBar.astro"
import Pager from "../components/Pager.astro"
import { assertAssets } from "../lib/assets"

interface Props {
  title: string
  description: string
  active: 0 | 1 | 2 | 3
  pager: string
  pagerRight?: string
  pagerId?: string
}
const { title, description, active, pager, pagerRight, pagerId } = Astro.props
assertAssets()
---
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>{title}</title>
    <meta name="description" content={description} />
    <link rel="alternate" type="application/rss+xml" title="Rizki Rakasiwi notes" href="/rss.xml" />
    <link rel="sitemap" href="/sitemap-index.xml" />
  </head>
  <body>
    <TmuxBar active={active} />
    <main><slot /></main>
    <Pager text={pager} right={pagerRight} id={pagerId} />
  </body>
</html>
```

- [x] Step 13: Write a placeholder `src/pages/index.astro` (Task 3 replaces it):

```astro
---
import Terminal from "../layouts/Terminal.astro"
---
<Terminal title="Rizki Rakasiwi" description="Senior Android engineer." active={0} pager="Manual page rizki(1) line 1 (press h for help)">
  <div class="wrap"><h1>rizki rakasiwi</h1></div>
</Terminal>
```

- [x] Step 14: Copy the assets:

Run `cp ~/Downloads/Rizki_Rakasiwi_Resume_2026_NEW.pdf public/resume.pdf`
Run `magick "$HOME/Pictures/WhatsApp Image 2026-10-06 at 12.06.37.jpeg" -resize 480x480 public/rizki.png`
Run `cp ~/Projects/Designs/rizukirr-web/assets/portrait-terminal.png public/rizki-terminal.png`

- [x] Step 15: Run `npm install`
- [x] Step 16: Run `npm run build`
- [x] Step 17: Commit `package.json package-lock.json tsconfig.json astro.config.mjs .gitignore src public` with message `scaffold astro site with terminal layout`

### Task 2: Repo data with fallback and categories → verify: `npm test` exits 0 and `src/data/repos.json` exists

**Files:**
- Create: `src/data/types.ts`, `src/data/categories.ts`, `src/data/profile.ts`
- Create: `src/lib/github.ts`, `src/lib/github.test.ts`
- Create: `scripts/snapshot-repos.mjs`, `src/data/repos.json` (generated)

- [x] Step 1: Write `src/data/types.ts`:

```ts
export const CATEGORIES = ["mobile", "systems", "ai", "dev tools", "linux", "muslimtify", "other"] as const
export type Category = (typeof CATEGORIES)[number]

export interface RawRepo {
  name: string
  description: string | null
  stargazers_count: number
  forks_count: number
  language: string | null
  topics: string[]
  pushed_at: string
  fork: boolean
  archived: boolean
  html_url: string
}

export interface Repo {
  name: string
  description: string
  stars: number
  forks: number
  language: string
  topics: string[]
  pushedAt: string
  url: string
  category: Category
}
```

- [x] Step 2: Write `src/data/categories.ts` (the category assignment shown in the design):

```ts
import type { Category } from "./types"

export const categories: Record<string, Exclude<Category, "other">> = {
  "droid-nvim": "mobile", "audx-android": "mobile", "audx-kmp": "mobile",
  "libmuslim-android": "mobile", "jdart": "mobile", "libmuslim-dart": "mobile",
  "numc": "systems", "numc-example": "systems", "libterm": "systems", "ccompose": "systems",
  "libenv": "systems", "arena": "systems", "libjson": "systems", "asm_x86_64": "systems",
  "wterm": "systems", "libmuslim": "systems", "libmuslim-rs": "systems",
  "CUDASAI": "ai", "Freyja": "ai", "ctorch": "ai", "audx-realtime": "ai",
  "apic": "dev tools", "homebrew-tap": "dev tools", "mmcli": "dev tools", "no-vibe": "dev tools", "vibekit": "dev tools",
  "hyprsimple": "linux", "hyprsimple-pomodoro": "linux", "nvim": "linux",
  "audenoise-arch": "linux", "makewin-usb": "linux", "qqemu": "linux",
  "muslimtify": "muslimtify", "muslimtify-hyprsimple": "muslimtify", "muslimtify-omarchy": "muslimtify",
}
```

- [x] Step 3: Write `src/lib/github.ts`:

```ts
import type { Category, RawRepo, Repo } from "../data/types"

export const SOURCES = [
  "https://api.github.com/users/rizukirr/repos?per_page=100&type=owner",
  "https://api.github.com/orgs/muslimtify-org/repos?per_page=100&type=public",
]
const EXCLUDED_NAMES = new Set(["rizukirr", ".github", "web"])

export function isListed(r: RawRepo): boolean {
  return !r.fork && !r.name.endsWith("-web") && !EXCLUDED_NAMES.has(r.name)
}

export function normalize(raw: RawRepo[], cats: Record<string, Category>): Repo[] {
  return raw
    .filter(isListed)
    .map((r) => ({
      name: r.name,
      description: r.description ?? "",
      stars: r.stargazers_count,
      forks: r.forks_count,
      language: r.language ?? "",
      topics: r.topics ?? [],
      pushedAt: r.pushed_at.slice(0, 10),
      url: r.html_url,
      category: cats[r.name] ?? "other",
    }))
    .sort((a, b) => b.stars - a.stars || b.pushedAt.localeCompare(a.pushedAt))
}

export function assertCategoriesKnown(raw: RawRepo[], cats: Record<string, Category>): void {
  const names = new Set(raw.map((r) => r.name))
  const unknown = Object.keys(cats).filter((n) => !names.has(n))
  if (unknown.length > 0) throw new Error(`categories.ts names repos not on GitHub: ${unknown.join(", ")}`)
}

export async function fetchRaw(fetchImpl: typeof fetch = fetch, token?: string): Promise<RawRepo[]> {
  const headers: Record<string, string> = { Accept: "application/vnd.github+json" }
  if (token) headers.Authorization = `Bearer ${token}`
  const pages = await Promise.all(
    SOURCES.map(async (url) => {
      const res = await fetchImpl(url, { headers })
      if (!res.ok) throw new Error(`GitHub ${res.status} for ${url}`)
      return (await res.json()) as RawRepo[]
    }),
  )
  return pages.flat()
}

export async function loadRaw(fallback: RawRepo[], fetchImpl: typeof fetch = fetch, token?: string): Promise<RawRepo[]> {
  try {
    return await fetchRaw(fetchImpl, token)
  } catch (err) {
    console.warn(`[github] using repos.json fallback: ${(err as Error).message}`)
    return fallback
  }
}
```

- [x] Step 4: Write `src/lib/github.test.ts`:

```ts
import { describe, expect, test } from "vitest"
import type { RawRepo } from "../data/types"
import { assertCategoriesKnown, loadRaw, normalize } from "./github"

const raw = (name: string, extra: Partial<RawRepo> = {}): RawRepo => ({
  name, description: `${name} desc`, stargazers_count: 0, forks_count: 0, language: "C",
  topics: [], pushed_at: "2026-01-01T00:00:00Z", fork: false, archived: false,
  html_url: `https://github.com/x/${name}`, ...extra,
})

describe("normalize", () => {
  test("drops forks, -web sites, the profile repo, .github and web", () => {
    const out = normalize(
      [raw("numc"), raw("llama.cpp", { fork: true }), raw("apic-web"), raw("rizukirr"), raw(".github"), raw("web")],
      { numc: "systems" },
    )
    expect(out.map((r) => r.name)).toEqual(["numc"])
  })
  test("puts a repo missing from categories in other", () => {
    expect(normalize([raw("brand-new")], {})[0]?.category).toBe("other")
  })
  test("sorts by stars, then by most recent push", () => {
    const out = normalize(
      [raw("a", { stargazers_count: 1 }), raw("b", { stargazers_count: 5 }), raw("c", { stargazers_count: 1, pushed_at: "2026-06-01T00:00:00Z" })],
      {},
    )
    expect(out.map((r) => r.name)).toEqual(["b", "c", "a"])
  })
})

describe("assertCategoriesKnown", () => {
  test("throws when categories name a repo GitHub does not have", () => {
    expect(() => assertCategoriesKnown([raw("numc")], { numc: "systems", gone: "ai" })).toThrow(/gone/)
  })
  test("passes when every category name exists", () => {
    expect(() => assertCategoriesKnown([raw("numc")], { numc: "systems" })).not.toThrow()
  })
})

describe("loadRaw", () => {
  test("returns the fallback when the fetch fails", async () => {
    const failing = (async () => { throw new Error("offline") }) as unknown as typeof fetch
    const fallback = [raw("numc")]
    expect(await loadRaw(fallback, failing)).toBe(fallback)
  })
  test("returns the fallback on a non-2xx response", async () => {
    const limited = (async () => new Response("", { status: 403 })) as unknown as typeof fetch
    const fallback = [raw("numc")]
    expect(await loadRaw(fallback, limited)).toBe(fallback)
  })
})
```

- [x] Step 5: Write `scripts/snapshot-repos.mjs` (refreshes the fallback file from the live API):

```js
import { writeFileSync } from "node:fs"

const SOURCES = [
  "https://api.github.com/users/rizukirr/repos?per_page=100&type=owner",
  "https://api.github.com/orgs/muslimtify-org/repos?per_page=100&type=public",
]
const KEEP = ["name", "description", "stargazers_count", "forks_count", "language", "topics", "pushed_at", "fork", "archived", "html_url"]
const headers = { Accept: "application/vnd.github+json" }
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`

const all = []
for (const url of SOURCES) {
  const res = await fetch(url, { headers })
  if (!res.ok) throw new Error(`GitHub ${res.status} for ${url}`)
  for (const r of await res.json()) all.push(Object.fromEntries(KEEP.map((k) => [k, r[k]])))
}
writeFileSync("src/data/repos.json", JSON.stringify(all, null, 2) + "\n")
console.log(`wrote ${all.length} repos to src/data/repos.json`)
```

- [x] Step 6: Write `src/data/profile.ts`:

```ts
export const profile = {
  name: "rizki rakasiwi",
  role: "senior Android engineer",
  summary: "Seven years of Kotlin and Compose for banking, insurance and gaming apps. After hours: C, Rust and CUDA, all of it open source.",
  location: "Bekasi, Indonesia",
  email: "rizkirakasiwi09@gmail.com",
  github: "https://github.com/rizukirr",
  linkedin: "https://www.linkedin.com/in/rizki-rakasiwi-87029118a",
  experience: [
    { when: "2022-now", text: "Senior Mobile Engineer, PT Ako Media Asia (SALT). Architecture lead for banking and insurance apps, including Now by BCAlife and Dunia Games by Telkom. Security, profiling, CI/CD, mentoring." },
    { when: "2021-2022", text: "Full-Stack Android Developer, WTDI. Android clients plus the team's backend APIs." },
    { when: "2019-2021", text: "Android Developer, freelance. Apps shipped end to end to the Play Store." },
  ],
  expertise: {
    android: [
      ["Kotlin, Jetpack Compose", "7 years in production"],
      ["Android SDK, app architecture", "architecture lead at SALT"],
      ["Mobile security, OWASP Top 10", "certified 2025"],
      ["JNI and native libraries", "audx-android"],
      ["Profiling and benchmarking", "runtime and memory"],
      ["CI/CD, code review", "SALT, mentoring juniors"],
      ["Flutter, Kotlin Multiplatform", "jdart, audx-kmp"],
    ],
    systems: [
      ["C (C11, C23)", "numc, libterm, arena"],
      ["SIMD: AVX2, AVX-512, NEON", "numc, audx"],
      ["Rust", "apic, Freyja"],
      ["CUDA", "CUDASAI"],
      ["x86_64 assembly", "asm_x86_64"],
      ["Linux, shell, Hyprland", "hyprsimple"],
      ["AI agent tooling", "vibekit, no-vibe"],
    ],
  },
} as const
```

- [x] Step 7: Run `npm run snapshot`
- [x] Step 8: Run `npm test`
- [x] Step 9: Commit `src/data src/lib scripts` with message `add repo data, categories and profile`

### Task 3: Home page with man page, ticker and contact → verify: `npm run build` exits 0, and `grep -c 'class="card"' dist/index.html` is at least 1, and `dist/index.html` contains the text `EXPERTISE`

**Files:**
- Create: `src/lib/repos.ts`, `src/components/ManPage.astro`, `src/components/Ticker.astro`, `src/components/SeeAlso.astro`
- Modify: `src/pages/index.astro` (full replacement of the Task 1 placeholder)

- [x] Step 1: Write `src/lib/repos.ts` (single build-time entry point used by pages):

```ts
import fallback from "../data/repos.json"
import { categories } from "../data/categories"
import type { RawRepo, Repo } from "../data/types"
import { assertCategoriesKnown, loadRaw, normalize } from "./github"

let cached: Promise<Repo[]> | undefined

export function getRepos(): Promise<Repo[]> {
  cached ??= (async () => {
    const raw = await loadRaw(fallback as RawRepo[], fetch, import.meta.env.GITHUB_TOKEN)
    assertCategoriesKnown(raw, categories)
    return normalize(raw, categories)
  })()
  return cached
}
```

- [x] Step 2: Write `src/components/ManPage.astro`:

```astro
---
import { profile } from "../data/profile"
---
<section id="about" class="wrap man" aria-labelledby="name-h">
  <div class="mh dim"><span>RIZKI(1)</span><span class="mid">Portfolio Manual</span><span>RIZKI(1)</span></div>

  <h2 id="name-h" class="sh">NAME</h2>
  <div class="ind">
    <figure class="photo">
      <img class="tint" src="/rizki-terminal.png" width="240" height="268" alt="Portrait of Rizki Rakasiwi" />
      <img class="color" src="/rizki.png" width="240" height="268" alt="" aria-hidden="true" loading="lazy" />
      <figcaption class="dim">rizki.jpg</figcaption>
    </figure>
    <h1 class="big">{profile.name} - {profile.role}</h1>
    <p class="lede">{profile.summary}</p>
  </div>

  <h2 class="sh">SYNOPSIS</h2>
  <div class="ind flags">
    <strong>rizki</strong>
    <a class="flag primary" href="/resume.pdf">--resume <span class="kbd">r</span></a>
    <a class="flag" href={`mailto:${profile.email}`}>--email <span class="kbd">e</span></a>
    <a class="flag" href={profile.github}>--github <span class="kbd">g</span></a>
  </div>

  <h2 class="sh">EXPERIENCE</h2>
  <dl class="ind exp">
    {profile.experience.map((e) => (<><dt>{e.when}</dt><dd>{e.text}</dd></>))}
  </dl>

  <h2 class="sh">EXPERTISE</h2>
  <div class="ind cols">
    {(["android", "systems"] as const).map((side) => (
      <div>
        <h3 class:list={["side", side]}>{side}</h3>
        <dl class="skills">
          {profile.expertise[side].map(([skill, proof]) => (<><dt>{skill}</dt><dd class="dim">{proof}</dd></>))}
        </dl>
      </div>
    ))}
  </div>
</section>
<style>
  .man { padding-top: 28px; padding-bottom: 64px; position: relative; display: flex; flex-direction: column; gap: 14px; }
  .mh { display: flex; justify-content: space-between; font-size: 14px; margin-bottom: 16px; }
  .sh { font-size: var(--s-15); margin-top: 16px; }
  .ind { padding-left: 72px; }
  .big { font-size: var(--s-46); letter-spacing: -0.02em; }
  .lede { max-width: 860px; font-size: 17px; margin-top: 16px; }
  .flags { display: flex; flex-wrap: wrap; gap: 14px; align-items: center; }
  .flag { color: var(--fg); text-decoration: none; border: 1px solid var(--dim); padding: 9px 14px; font-weight: 700; }
  .flag.primary { background: var(--blue); border-color: var(--blue); color: var(--bg); }
  .flag:hover { border-color: var(--bright); color: var(--bright); }
  .flag.primary:hover { color: var(--bg); background: var(--bright); }
  .exp { display: grid; grid-template-columns: 150px minmax(0, 780px); gap: 14px 0; margin: 0; }
  .exp dt { color: var(--green); font-weight: 700; }
  .exp dd { margin: 0; }
  .cols { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 64px; }
  .side { font-size: var(--s-15); margin-bottom: 6px; }
  .side.android { color: var(--green); }
  .side.systems { color: var(--magenta); }
  .skills { display: grid; grid-template-columns: 310px minmax(0, 1fr); gap: 6px 16px; margin: 0; }
  .skills dd { margin: 0; font-size: 14px; }
  .photo { position: absolute; right: var(--gutter); top: 286px; margin: 0; width: 240px; }
  .photo img { display: block; width: 240px; height: 268px; object-fit: cover; transition: opacity 120ms; }
  .photo .color { position: absolute; top: 0; left: 0; opacity: 0; }
  .photo:hover .color { opacity: 1; }
  .photo figcaption { font-size: var(--s-13); margin-top: 8px; }
  @media (max-width: 1100px) { .photo { position: static; width: 112px; margin-bottom: 8px; } .photo img { width: 112px; height: 125px; } }
  @media (max-width: 760px) {
    .mh .mid { display: none; }
    .ind { padding-left: 20px; }
    .exp, .skills, .cols { grid-template-columns: minmax(0, 1fr); }
    .skills dd { margin-bottom: 8px; }
    .cols { gap: 28px; }
    .photo figcaption { display: none; }
  }
</style>
```

- [x] Step 3: Write `src/components/Ticker.astro`:

```astro
---
import type { Repo } from "../data/types"
interface Props { repos: Repo[]; total: number; stars: number; forks: number }
const { repos, total, stars, forks } = Astro.props
const top = repos.slice(0, 14)
const rows = [top.slice(0, 7), top.slice(7, 14)]
---
<section class="ticker" aria-label="Most starred repositories">
  <div class="wrap head"><span>{total} repositories, {stars} stars, {forks} forks</span><span class="dim hint">hover to pause</span></div>
  {rows.map((row, i) => (
    <div class="viewport">
      <ul class:list={["track", { reverse: i === 1 }]}>
        {[...row, ...row].map((r, j) => (
          <li class="card" aria-hidden={j >= row.length ? "true" : undefined}>
            <a href={r.url} tabindex={j >= row.length ? -1 : undefined}>{r.name}</a>
            <p>{r.description}</p>
            <p class="meta dim">★ {r.stars}   ⑂ {r.forks}   {r.language}</p>
          </li>
        ))}
      </ul>
    </div>
  ))}
</section>
<style>
  .ticker { background: #090C15; border-block: 1px solid var(--sel); padding: 22px 0 28px; }
  .head { display: flex; justify-content: space-between; font-size: 14px; margin-bottom: 18px; }
  .viewport { overflow: hidden; margin-bottom: 16px; }
  .track { display: flex; gap: 16px; width: max-content; list-style: none; margin: 0; padding: 0; animation: slide 60s linear infinite; }
  .track.reverse { animation-direction: reverse; }
  .ticker:hover .track, .ticker:focus-within .track { animation-play-state: paused; }
  .card { width: 300px; min-height: 118px; background: var(--bg-raised); border: 1px solid var(--line); padding: 14px 16px; display: flex; flex-direction: column; gap: 8px; }
  .card a { color: var(--blue); font-weight: 700; text-decoration: none; }
  .card p { font-size: var(--s-13); color: var(--fg-soft); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .card .meta { color: var(--dim); white-space: pre; }
  @keyframes slide { from { transform: translateX(0); } to { transform: translateX(-50%); } }
  @media (hover: none) { .hint { display: none; } }
  @media (prefers-reduced-motion: reduce) {
    .viewport { overflow-x: auto; }
    .track li[aria-hidden="true"] { display: none; }
  }
</style>
```

- [x] Step 4: Write `src/components/SeeAlso.astro`:

```astro
---
import { profile } from "../data/profile"
---
<section id="contact" class="wrap see" aria-labelledby="see-h">
  <h2 id="see-h" class="sh">SEE ALSO</h2>
  <div class="ind">
    <a class="mail" href={`mailto:${profile.email}`}>{profile.email}</a>
    <p class="links">
      <a href={profile.github}>github.com/rizukirr</a>
      <a href={profile.linkedin}>linkedin.com/in/rizki-rakasiwi</a>
      <a href="/resume.pdf">resume.pdf</a>
    </p>
  </div>
</section>
<style>
  .see { padding-top: 16px; padding-bottom: 72px; }
  .sh { font-size: var(--s-15); margin-bottom: 14px; }
  .ind { padding-left: 72px; display: flex; flex-direction: column; gap: 14px; }
  .mail { color: var(--bright); font-size: 34px; font-weight: 700; overflow-wrap: anywhere; }
  .links { display: flex; flex-wrap: wrap; gap: 8px 40px; font-size: var(--s-16); }
  @media (max-width: 760px) { .ind { padding-left: 20px; } .mail { font-size: 19px; } .links { flex-direction: column; } }
</style>
```

- [x] Step 5: Replace `src/pages/index.astro`:

```astro
---
import Terminal from "../layouts/Terminal.astro"
import ManPage from "../components/ManPage.astro"
import Ticker from "../components/Ticker.astro"
import SeeAlso from "../components/SeeAlso.astro"
import { getRepos } from "../lib/repos"

const repos = await getRepos()
const stars = repos.reduce((n, r) => n + r.stars, 0)
const forks = repos.reduce((n, r) => n + r.forks, 0)
---
<Terminal
  title="Rizki Rakasiwi, senior Android engineer"
  description="Seven years of Kotlin and Compose for banking, insurance and gaming apps. After hours: C, Rust and CUDA."
  active={0}
  pager="Manual page rizki(1) line 1 (press h for help)"
  pagerRight="built with Astro"
>
  <ManPage />
  <Ticker repos={repos} total={repos.length} stars={stars} forks={forks} />
  <SeeAlso />
</Terminal>
```

- [x] Step 6: Run `npm run build`
- [x] Step 7: Run `grep -c 'class="card"' dist/index.html`
- [x] Step 8: Commit `src` with message `add home page: man page, ticker, see also`

### Task 4: Project picker → verify: `npm test` exits 0 and `npm run build` exits 0

**Files:**
- Create: `src/lib/filter.ts`, `src/lib/filter.test.ts`, `src/components/Picker.astro`, `src/scripts/picker.ts`
- Modify: `src/pages/index.astro` (insert `<Picker />` between `<Ticker />` and `<SeeAlso />`)

- [x] Step 1: Write `src/lib/filter.ts`:

```ts
import type { Category, Repo } from "../data/types"

export type Filter = Category | "all"

export function haystack(r: Pick<Repo, "name" | "description" | "topics">): string {
  return `${r.name} ${r.description} ${r.topics.join(" ")}`.toLowerCase()
}

export function matches(r: Pick<Repo, "name" | "description" | "topics" | "category">, query: string, cat: Filter): boolean {
  if (cat !== "all" && r.category !== cat) return false
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean)
  const hay = haystack(r)
  return terms.every((t) => hay.includes(t))
}

export function inCategory<T extends Pick<Repo, "category">>(repos: T[], cat: Filter): number {
  return cat === "all" ? repos.length : repos.filter((r) => r.category === cat).length
}

export function countLabel(shown: number, total: number): string {
  return `${shown}/${total}`
}
```

- [x] Step 2: Write `src/lib/filter.test.ts` (fixture written for this test: six mobile repos, two of which mention denoising):

```ts
import { describe, expect, test } from "vitest"
import type { Repo } from "../data/types"
import { countLabel, inCategory, matches } from "./filter"

const r = (name: string, category: Repo["category"], description = "", topics: string[] = []) =>
  ({ name, category, description, topics }) as Pick<Repo, "name" | "description" | "topics" | "category">

const fixture = [
  r("droid-nvim", "mobile", "Android Development on Neovim!", ["neovim"]),
  r("audx-android", "mobile", "Real-time audio denoising for Android", ["rnnoise"]),
  r("audx-kmp", "mobile", "KMP library for real-time audio denoising"),
  r("libmuslim-android", "mobile", "Prayer times for Android"),
  r("jdart", "mobile", "JSON to Dart classes"),
  r("libmuslim-dart", "mobile", "Dart binding for libmuslim"),
  r("numc", "systems", "Tensor library in C", ["simd", "tensor"]),
]

describe("matches", () => {
  test("denois in mobile matches exactly the two audx repos", () => {
    const shown = fixture.filter((x) => matches(x, "denois", "mobile"))
    expect(shown.map((x) => x.name)).toEqual(["audx-android", "audx-kmp"])
    expect(countLabel(shown.length, inCategory(fixture, "mobile"))).toBe("2/6")
  })
  test("matches by topic", () => {
    expect(fixture.filter((x) => matches(x, "simd", "all")).map((x) => x.name)).toEqual(["numc"])
  })
  test("is case-insensitive and needs every term", () => {
    expect(matches(fixture[1]!, "AUDIO android", "all")).toBe(true)
    expect(matches(fixture[1]!, "audio rust", "all")).toBe(false)
  })
  test("empty query shows the whole category", () => {
    expect(fixture.filter((x) => matches(x, "  ", "systems")).length).toBe(inCategory(fixture, "systems"))
  })
})
```

- [x] Step 3: Write `src/components/Picker.astro`:

```astro
---
import type { Repo } from "../data/types"
import { CATEGORIES } from "../data/types"
interface Props { repos: Repo[] }
const { repos } = Astro.props
const color: Record<string, string> = {
  all: "var(--fg)", mobile: "var(--green)", systems: "var(--magenta)", ai: "var(--red)",
  "dev tools": "var(--cyan)", linux: "var(--yellow)", muslimtify: "var(--mint)", other: "var(--fg-muted)",
}
const cats = ["all", ...CATEGORIES].filter((c) => c === "all" || repos.some((r) => r.category === c))
const count = (c: string) => (c === "all" ? repos.length : repos.filter((r) => r.category === c).length)
const first = repos[0]
---
<section id="projects" class="wrap outer" aria-labelledby="projects-h">
  <div class="pane picker" data-picker>
    <h2 id="projects-h" class="pane-title">projects</h2>
    <div class="prompt">
      <label for="picker-q" class="sr-only">Search projects by name, description or topic</label>
      <span class="gt" aria-hidden="true">&gt;</span>
      <input id="picker-q" type="search" placeholder="search name, description or topic" autocomplete="off" spellcheck="false" />
      <span class="dim count" aria-live="polite" data-count>{repos.length}/{repos.length}</span>
    </div>
    <div class="cats" role="group" aria-label="Category">
      {cats.map((c, i) => (
        <button type="button" class="chip" data-cat={c} aria-pressed={i === 0 ? "true" : "false"} style={`--c:${color[c]}`}>{c} {count(c)}</button>
      ))}
    </div>
    <div class="split">
      <div class="list">
        <div class="hd dim" aria-hidden="true"><span>name</span><span class="lang">lang</span><span>stars</span><span>forks</span><span class="pushed">pushed</span></div>
        <ul role="listbox" aria-label="Projects" tabindex="0" data-list>
          {repos.map((r, i) => (
            <li role="option" id={`repo-${i}`} aria-selected={i === 0 ? "true" : "false"} data-i={i} data-cat={r.category} style={`--c:${color[r.category]}`}>
              <span class="name">{r.name}</span><span class="lang">{r.language}</span>
              <span class="stars">{r.stars}</span><span>{r.forks}</span><span class="pushed dim">{r.pushedAt}</span>
            </li>
          ))}
        </ul>
        <p class="dim empty" hidden data-empty>No project matches. Press esc to clear.</p>
      </div>
      <article class="preview" aria-live="polite" data-preview>
        {first && (<>
          <h3 data-p="name">{first.name}</h3>
          <p data-p="description">{first.description}</p>
          <p class="stats" data-p="stats">★ {first.stars}   ⑂ {first.forks}   {first.language}   pushed {first.pushedAt}</p>
          <p class="topics" data-p="topics">{first.topics.slice(0, 5).join("  ")}</p>
          <a data-p="url" href={first.url}>Open on GitHub</a>
        </>)}
      </article>
    </div>
    <p class="key-hints dim">up/down move   tab category   enter open   esc clear</p>
  </div>
  <script type="application/json" id="repo-data" set:html={JSON.stringify(repos)} />
</section>
<script>
  import { initPicker } from "../scripts/picker"
  initPicker()
</script>
<style>
  .outer { padding-top: 64px; padding-bottom: 56px; }
  .prompt { display: flex; align-items: center; gap: 10px; padding: 22px 20px 14px; }
  .gt { color: var(--magenta); font-weight: 700; font-size: 18px; }
  input { flex: 1; background: transparent; border: 0; color: var(--bright); font: inherit; font-size: 16px; caret-color: var(--bright); }
  input::placeholder { color: var(--dim); }
  input:focus-visible { box-shadow: none; text-decoration: none; border-bottom: 2px solid var(--bright); }
  .cats { display: flex; flex-wrap: wrap; gap: 8px; padding: 0 20px 18px; }
  .chip { font: inherit; font-size: 14px; border: 0; padding: 5px 12px; background: #131828; color: var(--c); cursor: pointer; }
  .chip[aria-pressed="true"] { background: var(--c); color: var(--bg); font-weight: 700; }
  .split { display: grid; grid-template-columns: 720px minmax(0, 1fr); border-block: 1px solid var(--line); }
  .list { padding: 12px 0; }
  .hd, li { display: grid; grid-template-columns: 250px 110px 80px 80px 110px; padding: 8px 20px 8px 44px; }
  .hd { font-size: var(--s-13); }
  ul { list-style: none; margin: 0; padding: 0; }
  ul:focus-visible { box-shadow: inset 2px 0 0 var(--bright); text-decoration: none; }
  li { cursor: pointer; position: relative; }
  li .lang { color: var(--c); }
  li .stars { color: var(--yellow); }
  li[aria-selected="true"] { background: var(--sel); font-weight: 700; color: var(--bright); }
  li[aria-selected="true"]::before { content: ">"; position: absolute; left: 20px; color: var(--magenta); }
  li[hidden] { display: none; }
  .empty { padding: 8px 44px; }
  .preview { background: #0D1220; border-left: 1px solid var(--line); padding: 22px 26px 24px; display: flex; flex-direction: column; gap: 14px; }
  .preview h3 { font-size: 24px; color: var(--blue); }
  .stats { color: var(--yellow); font-size: 14px; white-space: pre-wrap; }
  .topics { color: var(--cyan); font-size: 14px; }
  .key-hints { padding: 10px 20px; font-size: var(--s-13); white-space: pre; }
  @media (max-width: 1100px) { .split { grid-template-columns: minmax(0, 1fr); } .preview { border-left: 0; border-top: 1px solid var(--line); } }
  @media (max-width: 760px) {
    .hd, li { grid-template-columns: minmax(0, 1fr) 60px 50px; padding: 8px 14px 8px 38px; }
    li[aria-selected="true"]::before { left: 14px; }
    .lang, .pushed { display: none; }
  }
</style>
```

- [x] Step 4: Write `src/scripts/picker.ts`:

```ts
import type { Repo } from "../data/types"
import { countLabel, inCategory, matches, type Filter } from "../lib/filter"

export function initPicker(): void {
  const root = document.querySelector<HTMLElement>("[data-picker]")
  const dataEl = document.getElementById("repo-data")
  if (!root || !dataEl) return
  const repos = JSON.parse(dataEl.textContent ?? "[]") as Repo[]
  const input = root.querySelector<HTMLInputElement>("#picker-q")!
  const chips = [...root.querySelectorAll<HTMLButtonElement>(".chip")]
  const list = root.querySelector<HTMLUListElement>("[data-list]")!
  const items = [...list.querySelectorAll<HTMLLIElement>("li")]
  const countEl = root.querySelector<HTMLElement>("[data-count]")!
  const emptyEl = root.querySelector<HTMLElement>("[data-empty]")!
  const preview = root.querySelector<HTMLElement>("[data-preview]")!
  let cat: Filter = "all"
  let selected = 0

  const visible = () => items.filter((li) => !li.hidden)

  function show(i: number): void {
    const r = repos[i]
    if (!r) return
    selected = i
    for (const li of items) li.setAttribute("aria-selected", String(Number(li.dataset.i) === i))
    list.setAttribute("aria-activedescendant", `repo-${i}`)
    const set = (k: string, v: string) => { const el = preview.querySelector<HTMLElement>(`[data-p="${k}"]`); if (el) el.textContent = v }
    set("name", r.name)
    set("description", r.description)
    set("stats", `★ ${r.stars}   ⑂ ${r.forks}   ${r.language}   pushed ${r.pushedAt}`)
    set("topics", r.topics.slice(0, 5).join("  "))
    preview.querySelector<HTMLAnchorElement>('[data-p="url"]')?.setAttribute("href", r.url)
  }

  function apply(): void {
    const q = input.value
    for (const li of items) li.hidden = !matches(repos[Number(li.dataset.i)]!, q, cat)
    const shown = visible()
    countEl.textContent = countLabel(shown.length, inCategory(repos, cat))
    emptyEl.hidden = shown.length > 0
    if (shown.length > 0 && shown.every((li) => Number(li.dataset.i) !== selected)) show(Number(shown[0]!.dataset.i))
  }

  function setCat(next: Filter): void {
    cat = next
    for (const c of chips) c.setAttribute("aria-pressed", String(c.dataset.cat === next))
    apply()
  }

  function move(delta: number): void {
    const shown = visible()
    const at = shown.findIndex((li) => Number(li.dataset.i) === selected)
    const next = shown[Math.min(shown.length - 1, Math.max(0, at + delta))]
    if (next) { show(Number(next.dataset.i)); next.scrollIntoView({ block: "nearest" }) }
  }

  input.addEventListener("input", apply)
  for (const c of chips) c.addEventListener("click", () => setCat(c.dataset.cat as Filter))
  for (const li of items) li.addEventListener("click", () => show(Number(li.dataset.i)))

  const onKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); move(1) }
    else if (e.key === "ArrowUp") { e.preventDefault(); move(-1) }
    else if (e.key === "Enter") { const r = repos[selected]; if (r) window.location.href = r.url }
    else if (e.key === "Escape") { input.value = ""; setCat("all"); list.focus() }
    else if (e.key === "Tab" && e.target === input && !e.shiftKey && input.value === "") {
      const i = chips.findIndex((c) => c.dataset.cat === cat)
      const next = chips[(i + 1) % chips.length]
      if (next && i < chips.length - 1) { e.preventDefault(); setCat(next.dataset.cat as Filter) }
    }
  }
  input.addEventListener("keydown", onKey)
  list.addEventListener("keydown", onKey)
}
```

- [x] Step 5: In `src/pages/index.astro`, add `import Picker from "../components/Picker.astro"` to the frontmatter and insert `<Picker repos={repos} />` on the line after `<Ticker repos={repos} total={repos.length} stars={stars} forks={forks} />`.
- [x] Step 6: Run `npm test`
- [x] Step 7: Run `npm run build`
- [x] Step 8: Commit `src` with message `add project picker with search and categories`

### Task 5: Notes collection, index, post page, RSS and writing list → verify: `npm test` exits 0, `npm run build` exits 0, and `dist/rss.xml` exists

**Files:**
- Create: `src/content.config.ts`, `src/content/notes/rnn-denoiser-android-jni.md`, `src/content/notes/tensor-library-in-c.md`, `src/content/notes/secure-local-storage.md`
- Create: `src/lib/notes.ts`, `src/lib/reading.ts`, `src/lib/progress.ts`, `src/lib/notes.test.ts`
- Create: `src/components/NoteRow.astro`, `src/components/ContentsPane.astro`, `src/scripts/notes.ts`, `src/scripts/post.ts`
- Create: `src/pages/notes/index.astro`, `src/pages/notes/[slug].astro`, `src/pages/rss.xml.ts`
- Modify: `src/pages/index.astro` (insert the writing pane between `<Picker repos={repos} />` and `<SeeAlso />`)

- [x] Step 1: Write `src/content.config.ts`:

```ts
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
```

- [x] Step 2: Write the three sample posts. They are the design's sample text and stay `draft: true` until replaced with real posts (spec open question). `src/content/notes/rnn-denoiser-android-jni.md`:

````md
---
title: Running an RNN denoiser on Android through JNI
date: 2026-11-12
tag: mobile
summary: "Wiring RNNoise into an Android library: the JNI boundary, SIMD builds per ABI, and an audio thread that never allocates."
draft: true
---

audx-android wraps RNNoise, a small recurrent network that removes background noise from speech. The network is C and the app is Kotlin. This post walks through the boundary between them, and what it takes to keep it fast on a phone.

## Why native

A 10 ms frame at 48 kHz is 480 samples. The model has to finish well inside that window on a mid-range phone, every frame, for the whole call. So the network runs in C, and Kotlin only hands it `ShortArray` buffers.

```kotlin
val audx = Audx.Builder()
    .inputRate(16000)
    .resampleQuality(Audx.AUDX_RESAMPLER_QUALITY_VOIP)
    .build()

audx.process(audioData, outputBuffer) { vadProbability ->
    if (vadProbability > 0.5f) onVoice()
}
```

> Rule of thumb: never allocate on the audio thread. Allocate the output buffer once and reuse it for every frame.

## The JNI boundary

Every call across JNI has a fixed cost, so audx crosses it once per buffer, not once per sample. The native side pins the array, runs the frames, and returns a voice probability between 0 and 1.
````

`src/content/notes/tensor-library-in-c.md`:

```md
---
title: "Writing a tensor library in C: strides, broadcasting and SIMD"
date: 2026-10-20
tag: systems
summary: How numc lays out N-dimensional arrays, why strides make slicing free, and where hand-written kernels beat the compiler.
draft: true
---

Sample post. Replace with the real article before publishing.

## Strides
```

`src/content/notes/secure-local-storage.md`:

```md
---
title: Secure local storage for regulated Android apps
date: 2026-09-08
tag: mobile
summary: "What banking and insurance apps need from local storage: Keystore-backed keys, encrypted files, and what never to cache."
draft: true
---

Sample post. Replace with the real article before publishing.

## Keystore-backed keys
```

- [x] Step 3: Write `src/lib/reading.ts`:

```ts
export function readingMinutes(body: string, wordsPerMinute = 200): number {
  const words = body.split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.ceil(words / wordsPerMinute))
}
```

- [x] Step 4: Write `src/lib/progress.ts`:

```ts
export function progressLabel(scrollTop: number, viewport: number, docHeight: number, totalLines: number): string {
  const n = Math.max(1, totalLines)
  const h = Math.max(1, docHeight)
  const top = Math.min(1, Math.max(0, scrollTop / h))
  const bottom = Math.min(1, Math.max(0, (scrollTop + viewport) / h))
  const first = Math.min(n, Math.floor(top * n) + 1)
  const last = Math.max(first, Math.min(n, Math.ceil(bottom * n)))
  return `lines ${first}-${last}/${n} ${Math.round(bottom * 100)}%`
}
```

- [x] Step 5: Write `src/lib/notes.ts`:

```ts
import { getCollection, type CollectionEntry } from "astro:content"

export type Note = CollectionEntry<"notes">

export async function getNotes(): Promise<Note[]> {
  const all = await getCollection("notes", (n) => import.meta.env.DEV || !n.data.draft)
  return all.sort((a, b) => b.data.date.getTime() - a.data.date.getTime())
}

export function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10)
}
```

- [x] Step 6: Write `src/lib/notes.test.ts`:

```ts
import { describe, expect, test } from "vitest"
import { progressLabel } from "./progress"
import { readingMinutes } from "./reading"

describe("readingMinutes", () => {
  test("never reports zero minutes", () => { expect(readingMinutes("")).toBe(1) })
  test("rounds up partial minutes", () => { expect(readingMinutes("word ".repeat(201))).toBe(2) })
})

describe("progressLabel", () => {
  test("starts at line 1 at the top of the page", () => {
    expect(progressLabel(0, 800, 4000, 200)).toMatch(/^lines 1-/)
  })
  test("reaches the last line and 100% at the bottom", () => {
    expect(progressLabel(3200, 800, 4000, 200)).toMatch(/-200\/200 100%$/)
  })
  test("never goes past the total", () => {
    expect(progressLabel(9999, 800, 4000, 200)).toMatch(/-200\/200 100%$/)
  })
})
```

- [x] Step 7: Write `src/components/NoteRow.astro`:

```astro
---
import type { Note } from "../lib/notes"
import { isoDate } from "../lib/notes"
import { readingMinutes } from "../lib/reading"
interface Props { note: Note; withSummary?: boolean }
const { note, withSummary = true } = Astro.props
const tagColor = note.data.tag === "mobile" ? "var(--green)" : "var(--magenta)"
---
<li class="row" data-tag={note.data.tag} data-text={`${note.data.title} ${note.data.summary} ${note.data.tag}`.toLowerCase()}>
  <a href={`/notes/${note.id}/`}>
    <span class="meta"><span class="dim">{isoDate(note.data.date)}</span><span style={`color:${tagColor}`}>{note.data.tag}</span><span class="dim">{readingMinutes(note.body ?? "")} min</span></span>
    <span class="title">{note.data.title}</span>
    {withSummary && <span class="summary">{note.data.summary}</span>}
  </a>
</li>
<style>
  .row { border-top: 1px solid var(--sel); }
  a { display: grid; grid-template-columns: 350px minmax(0, 1fr); gap: 8px 0; padding: 16px; text-decoration: none; color: var(--fg); }
  a:hover, a:focus-visible { background: var(--sel); }
  .meta { display: grid; grid-template-columns: 150px 110px 90px; }
  .title { color: var(--bright); font-weight: 700; font-size: 18px; }
  .summary { grid-column: 2; color: var(--fg-muted); }
  @media (max-width: 760px) {
    a { grid-template-columns: minmax(0, 1fr); padding: 14px 12px; }
    .meta { grid-template-columns: 110px 80px 70px; font-size: var(--s-13); }
    .title { font-size: var(--s-16); }
    .summary { grid-column: 1; font-size: 14px; }
  }
</style>
```

- [x] Step 8: Write `src/scripts/notes.ts`:

```ts
export function initNotes(): void {
  const input = document.querySelector<HTMLInputElement>("#notes-q")
  const chips = [...document.querySelectorAll<HTMLButtonElement>("[data-note-cat]")]
  const rows = [...document.querySelectorAll<HTMLLIElement>(".row[data-tag]")]
  const count = document.querySelector<HTMLElement>("[data-note-count]")
  if (!input || !count) return
  let tag = "all"
  const apply = () => {
    const terms = input.value.toLowerCase().split(/\s+/).filter(Boolean)
    let shown = 0
    for (const row of rows) {
      const ok = (tag === "all" || row.dataset.tag === tag) && terms.every((t) => (row.dataset.text ?? "").includes(t))
      row.hidden = !ok
      if (ok) shown++
    }
    const total = tag === "all" ? rows.length : rows.filter((r) => r.dataset.tag === tag).length
    count.textContent = `${shown}/${total}`
  }
  input.addEventListener("input", apply)
  input.addEventListener("keydown", (e) => { if (e.key === "Escape") { input.value = ""; apply() } })
  for (const c of chips) c.addEventListener("click", () => {
    tag = c.dataset.noteCat ?? "all"
    for (const x of chips) x.setAttribute("aria-pressed", String(x === c))
    apply()
  })
}
```

- [x] Step 9: Write `src/pages/notes/index.astro`:

```astro
---
import Terminal from "../../layouts/Terminal.astro"
import NoteRow from "../../components/NoteRow.astro"
import { getNotes } from "../../lib/notes"
const notes = await getNotes()
const byYear = Map.groupBy(notes, (n) => n.data.date.getUTCFullYear())
const tags = ["all", "mobile", "systems"] as const
const tagColor = { all: "var(--fg)", mobile: "var(--green)", systems: "var(--magenta)" }
const count = (t: string) => (t === "all" ? notes.length : notes.filter((n) => n.data.tag === t).length)
---
<Terminal title="Notes, Rizki Rakasiwi" description="Notes on Android internals and low-level code." active={2} pager="notes (END)" pagerRight="press / to search, q to go back">
  <div class="wrap head">
    <p class="dim">~/notes</p>
    <h1>Notes on Android internals and low-level code</h1>
    <p>{notes.length} posts, newest first. Also available as <a href="/rss.xml">RSS</a>.</p>
  </div>
  <div class="wrap search">
    <div class="prompt">
      <label for="notes-q" class="sr-only">Search posts</label>
      <span class="gt" aria-hidden="true">&gt;</span>
      <input id="notes-q" type="search" placeholder="search posts" autocomplete="off" />
    </div>
    <div class="right">
      <div class="cats" role="group" aria-label="Tag">
        {tags.map((t, i) => (<button type="button" class="chip" data-note-cat={t} aria-pressed={i === 0 ? "true" : "false"} style={`--c:${tagColor[t]}`}>{t} {count(t)}</button>))}
      </div>
      <span class="dim" aria-live="polite" data-note-count>{notes.length}/{notes.length}</span>
    </div>
  </div>
  <div class="wrap list">
    {notes.length === 0 && <p class="dim">No posts yet.</p>}
    {[...byYear].map(([year, items]) => (
      <section aria-label={String(year)}>
        <h2 class="year">{year}</h2>
        <ul>{items.map((note) => <NoteRow note={note} />)}</ul>
      </section>
    ))}
  </div>
</Terminal>
<script>
  import { initNotes } from "../../scripts/notes"
  initNotes()
</script>
<style>
  .head { padding-top: 48px; padding-bottom: 28px; display: flex; flex-direction: column; gap: 14px; }
  .head h1 { font-size: 40px; letter-spacing: -0.02em; }
  .search { display: flex; justify-content: space-between; align-items: center; gap: 14px; padding-bottom: 24px; flex-wrap: wrap; }
  .prompt { display: flex; align-items: center; gap: 10px; flex: 1; }
  .gt { color: var(--magenta); font-weight: 700; font-size: 18px; }
  input { flex: 1; background: transparent; border: 0; color: var(--bright); font: inherit; font-size: 16px; }
  input::placeholder { color: var(--dim); }
  .right { display: flex; align-items: center; gap: 24px; }
  .cats { display: flex; gap: 8px; }
  .chip { font: inherit; font-size: 14px; border: 0; padding: 5px 12px; background: #131828; color: var(--c); cursor: pointer; }
  .chip[aria-pressed="true"] { background: var(--c); color: var(--bg); font-weight: 700; }
  .list { padding-bottom: 64px; }
  .year { font-size: var(--s-15); margin: 0 0 8px; }
  ul { list-style: none; margin: 0; padding: 0; }
  @media (max-width: 760px) { .head h1 { font-size: 28px; } .search { flex-direction: column; align-items: flex-start; } }
</style>
```

- [x] Step 10: Write `src/components/ContentsPane.astro`:

```astro
---
import type { MarkdownHeading } from "astro"
interface Props { headings: MarkdownHeading[]; totalLines: number }
const { headings, totalLines } = Astro.props
const h2 = headings.filter((h) => h.depth === 2)
---
<details class="pane contents" open>
  <summary class="pane-title">contents</summary>
  <ol>
    {h2.map((h, i) => (<li><a href={`#${h.slug}`} data-toc={h.slug} aria-current={i === 0 ? "true" : undefined}>{h.text}</a></li>))}
  </ol>
  <p class="dim lines" data-toc-lines>{h2.length} sections, {totalLines} lines</p>
</details>
<style>
  .contents { width: 300px; padding: 24px 18px 18px; align-self: flex-start; position: sticky; top: 56px; }
  summary { list-style: none; cursor: default; }
  summary::-webkit-details-marker { display: none; }
  ol { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; }
  a { display: block; padding: 5px 8px 5px 24px; color: var(--fg); text-decoration: none; font-size: 14px; position: relative; }
  a[aria-current="true"] { background: var(--sel); color: var(--bright); font-weight: 700; }
  a[aria-current="true"]::before { content: ">"; position: absolute; left: 8px; color: var(--magenta); }
  .lines { font-size: var(--s-13); margin-top: 8px; }
  @media (max-width: 1100px) {
    .contents { width: auto; position: static; }
    summary { cursor: pointer; }
  }
</style>
```

- [x] Step 11: Write `src/scripts/post.ts`:

```ts
import { progressLabel } from "../lib/progress"

export function initPost(totalLines: number): void {
  const pager = document.getElementById("pager-progress")
  const links = [...document.querySelectorAll<HTMLAnchorElement>("[data-toc]")]
  const contents = document.querySelector<HTMLDetailsElement>("details.contents")
  if (contents && window.matchMedia("(max-width: 1100px)").matches) contents.open = false
  const update = () => {
    if (pager) pager.textContent = `${pager.dataset.file} ${progressLabel(window.scrollY, window.innerHeight, document.documentElement.scrollHeight, totalLines)}`
  }
  window.addEventListener("scroll", update, { passive: true })
  update()
  const observer = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue
      for (const a of links) a.setAttribute("aria-current", String(a.dataset.toc === e.target.id))
    }
  }, { rootMargin: "0px 0px -70% 0px" })
  for (const a of links) {
    const target = document.getElementById(a.dataset.toc ?? "")
    if (target) observer.observe(target)
  }
}
```

- [x] Step 12: Write `src/pages/notes/[slug].astro` (create the file with the Write tool, since the `[slug]` path is a glob pattern in zsh):

```astro
---
import Terminal from "../../layouts/Terminal.astro"
import ContentsPane from "../../components/ContentsPane.astro"
import { getNotes, isoDate, type Note } from "../../lib/notes"
import { readingMinutes } from "../../lib/reading"
import { render } from "astro:content"

export async function getStaticPaths() {
  const notes = await getNotes()
  return notes.map((note, i) => ({ params: { slug: note.id }, props: { note, previous: notes[i + 1] } }))
}
interface Props { note: Note; previous?: Note }
const { note, previous } = Astro.props
const { Content, headings } = await render(note)
const body = note.body ?? ""
const totalLines = body.split("\n").length
const file = `${note.id}.md`
const tagColor = note.data.tag === "mobile" ? "var(--green)" : "var(--magenta)"
---
<Terminal title={`${note.data.title}, Rizki Rakasiwi`} description={note.data.summary} active={2} pager={`${file} lines 1-${totalLines}/${totalLines}`} pagerRight="q back to notes" pagerId="pager-progress">
  <div class="body">
    <article>
      <p class="dim path">~/notes/{file}</p>
      <h1>{note.data.title}</h1>
      <p class="meta"><span class="dim">{isoDate(note.data.date)}</span><span style={`color:${tagColor}`}>{note.data.tag}</span><span class="dim">{readingMinutes(body)} min read</span></p>
      <hr />
      <div class="prose"><Content /></div>
      <footer class="post-foot">
        {previous && <p><span class="dim">previous</span>  <a href={`/notes/${previous.id}/`}>{previous.data.title}</a></p>}
      </footer>
    </article>
    <ContentsPane headings={headings} totalLines={totalLines} />
  </div>
</Terminal>
<script define:vars={{ totalLines, file }}>
  document.getElementById("pager-progress")?.setAttribute("data-file", file)
  window.__totalLines = totalLines
</script>
<script>
  import { initPost } from "../../scripts/post"
  initPost((window as unknown as { __totalLines: number }).__totalLines)
</script>
<style>
  .body { display: flex; gap: 72px; max-width: var(--max); margin: 0 auto; padding: 48px var(--gutter) 72px 200px; }
  article { width: 760px; max-width: 100%; display: flex; flex-direction: column; gap: 22px; }
  .path { font-size: 14px; }
  h1 { font-size: var(--s-38); line-height: 1.18; letter-spacing: -0.02em; }
  .meta { display: flex; gap: 28px; }
  hr { border: 0; border-top: 1px solid var(--sel); margin: 0; width: 100%; }
  .prose { font-size: var(--s-16); line-height: 1.75; max-width: 72ch; display: flex; flex-direction: column; gap: 22px; }
  .prose :global(h2) { font-size: var(--s-22); scroll-margin-top: 56px; }
  .prose :global(h2)::before { content: "## "; color: var(--blue); }
  .prose :global(p code) { color: var(--cyan); }
  .prose :global(pre) { border: 1px solid var(--line); padding: 16px; font-size: 14px; line-height: 1.65; overflow-x: auto; margin: 0; }
  .prose :global(blockquote) { margin: 0; padding-left: 18px; border-left: 2px solid var(--dim); color: var(--fg-soft); }
  .post-foot { border-top: 1px solid var(--sel); padding-top: 24px; }
  @media (max-width: 1100px) { .body { flex-direction: column-reverse; padding-left: var(--gutter); gap: 28px; } }
  @media (max-width: 760px) { .prose { font-size: var(--s-15); } .prose :global(h2) { font-size: 19px; } .meta { gap: 18px; font-size: var(--s-13); } }
</style>
```

- [x] Step 13: Write `src/pages/rss.xml.ts`:

```ts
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
```

- [x] Step 14: In `src/pages/index.astro`, add `import NoteRow from "../components/NoteRow.astro"` and `import { getNotes } from "../lib/notes"` to the frontmatter, add `const notes = (await getNotes()).slice(0, 3)` after the `forks` line, and insert this block on the line after `<Picker repos={repos} />`:

```astro
  <section class="wrap writing" aria-labelledby="writing-h">
    <div class="pane">
      <h2 id="writing-h" class="pane-title">writing</h2>
      {notes.length === 0 ? <p class="dim empty">No posts yet.</p> : <ul class="notes">{notes.map((note) => <NoteRow note={note} withSummary={false} />)}</ul>}
    </div>
    <style>
      .writing { padding-top: 24px; padding-bottom: 56px; }
      .writing .pane { padding: 24px 20px 18px; }
      .writing ul { list-style: none; margin: 0; padding: 0; }
      .writing .empty { padding: 8px 0; }
    </style>
  </section>
```

- [x] Step 15: Run `npm test`
- [x] Step 16: Run `npm run build`
- [x] Step 17: Commit `src` with message `add notes collection, index, post page and rss`

### Task 6: Keyboard shortcuts and help dialog → verify: `npm test` exits 0 and `npm run build` exits 0

**Files:**
- Create: `src/lib/keys.ts`, `src/lib/keys.test.ts`, `src/scripts/keys.ts`, `src/components/HelpDialog.astro`
- Modify: `src/layouts/Terminal.astro` (render `<HelpDialog />` after `<Pager ... />` and load the keys script)

- [x] Step 1: Write `src/lib/keys.ts`:

```ts
export type Page = "home" | "notes" | "post"
export type Action = "resume" | "email" | "github" | "search" | "help" | "back"

export function actionFor(key: string, opts: { typing: boolean; page: Page; modifier: boolean }): Action | null {
  if (opts.typing || opts.modifier) return null
  switch (key) {
    case "r": return "resume"
    case "e": return "email"
    case "g": return "github"
    case "/": return "search"
    case "h": return "help"
    case "q": return opts.page === "post" ? "back" : null
    default: return null
  }
}

export function isTyping(el: Element | null): boolean {
  if (!el) return false
  const tag = el.tagName
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (el as HTMLElement).isContentEditable === true
}
```

- [x] Step 2: Write `src/lib/keys.test.ts`:

```ts
import { describe, expect, test } from "vitest"
import { actionFor } from "./keys"

const base = { typing: false, modifier: false, page: "home" as const }

describe("actionFor", () => {
  test("maps the global shortcuts", () => {
    expect(actionFor("r", base)).toBe("resume")
    expect(actionFor("e", base)).toBe("email")
    expect(actionFor("g", base)).toBe("github")
    expect(actionFor("/", base)).toBe("search")
    expect(actionFor("h", base)).toBe("help")
  })
  test("never fires while typing or with a modifier held", () => {
    expect(actionFor("r", { ...base, typing: true })).toBeNull()
    expect(actionFor("r", { ...base, modifier: true })).toBeNull()
  })
  test("q only goes back on a post", () => {
    expect(actionFor("q", base)).toBeNull()
    expect(actionFor("q", { ...base, page: "post" })).toBe("back")
  })
})
```

- [x] Step 3: Write `src/components/HelpDialog.astro`:

```astro
<dialog id="help" aria-labelledby="help-h">
  <h2 id="help-h">SUMMARY OF COMMANDS</h2>
  <dl>
    <dt>r</dt><dd>open resume.pdf</dd>
    <dt>e</dt><dd>write an email</dd>
    <dt>g</dt><dd>open GitHub</dd>
    <dt>/</dt><dd>search projects or posts</dd>
    <dt>h</dt><dd>show or hide this help</dd>
    <dt>q</dt><dd>back to notes (on a post)</dd>
    <dt>up / down</dt><dd>move in the project list</dd>
    <dt>tab</dt><dd>next category (in an empty search box)</dd>
    <dt>enter</dt><dd>open the selected project</dd>
    <dt>esc</dt><dd>clear search, close this help</dd>
  </dl>
  <form method="dialog"><button>close</button></form>
</dialog>
<style>
  dialog { background: var(--bg-raised); color: var(--fg); border: 1px solid var(--line); padding: 24px 28px; max-width: min(560px, calc(100vw - 40px)); font: inherit; }
  dialog::backdrop { background: rgb(5 7 13 / 0.7); }
  h2 { font-size: var(--s-15); margin-bottom: 16px; }
  dl { display: grid; grid-template-columns: 120px minmax(0, 1fr); gap: 6px 16px; margin: 0 0 20px; }
  dt { color: var(--blue); font-weight: 700; }
  dd { margin: 0; }
  button { font: inherit; background: transparent; color: var(--fg); border: 1px solid var(--dim); padding: 6px 14px; cursor: pointer; }
</style>
```

- [x] Step 4: Write `src/scripts/keys.ts`:

```ts
import { actionFor, isTyping, type Page } from "../lib/keys"

export function initKeys(page: Page, email: string, github: string): void {
  const help = document.getElementById("help") as HTMLDialogElement | null
  document.addEventListener("keydown", (e) => {
    if (e.defaultPrevented) return
    const action = actionFor(e.key, { typing: isTyping(document.activeElement), page, modifier: e.ctrlKey || e.metaKey || e.altKey })
    if (!action) return
    e.preventDefault()
    if (action === "resume") window.location.href = "/resume.pdf"
    else if (action === "email") window.location.href = `mailto:${email}`
    else if (action === "github") window.location.href = github
    else if (action === "back") window.location.href = "/notes/"
    else if (action === "help" && help) { if (help.open) help.close(); else help.showModal() }
    else if (action === "search") {
      const box = document.querySelector<HTMLInputElement>("#picker-q, #notes-q")
      if (box) box.focus()
      else window.location.href = "/#projects"
    }
  })
}
```

- [x] Step 5: In `src/layouts/Terminal.astro`, add `import HelpDialog from "../components/HelpDialog.astro"` and `import { profile } from "../data/profile"` to the frontmatter, add `const page = active === 2 ? (Astro.url.pathname.replace(/\/$/, "") === "/notes" ? "notes" : "post") : "home"` after the `assertAssets()` line, and replace the `<Pager text={pager} right={pagerRight} id={pagerId} />` line with:

```astro
    <Pager text={pager} right={pagerRight} id={pagerId} />
    <HelpDialog />
    <script define:vars={{ page, email: profile.email, github: profile.github }}>
      window.__keys = { page, email, github }
    </script>
    <script>
      import { initKeys } from "../scripts/keys"
      const k = (window as unknown as { __keys: { page: "home" | "notes" | "post"; email: string; github: string } }).__keys
      initKeys(k.page, k.email, k.github)
    </script>
```

- [x] Step 6: Run `npm test`
- [x] Step 7: Run `npm run build`
- [x] Step 8: Commit `src` with message `add keyboard shortcuts and help dialog`

### Task 7: Page size budget → verify: `npm run build` exits 0 and `npm run size` exits 0

**Files:**
- Create: `scripts/size.mjs`

- [x] Step 1: Write `scripts/size.mjs`. Budgets are gzip-compressed bytes, which is what a visitor downloads. Fonts and images are not counted (spec Goal 6):

```js
import { readdirSync, readFileSync, statSync } from "node:fs"
import { join } from "node:path"
import { gzipSync } from "node:zlib"

const BUDGET = { html: 30 * 1024, js: 6 * 1024, css: 15 * 1024 }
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
```

- [x] Step 2: Run `npm run build`
- [x] Step 3: Run `npm run size`
- [x] Step 4: Commit `scripts/size.mjs` with message `add page size budget check`

### Task 8: Private repo, Vercel deploy and weekly rebuild → verify: `gh repo view rizukirr/rizukirr-web --json visibility --jq .visibility` reports the repo as private, and `curl -s -o /dev/null -w "%{http_code}" <production URL>` returns HTTP 200

**Files:**
- Create: `.github/workflows/weekly-rebuild.yml`

This task publishes to GitHub and Vercel. Each outward step needs the user's go-ahead at execution time.

- [x] Step 1: Write `.github/workflows/weekly-rebuild.yml`:

```yaml
name: weekly rebuild
on:
  schedule:
    - cron: "0 0 * * 1"
  workflow_dispatch:
jobs:
  rebuild:
    runs-on: ubuntu-latest
    steps:
      - name: Trigger Vercel deploy hook
        run: curl -fsS -X POST "${{ secrets.VERCEL_DEPLOY_HOOK }}"
```

- [x] Step 2: Commit `.github/workflows/weekly-rebuild.yml` with message `add weekly rebuild workflow`
- [x] Step 3: With the user's go-ahead, run `gh repo create rizukirr/rizukirr-web --private --source . --push`
- [x] Step 4: The user imports `rizukirr/rizukirr-web` in the Vercel dashboard (framework preset Astro, output `dist`, project name `rizukirr` so the domain is rizukirr.vercel.app), then creates a deploy hook for `main` under Settings, Git, Deploy Hooks. If Vercel reports the name as taken, stop and ask the user, because `site` in `astro.config.mjs` and the spec name rizukirr.vercel.app. The production URL used below is the one Vercel shows for the project.
- [ ] Step 5: With the user's go-ahead, run `gh secret set VERCEL_DEPLOY_HOOK --repo rizukirr/rizukirr-web` and paste the hook URL when prompted. Superseded on 2026-11-22 by Task 20, which deletes this workflow.
- [x] Step 6: Run `gh repo view rizukirr/rizukirr-web --json visibility --jq .visibility`
- [x] Step 7: Run `curl -s -o /dev/null -w "%{http_code}" <production URL>`

### Task 9: Release checks against the spec → verify: Steps 2 to 5 each record a pass

**Files:**
- Modify: none

- [ ] Step 1: Run `npm run build` and `npm run size`
- [ ] Step 2: Run `npm run preview` and open the local URL it prints with JavaScript disabled in the browser. Confirm the picker lists every repo and every link works (spec Goal 7).
- [ ] Step 3: Run Lighthouse in mobile mode on `/` and on one post. Confirm accessibility 100 and performance at least 95 (spec Goal 6).
- [ ] Step 4: Keyboard-only pass: `r`, `e`, `g`, `/`, `h`, `q` on a post, and in the picker up, down, tab, enter, esc. Confirm none fire while the search box has focus (spec Goal 8).
- [ ] Step 5: Compare the home, notes and post pages at 1440 and 390 widths against the frames on page "v4 terminal (rethink)" in `~/Projects/Designs/rizukirr-web/portfolio.figcraft` and record a pass or fail per page (spec Goal 9).

### Task 10: Fixed-height project list → verify: `npm run build` exits 0, and `grep -rlE "max-height: ?400px" dist` lists at least 1 file

Added 2026-11-19 at the user's request ("the projects section is too long", option 1: a fixed-height list like fzf). Run it before Task 9, so the release checks cover it. Each result row is 40px tall (8px top and bottom padding plus a 24px line: 15px text at line height 1.6), so 400px shows 10 rows and the rest scroll inside the pane.

**Files:**
- Modify: `src/components/Picker.astro:73` and `src/components/Picker.astro:82`
- Modify: `src/scripts/picker.ts:39`

- [x] Step 1: In `src/components/Picker.astro`, replace line 73:

```css
  ul { list-style: none; margin: 0; padding: 0; }
```

with:

```css
  ul { list-style: none; margin: 0; padding: 0; max-height: 400px; overflow-y: auto; overscroll-behavior: contain; scrollbar-color: var(--line) transparent; }
```

- [x] Step 2: In `src/components/Picker.astro`, replace line 82:

```css
  .preview { background: #0D1220; border-left: 1px solid var(--line); padding: 22px 26px 24px; display: flex; flex-direction: column; gap: 14px; }
```

with:

```css
  .preview { background: #0D1220; border-left: 1px solid var(--line); padding: 22px 26px 24px; display: flex; flex-direction: column; gap: 14px; max-height: 470px; overflow-y: auto; }
```

- [x] Step 3: In `src/scripts/picker.ts`, replace line 39:

```ts
    countEl.textContent = countLabel(shown.length, inCategory(repos, cat))
```

with these two lines, so a new search or category starts the list at its top:

```ts
    countEl.textContent = countLabel(shown.length, inCategory(repos, cat))
    list.scrollTop = 0
```

- [x] Step 4: Run `npm test`
- [x] Step 5: Run `npm run build`
- [x] Step 6: Run `grep -rlE "max-height: ?400px" dist`
- [x] Step 7: Commit `src/components/Picker.astro src/scripts/picker.ts` with message `cap project list height and scroll inside the pane`

### Task 11: Move no-vibe and vibekit to the ai category → verify: `npm test` exits 0, `npm run build` exits 0, and both `grep -qE '"name":"no-vibe"[^}]*"category":"ai"' dist/index.html` and `grep -qE '"name":"vibekit"[^}]*"category":"ai"' dist/index.html` exit 0

Added 2026-11-19 at the user's request ("no vibe and vibekit belongs to ai"). Run it before Task 9.

**Files:**
- Modify: `src/data/categories.ts:9-10`

- [x] Step 1: In `src/data/categories.ts`, replace lines 9 and 10:

```ts
  "CUDASAI": "ai", "Freyja": "ai", "ctorch": "ai", "audx-realtime": "ai",
  "apic": "dev tools", "homebrew-tap": "dev tools", "mmcli": "dev tools", "no-vibe": "dev tools", "vibekit": "dev tools",
```

with:

```ts
  "CUDASAI": "ai", "Freyja": "ai", "ctorch": "ai", "audx-realtime": "ai", "no-vibe": "ai", "vibekit": "ai",
  "apic": "dev tools", "homebrew-tap": "dev tools", "mmcli": "dev tools",
```

- [x] Step 2: Run `npm test`
- [x] Step 3: Run `npm run build`
- [x] Step 4: Run `grep -qE '"name":"no-vibe"[^}]*"category":"ai"' dist/index.html` and `grep -qE '"name":"vibekit"[^}]*"category":"ai"' dist/index.html`
- [x] Step 5: Commit `src/data/categories.ts` with message `move no-vibe and vibekit to the ai category`

### Task 12: Shipped data, proof fetching and fact rules → verify: `npm test` exits 0, `npm run build` exits 0, and `src/data/proof.json` exists

Added 2026-11-19 for spec Goal 10. Run before Task 9. API shapes observed on 2026-11-19: the releases list is newest first with `tag_name`, `published_at`, `draft` and `assets[].download_count`. The runs endpoint returns `total_count` (0 for a repo with no CI, for example audx-android) and `workflow_runs[0].conclusion`.

**Files:**
- Modify: `src/data/types.ts` (append), `src/data/profile.ts:1` (insert an import above it), `src/data/profile.ts:10`, `src/data/profile.ts` (append after the last line), `scripts/snapshot-repos.mjs:18` (append after it)
- Create: `src/lib/proof.ts`, `src/lib/proof.test.ts`, `src/lib/shipped.ts`, `src/data/proof.json` (generated)

- [x] Step 1: Append to `src/data/types.ts`:

```ts

export type Side = "android" | "systems" | "ai"

export type ShippedItem =
  | { kind: "work"; name: string; side: Side; note: string; text: string; proof: string[]; store: string }
  | { kind: "oss"; name: string; repo: string; side: Side; text: string; extra?: string[]; getLabel: string; get: string }

export interface GhRelease { tag_name: string; published_at: string | null; draft: boolean; assets: { download_count: number }[] }
export interface GhRuns { total_count: number; workflow_runs: { conclusion: string | null }[] }
export type ProofSnapshot = Record<string, { releases: GhRelease[]; runs: GhRuns }>

export interface ProofRaw {
  releases: number
  latestTag: string | null
  latestDate: string | null
  downloads: number
  ci: "success" | "failure" | "none"
}

export interface Fact { num?: string; text: string; tone: "plain" | "key" | "ok" | "bad" }

export interface ShippedView {
  name: string
  side: Side
  note?: string
  text: string
  facts: Fact[]
  get: { href?: string; label?: string; text: string }
}
```

- [x] Step 2: In `src/data/profile.ts`, insert this line above line 1 (`export const profile = {`):

```ts
import type { ShippedItem } from "./types"

```

- [x] Step 3: In `src/data/profile.ts`, replace the SALT experience line (line 10 before Step 2, line 12 after it):

```ts
    { when: "2022-now", text: "Senior Mobile Engineer, PT Ako Media Asia (SALT). Architecture lead for banking and insurance apps, including Now by BCAlife and Dunia Games by Telkom. Security, profiling, CI/CD, mentoring." },
```

with:

```ts
    { when: "2022-now", text: "Senior Mobile Engineer, PT Ako Media Asia (SALT). Built NOW by BCA Life from scratch, and revamped the Dunia Games by Telkom UI while migrating it from XML to Jetpack Compose. Security, profiling, CI/CD, mentoring." },
```

- [x] Step 4: Append to the end of `src/data/profile.ts`:

```ts

export const shipped: ShippedItem[] = [
  { kind: "work", name: "NOW by BCA Life", side: "android", note: "work at SALT",
    text: "The BCA Life insurance app for customers. I built it from scratch, from the first commit to its release on Google Play.",
    proof: ["built from scratch"], store: "https://play.google.com/store/apps/details?id=com.bcalife.now" },
  { kind: "work", name: "Dunia Games", side: "android", note: "work at SALT",
    text: "Telkom's gaming app. I worked on its UI revamp and migrated legacy XML screens to Jetpack Compose.",
    proof: ["UI revamp", "XML to Jetpack Compose"], store: "https://play.google.com/store/apps/details?id=id.co.duniagames" },
  { kind: "oss", name: "audx-android", repo: "rizukirr/audx-android", side: "android",
    text: "An Android library that removes background noise from voice in real time, for calls and voice recording.",
    extra: ["on JitPack"], getLabel: "gradle", get: 'implementation("com.github.rizukirr.audx-android:audx:{tag}")' },
  { kind: "oss", name: "muslimtify", repo: "muslimtify-org/muslimtify", side: "systems",
    text: "A prayer-time notifier for Windows and Linux, with its own website and installers.",
    getLabel: "$", get: "winget install muslimtify    yay -S muslimtify" },
  { kind: "oss", name: "apic", repo: "rizukirr/apic", side: "systems",
    text: "A tool for designing and reviewing API contracts inside a Git repo, as a command line tool and a desktop app.",
    getLabel: "$", get: "brew install rizukirr/tap/apic    winget install rizukirr.apic" },
  { kind: "oss", name: "no-vibe", repo: "rizukirr/no-vibe", side: "ai",
    text: "A plugin that turns an AI coding assistant into a tutor that teaches you instead of writing the code.",
    getLabel: "claude code", get: "/plugin install no-vibe@no-vibe" },
]
```

- [x] Step 5: Write `src/lib/proof.ts`:

```ts
import type { Fact, GhRelease, GhRuns, ProofRaw, ProofSnapshot, Repo, ShippedItem, ShippedView } from "../data/types"

const fmt = new Intl.NumberFormat("en-US")

export function summarize(releases: GhRelease[], runs: GhRuns): ProofRaw {
  const published = releases.filter((r) => !r.draft)
  const latest = published[0]
  const conclusion = runs.workflow_runs[0]?.conclusion
  return {
    releases: published.length,
    latestTag: latest?.tag_name ?? null,
    latestDate: latest?.published_at?.slice(0, 10) ?? null,
    downloads: published.reduce((n, r) => n + r.assets.reduce((m, a) => m + a.download_count, 0), 0),
    ci: runs.total_count === 0 || conclusion == null ? "none" : conclusion === "success" ? "success" : "failure",
  }
}

export function proofFacts(p: ProofRaw | undefined, stars: number): Fact[] {
  const facts: Fact[] = []
  if (p && p.downloads > 0) facts.push({ num: fmt.format(p.downloads), text: "downloads", tone: "plain" })
  else if (stars > 0) facts.push({ num: fmt.format(stars), text: "stars", tone: "plain" })
  if (p && p.releases >= 1) facts.push({ num: fmt.format(p.releases), text: p.releases === 1 ? "release" : "releases", tone: "plain" })
  if (p?.latestTag) facts.push({ text: `latest ${p.latestTag}${p.latestDate ? `, ${p.latestDate}` : ""}`, tone: "plain" })
  if (p?.ci === "success") facts.push({ text: "tests passing", tone: "ok" })
  if (p?.ci === "failure") facts.push({ text: "tests failing", tone: "bad" })
  return facts
}

async function fetchSnapshot(repo: string, fetchImpl: typeof fetch, token?: string): Promise<{ releases: GhRelease[]; runs: GhRuns }> {
  const headers: Record<string, string> = { Accept: "application/vnd.github+json" }
  if (token) headers.Authorization = `Bearer ${token}`
  const get = async (path: string) => {
    const res = await fetchImpl(`https://api.github.com/repos/${repo}/${path}`, { headers })
    if (!res.ok) throw new Error(`GitHub ${res.status} for ${repo}/${path}`)
    return res.json()
  }
  const [releases, runs] = await Promise.all([get("releases?per_page=100"), get("actions/runs?branch=main&status=completed&per_page=1")])
  return { releases: releases as GhRelease[], runs: runs as GhRuns }
}

export async function loadProof(repos: string[], fallback: ProofSnapshot, fetchImpl: typeof fetch = fetch, token?: string): Promise<Record<string, ProofRaw>> {
  let snap: ProofSnapshot
  try {
    const entries = await Promise.all(repos.map(async (r) => [r, await fetchSnapshot(r, fetchImpl, token)] as const))
    snap = Object.fromEntries(entries)
  } catch (err) {
    console.warn(`[github] using proof.json fallback: ${(err as Error).message}`)
    snap = fallback
  }
  return Object.fromEntries(Object.entries(snap).map(([r, s]) => [r, summarize(s.releases, s.runs)]))
}

export function assertShippedKnown(repoPaths: string[], listedNames: string[]): void {
  const names = new Set(listedNames)
  const unknown = repoPaths.filter((p) => !names.has(p.split("/")[1] ?? ""))
  if (unknown.length > 0) throw new Error(`shipped lists repos not in the repo list: ${unknown.join(", ")}`)
}

export function buildShipped(items: ShippedItem[], proofs: Record<string, ProofRaw>, repos: Pick<Repo, "name" | "stars">[]): ShippedView[] {
  return items.map((it) => {
    if (it.kind === "work") {
      return {
        name: it.name, side: it.side, note: it.note, text: it.text,
        facts: [...it.proof.map((t): Fact => ({ text: t, tone: "key" })), { text: "live on Google Play", tone: "ok" }],
        get: { href: it.store, text: "Get it on Google Play" },
      }
    }
    const p = proofs[it.repo]
    const stars = repos.find((r) => r.name === it.repo.split("/")[1])?.stars ?? 0
    return {
      name: it.name, side: it.side, text: it.text,
      facts: [...proofFacts(p, stars), ...(it.extra ?? []).map((t): Fact => ({ text: t, tone: "plain" }))],
      get: { label: it.getLabel, text: it.get.replace("{tag}", p?.latestTag ?? "latest") },
    }
  })
}
```

- [x] Step 6: Write `src/lib/proof.test.ts`:

```ts
import { describe, expect, test } from "vitest"
import type { GhRelease, GhRuns, ProofRaw, ShippedItem } from "../data/types"
import { assertShippedKnown, buildShipped, loadProof, proofFacts, summarize } from "./proof"

const rel = (tag: string, date: string, downloads: number[], draft = false): GhRelease =>
  ({ tag_name: tag, published_at: `${date}T00:00:00Z`, draft, assets: downloads.map((d) => ({ download_count: d })) })
const runs = (conclusion: string | null, total = 1): GhRuns => ({ total_count: total, workflow_runs: total ? [{ conclusion }] : [] })
const texts = (p: ProofRaw | undefined, stars: number) => proofFacts(p, stars).map((f) => `${f.num ? `${f.num} ` : ""}${f.text}`)

describe("summarize", () => {
  test("skips drafts, sums downloads, takes the newest tag", () => {
    const s = summarize([rel("v0.0.9", "2026-12-01", [99], true), rel("v1.1.0", "2026-11-15", [10, 5]), rel("v1.0.0", "2026-10-01", [3])], runs("success"))
    expect(s).toEqual({ releases: 2, latestTag: "v1.1.0", latestDate: "2026-11-15", downloads: 18, ci: "success" })
  })
  test("reports no CI when the repo has no runs", () => {
    expect(summarize([], runs(null, 0)).ci).toBe("none")
  })
  test("reports failure for any finished run that did not succeed", () => {
    expect(summarize([], runs("failure")).ci).toBe("failure")
  })
})

describe("proofFacts", () => {
  test("downloads, releases, latest and passing tests, without stars", () => {
    const p: ProofRaw = { releases: 23, latestTag: "v0.4.5", latestDate: "2026-11-10", downloads: 4588, ci: "success" }
    expect(texts(p, 20)).toEqual(["4,588 downloads", "23 releases", "latest v0.4.5, 2026-11-10", "tests passing"])
  })
  test("shows stars when there are no downloads, and nothing for missing CI", () => {
    const p: ProofRaw = { releases: 14, latestTag: "v3.0.0", latestDate: "2026-10-07", downloads: 0, ci: "none" }
    expect(texts(p, 16)).toEqual(["16 stars", "14 releases", "latest v3.0.0, 2026-10-07"])
  })
  test("marks failing tests with the bad tone", () => {
    const p: ProofRaw = { releases: 1, latestTag: "v0.1.0", latestDate: "2026-01-01", downloads: 0, ci: "failure" }
    expect(proofFacts(p, 0).at(-1)).toEqual({ text: "tests failing", tone: "bad" })
    expect(texts(p, 0)).toContain("1 release")
  })
  test("omits release facts when there are no releases and never shows zero", () => {
    const p: ProofRaw = { releases: 0, latestTag: null, latestDate: null, downloads: 0, ci: "none" }
    expect(texts(p, 0)).toEqual([])
  })
})

describe("loadProof", () => {
  test("uses the snapshot when GitHub fails", async () => {
    const failing = (async () => new Response("", { status: 403 })) as unknown as typeof fetch
    const out = await loadProof(["rizukirr/apic"], { "rizukirr/apic": { releases: [rel("v1.1.0", "2026-11-15", [7])], runs: runs("success") } }, failing)
    expect(out["rizukirr/apic"]?.downloads).toBe(7)
  })
})

describe("assertShippedKnown", () => {
  test("throws for a repo that is not listed", () => {
    expect(() => assertShippedKnown(["rizukirr/apic", "rizukirr/gone"], ["apic"])).toThrow(/rizukirr\/gone/)
  })
})

describe("buildShipped", () => {
  const items: ShippedItem[] = [
    { kind: "work", name: "App", side: "android", note: "work at SALT", text: "t", proof: ["built from scratch"], store: "https://play.google.com/x" },
    { kind: "oss", name: "lib", repo: "rizukirr/lib", side: "android", text: "t", extra: ["on JitPack"], getLabel: "gradle", get: 'impl("x:{tag}")' },
  ]
  const proofs = { "rizukirr/lib": { releases: 2, latestTag: "v2.0.0", latestDate: "2026-01-01", downloads: 0, ci: "none" as const } }
  test("work apps link to Google Play and say they are live", () => {
    const [work] = buildShipped(items, proofs, [])
    expect(work?.get).toEqual({ href: "https://play.google.com/x", text: "Get it on Google Play" })
    expect(work?.facts.map((f) => f.text)).toEqual(["built from scratch", "live on Google Play"])
  })
  test("open source items fill the latest tag into the install line", () => {
    const [, lib] = buildShipped(items, proofs, [{ name: "lib", stars: 3 }])
    expect(lib?.get.text).toBe('impl("x:v2.0.0")')
    expect(lib?.facts.map((f) => f.text)).toEqual(["stars", "releases", "latest v2.0.0, 2026-01-01", "on JitPack"])
  })
})
```

- [x] Step 7: Write `src/lib/shipped.ts`:

```ts
import fallback from "../data/proof.json"
import { shipped } from "../data/profile"
import type { ProofSnapshot, Repo, ShippedView } from "../data/types"
import { assertShippedKnown, buildShipped, loadProof } from "./proof"

let cached: Promise<ShippedView[]> | undefined

export function getShipped(repos: Repo[]): Promise<ShippedView[]> {
  cached ??= (async () => {
    const paths = shipped.flatMap((s) => (s.kind === "oss" ? [s.repo] : []))
    assertShippedKnown(paths, repos.map((r) => r.name))
    const proofs = await loadProof(paths, fallback as ProofSnapshot, fetch, import.meta.env.GITHUB_TOKEN)
    return buildShipped(shipped, proofs, repos)
  })()
  return cached
}
```

- [x] Step 8: Append to the end of `scripts/snapshot-repos.mjs` (after line 18):

```js

// vibekit: repo paths repeat the oss entries of `shipped` in src/data/profile.ts, keep both in sync
const SHIPPED = ["rizukirr/audx-android", "muslimtify-org/muslimtify", "rizukirr/apic", "rizukirr/no-vibe"]
const proof = {}
for (const repo of SHIPPED) {
  const get = async (path) => {
    const res = await fetch(`https://api.github.com/repos/${repo}/${path}`, { headers })
    if (!res.ok) throw new Error(`GitHub ${res.status} for ${repo}/${path}`)
    return res.json()
  }
  const releases = (await get("releases?per_page=100")).map((r) => ({
    tag_name: r.tag_name, published_at: r.published_at, draft: r.draft,
    assets: r.assets.map((a) => ({ download_count: a.download_count })),
  }))
  const runs = await get("actions/runs?branch=main&status=completed&per_page=1")
  proof[repo] = { releases, runs: { total_count: runs.total_count, workflow_runs: runs.workflow_runs.map((w) => ({ conclusion: w.conclusion })) } }
}
writeFileSync("src/data/proof.json", JSON.stringify(proof, null, 2) + "\n")
console.log(`wrote proof for ${Object.keys(proof).length} repos to src/data/proof.json`)
```

- [x] Step 9: Run `npm run snapshot`
- [x] Step 10: Run `npm test`
- [x] Step 11: Run `npm run build`
- [x] Step 12: Commit `src/data src/lib scripts/snapshot-repos.mjs` with message `add shipped data, proof fetching and fact rules`

### Task 13: Shipped section on the home page → verify: `npm run build` exits 0, `grep -q 'id="shipped-h"' dist/index.html` exits 0, and `grep -o 'play.google.com/store/apps/details' dist/index.html | wc -l` prints a number at least 2

Added 2026-11-19 for spec Goal 10. Run after Task 12 and before Task 9.

**Files:**
- Create: `src/components/Shipped.astro`
- Modify: `src/pages/index.astro:9`, `src/pages/index.astro:13`, `src/pages/index.astro:23`

- [x] Step 1: Write `src/components/Shipped.astro`:

```astro
---
import type { ShippedView } from "../data/types"
interface Props { items: ShippedView[] }
const { items } = Astro.props
const sideColor = { android: "var(--green)", systems: "var(--magenta)", ai: "var(--red)" } as const
---
<section class="wrap shipped" aria-labelledby="shipped-h">
  <div class="pane">
    <h2 id="shipped-h" class="pane-title">shipped</h2>
    <p class="intro">Shipped to real users. Work apps are live on Google Play, and GitHub numbers update weekly.</p>
    <ul class="grid">
      {items.map((it) => (
        <li class="cell">
          <h3><span class="name">{it.name}</span><span class="side" style={`color:${sideColor[it.side]}`}>{it.side}</span>{it.note && <span class="dim">{it.note}</span>}</h3>
          <p class="text">{it.text}</p>
          {it.facts.length > 0 && (
            <p class="facts">{it.facts.map((f) => (<span class:list={["fact", f.tone]}>{f.num && <b>{f.num}</b>}{f.num ? ` ${f.text}` : f.text}</span>))}</p>
          )}
          {it.get.href
            ? <p class="get"><a href={it.get.href}>{it.get.text}</a></p>
            : <p class="get"><span class="dim">{it.get.label}</span> <code>{it.get.text}</code></p>}
        </li>
      ))}
    </ul>
  </div>
</section>
<style>
  .shipped { padding-top: 8px; padding-bottom: 56px; }
  .intro { padding: 24px 24px 18px; border-bottom: 1px solid var(--line); }
  .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); list-style: none; margin: 0; padding: 0; }
  .cell { padding: 24px; display: flex; flex-direction: column; gap: 12px; border-bottom: 1px solid var(--line); }
  .cell:nth-child(odd) { border-right: 1px solid var(--line); }
  .cell:nth-last-child(-n + 2) { border-bottom: 0; }
  h3 { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px 14px; font-size: 20px; }
  .name { color: var(--blue); }
  .side, h3 .dim { font-size: 14px; font-weight: 400; }
  .text { line-height: 1.6; }
  .facts { display: flex; flex-wrap: wrap; gap: 6px 24px; font-size: 14px; }
  .fact.plain { color: var(--fg-muted); }
  .fact b { color: var(--yellow); }
  .fact.key { color: var(--yellow); font-weight: 700; }
  .fact.ok { color: var(--green); }
  .fact.bad { color: var(--red); }
  .get { background: var(--bg-raised); padding: 8px 12px; font-size: 13px; overflow-x: auto; white-space: nowrap; }
  .get code { font-family: inherit; color: var(--fg); white-space: pre; }
  @media (max-width: 760px) {
    .grid { grid-template-columns: minmax(0, 1fr); }
    .cell, .cell:nth-child(odd) { border-right: 0; }
    .cell:nth-last-child(2) { border-bottom: 1px solid var(--line); }
    .intro, .cell { padding: 18px 14px; }
  }
</style>
```

- [x] Step 2: In `src/pages/index.astro`, insert these two lines after line 9 (`import { getNotes } from "../lib/notes"`):

```astro
import Shipped from "../components/Shipped.astro"
import { getShipped } from "../lib/shipped"
```

- [x] Step 3: In `src/pages/index.astro`, insert this line after the line `const forks = repos.reduce((n, r) => n + r.forks, 0)` (line 13 before Step 2):

```astro
const shippedItems = await getShipped(repos)
```

- [x] Step 4: In `src/pages/index.astro`, insert this line after the line `  <ManPage />` (line 23 before Steps 2 and 3):

```astro
  <Shipped items={shippedItems} />
```

- [x] Step 5: Run `npm run build`
- [x] Step 6: Run `grep -q 'id="shipped-h"' dist/index.html` and `grep -o 'play.google.com/store/apps/details' dist/index.html | wc -l`
- [x] Step 7: Commit `src/components/Shipped.astro src/pages/index.astro` with message `add shipped section to the home page`

### Task 14: Move the shipped section after the ticker → verify: `npm run build` exits 0, and in `dist/index.html` the first match of `id="shipped-h"` comes after the first match of `class="ticker"` and before the first match of `id="projects-h"`

Added 2026-11-19 at the user's request ("move ship after the repository slide"). Run before Task 9.

**Files:**
- Modify: `src/pages/index.astro:27-28`

- [x] Step 1: In `src/pages/index.astro`, swap lines 27 and 28 so they read:

```astro
  <Ticker repos={repos} total={repos.length} stars={stars} forks={forks} />
  <Shipped items={shippedItems} />
```

- [x] Step 2: Run `npm run build`
- [x] Step 3: Run `node -e 'const h=require("fs").readFileSync("dist/index.html","utf8");const t=h.indexOf("class=\"ticker\""),s=h.indexOf("id=\"shipped-h\""),p=h.indexOf("id=\"projects-h\"");process.exit(t>=0&&t<s&&s<p?0:1)'`
- [x] Step 4: Commit `src/pages/index.astro` with message `move shipped section after the ticker`

### Task 15: Shipped section as release swimlanes → verify: `npm test` exits 0, `npm run build` exits 0, `grep -q "releases in the last 12 months" dist/index.html` exits 0, `grep -o 'class="tick"' dist/index.html | wc -l` prints a number at least 1, and `grep -c "data-strip" dist/index.html` prints 0

Added 2026-11-19: the user picked sketch C ("Release swimlanes") on the "shipped sketches" Figcraft page. Spec Goal 10 was rewritten to match. This task replaces the horizontal strip and deletes the code only the strip and the old fact lines used. Run before Task 9.

**Files:**
- Modify: `src/data/types.ts:41-59`, `src/pages/index.astro:11`, `src/pages/index.astro:16`, `src/pages/index.astro:28`
- Replace whole file: `src/lib/proof.ts`, `src/lib/proof.test.ts`, `src/lib/shipped.ts`, `src/components/Shipped.astro`
- Delete: `src/scripts/strip.ts`, `src/lib/strip.ts`, `src/lib/strip.test.ts`

- [x] Step 1: In `src/data/types.ts`, replace lines 41 to 59 (from `export interface ProofRaw {` through the closing `}` of `export interface ShippedView`) with:

```ts
export interface ProofRaw {
  dates: string[]
  ci: "success" | "failure" | "none"
}

export interface Lane {
  name: string
  side: Side
  url: string
  ticks: number[]
  ci: ProofRaw["ci"]
  site?: { href: string; text: string }
}

export interface Releases {
  total: number
  axis: string[]
  lanes: Lane[]
  work: { name: string; proof: string; store: string }[]
}
```

- [x] Step 2: Replace `src/lib/proof.ts` with:

```ts
import type { GhRelease, GhRuns, Lane, ProofRaw, ProofSnapshot, Releases, Repo, ShippedItem } from "../data/types"

const YEAR = 365 * 24 * 60 * 60 * 1000

export function summarize(releases: GhRelease[], runs: GhRuns): ProofRaw {
  const conclusion = runs.workflow_runs[0]?.conclusion
  return {
    dates: releases.flatMap((r) => (!r.draft && r.published_at ? [r.published_at.slice(0, 10)] : [])),
    ci: runs.total_count === 0 || conclusion == null ? "none" : conclusion === "success" ? "success" : "failure",
  }
}

export function laneTicks(dates: string[], now: Date): number[] {
  const start = now.getTime() - YEAR
  return dates.map((d) => (Date.parse(d) - start) / YEAR).filter((f) => f >= 0 && f <= 1).sort((a, b) => a - b)
}

export function axisLabels(now: Date): string[] {
  const fmt = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" })
  return [12, 9, 6, 3, 0].map((m) => fmt.format(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - m, 1))))
}

export function shortUrl(href: string): string {
  const url = new URL(href)
  return url.pathname.split("/").filter(Boolean).at(-1) ?? url.hostname
}

async function fetchSnapshot(repo: string, fetchImpl: typeof fetch, token?: string): Promise<{ releases: GhRelease[]; runs: GhRuns }> {
  const headers: Record<string, string> = { Accept: "application/vnd.github+json" }
  if (token) headers.Authorization = `Bearer ${token}`
  const get = async (path: string) => {
    const res = await fetchImpl(`https://api.github.com/repos/${repo}/${path}`, { headers })
    if (!res.ok) throw new Error(`GitHub ${res.status} for ${repo}/${path}`)
    return res.json()
  }
  const [releases, runs] = await Promise.all([get("releases?per_page=100"), get("actions/runs?branch=main&status=completed&per_page=1")])
  return { releases: releases as GhRelease[], runs: runs as GhRuns }
}

export async function loadProof(repos: string[], fallback: ProofSnapshot, fetchImpl: typeof fetch = fetch, token?: string): Promise<Record<string, ProofRaw>> {
  let snap: ProofSnapshot
  try {
    const entries = await Promise.all(repos.map(async (r) => [r, await fetchSnapshot(r, fetchImpl, token)] as const))
    snap = Object.fromEntries(entries)
  } catch (err) {
    console.warn(`[github] using proof.json fallback: ${(err as Error).message}`)
    snap = fallback
  }
  return Object.fromEntries(Object.entries(snap).map(([r, s]) => [r, summarize(s.releases, s.runs)]))
}

export function assertShippedKnown(repoPaths: string[], listedNames: string[]): void {
  const names = new Set(listedNames)
  const unknown = repoPaths.filter((p) => !names.has(p.split("/")[1] ?? ""))
  if (unknown.length > 0) throw new Error(`shipped lists repos not in the repo list: ${unknown.join(", ")}`)
}

export function buildReleases(items: ShippedItem[], proofs: Record<string, ProofRaw>, repos: Pick<Repo, "name" | "url" | "homepage">[], now: Date): Releases {
  const lanes: Lane[] = items.flatMap((it) => {
    if (it.kind !== "oss") return []
    const p = proofs[it.repo]
    const repo = repos.find((r) => r.name === it.repo.split("/")[1])
    const lane: Lane = { name: it.name, side: it.side, url: repo?.url ?? `https://github.com/${it.repo}`, ticks: laneTicks(p?.dates ?? [], now), ci: p?.ci ?? "none" }
    if (repo?.homepage) lane.site = { href: repo.homepage, text: shortUrl(repo.homepage) }
    return [lane]
  })
  const work = items.flatMap((it) => (it.kind === "work" ? [{ name: it.name, proof: it.proof.at(-1) ?? "", store: it.store }] : []))
  return { total: lanes.reduce((n, l) => n + l.ticks.length, 0), axis: axisLabels(now), lanes, work }
}
```

- [x] Step 3: Replace `src/lib/proof.test.ts` with:

```ts
import { describe, expect, test } from "vitest"
import type { GhRelease, GhRuns, ShippedItem } from "../data/types"
import { assertShippedKnown, axisLabels, buildReleases, laneTicks, loadProof, shortUrl, summarize } from "./proof"

const rel = (date: string | null, draft = false): GhRelease => ({ tag_name: "v1", published_at: date ? `${date}T00:00:00Z` : null, draft, assets: [] })
const runs = (conclusion: string | null, total = 1): GhRuns => ({ total_count: total, workflow_runs: total ? [{ conclusion }] : [] })
const now = new Date("2026-11-19T00:00:00Z")

describe("summarize", () => {
  test("keeps published release dates and skips drafts and undated releases", () => {
    expect(summarize([rel("2026-11-15"), rel("2026-12-01", true), rel(null), rel("2026-10-01")], runs("success")))
      .toEqual({ dates: ["2026-11-15", "2026-10-01"], ci: "success" })
  })
  test("reports no CI when the repo has no runs, failure for any unsuccessful run", () => {
    expect(summarize([], runs(null, 0)).ci).toBe("none")
    expect(summarize([], runs("failure")).ci).toBe("failure")
  })
})

describe("laneTicks", () => {
  test("places dates inside the last 12 months on a 0 to 1 scale, sorted", () => {
    const ticks = laneTicks(["2026-11-19", "2025-11-19", "2026-05-20"], now)
    expect(ticks[0]).toBe(0)
    expect(ticks.at(-1)).toBe(1)
    expect(ticks).toHaveLength(3)
    expect(ticks[1]!).toBeGreaterThan(0.49)
    expect(ticks[1]!).toBeLessThan(0.51)
  })
  test("drops releases older than 12 months or in the future", () => {
    expect(laneTicks(["2024-01-01", "2027-01-01"], now)).toEqual([])
  })
})

test("axisLabels runs from 12 months ago to the build month", () => {
  expect(axisLabels(now)).toEqual(["Nov 2025", "Feb 2026", "May 2026", "Aug 2026", "Nov 2026"])
})

test("shortUrl shows the last path segment, or the host for a bare domain", () => {
  expect(shortUrl("https://rizukirr.github.io/apic-web")).toBe("apic-web")
  expect(shortUrl("https://rizukirr.github.io/hyprsimple-web/")).toBe("hyprsimple-web")
  expect(shortUrl("https://muslimtify.org")).toBe("muslimtify.org")
})

describe("loadProof", () => {
  test("uses the snapshot when GitHub fails", async () => {
    const failing = (async () => new Response("", { status: 403 })) as unknown as typeof fetch
    const out = await loadProof(["rizukirr/apic"], { "rizukirr/apic": { releases: [rel("2026-11-15")], runs: runs("success") } }, failing)
    expect(out["rizukirr/apic"]).toEqual({ dates: ["2026-11-15"], ci: "success" })
  })
})

test("assertShippedKnown throws for a repo that is not listed", () => {
  expect(() => assertShippedKnown(["rizukirr/apic", "rizukirr/gone"], ["apic"])).toThrow(/rizukirr\/gone/)
})

describe("buildReleases", () => {
  const items: ShippedItem[] = [
    { kind: "work", name: "App", side: "android", note: "work at SALT", text: "t", proof: ["UI revamp", "XML to Jetpack Compose"], store: "https://play.google.com/x" },
    { kind: "oss", name: "lib", repo: "rizukirr/lib", side: "systems", text: "t", getLabel: "$", get: "x" },
    { kind: "oss", name: "old", repo: "rizukirr/old", side: "linux", text: "t", getLabel: "$", get: "x" },
  ]
  const proofs = {
    "rizukirr/lib": { dates: ["2026-11-01", "2026-06-01", "2020-01-01"], ci: "success" as const },
    "rizukirr/old": { dates: ["2019-01-01"], ci: "none" as const },
  }
  const repos = [
    { name: "lib", url: "https://github.com/rizukirr/lib", homepage: "https://rizukirr.github.io/lib-web" },
    { name: "old", url: "https://github.com/rizukirr/old", homepage: "" },
  ]
  const out = buildReleases(items, proofs, repos, now)
  test("totals only releases inside the window", () => { expect(out.total).toBe(2) })
  test("pins work apps with their last proof word and store link", () => {
    expect(out.work).toEqual([{ name: "App", proof: "XML to Jetpack Compose", store: "https://play.google.com/x" }])
  })
  test("builds one lane per open source item, with a site only when there is a homepage", () => {
    expect(out.lanes.map((l) => [l.name, l.ticks.length, l.ci])).toEqual([["lib", 2, "success"], ["old", 0, "none"]])
    expect(out.lanes[0]?.site).toEqual({ href: "https://rizukirr.github.io/lib-web", text: "lib-web" })
    expect(out.lanes[1]?.site).toBeUndefined()
  })
})
```

- [x] Step 4: Replace `src/lib/shipped.ts` with:

```ts
import fallback from "../data/proof.json"
import { shipped } from "../data/profile"
import type { ProofSnapshot, Releases, Repo } from "../data/types"
import { assertShippedKnown, buildReleases, loadProof } from "./proof"

let cached: Promise<Releases> | undefined

export function getReleases(repos: Repo[]): Promise<Releases> {
  cached ??= (async () => {
    const paths = shipped.flatMap((s) => (s.kind === "oss" ? [s.repo] : []))
    assertShippedKnown(paths, repos.map((r) => r.name))
    const proofs = await loadProof(paths, fallback as ProofSnapshot, fetch, import.meta.env.GITHUB_TOKEN)
    return buildReleases(shipped, proofs, repos, new Date())
  })()
  return cached
}
```

- [x] Step 5: Replace `src/components/Shipped.astro` with:

```astro
---
import type { Releases } from "../data/types"
interface Props { data: Releases }
const { data } = Astro.props
const sideColor = { android: "var(--green)", systems: "var(--magenta)", ai: "var(--red)", linux: "var(--yellow)" } as const
const pct = (f: number) => `${(f * 100).toFixed(2)}%`
const plural = (n: number) => `${n} ${n === 1 ? "release" : "releases"}`
---
<section class="wrap shipped" aria-labelledby="shipped-h">
  <div class="pane">
    <h2 id="shipped-h" class="pane-title">shipped</h2>
    <div class="head">
      <p class="big"><b>{data.total}</b> releases in the last 12 months</p>
      <p class="sub">across {data.lanes.length} open source projects, plus {data.work.length} Android apps live on Google Play</p>
    </div>
    <p class="work">
      <span class="dim">on Google Play</span>
      {data.work.map((w) => (<span class="app"><a href={w.store}>{w.name}</a><b>{w.proof}</b></span>))}
    </p>
    <ul class="lanes">
      {data.lanes.map((l) => (
        <li class="lane">
          <p class="who"><a class="name" href={l.url}>{l.name}</a><span style={`color:${sideColor[l.side]}`}>{l.side}</span></p>
          <div class="track" aria-hidden="true">
            {l.ticks.map((f) => (<span class="tick" style={`left:${pct(f)};background:${sideColor[l.side]}`} />))}
          </div>
          <p class="count">{l.ticks.length > 0 ? plural(l.ticks.length) : "none this year"}</p>
          <p class="meta">
            {l.ci === "success" && <span class="ok">tests passing</span>}
            {l.ci === "failure" && <span class="bad">tests failing</span>}
            {l.site && <a href={l.site.href}>{l.site.text}</a>}
          </p>
        </li>
      ))}
      <li class="lane axis-row" aria-hidden="true">
        <span></span>
        <p class="axis">{data.axis.map((a) => <span>{a}</span>)}</p>
      </li>
    </ul>
  </div>
</section>
<style>
  .shipped { padding-top: 8px; padding-bottom: 56px; }
  .head { padding: 28px 24px 18px; display: flex; flex-direction: column; gap: 6px; }
  .big { font-size: var(--s-38); font-weight: 700; color: var(--bright); letter-spacing: -0.02em; line-height: 1.15; }
  .big b { color: var(--yellow); }
  .sub { color: var(--fg-muted); }
  .work { display: flex; flex-wrap: wrap; gap: 8px 40px; margin: 0 24px; padding: 14px 20px; background: var(--bg-raised); font-size: 14px; }
  .work b { color: var(--yellow); margin-left: 10px; }
  .lanes { list-style: none; margin: 16px 24px 0; padding: 0; }
  .lane { display: grid; grid-template-columns: 220px minmax(0, 1fr) 110px 240px; column-gap: 24px; align-items: center; padding: 10px 0; border-bottom: 1px solid var(--sel); }
  .who { white-space: nowrap; display: flex; gap: 10px; align-items: baseline; }
  .name { color: var(--blue); font-weight: 700; text-decoration: none; }
  .name:hover { text-decoration: underline; }
  .who span { font-size: var(--s-13); }
  .track { position: relative; height: 18px; background: linear-gradient(var(--line), var(--line)) center / 100% 1px no-repeat; }
  .tick { position: absolute; top: 0; width: 2px; height: 18px; transform: translateX(-1px); }
  .count { font-size: 14px; }
  .meta { display: flex; justify-content: flex-end; flex-wrap: wrap; gap: 4px 16px; font-size: var(--s-13); }
  .ok { color: var(--green); }
  .bad { color: var(--red); }
  .axis-row { border-bottom: 0; padding-bottom: 20px; }
  .axis { grid-column: 2; display: flex; justify-content: space-between; font-size: 12px; color: var(--dim); }
  @media (max-width: 760px) {
    .head { padding: 18px 14px 14px; }
    .big { font-size: 26px; }
    .work, .lanes { margin-inline: 14px; }
    .lane { grid-template-columns: minmax(0, 1fr) auto; row-gap: 8px; }
    .track, .meta, .axis { grid-column: 1 / -1; }
    .meta { justify-content: flex-start; }
    .axis-row > span { display: none; }
  }
</style>
```

- [x] Step 6: In `src/pages/index.astro`, replace line 11 `import { getShipped } from "../lib/shipped"` with `import { getReleases } from "../lib/shipped"`, line 16 `const shippedItems = await getShipped(repos)` with `const releases = await getReleases(repos)`, and line 28 `  <Shipped items={shippedItems} />` with `  <Shipped data={releases} />`.
- [x] Step 7: Run `git rm -q src/scripts/strip.ts src/lib/strip.ts src/lib/strip.test.ts`
- [x] Step 8: Run `npm test`
- [x] Step 9: Run `npm run build`
- [x] Step 10: Run `grep -q "releases in the last 12 months" dist/index.html`, `grep -o 'class="tick"' dist/index.html | wc -l` and `grep -c "data-strip" dist/index.html`
- [x] Step 11: Commit `src` with message `shipped section as release swimlanes`

### Task 16: Shipped section as tmux windows with numbers → verify: `npm test` exits 0, `npm run build` exits 0, `grep -q "projects shipped to real users" dist/index.html` exits 0, `grep -q 'role="tablist"' dist/index.html` exits 0, and `grep -o 'role="tabpanel"' dist/index.html | wc -l` prints a number at least 8

Added 2026-11-20: the user approved the Figcraft page "shipped A (tmux, numbers)" and spec Goal 10 was rewritten to match. This replaces the release swimlanes. Run before Task 9.

**Files:**
- Modify: `src/data/types.ts:33-60` (from `export type ShippedItem =` to the end of the file), `src/data/profile.ts:38-63` (from `export const shipped: ShippedItem[] = [` to the end of the file), `src/pages/index.astro:11`, `src/pages/index.astro:16`, `src/pages/index.astro:28`, `src/components/HelpDialog.astro:12` (insert after it)
- Replace whole file: `src/lib/proof.ts`, `src/lib/proof.test.ts`, `src/lib/shipped.ts`, `src/components/Shipped.astro`
- Create: `src/lib/tabs.ts`, `src/lib/tabs.test.ts`, `src/scripts/tabs.ts`

- [x] Step 1: In `src/data/types.ts`, replace everything from line 33 (`export type ShippedItem =`) to the end of the file with:

```ts
export type ShippedItem =
  | { kind: "work"; tab: string; name: string; side: Side; note: string; text: string; headline: { value: string; label: string }; details: [string, string][]; store: string }
  | { kind: "oss"; tab: string; name: string; repo: string; side: Side; text: string; getLabel: string; get: string }

export interface GhRelease { tag_name: string; published_at: string | null; draft: boolean; assets: { download_count: number }[] }
export interface GhRuns { total_count: number; workflow_runs: { conclusion: string | null }[] }
export type ProofSnapshot = Record<string, { releases: GhRelease[]; runs: GhRuns }>

export interface ProofRaw {
  dates: string[]
  downloads: number
  latestTag: string | null
  ci: "success" | "failure" | "none"
}

export interface Stat { label: string; value: string; tone?: "ok" | "bad" }

export interface Tab {
  key: string
  name: string
  side: Side
  note?: string
  text: string
  headline: { value: string; label: string }
  stats: Stat[]
  ticks?: number[]
  links: { label: string; href: string; text: string }[]
  get?: { label: string; text: string }
  store?: string
}

export interface Shipped {
  tabs: Tab[]
  totals: { downloads: number; stars: number; forks: number; releases: number }
  axis: string[]
}
```

- [x] Step 2: In `src/data/profile.ts`, replace everything from line 38 (`export const shipped: ShippedItem[] = [`) to the end of the file with:

```ts
export const shipped: ShippedItem[] = [
  { kind: "work", tab: "now", name: "NOW by BCA Life", side: "android", note: "work at SALT",
    text: "The BCA Life insurance app for customers. I built it from scratch, from the first commit to its release on Google Play.",
    headline: { value: "from scratch", label: "built" },
    details: [["built at", "SALT"], ["scope", "first commit to release"], ["status", "live on Google Play"]],
    store: "https://play.google.com/store/apps/details?id=com.bcalife.now" },
  { kind: "work", tab: "dunia", name: "Dunia Games", side: "android", note: "work at SALT",
    text: "Telkom's gaming app. I worked on its UI revamp and migrated legacy XML screens to Jetpack Compose.",
    headline: { value: "XML to Compose", label: "migrated" },
    details: [["worked at", "SALT"], ["scope", "UI revamp, Compose migration"], ["status", "live on Google Play"]],
    store: "https://play.google.com/store/apps/details?id=id.co.duniagames" },
  { kind: "oss", tab: "audx", name: "audx-android", repo: "rizukirr/audx-android", side: "android",
    text: "An Android library that removes background noise from voice in real time, for calls and voice recording.",
    getLabel: "gradle", get: 'implementation("com.github.rizukirr.audx-android:audx:{tag}")' },
  { kind: "oss", tab: "muslimtify", name: "muslimtify", repo: "muslimtify-org/muslimtify", side: "systems",
    text: "A prayer-time notifier for Windows and Linux, with its own website and installers.",
    getLabel: "$", get: "winget install muslimtify    yay -S muslimtify" },
  { kind: "oss", tab: "apic", name: "apic", repo: "rizukirr/apic", side: "systems",
    text: "A tool for designing and reviewing API contracts inside a Git repo, as a command line tool and a desktop app.",
    getLabel: "$", get: "brew install rizukirr/tap/apic    winget install rizukirr.apic" },
  { kind: "oss", tab: "no-vibe", name: "no-vibe", repo: "rizukirr/no-vibe", side: "ai",
    text: "A plugin that turns an AI coding assistant into a tutor that teaches you instead of writing the code.",
    getLabel: "claude code", get: "/plugin install no-vibe@no-vibe" },
  { kind: "oss", tab: "libterm", name: "libterm", repo: "rizukirr/libterm", side: "systems",
    text: "A cross-platform terminal UI library in C, compatible with termbox2, with native Windows support.",
    getLabel: "cmake", get: "find_package(Libterm)" },
  { kind: "oss", tab: "hyprsimple", name: "hyprsimple", repo: "rizukirr/hyprsimple", side: "linux",
    text: "A minimal Arch Linux and Hyprland desktop setup, installed with one script.",
    getLabel: "$", get: "git clone https://github.com/rizukirr/hyprsimple && cd hyprsimple && ./install.sh" },
]
```

- [x] Step 3: Replace `src/lib/proof.ts` with:

```ts
import type { GhRelease, GhRuns, ProofRaw, ProofSnapshot, Repo, Shipped, ShippedItem, Stat, Tab } from "../data/types"

const YEAR = 365 * 24 * 60 * 60 * 1000
const fmt = new Intl.NumberFormat("en-US")

export function summarize(releases: GhRelease[], runs: GhRuns): ProofRaw {
  const published = releases.filter((r) => !r.draft)
  const conclusion = runs.workflow_runs[0]?.conclusion
  return {
    dates: published.flatMap((r) => (r.published_at ? [r.published_at.slice(0, 10)] : [])),
    downloads: published.reduce((n, r) => n + r.assets.reduce((m, a) => m + a.download_count, 0), 0),
    latestTag: published[0]?.tag_name ?? null,
    ci: runs.total_count === 0 || conclusion == null ? "none" : conclusion === "success" ? "success" : "failure",
  }
}

export function laneTicks(dates: string[], now: Date): number[] {
  const start = now.getTime() - YEAR
  return dates.map((d) => (Date.parse(d) - start) / YEAR).filter((f) => f >= 0 && f <= 1).sort((a, b) => a - b)
}

export function axisLabels(now: Date): string[] {
  const label = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" })
  return [12, 6, 0].map((m) => label.format(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - m, 1))))
}

export function stripScheme(href: string): string {
  return href.replace(/^https?:\/\//, "").replace(/\/$/, "")
}

async function fetchSnapshot(repo: string, fetchImpl: typeof fetch, token?: string): Promise<{ releases: GhRelease[]; runs: GhRuns }> {
  const headers: Record<string, string> = { Accept: "application/vnd.github+json" }
  if (token) headers.Authorization = `Bearer ${token}`
  const get = async (path: string) => {
    const res = await fetchImpl(`https://api.github.com/repos/${repo}/${path}`, { headers })
    if (!res.ok) throw new Error(`GitHub ${res.status} for ${repo}/${path}`)
    return res.json()
  }
  const [releases, runs] = await Promise.all([get("releases?per_page=100"), get("actions/runs?branch=main&status=completed&per_page=1")])
  return { releases: releases as GhRelease[], runs: runs as GhRuns }
}

export async function loadProof(repos: string[], fallback: ProofSnapshot, fetchImpl: typeof fetch = fetch, token?: string): Promise<Record<string, ProofRaw>> {
  let snap: ProofSnapshot
  try {
    const entries = await Promise.all(repos.map(async (r) => [r, await fetchSnapshot(r, fetchImpl, token)] as const))
    snap = Object.fromEntries(entries)
  } catch (err) {
    console.warn(`[github] using proof.json fallback: ${(err as Error).message}`)
    snap = fallback
  }
  return Object.fromEntries(Object.entries(snap).map(([r, s]) => [r, summarize(s.releases, s.runs)]))
}

export function assertShippedKnown(repoPaths: string[], listedNames: string[]): void {
  const names = new Set(listedNames)
  const unknown = repoPaths.filter((p) => !names.has(p.split("/")[1] ?? ""))
  if (unknown.length > 0) throw new Error(`shipped lists repos not in the repo list: ${unknown.join(", ")}`)
}

export function buildShipped(items: ShippedItem[], proofs: Record<string, ProofRaw>, repos: Pick<Repo, "name" | "url" | "homepage" | "stars" | "forks">[], now: Date): Shipped {
  const totals = { downloads: 0, stars: 0, forks: 0, releases: 0 }
  const tabs: Tab[] = items.map((it): Tab => {
    if (it.kind === "work") {
      return {
        key: it.tab, name: it.name, side: it.side, note: it.note, text: it.text, headline: it.headline,
        stats: it.details.map(([label, value]): Stat => (label === "status" ? { label, value, tone: "ok" } : { label, value })),
        links: [], store: it.store,
      }
    }
    const p = proofs[it.repo]
    const repo = repos.find((r) => r.name === it.repo.split("/")[1])
    const stars = repo?.stars ?? 0
    const forks = repo?.forks ?? 0
    const downloads = p?.downloads ?? 0
    const releases = p?.dates.length ?? 0
    totals.downloads += downloads
    totals.stars += stars
    totals.forks += forks
    totals.releases += releases
    const stats: Stat[] = [{ label: "stars", value: `★ ${fmt.format(stars)}` }, { label: "forks", value: `⑂ ${fmt.format(forks)}` }]
    if (releases > 0) stats.push({ label: "releases", value: fmt.format(releases) })
    if (p?.latestTag) stats.push({ label: "latest", value: p.dates[0] ? `${p.latestTag}, ${p.dates[0]}` : p.latestTag })
    if (p?.ci === "success") stats.push({ label: "tests", value: "passing", tone: "ok" })
    if (p?.ci === "failure") stats.push({ label: "tests", value: "failing", tone: "bad" })
    const url = repo?.url ?? `https://github.com/${it.repo}`
    const links = repo?.homepage ? [{ label: "site", href: repo.homepage, text: stripScheme(repo.homepage) }] : []
    links.push({ label: "repo", href: url, text: stripScheme(url) })
    return {
      key: it.tab, name: it.name, side: it.side, text: it.text,
      headline: downloads > 0 ? { value: fmt.format(downloads), label: "downloads" } : { value: fmt.format(stars), label: "stars" },
      stats, ticks: laneTicks(p?.dates ?? [], now), links,
      get: { label: it.getLabel, text: it.get.replace("{tag}", p?.latestTag ?? "latest") },
    }
  })
  return { tabs, totals, axis: axisLabels(now) }
}
```

- [x] Step 4: Replace `src/lib/proof.test.ts` with:

```ts
import { describe, expect, test } from "vitest"
import type { GhRelease, GhRuns, ShippedItem } from "../data/types"
import { assertShippedKnown, axisLabels, buildShipped, laneTicks, loadProof, stripScheme, summarize } from "./proof"

const rel = (tag: string, date: string | null, downloads: number[] = [], draft = false): GhRelease =>
  ({ tag_name: tag, published_at: date ? `${date}T00:00:00Z` : null, draft, assets: downloads.map((d) => ({ download_count: d })) })
const runs = (conclusion: string | null, total = 1): GhRuns => ({ total_count: total, workflow_runs: total ? [{ conclusion }] : [] })
const now = new Date("2026-11-20T00:00:00Z")

describe("summarize", () => {
  test("skips drafts, sums downloads, keeps dates and the newest tag", () => {
    expect(summarize([rel("v9", "2026-12-01", [99], true), rel("v2", "2026-11-15", [10, 5]), rel("v1", "2026-10-01", [3])], runs("success")))
      .toEqual({ dates: ["2026-11-15", "2026-10-01"], downloads: 18, latestTag: "v2", ci: "success" })
  })
  test("reports no CI when there are no runs, failure for an unsuccessful run", () => {
    expect(summarize([], runs(null, 0)).ci).toBe("none")
    expect(summarize([], runs("failure")).ci).toBe("failure")
  })
})

test("laneTicks keeps only the last 12 months, on a 0 to 1 scale", () => {
  expect(laneTicks(["2026-11-20", "2025-11-20", "2024-01-01"], now)).toEqual([0, 1])
})

test("axisLabels gives 12 months ago, 6 months ago and the build month", () => {
  expect(axisLabels(now)).toEqual(["Nov 2025", "May 2026", "Nov 2026"])
})

test("stripScheme drops the scheme and a trailing slash", () => {
  expect(stripScheme("https://rizukirr.github.io/hyprsimple-web/")).toBe("rizukirr.github.io/hyprsimple-web")
  expect(stripScheme("https://muslimtify.org")).toBe("muslimtify.org")
})

test("loadProof uses the snapshot when GitHub fails", async () => {
  const failing = (async () => new Response("", { status: 403 })) as unknown as typeof fetch
  const out = await loadProof(["rizukirr/apic"], { "rizukirr/apic": { releases: [rel("v1.1.0", "2026-11-15", [7])], runs: runs("success") } }, failing)
  expect(out["rizukirr/apic"]).toEqual({ dates: ["2026-11-15"], downloads: 7, latestTag: "v1.1.0", ci: "success" })
})

test("assertShippedKnown throws for a repo that is not listed", () => {
  expect(() => assertShippedKnown(["rizukirr/apic", "rizukirr/gone"], ["apic"])).toThrow(/rizukirr\/gone/)
})

describe("buildShipped", () => {
  const items: ShippedItem[] = [
    { kind: "work", tab: "now", name: "App", side: "android", note: "work at SALT", text: "t",
      headline: { value: "from scratch", label: "built" }, details: [["built at", "SALT"], ["status", "live on Google Play"]], store: "https://play.google.com/x" },
    { kind: "oss", tab: "dl", name: "dl", repo: "rizukirr/dl", side: "systems", text: "t", getLabel: "$", get: "x" },
    { kind: "oss", tab: "lib", name: "lib", repo: "rizukirr/lib", side: "android", text: "t", getLabel: "gradle", get: 'impl("x:{tag}")' },
  ]
  const proofs = {
    "rizukirr/dl": { dates: ["2026-11-01", "2026-05-01"], downloads: 4598, latestTag: "v0.4.5", ci: "success" as const },
    "rizukirr/lib": { dates: ["2026-10-07"], downloads: 0, latestTag: "v3.0.0", ci: "none" as const },
  }
  const repos = [
    { name: "dl", url: "https://github.com/rizukirr/dl", homepage: "https://dl.org", stars: 20, forks: 1 },
    { name: "lib", url: "https://github.com/rizukirr/lib", homepage: "", stars: 16, forks: 2 },
  ]
  const out = buildShipped(items, proofs, repos, now)
  const [work, dl, lib] = out.tabs
  test("sums totals over open source tabs only", () => {
    expect(out.totals).toEqual({ downloads: 4598, stars: 36, forks: 3, releases: 3 })
  })
  test("work tabs keep their phrase, mark the status line ok and link to the store", () => {
    expect(work?.headline).toEqual({ value: "from scratch", label: "built" })
    expect(work?.stats.at(-1)).toEqual({ label: "status", value: "live on Google Play", tone: "ok" })
    expect(work?.store).toBe("https://play.google.com/x")
  })
  test("downloads lead when GitHub counts any, with the full stat list", () => {
    expect(dl?.headline).toEqual({ value: "4,598", label: "downloads" })
    expect(dl?.stats.map((s) => s.value)).toEqual(["★ 20", "⑂ 1", "2", "v0.4.5, 2026-11-01", "passing"])
    expect(dl?.links.map((l) => l.label)).toEqual(["site", "repo"])
  })
  test("stars lead when there are no downloads, and missing CI adds no tests line", () => {
    expect(lib?.headline).toEqual({ value: "16", label: "stars" })
    expect(lib?.stats.map((s) => s.label)).toEqual(["stars", "forks", "releases", "latest"])
    expect(lib?.links.map((l) => l.label)).toEqual(["repo"])
    expect(lib?.get?.text).toBe('impl("x:v3.0.0")')
  })
})
```

- [x] Step 5: Replace `src/lib/shipped.ts` with:

```ts
import fallback from "../data/proof.json"
import { shipped } from "../data/profile"
import type { ProofSnapshot, Repo, Shipped } from "../data/types"
import { assertShippedKnown, buildShipped, loadProof } from "./proof"

let cached: Promise<Shipped> | undefined

export function getShipped(repos: Repo[]): Promise<Shipped> {
  cached ??= (async () => {
    const paths = shipped.flatMap((s) => (s.kind === "oss" ? [s.repo] : []))
    assertShippedKnown(paths, repos.map((r) => r.name))
    const proofs = await loadProof(paths, fallback as ProofSnapshot, fetch, import.meta.env.GITHUB_TOKEN)
    return buildShipped(shipped, proofs, repos, new Date())
  })()
  return cached
}
```

- [x] Step 6: Write `src/lib/tabs.ts`:

```ts
export function nextIndex(key: string, current: number, count: number): number | null {
  if (count <= 0) return null
  if (key === "ArrowRight") return (current + 1) % count
  if (key === "ArrowLeft") return (current - 1 + count) % count
  if (key === "Home") return 0
  if (key === "End") return count - 1
  return null
}

export function digitIndex(key: string, count: number): number | null {
  const d = Number(key)
  return Number.isInteger(d) && d >= 1 && d <= count ? d - 1 : null
}
```

- [x] Step 7: Write `src/lib/tabs.test.ts`:

```ts
import { expect, test } from "vitest"
import { digitIndex, nextIndex } from "./tabs"

test("arrows wrap around both ends", () => {
  expect(nextIndex("ArrowRight", 7, 8)).toBe(0)
  expect(nextIndex("ArrowLeft", 0, 8)).toBe(7)
})
test("Home and End jump to the ends, other keys do nothing", () => {
  expect(nextIndex("Home", 5, 8)).toBe(0)
  expect(nextIndex("End", 0, 8)).toBe(7)
  expect(nextIndex("Tab", 3, 8)).toBeNull()
})
test("digit keys pick a tab by its number", () => {
  expect(digitIndex("1", 8)).toBe(0)
  expect(digitIndex("8", 8)).toBe(7)
  expect(digitIndex("9", 8)).toBeNull()
  expect(digitIndex("0", 8)).toBeNull()
  expect(digitIndex("x", 8)).toBeNull()
})
```

- [x] Step 8: Write `src/scripts/tabs.ts`:

```ts
import { isTyping } from "../lib/keys"
import { digitIndex, nextIndex } from "../lib/tabs"

export function initTabs(): void {
  const root = document.querySelector<HTMLElement>("[data-tabs]")
  const list = root?.querySelector<HTMLElement>("[data-tablist]")
  const foot = root?.querySelector<HTMLElement>("[data-foot]")
  if (!root || !list || !foot) return
  const tabs = [...list.querySelectorAll<HTMLButtonElement>('[role="tab"]')]
  const panels = [...root.querySelectorAll<HTMLElement>("[data-panel]")]
  const pos = foot.querySelector<HTMLElement>("[data-pos]")
  let current = 0

  const show = (i: number, focus = false) => {
    current = i
    tabs.forEach((t, j) => { t.setAttribute("aria-selected", String(j === i)); t.tabIndex = j === i ? 0 : -1 })
    panels.forEach((p, j) => { p.hidden = j !== i })
    if (pos) pos.textContent = `${i + 1} of ${tabs.length}`
    const t = tabs[i]
    if (t) list.scrollTo({ left: t.offsetLeft - list.clientWidth / 2 + t.clientWidth / 2 })
    if (focus) t?.focus()
  }

  list.hidden = false
  foot.hidden = false
  tabs.forEach((t, i) => t.addEventListener("click", () => show(i)))
  list.addEventListener("keydown", (e) => {
    const k = nextIndex(e.key, current, tabs.length)
    if (k !== null) { e.preventDefault(); show(k, true) }
  })
  foot.querySelector("[data-prev]")?.addEventListener("click", () => show(nextIndex("ArrowLeft", current, tabs.length) ?? 0))
  foot.querySelector("[data-next]")?.addEventListener("click", () => show(nextIndex("ArrowRight", current, tabs.length) ?? 0))
  document.addEventListener("keydown", (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || isTyping(document.activeElement)) return
    const d = digitIndex(e.key, tabs.length)
    if (d !== null) { show(d); root.scrollIntoView({ block: "nearest" }) }
  })
  show(0)
}
```

- [x] Step 9: Replace `src/components/Shipped.astro` with:

```astro
---
import type { Shipped } from "../data/types"
interface Props { data: Shipped }
const { data } = Astro.props
const sideColor = { android: "var(--green)", systems: "var(--magenta)", ai: "var(--red)", linux: "var(--yellow)" } as const
const fmt = new Intl.NumberFormat("en-US")
const pct = (f: number) => `${(f * 100).toFixed(2)}%`
const n = data.tabs.length
---
<section class="wrap shipped" aria-labelledby="shipped-h" data-tabs>
  <div class="pane">
    <h2 id="shipped-h" class="pane-title">shipped</h2>
    <div class="totals">
      <p><b>{n}</b> projects shipped to real users</p>
      <p class="sums">
        <span><b>{fmt.format(data.totals.downloads)}</b> downloads</span>
        <span><b>{fmt.format(data.totals.stars)}</b> stars</span>
        <span><b>{fmt.format(data.totals.forks)}</b> forks</span>
        <span><b>{fmt.format(data.totals.releases)}</b> releases</span>
      </p>
    </div>
    <div class="tabbar" role="tablist" aria-label="Shipped projects" hidden data-tablist>
      {data.tabs.map((t, i) => (
        <button type="button" role="tab" id={`tab-${t.key}`} aria-controls={`panel-${t.key}`} aria-selected={i === 0 ? "true" : "false"} tabindex={i === 0 ? 0 : -1}>{i + 1}:{t.key}</button>
      ))}
    </div>
    {data.tabs.map((t) => (
      <article class="panel" id={`panel-${t.key}`} role="tabpanel" aria-labelledby={`tab-${t.key}`} data-panel>
        <h3 class="head"><span class="name">{t.name}</span><span style={`color:${sideColor[t.side]}`}>{t.side}</span>{t.note && <span class="dim">{t.note}</span>}</h3>
        <div class="stats">
          <p class="big">{t.headline.value}</p>
          <p class="dim label">{t.headline.label}</p>
          <dl>{t.stats.map((s) => (<><dt>{s.label}</dt><dd class={s.tone}>{s.value}</dd></>))}</dl>
        </div>
        <div class="main">
          <p class="text">{t.text}</p>
          {t.ticks && (
            <div class="history">
              <p class="dim small">releases, last 12 months</p>
              <div class="track" aria-hidden="true">{t.ticks.map((f) => (<span class="tick" style={`left:${pct(f)};background:${sideColor[t.side]}`} />))}</div>
              <p class="axis" aria-hidden="true">{data.axis.map((a) => <span>{a}</span>)}</p>
            </div>
          )}
          {t.links.length > 0 && <p class="links">{t.links.map((l) => (<span><span class="dim">{l.label}</span> <a href={l.href}>{l.text}</a></span>))}</p>}
          {t.get && <p class="get"><span class="dim">{t.get.label}</span> <code>{t.get.text}</code></p>}
          {t.store && <p class="get"><a href={t.store}>Get it on Google Play</a></p>}
        </div>
      </article>
    ))}
    <div class="foot" hidden data-foot>
      <button type="button" data-prev aria-label="Previous project">‹ prev</button>
      <span aria-live="polite" data-pos>1 of {n}</span>
      <span class="dim hint">arrows or 1-{n} to switch</span>
      <button type="button" data-next aria-label="Next project">next ›</button>
    </div>
  </div>
</section>
<script>
  import { initTabs } from "../scripts/tabs"
  initTabs()
</script>
<style>
  .shipped { padding-top: 8px; padding-bottom: 56px; }
  .totals { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 6px 24px; padding: 22px 24px 16px; }
  .totals b { color: var(--yellow); }
  .sums { display: flex; flex-wrap: wrap; gap: 4px 20px; font-size: 14px; color: var(--fg-muted); }
  .tabbar { display: flex; background: var(--sel); overflow-x: auto; scrollbar-width: none; }
  .tabbar[hidden], .foot[hidden], .panel[hidden] { display: none; }
  .tabbar button { font: inherit; font-size: 14px; background: transparent; color: var(--fg); border: 0; padding: 9px 14px; white-space: nowrap; cursor: pointer; }
  .tabbar button:hover { color: var(--bright); }
  .tabbar button[aria-selected="true"] { background: var(--blue); color: var(--bg); font-weight: 700; }
  .panel { display: grid; grid-template-columns: minmax(0, 1fr) 420px; grid-template-areas: "head stats" "main stats"; grid-template-rows: auto 1fr; border-top: 1px solid var(--line); }
  .head { grid-area: head; display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 16px; font-size: 34px; padding: 32px 32px 0; }
  .head .name { color: var(--blue); }
  .head span:not(.name) { font-size: 15px; font-weight: 400; }
  .main { grid-area: main; padding: 16px 32px 32px; display: flex; flex-direction: column; gap: 16px; min-width: 0; }
  .text { font-size: 17px; line-height: 1.6; }
  .small { font-size: 12px; }
  .history { display: flex; flex-direction: column; gap: 6px; max-width: 640px; }
  .track { position: relative; height: 18px; background: linear-gradient(var(--line), var(--line)) center / 100% 1px no-repeat; }
  .tick { position: absolute; top: 0; width: 2px; height: 18px; transform: translateX(-1px); }
  .axis { display: flex; justify-content: space-between; font-size: 11px; color: var(--dim); }
  .links { display: flex; flex-wrap: wrap; gap: 6px 24px; font-size: 15px; }
  .links a { overflow-wrap: anywhere; }
  .get { background: var(--bg-raised); padding: 10px 14px; font-size: 14px; overflow-x: auto; white-space: nowrap; }
  .get code { font-family: inherit; color: var(--fg); white-space: pre; }
  .stats { grid-area: stats; padding: 32px; border-left: 1px solid var(--line); }
  .big { font-size: 64px; line-height: 1.05; font-weight: 700; color: var(--yellow); overflow-wrap: break-word; }
  .label { font-size: 16px; margin-bottom: 20px; }
  dl { display: grid; grid-template-columns: 90px minmax(0, 1fr); gap: 8px 16px; margin: 0; font-size: 15px; }
  dt { color: var(--dim); }
  dd { margin: 0; }
  dd.ok { color: var(--green); }
  dd.bad { color: var(--red); }
  .foot { display: flex; justify-content: space-between; align-items: center; gap: 16px; padding: 10px 20px; border-top: 1px solid var(--line); font-size: 13px; }
  .foot button { font: inherit; font-size: 13px; background: transparent; color: var(--fg); border: 0; cursor: pointer; padding: 0; }
  @media (max-width: 1100px) {
    .panel { grid-template-columns: minmax(0, 1fr); grid-template-areas: "head" "stats" "main"; grid-template-rows: auto; }
    .stats { border-left: 0; padding-top: 16px; padding-bottom: 0; }
  }
  @media (max-width: 760px) {
    .totals, .head, .main, .stats, .foot { padding-left: 14px; padding-right: 14px; }
    .head { font-size: 24px; padding-top: 20px; }
    .big { font-size: 40px; }
    .hint { display: none; }
  }
  @media (hover: none) { .hint { display: none; } }
</style>
```

- [x] Step 10: In `src/pages/index.astro`, replace line 11 `import { getReleases } from "../lib/shipped"` with `import { getShipped } from "../lib/shipped"`, line 16 `const releases = await getReleases(repos)` with `const shipped = await getShipped(repos)`, and line 28 `  <Shipped data={releases} />` with `  <Shipped data={shipped} />`.
- [x] Step 11: In `src/components/HelpDialog.astro`, insert this line after line 12 (`    <dt>enter</dt><dd>open the selected project</dd>`):

```astro
    <dt>1 to 8</dt><dd>switch the shipped project</dd>
```

- [x] Step 12: Run `npm test`
- [x] Step 13: Run `npm run build`
- [x] Step 14: Run `grep -q "projects shipped to real users" dist/index.html`, `grep -q 'role="tablist"' dist/index.html` and `grep -o 'role="tabpanel"' dist/index.html | wc -l`
- [x] Step 15: Commit `src` with message `shipped section as tmux windows with numbers`

### Task 17: Three more shipped tabs and more top spacing → verify: `npm test` exits 0, `npm run build` exits 0, `grep -o 'role="tabpanel"' dist/index.html | wc -l` prints a number at least 11, `grep -q "1 to 9" dist/index.html` exits 0, and `grep -rqE "padding-top: ?56px" dist/_astro` exits 0

Added 2026-11-20 at the user's request: more space between the shipped section and the ticker above it, and droid-nvim, ccompose and vibekit added to the shipped tabs. Spec Goal 10 was updated to match. Install lines were read from each project's README. None of the three has a GitHub homepage, so they show a repo link only. Run before Task 9.

**Files:**
- Modify: `src/data/profile.ts:49-67`, `src/components/Shipped.astro:53`, `src/components/Shipped.astro:63`, `src/components/HelpDialog.astro:13`, `scripts/snapshot-repos.mjs:21`
- Regenerate: `src/data/proof.json`, `src/data/repos.json` (by `npm run snapshot`)

- [x] Step 1: In `src/data/profile.ts`, replace lines 49 to 67 (from `  { kind: "oss", tab: "audx",` through the closing `]` at the end of the file) with:

```ts
  { kind: "oss", tab: "audx", name: "audx-android", repo: "rizukirr/audx-android", side: "android",
    text: "An Android library that removes background noise from voice in real time, for calls and voice recording.",
    getLabel: "gradle", get: 'implementation("com.github.rizukirr.audx-android:audx:{tag}")' },
  { kind: "oss", tab: "droid", name: "droid-nvim", repo: "rizukirr/droid-nvim", side: "android",
    text: "Build, run and debug Android apps from Neovim, without leaving the editor.",
    getLabel: "lazy.nvim", get: '{ "rizukirr/droid-nvim" }' },
  { kind: "oss", tab: "muslimtify", name: "muslimtify", repo: "muslimtify-org/muslimtify", side: "systems",
    text: "A prayer-time notifier for Windows and Linux, with its own website and installers.",
    getLabel: "$", get: "winget install muslimtify    yay -S muslimtify" },
  { kind: "oss", tab: "apic", name: "apic", repo: "rizukirr/apic", side: "systems",
    text: "A tool for designing and reviewing API contracts inside a Git repo, as a command line tool and a desktop app.",
    getLabel: "$", get: "brew install rizukirr/tap/apic    winget install rizukirr.apic" },
  { kind: "oss", tab: "ccompose", name: "ccompose", repo: "rizukirr/ccompose", side: "systems",
    text: "A Jetpack Compose-like UI library in C, built on Clay with a raylib renderer.",
    getLabel: "cmake", get: "cmake -S . -B build && cmake --build build" },
  { kind: "oss", tab: "libterm", name: "libterm", repo: "rizukirr/libterm", side: "systems",
    text: "A cross-platform terminal UI library in C, compatible with termbox2, with native Windows support.",
    getLabel: "cmake", get: "find_package(Libterm)" },
  { kind: "oss", tab: "no-vibe", name: "no-vibe", repo: "rizukirr/no-vibe", side: "ai",
    text: "A plugin that turns an AI coding assistant into a tutor that teaches you instead of writing the code.",
    getLabel: "claude code", get: "/plugin install no-vibe@no-vibe" },
  { kind: "oss", tab: "vibekit", name: "vibekit", repo: "rizukirr/vibekit", side: "ai",
    text: "An evidence-based coding pipeline for AI agents: an approved design, an approved plan, then code and a verdict backed by real output.",
    getLabel: "claude code", get: "/plugin install vibekit@vibekit-marketplace" },
  { kind: "oss", tab: "hyprsimple", name: "hyprsimple", repo: "rizukirr/hyprsimple", side: "linux",
    text: "A minimal Arch Linux and Hyprland desktop setup, installed with one script.",
    getLabel: "$", get: "git clone https://github.com/rizukirr/hyprsimple && cd hyprsimple && ./install.sh" },
]
```

- [x] Step 2: In `src/components/Shipped.astro`, replace line 53 `      <span class="dim hint">arrows or 1-{n} to switch</span>` with `      <span class="dim hint">arrows or 1-{Math.min(n, 9)} to switch</span>`.
- [x] Step 3: In `src/components/Shipped.astro`, replace line 63 `  .shipped { padding-top: 8px; padding-bottom: 56px; }` with `  .shipped { padding-top: 56px; padding-bottom: 56px; }`.
- [x] Step 4: In `src/components/HelpDialog.astro`, replace line 13 `    <dt>1 to 8</dt><dd>switch the shipped project</dd>` with `    <dt>1 to 9</dt><dd>switch the shipped project</dd>`.
- [x] Step 5: In `scripts/snapshot-repos.mjs`, replace line 21 with:

```js
const SHIPPED = ["rizukirr/audx-android", "rizukirr/droid-nvim", "muslimtify-org/muslimtify", "rizukirr/apic", "rizukirr/ccompose", "rizukirr/libterm", "rizukirr/no-vibe", "rizukirr/vibekit", "rizukirr/hyprsimple"]
```

- [x] Step 6: Run `npm run snapshot`
- [x] Step 7: Run `npm test`
- [x] Step 8: Run `npm run build`
- [x] Step 9: Run `grep -o 'role="tabpanel"' dist/index.html | wc -l`, `grep -q "1 to 9" dist/index.html` and `grep -rqE "padding-top: ?56px" dist/_astro`
- [x] Step 10: Commit `src scripts/snapshot-repos.mjs` with message `shipped: add droid-nvim, ccompose and vibekit, more top spacing`

### Task 18: npm download counts for no-vibe and vibekit → verify: `npm test` exits 0, `npm run build` exits 0, `src/data/npm.json` exists, and `grep -c "npm downloads" dist/index.html` prints a number at least 1

Added 2026-11-22 at the user's request. Observed on 2026-11-22: npm package `no-vibe` and `@rizukirr/vibekit` are both maintained by `rizukirr` with repository URLs pointing at the user's repos. The unscoped `vibekit` package belongs to someone else and must never be used. `GET https://api.npmjs.org/downloads/point/<start>:<end>/<package>` returned `{"downloads":…,"start":…,"end":…,"package":…}` for a 539-day range, so this task uses a 530-day window. Run before Task 9.

**Files:**
- Modify: `src/data/types.ts:35`, `src/data/profile.ts:69`, `src/data/profile.ts:72`, `src/lib/proof.ts:61`, `src/lib/proof.ts:76-77`, `src/lib/proof.ts:91`, `src/lib/shipped.ts` (whole file), `src/lib/proof.test.ts` (append), `scripts/snapshot-repos.mjs` (append after line 37)
- Create: `src/lib/npm.ts`, `src/lib/npm.test.ts`, `src/data/npm.json` (generated)

- [x] Step 1: In `src/data/types.ts`, replace line 35:

```ts
  | { kind: "oss"; tab: string; name: string; repo: string; side: Side; text: string; getLabel: string; get: string }
```

with:

```ts
  | { kind: "oss"; tab: string; name: string; repo: string; side: Side; text: string; getLabel: string; get: string; npm?: string }
```

- [x] Step 2: In `src/data/profile.ts`, replace line 69 `    getLabel: "claude code", get: "/plugin install no-vibe@no-vibe" },` with `    getLabel: "claude code", get: "/plugin install no-vibe@no-vibe", npm: "no-vibe" },` and line 72 `    getLabel: "claude code", get: "/plugin install vibekit@vibekit-marketplace" },` with `    getLabel: "claude code", get: "/plugin install vibekit@vibekit-marketplace", npm: "@rizukirr/vibekit" },`.

- [x] Step 3: Write `src/lib/npm.ts`:

```ts
const DAY = 86_400_000

// vibekit: one 530-day window (npm caps a range near 18 months), sum yearly windows once a package is older than that
export function npmRange(now: Date): string {
  const end = now.toISOString().slice(0, 10)
  const start = new Date(now.getTime() - 530 * DAY).toISOString().slice(0, 10)
  return `${start}:${end}`
}

export async function loadNpm(pkgs: string[], fallback: Record<string, number>, now: Date, fetchImpl: typeof fetch = fetch): Promise<Record<string, number>> {
  try {
    const entries = await Promise.all(pkgs.map(async (p) => {
      const res = await fetchImpl(`https://api.npmjs.org/downloads/point/${npmRange(now)}/${p}`)
      if (!res.ok) throw new Error(`npm ${res.status} for ${p}`)
      const body = (await res.json()) as { downloads?: unknown }
      if (typeof body.downloads !== "number") throw new Error(`npm returned no count for ${p}`)
      return [p, body.downloads] as const
    }))
    return Object.fromEntries(entries)
  } catch (err) {
    console.warn(`[npm] using npm.json fallback: ${(err as Error).message}`)
    return fallback
  }
}
```

- [x] Step 4: Write `src/lib/npm.test.ts`:

```ts
import { describe, expect, test } from "vitest"
import { loadNpm, npmRange } from "./npm"

const now = new Date("2026-11-22T00:00:00Z")

test("npmRange covers 530 days ending today", () => {
  expect(npmRange(now)).toBe("2025-06-10:2026-11-22")
})

describe("loadNpm", () => {
  test("returns counts keyed by package", async () => {
    const ok = (async (url: string) => new Response(JSON.stringify({ downloads: url.endsWith("/no-vibe") ? 1054 : 1633 }))) as unknown as typeof fetch
    expect(await loadNpm(["no-vibe", "@rizukirr/vibekit"], {}, now, ok)).toEqual({ "no-vibe": 1054, "@rizukirr/vibekit": 1633 })
  })
  test("uses the fallback on an HTTP error or a missing count", async () => {
    const bad = (async () => new Response("", { status: 503 })) as unknown as typeof fetch
    const empty = (async () => new Response(JSON.stringify({ error: "not found" }))) as unknown as typeof fetch
    expect(await loadNpm(["no-vibe"], { "no-vibe": 7 }, now, bad)).toEqual({ "no-vibe": 7 })
    expect(await loadNpm(["no-vibe"], { "no-vibe": 7 }, now, empty)).toEqual({ "no-vibe": 7 })
  })
})
```

- [x] Step 5: In `src/lib/proof.ts`, replace line 61:

```ts
export function buildShipped(items: ShippedItem[], proofs: Record<string, ProofRaw>, repos: Pick<Repo, "name" | "url" | "homepage" | "stars" | "forks">[], now: Date): Shipped {
```

with:

```ts
export function buildShipped(items: ShippedItem[], proofs: Record<string, ProofRaw>, repos: Pick<Repo, "name" | "url" | "homepage" | "stars" | "forks">[], now: Date, npmDownloads: Record<string, number> = {}): Shipped {
```

- [x] Step 6: In `src/lib/proof.ts`, replace lines 76 and 77:

```ts
    const releases = p?.dates.length ?? 0
    totals.downloads += downloads
```

with:

```ts
    const releases = p?.dates.length ?? 0
    const npmCount = it.npm ? npmDownloads[it.npm] ?? 0 : 0
    totals.downloads += downloads + npmCount
```

- [x] Step 7: In `src/lib/proof.ts`, replace the headline line (line 91 before Step 6, line 92 after it):

```ts
      headline: downloads > 0 ? { value: fmt.format(downloads), label: "downloads" } : { value: fmt.format(stars), label: "stars" },
```

with:

```ts
      headline: downloads > 0 ? { value: fmt.format(downloads), label: "downloads" }
        : npmCount > 0 ? { value: fmt.format(npmCount), label: "npm downloads" }
        : { value: fmt.format(stars), label: "stars" },
```

- [x] Step 8: Append to `src/lib/proof.test.ts`:

```ts

describe("buildShipped with npm counts", () => {
  const items: ShippedItem[] = [{ kind: "oss", tab: "nv", name: "nv", repo: "rizukirr/nv", side: "ai", text: "t", getLabel: "$", get: "x", npm: "nv" }]
  const proofs = { "rizukirr/nv": { dates: ["2026-11-13"], downloads: 0, latestTag: "v4.1.0", ci: "success" as const } }
  const repos = [{ name: "nv", url: "https://github.com/rizukirr/nv", homepage: "", stars: 49, forks: 1 }]
  test("npm downloads lead when GitHub counts none, and join the total", () => {
    const out = buildShipped(items, proofs, repos, now, { nv: 1054 })
    expect(out.tabs[0]?.headline).toEqual({ value: "1,054", label: "npm downloads" })
    expect(out.totals.downloads).toBe(1054)
  })
  test("without an npm count the tab falls back to stars", () => {
    expect(buildShipped(items, proofs, repos, now, {}).tabs[0]?.headline).toEqual({ value: "49", label: "stars" })
  })
})
```

- [x] Step 9: Replace `src/lib/shipped.ts` with:

```ts
import fallback from "../data/proof.json"
import npmFallback from "../data/npm.json"
import { shipped } from "../data/profile"
import type { ProofSnapshot, Repo, Shipped } from "../data/types"
import { loadNpm } from "./npm"
import { assertShippedKnown, buildShipped, loadProof } from "./proof"

let cached: Promise<Shipped> | undefined

export function getShipped(repos: Repo[]): Promise<Shipped> {
  cached ??= (async () => {
    const now = new Date()
    const paths = shipped.flatMap((s) => (s.kind === "oss" ? [s.repo] : []))
    const pkgs = shipped.flatMap((s) => (s.kind === "oss" && s.npm ? [s.npm] : []))
    assertShippedKnown(paths, repos.map((r) => r.name))
    const [proofs, npm] = await Promise.all([
      loadProof(paths, fallback as ProofSnapshot, fetch, import.meta.env.GITHUB_TOKEN),
      loadNpm(pkgs, npmFallback as Record<string, number>, now),
    ])
    return buildShipped(shipped, proofs, repos, now, npm)
  })()
  return cached
}
```

- [x] Step 10: Append to the end of `scripts/snapshot-repos.mjs` (after line 37):

```js

// vibekit: package names repeat the npm fields of `shipped` in src/data/profile.ts, keep both in sync
const NPM = ["no-vibe", "@rizukirr/vibekit"]
const now = new Date()
const range = `${new Date(now.getTime() - 530 * 86_400_000).toISOString().slice(0, 10)}:${now.toISOString().slice(0, 10)}`
const npm = {}
for (const p of NPM) {
  const res = await fetch(`https://api.npmjs.org/downloads/point/${range}/${p}`)
  if (!res.ok) throw new Error(`npm ${res.status} for ${p}`)
  const body = await res.json()
  if (typeof body.downloads !== "number") throw new Error(`npm returned no count for ${p}`)
  npm[p] = body.downloads
}
writeFileSync("src/data/npm.json", JSON.stringify(npm, null, 2) + "\n")
console.log(`wrote npm counts for ${Object.keys(npm).length} packages to src/data/npm.json`)
```

- [x] Step 11: Run `npm run snapshot`
- [x] Step 12: Run `npm test`
- [x] Step 13: Run `npm run build`
- [x] Step 14: Run `grep -c "npm downloads" dist/index.html`
- [x] Step 15: Commit `src scripts/snapshot-repos.mjs` with message `shipped: npm download counts for no-vibe and vibekit`

### Task 19: Lighten the dim colour for WCAG AA contrast → verify: `npm run build` exits 0, `grep -rliF "5c6589" src` prints no file, and `grep -rliF "828CB4" dist` lists at least 1 file

Added 2026-11-22. Task 9's Lighthouse run (2026-11-20) scored accessibility 97 on `/` and 96 on `/notes/`, and every failing node used `#5C6589`, measured at 3.35:1 on `#0B0F19`, 3.22:1 on `#0F1422` and 2.70:1 on `#1E2437`. `#828CB4` measures 5.80:1, 5.56:1 and 4.67:1 on those backgrounds, all above WCAG AA's 4.5:1. The user approved the change. `grep` found the old value in exactly the two lines below. Run before Task 9.

**Files:**
- Modify: `src/styles/tokens.css:10`, `src/styles/ghostty-shiki.json:6`

- [x] Step 1: In `src/styles/tokens.css`, replace line 10 `  --dim: #5C6589;` with `  --dim: #828CB4;`.
- [x] Step 2: In `src/styles/ghostty-shiki.json`, replace line 6:

```json
    { "scope": ["comment", "punctuation.definition.comment"], "settings": { "foreground": "#5C6589" } },
```

with:

```json
    { "scope": ["comment", "punctuation.definition.comment"], "settings": { "foreground": "#828CB4" } },
```

- [x] Step 3: Run `npm run build`
- [x] Step 4: Run `grep -rliF "5c6589" src` and `grep -rliF "828CB4" dist`
- [x] Step 5: Commit `src/styles/tokens.css src/styles/ghostty-shiki.json` with message `lighten dim colour to pass WCAG AA contrast`

### Task 20: JitPack count for audx-android and a weekly data refresh workflow → verify: `npm test` exits 0, `npm run build` exits 0, `grep -c "downloads last month" dist/index.html` prints at least 1, `jq -e '.["com.github.rizukirr/audx-android"] > 0' src/data/jitpack.json` exits 0, `test ! -e .github/workflows/weekly-rebuild.yml` exits 0, and `python3 -c "import yaml,sys; yaml.safe_load(open(sys.argv[1]))" .github/workflows/weekly-refresh.yml` exits 0

Added 2026-11-22 at the user's request. Observed on 2026-11-22: `GET https://jitpack.io/api/downloads/com.github.rizukirr/audx-android` returned `{"week":115,"month":704}`. An unknown repo returns `{"week":0,"month":0}` with status 200. The per-artifact path `com.github.rizukirr.audx-android/audx` returned zeros, so the repo-level path is the one to use. `actions/checkout` and `actions/setup-node` both have a `v7` tag. The user's GitHub noreply address is `230007457+rizukirr@users.noreply.github.com`. Run before Task 9.

**Files:**
- Rename: `src/lib/npm.ts` to `src/lib/counts.ts` (whole file replaced), `src/lib/npm.test.ts` to `src/lib/counts.test.ts`
- Modify: `src/data/types.ts:35`, `src/data/profile.ts:51`, `src/lib/proof.ts:61`, `src/lib/proof.ts:77`, `src/lib/proof.ts:93`, `src/lib/proof.test.ts` (append), `src/lib/shipped.ts` (whole file), `src/lib/counts.test.ts:2` and append, `scripts/snapshot-repos.mjs` (append after line 52)
- Create: `src/data/jitpack.json` (generated), `.github/workflows/weekly-refresh.yml`
- Delete: `.github/workflows/weekly-rebuild.yml`

- [ ] Step 1: In `src/data/types.ts`, replace line 35:

```ts
  | { kind: "oss"; tab: string; name: string; repo: string; side: Side; text: string; getLabel: string; get: string; npm?: string }
```

with:

```ts
  | { kind: "oss"; tab: string; name: string; repo: string; side: Side; text: string; getLabel: string; get: string; npm?: string; jitpack?: string }
```

- [ ] Step 2: In `src/data/profile.ts`, replace line 51:

```ts
    getLabel: "gradle", get: 'implementation("com.github.rizukirr.audx-android:audx:{tag}")' },
```

with:

```ts
    getLabel: "gradle", get: 'implementation("com.github.rizukirr.audx-android:audx:{tag}")', jitpack: "com.github.rizukirr/audx-android" },
```

- [ ] Step 3: Run `git mv src/lib/npm.ts src/lib/counts.ts && git mv src/lib/npm.test.ts src/lib/counts.test.ts`, then replace the whole of `src/lib/counts.ts` with:

```ts
const DAY = 86_400_000

// vibekit: one 530-day window (npm caps a range near 18 months), sum yearly windows once a package is older than that
export function npmRange(now: Date): string {
  const end = now.toISOString().slice(0, 10)
  const start = new Date(now.getTime() - 530 * DAY).toISOString().slice(0, 10)
  return `${start}:${end}`
}

async function loadCounts(source: string, keys: string[], url: (key: string) => string, field: string, fallback: Record<string, number>, fetchImpl: typeof fetch): Promise<Record<string, number>> {
  try {
    const entries = await Promise.all(keys.map(async (k) => {
      const res = await fetchImpl(url(k))
      if (!res.ok) throw new Error(`${source} ${res.status} for ${k}`)
      const n = ((await res.json()) as Record<string, unknown>)[field]
      if (typeof n !== "number") throw new Error(`${source} returned no count for ${k}`)
      return [k, n] as const
    }))
    return Object.fromEntries(entries)
  } catch (err) {
    console.warn(`[${source}] using ${source}.json fallback: ${(err as Error).message}`)
    return fallback
  }
}

export function loadNpm(pkgs: string[], fallback: Record<string, number>, now: Date, fetchImpl: typeof fetch = fetch): Promise<Record<string, number>> {
  return loadCounts("npm", pkgs, (p) => `https://api.npmjs.org/downloads/point/${npmRange(now)}/${p}`, "downloads", fallback, fetchImpl)
}

// JitPack only reports the last week and month, so this returns the month
export function loadJitpack(repos: string[], fallback: Record<string, number>, fetchImpl: typeof fetch = fetch): Promise<Record<string, number>> {
  return loadCounts("jitpack", repos, (r) => `https://jitpack.io/api/downloads/${r}`, "month", fallback, fetchImpl)
}
```

- [ ] Step 4: In `src/lib/counts.test.ts`, replace line 2 `import { loadNpm, npmRange } from "./npm"` with `import { loadJitpack, loadNpm, npmRange } from "./counts"`, then append:

```ts

describe("loadJitpack", () => {
  test("returns the last month's count", async () => {
    const ok = (async () => new Response(JSON.stringify({ week: 115, month: 704 }))) as unknown as typeof fetch
    expect(await loadJitpack(["com.github.rizukirr/audx-android"], {}, ok)).toEqual({ "com.github.rizukirr/audx-android": 704 })
  })
  test("uses the fallback on an HTTP error", async () => {
    const bad = (async () => new Response("", { status: 503 })) as unknown as typeof fetch
    expect(await loadJitpack(["x"], { x: 9 }, bad)).toEqual({ x: 9 })
  })
})
```

- [ ] Step 5: In `src/lib/proof.ts`, replace line 61:

```ts
export function buildShipped(items: ShippedItem[], proofs: Record<string, ProofRaw>, repos: Pick<Repo, "name" | "url" | "homepage" | "stars" | "forks">[], now: Date, npmDownloads: Record<string, number> = {}): Shipped {
```

with:

```ts
export function buildShipped(items: ShippedItem[], proofs: Record<string, ProofRaw>, repos: Pick<Repo, "name" | "url" | "homepage" | "stars" | "forks">[], now: Date, npmDownloads: Record<string, number> = {}, jitpackMonth: Record<string, number> = {}): Shipped {
```

- [ ] Step 6: In `src/lib/proof.ts`, replace line 77:

```ts
    const npmCount = it.npm ? npmDownloads[it.npm] ?? 0 : 0
```

with:

```ts
    const npmCount = it.npm ? npmDownloads[it.npm] ?? 0 : 0
    // a monthly count, so it stays out of the all-time downloads total
    const monthCount = it.jitpack ? jitpackMonth[it.jitpack] ?? 0 : 0
```

- [ ] Step 7: In `src/lib/proof.ts`, replace the npm headline line (line 93 before Step 6, line 95 after it):

```ts
        : npmCount > 0 ? { value: fmt.format(npmCount), label: "npm downloads" }
```

with:

```ts
        : npmCount > 0 ? { value: fmt.format(npmCount), label: "npm downloads" }
        : monthCount > 0 ? { value: fmt.format(monthCount), label: "downloads last month" }
```

- [ ] Step 8: Append to `src/lib/proof.test.ts`:

```ts

describe("buildShipped with JitPack counts", () => {
  const items: ShippedItem[] = [{ kind: "oss", tab: "ax", name: "ax", repo: "rizukirr/ax", side: "android", text: "t", getLabel: "$", get: "x", jitpack: "com.github.rizukirr/ax" }]
  const proofs = { "rizukirr/ax": { dates: ["2026-10-07"], downloads: 0, latestTag: "v3.0.0", ci: "none" as const } }
  const repos = [{ name: "ax", url: "https://github.com/rizukirr/ax", homepage: "", stars: 16, forks: 2 }]
  test("last month's count leads but stays out of the all-time total", () => {
    const out = buildShipped(items, proofs, repos, now, {}, { "com.github.rizukirr/ax": 704 })
    expect(out.tabs[0]?.headline).toEqual({ value: "704", label: "downloads last month" })
    expect(out.totals.downloads).toBe(0)
  })
})
```

- [ ] Step 9: Replace `src/lib/shipped.ts` with:

```ts
import fallback from "../data/proof.json"
import jitpackFallback from "../data/jitpack.json"
import npmFallback from "../data/npm.json"
import { shipped } from "../data/profile"
import type { ProofSnapshot, Repo, Shipped } from "../data/types"
import { loadJitpack, loadNpm } from "./counts"
import { assertShippedKnown, buildShipped, loadProof } from "./proof"

let cached: Promise<Shipped> | undefined

export function getShipped(repos: Repo[]): Promise<Shipped> {
  cached ??= (async () => {
    const now = new Date()
    const paths = shipped.flatMap((s) => (s.kind === "oss" ? [s.repo] : []))
    const pkgs = shipped.flatMap((s) => (s.kind === "oss" && s.npm ? [s.npm] : []))
    const jitpacks = shipped.flatMap((s) => (s.kind === "oss" && s.jitpack ? [s.jitpack] : []))
    assertShippedKnown(paths, repos.map((r) => r.name))
    const [proofs, npm, jitpack] = await Promise.all([
      loadProof(paths, fallback as ProofSnapshot, fetch, import.meta.env.GITHUB_TOKEN),
      loadNpm(pkgs, npmFallback as Record<string, number>, now),
      loadJitpack(jitpacks, jitpackFallback as Record<string, number>),
    ])
    return buildShipped(shipped, proofs, repos, now, npm, jitpack)
  })()
  return cached
}
```

- [ ] Step 10: Append to the end of `scripts/snapshot-repos.mjs` (after line 52):

```js

// vibekit: repo paths repeat the jitpack fields of `shipped` in src/data/profile.ts, keep both in sync
const JITPACK = ["com.github.rizukirr/audx-android"]
const jitpack = {}
for (const r of JITPACK) {
  const res = await fetch(`https://jitpack.io/api/downloads/${r}`)
  if (!res.ok) throw new Error(`jitpack ${res.status} for ${r}`)
  const body = await res.json()
  if (typeof body.month !== "number") throw new Error(`jitpack returned no count for ${r}`)
  jitpack[r] = body.month
}
writeFileSync("src/data/jitpack.json", JSON.stringify(jitpack, null, 2) + "\n")
console.log(`wrote JitPack counts for ${Object.keys(jitpack).length} repos to src/data/jitpack.json`)
```

- [ ] Step 11: Run `git rm -q .github/workflows/weekly-rebuild.yml`, then write `.github/workflows/weekly-refresh.yml`:

```yaml
name: weekly data refresh
on:
  schedule:
    - cron: "0 0 * * 1"
  workflow_dispatch:
permissions:
  contents: write
jobs:
  refresh:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
        with:
          ref: main
      - uses: actions/setup-node@v7
        with:
          node-version: 24
          cache: npm
      - run: npm ci
      - run: npm run snapshot
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
      # Vercel Hobby only deploys private-repo commits it can match to the owner, so commit as the owner's noreply identity
      - name: Commit changed data
        run: |
          git add src/data
          if git diff --cached --quiet; then echo "no data changes"; exit 0; fi
          git config user.name "rizuki"
          git config user.email "230007457+rizukirr@users.noreply.github.com"
          git commit -m "data: weekly snapshot"
          git push origin HEAD:main
```

- [ ] Step 12: Run `GITHUB_TOKEN="$(gh auth token)" npm run snapshot`
- [ ] Step 13: Run `npm test`
- [ ] Step 14: Run `npm run build`
- [ ] Step 15: Run `grep -c "downloads last month" dist/index.html` and `jq -e '.["com.github.rizukirr/audx-android"] > 0' src/data/jitpack.json`
- [ ] Step 16: Run `test ! -e .github/workflows/weekly-rebuild.yml` and `python3 -c "import yaml,sys; yaml.safe_load(open(sys.argv[1]))" .github/workflows/weekly-refresh.yml`
- [ ] Step 17: Commit `src scripts/snapshot-repos.mjs .github/workflows` with message `shipped: JitPack count for audx-android, weekly data refresh workflow`
