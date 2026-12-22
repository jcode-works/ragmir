import path from "node:path"
import type { SourceFile } from "../types.js"

/** A discovered source file as the parsers receive it, without real size or checksum. */
export function sourceFile(root: string, absolutePath: string): SourceFile {
  return {
    absolutePath,
    relativePath: path.relative(root, absolutePath),
    source: path.basename(absolutePath),
    extension: path.extname(absolutePath).toLowerCase(),
    bytes: 0,
    mtimeMs: 0,
    checksum: "test",
  }
}
