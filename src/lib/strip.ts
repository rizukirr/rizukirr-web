export function panelIndex(scrollLeft: number, panelWidth: number, count: number): number {
  if (count <= 0 || panelWidth <= 0) return 0
  return Math.min(count - 1, Math.max(0, Math.round(scrollLeft / panelWidth)))
}
