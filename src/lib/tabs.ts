export function nextIndex(key: string, current: number, count: number): number | null {
  if (count <= 0) return null
  if (key === "ArrowRight") return (current + 1) % count
  if (key === "ArrowLeft") return (current - 1 + count) % count
  if (key === "Home") return 0
  if (key === "End") return count - 1
  return null
}

export function digitIndex(key: string, count: number): number | null {
  const d = Number(key)
  return Number.isInteger(d) && d >= 1 && d <= count ? d - 1 : null
}
