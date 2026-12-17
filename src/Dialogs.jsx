import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Icon, Stage } from './Shared.jsx'
import PickupTruck from './PickupTruck.jsx'
import { EventDetails } from './Events.jsx'
import { content } from './data.js'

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
      {content.hero.bookingLabel}
    </button>
  )
}

function Booking() {
  const { hero, contact, pickupTel } = content
  return (
    <>
      <div className="booking-visual">
        <PickupTruck className="booking-truck" />
      </div>
      <div className="dialog-body">
        <h2 id="dialog-title">{hero.bookingLabel}</h2>
        <p>{contact.bookingText}</p>
        <a className="button primary" href={contact.appUrl} target="_blank" rel="noopener">
          <Icon name="store" />
          {contact.playLabel}
        </a>
        <a className="button outline" href={pickupTel}>
          <Icon name="call" />
          Call {contact.pickup}
        </a>
      </div>
    </>
  )
}

export function PartnerLink({ className, openModal }) {
  const { partnerUrl, partner } = content
  return partnerUrl ? (
    <a className={className} href={partnerUrl} target="_blank" rel="noopener">
      {partner.button}
    </a>
  ) : (
    <button className={className} aria-haspopup="dialog" onClick={() => openModal('partner')}>
      {partner.button}
    </button>
  )
}

function PartnerContact() {
  const { partner, contact, pickupTel } = content
  return (
    <div className="dialog-body registry">
      <h2 id="dialog-title">{partner.button}</h2>
      <p>{partner.contact}</p>
      <a className="button primary" href={pickupTel}>
        <Icon name="call" />
        Call {contact.pickup}
      </a>
      <a className="button outline" href={'mailto:' + contact.email + '?subject=GO%20SCRAP%20appointment'}>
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
        {image && <img src={image} alt="" />}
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
  const { founder } = content
  return (
    <div className="dialog-body founder-info">
      <img src={founder.image} alt={founder.name} />
      <div className="eyebrow">{founder.role}</div>
      <h2 id="dialog-title">{founder.name}</h2>
      <p>{founder.bio}</p>
      <blockquote>{founder.quote}</blockquote>
    </div>
  )
}

function Registry() {
  const { company } = content
  return (
    <div className="dialog-body registry">
      <div className="eyebrow">Company registry</div>
      <h2 id="dialog-title">{company.name}</h2>
      <dl>
        <dt>CIN</dt>
        <dd>{company.cin}</dd>
        <dt>GSTIN</dt>
        <dd>{company.gstin}</dd>
        <dt>D-U-N-S</dt>
        <dd>{company.duns}</dd>
        <dt>Udyam</dt>
        <dd>{company.udyam}</dd>
        <dt>DPIIT</dt>
        <dd>{company.dpiit}</dd>
      </dl>
      <p>{company.address}</p>
      <a className="button primary" href={company.certificate} target="_blank" rel="noopener">
        View DPIIT certificate
      </a>
    </div>
  )
}

function Upcycling() {
  const { upcycling, gallery } = content
  return (
    <div className="dialog-body gallery">
      <div className="eyebrow">{upcycling.label}</div>
      <h2 id="dialog-title">{upcycling.heading}</h2>
      {gallery.map(({ image, alt, caption }, index) => (
        <figure key={index}>
          {image && <img src={image} alt={alt} />}
          <figcaption>{caption}</figcaption>
        </figure>
      ))}
    </div>
  )
}

const stepDuration = 5400

function Walkthrough({ calm, openModal }) {
  const { steps } = content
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
  }, [current, playing, seek, steps])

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
            {steps.map((_, index) => (
              <button
                key={index}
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
  const isMaterial = typeof modal === 'object' && 'materialIndex' in modal
  const material = isMaterial && content.materials[modal.materialIndex]
  if (isMaterial && !material) return null
  const sheet = isMaterial ? 'item' : modal.event ? 'event' : modal
  const kind = sheet === 'film' || sheet === 'upcycling' ? sheet : `${sheet}-sheet`
  return (
    <DialogShell kind={kind} closeModal={closeModal}>
      {modal.event && <EventDetails event={modal.event} />}
      {isMaterial && <MaterialDetails material={material} openModal={openModal} />}
      {modal === 'booking' && <Booking />}
      {modal === 'partner' && <PartnerContact />}
      {modal === 'film' && <Walkthrough calm={calm} openModal={openModal} />}
      {modal === 'upcycling' && <Upcycling />}
      {modal === 'founder' && <Founder />}
      {modal === 'registry' && <Registry />}
    </DialogShell>
  )
}
