import type * as React from "react"
import { useEffect, useState } from "react"
import { createPortal } from "react-dom"
import { CodeCopyButton } from "./command-copy"
import { CommandCopyToast } from "./command-copy-toast"

interface ArticleCodeCopyProps {
  /** The element whose code blocks get a copy button. */
  containerId: string
  copyLabel: string
  copiedMessage: string
  /** Said when the browser refuses the clipboard; `{shortcut}` becomes ⌘C or Ctrl+C. */
  failedMessage: string
}

interface CodeBlock {
  slot: HTMLElement
  code: string
}

/**
 * Gives each code block of an article the landing's copy button. The blocks come from Markdown,
 * already framed by scripts/code-block-plugin.mjs, so the island only fills the frames' empty
 * slots; without JavaScript the code stays readable and selectable.
 */
export function ArticleCodeCopy({
  containerId,
  copyLabel,
  copiedMessage,
  failedMessage,
}: ArticleCodeCopyProps): React.JSX.Element {
  const [blocks, setBlocks] = useState<CodeBlock[]>([])

  useEffect(() => {
    const frames = document.getElementById(containerId)?.querySelectorAll("[data-code-block]") ?? []
    setBlocks(
      [...frames].flatMap((frame) => {
        const slot = frame.querySelector<HTMLElement>(".code-copy-slot")
        const code = frame.querySelector("pre")?.textContent?.trimEnd()
        return slot && code ? [{ slot, code }] : []
      }),
    )
  }, [containerId])

  return (
    <>
      {blocks.map(({ slot, code }, index) =>
        createPortal(<CodeCopyButton code={code} copyLabel={copyLabel} />, slot, String(index)),
      )}
      <CommandCopyToast copiedMessage={copiedMessage} failedMessage={failedMessage} />
    </>
  )
}
