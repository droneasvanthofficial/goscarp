import { createHash, randomUUID, timingSafeEqual } from 'node:crypto'
import { mkdir, readFile, rename, stat, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { imagePaths, validateContent, withEvents } from './schema.js'

const sessionSeconds = 8 * 60 * 60
const imageTypes = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp' }
const uploadPath = /^uploads\/[a-f0-9-]{36}\.(png|jpg|webp)$/
const digest = (value) => createHash('sha256').update(value).digest()

function fail(status, message) {
  throw Object.assign(new Error(message), { status })
}

function checkAccess(req, passwordRequired) {
  const { host, origin } = req.headers
  const isLocal =
    ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress) &&
    /^(localhost|127\.0\.0\.1|\[::1\])(:\d{1,5})?$/i.test(host) &&
    !Object.keys(req.headers).some((key) => /^(forwarded$|x-forwarded-|x-real-ip$)/.test(key))
  if (!passwordRequired && !isLocal) {
    fail(403, 'The editor is only available locally until a CMS password is configured.')
  }

  // Browsers omit Origin on same-origin GETs. Require it for all writes.
  const matchesOrigin = origin === 'https://' + host || (!req.socket.encrypted && origin === 'http://' + host)
  if (req.headers['x-cms-request'] !== '1' || ((req.method !== 'GET' || origin) && !matchesOrigin)) {
    fail(403, 'Open the editor on the same website and try again.')
  }
}

async function readBody(req, limit, message = 'Request body too large.') {
  const chunks = []
  let size = 0
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    size += chunk.length
    if (size > limit) {
      req.resume()
      fail(413, message)
    }
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}

async function readJson(req, limit) {
  if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'])) fail(415, 'Expected JSON.')
  const bytes = await readBody(req, limit)
  try {
    const parsed = JSON.parse(bytes)
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed
  } catch {
    // Use the same error for malformed JSON and invalid payload types.
  }
  fail(400, 'Invalid request body.')
}

async function upload(req, directory) {
  const bytes = await readBody(req, 5 * 1024 * 1024, 'Images can be up to 5 MB.')
  let ext
  if (bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) ext = 'png'
  if (bytes.subarray(0, 3).equals(Buffer.from('ffd8ff', 'hex'))) ext = 'jpg'
  if (bytes.toString('latin1', 0, 4) === 'RIFF' && bytes.toString('latin1', 8, 12) === 'WEBP') ext = 'webp'
  if (!ext || req.headers['content-type'] !== imageTypes[ext]) {
    fail(415, 'Choose a PNG, JPEG or WebP image.')
  }
  await mkdir(directory, { recursive: true })
  const file = randomUUID() + '.' + ext
  await writeFile(join(directory, file), bytes, { flag: 'wx' })
  return { path: 'uploads/' + file }
}

export function createCms({ publicDir, password, assetsDir = join(publicDir, 'assets') }) {
  const contentFile = join(publicDir, 'content.json')
  const uploads = join(publicDir, 'uploads')
  const passwordRequired = Boolean(password)
  const sessions = new Map()
  const failures = new Map()
  let publishing = Promise.resolve()

  async function login(req) {
    const input = await readJson(req, 4096)
    const ip = req.socket.remoteAddress
    const now = Date.now()
    for (const [key, entry] of failures) if (entry.until <= now) failures.delete(key)
    const attempts = failures.get(ip) || { count: 0, until: now + 60_000 }
    if (attempts.count >= 5) fail(429, 'Too many attempts. Try again in a minute.')
    if (typeof input.password !== 'string' || !timingSafeEqual(digest(input.password), digest(password))) {
      attempts.count++
      failures.set(ip, attempts)
      fail(401, 'Incorrect editor password.')
    }
    failures.delete(ip)
    for (const [id, expires] of sessions) if (expires <= now) sessions.delete(id)
    const id = randomUUID()
    sessions.set(id, now + sessionSeconds * 1000)
    return id
  }

  async function publish({ content, version }) {
    const error = validateContent(content)
    if (error) fail(422, error)
    for (const path of new Set(imagePaths(content))) {
      const [folder, name] = path.split('/')
      // The schema allows local image paths. Uploaded files must also match the public route.
      if (folder === 'uploads' && !uploadPath.test(path)) fail(422, 'Invalid upload path.')
      const file = join(folder === 'assets' ? assetsDir : uploads, name)
      const info = await stat(file).catch(() => null)
      if (!info?.isFile()) fail(422, 'Missing image. Choose another file for ' + path + '.')
    }
    if (digest(await readFile(contentFile)).toString('hex') !== version) {
      fail(409, 'Another edit was published. Reload the editor to see the latest version.')
    }
    const next = JSON.stringify(content, null, 2) + '\n'
    const temporary = contentFile + '.' + randomUUID() + '.tmp'
    try {
      await writeFile(temporary, next, { flag: 'wx' })
      await rename(temporary, contentFile)
    } catch (error) {
      await unlink(temporary).catch(() => {})
      throw error
    }
    return { content, version: digest(next).toString('hex') }
  }

  return async (req, res, next) => {
    const path = req.url.split('?')[0]
    const admin = path.startsWith('/api/cms/')
    if (!admin && path !== '/content.json' && !path.startsWith('/uploads/')) return next()
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    const json = (data) => res.end(JSON.stringify(data))

    try {
      if (!admin) {
        if (!['GET', 'HEAD'].includes(req.method)) fail(405, 'Method not allowed.')
        if (path === '/content.json') return res.end(await readFile(contentFile))
        const match = uploadPath.exec(path.slice(1))
        if (!match) fail(404, 'Image not found.')
        const bytes = await readFile(join(publicDir, match[0])).catch((error) => {
          if (error.code === 'ENOENT') fail(404, 'Image not found.')
          throw error
        })
        res.setHeader('Content-Type', imageTypes[match[1]])
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
        return res.end(bytes)
      }

      checkAccess(req, passwordRequired)
      const route = req.method + ' ' + path.slice('/api/cms/'.length)
      const session = req.headers.cookie?.match(/(?:^|;\s*)gs_cms=([^;]+)/)?.[1]
      const authenticated = !passwordRequired || sessions.get(session) > Date.now()
      if (route === 'GET session') return json({ authenticated, passwordRequired })
      if (route === 'POST login' || route === 'POST logout') {
        const id = passwordRequired && route === 'POST login' ? await login(req) : ''
        sessions.delete(session)
        const secure = req.headers.origin.startsWith('https://') ? '; Secure' : ''
        res.setHeader(
          'Set-Cookie',
          `gs_cms=${id}; Max-Age=${id ? sessionSeconds : 0}; Path=/api/cms; HttpOnly; SameSite=Strict${secure}`,
        )
        return json({ authenticated: !passwordRequired || Boolean(id), passwordRequired })
      }
      if (!authenticated) fail(401, 'Sign in to edit this website.')
      if (route === 'GET content') {
        const bytes = await readFile(contentFile)
        return json({ content: withEvents(JSON.parse(bytes)), version: digest(bytes).toString('hex') })
      }
      if (route === 'PUT content') {
        const input = await readJson(req, 512 * 1024)
        // Serialize the revision check and atomic replacement across simultaneous publishes.
        const pending = publishing.then(() => publish(input))
        publishing = pending.catch(() => {})
        return json(await pending)
      }
      if (route === 'POST upload') return json(await upload(req, uploads))
      fail(404, 'Editor endpoint not found.')
    } catch (error) {
      if (!error.status) console.error('CMS request failed', error)
      res.statusCode = error.status || 500
      return json({ error: error.status ? error.message : 'The server could not complete this request.' })
    }
  }
}
