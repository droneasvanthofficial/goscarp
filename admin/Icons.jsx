const paths = {
  calendar: 'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM7 3v4m10-4v4M3 10h18M7 15h3m4 0h3',
  home: 'M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z',
  steps: 'M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1',
  materials: 'm12 3 10 5-10 5L2 8Z M2 12l10 5 10-5 M2 16l10 5 10-5',
  leaf: 'M5 18C-2 5 14 6 21 3c0 13-5 20-16 15ZM3 21c3-6 6-8 12-11',
  person: 'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21v-1a6 6 0 0 1 6-5h4a6 6 0 0 1 6 5v1',
  gallery: 'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM3 17l6-6 4 4 3-3 5 5M17 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0Z',
  people: 'M13 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M2 20v-1a5 5 0 0 1 5-4h4a5 5 0 0 1 5 4v1M17 4a4 4 0 0 1 0 8m1 3q4 1 4 5',
  link: 'M10 13a4 4 0 0 0 6 0l4-4a4 4 0 0 0-6-6l-2 2M14 11a4 4 0 0 0-6 0l-4 4a4 4 0 0 0 6 6l2-2',
  company: 'M2 21h20M4 21V3h11v18M15 10h5v11M8 7h3M8 11h3M8 15h3',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',
  external: 'M14 3h7v7m0-7L10 14m9 0v5q0 2-2 2H5q-2 0-2-2V7q0-2 2-2h5',
  desktop: 'M4 4h16q2 0 2 2v10q0 1-2 1H4q-2 0-2-2V6q0-2 2-2ZM12 17v4M8 21h8',
  mobile: 'M8 2h8q2 0 2 2v16q0 2-2 2H8q-2 0-2-2V4q0-2 2-2Zm3 17h2',
  expand: 'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  close: 'm6 6 12 12m0-12L6 18',
  publish: 'M21 3 2 11l8 3 3 8 8-19ZM10 14 21 3',
  plus: 'M5 12h14M12 5v14',
  upload: 'M12 16V3M7 8l5-5 5 5M4 15v5h16v-5',
  up: 'M6 14l6-6 6 6',
  down: 'M6 10l6 6 6-6',
  remove: 'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
  undo: 'M4 10h10a6 6 0 0 1 0 12h-2M9 5l-5 5 5 5',
  redo: 'M20 10H10a6 6 0 0 0 0 12h2M15 5l5 5-5 5',
  check: 'm5 12 4 4L19 6',
  logout: 'M10 3H4v18h6m-1-9h13l-5-5m0 10 5-5',
  eye: 'M2 12Q12-4 22 12 12 28 2 12ZM15 12a3 3 0 1 0-6 0 3 3 0 1 0 6 0',
  file: 'M5 3h9l5 5v13H5ZM14 3v6h5M9 13h6M9 17h4',
  right: 'm9 6 6 6-6 6',
}

export function Icon({ name }) {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={paths[name]} />
  </svg>
}

export function Tool({ icon, label, ...props }) {
  return <button type="button" title={label} aria-label={label} className="tool" {...props}><Icon name={icon} /></button>
}
