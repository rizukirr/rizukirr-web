import { progressLabel } from "../lib/progress"

export function initPost(totalLines: number): void {
  const pager = document.getElementById("pager-progress")
  const links = [...document.querySelectorAll<HTMLAnchorElement>("[data-toc]")]
  const contents = document.querySelector<HTMLDetailsElement>("details.contents")
  if (contents && window.matchMedia("(max-width: 1100px)").matches) contents.open = false
  const update = () => {
    if (pager) pager.textContent = `${pager.dataset.file} ${progressLabel(window.scrollY, window.innerHeight, document.documentElement.scrollHeight, totalLines)}`
  }
  window.addEventListener("scroll", update, { passive: true })
  update()
  const observer = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue
      for (const a of links) a.setAttribute("aria-current", String(a.dataset.toc === e.target.id))
    }
  }, { rootMargin: "0px 0px -70% 0px" })
  for (const a of links) {
    const target = document.getElementById(a.dataset.toc ?? "")
    if (target) observer.observe(target)
  }
}
