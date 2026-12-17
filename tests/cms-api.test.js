import assert from 'node:assert/strict'
import { once } from 'node:events'
import { copyFile, mkdir, mkdtemp, readFile, rm } from 'node:fs/promises'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { createCms } from '../cms/api.js'
import { imagePaths, validateContent } from '../cms/schema.js'

// Each test publishes to its own copy, even when run alongside the editor.
async function fixture(t, password) {
  const publicDir = await mkdtemp(join(tmpdir(), 'go-scrap-cms-'))
  const server = createServer()
  t.after(async () => {
    if (server.listening) await new Promise((resolve) => server.close(resolve))
    await rm(publicDir, { recursive: true, force: true })
  })
  const source = new URL('../public/', import.meta.url)
  await copyFile(new URL('content.json', source), join(publicDir, 'content.json'))
  const content = JSON.parse(await readFile(join(publicDir, 'content.json'), 'utf8'))
  assert.equal(validateContent(content), null)
  await mkdir(join(publicDir, 'assets'))
  await mkdir(join(publicDir, 'uploads'))
  for (const path of new Set(['assets/mark.png', ...imagePaths(content)])) {
    await copyFile(new URL(path, source), join(publicDir, path))
  }
  const middleware = createCms({ publicDir, password })
  server.on('request', (req, res) => middleware(req, res, () => res.writeHead(404).end()))
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const origin = `http://127.0.0.1:${server.address().port}`
  function request(endpoint, method = 'GET', body, headers) {
    return fetch(`${origin}/api/cms/${endpoint}`, {
      method,
      headers: { Origin: origin, 'X-CMS-Request': '1', 'Content-Type': 'application/json', ...headers },
      body: Buffer.isBuffer(body) ? body : JSON.stringify(body),
    })
  }
  const get = async (endpoint) => {
    const response = await request(endpoint)
    assert.equal(response.status, 200)
    return response.json()
  }
  return { request, get, origin, publicDir }
}

test('password protection covers editing and uploads while published content stays public', async (t) => {
  const password = 'test editor password'
  const { request, get, origin } = await fixture(t, password)
  assert.equal((await fetch(origin + '/content.json')).status, 200)
  const session = await get('session')
  assert.equal(session.passwordRequired, true)
  assert.equal(session.authenticated, false)
  assert.equal((await request('content')).status, 401)
  assert.equal((await request('content', 'PUT', {})).status, 401)
  assert.equal((await request('upload', 'POST', {})).status, 401)
  assert.equal((await request('login', 'POST', { password: 'incorrect' })).status, 401)

  const login = await request('login', 'POST', { password })
  assert.equal(login.status, 200)
  const cookie = login.headers.get('set-cookie')
  assert.match(cookie, /HttpOnly/i)
  const headers = { Cookie: cookie.split(';')[0] }
  assert.equal((await request('content', 'GET', undefined, headers)).status, 200)
  assert.equal((await request('logout', 'POST', undefined, headers)).status, 200)
  assert.equal((await request('content', 'GET', undefined, headers)).status, 401)
})

test('local editing requires the CMS header and rejects forwarded or cross-origin requests', async (t) => {
  const { request, get, origin } = await fixture(t)
  const session = await get('session')
  assert.equal(session.passwordRequired, false)
  assert.equal(session.authenticated, true)
  assert.equal((await fetch(origin + '/api/cms/session')).status, 403)
  const forwarded = await request('session', 'GET', undefined, { 'X-Forwarded-For': '192.0.2.1' })
  assert.equal(forwarded.status, 403)
  const edit = await get('content')
  edit.content.hero.location = 'New service area'
  const crossOrigin = await request('content', 'PUT', edit, { Origin: 'https://example.org' })
  assert.equal(crossOrigin.status, 403)
  assert.equal((await get('content')).version, edit.version)
})

test('publishing updates the public file and prevents an older tab from overwriting it', async (t) => {
  const { request, get, publicDir, origin } = await fixture(t)
  const edit = await get('content')
  edit.content.hero.location = edit.content.hero.location === 'New area' ? 'Other area' : 'New area'
  const published = await request('content', 'PUT', edit)
  assert.equal(published.status, 200)
  const result = await published.json()
  assert.notEqual(result.version, edit.version)
  assert.deepEqual(result.content, edit.content)
  edit.content.hero.location = 'Another revision'
  assert.equal((await request('content', 'PUT', edit)).status, 409)
  assert.deepEqual(await (await fetch(origin + '/content.json')).json(), result.content)
  assert.deepEqual(JSON.parse(await readFile(join(publicDir, 'content.json'), 'utf8')), result.content)
})

test('a disallowed link or missing image leaves the published content intact', async (t) => {
  const { request, get } = await fixture(t)
  const original = await get('content')
  const badLink = structuredClone(original)
  badLink.content.contact.appUrl = 'javascript:alert(1)'
  assert.equal((await request('content', 'PUT', badLink)).status, 422)
  const missingImage = structuredClone(original)
  missingImage.content.founder.image = 'assets/missing-image.webp'
  assert.equal((await request('content', 'PUT', missingImage)).status, 422)
  assert.deepEqual(await get('content'), original)
})

test('uploads accept real images, reject mismatched bytes and can be published', async (t) => {
  const { request, get, publicDir, origin } = await fixture(t)
  const png = await readFile(join(publicDir, 'assets', 'mark.png'))
  const upload = (body, type) => request('upload', 'POST', body, { 'Content-Type': type })
  assert.equal((await upload(png, 'image/jpeg')).status, 415)
  assert.equal((await upload(Buffer.from('<svg/>'), 'image/svg+xml')).status, 415)
  assert.equal((await upload(Buffer.alloc(5 * 1024 * 1024 + 1), 'image/png')).status, 413)
  const response = await upload(png, 'image/png')
  assert.equal(response.status, 200)
  const { path } = await response.json()
  assert.match(path, /^uploads\/[a-f0-9-]+\.png$/)
  const image = await fetch(origin + '/' + path)
  assert.match(image.headers.get('content-type'), /^image\/png/)
  assert.deepEqual(Buffer.from(await image.arrayBuffer()), png)
  const edit = await get('content')
  edit.content.founder.image = path
  assert.equal((await request('content', 'PUT', edit)).status, 200)
  const published = await fetch(origin + '/content.json')
  assert.equal((await published.json()).founder.image, path)
})
