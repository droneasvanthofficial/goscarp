import { test, expect } from '@playwright/test'

async function scrollTrack(page, section, progress) {
  await page.locator(section).evaluate((track, p) => {
    const scene = track.firstElementChild
    const inset = Math.max(0, -parseFloat(getComputedStyle(scene).top) || 0)
    const range = track.offsetHeight - scene.offsetHeight - inset
    window.scrollTo({ top: track.offsetTop + (p ? inset : 0) + p * range, behavior: 'instant' })
  }, progress)
}

test('nine floating items have separate space in the first viewport', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  await page.addStyleTag({ content: '* { transition: none !important }' })
  const sizes = [
    [320, 568],
    [375, 667],
    [390, 844],
    [430, 932],
    [600, 720],
    [700, 620],
    [768, 1024],
    [820, 1180],
    [568, 320],
    [844, 390],
    [740, 620],
    [900, 800],
    [1024, 768],
    [1036, 675],
    [1280, 720],
    [1440, 900],
    [1920, 1080],
    [1536, 620],
  ]
  const problems = []
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height })
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    )
    await expect(page.locator('.floaters .object:visible')).toHaveCount(9)
    const collisions = await page.evaluate(() => {
      const items = Array.from(document.querySelectorAll('.floaters .object'))
      const others = Array.from(
        document.querySelectorAll('.hero h1, .hero-sub, .hero-actions, .location, .pickup-rig, .topbar'),
      )
      const animations = document.querySelector('.hero').getAnimations({ subtree: true })
      const drifts = animations.filter((anim) => anim.animationName === 'drift')
      for (const anim of animations) {
        if (anim.effect.getTiming().iterations === 1) anim.finish()
      }
      // Test both extremes of the idle movement, including the rotation.
      const bounds = [0, 1].map((end) => {
        for (const anim of drifts) {
          const { duration, delay } = anim.effect.getTiming()
          anim.pause()
          anim.currentTime = (2 + end) * duration + delay
        }
        return items.map((item) => item.firstElementChild.getBoundingClientRect())
      })
      const boxes = items.map((_, i) => ({
        left: Math.min(bounds[0][i].left, bounds[1][i].left),
        right: Math.max(bounds[0][i].right, bounds[1][i].right),
        top: Math.min(bounds[0][i].top, bounds[1][i].top),
        bottom: Math.max(bounds[0][i].bottom, bounds[1][i].bottom),
      }))
      const issues = []
      if (drifts.length !== 9) issues.push('Expected 9 drift animations')
      for (const [i, item] of items.entries()) {
        const a = boxes[i]
        if (
          a.left < 0 ||
          a.top < 0 ||
          a.right > innerWidth ||
          a.bottom > innerHeight ||
          a.left === a.right ||
          a.top === a.bottom
        )
          issues.push(item.className + ' outside viewport')
        for (const other of [...items.slice(i + 1), ...others]) {
          const b = boxes[items.indexOf(other)] || other.getBoundingClientRect()
          const dx = Math.min(a.right, b.right) - Math.max(a.left, b.left)
          const dy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)
          if (dx > 0 && dy > 0)
            issues.push(
              item.className +
                ' and ' +
                (other.className || other.tagName) +
                ' ' +
                Math.round(dx) +
                'x' +
                Math.round(dy),
            )
        }
      }
      return issues
    })
    if (collisions.length) problems.push({ width, height, collisions })
  }
  expect(problems).toEqual([])
})

for (const [width, height] of [
  [1440, 900],
  [390, 844],
  [844, 390],
]) {
  test('truck loads nine items and reverses on backscroll at ' + width + 'px', async ({ page }) => {
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.setViewportSize({ width, height })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/')
    const rig = page.locator('.pickup-rig')
    await expect(rig).toBeInViewport()
    const wheels = rig.locator('.tyre')
    await expect(wheels).toHaveCount(2)
    const orientation = () =>
      wheels.evaluateAll((nodes) => nodes.map((node) => getComputedStyle(node).transform))
    const parked = await orientation()
    const objects = page.locator('.floaters .object:visible')
    await expect(objects).toHaveCount(9)
    const original = await rig.boundingBox()
    const actions = page.locator('.hero-actions')
    await scrollTrack(page, '#home', 0.56)
    await expect(objects).toHaveCount(4)
    await expect(page.locator('.motorbike')).toBeHidden()
    await expect(page.locator('.car')).toBeHidden()
    await expect(actions).toHaveAttribute('inert', '')
    expect((await rig.boundingBox()).width).toBeGreaterThan(original.width)
    const arrived = await orientation()
    expect(arrived[0]).not.toBe(parked[0])
    expect(arrived[0]).toBe(arrived[1])
    for (const name of ['e-waste', 'box', 'bottle', 'bio-waste']) {
      await expect(page.locator('.' + name)).toBeInViewport()
    }
    await scrollTrack(page, '#home', 0.84)
    await expect(objects).toHaveCount(0)
    await scrollTrack(page, '#home', 1)
    await expect(rig).not.toBeInViewport()
    await scrollTrack(page, '#home', 0.58)
    await expect(page.locator('.bio-waste')).toBeInViewport()
    await scrollTrack(page, '#home', 0)
    await expect(objects).toHaveCount(9)
    await expect.poll(orientation).toEqual(parked)
    await expect(actions).not.toHaveAttribute('inert')
    await expect(page.locator('.hero-actions .primary')).toBeVisible()
    await expect(page.locator('.hero-actions .primary')).toBeInViewport()
    expect(errors).toEqual([])
  })
}

for (const [width, height, firstFive] of [
  [1036, 675, ['car', 'paper', 'can', 'motorbike', 'food-waste']],
  [390, 844, ['food-waste', 'can', 'paper', 'car', 'motorbike']],
]) {
  test('all nine items cross the open hatch one at a time at ' + width + 'px', async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/')
    const order = [...firstFive, 'e-waste', 'bio-waste', 'box', 'bottle']
    for (const [index, name] of order.entries()) {
      // Pause just as the centre of each object passes behind the front wall.
      await scrollTrack(page, '#home', 0.227 + 0.072 * index)
      await expect
        .poll(
          () =>
            page.locator('.' + name).evaluate((el) => {
              const box = el.getBoundingClientRect()
              const hatch = document.querySelector('.hatch').getBoundingClientRect()
              const truck = document.querySelector('.pickup-vehicle').getBoundingClientRect()
              // The roof rail sits 38 px below the top of the 608 px vehicle artwork.
              const roof = truck.top + truck.height * (38 / 608)
              const centre = box.left + box.width / 2
              return (
                getComputedStyle(el).visibility === 'visible' &&
                Math.abs(hatch.bottom - roof) < 1 &&
                Math.abs(hatch.left + hatch.width / 2 - truck.left - truck.width / 2) < 1 &&
                hatch.height > 10 &&
                Math.abs(centre - hatch.left - hatch.width / 2) < 5 &&
                box.top < roof &&
                box.bottom > roof &&
                Math.abs(box.top + box.height / 2 - roof) < 12
              )
            }),
          { message: name + ' did not pass through the hatch' },
        )
        .toBe(true)
      await expect(page.locator('.floaters .object:visible')).toHaveCount(9 - index)
    }
  })
}

test('Watch pickup supports pause, resume, replay and manual scrolling', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  const player = page.locator('.pickup-play')
  await expect(player).toHaveAccessibleName('Watch pickup')
  await player.click()
  await expect(player).toHaveAccessibleName('Pause pickup')
  await expect(page.locator('.car')).toBeHidden()
  await player.click()
  await expect(player).toHaveAccessibleName('Resume pickup')
  await player.click()
  await expect(player).toHaveAccessibleName('Replay pickup', { timeout: 16000 })
  await expect(page.locator('.pickup-rig')).not.toBeInViewport()
  await player.click()
  await expect(page.locator('.car')).toBeInViewport()
  await page.mouse.wheel(0, 220)
  await expect(player).toHaveAccessibleName('Resume pickup')
})

test('step selection stays in sync with the illustrated stage', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  const stage = page.locator('#how .stage')
  await scrollTrack(page, '#how', 0.52)
  await expect(stage).toHaveAttribute('data-scene', '1')
  await page.getByRole('button', { name: /Get paid on the spot/ }).click()
  await expect(stage).toHaveAttribute('data-scene', '2')
  await expect
    .poll(() =>
      page
        .locator('#how')
        .evaluate(
          (el) => -el.getBoundingClientRect().top / (el.offsetHeight - el.firstElementChild.offsetHeight),
        ),
    )
    .toBeGreaterThan(0.94)
  await scrollTrack(page, '#how', 0.03)
  await expect(stage).toHaveAttribute('data-scene', '0')
})

test('motion preference persists, removes sticky tracks and respects the footer position', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  const toggle = page.locator('.motion-toggle')
  await toggle.click()
  await expect(page.locator('.hero')).toHaveCSS('position', 'relative')
  await page.reload()
  await expect(toggle).toHaveAccessibleName('Enable motion')
  await expect(page.locator('.how-inner')).toHaveCSS('position', 'relative')
  await page.locator('.motion-link').click()
  await expect(page.locator('.hero')).toHaveCSS('position', 'sticky')
  await expect(page.locator('.motion-link')).toBeInViewport()
})

test('mobile menu closes on Escape and navigation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/')
  const toggle = page.locator('.menu')
  await toggle.press('Enter')
  await expect(page.locator('#nav')).toBeVisible()
  await expect(page.locator('#nav a').first()).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(toggle).toBeFocused()
  await expect(page.locator('#nav')).toBeHidden()
  await toggle.click()
  await page.locator('#nav').getByText('What we collect').click()
  await expect(page.locator('#nav')).toBeHidden()
  await expect(page.locator('#materials-title')).toBeInViewport()
  await expect(page.locator('#nav a[href="#materials"]')).toHaveAttribute('aria-current', 'location')
})
