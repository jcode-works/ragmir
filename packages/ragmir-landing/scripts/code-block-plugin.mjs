// Sätteri HAST plugin for every long-form page: it frames each code block at build time, with an
// empty slot after the code where ArticleCodeCopy renders the copy button once the page runs. Were
// the frame added then, the browser would paint the moved code a second time, and a page that opens
// on code would count as slow to show its main content (Largest Contentful Paint).
export function codeBlockPlugin() {
  return () => ({
    name: "ragmir-code-block",
    element: {
      filter: ["pre"],
      visit(node, context) {
        context.wrapNode(node, {
          type: "element",
          tagName: "div",
          properties: { dataCodeBlock: "" },
          children: [
            {
              type: "element",
              tagName: "div",
              properties: { className: ["code-copy-slot"] },
              children: [],
            },
          ],
        })
      },
    },
  })
}
