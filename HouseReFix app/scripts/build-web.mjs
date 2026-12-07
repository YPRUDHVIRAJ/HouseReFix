import { spawnSync } from 'node:child_process'
import { resolve } from 'node:path'

const cliPath = resolve('node_modules', 'expo', 'bin', 'cli')
const result = spawnSync(
  process.execPath,
  [cliPath, 'export', '--platform', 'web', '--output-dir', 'dist'],
  {
    stdio: 'inherit',
  },
)

if (result.error) throw result.error
if (result.status !== 0) process.exit(result.status ?? 1)
