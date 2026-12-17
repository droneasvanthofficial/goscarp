import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { fields, fieldError } from '../cms/schema.js'
import { Tool } from './Icons.jsx'

export default function Preview({ content, target, selected, expanded, setExpanded }) {
  const [mobile, setMobile] = useState(false)
  const [scale, setScale] = useState(1)
  const host = useRef(null)
  const frame = useRef(null)
  const dialog = useRef(null)
  const width = mobile ? 390 : 1180
  const height = mobile ? 844 : 840

  function refresh() {
    const contact = { ...content.contact }
    for (const key of ['appUrl', 'partnerUrl']) {
      if (fieldError(fields.contact[key], contact[key])) contact[key] = ''
    }
    const banners = content.banners.map(event => ({
      ...event,
      url: fieldError(fields.banners.url, event.url) ? '' : event.url,
      image: fieldError(fields.banners.image, event.image) ? '' : event.image,
    }))
    frame.current?.contentWindow.postMessage({
      type: 'cms:preview', content: { ...content, contact, banners }, target, selected,
    }, location.origin)
  }

  useEffect(refresh, [content, target, selected, expanded])
  useLayoutEffect(() => {
    if (expanded) dialog.current.showModal()
    const observer = new ResizeObserver(([{ contentRect }]) => {
      setScale(Math.min(contentRect.width / width, contentRect.height / height, 1))
    })
    observer.observe(host.current)
    return () => observer.disconnect()
  }, [width, height, expanded])

  const preview = <>
    <div className="preview-bar">
      <h2><span className="live-dot" />Live preview</h2>
      <div className="switch">
        <Tool label="Desktop preview" icon="desktop" aria-pressed={!mobile} onClick={() => setMobile(false)} />
        <Tool label="Mobile preview" icon="mobile" aria-pressed={mobile} onClick={() => setMobile(true)} />
      </div>
      <Tool icon={expanded ? 'close' : 'expand'} label={expanded ? 'Close preview' : 'Expand preview'}
        onClick={() => setExpanded(!expanded)} />
    </div>
    <div className="canvas" ref={host}>
      <div className="screen" style={{ width: width * scale, height: height * scale }}>
        <iframe title="Website preview" ref={frame} onLoad={refresh} src="../?cms-preview"
          width={width} height={height} style={{ transform: 'scale(' + scale + ')' }} />
      </div>
    </div>
  </>

  if (expanded) return <dialog aria-label="Live preview" className="preview full" ref={dialog}
    onCancel={() => setExpanded(false)}>{preview}</dialog>
  return <aside className="preview">{preview}</aside>
}
