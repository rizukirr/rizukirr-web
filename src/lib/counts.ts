const DAY = 86_400_000

// vibekit: one 530-day window (npm caps a range near 18 months), sum yearly windows once a package is older than that
export function npmRange(now: Date): string {
  const end = now.toISOString().slice(0, 10)
  const start = new Date(now.getTime() - 530 * DAY).toISOString().slice(0, 10)
  return `${start}:${end}`
}

type Body = Record<string, unknown>
// crates.io refuses requests without a User-Agent.
const HEADERS = { "User-Agent": "portfolio-site-build" }

async function loadCounts(source: string, keys: string[], url: (key: string) => string, read: (body: Body) => unknown, fallback: Record<string, number>, fetchImpl: typeof fetch): Promise<Record<string, number>> {
  try {
    const entries = await Promise.all(keys.map(async (k) => {
      const res = await fetchImpl(url(k), { headers: HEADERS })
      if (!res.ok) throw new Error(`${source} ${res.status} for ${k}`)
      const n = read((await res.json()) as Body)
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
  return loadCounts("npm", pkgs, (p) => `https://api.npmjs.org/downloads/point/${npmRange(now)}/${p}`, (b) => b.downloads, fallback, fetchImpl)
}

// JitPack only reports the last week and month, so this returns the month
export function loadJitpack(repos: string[], fallback: Record<string, number>, fetchImpl: typeof fetch = fetch): Promise<Record<string, number>> {
  return loadCounts("jitpack", repos, (r) => `https://jitpack.io/api/downloads/${r}`, (b) => b.month, fallback, fetchImpl)
}

// All-time downloads of a crate.
export function loadCrates(crates: string[], fallback: Record<string, number>, fetchImpl: typeof fetch = fetch): Promise<Record<string, number>> {
  return loadCounts("crates", crates, (c) => `https://crates.io/api/v1/crates/${c}`, (b) => (b.crate as Body | undefined)?.downloads, fallback, fetchImpl)
}

// pub.dev only reports the last 30 days, so this is a monthly count like JitPack's.
export function loadPub(pkgs: string[], fallback: Record<string, number>, fetchImpl: typeof fetch = fetch): Promise<Record<string, number>> {
  return loadCounts("pub", pkgs, (p) => `https://pub.dev/api/packages/${p}/score`, (b) => b.downloadCount30Days, fallback, fetchImpl)
}

// vibekit: pypistats keeps 180 days of history, so this is all-time only while a package is younger than that; keep a running total in pypi.json if it matters later
export function loadPypi(pkgs: string[], fallback: Record<string, number>, fetchImpl: typeof fetch = fetch): Promise<Record<string, number>> {
  return loadCounts("pypi", pkgs, (p) => `https://pypistats.org/api/packages/${p}/overall?mirrors=false`, (b) => {
    const rows = b.data
    return Array.isArray(rows) ? rows.reduce((n: number, r: { downloads?: unknown }) => n + (typeof r.downloads === "number" ? r.downloads : 0), 0) : undefined
  }, fallback, fetchImpl)
}
