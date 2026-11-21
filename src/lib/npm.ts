const DAY = 86_400_000

// vibekit: one 530-day window (npm caps a range near 18 months), sum yearly windows once a package is older than that
export function npmRange(now: Date): string {
  const end = now.toISOString().slice(0, 10)
  const start = new Date(now.getTime() - 530 * DAY).toISOString().slice(0, 10)
  return `${start}:${end}`
}

export async function loadNpm(pkgs: string[], fallback: Record<string, number>, now: Date, fetchImpl: typeof fetch = fetch): Promise<Record<string, number>> {
  try {
    const entries = await Promise.all(pkgs.map(async (p) => {
      const res = await fetchImpl(`https://api.npmjs.org/downloads/point/${npmRange(now)}/${p}`)
      if (!res.ok) throw new Error(`npm ${res.status} for ${p}`)
      const body = (await res.json()) as { downloads?: unknown }
      if (typeof body.downloads !== "number") throw new Error(`npm returned no count for ${p}`)
      return [p, body.downloads] as const
    }))
    return Object.fromEntries(entries)
  } catch (err) {
    console.warn(`[npm] using npm.json fallback: ${(err as Error).message}`)
    return fallback
  }
}
