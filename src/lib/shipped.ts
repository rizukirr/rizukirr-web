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
