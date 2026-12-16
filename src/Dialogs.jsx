import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Icon, Stage } from './Shared.jsx'
import { steps, appUrl, partnerUrl, pickupTel, email } from './data.js'

function DialogShell({ kind, closeModal, children }) {
  const dialog = useRef(null)
  const closeButton = useRef(null)

  // Keep one native dialog open across detail → booking transitions so the
  // browser returns focus to the original trigger when the flow ends.
  useLayoutEffect(() => {
    const element = dialog.current
    const opener = document.activeElement
    element.showModal()
    return () => {
      element.close()
      if (opener?.isConnected) opener.focus({ preventScroll: true })
    }
  }, [])

  useLayoutEffect(() => {
    dialog.current.scrollTop = 0
    closeButton.current.focus({ preventScroll: true })
  }, [kind])

  return (
    <dialog
      id="modal"
      ref={dialog}
      className={kind}
      aria-labelledby="dialog-title"
      onCancel={(event) => {
        event.preventDefault()
        closeModal()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) closeModal()
      }}
    >
      <div className="dialog-wrap">
        <button ref={closeButton} className="round close" aria-label="Close" onClick={closeModal}>
          <Icon name="close" />
        </button>
        <div id="dialog-content">{children}</div>
      </div>
    </dialog>
  )
}

function PickupButton({ openModal }) {
  return (
    <button className="button primary" onClick={() => openModal('booking')}>
      <Icon name="truck" />
      Book a pickup
    </button>
  )
}

function Booking() {
  return (
    <>
      <div className="booking-visual">
        <img src="assets/van.webp" alt="" />
      </div>
      <div className="dialog-body">
        <h2 id="dialog-title">Book a pickup</h2>
        <p>Choose a time in the GO SCRAP Android app or call our Chennai pickup team, available 24/7.</p>
        <a className="button primary" href={appUrl} target="_blank" rel="noopener">
          <Icon name="store" />
          Get it on Google Play
        </a>
        <a className="button outline" href={pickupTel}>
          <Icon name="call" />
          Call +91 70926 16326
        </a>
      </div>
    </>
  )
}

export function PartnerLink({ className, openModal }) {
  return partnerUrl ? (
    <a className={className} href={partnerUrl} target="_blank" rel="noopener">
      Request an appointment
    </a>
  ) : (
    <button className={className} aria-haspopup="dialog" onClick={() => openModal('partner')}>
      Request an appointment
    </button>
  )
}

function PartnerContact() {
  return (
    <div className="dialog-body registry">
      <h2 id="dialog-title">Request an appointment</h2>
      <p>
        Call or email the Chennai team with your community or business name, the type of scrap and your
        preferred pickup date. The team will confirm a time with you.
      </p>
      <a className="button primary" href={pickupTel}>
        <Icon name="call" />
        Call +91 70926 16326
      </a>
      <a className="button outline" href={'mailto:' + email + '?subject=GO%20SCRAP%20appointment'}>
        Email GO SCRAP
      </a>
    </div>
  )
}

function MaterialDetails({ material, openModal }) {
  const { title, image, tint, items, prep, bulk } = material
  return (
    <>
      <div className="material-visual" style={{ '--tint': tint }}>
        <img src={`assets/${image}.webp`} alt="" />
      </div>
      <div className="dialog-body">
        <h2 id="dialog-title">{title}</h2>
        <p>
          {items} {prep}
        </p>
        {bulk ? (
          <PartnerLink className="button primary" openModal={openModal} />
        ) : (
          <PickupButton openModal={openModal} />
        )}
      </div>
    </>
  )
}

function Founder() {
  return (
    <div className="dialog-body founder-info">
      <img src="assets/founder.webp" alt="Nithish Kumar Kavidoss" />
      <div className="eyebrow">Founder &amp; Chairman</div>
      <h2 id="dialog-title">Nithish Kumar Kavidoss</h2>
      <p>
        Nithish, also known as Nithu, founded GO SCRAP to make recycling a habit in every household. His
        vision for Zovial connects doorstep collection with fair rewards and neighbourhood education.
      </p>
      <blockquote>
        “A cleaner planet isn't built by a single giant leap. It is built by millions of small handoffs at
        millions of front doors.”
      </blockquote>
    </div>
  )
}

function Registry() {
  return (
    <div className="dialog-body registry">
      <div className="eyebrow">Company registry</div>
      <h2 id="dialog-title">Zovial Imperium Private Limited</h2>
      <dl>
        <dt>CIN</dt>
        <dd>U46909TN2026PTC191132</dd>
        <dt>GSTIN</dt>
        <dd>33AACCZ9515A1ZK</dd>
        <dt>D-U-N-S</dt>
        <dd>772356468</dd>
        <dt>Udyam</dt>
        <dd>UDYAM-TN-02-0470604</dd>
        <dt>DPIIT</dt>
        <dd>DIPP270780</dd>
      </dl>
      <p>No. 10 Ramanujakodam St., 2nd Floor, Old Washermenpet, Chennai, Tamil Nadu 600021, India.</p>
      <a className="button primary" href="assets/certificate.png" target="_blank" rel="noopener">
        View DPIIT certificate
      </a>
    </div>
  )
}

function Upcycling() {
  return (
    <div className="dialog-body gallery">
      <div className="eyebrow">Upcycling</div>
      <h2 id="dialog-title">Made from scrap</h2>
      <figure>
        <img src="assets/stationery-kit.webp" alt="GO SCRAP stationery set" />
        <figcaption>Recycled paper finds a place on the desk in notebooks and stationery.</figcaption>
      </figure>
      <figure>
        <img src="assets/cork-figures.webp" alt="Miniature figures suspended from key rings" />
        <figcaption>Used corks become hand-painted keychains.</figcaption>
      </figure>
      <figure>
        <img src="assets/stool.webp" alt="Stool with a recycling symbol on its seat" />
        <figcaption>Recovered material gives this stool a new seat.</figcaption>
      </figure>
      <figure>
        <img src="assets/crafts.webp" alt="Craft display with upcycled desk organisers" />
        <figcaption>Offcuts and packaging become colourful desk organisers.</figcaption>
      </figure>
    </div>
  )
}

const stepDuration = 5400

function Walkthrough({ calm, openModal }) {
  const [current, setCurrent] = useState(0)
  const [status, setStatus] = useState(calm ? 'paused' : 'playing')
  const elapsed = useRef(0)
  const reel = useRef(null)
  const playing = status === 'playing'

  const seek = useCallback((index) => {
    elapsed.current = 0
    reel.current.style.setProperty('--done', 0)
    setCurrent(index)
    setStatus((previous) => (previous === 'finished' ? 'paused' : previous))
  }, [])

  useEffect(() => {
    if (calm) setStatus((previous) => (previous === 'playing' ? 'paused' : previous))
  }, [calm])

  // Update just the active progress bar per frame. React renders the next
  // scene only when a step finishes or the visitor uses a control.
  useLayoutEffect(() => {
    if (!playing) return
    let frame
    let last = performance.now()
    function tick(now) {
      elapsed.current += Math.min(80, Math.max(0, now - last))
      last = now
      const progress = Math.min(1, elapsed.current / stepDuration)
      reel.current.style.setProperty('--done', progress)
      if (progress < 1) frame = requestAnimationFrame(tick)
      else if (current + 1 < steps.length) seek(current + 1)
      else setStatus('finished')
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [current, playing, seek])

  function togglePlayback() {
    if (status === 'finished') seek(0)
    setStatus(playing ? 'paused' : 'playing')
  }

  const action = playing ? 'Pause' : status === 'finished' ? 'Replay' : 'Play'
  return (
    <>
      <div className="film-top">
        <Stage step={current} />
      </div>
      <div className="dialog-body">
        <div aria-live="polite" aria-atomic="true">
          <h2 id="dialog-title">{steps[current].title}</h2>
          <p>{steps[current].detail}</p>
        </div>
        <PickupButton openModal={openModal} />
        <div className="film-controls">
          <button className="round transport" aria-label={`${action} walkthrough`} onClick={togglePlayback}>
            <Icon name={playing ? 'pause' : 'play'} />
          </button>
          <div className="reel" ref={reel}>
            {steps.map(({ title }, index) => (
              <button
                key={title}
                aria-label={`Show step ${index + 1}`}
                aria-pressed={index === current}
                onClick={() => seek(index)}
                style={{ '--done': index === current ? undefined : Number(index < current) }}
              >
                <span />
              </button>
            ))}
          </div>
          <button
            className="round advance"
            aria-label="Next step"
            onClick={() => seek((current + 1) % steps.length)}
          >
            <Icon name="next" />
          </button>
        </div>
      </div>
    </>
  )
}

export default function Dialogs({ modal, openModal, closeModal, calm }) {
  if (!modal) return null
  const isMaterial = typeof modal === 'object'
  const sheet = isMaterial ? 'item' : modal
  const kind = sheet === 'film' || sheet === 'upcycling' ? sheet : `${sheet}-sheet`
  return (
    <DialogShell kind={kind} closeModal={closeModal}>
      {isMaterial && <MaterialDetails material={modal} openModal={openModal} />}
      {modal === 'booking' && <Booking />}
      {modal === 'partner' && <PartnerContact />}
      {modal === 'film' && <Walkthrough calm={calm} openModal={openModal} />}
      {modal === 'upcycling' && <Upcycling />}
      {modal === 'founder' && <Founder />}
      {modal === 'registry' && <Registry />}
    </DialogShell>
  )
}
