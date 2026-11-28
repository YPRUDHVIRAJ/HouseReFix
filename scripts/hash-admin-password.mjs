import { randomBytes, scryptSync } from 'node:crypto'
import { stdin, stdout } from 'node:process'

function readHidden(prompt) {
  return new Promise((resolve, reject) => {
    if (!stdin.isTTY || typeof stdin.setRawMode !== 'function') {
      reject(new Error('Run this command in an interactive terminal.'))
      return
    }

    stdout.write(prompt)
    stdin.setRawMode(true)
    stdin.setEncoding('utf8')
    stdin.resume()

    let value = ''
    function finish(error) {
      stdin.setRawMode(false)
      stdin.pause()
      stdin.removeListener('data', onData)
      stdout.write('\n')
      if (error) reject(error)
      else resolve(value)
    }
    function onData(key) {
      if (key === '\u0003') return finish(new Error('Password setup cancelled.'))
      if (key === '\r' || key === '\n') return finish()
      if (key === '\u007f' || key === '\b') {
        value = value.slice(0, -1)
        return
      }
      if (key >= ' ' && key !== '\u007f') value += key
    }

    stdin.on('data', onData)
  })
}

try {
  const password = await readHidden('New admin password (minimum 12 characters): ')
  const confirmation = await readHidden('Confirm admin password: ')
  if (password.length < 12) throw new Error('Choose a password with at least 12 characters.')
  if (password !== confirmation) throw new Error('The passwords do not match.')

  const salt = randomBytes(16)
  const hash = scryptSync(password, salt, 64)
  console.log(`ADMIN_PASSWORD_HASH=scrypt:${salt.toString('base64url')}:${hash.toString('base64url')}`)
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Unable to create the password hash.')
  process.exitCode = 1
}
