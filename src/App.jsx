import { useEffect, useState } from 'react'
import { IconDefs } from './IconDefs.jsx'
import { Header, Footer } from './Navigation.jsx'
import Hero from './Hero.jsx'
import Events from './Events.jsx'
import HowItWorks from './HowItWorks.jsx'
import Materials from './Materials.jsx'
import About from './About.jsx'
import Dialogs from './Dialogs.jsx'
import { useMotion, useReveals } from './motion.js'

const detailLinks = ['founder', 'registry', 'upcycling']

export default function App({ preview, selected }) {
  const [modal, setModal] = useState(null)
  const { calm, toggleMotion } = useMotion()
  useReveals()

  // Preserve inbound links to sections that became dialogs in the redesign.
  useEffect(() => {
    function followHash(event) {
      const id = location.hash.slice(1)
      if (detailLinks.includes(id)) setModal(id)
      else {
        setModal(null)
        // A direct navigation may reach the fragment before React mounts.
        if (id === 'vision' || (!event && id && !window.scrollY)) {
          document.getElementById(id === 'vision' ? 'mission' : id)?.scrollIntoView({ behavior: 'instant' })
        }
      }
    }
    if (preview) {
      const dialog = detailLinks.includes(preview)
      const section = preview === 'registry' || preview === 'footer' ? 'footer' : '#' + (dialog ? 'mission' : preview)
      // Keep the editor itself still when moving inside the preview frame.
      const node = document.querySelector(section)
      if (node) window.scrollTo({ top: node.getBoundingClientRect().top + window.scrollY - 70, behavior: 'instant' })
      setModal(dialog ? preview : null)
    } else {
      followHash()
      // A visitor can follow the materials link while the guide above it is still reflowing.
      document.fonts.ready.then(() => {
        if (location.hash !== '#materials') return
        const section = document.getElementById('materials')
        if (section && Math.abs(section.getBoundingClientRect().top) < 160) {
          section.scrollIntoView({ behavior: 'instant' })
        }
      })
    }
    window.addEventListener('hashchange', followHash)
    return () => window.removeEventListener('hashchange', followHash)
  }, [preview])

  useEffect(() => {
    if (selected == null) return
    if (preview === 'how') document.querySelectorAll('.step')[selected]?.click()
    if (preview === 'materials') {
      const card = document.querySelectorAll('.material')[selected]
      if (card) {
        const { top, bottom } = card.getBoundingClientRect()
        if (bottom > window.innerHeight) window.scrollBy({ top: bottom - window.innerHeight + 16, behavior: 'instant' })
        else if (top < 70) window.scrollBy({ top: top - 86, behavior: 'instant' })
      }
    }
    if (preview === 'upcycling' && modal === 'upcycling') {
      const frame = requestAnimationFrame(() => {
        const figure = document.querySelectorAll('.gallery figure')[selected]
        if (figure) document.querySelector('#modal').scrollTop = selected ? figure.offsetTop : 0
      })
      return () => cancelAnimationFrame(frame)
    }
  }, [preview, selected, modal])

  function closeModal() {
    setModal(null)
    if (detailLinks.includes(location.hash.slice(1))) {
      history.replaceState(history.state, '', location.pathname + location.search)
    }
  }

  return (
    <>
      <IconDefs />
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Header calm={calm} />
      <main id="main">
        <Hero calm={calm} toggleMotion={toggleMotion} openModal={setModal} />
        <Events calm={calm} preview={preview} openModal={setModal} modal={modal} />
        <HowItWorks calm={calm} />
        <Materials openModal={setModal} />
        <About calm={calm} openModal={setModal} />
      </main>
      <Footer calm={calm} toggleMotion={toggleMotion} openModal={setModal} />
      <Dialogs modal={modal} calm={calm} openModal={setModal} closeModal={closeModal} />
    </>
  )
}
