import { useLayoutEffect, useRef } from 'react'
import { Icon } from './Shared.jsx'
import { PartnerLink } from './Dialogs.jsx'
import { content } from './data.js'
import { watchViewport } from './motion.js'

export default function About({ openModal, calm }) {
  const { mission, founder, partner } = content
  const missionRef = useRef(null)
  const community = useRef(null)
  const stationery = useRef(null)
  const stool = useRef(null)
  const truck = useRef(null)

  useLayoutEffect(() => {
    if (calm) return
    const controller = new AbortController()
    const photos = [stationery.current, stool.current, truck.current]
    function progress(element) {
      const rect = element.getBoundingClientRect()
      return Math.max(0, Math.min(1, (innerHeight - rect.top) / (innerHeight + rect.height))) - 0.5
    }
    watchViewport(() => {
      const offset = progress(missionRef.current)
      const pan = progress(community.current)
      photos[0].style.translate = '0 ' + -68 * offset + 'px'
      photos[1].style.translate = '0 ' + 110 * offset + 'px'
      photos[2].style.translate = '0 ' + 8 * pan + '%'
    }, controller.signal)
    return () => {
      controller.abort()
      photos.forEach((photo) => {
        photo.style.translate = ''
      })
    }
  }, [calm])

  return (
    <>
      <section id="mission" ref={missionRef} aria-labelledby="mission-title">
        <div className="wrap mission-grid">
          <div className="photos reveal">
            <figure ref={stationery} className="photo primary-photo">
              <img loading="lazy" src={mission.image} alt={mission.imageAlt} />
            </figure>
            <figure ref={stool} className="photo small-photo">
              <img loading="lazy" src={mission.secondImage} alt={mission.secondAlt} />
            </figure>
            <img className="story-leaf" src="assets/leaf.webp" alt="" />
            <button
              className="button gallery-open"
              aria-haspopup="dialog"
              onClick={() => openModal('upcycling')}
            >
              <Icon name="plus" />
              {mission.galleryLabel}
            </button>
          </div>
          <div className="mission-copy reveal">
            <div className="eyebrow">{mission.label}</div>
            <h2 id="mission-title">
              {mission.heading}
              <br />
              <em>{mission.accent}</em>
            </h2>
            <p>{mission.paragraph}</p>
            <p>{mission.about}</p>
            <button className="founder" aria-haspopup="dialog" onClick={() => openModal('founder')}>
              <img loading="lazy" src={founder.image} alt="" />
              <span>
                <b>{mission.founderLabel}</b>
                <small>{founder.name}</small>
              </span>
              <span className="round">
                <Icon name="plus" />
              </span>
            </button>
          </div>
        </div>
      </section>
      <section id="community" ref={community} aria-labelledby="partner-title">
        <div className="partner-image">
          <img ref={truck} src={partner.image} loading="lazy" alt={partner.imageAlt} />
        </div>
        <div className="partner-copy reveal">
          <div className="eyebrow">{partner.label}</div>
          <h2 id="partner-title">
            {partner.heading} <em>{partner.accent}</em>
          </h2>
          <p>{partner.paragraph}</p>
          <PartnerLink className="button mint" openModal={openModal} />
        </div>
      </section>
    </>
  )
}
