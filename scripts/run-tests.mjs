#!/usr/bin/env node
// Run the unit tests with tsx. With no arguments, every *.test.ts under src/
// and resources/ is run (the same set CI runs). Explicit arguments are passed
// to the test runner (file paths, globs, or Node test-runner flags).
import { spawnSync } from 'node:child_process'
import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)

const TEST_ROOTS = ['src', 'resources']

function findTests(dir) {
  const files = []
  const entries = readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))
  for (const entry of entries) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) files.push(...findTests(path))
    else if (entry.isFile() && entry.name.endsWith('.test.ts')) files.push(path)
  }
  return files
}

const args = process.argv.slice(2)
const targets = args.length > 0 ? args : TEST_ROOTS.flatMap(findTests)
// Resolve tsx's CLI from the local install so the run matches CI's
// `npx --no-install tsx --test` without needing a shell on Windows.
const tsxCli = require.resolve('tsx/cli')
const result = spawnSync(process.execPath, [tsxCli, '--test', ...targets], { stdio: 'inherit' })
if (result.error) throw result.error
process.exit(result.status ?? 1)
