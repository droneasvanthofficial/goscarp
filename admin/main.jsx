import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { validateContent, fields, fieldError, withEvents } from '../cms/schema.js'
import { Icon, Tool } from './Icons.jsx'
import { FieldGroup, Collection } from './Fields.jsx'
import { request } from './api.js'
import Preview from './Preview.jsx'
import './style.css'

const sections = [
  { group: 'hero', name: 'Homepage', icon: 'home', target: 'home' },
  { group: 'events', name: 'Events', icon: 'calendar', target: 'events', list: 'banners' },
  { group: 'how', name: 'How it works', icon: 'steps', target: 'how', list: 'steps' },
  { group: 'collection', name: 'Materials', icon: 'materials', target: 'materials', list: 'materials' },
  { group: 'mission', name: 'Our mission', icon: 'leaf', target: 'mission' },
  { group: 'founder', name: 'Founder', icon: 'person', target: 'founder' },
  { group: 'upcycling', name: 'Upcycling', icon: 'gallery', target: 'upcycling', list: 'gallery' },
  { group: 'partner', name: 'Partnerships', icon: 'people', target: 'community' },
  { group: 'contact', name: 'Contact & links', icon: 'link', target: 'footer' },
  { group: 'company', name: 'Company details', icon: 'company', target: 'registry' },
  { group: 'meta', name: 'Search settings', icon: 'search', target: 'home' },
]
const findSection = () => sections.find(s => location.hash === '#' + s.group) || sections[0]

function Brand() {
  return <div className="brand"><img src="../assets/mark.png" alt="" />GO SCRAP</div>
}

const draftKey = version => 'gs-draft-' + version
function loadDraft({ version, content }) {
  try {
    const draft = JSON.parse(localStorage.getItem(draftKey(version)))
    if (draft) return withEvents(draft)
  } catch { /* Storage may be unavailable. */ }
  return content
}

function hasErrors(data, { group, list }) {
  return [group, list].filter(Boolean).some(key => {
    const rows = key === list ? data[key] : [data[key]]
    return rows.some(row => Object.entries(fields[key]).some(([k, spec]) => fieldError(spec, row[k])))
  })
}

function Editor({ initial, session, setSession }) {
  const [section, setSection] = useState(findSection)
  const [selected, setSelected] = useState(null)
  const [published, setPublished] = useState(initial)
  const [draft, setDraft] = useState(() => loadDraft(initial))
  const [undo, setUndo] = useState([])
  const [redo, setRedo] = useState([])
  const [expanded, setExpanded] = useState(false)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [invalid, setInvalid] = useState(false)
  const [stored, setStored] = useState(true)
  const [success, setSuccess] = useState(false)
  const { group, name, list } = section
  const dirty = JSON.stringify(draft) !== JSON.stringify(published.content)

  useEffect(() => {
    const change = () => {
      setSection(findSection())
      setSelected(null)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])

  useEffect(() => {
    try {
      const key = draftKey(published.version)
      if (dirty) localStorage.setItem(key, JSON.stringify(draft))
      else localStorage.removeItem(key)
      setStored(true)
    } catch {
      setStored(false)
    }
  }, [draft, published, dirty])

  useEffect(() => {
    if (!success) return
    const timer = setTimeout(() => setSuccess(false), 4500)
    return () => clearTimeout(timer)
  }, [success])

  function edit(next) {
    setUndo([...undo.slice(-59), draft])
    setRedo([])
    setDraft(next)
    setError('')
    setSuccess(false)
  }

  function travel(from, setFrom, to, setTo) {
    setDraft(from.at(-1))
    setFrom(from.slice(0, -1))
    setTo([...to, draft])
    setError('')
  }

  function reset(snapshot) {
    setPublished(snapshot)
    setDraft(snapshot.content)
    setInvalid(false)
    setUndo([])
    setRedo([])
    setError('')
  }

  function failed(err) {
    if (err.status === 401) setSession({ authenticated: false, passwordRequired: true })
    else setError(err.message)
  }

  async function publish() {
    const message = validateContent(draft)
    if (message) {
      setInvalid(true)
      const problem = sections.find(s => hasErrors(draft, s))
      if (problem) location.hash = problem.group
      setError(message)
      return
    }
    setBusy('Publishing')
    try {
      const next = await request('content', 'PUT', { content: draft, version: published.version })
      reset(next)
      try { localStorage.removeItem(draftKey(published.version)) } catch { /* Storage disabled */ }
      setSuccess(true)
    } catch (err) {
      failed(err)
    } finally {
      setBusy('')
    }
  }

  async function upload(file, change) {
    setBusy('Uploading')
    setError('')
    try {
      if (file.size > 5 * 1024 * 1024) throw new Error('Choose an image smaller than 5 MB.')
      const bitmap = await createImageBitmap(file).catch(() => null)
      if (!bitmap) throw new Error('The image could not be opened. Choose another file.')
      bitmap.close()
      const { path } = await request('upload', 'POST', file)
      change(path)
    } catch (err) {
      failed(err)
    } finally {
      setBusy('')
    }
  }

  function links(start, end) {
    return sections.slice(start, end).map(s =>
      <a key={s.group} href={'#' + s.group} aria-current={group === s.group ? 'page' : undefined}>
        <Icon name={s.icon} />{s.name}
        {s.list && s.list !== 'steps' && <span className="count">{draft[s.list].length}</span>}
      </a>)
  }

  const status = busy ? busy + '…' : !dirty ? 'Published' : stored ? 'Draft saved' : 'Unsaved draft'
  const props = { upload, showErrors: invalid }
  return <div className="workspace">
    <header>
      <Brand />
      <div className="toolbar">
        <div className="crumb"><Icon name="file" />Content editor<Icon name="right" /><strong>{name}</strong></div>
        <span className={'status' + (dirty ? ' draft' : '')} role="status"
          title={dirty && stored ? 'Draft saved in this browser' : undefined}>{status}</span>
        <div className="history">
          <Tool icon="undo" label="Undo" disabled={!undo.length || !!busy} onClick={() => travel(undo, setUndo, redo, setRedo)} />
          <Tool icon="redo" label="Redo" disabled={!redo.length || !!busy} onClick={() => travel(redo, setRedo, undo, setUndo)} />
        </div>
        <button className="secondary mobile-preview" onClick={() => setExpanded(true)}><Icon name="eye" />Preview</button>
        <button className="primary" onClick={publish} disabled={!dirty || !!busy}><Icon name="publish" />Publish</button>
      </div>
    </header>
    <nav aria-label="Edit website">
      <div className="category">Page sections</div>{links(0, 8)}
      <div className="category">Site settings</div>{links(8)}
      <div className="nav-bottom">
        <a href="../" target="_blank" rel="noopener">View website<Icon name="external" /></a>
        {session.passwordRequired && <button onClick={async () => {
          try { setSession(await request('logout', 'POST')) } catch (err) { failed(err) }
        }}><Icon name="logout" />Sign out</button>}
      </div>
    </nav>
    <main>
      <div className="editing">
        <div className="heading">
          <h1>{name}</h1>
          {dirty && <button disabled={!!busy} className="discard" onClick={() => {
            if (confirm('Discard all unpublished changes and restore the published website?')) reset(published)
          }}>Discard draft</button>}
        </div>
        <fieldset key={group} disabled={!!busy}>
          <FieldGroup {...props} group={group} data={draft[group]} change={value => edit({ ...draft, [group]: value })} />
          {list && <Collection {...props} group={list} rows={draft[list]} open={selected} setOpen={setSelected}
            change={rows => edit({ ...draft, [list]: rows })} />}
        </fieldset>
      </div>
      <Preview target={section.target} selected={selected} content={draft} expanded={expanded} setExpanded={setExpanded} />
    </main>
    {(error || success || (dirty && !stored)) && <div role="alert" className={'notice' + (success ? ' success' : '')}>
      {success ? <><Icon name="check" />Changes published.<a href="../" target="_blank" rel="noopener">View site</a></>
        : error || 'Draft storage is unavailable. Publish before closing this tab.'}
      {(error || success) && <Tool icon="close" label="Dismiss" onClick={() => { setSuccess(false); setError('') }} />}
    </div>}
  </div>
}

function App() {
  const [session, setSession] = useState(null)
  const [initial, setInitial] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    request('session').then(setSession).catch(err => setError(err.message))
  }, [])
  useEffect(() => {
    if (session?.authenticated) request('content').then(setInitial).catch(err => setError(err.message))
    else setInitial(null)
  }, [session])

  async function login(event) {
    event.preventDefault()
    setError('')
    const password = new FormData(event.target).get('password')
    try { setSession(await request('login', 'POST', { password })) }
    catch (err) { setError(err.message) }
  }

  if (session?.authenticated && initial) return <Editor initial={initial} session={session} setSession={setSession} />
  return <div className="gate">
    <form onSubmit={login}>
      <Brand />
      <h1>Content editor</h1>
      {session?.authenticated === false ? <>
        <label htmlFor="password">Editor password</label>
        <input type="password" id="password" name="password" autoComplete="current-password" required />
        <button className="primary">Sign in</button>
      </> : !error && <p>Loading website…</p>}
      {error && <p role="alert" className="invalid">{error}</p>}
      <a href="../">View website <Icon name="external" /></a>
    </form>
  </div>
}

createRoot(document.getElementById('root')).render(<App />)
