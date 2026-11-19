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
