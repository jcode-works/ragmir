import { readFileSync } from "node:fs"
import { satteri } from "@astrojs/markdown-satteri"
import { describe, expect, it } from "vitest"
import { codeBlockPlugin } from "../scripts/code-block-plugin.mjs"
import {
  CODE_BACKGROUND,
  contrast,
  MINIMUM_CONTRAST,
  readableCodeTransformer,
} from "../scripts/readable-code-transformer.mjs"
import { scrollRowsPlugin } from "../scripts/scroll-rows-plugin.mjs"

const SAMPLE = `\`\`\`bash
# A comment, the theme's dimmest colour
npx rgr search "password rotation" --top-k 3
\`\`\`

| Command | Result |
| --- | --- |
| \`rgr audit\` | A report |`

async function render(transformers: ReturnType<typeof readableCodeTransformer>[]) {
  const renderer = await satteri({
    hastPlugins: [codeBlockPlugin(), scrollRowsPlugin()],
  }).createRenderer({
    syntaxHighlight: "shiki",
    shikiConfig: { theme: "tokyo-night", themes: {}, langs: [], langAlias: {}, transformers },
  })
  const { code } = await renderer.render(SAMPLE, {})
  return code.trim()
}

function colors(html: string) {
  return [...html.matchAll(/<span style="color:(#[\da-f]{6})/giu)].map((match) => match[1] ?? "")
}

describe("code blocks", () => {
  it("should come framed, with an empty slot for the copy button after the code", async () => {
    expect(await render([])).toMatch(
      /^<div data-code-block=""><pre\b.*<\/pre><div class="code-copy-slot"><\/div><\/div>\n/su,
    )
  })

  it("should make tab stops of what scrolls sideways: the code itself and the table", async () => {
    const html = await render([])
    const stops = [...html.matchAll(/<(\w+)\b[^>]*\btabindex="0"[^>]*>/gu)].map(([tag, name]) => [
      name,
      tag.includes("data-scroll-row"),
    ])
    expect(stops).toEqual([
      ["code", true],
      ["table", true],
    ])
  })

  it("should measure contrast as WCAG does", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21)
    expect(contrast("#767676", "#ffffff")).toBeCloseTo(4.54, 2)
  })

  it("should lift the theme's dim colours to the minimum contrast and keep the others", async () => {
    const before = colors(await render([]))
    const after = colors(await render([readableCodeTransformer()]))

    expect(before.some((color) => contrast(color, CODE_BACKGROUND) < MINIMUM_CONTRAST)).toBe(true)
    expect(after.every((color) => contrast(color, CODE_BACKGROUND) >= MINIMUM_CONTRAST)).toBe(true)
    expect(after).toHaveLength(before.length)
    for (const [index, color] of before.entries()) {
      if (contrast(color, CODE_BACKGROUND) >= MINIMUM_CONTRAST) expect(after[index]).toBe(color)
    }
  })

  it("should measure against the grey that code blocks have", () => {
    const styles = readFileSync(new URL("./styles/global.css", import.meta.url), "utf8")
    expect(styles).toContain(`--card: ${CODE_BACKGROUND};`)
    expect(styles).toMatch(/\.prose-article pre \{[^}]*background-color: var\(--card\)/u)
  })
})
