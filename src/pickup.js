// Measurements in the truck photo. The loading edge is below the roof rails.
export const truck = { width: 1438, height: 608, roofHeight: 570, wheelRadius: 98 }
const bedRatio = truck.roofHeight / truck.width

// Each wide-screen slot is [x, y, width, max height-based width] in percentages.
// Portrait slots are [row, x%, vertical fraction within row, width%].
export const cargo = [
  { name: 'car', wide: [82.4, 52, 11.8, 17.2], portrait: ['bottom', 89, 0.28, 17.6], spin: -20, fit: 0.3 },
  {
    name: 'paper',
    image: 'paper',
    wide: [17.75, 39.9, 9, 13],
    portrait: ['bottom', 31.3, 0.72, 15],
    spin: 55,
  },
  {
    name: 'can',
    image: 'metal',
    wide: [94.3, 49, 5.9, 9.5],
    portrait: ['bottom', 68.7, 0.72, 11.3],
    spin: -108,
  },
  {
    name: 'motorbike',
    wide: [18.75, 61, 13.5, 19],
    portrait: ['bottom', 11, 0.28, 17.6],
    spin: 23,
    fit: 0.3,
  },
  {
    name: 'food-waste',
    wide: [6.25, 45.5, 7.8, 12],
    portrait: ['bottom', 50, 0.32, 14],
    spin: 50,
    fit: 0.22,
  },
  {
    name: 'e-waste',
    image: 'electronics',
    wide: [81, 20, 7.8, 11.5],
    portrait: ['top', 62, 0.27, 16],
    spin: -35,
    fit: 0.22,
  },
  { name: 'bio-waste', wide: [19, 20, 8.2, 12], portrait: ['top', 38, 0.27, 17], spin: -68, fit: 0.23 },
  {
    name: 'box',
    image: 'cardboard',
    wide: [92.5, 28, 9.6, 14.5],
    portrait: ['top', 86, 0.74, 17.5],
    spin: -64,
  },
  { name: 'bottle', image: 'plastic', wide: [7.5, 27, 8.3, 13], portrait: ['top', 14, 0.74, 17], spin: 158 },
]

// Clear the centre of the lower row first so the outer items never cross it.
const portraitOrder = [
  'food-waste',
  'can',
  'paper',
  'car',
  'motorbike',
  'e-waste',
  'bio-waste',
  'box',
  'bottle',
]
const firstDrop = 0.17
const interval = 0.072
const flight = 0.069

// Geometry is measured on resize only. Each frame is a pure function of native scroll,
// so touch, trackpads, back-scrolling and a restored scroll position all agree.
export function createPickup(hero) {
  const find = (s) => hero.querySelector(s)
  const rig = find('.pickup-rig'),
    rim = find('.roof-plane'),
    sky = find('.landscape')
  const title = find('h1'),
    copy = find('.hero-copy'),
    actions = find('.hero-actions')
  const details = [find('.hero-sub'), find('.location'), actions]
  const sparks = Array.from(rig.querySelectorAll('.spark'))
  const props = cargo.map((item) => ({ ...item, el: find('.' + item.name) }))
  const clamp = (v) => Math.min(1, Math.max(0, v))
  const span = (p, a, b) => clamp((p - a) / (b - a))
  const mix = (a, b, t) => a + (b - a) * t
  const ease = (t) => t * t * (3 - 2 * t)
  const curve = (a, b, c, d, t) =>
    a * (1 - t) ** 3 + 3 * b * (1 - t) ** 2 * t + 3 * c * (1 - t) * t * t + d * t * t * t
  let w,
    h,
    plateHeight,
    range,
    landscape,
    portrait,
    waitingWidth,
    loadingWidth,
    startX,
    stopX,
    parkY,
    loadY,
    raise,
    compact,
    lastP = -1,
    lastTime = 0
  function measure() {
    w = hero.clientWidth
    h = hero.offsetHeight
    landscape = h < 620 && w > h
    portrait = !landscape && (w <= 700 || w <= h * 1.04)
    range = Math.max(1, hero.parentElement.offsetHeight - h)
    plateHeight = sky.offsetHeight || Math.min(w * 0.56, h)
    // All coordinates describe the bottom centre of the two wheels on the ridge.
    waitingWidth = portrait ? Math.min(w * 0.3, h * 0.19) : Math.min(w * 0.19, h * 0.285)
    loadingWidth = Math.min(w * (portrait ? 0.88 : 0.45), h * (landscape ? 0.57 : 0.66))
    startX = w * (portrait ? 0.8 : 0.79)
    stopX = w * 0.5
    parkY = h - plateHeight * 0.202
    loadY =
      h -
      Math.max(
        landscape ? 48 : w <= 700 ? 60 : 84,
        landscape ? h * 0.12 : plateHeight * (portrait ? 0.152 : 0.123),
      )
    const copyTop = copy.offsetTop - copy.offsetHeight / 2
    const titleMiddle = copyTop + title.offsetTop + title.offsetHeight / 2
    const targetY = h * (portrait ? 0.334 : landscape ? 0.29 : 0.24)
    raise = targetY - titleMiddle
    compact = Math.min(portrait ? 0.65 : 0.61, (h * (portrait ? 0.095 : 0.15)) / title.offsetHeight)
    const header = document.querySelector('.topbar').offsetHeight
    const rows = {
      top: [header, copyTop],
      bottom: [copyTop + copy.offsetHeight, parkY - waitingWidth * (truck.height / truck.width + 0.03)],
    }
    props.forEach((item, index) => {
      const order = portrait ? portraitOrder.indexOf(item.name) : index
      item.start = firstDrop + interval * order
      item.end = item.start + flight
      const [row, px, position, size] = item.portrait
      if (portrait) {
        const [top, bottom] = rows[row]
        const space = bottom - top
        item.x = (w * px) / 100
        item.width = Math.min((w * size) / 100, Math.max(24, (space - 10) * 0.65), h * 0.11)
        const inset = item.width * 0.68 + 4
        item.y = mix(top + inset, bottom - inset, position)
      } else {
        const [x, y, width, cap] = item.wide
        item.x = (w * x) / 100
        item.width = Math.min(w * width, h * cap) / 100
        item.y = Math.max((h * y) / 100, header + item.width * 0.66 + 6)
      }
      item.el.style.left = item.x + 'px'
      item.el.style.top = item.y + 'px'
      item.el.style.width = item.width + 'px'
    })
    ;[rim, rig].forEach((el) => (el.style.width = loadingWidth + 'px'))
    lastP = -1
  }
  function paint(scroll, still, mx, my) {
    const target = still ? 0 : clamp(scroll / range)
    if (target === 1 && lastP === 1) return false
    // Blend discrete mouse-wheel ticks without delaying jumps to another section.
    const now = performance.now()
    // Start gently after idle. Slow frames can catch up faster during
    // approach, then advance by at most a third of a drop at a time.
    const dt = lastTime ? Math.min(lastP < firstDrop ? 160 : 85, now - lastTime) : 16
    const gap = Math.abs(target - lastP)
    const jump = still || lastP < 0 || gap < 0.00035 || scroll > range + h * 0.15 || target === 0
    const step = Math.min(dt / 3700, gap * (1 - Math.exp(-dt / 50)))
    const p = jump ? target : lastP + Math.sign(target - lastP) * step
    lastTime = p === target ? 0 : now
    lastP = p
    const arrive = ease(span(p, 0.008, 0.16)),
      leave = span(p, 0.86, 0.995)
    const departure = leave * leave * (1.66 - 0.66 * leave)
    const open = ease(span(p, 0.115, 0.17)) * (1 - ease(span(p, 0.817, 0.86)))
    const cabWidth = mix(waitingWidth, loadingWidth, arrive) * (1 - 0.19 * departure)
    const x = mix(startX, stopX, arrive) - departure * (stopX + loadingWidth * 0.55)
    const squash = props.reduce((v, { end }) => {
      const t = span(p, end - 0.027, end + 0.026)
      return v + 0.014 * Math.sin(t * Math.PI * 2) * (1 - t)
    }, 0)
    const y =
      mix(parkY, loadY, arrive) -
      plateHeight * 0.105 * ease(span(departure, 0, 0.84)) +
      cabWidth * 0.004 * Math.sin(leave * 27) * Math.sin(leave * Math.PI)
    const slope = -2.6 * (1 - arrive) + departure * 5
    const base =
      'translate3d(' +
      x +
      'px,' +
      y +
      'px,0) rotate(' +
      slope +
      'deg) scale(' +
      cabWidth / loadingWidth +
      ',' +
      (cabWidth / loadingWidth) * (1 - squash) +
      ') translate(-50%,-100%)'
    rig.style.transform = rim.style.transform = base
    rim.style.setProperty('--open', open)
    // Integrate distance / tyre radius while the vehicle approaches the camera.
    const spinIn =
      ((startX - stopX) * Math.log(mix(waitingWidth, loadingWidth, arrive) / waitingWidth)) /
      Math.max(1, loadingWidth - waitingWidth)
    const spinOut = ((stopX - x) * Math.min(1, leave * 100)) / (loadingWidth * (1 - 0.095 * departure))
    rig.style.setProperty(
      '--spin',
      (-(spinIn + Math.max(0, spinOut)) * truck.width) / truck.wheelRadius + 'rad',
    )
    sky.style.transform = 'scale(' + (1 + (portrait ? 0.22 : 0.048) * arrive + 0.03 * departure) + ')'
    const intro = ease(span(p, 0.012, 0.16))
    const fade = 1 - ease(span(p, 0, 0.055))
    for (const el of details) el.style.opacity = fade
    actions.inert = fade < 0.12
    title.style.transform = 'translate3d(0,' + raise * intro + 'px,0) scale(' + mix(1, compact, intro) + ')'
    title.style.opacity = portrait ? 1 - ease(span(p, 0.43, 0.51)) + ease(span(p, 0.82, 0.93)) : 1
    const drift = 1 - ease(span(p, 0, 0.155))
    // The hatch is centred between the cab and the compactor arm.
    const roof = y - cabWidth * bedRatio * (1 - squash)
    for (const item of props) {
      const { el, start, end } = item
      const t = span(p, start, end)
      if (t >= 1) {
        el.style.visibility = 'hidden'
        continue
      }
      el.style.visibility = 'visible'
      const high = item.portrait[0] === 'top'
      const parallax = Math.min(item.width / 270, 0.52) * drift
      const fromX = item.x + mx * parallax
      let fromY = item.y + my * parallax
      if (portrait && !high) {
        const shelf = loadY - loadingWidth * bedRatio
        fromY = mix(fromY, Math.min(h * 0.52, shelf - item.width * 0.68 - 14), ease(span(p, 0.025, 0.155)))
      }
      // Reach the centre of the opening before the vertical drop. The object
      // descends behind the vehicle itself instead of fading out in the air.
      // Let the high items pass down the sides of the headline first.
      const k = ease(span(t, high && !portrait ? 0.21 : 0, 0.7))
      const tx = mix(fromX, x, k)
      const lift = high ? 0 : Math.max(0, fromY - h * 0.415)
      const mid = Math.min(roof - loadingWidth * 0.23, h * 0.44)
      const above = roof - loadingWidth * 0.17
      const ty =
        t < 0.63
          ? curve(fromY, fromY - lift * 0.85, mid, above, t / 0.63)
          : mix(above, roof + loadingWidth * 0.2, Math.pow((t - 0.63) / 0.37, 1.24))
      const fit = Math.min(0.74, (loadingWidth * (item.fit ?? 0.193)) / Math.max(1, item.width))
      const size = mix(1, fit, ease(span(t, 0.12, 0.67)))
      el.style.setProperty('--float', 1 - ease(span(t, 0, 0.35)))
      const rotate = item.spin * ease(span(t, 0.02, 0.96))
      el.style.transform =
        'translate(-50%,-50%) translate3d(' +
        (tx - item.x) +
        'px,' +
        (ty - item.y) +
        'px,0) rotate(calc(var(--angle) + ' +
        rotate +
        'deg)) scale(' +
        size +
        ')'
    }
    const hit = props.find(({ end }) => p >= end - 0.028 && p < end + 0.029)
    sparks.forEach((spark, i) => {
      if (!hit) {
        spark.style.opacity = 0
        return
      }
      const t = span(p, hit.end - 0.028, hit.end + 0.029)
      spark.style.opacity = Math.sin(t * Math.PI)
      spark.style.transform =
        'translate(' +
        [-1, 1, 1][i] * (5 + t * (10 + i * 2)) * 100 +
        '%,' +
        (-100 - 680 * Math.sin(t * Math.PI) * (i === 1 ? 1.4 : 1)) +
        '%) rotate(' +
        (360 * t + i * 40) +
        'deg)'
    })
    return p !== target
  }
  return { measure, paint }
}
