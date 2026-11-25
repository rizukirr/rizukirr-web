import type { Repo, ShippedItem, Tab } from "../data/types"

export type PickerRepo = Repo & { shipped?: Tab }

// Attaches each open-source showcase tab to its repo and lists those repos first, in showcase order.
// Work items (apps that are not repos) are left out: the intro links to them.
export function withShipped(repos: Repo[], items: ShippedItem[], tabs: Tab[]): PickerRepo[] {
  const byName = new Map<string, Tab>()
  items.forEach((it, i) => { if (it.kind === "oss" && tabs[i]) byName.set(it.repo.split("/")[1]!, tabs[i]!) })
  const order = [...byName.keys()]
  const rank = (r: Repo) => { const i = order.indexOf(r.name); return i === -1 ? order.length : i }
  return repos
    .map((r): PickerRepo => (byName.has(r.name) ? { ...r, shipped: byName.get(r.name) } : r))
    .sort((a, b) => rank(a) - rank(b))
}

