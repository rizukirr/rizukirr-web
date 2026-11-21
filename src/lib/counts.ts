const DAY = 86_400_000

// vibekit: one 530-day window (npm caps a range near 18 months), sum yearly windows once a package is older than that
export function npmRange(now: Date): string {
  const end = now.toISOString().slice(0, 10)
  const start = new Date(now.getTime() - 530 * DAY).toISOString().slice(0, 10)
  return `${start}:${end}`
}

async function loadCounts(source: string, keys: string[], url: (key: string) => string, field: string, fallback: Record<string, number>, fetchImpl: typeof fetch): Promise<Record<string, number>> {
  try {
    const entries = await Promise.all(keys.map(async (k) => {
      const res = await fetchImpl(url(k))
      if (!res.ok) throw new Error(`${source} ${res.status} for ${k}`)
      const n = ((await res.json()) as Record<string, unknown>)[field]
      if (typeof n !== "number") throw new Error(`${source} returned no count for ${k}`)
      return [k, n] as const
    }))
    return Object.fromEntries(entries)
  } catch (err) {
    console.warn(`[${source}] using ${source}.json fallback: ${(err as Error).message}`)
    return fallback
  }
}

export function loadNpm(pkgs: string[], fallback: Record<string, number>, now: Date, fetchImpl: typeof fetch = fetch): Promise<Record<string, number>> {
  return loadCounts("npm", pkgs, (p) => `https://api.npmjs.org/downloads/point/${npmRange(now)}/${p}`, "downloads", fallback, fetchImpl)
}

// JitPack only reports the last week and month, so this returns the month
export function loadJitpack(repos: string[], fallback: Record<string, number>, fetchImpl: typeof fetch = fetch): Promise<Record<string, number>> {
  return loadCounts("jitpack", repos, (r) => `https://jitpack.io/api/downloads/${r}`, "month", fallback, fetchImpl)
}
