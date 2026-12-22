import { mkdir, writeFile } from "node:fs/promises"
import path from "node:path"

/** Saves the report, prints it with its path, and fails the run when the report did not pass. */
export async function writeReport(resultPath, report) {
  await mkdir(path.dirname(resultPath), { recursive: true })
  await writeFile(resultPath, `${JSON.stringify(report, null, 2)}\n`)
  process.stdout.write(`${JSON.stringify({ resultPath, ...report }, null, 2)}\n`)
  if (!report.passed) {
    process.exitCode = 1
  }
}
