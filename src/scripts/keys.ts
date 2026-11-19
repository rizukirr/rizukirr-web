import { actionFor, isTyping, type Page } from "../lib/keys"

export function initKeys(page: Page, email: string, github: string): void {
  const help = document.getElementById("help") as HTMLDialogElement | null
  document.addEventListener("keydown", (e) => {
    if (e.defaultPrevented) return
    const action = actionFor(e.key, { typing: isTyping(document.activeElement), page, modifier: e.ctrlKey || e.metaKey || e.altKey })
    if (!action) return
    e.preventDefault()
    if (action === "resume") window.location.href = "/resume.pdf"
    else if (action === "email") window.location.href = `mailto:${email}`
    else if (action === "github") window.location.href = github
    else if (action === "back") window.location.href = "/notes/"
    else if (action === "help" && help) { if (help.open) help.close(); else help.showModal() }
    else if (action === "search") {
      const box = document.querySelector<HTMLInputElement>("#picker-q, #notes-q")
      if (box) box.focus()
      else window.location.href = "/#projects"
    }
  })
}
