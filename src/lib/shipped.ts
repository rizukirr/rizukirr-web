import fallback from "../data/proof.json"
import savedCounts from "../data/downloads.json"
import { shipped } from "../data/profile"
import type { ProofSnapshot, Repo, Shipped } from "../data/types"
import { loadCounts, type Counts } from "./counts"
import { assertShippedKnown, buildShipped, loadProof } from "./proof"

let cached: Promise<Shipped> | undefined

export function getShipped(repos: Repo[]): Promise<Shipped> {
  cached ??= (async () => {
    const token = import.meta.env.GITHUB_TOKEN
    const paths = shipped.flatMap((s) => (s.kind === "oss" ? [s.repo] : []))
    assertShippedKnown(paths, repos.map((r) => r.name))
    const [proofs, counts] = await Promise.all([
      loadProof(paths, fallback as ProofSnapshot, fetch, token),
      loadCounts(shipped, savedCounts as Counts, { token }),
    ])
    return buildShipped(shipped, proofs, repos, new Date(), counts)
  })()
  return cached
}
