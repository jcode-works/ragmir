import { mkdir, mkdtemp, writeFile } from "node:fs/promises"
import os from "node:os"
import path from "node:path"
import { ingest } from "../ingest.js"
import { initProject } from "../init.js"

/**
 * A temporary Ragmir project whose raw folder holds `files` (file name to text). Its root joins
 * `tempDirs`, which the calling test file removes after each test.
 */
export async function rawProject(
  tempDirs: string[],
  prefix: string,
  files: Record<string, string>,
): Promise<string> {
  const root = await mkdtemp(path.join(os.tmpdir(), prefix))
  tempDirs.push(root)
  await initProject(root)
  const rawDir = path.join(root, ".ragmir", "raw")
  await mkdir(rawDir, { recursive: true })
  for (const [name, text] of Object.entries(files)) {
    await writeFile(path.join(rawDir, name), text, "utf8")
  }
  return root
}

/** The same project, indexed once. */
export async function indexedProject(
  tempDirs: string[],
  prefix: string,
  files: Record<string, string>,
): Promise<string> {
  const root = await rawProject(tempDirs, prefix, files)
  await ingest({ cwd: root })
  return root
}
