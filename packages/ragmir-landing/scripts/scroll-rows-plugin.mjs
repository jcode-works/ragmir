// Sätteri HAST plugin for every long-form page: a code block or a table wider than the text scrolls
// sideways inside its card, so the element that scrolls is the tab stop, for readers who use a
// keyboard. Shiki makes one of the `pre`, which never scrolls here. Once the page runs,
// src/components/scroll-row-focus.ts removes the tab stop wherever nothing is hidden.
export function scrollRowsPlugin() {
  const markScrollRow = (node, context) => {
    context.setProperty(node, "dataScrollRow", "")
    context.setProperty(node, "tabindex", "0")
  }
  return () => ({
    name: "ragmir-scroll-rows",
    element: {
      filter: ["pre", "table"],
      visit(node, context) {
        if (node.tagName === "table") {
          markScrollRow(node, context)
          return
        }
        context.setProperty(node, "tabindex", null)
        for (const child of node.children) {
          if (child.tagName === "code") markScrollRow(child, context)
        }
      },
    },
  })
}
