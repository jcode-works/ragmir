// Deterministic synthetic vectors and recall shared by the vector index benchmarks.

/** A unit vector drawn from a xorshift stream, the same for the same seed and stream. */
export function normalizedVector(dimension, seed, stream) {
  let state = (seed * 2_654_435_761 + stream * 1_013_904_223) >>> 0
  const vector = Array.from({ length: dimension }, () => {
    state ^= state << 13
    state ^= state >>> 17
    state ^= state << 5
    return ((state >>> 0) / 0xffffffff) * 2 - 1
  })
  const norm = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0)) || 1
  return vector.map((value) => value / norm)
}

/** A row's vector: its cluster centroid plus a small deterministic noise. */
export function vectorFor(row, dimension, centroids) {
  const centroid = centroids[row % centroids.length]
  const noise = normalizedVector(dimension, row + 1, 1)
  return centroid.map((value, index) => value + (noise[index] ?? 0) * 0.025)
}

/** The share of expected row ids found in the actual results, over every query. */
export function recallAt10(expected, actual) {
  let hits = 0
  let total = 0
  for (let index = 0; index < expected.length; index += 1) {
    const expectedRows = expected[index] ?? []
    const actualRows = new Set(actual[index] ?? [])
    hits += expectedRows.filter((id) => actualRows.has(id)).length
    total += expectedRows.length
  }
  return total === 0 ? 0 : hits / total
}
