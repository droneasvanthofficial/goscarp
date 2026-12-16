export const appUrl = 'https://play.google.com/store/apps/details?id=com.emergent.scrapifypickup.j88y76'
export const pickupTel = 'tel:+917092616326'
export const email = 'zovialprivatelimited@gmail.com'

// When replacing the original site, avoid sending visitors back to this very section.
const onZovial = ['www.zovial.in', 'zovial.in'].includes(window.location.hostname)
export const partnerUrl =
  import.meta.env.VITE_PARTNER_URL || (onZovial ? null : 'https://www.zovial.in/#community')

export const navigation = [
  { id: 'how', title: 'How it works' },
  { id: 'materials', title: 'What we collect' },
  { id: 'mission', title: 'Our mission' },
  { id: 'community', title: 'Partner with us' },
]

export const steps = [
  {
    title: 'Choose a pickup time',
    detail: 'Select your materials, date and time in the GO SCRAP app. You can also book by phone.',
  },
  {
    title: 'Meet us at your door',
    detail: 'Our team collects your sorted scrap and weighs it on a digital scale in front of you.',
  },
  {
    title: 'Get paid on the spot',
    detail: 'Choose instant cash or Green Points. We send your materials on for recycling or reuse.',
  },
]
