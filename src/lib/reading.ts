export function readingMinutes(body: string, wordsPerMinute = 200): number {
  const words = body.split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.ceil(words / wordsPerMinute))
}
