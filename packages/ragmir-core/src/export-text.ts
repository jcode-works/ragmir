// Text helpers shared by the HTTP archive and API client export parsers, so both bound bodies and
// labels the same way.

const MAX_BODY_CHARACTERS = 20_000
const MAX_LABEL_CHARACTERS = 120

/** Keeps a request or response body within the size one section may carry. */
export function bounded(text: string): string {
  return text.length > MAX_BODY_CHARACTERS
    ? `${text.slice(0, MAX_BODY_CHARACTERS)}\n[${text.length - MAX_BODY_CHARACTERS} more characters]`
    : text
}

/** Collapses a label to one line of at most 120 characters. */
export function truncate(label: string): string {
  const single = label.replace(/\s+/gu, " ").trim()
  return single.length > MAX_LABEL_CHARACTERS
    ? `${single.slice(0, MAX_LABEL_CHARACTERS - 1).trimEnd()}…`
    : single
}

/** Joins the values that are present, one per line. */
export function lines(...values: Array<string | false | null | undefined>): string {
  return values.filter((value): value is string => Boolean(value)).join("\n")
}
