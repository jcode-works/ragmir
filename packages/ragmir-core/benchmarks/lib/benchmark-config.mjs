import path from "node:path"
import { DEFAULT_CONFIG } from "../../dist/defaults.js"

/** The default configuration rooted in a benchmark's temporary project. */
export function benchmarkConfig(root) {
  return {
    ...DEFAULT_CONFIG,
    projectRoot: root,
    rawDir: path.join(root, DEFAULT_CONFIG.rawDir),
    storageDir: path.join(root, DEFAULT_CONFIG.storageDir),
    sourcesFile: path.join(root, DEFAULT_CONFIG.sourcesFile),
    embeddingModelPath: path.join(root, DEFAULT_CONFIG.embeddingModelPath),
    sources: [...DEFAULT_CONFIG.sources],
    includeExtensions: [...DEFAULT_CONFIG.includeExtensions],
    pdfOcrCommand: [...DEFAULT_CONFIG.pdfOcrCommand],
    imageOcrCommand: [...DEFAULT_CONFIG.imageOcrCommand],
    legacyWordCommand: [...DEFAULT_CONFIG.legacyWordCommand],
  }
}
