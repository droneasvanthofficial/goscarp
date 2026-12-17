import { once } from 'node:events'
import { mkdtemp, mkdir, rm } from 'node:fs/promises'
import { createSite } from '../cms/server.js'

export default async function serve() {
  await mkdir('.cache', { recursive: true })
  const dir = await mkdtemp('.cache/playwright-')
  const servers = []
  async function teardown() {
    await Promise.all(servers.map(server => new Promise(done => server.close(done))))
    await rm(dir, { recursive: true, force: true })
  }
  try {
    // Publishing tests have their own site so they cannot change the original
    // data or interfere with animation and navigation tests running in parallel.
    for (const port of [4173, 4174]) {
      const server = createSite({
        publicDir: dir + '/' + port,
        password: port === 4174 ? 'playwright-only' : undefined,
      })
      servers.push(server)
      server.listen(port, '127.0.0.1')
      await once(server, 'listening')
    }
    return teardown
  } catch (error) {
    await teardown()
    throw error
  }
}
