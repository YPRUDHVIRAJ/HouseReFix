import { existsSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { resolve } from 'node:path'
import { loadEnv } from 'vite'

const rootDir = process.cwd()
const appDir = resolve(rootDir, 'HouseReFix app')
const appExpoCli = resolve(appDir, 'node_modules', 'expo', 'bin', 'cli')

for (const [key, value] of Object.entries(loadEnv('production', rootDir, 'EXPO_PUBLIC_'))) {
  if (process.env[key] === undefined) process.env[key] = value
}

function runNpm(args) {
  const npmExecPath = process.env.npm_execpath
  if (!npmExecPath) throw new Error('Build the customer app through the website npm build script.')

  const result = spawnSync(process.execPath, [npmExecPath, ...args], {
    cwd: appDir,
    stdio: 'inherit',
  })

  if (result.error) throw result.error
  if (result.status !== 0) process.exit(result.status ?? 1)
}

if (!existsSync(appExpoCli)) runNpm(['ci'])
runNpm(['run', 'build:web'])
