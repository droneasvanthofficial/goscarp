import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import { configureContent } from './data.js'
import './style.css'
import './responsive.css'
import './pickup.css'

const root = createRoot(document.getElementById('root'))
function render(data, preview, selected) {
  configureContent(data, preview, selected)
  root.render(<StrictMode><App key={preview} preview={preview} selected={selected} /></StrictMode>)
}

if (window.parent !== window && location.search === '?cms-preview') {
  window.addEventListener('message', event => {
    if (event.origin !== location.origin || event.source !== parent || event.data?.type !== 'cms:preview') return
    render(event.data.content, event.data.target, event.data.selected)
  })
} else {
  render(JSON.parse(document.getElementById('site-content').textContent))
}
