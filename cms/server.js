import { createServer } from 'node:http'
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync, cpSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'
import { createCms } from './api.js'
import { renderPage } from './page.js'

const dist = resolve('dist')
const assetsDir = join(dist, 'assets')
const template = readFileSync(join(dist, 'index.html'), 'utf8')
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
  '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.woff2': 'font/woff2', '.txt': 'text/plain',
}

function servePage(req, res, publicDir) {
  const path = req.url.split('?')[0]
  if (!['GET', 'HEAD'].includes(req.method)) return res.writeHead(405).end()
  if (path === '/' || path === '/index.html') {
    const html = renderPage(template, publicDir)
    res.writeHead(200, { 'Content-Type': types['.html'], 'Cache-Control': 'no-store' })
    return res.end(html)
  }
  if (path === '/admin') return res.writeHead(302, { Location: '/admin/' }).end()
  const admin = path === '/admin/' || path === '/admin/index.html'
  const type = types[extname(path)]
  if (!admin && (!type || !/^\/assets\/(fonts\/)?[\w.-]+$/.test(path))) return res.writeHead(404).end()
  const file = join(dist, admin ? 'admin/index.html' : path)
  const info = statSync(file, { throwIfNoEntry: false })
  if (!info?.isFile()) return res.writeHead(404).end()
  if (admin) {
    res.setHeader('X-Frame-Options', 'DENY')
    res.setHeader('Content-Security-Policy', "frame-ancestors 'none'")
  }
  res.writeHead(200, {
    'Content-Type': admin ? types['.html'] : type, 'Content-Length': info.size,
    'Cache-Control': admin ? 'no-store' : 'public, max-age=3600',
  })
  createReadStream(file).on('error', () => res.destroy()).pipe(res)
}

export function createSite({ publicDir = 'public', password } = {}) {
  // Seed a new persistent volume once. Never reset a populated CMS on deploy.
  if (!existsSync(join(publicDir, 'content.json'))) {
    mkdirSync(publicDir, { recursive: true })
    if (existsSync(join(dist, 'uploads'))) {
      cpSync(join(dist, 'uploads'), join(publicDir, 'uploads'), { recursive: true, force: false })
    }
    cpSync(join(dist, 'content.json'), join(publicDir, 'content.json'), { force: false })
  }
  const cms = createCms({ publicDir, assetsDir, password })
  return createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    try {
      await cms(req, res, () => servePage(req, res, publicDir))
    } catch (error) {
      console.error(error)
      if (!res.headersSent) res.writeHead(500)
      res.end('Could not load the site.')
    }
  })
}
