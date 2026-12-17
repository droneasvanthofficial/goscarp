import { useId, useRef, useState } from 'react'
import { collections, fields, fieldError } from '../cms/schema.js'
import { Icon, Tool } from './Icons.jsx'

function Field({ spec, value, change, upload, showErrors }) {
  const { label, type, max, hint } = spec
  const id = useId()
  const [touched, setTouched] = useState(false)
  const file = useRef(null)
  const error = (showErrors || touched) && fieldError(spec, value)
  const props = {
    id, value, 'aria-label': label, 'aria-invalid': !!error, 'aria-describedby': error || hint ? id + '-help' : undefined,
    onBlur: () => setTouched(true),
    onChange: e => change(type === 'range' ? Number(e.target.value) : e.target.value),
    maxLength: max,
  }

  if (type === 'checkbox') return <label className="checkbox">
    <input type="checkbox" checked={value} onChange={e => change(e.target.checked)} />{label}
  </label>
  return <div className={'field ' + type}>
    <div className="field-top">
      <label htmlFor={id}>{label}</label>
      {['text', 'textarea'].includes(type) && <span className="limit">{value.length} / {max}</span>}
      {type === 'range' && <span>{value}°</span>}
    </div>
    {type === 'image' ?
      <div className="upload">
        {value && <img src={'../' + value} alt="" />}
        <div>
          <input ref={file} type="file" hidden accept="image/jpeg,image/png,image/webp"
            onChange={e => {
              if (e.target.files.length) upload(e.target.files[0], change)
              e.target.value = ''
            }} />
          <button className="secondary" id={id} onClick={() => file.current.click()}>
            <Icon name="upload" />{value ? 'Replace image' : 'Upload image'}
          </button>
          <small>PNG, JPG or WebP up to 5 MB</small>
        </div>
      </div> :
      type === 'textarea' ? <textarea {...props} rows={max > 300 ? 5 : max <= 65 ? 2 : 3} /> :
      type === 'range' ? <input {...props} type="range" min="-90" max="90" /> :
      <input {...props} type={type} />}
    {(error || hint) && <small id={id + '-help'} className={error ? 'invalid' : ''}>{error || hint}</small>}
  </div>
}

export function FieldGroup({ group, data, change, ...rest }) {
  return <div className="fields">
    {Object.entries(fields[group]).map(([key, spec]) =>
      <Field key={key} spec={spec} value={data[key]} change={value => change({ ...data, [key]: value })} {...rest} />
    )}
  </div>
}

const emptyRows = {
  banners: { title: '', image: '', venue: '', date: '', time: '', description: '', url: '', enabled: true, example: false },
  materials: { title: '', image: '', tint: '#e1f2f9', tilt: 0, bulk: false, items: '', prep: '' },
  gallery: { image: '', alt: '', caption: '' },
}

export function Collection({ group, rows, change, open, setOpen, ...rest }) {
  const { name, min, max } = collections[group]
  const fixed = min === max
  const editable = !fixed && rows.length > min

  function move(index, to) {
    const next = [...rows]
    next.splice(to, 0, ...next.splice(index, 1))
    change(next)
    setOpen(to)
  }

  function add() {
    change([...rows, { ...emptyRows[group] }])
    setOpen(rows.length)
    requestAnimationFrame(() => document.querySelector('.entry.open')?.scrollIntoView({ block: 'start' }))
  }

  return <div className="list">
    <div className="list-head">
      <h2>{fixed ? 'Pickup steps' : name + 's'} <span>{rows.length}</span></h2>
      {!fixed && <button className="secondary" disabled={rows.length >= max} onClick={add}>
        <Icon name="plus" />Add {name.toLowerCase()}
      </button>}
    </div>
    {group === 'banners' && <small>Add an event or edit a sample and clear “Sample event only”. Publishing a real event hides all samples. Leave the list empty to hide this section.</small>}
    {rows.map((row, index) => {
      const selected = open === index
      const label = row.title || row.alt || 'New ' + name.toLowerCase()
      const invalid = rest.showErrors && Object.entries(fields[group]).some(([key, spec]) => fieldError(spec, row[key]))
      return <div className={'entry' + (selected ? ' open' : '')} key={index}>
        <button className="entry-heading" aria-expanded={selected} onClick={() => setOpen(selected ? null : index)}>
          <span className="thumb" style={{ background: row.tint }}>
            {row.image ? <img src={'../' + row.image} alt="" /> : index + 1}
          </span>
          <span className={invalid ? 'invalid' : ''}>{label}{group === 'banners' && (!row.enabled ? ' (Hidden)' : row.example ? ' (Sample)' : '')}</span><Icon name={selected ? 'up' : 'down'} />
        </button>
        {selected && <div className="entry-body">
          <FieldGroup group={group} data={row} change={next => change(rows.with(index, next))} {...rest} />
          {editable && <div className="row-actions">
            <Tool label="Move up" icon="up" onClick={() => move(index, index - 1)} disabled={!index} />
            <Tool label="Move down" icon="down" onClick={() => move(index, index + 1)} disabled={index === rows.length - 1} />
            <button className="danger" onClick={() => {
              change(rows.filter((_, i) => i !== index))
              setOpen(null)
            }}><Icon name="remove" />Remove {name.toLowerCase()}</button>
          </div>}
        </div>}
      </div>
    })}
  </div>
}
