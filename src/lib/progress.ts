export function progressLabel(scrollTop: number, viewport: number, docHeight: number, totalLines: number): string {
  const n = Math.max(1, totalLines)
  const h = Math.max(1, docHeight)
  const top = Math.min(1, Math.max(0, scrollTop / h))
  const bottom = Math.min(1, Math.max(0, (scrollTop + viewport) / h))
  const first = Math.min(n, Math.floor(top * n) + 1)
  const last = Math.max(first, Math.min(n, Math.ceil(bottom * n)))
  return `lines ${first}-${last}/${n} ${Math.round(bottom * 100)}%`
}
