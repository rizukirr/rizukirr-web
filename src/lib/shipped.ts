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
