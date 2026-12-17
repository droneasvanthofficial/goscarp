import { useLayoutEffect, useRef, useState } from 'react'
import { Stage } from './Shared.jsx'
import { content } from './data.js'
import { watchViewport } from './motion.js'

function trackLength(section) {
  const guide = section.firstElementChild
  if (getComputedStyle(guide).position !== 'sticky') return 0
  return Math.max(0, section.offsetHeight - guide.offsetHeight)
}

export default function HowItWorks({ calm }) {
  const { how, steps } = content
  const section = useRef(null)
  const stage = useRef(null)
  const scrollTarget = useRef(null)
  const [step, setStep] = useState(0)

  useLayoutEffect(() => {
    const illustration = stage.current
    const element = section.current
    if (calm) return
    const controller = new AbortController()
    const { signal } = controller
    const release = () => {
      scrollTarget.current = null
    }
    for (const event of ['wheel', 'touchstart', 'keydown', 'scrollend']) {
      window.addEventListener(event, release, { passive: true, signal })
    }

    function draw() {
      const length = trackLength(element)
      if (!length) {
        illustration.style.rotate = ''
        return
      }
      if (scrollTarget.current !== null && Math.abs(scrollY - scrollTarget.current) > 2) return
      release()
      const position = Math.min(1, Math.max(0, -element.getBoundingClientRect().top / length))
      setStep(position < 0.28 ? 0 : position < 0.73 ? 1 : 2)
      illustration.style.rotate = (position - 0.5) * 6 + 'deg'
    }
    const schedule = watchViewport(draw, signal)
    const resize = new ResizeObserver(schedule)
    resize.observe(element.firstElementChild)
    return () => {
      controller.abort()
      resize.disconnect()
      release()
      illustration.style.rotate = ''
    }
  }, [calm])

  function selectStep(index) {
    setStep(index)
    const length = trackLength(section.current)
    if (calm || !length) return
    // Keep the selected panel open as smooth scrolling passes other steps.
    const top = section.current.offsetTop + length * [0.04, 0.5, 0.96][index]
    scrollTarget.current = top
    window.scrollTo({ top, behavior: 'smooth' })
  }

  return (
    <section id="how" aria-labelledby="how-title" ref={section}>
      <div className="how-inner wrap">
        <div className="guide">
          <div className="eyebrow">{how.label}</div>
          <h2 id="how-title">
            {how.heading}
            <br />
            {how.connector} <em>{how.accent}</em>
          </h2>
          <div className="steps" role="group" aria-label="Pickup steps">
            {steps.map(({ title, detail }, i) => (
              <button
                key={i}
                className={step === i ? 'step active' : 'step'}
                aria-pressed={step === i}
                onClick={() => selectStep(i)}
              >
                <span className="num">{i + 1}</span>
                <span>
                  <b>{title}</b>
                  <span className="detail">{detail}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
        <Stage step={step} ref={stage} />
      </div>
    </section>
  )
}
