// Shiki transformer for every code block. A theme picks its dimmest colours, comments first, for its
// own background: on the card grey some of them fall under the 4.5:1 contrast that WCAG 2.2 AA asks
// for. Those are mixed with white until they reach it, and every other colour stays as the theme
// has it.

/** The card grey that global.css (--card) gives every code block, whatever the theme. */
export const CODE_BACKGROUND = "#0f0f0f"
export const MINIMUM_CONTRAST = 4.5
const HEX_COLOR = /^#[\da-f]{6}$/iu

function channels(color) {
  return [1, 3, 5].map((start) => Number.parseInt(color.slice(start, start + 2), 16))
}

// Relative luminance and contrast ratio, as WCAG defines them.
function luminance(color) {
  const [red, green, blue] = channels(color).map((channel) => {
    const value = channel / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

export function contrast(first, second) {
  const [lighter, darker] = [luminance(first), luminance(second)].sort((a, b) => b - a)
  return (lighter + 0.05) / (darker + 0.05)
}

// The same colour when it reads well, else the darkest of its tints that does.
function readable(color) {
  let tint = color
  for (let share = 0.01; contrast(tint, CODE_BACKGROUND) < MINIMUM_CONTRAST; share += 0.01) {
    const mixed = channels(color).map((channel) => Math.round(channel + (255 - channel) * share))
    tint = `#${mixed.map((channel) => channel.toString(16).padStart(2, "0")).join("")}`
  }
  return tint
}

export function readableCodeTransformer() {
  const colors = new Map()
  return {
    name: "ragmir-readable-code",
    tokens(lines) {
      for (const token of lines.flat()) {
        if (!HEX_COLOR.test(token.color ?? "")) continue
        if (!colors.has(token.color)) colors.set(token.color, readable(token.color))
        token.color = colors.get(token.color)
      }
    },
  }
}
