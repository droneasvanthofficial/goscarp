import { resolve } from 'node:path'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { createCms } from './cms/api.js'
import { renderPage } from './cms/page.js'

export default defineConfig(({ mode }) => {
  const publicDir = resolve('public')
  const { CMS_PASSWORD } = loadEnv(mode, process.cwd(), 'CMS_')
  return {
    base: './',
    plugins: [react(), {
      name: 'go-scrap-cms',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.url.split('?')[0] === '/admin') return res.writeHead(302, { Location: '/admin/' }).end()
          next()
        })
        server.middlewares.use(createCms({ publicDir, password: CMS_PASSWORD }))
      },
      transformIndexHtml(html) {
        return html.includes('id="site-content"') ? renderPage(html, publicDir) : html
      },
    }],
    server: {
      cors: false,
      headers: { 'X-Frame-Options': 'SAMEORIGIN' },
      watch: { ignored: ['**/public/content.json*', '**/public/uploads/**'] },
    },
    build: {
      rollupOptions: { input: [resolve('index.html'), resolve('admin/index.html')] },
    },
  }
})
