import { Icon } from './Shared.jsx'
import { content } from './data.js'

function handleKeyDown(event) {
  if (event.altKey || event.ctrlKey || event.metaKey) return
  const grid = event.currentTarget
  const cards = [...grid.children]
  const current = cards.indexOf(event.target)
  const columns = Number(getComputedStyle(grid).getPropertyValue('--columns'))
  const targets = {
    ArrowLeft: current - 1,
    ArrowRight: current + 1,
    ArrowUp: current - columns,
    ArrowDown: current + columns,
    Home: 0,
    End: cards.length - 1,
  }
  if (!Object.hasOwn(targets, event.key)) return
  event.preventDefault()
  cards[targets[event.key]]?.focus()
}

export default function Materials({ openModal }) {
  const { collection, materials } = content
  return (
    <section id="materials" aria-labelledby="materials-title">
      <div className="wrap">
        <div className="section-head">
          <div className="eyebrow">{collection.label}</div>
          <h2 id="materials-title">{collection.heading}</h2>
        </div>
        <div className="catalog" role="region" aria-label="Recyclable materials" onKeyDown={handleKeyDown}>
          {materials.map((material, index) => (
            <button
              key={index}
              type="button"
              className="material"
              style={{ '--order': index % 4, '--tint': material.tint, '--tilt': `${material.tilt}deg` }}
              aria-label={`View ${material.title.toLowerCase()} collection details`}
              aria-haspopup="dialog"
              onClick={() => openModal({ materialIndex: index })}
            >
              <span className="sample">
                {material.image && <img loading="lazy" src={material.image} alt="" />}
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
      </div>
    </section>
  )
}
