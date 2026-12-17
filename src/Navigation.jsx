import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { AppLink, Brand, Icon } from './Shared.jsx'
import { content } from './data.js'
import { watchViewport } from './motion.js'

function Links({ current }) {
  return content.navigation.map(({ id, title }) => (
    <a key={id} href={'#' + id} aria-current={current === id ? 'location' : undefined}>
      {title}
    </a>
  ))
}

export function Header({ calm }) {
  const [expanded, setExpanded] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [current, setCurrent] = useState(null)
  const toggle = useRef(null)
  const header = useRef(null)

  useLayoutEffect(() => {
    const home = document.getElementById('home')
    const sections = content.navigation.map(({ id }) => document.getElementById(id))
    const controller = new AbortController()
    watchViewport(() => {
      setScrolled(scrollY >= Math.max(22, home.offsetHeight - innerHeight + 30))
      setCurrent(sections.findLast((el) => el.getBoundingClientRect().top <= innerHeight * 0.38)?.id)
    }, controller.signal)
    return () => controller.abort()
  }, [calm, content.navigation])

  useEffect(() => {
    if (!expanded) return
    // The desktop links precede the menu toggle in the tab order.
    if (toggle.current.matches(':focus-visible')) {
      header.current.querySelector('#nav a').focus({ preventScroll: true })
    }
    const controller = new AbortController()
    const { signal } = controller
    document.addEventListener(
      'pointerdown',
      (event) => {
        if (!header.current.contains(event.target)) setExpanded(false)
      },
      { signal },
    )
    document.addEventListener(
      'keydown',
      (event) => {
        if (event.key !== 'Escape') return
        setExpanded(false)
        toggle.current.focus()
      },
      { signal },
    )
    window.matchMedia('(min-width: 901px)').addEventListener('change', () => setExpanded(false), { signal })
    return () => controller.abort()
  }, [expanded])

  return (
    <header
      ref={header}
      id="masthead"
      className={(scrolled ? 'scrolled' : '') + (expanded ? ' menu-open' : '')}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setExpanded(false)
      }}
    >
      <div
        className="topbar"
        onClick={(event) => {
          if (event.target.closest('a')) setExpanded(false)
        }}
      >
        <Brand />
        <nav id="nav" aria-label="Main navigation">
          <Links current={current} />
        </nav>
        <AppLink />
        <button
          ref={toggle}
          className="round menu"
          aria-controls="nav"
          aria-label={expanded ? 'Close navigation' : 'Open navigation'}
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          <Icon name={expanded ? 'close' : 'menu'} />
        </button>
      </div>
    </header>
  )
}

export function Footer({ openModal, calm, toggleMotion }) {
  const { company, contact, pickupTel, officeTel } = content
  return (
    <footer>
      <div className="wrap">
        <div className="foot-main">
          <div className="foot-brand">
            <Brand />
            <p>
              An initiative by
              <br />
              {company.name}
            </p>
          </div>
          <div className="foot-links">
            <b>Explore</b>
            <Links />
          </div>
          <div className="foot-links">
            <b>Contact us</b>
            <a href={pickupTel}>Pickup &nbsp; {contact.pickup}</a>
            <a href={officeTel}>Office &nbsp; {contact.office}</a>
            <a href={'mailto:' + contact.email}>{contact.email}</a>
          </div>
          <AppLink />
        </div>
        <div className="foot-bottom">
          <span>{company.copyright}</span>
          <button aria-haspopup="dialog" onClick={() => openModal('registry')}>
            Company registry
          </button>
          <button className="motion-link" onClick={toggleMotion}>
            {calm ? 'Enable motion' : 'Pause motion'}
          </button>
        </div>
      </div>
    </footer>
  )
}
