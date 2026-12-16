import { useEffect, useLayoutEffect, useState } from 'react'

const preference = window.matchMedia('(prefers-reduced-motion: reduce)')

function initialMotion() {
  try {
    const saved = localStorage.getItem('gs-motion')
    if (saved) return saved === 'off'
  } catch {
    // Storage may be unavailable in a private browser session.
  }
  return preference.matches
}

function setMotionClasses(calm) {
  const classes = document.documentElement.classList
  classes.add('js')
  classes.toggle('calm', calm)
  classes.toggle('motion-ok', !calm)
}

const initialCalm = initialMotion()
setMotionClasses(initialCalm)

export function useMotion() {
  const [calm, setCalm] = useState(initialCalm)

  function changeMotion(next) {
    // Removing the two sticky tracks shortens the page. Preserve the reader's
    // position if they use the footer control or change their OS preference.
    const sections = document.querySelectorAll('main > section:not(#home), footer')
    const anchor = [...sections].filter((node) => node.getBoundingClientRect().top <= 100).at(-1)
    const before = anchor?.getBoundingClientRect().top
    setMotionClasses(next)
    setCalm(next)
    if (anchor) {
      window.scrollBy({ top: anchor.getBoundingClientRect().top - before, behavior: 'instant' })
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
  }

  useEffect(() => {
    const onChange = (event) => changeMotion(event.matches)
    preference.addEventListener('change', onChange)
    return () => preference.removeEventListener('change', onChange)
  }, [])

  function toggleMotion() {
    changeMotion(!calm)
    try {
      localStorage.setItem('gs-motion', calm ? 'on' : 'off')
    } catch {
      // The in-memory toggle still works.
    }
  }
  return { calm, toggleMotion }
}

// Coalesce scroll and resize events. A scene can request one more frame to
// finish easing towards its target, then idle until the next input.
export function watchViewport(draw, signal) {
  let frame
  function paint() {
    frame = null
    if (draw()) schedule()
  }
  function schedule() {
    if (frame == null) frame = requestAnimationFrame(paint)
  }
  for (const type of ['scroll', 'resize', 'pageshow']) {
    window.addEventListener(type, schedule, { passive: true, signal })
  }
  signal.addEventListener('abort', () => cancelAnimationFrame(frame))
  paint()
  return schedule
}

export function useReveals() {
  useLayoutEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          entry.target.classList.add('in')
          observer.unobserve(entry.target)
        }
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.04 },
    )
    document.querySelectorAll('.reveal, .catalog').forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [])
}
