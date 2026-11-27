import { actionFor, isTyping, type Page } from "../lib/keys"

export function initKeys(page: Page, email: string, github: string): void {
  const help = document.getElementById("help") as HTMLDialogElement | null
  document.addEventListener("keydown", (e) => {
    if (e.defaultPrevented) return
    const action = actionFor(e.key, { typing: isTyping(document.activeElement), page, modifier: e.ctrlKey || e.metaKey || e.altKey })
    if (!action) return
    e.preventDefault()
    if (action === "email") window.location.href = `mailto:${email}`
    else if (action === "github") window.location.href = github
    else if (action === "back") window.location.href = "/blog/"
    else if (action === "help" && help) { if (help.open) help.close(); else help.showModal() }
    else if (action === "next" || action === "prev") {
      // Sections land at the scroll padding. Next: the first one below that line. Prev: the last one above it.
      const pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0
      const tops = [...document.querySelectorAll<HTMLElement>("[data-section]")].map((el) => ({ el, top: el.getBoundingClientRect().top }))
      const to = action === "next" ? tops.find((t) => t.top > pad + 4) : tops.filter((t) => t.top < pad - 4).pop()
      to?.el.scrollIntoView({ block: "start" })
    }
    else if (action === "search") {
      const box = document.querySelector<HTMLInputElement>("#picker-q, #notes-q, #series-q")
      if (box) box.focus()
      else window.location.href = "/#projects"
    }
  })
}
