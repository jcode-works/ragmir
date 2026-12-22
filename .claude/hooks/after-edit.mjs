#!/usr/bin/env node
// PostToolUse hook for Edit and Write. Refreshes the exact copies of a canonical file, then formats
// the edited file with the repository's own tools: Biome for TypeScript, scripts, and JSON, and
// Ruff for Python once `uv sync` has created python/.venv. Problems Biome cannot fix are reported
// back to Claude with exit code 2.
import { spawnSync } from "node:child_process"
import { copyFileSync, existsSync } from "node:fs"
import { createRequire } from "node:module"
import path from "node:path"
import { CANONICAL_COPIES } from "./copies.mjs"
import { editedFile } from "./hook-input.mjs"

const edited = editedFile()
if (!edited || !existsSync(edited.absolute)) {
  process.exit(0)
}
const { root, absolute, relative } = edited

for (const copy of CANONICAL_COPIES.get(relative) ?? []) {
  copyFileSync(absolute, path.join(root, copy))
}

if (/\.(?:[cm]?js|tsx?|json|jsonc)$/u.test(relative)) {
  const biome = resolveFromRoot("@biomejs/biome/bin/biome")
  if (biome) {
    const result = spawnSync(
      process.execPath,
      [
        biome,
        "check",
        "--write",
        "--colors=off",
        "--no-errors-on-unmatched",
        "--files-ignore-unknown=true",
        absolute,
      ],
      { cwd: root, encoding: "utf8" },
    )
    if (result.status !== 0) {
      const output = `${result.stdout}${result.stderr}`.trim().split("\n").slice(0, 40).join("\n")
      process.stderr.write(`Biome reported problems in ${relative}:\n${output}\n`)
      process.exit(2)
    }
  }
} else if (relative.startsWith("python/") && relative.endsWith(".py")) {
  const ruff = path.join(
    root,
    "python",
    ".venv",
    process.platform === "win32" ? "Scripts/ruff.exe" : "bin/ruff",
  )
  if (existsSync(ruff)) {
    const pythonRoot = path.join(root, "python")
    spawnSync(ruff, ["check", "--fix", "--quiet", absolute], { cwd: pythonRoot })
    spawnSync(ruff, ["format", "--quiet", absolute], { cwd: pythonRoot })
  }
}

process.exit(0)

function resolveFromRoot(specifier) {
  try {
    return createRequire(path.join(root, "package.json")).resolve(specifier)
  } catch {
    return null
  }
}
