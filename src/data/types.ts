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
