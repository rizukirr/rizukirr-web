import fallback from "../data/proof.json"
import jitpackFallback from "../data/jitpack.json"
import npmFallback from "../data/npm.json"
import cratesFallback from "../data/crates.json"
import pubFallback from "../data/pub.json"
import pypiFallback from "../data/pypi.json"
import { shipped } from "../data/profile"
import type { ProofSnapshot, Repo, Shipped } from "../data/types"
import { loadCrates, loadJitpack, loadNpm, loadPub, loadPypi } from "./counts"
import { assertShippedKnown, buildShipped, loadProof } from "./proof"

let cached: Promise<Shipped> | undefined

export function getShipped(repos: Repo[]): Promise<Shipped> {
  cached ??= (async () => {
    const now = new Date()
    const paths = shipped.flatMap((s) => (s.kind === "oss" ? [s.repo] : []))
    const pkgs = shipped.flatMap((s) => (s.kind === "oss" && s.npm ? [s.npm] : []))
    const jitpacks = shipped.flatMap((s) => (s.kind === "oss" && s.jitpack ? [s.jitpack] : []))
    const pick = (k: "crate" | "pub" | "pypi") => shipped.flatMap((s) => (s.kind === "oss" && s[k] ? [s[k]!].flat() : []))
    assertShippedKnown(paths, repos.map((r) => r.name))
    const [proofs, npm, jitpack, crates, pub, pypi] = await Promise.all([
      loadProof(paths, fallback as ProofSnapshot, fetch, import.meta.env.GITHUB_TOKEN),
      loadNpm(pkgs, npmFallback as Record<string, number>, now),
      loadJitpack(jitpacks, jitpackFallback as Record<string, number>),
      loadCrates(pick("crate"), cratesFallback as Record<string, number>),
      loadPub(pick("pub"), pubFallback as Record<string, number>),
      loadPypi(pick("pypi"), pypiFallback as Record<string, number>),
    ])
    return buildShipped(shipped, proofs, repos, now, npm, jitpack, crates, pub, pypi)
  })()
  return cached
}
