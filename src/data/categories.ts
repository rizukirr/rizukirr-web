import type { Category } from "./types"

export const categories: Record<string, Exclude<Category, "other">> = {
  "droid-nvim": "mobile", "audx-android": "mobile", "audx-kmp": "mobile",
  "libmuslim-android": "mobile", "jdart": "mobile", "libmuslim-dart": "mobile", "libmuslim-kt": "mobile",
  "numc": "systems", "numc-example": "systems", "libterm": "systems", "ccompose": "systems",
  "libenv": "systems", "arena": "systems", "libjson": "systems", "asm_x86_64": "systems",
  "wterm": "systems", "libmuslim": "systems", "libmuslim-rs": "systems", "ht": "systems",
  "CUDASAI": "ai", "Freyja": "ai", "ctorch": "ai", "audx-realtime": "ai", "no-vibe": "ai", "vibekit": "ai",
  "apic": "dev tools", "homebrew-tap": "dev tools", "mmcli-dl": "dev tools", "dlcount": "dev tools", "io.github.rizukirr.apic": "dev tools",
  "hyprsimple": "linux", "hyprsimple-pomodoro": "linux", "nvim": "linux",
  "audenoise-arch": "linux", "makewin-usb": "linux", "qqemu": "linux",
  "muslimtify": "muslimtify", "muslimtify-hyprsimple": "muslimtify", "muslimtify-omarchy": "muslimtify",
}
