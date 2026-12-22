import { expect } from "vitest"
import type { ParsedDocument } from "../types.js"

/** The labels of a parsed document's regions, in document order. */
export function sectionLabels(parsed: ParsedDocument): string[] {
  return (parsed.regions ?? []).map((region) => region.location.label ?? "")
}

/** The text of the section with this label; the test fails when it is missing. */
export function sectionText(parsed: ParsedDocument, label: string): string {
  const region = parsed.regions?.find((entry) => entry.location.label === label)
  if (!region) {
    throw new Error(`Missing section ${label}: ${sectionLabels(parsed).join(", ")}`)
  }
  expect(region.location.kind).toBe("section")
  return parsed.text.slice(region.charStart, region.charEnd)
}
