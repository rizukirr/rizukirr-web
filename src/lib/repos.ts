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
