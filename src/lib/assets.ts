import { existsSync } from "node:fs"

export const REQUIRED_ASSETS = ["public/resume.pdf", "public/rizki.png", "public/rizki-terminal.png"]

export function assertAssets(root: string = process.cwd()): void {
  const missing = REQUIRED_ASSETS.filter((p) => !existsSync(`${root}/${p}`))
  if (missing.length > 0) throw new Error(`Missing required assets: ${missing.join(", ")}`)
}
