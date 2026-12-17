import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Icon } from './Shared.jsx'
import { content } from './data.js'
import { cargo, createPickup, truck } from './pickup.js'
import PickupTruck from './PickupTruck.jsx'
import { watchViewport } from './motion.js'

function usePickup(sceneRef, calm) {
  useLayoutEffect(() => {
    const scene = sceneRef.current
    const pickup = createPickup(scene)
    const controller = new AbortController()
    const { signal } = controller
    let x = 0,
      y = 0,
      targetX = 0,
      targetY = 0

    function draw() {
      x += (targetX - x) * 0.08
      y += (targetY - y) * 0.08
      const moving = pickup.paint(window.scrollY, calm, x, y)
      return moving || Math.abs(x - targetX) + Math.abs(y - targetY) > 0.1
    }

    pickup.measure()
    const schedule = calm ? draw : watchViewport(draw, signal)
    if (calm) draw()
    else {
      scene.addEventListener(
        'pointermove',
        (event) => {
          if (event.pointerType !== 'mouse') return
          targetX = (event.clientX / innerWidth - 0.5) * 23
          targetY = (event.clientY / innerHeight - 0.5) * 18
          schedule()
        },
        { signal },
      )
      scene.addEventListener(
        'pointerleave',
        () => {
          targetX = targetY = 0
          schedule()
        },
        { signal },
      )
    }

    const resize = new ResizeObserver(() => {
      pickup.measure()
      schedule()
    })
    for (const node of [
      scene,
      scene.parentElement,
      scene.querySelector('.landscape'),
      scene.querySelector('.hero-copy'),
    ]) {
      resize.observe(node)
    }
    return () => {
      controller.abort()
      resize.disconnect()
    }
  }, [sceneRef, calm])
}

// The button plays the very same scroll track as the wheel or a swipe.
// Manual input takes over immediately, without intercepting browser scrolling.
function PickupPlayer({ sceneRef }) {
  const button = useRef(null)
  const [playing, setPlaying] = useState(false)
  const [action, setAction] = useState('Watch')

  useEffect(() => {
    const scene = sceneRef.current
    const track = scene.parentElement
    const controller = new AbortController()
    const { signal } = controller
    const length = () => Math.max(1, track.offsetHeight - scene.offsetHeight)
    const position = () => Math.max(0, (window.scrollY - track.offsetTop) / length())
    if (!playing) {
      const updateLabel = () => {
        const progress = position()
        setAction(progress > 0.83 ? 'Replay' : progress > 0.01 ? 'Resume' : 'Watch')
      }
      updateLabel()
      window.addEventListener('scroll', updateLabel, { passive: true, signal })
      return () => controller.abort()
    }

    let frame
    const stop = () => {
      // Cancel synchronously so the next frame cannot undo a wheel or touch scroll.
      cancelAnimationFrame(frame)
      setPlaying(false)
    }
    const interrupt = (event) => {
      if (
        button.current?.contains(event.target) &&
        (event.type === 'pointerdown' || event.key === ' ' || event.key === 'Enter')
      )
        return
      stop()
    }
    window.addEventListener('pointerdown', interrupt, { signal })
    window.addEventListener('keydown', interrupt, { signal })
    window.addEventListener('wheel', stop, { passive: true, signal })
    window.addEventListener('touchmove', stop, { passive: true, signal })
    document.addEventListener('visibilitychange', stop, { signal })

    let progress = position()
    if (progress > 0.83) progress = 0
    let last = performance.now()
    let expectedY = window.scrollY
    function advance(now) {
      if (Math.abs(window.scrollY - expectedY) > 2) return stop()
      progress = Math.min(1, progress + Math.min(64, Math.max(0, now - last)) / 10000)
      last = now
      window.scrollTo({ top: track.offsetTop + length() * progress, behavior: 'instant' })
      expectedY = window.scrollY
      if (progress === 1) stop()
      else frame = requestAnimationFrame(advance)
    }
    frame = requestAnimationFrame(advance)
    return () => {
      cancelAnimationFrame(frame)
      controller.abort()
    }
  }, [playing, sceneRef])

  return (
    <button ref={button} className="scroll-hint pickup-play" onClick={() => setPlaying(!playing)}>
      <Icon name={playing ? 'pause' : 'play'} />
      {playing ? 'Pause' : action} pickup
    </button>
  )
}

export default function Hero({ calm, toggleMotion, openModal }) {
  const { hero, how } = content
  const accent = hero.accent.trim()
  const lastWord = accent.lastIndexOf(' ') + 1
  const scene = useRef(null)
  // Keep longer edited headlines inside the space between the illustrations.
  useLayoutEffect(() => {
    const title = scene.current.querySelector('h1')
    function fit() {
      title.style.fontSize = ''
      const available = scene.current.clientWidth * (innerWidth <= 700 ? 0.94 : innerWidth <= 900 ? 0.78 : 0.62)
      if (title.offsetWidth > available) {
        title.style.fontSize = parseFloat(getComputedStyle(title).fontSize) * available / title.offsetWidth + 'px'
      }
    }
    fit()
    const resize = new ResizeObserver(fit)
    resize.observe(scene.current)
    document.fonts.addEventListener('loadingdone', fit)
    return () => {
      resize.disconnect()
      document.fonts.removeEventListener('loadingdone', fit)
    }
  }, [hero.headline, hero.accent])
  usePickup(scene, calm)
  const action = calm ? 'Enable motion' : 'Pause motion'
  return (
    <section id="home" className="pickup-track" aria-labelledby="main-title">
      <div className="hero" ref={scene}>
        <div className="sky" aria-hidden="true">
          <img fetchPriority="high" className="landscape" src="assets/meadow.webp" alt="" />
        </div>
        <div className="roof-plane" aria-hidden="true" style={{ aspectRatio: truck.width / truck.roofHeight }}>
          <div className="hatch" />
        </div>
        <div className="floaters" aria-hidden="true">
          {cargo.map(({ name, image }) => (
            <div key={name} className={'object ' + name}>
              {image ? <img src={'assets/' + image + '.webp'} alt="" /> : <span className="pickup-sprite" />}
            </div>
          ))}
        </div>
        <div className="pickup-rig" aria-hidden="true">
          <div className="rig-shadow" />
          <PickupTruck className="pickup-vehicle" rolling />
          <span className="spark s1" />
          <span className="spark s2" />
          <span className="spark s3" />
        </div>
        <div className="hero-copy">
          <div className="location rise">
            <Icon name="location" />
            {hero.location}
          </div>
          <h1 id="main-title">
            <span className="line">{hero.headline}</span>{' '}
            <span className="line accent">
              {accent.slice(0, lastWord)}
              <span className="ink">
                {accent.slice(lastWord)}
                <svg viewBox="0 0 236 28" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M5 22C71 3 153 0 228 13C198 9 140 9 83 17" />
                </svg>
              </span>
            </span>
          </h1>
          <p className="hero-sub rise">
            {hero.subheading}
            <br />
            {hero.tagline}
          </p>
          <div className="hero-actions rise">
            <button className="button primary" aria-haspopup="dialog" onClick={() => openModal('booking')}>
              <Icon name="truck" />
              {hero.bookingLabel}
            </button>
            <button className="button light" aria-haspopup="dialog" onClick={() => openModal('film')}>
              <span className="play">
                <Icon name="play" />
              </span>
              {how.label}
            </button>
          </div>
        </div>
        <div className="hero-base">
          {calm ? (
            <a className="scroll-hint" href="#how">
              <span className="mouse" />
              Scroll to explore
            </a>
          ) : (
            <PickupPlayer sceneRef={scene} />
          )}
          <button
            className="round motion-toggle"
            title={action}
            aria-label={action}
            aria-pressed={calm}
            onClick={toggleMotion}
          >
            <Icon name={calm ? 'play' : 'pause'} />
          </button>
        </div>
      </div>
    </section>
  )
}
