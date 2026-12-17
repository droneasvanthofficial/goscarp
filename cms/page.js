import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { validateContent, withEvents } from './schema.js'

const escapeHtml = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;')

// Both static exports and the Node server deliver the page and its metadata
// from one snapshot. JSON must never be able to terminate the script element.
export function renderPage(html, publicDir) {
  const data = withEvents(JSON.parse(readFileSync(join(publicDir, 'content.json'), 'utf8')))
  const error = validateContent(data)
  if (error) throw new Error(error)
  const { meta, contact, hero } = data
  const json = JSON.stringify(data).replaceAll('<', '\\u003c')
  const phone = contact.pickup.replace(/[^+\d]/g, '')
  return html
    .replace(/<title>.*?<\/title>/s, () => `<title>${escapeHtml(meta.title)}</title>`)
    .replace(/<meta name="description"[^>]*>/, () =>
      `<meta name="description" content="${escapeHtml(meta.description)}" />`)
    .replace(/<noscript>.*?<\/noscript>/s, () => `<noscript>
      <h1>GO SCRAP</h1>
      <p>${escapeHtml(hero.subheading)} ${escapeHtml(hero.tagline)}</p>
      <p>Call <a href="tel:${phone}">${escapeHtml(contact.pickup)}</a> or
        <a href="${escapeHtml(contact.appUrl)}">${escapeHtml(contact.appLabel)}</a> to book.</p>
    </noscript>`)
    .replace(/<script id="site-content".*?<\/script>/s, () =>
      `<script id="site-content" type="application/json">${json}</script>`)
}
