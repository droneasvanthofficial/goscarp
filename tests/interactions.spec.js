import { test, expect } from '@playwright/test'

const button = (scope, name) => scope.getByRole('button', { name })

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
})

for (const [width, height, columns] of [
  [1280, 720, 4],
  [1440, 900, 4],
  [844, 390, 4],
  [768, 1024, 4],
  [390, 844, 2],
  [320, 568, 2],
]) {
  test('all eight materials fit in equal cards at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto('/#materials')
    const grid = page.getByRole('region', { name: 'Recyclable materials' })
    const cards = grid.getByRole('button')
    await expect(cards).toHaveCount(8)
    await page.evaluate(() => document.fonts.ready)
    await expect.poll(() => page.locator('#materials .eyebrow').evaluate((label) => {
      return label.getBoundingClientRect().top >= document.querySelector('#masthead').getBoundingClientRect().bottom
    })).toBe(true)
    await expect(grid).toBeInViewport({ ratio: 0.999 })
    const boxes = await cards.evaluateAll((nodes) => nodes.map((card) => {
      const { x, y, width, height } = card.getBoundingClientRect()
      return { x, y, width, height, clipped: card.scrollWidth > card.clientWidth || card.scrollHeight > card.clientHeight }
    }))
    expect(new Set(boxes.map((box) => box.x)).size).toBe(columns)
    expect(new Set(boxes.map((box) => box.y)).size).toBe(8 / columns)
    for (const box of boxes) {
      expect(Math.abs(box.width - boxes[0].width)).toBeLessThan(1)
      expect(Math.abs(box.height - boxes[0].height)).toBeLessThan(1)
      expect(box.x).toBeGreaterThanOrEqual(0)
      expect(box.x + box.width).toBeLessThanOrEqual(width)
      expect(box.clipped).toBe(false)
    }
    await cards.first().press('ArrowDown')
    await expect(cards.nth(columns)).toBeFocused()
    await page.keyboard.press('ArrowUp')
    await expect(cards.first()).toBeFocused()
  })
}

test('the materials heading is visible without waiting for a scroll animation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.reload()
  const header = page.locator('#materials .section-head')
  await expect(header).toHaveCSS('opacity', '1')
  await page.goto('/#materials')
  await expect(header.getByRole('heading', { name: 'What we collect' })).toBeInViewport({ ratio: 1 })
  await expect(header).toHaveCSS('opacity', '1')
})

test('book a pickup from a keyboard-selected material', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 820 })
  await page.goto('/#materials')
  const glass = button(page, 'View glass collection details')
  const electronics = button(page, 'View e-waste collection details')
  await expect(glass).toBeInViewport()
  await glass.press('ArrowRight')
  await expect(electronics).toBeFocused()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog')
  await expect(dialog).toHaveAccessibleName('E-waste')
  await expect(dialog).toContainText('Back up and erase personal data')
  await expect(button(dialog, 'Close')).toBeFocused()

  await button(dialog, 'Book a pickup').click()
  await expect(dialog).toHaveAccessibleName('Book a pickup')
  await expect(dialog.getByRole('link', { name: /Google Play/ })).toHaveAttribute(
    'href',
    'https://play.google.com/store/apps/details?id=com.emergent.scrapifypickup.j88y76',
  )
  await expect(dialog.getByRole('link', { name: /Call/ })).toHaveAttribute('href', 'tel:+917092616326')
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(electronics).toBeFocused()
})

test('walkthrough starts paused, plays, seeks and opens booking', async ({ page }) => {
  const trigger = button(page, 'How it works')
  await trigger.click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toHaveAccessibleName('Choose a pickup time')
  await button(dialog, 'Play walkthrough').click()
  await button(dialog, 'Pause walkthrough').click()
  await expect(button(dialog, 'Play walkthrough')).toBeVisible()
  await button(dialog, 'Next step').click()
  await expect(dialog).toHaveAccessibleName('Meet us at your door')
  await button(dialog, 'Show step 3').click()
  await expect(dialog).toHaveAccessibleName('Get paid on the spot')
  await expect(button(dialog, 'Show step 3')).toHaveAttribute('aria-pressed', 'true')
  await button(dialog, 'Book a pickup').click()
  await expect(dialog).toHaveAccessibleName('Book a pickup')
  await button(dialog, 'Close').click()
  await expect(trigger).toBeFocused()
})

test('founder, upcycling photos and company registration open in accessible dialogs', async ({ page }) => {
  const dialog = page.getByRole('dialog')
  const founder = button(page, /Meet the founder/)
  await founder.press('Enter')
  await expect(dialog).toHaveAccessibleName('Nithish Kumar Kavidoss')
  await expect(dialog).toContainText('Founder & Chairman')
  await page.keyboard.press('Escape')
  await expect(founder).toBeFocused()

  await button(page, 'Explore upcycling').click()
  await expect(dialog).toHaveAccessibleName('Made from scrap')
  await expect(dialog.getByRole('figure')).toHaveCount(4)
  await button(dialog, 'Close').click()

  await button(page, 'Company registry').click()
  await expect(dialog).toHaveAccessibleName('Zovial Imperium Private Limited')
  await expect(dialog).toContainText('DIPP270780')
  await expect(dialog.getByRole('link', { name: 'View DPIIT certificate' })).toHaveAttribute(
    'href',
    'assets/certificate.png',
  )
})

test('community and bulk pickup links point to the external appointment form', async ({ page }) => {
  const partnerUrl = 'https://www.zovial.in/#community'
  const appointment = { name: 'Request an appointment' }
  const community = page.locator('#community').getByRole('link', appointment)
  await expect(community).toHaveAttribute('href', partnerUrl)
  await expect(community).toHaveAttribute('target', '_blank')
  await button(page, 'View plastic collection details').press('End')
  await expect(button(page, 'View bulk scrap collection details')).toBeFocused()
  await page.keyboard.press('Enter')
  const bulk = page.getByRole('dialog', { name: 'Bulk scrap' })
  await expect(bulk.getByRole('link', appointment)).toHaveAttribute('href', partnerUrl)
})

test('existing Zovial page fragments still reach the right content', async ({ page }) => {
  await page.goto('/#community')
  await page.reload()
  await expect(page.locator('#partner-title')).toBeInViewport()
  await page.goto('/#vision')
  await expect(page.locator('#mission-title')).toBeInViewport()
  for (const [id, title] of [
    ['upcycling', 'Made from scrap'],
    ['founder', 'Nithish Kumar Kavidoss'],
    ['registry', 'Zovial Imperium Private Limited'],
  ]) {
    await page.goto('/#' + id)
    await expect(page.getByRole('dialog')).toHaveAccessibleName(title)
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toBeHidden()
    await expect(page).toHaveURL('/')
  }
})

test('the contact fallback on the Zovial domain avoids a circular appointment link', async ({
  page,
  baseURL,
}) => {
  // Serve the local build for every request to this origin. No live form is contacted.
  await page.route('https://www.zovial.in/**', async (route) => {
    const url = new URL(route.request().url())
    const response = await page.request.get(baseURL + url.pathname)
    await route.fulfill({ response })
  })
  await page.goto('https://www.zovial.in/#community')
  const appointment = button(page.locator('#community'), 'Request an appointment')
  await appointment.click()
  const contact = page.getByRole('dialog')
  await expect(contact.getByRole('link', { name: /Call/ })).toHaveAttribute('href', 'tel:+917092616326')
  await expect(contact.getByRole('link', { name: /Email/ })).toHaveAttribute(
    'href',
    /^mailto:zovialprivatelimited@gmail\.com/,
  )
})
