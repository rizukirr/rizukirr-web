export type Page = "home" | "notes" | "post"
export type Action = "resume" | "email" | "github" | "search" | "help" | "back"

export function actionFor(key: string, opts: { typing: boolean; page: Page; modifier: boolean }): Action | null {
  if (opts.typing || opts.modifier) return null
  switch (key) {
    case "r": return "resume"
    case "e": return "email"
    case "g": return "github"
    case "/": return "search"
    case "h": return "help"
    case "q": return opts.page === "post" ? "back" : null
    default: return null
  }
}

export function isTyping(el: Element | null): boolean {
  if (!el) return false
  const tag = el.tagName
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (el as HTMLElement).isContentEditable === true
}
