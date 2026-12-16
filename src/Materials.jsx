import { useLayoutEffect, useRef, useState } from 'react'
import { Icon } from './Shared.jsx'

const materials = [
  {
    title: 'Plastic',
    image: 'plastic',
    tint: '#e1f2f9',
    tilt: -6,
    bulk: false,
    items: 'PET water bottles, containers and other rigid plastics.',
    prep: 'Empty bottles and containers before setting them aside for pickup.',
  },
  {
    title: 'Paper',
    image: 'paper',
    tint: '#f3eee2',
    tilt: -8,
    bulk: false,
    items: 'Newspapers, old books and office paper.',
    prep: 'Stack dry paper together and keep it separate from wet waste.',
  },
  {
    title: 'Metal',
    image: 'metal',
    tint: '#e8eeed',
    tilt: -43,
    bulk: false,
    items: 'Aluminium cans, copper, iron and steel items.',
    prep: 'Group similar metals together. Flag any large or sharp pieces when you book.',
  },
  {
    title: 'Cardboard',
    image: 'cardboard',
    tint: '#f9e7cd',
    tilt: 15,
    bulk: false,
    items: 'Delivery boxes, cartons and corrugated packaging.',
    prep: 'Flatten empty boxes to save space and keep the cardboard dry.',
  },
  {
    title: 'Glass',
    image: 'glass',
    tint: '#e0f0df',
    tilt: -14,
    bulk: false,
    items: 'Glass drinks bottles, jars and other glass containers.',
    prep: 'Empty the containers and keep them separate. Call the team about broken glass.',
  },
  {
    title: 'E-waste',
    image: 'electronics',
    tint: '#e9e6f3',
    tilt: 10,
    bulk: false,
    items: 'Old phones, laptops, chargers, cables and electronics.',
    prep: 'Back up and erase personal data from your devices before collection.',
  },
  {
    title: 'Textiles',
    image: 'textiles',
    tint: '#f8e9dc',
    tilt: -8,
    bulk: false,
    items: 'Clothing, fabric offcuts and household linen.',
    prep: 'Keep clean, dry fabric together in a separate bag.',
  },
  {
    title: 'Bulk scrap',
    image: 'bulk',
    tint: '#e9efdb',
    tilt: 5,
    bulk: true,
    items: 'Larger loads from housing communities, shops, offices and other businesses.',
    prep: 'Tell us the kinds of material and approximate quantity so the team can coordinate collection.',
  },
]

// Measure the gap along with the card so paging follows the CSS breakpoints.
function cardStep(shelf) {
  return shelf.children[1].offsetLeft - shelf.children[0].offsetLeft
}

export default function Materials({ openModal, calm }) {
  const shelfRef = useRef(null)
  const progressRef = useRef(null)
  const [atStart, setAtStart] = useState(true)
  const [atEnd, setAtEnd] = useState(false)

  useLayoutEffect(() => {
    const shelf = shelfRef.current
    const progress = progressRef.current

    function updatePosition() {
      const { clientWidth, scrollWidth, scrollLeft } = shelf
      if (!clientWidth) return
      setAtStart(scrollLeft < 3)
      setAtEnd(scrollLeft >= scrollWidth - clientWidth - 3)
      progress.style.width = `${(100 * clientWidth) / scrollWidth}%`
      progress.style.transform = `translateX(${(100 * scrollLeft) / clientWidth}%)`
    }

    updatePosition()
    const resize = new ResizeObserver(updatePosition)
    resize.observe(shelf)
    resize.observe(shelf.firstElementChild)
    shelf.addEventListener('scroll', updatePosition, { passive: true })
    return () => {
      resize.disconnect()
      shelf.removeEventListener('scroll', updatePosition)
    }
  }, [])

  function page(direction) {
    const shelf = shelfRef.current
    const step = cardStep(shelf)
    const visible = Math.max(1, Math.round(shelf.clientWidth / step))
    shelf.scrollBy({
      left: direction * visible * step,
      behavior: calm ? 'instant' : 'smooth',
    })
  }

  function handleKeyDown(event) {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const shelf = event.currentTarget
    const cards = [...shelf.children]
    const current = cards.indexOf(event.target)
    const firstVisible = Math.round(shelf.scrollLeft / cardStep(shelf))
    let next
    switch (event.key) {
      case 'ArrowLeft':
        next = current < 0 ? firstVisible : current - 1
        break
      case 'ArrowRight':
        next = current < 0 ? firstVisible : current + 1
        break
      case 'Home':
        next = 0
        break
      case 'End':
        next = cards.length - 1
        break
      default:
        return
    }
    event.preventDefault()
    cards[Math.max(0, Math.min(next, cards.length - 1))].focus()
  }

  return (
    <section id="materials" aria-labelledby="materials-title">
      <div className="wrap">
        <div className="section-head reveal">
          <div>
            <div className="eyebrow">Materials</div>
            <h2 id="materials-title">What we collect</h2>
          </div>
          <div className="paging">
            <button
              type="button"
              className="round prev"
              aria-label="Previous materials"
              aria-controls="material-catalog"
              disabled={atStart}
              onClick={() => page(-1)}
            >
              <Icon name="next" />
            </button>
            <button
              type="button"
              className="round next"
              aria-label="Next materials"
              aria-controls="material-catalog"
              disabled={atEnd}
              onClick={() => page(1)}
            >
              <Icon name="next" />
            </button>
          </div>
        </div>
        <div
          className="catalog"
          id="material-catalog"
          role="region"
          aria-label="Recyclable materials"
          tabIndex={0}
          ref={shelfRef}
          onKeyDown={handleKeyDown}
        >
          {materials.map((material, index) => (
            <button
              key={material.image}
              type="button"
              className="material"
              style={{ '--order': index % 4, '--tint': material.tint, '--tilt': `${material.tilt}deg` }}
              aria-label={`View ${material.title.toLowerCase()} collection details`}
              aria-haspopup="dialog"
              onClick={() => openModal(material)}
            >
              <span className="sample">
                <img loading="lazy" src={`assets/${material.image}.webp`} alt="" />
              </span>
              <span className="material-label">
                {material.title}
                <span className="round">
                  <Icon name="plus" />
                </span>
              </span>
            </button>
          ))}
        </div>
        <div className="progress-track" aria-hidden="true">
          <div ref={progressRef} />
        </div>
      </div>
    </section>
  )
}
