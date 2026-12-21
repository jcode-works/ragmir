/** Apostrophe shapes that stand for the same mark: documents and questions rarely agree on one. */
const APOSTROPHE_VARIANTS = /[’ʼ՚＇‘´`]/gu

/**
 * Word-splitting elisions, as a group for one regular expression. Unicode word segmentation treats
 * an apostrophe as part of the word, so `l'établissement` never matches `établissement` and the
 * low-information list cannot reach `qu'est`. Each of these prefixes is a clitic that carries no
 * meaning on its own, unlike `aujourd'hui` or the English `don't` and `user's`, which stay whole.
 */
const ELISION_PREFIX = /\b(qu|jusqu|lorsqu|puisqu|quoiqu|presqu|entr|[ldjnstmc])'(?=[\p{L}\p{N}])/gu

export function normalizeForMatch(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(APOSTROPHE_VARIANTS, "'")
    .replace(ELISION_PREFIX, "$1 ")
}

const MIN_STEM_LENGTH = 5
const MAX_STEM_SUFFIX_LENGTH = 4
const wordSegmenters = new Map<string, Intl.Segmenter>()
const IDENTIFIER_WORD_PATTERN = /[\p{L}\p{N}]+/gu
const IDENTIFIER_PART_BOUNDARY = /\p{Ll}\p{Lu}|\p{Lu}\p{Lu}\p{Ll}|\p{L}\p{N}|\p{N}\p{L}/u

export function tokenize(text: string, locale = "und"): string[] {
  const normalized = normalizeForMatch(text)
  const tokens: string[] = []
  const segmenter = wordSegmenter(locale)

  for (const segment of segmenter.segment(normalized)) {
    if (!segment.isWordLike) {
      continue
    }
    const token = segment.segment
    if (token.length >= 2 || /[^\p{Script=Latin}\p{N}]/u.test(token)) {
      tokens.push(token)
    }
  }

  return tokens
}

/**
 * Whether two folded words are one stem with a short ending, such as `permission` and
 * `permissions`: equal, or the shorter word has at least five letters and starts the longer one,
 * which adds at most four.
 */
export function shareStem(left: string, right: string): boolean {
  if (left === right) {
    return true
  }
  const shorter = left.length <= right.length ? left : right
  const longer = shorter === left ? right : left
  return (
    shorter.length >= MIN_STEM_LENGTH &&
    longer.length - shorter.length <= MAX_STEM_SUFFIX_LENGTH &&
    longer.startsWith(shorter)
  )
}

/**
 * Whether a dotted word is an abbreviation of single letters, such as "e.g", "i.e", or "a.k.a",
 * rather than an identifier that a passage must contain.
 */
export function isDottedAbbreviation(word: string): boolean {
  return /^\p{L}(?:\.\p{L})+\.?$/u.test(word)
}

/** The prefix that every word sharing a stem with this word contains. */
export function stemPrefix(word: string): string {
  return word.length < MIN_STEM_LENGTH
    ? word
    : word.slice(0, Math.max(MIN_STEM_LENGTH, word.length - MAX_STEM_SUFFIX_LENGTH))
}

function wordSegmenter(locale: string): Intl.Segmenter {
  const cached = wordSegmenters.get(locale)
  if (cached) {
    return cached
  }
  const segmenter = new Intl.Segmenter(locale, { granularity: "word" })
  wordSegmenters.set(locale, segmenter)
  return segmenter
}

/**
 * Split camelCase, PascalCase, acronym, and letter-digit identifiers into lowercase parts, such as
 * `parseHTTPResponse` into `parse`, `http`, and `response`. Whole identifiers stay in the source text.
 */
export function identifierParts(text: string): string[] {
  const parts = new Set<string>()
  for (const match of text.matchAll(IDENTIFIER_WORD_PATTERN)) {
    const word = match[0]
    if (!IDENTIFIER_PART_BOUNDARY.test(word)) {
      continue
    }
    const wordParts = word
      .replace(/(\p{Ll})(\p{Lu})/gu, "$1 $2")
      .replace(/(\p{Lu}+)(\p{Lu}\p{Ll})/gu, "$1 $2")
      .replace(/(\p{L})(\p{N})/gu, "$1 $2")
      .replace(/(\p{N})(\p{L})/gu, "$1 $2")
      .split(" ")
      .filter((part) => part.length > 1)
    if (wordParts.length > 1) {
      for (const part of wordParts) {
        parts.add(part.toLowerCase())
      }
    }
  }
  return [...parts]
}
