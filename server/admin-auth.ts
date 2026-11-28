import { createHash, createHmac, scryptSync, timingSafeEqual } from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'

export type AdminRequest = IncomingMessage & { body?: unknown }
export type AdminHandler = (request: AdminRequest, response: ServerResponse) => void | Promise<void>

const SESSION_LIFETIME_SECONDS = 8 * 60 * 60
const SESSION_COOKIE = 'houserefix_admin_session'

export function sendJson(response: ServerResponse, status: number, body: Record<string, unknown>) {
  response.writeHead(status, {
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
  })
  response.end(JSON.stringify(body))
}

function cookieName() {
  return process.env.NODE_ENV === 'production' ? `__Host-${SESSION_COOKIE}` : SESSION_COOKIE
}

function setSessionCookie(response: ServerResponse, value: string, maxAge: number) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  response.setHeader('Set-Cookie', `${cookieName()}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure}`)
}

function readCookie(request: AdminRequest, name: string) {
  const cookieHeader = request.headers.cookie
  if (!cookieHeader) return ''
  for (const cookie of cookieHeader.split(';')) {
    const separator = cookie.indexOf('=')
    if (separator < 0) continue
    if (cookie.slice(0, separator).trim() === name) return cookie.slice(separator + 1).trim()
  }
  return ''
}

function safeEqual(left: string, right: string) {
  const leftHash = createHash('sha256').update(left).digest()
  const rightHash = createHash('sha256').update(right).digest()
  return timingSafeEqual(leftHash, rightHash)
}

function readPasswordHash(value: string) {
  const match = /^scrypt:([A-Za-z0-9_-]+):([A-Za-z0-9_-]+)$/.exec(value)
  if (!match) return null
  const salt = Buffer.from(match[1], 'base64url')
  const hash = Buffer.from(match[2], 'base64url')
  if (salt.length < 16 || hash.length !== 64) return null
  return { salt, hash }
}

function adminConfiguration() {
  const username = process.env.ADMIN_USERNAME
  const passwordHashValue = process.env.ADMIN_PASSWORD_HASH
  const sessionSecret = process.env.ADMIN_SESSION_SECRET
  if (!username || !passwordHashValue || !sessionSecret || sessionSecret.length < 32) return null
  const passwordHash = readPasswordHash(passwordHashValue)
  if (!passwordHash) return null
  return { username, passwordHash, sessionSecret }
}

function makeSession(username: string, secret: string) {
  const payload = Buffer.from(JSON.stringify({ username, expiresAt: Date.now() + SESSION_LIFETIME_SECONDS * 1000 })).toString('base64url')
  const signature = createHmac('sha256', secret).update(payload).digest('base64url')
  return `${payload}.${signature}`
}

function sessionUsername(request: AdminRequest, secret: string) {
  const token = readCookie(request, cookieName())
  const separator = token.lastIndexOf('.')
  if (separator < 1) return ''
  const payload = token.slice(0, separator)
  const receivedSignature = token.slice(separator + 1)
  const expectedSignature = createHmac('sha256', secret).update(payload).digest('base64url')
  if (!safeEqual(receivedSignature, expectedSignature)) return ''
  try {
    const session: unknown = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
    if (typeof session !== 'object' || session === null || !('username' in session) || !('expiresAt' in session)) return ''
    if (typeof session.username !== 'string' || typeof session.expiresAt !== 'number' || session.expiresAt <= Date.now()) return ''
    return session.username
  } catch {
    return ''
  }
}

export function hasSameOrigin(request: AdminRequest) {
  const origin = request.headers.origin
  const host = request.headers.host
  if (typeof origin !== 'string' || typeof host !== 'string') return false
  try {
    return new URL(origin).host.toLowerCase() === host.toLowerCase()
  } catch {
    return false
  }
}

export async function readRequestBody(request: AdminRequest) {
  if (request.body !== undefined) {
    if (typeof request.body === 'string') return JSON.parse(request.body)
    return request.body
  }
  const chunks: Buffer[] = []
  let length = 0
  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    length += buffer.length
    if (length > 8192) throw new Error('Request body is too large.')
    chunks.push(buffer)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

export function hasAdminSession(request: AdminRequest) {
  const config = adminConfiguration()
  return Boolean(config && sessionUsername(request, config.sessionSecret) === config.username)
}

export const handleAdminLogin: AdminHandler = async (request, response) => {
  if (request.method !== 'POST') return sendJson(response, 405, { error: 'Method not allowed.' })
  if (!hasSameOrigin(request)) return sendJson(response, 403, { error: 'Sign-in request was rejected.' })
  if (!request.headers['content-type']?.toLowerCase().startsWith('application/json')) {
    return sendJson(response, 415, { error: 'Expected a JSON sign-in request.' })
  }

  let body: unknown
  try {
    body = await readRequestBody(request)
  } catch {
    return sendJson(response, 400, { error: 'Invalid sign-in request.' })
  }
  if (typeof body !== 'object' || body === null || !('username' in body) || !('password' in body)) {
    return sendJson(response, 400, { error: 'Enter your username and password.' })
  }
  const { username, password } = body
  if (typeof username !== 'string' || typeof password !== 'string' || username.length > 100 || password.length > 256) {
    return sendJson(response, 400, { error: 'Enter a valid username and password.' })
  }

  const config = adminConfiguration()
  if (!config) {
    console.error('[admin-auth] Admin credentials or session secret are not configured correctly.')
    return sendJson(response, 503, { error: 'Admin sign-in is not configured yet.' })
  }
  const candidateHash = scryptSync(password, config.passwordHash.salt, config.passwordHash.hash.length)
  const passwordMatches = timingSafeEqual(candidateHash, config.passwordHash.hash)
  if (!safeEqual(username, config.username) || !passwordMatches) {
    return sendJson(response, 401, { error: 'Username or password is incorrect.' })
  }

  setSessionCookie(response, makeSession(config.username, config.sessionSecret), SESSION_LIFETIME_SECONDS)
  return sendJson(response, 200, { authenticated: true })
}

export const handleAdminSession: AdminHandler = (request, response) => {
  if (request.method !== 'GET') return sendJson(response, 405, { error: 'Method not allowed.' })
  const config = adminConfiguration()
  if (!config) return sendJson(response, 200, { authenticated: false })
  const username = sessionUsername(request, config.sessionSecret)
  return sendJson(response, 200, username === config.username ? { authenticated: true, username } : { authenticated: false })
}

export const handleAdminLogout: AdminHandler = (request, response) => {
  if (request.method !== 'POST') return sendJson(response, 405, { error: 'Method not allowed.' })
  if (!hasSameOrigin(request)) return sendJson(response, 403, { error: 'Sign-out request was rejected.' })
  setSessionCookie(response, '', 0)
  return sendJson(response, 200, { authenticated: false })
}
