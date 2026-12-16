import { useEffect, useState } from 'react'
import { IconDefs } from './IconDefs.jsx'
import { Header, Footer } from './Navigation.jsx'
import Hero from './Hero.jsx'
import HowItWorks from './HowItWorks.jsx'
import Materials from './Materials.jsx'
import About from './About.jsx'
import Dialogs from './Dialogs.jsx'
import { useMotion, useReveals } from './motion.js'

const detailLinks = ['founder', 'registry', 'upcycling']

export default function App() {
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
    followHash()
    window.addEventListener('hashchange', followHash)
    return () => window.removeEventListener('hashchange', followHash)
  }, [])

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
        <HowItWorks calm={calm} />
        <Materials calm={calm} openModal={setModal} />
        <About calm={calm} openModal={setModal} />
      </main>
      <Footer calm={calm} toggleMotion={toggleMotion} openModal={setModal} />
      <Dialogs modal={modal} calm={calm} openModal={setModal} closeModal={closeModal} />
    </>
  )
}
