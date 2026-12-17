// The editor and the publish endpoint use the same field definitions.
const field = (label, max = 60, type = 'text', hint) => ({ label, type, max, hint })
const paragraph = (label, max = 400) => field(label, max, 'textarea')
const image = (label) => field(label, 140, 'image')
const alt = (label) => field(label, 160)
const nav = (label) => field(label, 22, 'text', 'Also shown in the navigation.')

// Sites with an existing data directory may predate the events section.
export function withEvents(data) {
  if (data && !Object.hasOwn(data, 'events') && !Object.hasOwn(data, 'banners')) {
    return { ...data, events: { enabled: true, heading: 'Community events' }, banners: [] }
  }
  return data
}

export function eventDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value
}

export const fields = {
  hero: {
    location: field('Location badge', 34),
    headline: field('Headline', 28),
    accent: field('Highlighted line', 28, 'text', 'The last word is underlined.'),
    subheading: paragraph('Description', 65),
    tagline: paragraph('Second line', 65),
    bookingLabel: field('Pickup button', 20),
  },
  events: {
    enabled: { label: 'Show the Events section on the homepage', type: 'checkbox' },
    heading: field('Section heading', 38),
  },
  banners: {
    title: field('Event name', 48),
    image: { ...image('Banner photo'), hint: 'A wide 2:1 photo with the subject on the right works best.' },
    venue: field('Venue or city', 80),
    date: { ...field('Event date', 10, 'date', 'Optional. Events disappear after this date in Chennai. Leave blank if the date is undecided.'), optional: true },
    time: { ...field('Start time', 24, 'text', 'Optional, for example 6 am IST.'), optional: true },
    description: paragraph('Event details', 600),
    url: { ...field('Registration link', 500, 'url', 'Optional. Use a complete HTTPS link to add a Register button.'), optional: true },
    enabled: { label: 'Show this event', type: 'checkbox' },
    example: { label: 'Sample event only', type: 'checkbox' },
  },
  how: {
    label: nav('Section label'),
    heading: field('Heading', 32),
    connector: field('Connecting word', 12),
    accent: field('Highlighted text', 32),
  },
  steps: { title: field('Step title', 42), detail: paragraph('Instructions', 180) },
  collection: { label: field('Section label', 28), heading: nav('Heading') },
  materials: {
    title: field('Material name', 24),
    image: image('Illustration'),
    items: paragraph('Accepted items', 240),
    prep: paragraph('Preparation tips', 280),
    bulk: { label: 'Use the appointment button for bulk pickup', type: 'checkbox' },
    tint: field('Card colour', 7, 'color'),
    tilt: { label: 'Image rotation', type: 'range' },
  },
  mission: {
    label: nav('Section label'),
    heading: field('Heading', 32),
    accent: field('Highlighted text', 32),
    paragraph: paragraph('Mission statement'),
    about: paragraph('About GO SCRAP'),
    image: image('Main photo'),
    imageAlt: alt('Main photo description'),
    secondImage: image('Second photo'),
    secondAlt: alt('Second photo description'),
    founderLabel: field('Founder button', 28),
    galleryLabel: field('Gallery button', 26),
  },
  founder: {
    name: field('Name'),
    role: field('Role'),
    image: image('Portrait'),
    bio: paragraph('Biography', 700),
    quote: paragraph('Quote'),
  },
  upcycling: { label: field('Section label', 28), heading: field('Gallery heading', 45) },
  gallery: { image: image('Photo'), alt: alt('Photo description'), caption: paragraph('Caption', 240) },
  partner: {
    label: nav('Section label'),
    heading: field('Heading', 36),
    accent: field('Highlighted text', 36),
    paragraph: paragraph('Description'),
    image: image('Photo'),
    imageAlt: alt('Photo description'),
    button: field('Appointment button', 32),
    contact: paragraph('Phone and email instructions'),
  },
  contact: {
    pickup: field('Pickup phone', 25, 'tel'),
    office: field('Office phone', 25, 'tel'),
    email: field('Contact email', 100, 'email'),
    appUrl: field('App download link', 500, 'url'),
    partnerUrl: { ...field('Appointment link', 500, 'url', 'Leave blank to offer phone and email instead.'), optional: true },
    bookingText: paragraph('Booking instructions'),
    appLabel: field('App button', 18),
    playLabel: field('Download button', 32),
  },
  company: {
    name: field('Company name', 100),
    cin: field('CIN'),
    gstin: field('GSTIN'),
    duns: field('D-U-N-S'),
    udyam: field('Udyam'),
    dpiit: field('DPIIT'),
    address: paragraph('Registered address', 240),
    certificate: image('DPIIT certificate'),
    copyright: field('Copyright line', 120),
  },
  meta: {
    title: field('Page title', 80),
    description: paragraph('Search description', 200),
  },
}

export const collections = {
  banners: { name: 'Event', min: 0, max: 20 },
  steps: { name: 'Step', min: 3, max: 3 },
  materials: { name: 'Material', min: 1, max: 32 },
  gallery: { name: 'Photo', min: 1, max: 24 },
}

export function imagePaths(content) {
  const paths = []
  for (const [group, definition] of Object.entries(fields)) {
    const rows = collections[group] ? content[group] : [content[group]]
    for (const [key, spec] of Object.entries(definition)) {
      if (spec.type === 'image') paths.push(...rows.map(row => row[key]))
    }
  }
  return paths
}

export function fieldError({ label, type, optional, max }, value) {
  if (type === 'checkbox') return typeof value === 'boolean' ? null : `Choose a value for ${label}.`
  if (type === 'range') return Number.isInteger(value) && Math.abs(value) <= 90 ? null : 'Invalid rotation.'
  if (typeof value !== 'string' || (!optional && !value.trim())) return `${label} is required.`
  if (value.length > max) return `Keep ${label} under ${max + 1} characters.`
  if (optional && !value) return null
  if (type === 'date' && !eventDate(value)) return 'Choose a valid event date.'
  if (type === 'url' && (!/^https:\/\/[^\s]+$/i.test(value) || !URL.canParse(value)))
    return `Use a complete HTTPS address for ${label}.`
  if (type === 'tel' && (!/^\+?[\d ()-]+$/.test(value) || value.replace(/\D/g, '').length < 7))
    return `Enter a valid number for ${label}.`
  if (type === 'email' && !/^[^\s@?#&]+@[^\s@?#&]+\.[^\s@?#&]+$/.test(value)) return 'Enter a valid email address.'
  if (type === 'color' && !/^#[0-9a-f]{6}$/i.test(value)) return 'Select a card colour.'
  if (type === 'image' && !/^(assets|uploads)\/[\w-]+\.(webp|png|jpe?g)$/.test(value))
    return `Select an image for ${label}.`
  return null
}

function hasShape(value, shape) {
  return value && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === Object.keys(shape).length &&
    Object.keys(shape).every((key) => Object.hasOwn(value, key))
}

export function validateContent(content) {
  if (!hasShape(content, fields)) return 'The site content is incomplete.'
  for (const [group, definition] of Object.entries(fields)) {
    const list = collections[group]
    const rows = list ? content[group] : [content[group]]
    if (list && (!Array.isArray(rows) || rows.length < list.min || rows.length > list.max))
      return `Invalid number of entries in ${group}.`
    for (const [index, row] of rows.entries()) {
      if (!hasShape(row, definition)) return `Check the fields in ${group}.`
      for (const [key, spec] of Object.entries(definition)) {
        const error = fieldError(spec, row[key])
        if (error) return list ? `${list.name} ${index + 1} — ${error}` : error
      }
    }
  }
  return null
}
