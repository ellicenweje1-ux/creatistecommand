/* The Diary's colour code: one colour per kind of thing, the same on the Calendar, on Today, in a job and on the phone.
   An iPhone colours whole calendars (never single events), so each colour that goes to the phone is also its own phone
   calendar with this colour (backend/app/routers/calendar_feed.py FEEDS: keep the hex values in step). */

export const DIARY_TYPES = [
  { id: 'paid', label: 'Job, paid', hex: '#BFA987', phone: 'Jobs, paid' },
  { id: 'unpaid', label: 'Job, not paid yet', hex: '#F4511E', phone: 'Jobs, not paid yet' },
  { id: 'preorder', label: 'Pre-orders', hex: '#8E24AA', phone: 'Pre-orders' },
  { id: 'shop', label: 'Shop', hex: '#43A047', phone: 'Shop' },
  { id: 'prep', label: 'Prep', hex: '#1E88E5', phone: 'Prep' },
  { id: 'custom', label: 'Cook & other steps', hex: '#00897B', phone: 'Cook & other steps' },
  { id: 'held', label: 'Date requests', hex: '#D81B60', phone: 'Date requests' },
  { id: 'todo', label: 'To-dos', hex: '#8E8E93', phone: 'To-dos & appointments' },
  { id: 'block', label: 'Blocked out or your other calendar', hex: '#8E8E93' },
]
const BY_ID = Object.fromEntries(DIARY_TYPES.map((t) => [t.id, t]))
export const PHONE_FEEDS = DIARY_TYPES.filter((t) => t.phone)

/* Which colour a calendar entry (from /jobs/calendar) takes. A job's own day is coloured by whether it is paid. */
export function typeOf(e) {
  if (!e) return 'block'
  if (e.kind === 'day') return e.preorder ? 'preorder' : e.pay === 'paid' ? 'paid' : 'unpaid'
  if (e.kind === 'calendar' || e.kind === 'block') return 'block'
  return BY_ID[e.kind] ? e.kind : 'custom'
}
export const hexOf = (type) => (BY_ID[type] || BY_ID.custom).hex

/* Inline styles, so every colour reads on both the dark and the light theme: a tint behind, the colour as a bar on the
   left, the theme's own text colour on top. Suggested days and date requests are dashed (not settled yet). */
const dashed = (e) => !!(e && (e.auto || e.kind === 'held' || e.kind === 'calendar' || e.kind === 'block'))
export function chipStyle(e) {
  const hex = hexOf(typeOf(e))
  return { background: `${hex}2E`, borderLeft: `3px ${dashed(e) ? 'dashed' : 'solid'} ${hex}` }
}
export function cardStyle(e) {
  const hex = hexOf(typeOf(e))
  const style = dashed(e) ? 'dashed' : 'solid'
  return { background: `${hex}24`, border: `1px ${style} ${hex}8C`, borderLeft: `4px ${style} ${hex}` }
}
export function swatchStyle(type, { dash = false } = {}) {
  const hex = hexOf(type)
  return { background: `${hex}40`, borderLeft: `3px ${dash ? 'dashed' : 'solid'} ${hex}` }
}
