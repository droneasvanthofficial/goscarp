import { test, expect } from '@playwright/test'

for (const [width, height, count] of [
  [1280, 800, 2],
  [390, 844, 1],
]) {
  test('event carousel and detail view at ' + width, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize({ width, height })
    await page.goto('/#events')
    const section = page.locator('#events')
    await expect(section).toBeInViewport()
    const cards = section.locator('.event-banner')
    await expect(cards.first()).toBeInViewport({ ratio: 0.99 })
    await expect(cards.nth(count)).not.toBeInViewport()
    await section
      .locator('img')
      .first()
      .evaluate((img) => img.decode())
    await expect(section.getByRole('button', { name: /^(Next|Previous) events$/ })).toHaveCount(0)
    await section.getByLabel('Show event slide 2').click()
    await expect(cards.nth(count)).toBeInViewport({ ratio: 0.99 })
    await section.getByLabel('Show event slide 1').click()
    await expect(cards.first()).toBeInViewport({ ratio: 0.99 })
    await cards.first().press('End')
    await expect(cards.last()).toBeFocused()
    await expect(cards.last()).toBeInViewport({ ratio: 0.99 })
    await cards.last().press('Home')
    await cards.first().press('Enter')
    const dialog = page.getByRole('dialog')
    await expect(dialog).toHaveAccessibleName('Chennai Marathon')
    await expect(dialog.getByRole('link')).toHaveCount(0)
    await page.keyboard.press('Escape')
    await expect(cards.first()).toBeFocused()
    await expect(cards.first()).toBeInViewport({ ratio: 0.99 })
  })
}

test('events advance every ten seconds even with the mouse over a banner', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  const started = Date.now()
  await page.locator('#nav').getByText('Events', { exact: true }).click()
  await expect(page).toHaveURL(/#events$/)
  const section = page.locator('#events')
  await expect(section).toBeInViewport({ ratio: 0.9 })
  await section.locator('.event-banner').first().hover()
  await expect(section.getByLabel('Show event slide 2')).toHaveAttribute('aria-current', 'true', {
    timeout: 14000,
  })
  expect(Date.now() - started).toBeGreaterThanOrEqual(10000)
  await section.getByLabel('Pause events').click()
  await expect(section.getByLabel('Play events')).toBeVisible()
  await section.getByLabel('Play events').click()
  await expect(section.getByLabel('Pause events')).toBeVisible()
})

test('a mouse drag in either direction moves the banners without opening details', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/#events')
  const section = page.locator('#events')
  const cards = section.locator('.event-banner')
  await expect(cards.first()).toBeInViewport({ ratio: 0.99 })
  const { x, y, width, height } = await cards.first().boundingBox()
  async function dragBy(distance) {
    await page.mouse.move(x + width / 2, y + height / 2)
    await page.mouse.down()
    await page.mouse.move(x + width / 2 + distance, y + height / 2, { steps: 10 })
    await page.mouse.up()
    await expect(page.getByRole('dialog')).toHaveCount(0)
  }
  await dragBy(-135)
  await expect(cards.last()).toBeInViewport({ ratio: 0.99 })
  await dragBy(135)
  await expect(cards.first()).toBeInViewport({ ratio: 0.99 })
  await cards.first().click()
  await expect(page.getByRole('dialog')).toHaveAccessibleName('Chennai Marathon')
})

test('a touchscreen swipe advances the carousel and leaves autoplay enabled', async ({ browser }) => {
  const page = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
    reducedMotion: 'no-preference',
  })
  try {
    await page.goto('/#events')
    const cards = page.locator('.event-banner')
    await expect(cards.first()).toBeInViewport({ ratio: 0.99 })
    const { x, y, width, height } = await cards.first().boundingBox()
    const touch = await page.context().newCDPSession(page)
    for (let i = 0; i <= 10; i++) {
      await touch.send('Input.dispatchTouchEvent', {
        type: i === 0 ? 'touchStart' : 'touchMove',
        touchPoints: [{ x: x + width * (0.9 - i * 0.08), y: y + height / 2 }],
      })
    }
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await expect(cards.first()).not.toBeInViewport()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.getByLabel('Pause events')).toBeVisible()
  } finally {
    await page.close()
  }
})

test('mobile visitors can scroll horizontally through events', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/#events')
  const cards = page.locator('.event-banner')
  await cards.first().hover()
  await page.mouse.wheel(310, 0)
  await expect(cards.nth(1)).toBeInViewport({ ratio: 0.99 })
  await expect(page.getByLabel('Show event slide 2')).toHaveAttribute('aria-current', 'true')
})
