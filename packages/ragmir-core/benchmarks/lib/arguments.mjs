// Command-line arguments of the benchmark scripts.

function toCamelCase(value) {
  return value.replace(/-([a-z])/gu, (_match, letter) => letter.toUpperCase())
}

/** Every --name takes the next value, or true when another option or nothing follows. */
export function parseArguments(values) {
  const parsed = {}
  for (let index = 0; index < values.length; index += 1) {
    const value = values[index]
    if (!value?.startsWith("--")) {
      continue
    }
    const key = toCamelCase(value.slice(2))
    const next = values[index + 1]
    if (next === undefined || next.startsWith("--")) {
      parsed[key] = true
    } else {
      parsed[key] = next
      index += 1
    }
  }
  return parsed
}

/**
 * Only the listed boolean flags and --name value pairs; anything else, or a name without its
 * value, throws.
 */
export function parseStrictArguments(values, booleanFlags = []) {
  const parsed = {}
  for (let index = 0; index < values.length; index += 1) {
    const value = values[index]
    if (value === "--") {
      continue
    }
    if (value?.startsWith("--") && booleanFlags.includes(value.slice(2))) {
      parsed[toCamelCase(value.slice(2))] = true
      continue
    }
    if (!value?.startsWith("--")) {
      throw new Error(`Unknown argument ${JSON.stringify(value)}.`)
    }
    const next = values[index + 1]
    if (!next || next.startsWith("--")) {
      throw new Error(`${value} requires a value.`)
    }
    parsed[toCamelCase(value.slice(2))] = next
    index += 1
  }
  return parsed
}
