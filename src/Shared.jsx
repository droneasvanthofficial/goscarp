import { content } from './data.js'
import PickupTruck from './PickupTruck.jsx'

export function Icon({ name, className = 'icon' }) {
  return (
    <svg className={className} aria-hidden="true">
      <use href={'#i-' + name} />
    </svg>
  )
}

export function Brand() {
  return (
    <a href="#home" className="brand" aria-label="GO SCRAP home">
      <img src="assets/mark.png" alt="" />
      GO SCRAP
    </a>
  )
}

export function AppLink() {
  const { appUrl, appLabel } = content.contact
  return (
    <a className="button app" href={appUrl} target="_blank" rel="noopener">
      <Icon name="store" />
      {appLabel}
    </a>
  )
}

export function Stage({ step, ref }) {
  return (
    <div className="stage" ref={ref} data-scene={step} aria-hidden="true">
      <div className="halo" />
      <span className="ring r1" />
      <span className="ring r2" />
      <div className="scene schedule">
        <div className="phone">
          <img src="assets/app-6.webp" alt="" />
        </div>
        <img className="prop one" src="assets/plastic.webp" alt="" />
        <img className="prop two" src="assets/cardboard.webp" alt="" />
      </div>
      <div className="scene collect">
        <PickupTruck className="truck" />
        <img className="prop one" src="assets/leaf.webp" alt="" />
        <img className="prop two" src="assets/leaf.webp" alt="" />
      </div>
      <div className="scene earn">
        <img className="coin" src="assets/coin.webp" alt="" />
        <img className="prop one" src="assets/coin.webp" alt="" />
        <img className="prop two" src="assets/coin.webp" alt="" />
        <Icon name="spark" className="glint" />
      </div>
    </div>
  )
}
