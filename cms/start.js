import { parseArgs } from 'node:util'
import { createSite } from './server.js'

const { values } = parseArgs({ options: {
  host: { type: 'string' }, port: { type: 'string' }, strictPort: { type: 'boolean' },
} })
const host = values.host || process.env.HOST || '127.0.0.1'
const port = Number(values.port || process.env.PORT || 4173)
createSite({ publicDir: process.env.CMS_DATA_DIR, password: process.env.CMS_PASSWORD }).listen(port, host, () => {
  console.log(`GO SCRAP listening at http://${host}:${port}/`)
  console.log(`Content editor at http://${host}:${port}/admin/`)
})
