import { useLayoutEffect, useRef } from 'react'
import { Icon } from './Shared.jsx'
import { PartnerLink } from './Dialogs.jsx'
import { watchViewport } from './motion.js'

export default function About({ openModal, calm }) {
  const mission = useRef(null)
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
      const offset = progress(mission.current)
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
      <section id="mission" ref={mission} aria-labelledby="mission-title">
        <div className="wrap mission-grid">
          <div className="photos reveal">
            <figure ref={stationery} className="photo primary-photo">
              <img
                loading="lazy"
                src="assets/stationery-kit.webp"
                alt="GO SCRAP notebooks and stationery made from recycled material"
              />
            </figure>
            <figure ref={stool} className="photo small-photo">
              <img loading="lazy" src="assets/stool.webp" alt="A stool made with recovered materials" />
            </figure>
            <img className="story-leaf" src="assets/leaf.webp" alt="" />
            <button
              className="button gallery-open"
              aria-haspopup="dialog"
              onClick={() => openModal('upcycling')}
            >
              <Icon name="plus" />
              Explore upcycling
            </button>
          </div>
          <div className="mission-copy reveal">
            <div className="eyebrow">Our mission</div>
            <h2 id="mission-title">
              More use out of
              <br />
              <em>everyday things.</em>
            </h2>
            <p>
              Old paper can come back as a notebook. Discarded material can become a stool. We want every
              household in Chennai to have a simple way to keep useful resources out of landfill.
            </p>
            <p>
              GO SCRAP is a doorstep recycling service from Zovial Imperium Private Limited. We bring
              collection, digital weighing and instant rewards to your home.
            </p>
            <button className="founder" aria-haspopup="dialog" onClick={() => openModal('founder')}>
              <img loading="lazy" src="assets/founder.webp" alt="" />
              <span>
                <b>Meet the founder</b>
                <small>Nithish Kumar Kavidoss</small>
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
          <img ref={truck} src="assets/truck.webp" loading="lazy" alt="GO SCRAP’s collection vehicle" />
        </div>
        <div className="partner-copy reveal">
          <div className="eyebrow">Partner with us</div>
          <h2 id="partner-title">
            Bring recycling to <em>your community.</em>
          </h2>
          <p>
            Organising a collection for an apartment association or a business? Work with our Chennai team to
            plan a pickup, coordinate bulk scrap and help residents sort materials.
          </p>
          <PartnerLink className="button mint" openModal={openModal} />
        </div>
      </section>
    </>
  )
}
