// The file an Edit or Write hook call is about, read once from the hook's JSON input.
import { readFileSync } from "node:fs"
import path from "node:path"

/**
 * The project root and the edited file, absolute and relative to the root with forward slashes,
 * or null when the call names no file or a file outside the project.
 */
export function editedFile() {
  const input = JSON.parse(readFileSync(0, "utf8"))
  const filePath = input.tool_input?.file_path
  if (typeof filePath !== "string" || filePath.length === 0) {
    return null
  }
  const root = process.env.CLAUDE_PROJECT_DIR ?? input.cwd ?? process.cwd()
  const absolute = path.resolve(root, filePath)
  const relative = path.relative(root, absolute).split(path.sep).join("/")
  if (relative.startsWith("../") || path.isAbsolute(relative)) {
    return null
  }
  return { root, absolute, relative }
}
