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
  homepage?: string | null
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
  homepage: string
  category: Category
}

export type Side = "android" | "systems" | "ai" | "linux"

export type ShippedItem =
  | { kind: "work"; tab: string; name: string; side: Side; note: string; text: string; headline: { value: string; label: string }; details: [string, string][]; store: string }
  | { kind: "oss"; tab: string; name: string; repo: string; side: Side; text: string; getLabel: string; get: string; npm?: string; jitpack?: string; crate?: string | string[]; pub?: string; pypi?: string }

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
