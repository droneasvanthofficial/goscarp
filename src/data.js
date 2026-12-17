// One published snapshot per page load. Keep section targets fixed as the labels change.
export let content

export function configureContent(data, preview, selected) {
  const { contact, how, collection, mission, partner } = data
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' }).format(new Date())
  const samplesOnly = data.banners.every(event => event.example)
  const published = data.events.enabled
    ? data.banners.filter(event => event.enabled && event.example === samplesOnly && (!event.date || event.date >= today))
    : []
  // Allow inspecting an unpublished or expired banner without showing it on the public page.
  const editing = preview === 'events'
  const banners = editing && data.banners[selected] && !published.includes(data.banners[selected])
    ? data.banners : published
  const onZovial = ['www.zovial.in', 'zovial.in'].includes(window.location.hostname)
  const originalForm = contact.partnerUrl === 'https://www.zovial.in/#community'

  content = {
    ...data,
    banners,
    previewEvent: editing ? banners.indexOf(data.banners[selected]) : -1,
    navigation: [
      ...(banners.length || editing ? [{ id: 'events', title: 'Events' }] : []),
      { id: 'how', title: how.label },
      { id: 'materials', title: collection.heading },
      { id: 'mission', title: mission.label },
      { id: 'community', title: partner.label },
    ],
    pickupTel: 'tel:' + contact.pickup.replace(/[^+\d]/g, ''),
    officeTel: 'tel:' + contact.office.replace(/[^+\d]/g, ''),
    // On the original domain the default appointment link leads back here.
    partnerUrl: import.meta.env.VITE_PARTNER_URL || (onZovial && originalForm ? null : contact.partnerUrl),
  }
}
