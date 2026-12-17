import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { eventDate } from '../cms/schema.js'
import { content } from './data.js'
import { Icon } from './Shared.jsx'
import './events.css'

const format = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'Asia/Kolkata',
})

function Schedule({ event }) {
  if (!eventDate(event.date)) return event.example ? 'Sample event' : 'Date to be announced'
  return (
    <>
      {event.example && 'Sample · '}
      <time dateTime={event.date}>{format.format(new Date(event.date))}</time>
    </>
  )
}

export function EventDetails({ event }) {
  return (
    <>
      {event.image && <img src={event.image} className="event-cover" alt="" />}
      <div className="dialog-body">
        <div className="eyebrow">
          <Schedule event={event} />
          {event.time && ' · ' + event.time}
        </div>
        <h2 id="dialog-title">{event.title}</h2>
        <div className="event-place">
          <Icon name="location" />
          {event.venue}
        </div>
        <p>{event.description}</p>
        {!event.example && event.url && (
          <a className="button primary" href={event.url} target="_blank" rel="noopener noreferrer">
            Register for event <Icon name="next" />
          </a>
        )}
      </div>
    </>
  )
}

function Carousel({ calm, preview, modal, openModal }) {
  const { banners, previewEvent } = content
  const rail = useRef(null)
  const drag = useRef(null)
  const dragged = useRef(false)
  const [position, setPosition] = useState(0)
  const [last, setLast] = useState(0)
  const [visible, setVisible] = useState(false)
  const [paused, setPaused] = useState(false)
  const [engaged, setEngaged] = useState(false)
  const automatic = !preview && !calm && last > 0

  // Calculate stops from the rendered card width, including the gap. The
  // final two banners share a stop when both fit in the desktop viewport.
  useLayoutEffect(() => {
    const node = rail.current
    const cards = node.children
    let step = 1
    let end = 0
    const sync = () => setPosition(Math.max(0, Math.min(end, Math.round(node.scrollLeft / step))))
    const measure = () => {
      step = cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : node.clientWidth
      if (!step) return
      end = Math.round((node.scrollWidth - node.clientWidth) / step)
      setLast(end)
      if (previewEvent >= 0) node.scrollTo({ left: step * Math.min(previewEvent, end), behavior: 'instant' })
      sync()
    }
    measure()
    const resize = new ResizeObserver(measure)
    resize.observe(node)
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.intersectionRatio >= 0.5), {
      threshold: [0, 0.5],
    })
    observer.observe(node)
    node.addEventListener('scroll', sync, { passive: true })
    return () => {
      observer.disconnect()
      resize.disconnect()
      node.removeEventListener('scroll', sync)
    }
  }, [banners, previewEvent])

  function move(index) {
    const node = rail.current
    const target = (index + last + 1) % (last + 1)
    node.scrollTo({
      left: node.children[target].offsetLeft - node.firstElementChild.offsetLeft,
      behavior: calm ? 'instant' : 'smooth',
    })
  }

  useEffect(() => {
    if (!automatic || !visible || paused || engaged || modal) return
    const timer = setInterval(() => {
      if (!document.hidden && !rail.current.querySelector(':focus-visible')) move(position + 1)
    }, 10_000)
    return () => clearInterval(timer)
  }, [automatic, visible, paused, engaged, modal, position, last])

  // Touchscreens and trackpads already scroll the rail natively. For a mouse,
  // capture the starting card so a short click still opens its details.
  function startDrag(e) {
    if (!e.isPrimary || e.button !== 0) return
    dragged.current = false
    if (!last || e.pointerType !== 'mouse') return
    const node = e.currentTarget
    const target = e.target.closest('.event-banner') || node
    target.setPointerCapture(e.pointerId)
    drag.current = { id: e.pointerId, x: e.clientX, left: node.scrollLeft, start: position }
    setEngaged(true)
  }

  function updateDrag(e) {
    const start = drag.current
    if (!start || start.id !== e.pointerId) return
    const delta = start.x - e.clientX
    if (!dragged.current) {
      if (Math.abs(delta) < 6) return
      dragged.current = true
      e.currentTarget.dataset.dragging = 'true'
    }
    e.currentTarget.scrollLeft = start.left + delta
  }

  function endDrag(e) {
    const start = drag.current
    if (!start || start.id !== e.pointerId) return
    drag.current = null
    setEngaged(false)
    if (!dragged.current) return
    const node = e.currentTarget
    const step = node.children[1].offsetLeft - node.children[0].offsetLeft
    const distance = node.scrollLeft - start.left
    // A deliberate short pull advances one stop. Longer pulls can skip cards.
    const steps =
      Math.round(distance / step) ||
      (Math.abs(distance) >= Math.min(48, step * 0.14) ? Math.sign(distance) : 0)
    delete node.dataset.dragging
    move(Math.max(0, Math.min(last, start.start + steps)))
  }

  function onKey(event, index) {
    const targets = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: banners.length - 1 }
    if (!Object.hasOwn(targets, event.key)) return
    event.preventDefault()
    const target = Math.min(banners.length - 1, Math.max(0, targets[event.key]))
    rail.current.children[target].focus({ preventScroll: true })
    move(Math.min(last, target))
  }

  return (
    <div className="wrap event-wrap" data-single={banners.length === 1}>
      <h2 id="events-title">{content.events.heading}</h2>
      <div
        ref={rail}
        className="event-rail"
        data-scrollable={last > 0}
        onPointerDown={startDrag}
        onPointerMove={updateDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={endDrag}
        onTouchStart={() => setEngaged(true)}
        onTouchEnd={() => setEngaged(false)}
        onTouchCancel={() => setEngaged(false)}
      >
        {banners.map((event, index) => (
          <button
            key={index}
            className="event-banner"
            aria-haspopup="dialog"
            onClick={(e) => {
              if (!dragged.current || e.detail === 0) openModal({ event })
            }}
            onKeyDown={(e) => onKey(e, index)}
          >
            {event.image && <img src={event.image} loading="lazy" draggable="false" alt="" />}
            <span className="event-copy">
              <span className="event-date">
                <Schedule event={event} />
              </span>
              <span className="event-name" data-long={event.title.length > 26}>
                {event.title || 'New event'}
              </span>
              {event.venue && (
                <span className="event-place">
                  <Icon name="location" />
                  <span>{event.venue}</span>
                </span>
              )}
              <span className="event-more">
                View details <Icon name="next" />
              </span>
            </span>
          </button>
        ))}
      </div>
      {last > 0 && (
        <div className="event-controls">
          {Array.from({ length: last + 1 }, (_, i) => (
            <button
              key={i}
              className="event-dot"
              aria-label={'Show event slide ' + (i + 1)}
              aria-current={position === i ? 'true' : undefined}
              onClick={() => move(i)}
            />
          ))}
          {automatic && (
            <button
              className="event-pause"
              aria-label={paused ? 'Play events' : 'Pause events'}
              onClick={() => setPaused(!paused)}
            >
              <Icon name={paused ? 'play' : 'pause'} />
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export default function Events(props) {
  const empty = content.banners.length === 0
  if (empty && props.preview !== 'events') return null
  return (
    <section id="events" aria-labelledby="events-title" aria-roledescription="carousel">
      {empty ? (
        <div className="wrap">
          <h2 id="events-title">{content.events.heading}</h2>
          <p>This section is hidden. Add or enable an event to display it.</p>
        </div>
      ) : (
        <Carousel {...props} />
      )}
    </section>
  )
}
