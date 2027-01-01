/**
 * An element marked `data-scroll-row` scrolls sideways when it is wider than its place: a row of
 * cards on phones, a long line of code, or a wide table. It is a tab stop there, so the keyboard can
 * reach what it hides, and leaves the tab order where it hides nothing. The server renders
 * `tabindex="0"`, which keeps it reachable without JavaScript.
 */
const rows = new Set<HTMLElement>()
let resizes: ResizeObserver | undefined

function syncTabStop(row: HTMLElement): void {
  if (row.scrollWidth > row.clientWidth + 1) row.setAttribute("tabindex", "0")
  else row.removeAttribute("tabindex")
}

/** Runs on every `astro:page-load`; rows from a page the router has replaced are released. */
export function initScrollRows(): void {
  if (typeof ResizeObserver === "undefined") return
  resizes ??= new ResizeObserver((entries) => {
    for (const entry of entries) {
      if (entry.target instanceof HTMLElement) syncTabStop(entry.target)
    }
  })
  for (const row of rows) {
    if (row.isConnected) continue
    resizes.unobserve(row)
    rows.delete(row)
  }
  for (const row of document.querySelectorAll<HTMLElement>("[data-scroll-row]")) {
    if (rows.has(row)) continue
    rows.add(row)
    syncTabStop(row)
    resizes.observe(row)
  }
}
