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
  site?: { href: string; text: string }
}
