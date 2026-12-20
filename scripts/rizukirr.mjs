#!/usr/bin/env node
// rizukirr new post --title "Some title" [--tags systems, terminal, c] [--summary "..."] [--slug some-title] [--series folder-name]
import { existsSync, mkdirSync, readdirSync, realpathSync, writeFileSync } from "node:fs"
import { dirname, join, relative } from "node:path"
import { fileURLToPath } from "node:url"
import { parseTags } from "../src/lib/tags.ts"

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..")
const NOTES = join(ROOT, "src/content/notes")

const USAGE = `usage: rizukirr new post --title "Some title" [--tags systems, terminal, c] [--summary "One sentence."] [--slug some-title] [--series folder-name]

  --title     required
  --tags      optional, comma or space separated, brackets allowed: [systems, terminal, c]
              (zsh/bash: quote brackets, "[systems, c]", or leave them off)
  --summary   optional
  --slug      optional, defaults to the title in kebab case
  --series    optional, folder name: puts the note in src/content/notes/<series>/ as the next part (part: N)
              a new folder also gets init.md with the series name and description

Creates src/content/notes/[<series>/]NN-<slug>.md dated now (UTC ISO) with draft: true.
General posts and each series folder keep their own independent numbering.`

function fail(msg) {
  console.error(`error: ${msg}\n\n${USAGE}`)
  process.exit(1)
}

// Everything after a flag up to the next flag belongs to it, so `--tags [systems, terminal, c]`
// works even though the shell splits it into three words.
function parseFlags(args) {
  const flags = {}
  let key = null
  for (const a of args) {
    if (a.startsWith("--")) {
      const [k, v] = a.slice(2).split(/=(.*)/s)
      key = k
      flags[key] = v === undefined ? [] : [v]
    } else if (key) flags[key].push(a)
    else fail(`unexpected argument "${a}"`)
  }
  return Object.fromEntries(Object.entries(flags).map(([k, v]) => [k, v.join(" ").trim()]))
}

export function slugify(s) {
  return s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
}

export function nowIso(d = new Date()) {
  return d.toISOString().replace(/\.\d{3}Z$/, "Z")
}

// Next 1-based number for a folder: one past both the note count and the highest NN- prefix.
export function nextNumber(files) {
  const notes = files.filter((f) => f.endsWith(".md") && f !== "init.md")
  let maxPrefix = 0
  for (const f of notes) {
    const m = /^(\d+)-/.exec(f)
    if (m) maxPrefix = Math.max(maxPrefix, Number(m[1]))
  }
  return Math.max(notes.length, maxPrefix) + 1
}

export function numberedSlug(slug, num) {
  return /^\d+-/.test(slug) ? slug : `${String(num).padStart(2, "0")}-${slug}`
}

function main(argv) {
  const [cmd, kind, ...rest] = argv
  if (cmd === "-h" || cmd === "--help" || !cmd) { console.log(USAGE); process.exit(0) }
  // "new post" is the command; "new notes" and "new note" still work.
  if (cmd !== "new" || !["post", "notes", "note"].includes(kind)) fail(`unknown command "${[cmd, kind].filter(Boolean).join(" ")}"`)

  const flags = parseFlags(rest)
  if (flags.tag !== undefined) { flags.tags = [flags.tags, flags.tag].filter(Boolean).join(", "); delete flags.tag }
  const known = ["title", "tags", "summary", "slug", "series"]
  for (const k of Object.keys(flags)) if (!known.includes(k)) fail(`unknown flag --${k}`)
  if (!flags.title) fail("--title is required")

  const slug = slugify(flags.slug || flags.title)
  if (!slug) fail("could not make a file name from the title, pass --slug")
  const seriesDir = flags.series ? slugify(flags.series) : ""
  if (flags.series && !seriesDir) fail("could not make a folder name from --series")
  const dir = join(NOTES, seriesDir)
  const newSeries = Boolean(seriesDir) && !existsSync(dir)
  // General notes and each series folder keep their own independent numbering.
  const num = existsSync(dir) ? nextNumber(readdirSync(dir)) : 1
  const file = join(dir, `${numberedSlug(slug, num)}.md`)
  const part = seriesDir ? num : 0
  if (existsSync(file)) fail(`${relative(ROOT, file)} already exists`)

  // Commas or spaces separate tags: `systems, c`, `systems c` and `[systems,c]` are the same.
  const tags = flags.tags ? parseTags(flags.tags.replace(/^\[|\]$/g, "").split(/[\s,]+/)) : []
  // JSON strings are valid YAML double-quoted strings, so quotes and colons in titles are safe.
  const lines = [
    "---",
    `title: ${JSON.stringify(flags.title)}`,
    `date: ${nowIso()}`,
    `tag: [${tags.join(", ")}]`,
    `summary: ${JSON.stringify(flags.summary ?? "")}`,
    ...(part ? [`part: ${part}`] : []),
    "draft: true",
    "---",
    "",
    "Intro paragraph.",
    "",
    "## First section",
    "",
  ]
  mkdirSync(dir, { recursive: true })
  writeFileSync(file, lines.join("\n"))
  // A new series folder gets init.md: the series' name and description, edited by hand.
  if (newSeries) {
    const name = seriesDir.replace(/-+/g, " ").replace(/^./, (c) => c.toUpperCase())
    writeFileSync(join(dir, "init.md"), ["---", `name: ${JSON.stringify(name)}`, 'description: ""', "---", ""].join("\n"))
    console.log(`created ${relative(ROOT, join(dir, "init.md"))} (set the series name and description there)`)
  }
  console.log(`created ${relative(ROOT, file)}`)
  if (!tags.length || !flags.summary) console.log("add tags and a summary before setting draft: false")
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  main(process.argv.slice(2))
}
