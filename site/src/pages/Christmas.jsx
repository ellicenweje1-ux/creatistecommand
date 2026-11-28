import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CLEAN_DREAM, CONTACT, SETTINGS, londonNow, priceNow } from '../content/site.js'
import { asset } from '../ui.jsx'
import { getCustomer, prefill } from '../account.js'

/* Christmas with The Creatiste Catering (thecreatistecatering.com/christmas): five trays sold as one set at one price,
   collected on Christmas Eve. Set in the colours and type of her printed menu. The Creatiste Command holds the menu,
   prices every order (the Black Friday price until the end of Saturday 5 December) and records it as "awaiting bank
   transfer"; she marks it paid in Command, which accepts it and emails the customer their confirmation. `cfg.menu` is a
   mirror, so the page still shows everything (and hands the order over by WhatsApp) if Command can't be reached. */

const API = SETTINGS.apiBase && SETTINGS.enquiryToken ? `${SETTINGS.apiBase}/api/public/preorder` : ''
const CREAM = '#F8ECD7'
const PAPER = '#FFF8EC'
const GREEN = '#1B390B'
const MAROON = '#5A1D20'
const INK = '#17100B'
const TAN = '#B79F7C'
const DOTS = { backgroundImage: 'radial-gradient(rgba(214,150,140,.32) 1.6px, transparent 1.8px)', backgroundSize: '44px 44px' }
const money = (n) => { const v = Math.round(Number(n || 0) * 100) / 100; return `£${v % 1 ? v.toFixed(2) : v}` }

function localState(menu) {
  if (menu.paused) return 'paused'
  const now = londonNow()
  if (menu.date && menu.date < now.slice(0, 10)) return 'finished'
  if (menu.closes && now >= menu.closes) return 'closed'
  return 'open'
}
function closesText(iso) {
  if (!iso) return ''
  const d = new Date(`${iso}:00`)
  const h = d.getHours() % 12 || 12
  return `${d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })} at ${h}${d.getMinutes() ? `:${String(d.getMinutes()).padStart(2, '0')}` : ''}${d.getHours() >= 12 ? 'pm' : 'am'}`
}
const prettyDay = (iso) => (iso ? new Date(`${iso}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }) : '')
/* "2026-12-06T00:00" (the sale ends at midnight) reads as the last day it runs: "Saturday 5 December". */
function saleLastDay(until) {
  if (!until) return ''
  const d = new Date(`${until}:00`)
  if (until.endsWith('T00:00')) d.setDate(d.getDate() - 1)
  return d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
}

/* A line of big type that fills the width it has (like the flyer's lockup), up to `max` px, re-fitted on resize and once
   the font has loaded, so it never runs into the flyer beside it or off a phone screen. */
function FitLine({ max, className = '', style, children }) {
  const box = useRef(null)
  const line = useRef(null)
  useLayoutEffect(() => {
    const el = box.current
    const sp = line.current
    if (!el || !sp) return undefined
    const fit = () => {
      sp.style.fontSize = '100px'
      const w = el.clientWidth
      if (w) sp.style.fontSize = `${Math.min(max, (w / Math.max(1, sp.scrollWidth)) * 100 * 0.985)}px`
    }
    fit()
    if (document.fonts?.ready) document.fonts.ready.then(fit)
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : null
    ro?.observe(el)
    return () => ro?.disconnect()
  }, [max])
  return <span ref={box} className="block w-full overflow-hidden" aria-hidden="true"><span ref={line} className={`inline-block whitespace-nowrap ${className}`} style={style}>{children}</span></span>
}

/* The flyer full size: tap or Escape to close. */
function Lightbox({ src, alt, onClose }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev }
  }, [onClose])
  return (
    <div role="dialog" aria-modal="true" aria-label={alt} className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 sm:p-10" onClick={onClose} data-xmas-lightbox>
      <img src={asset(src)} alt={alt} className="max-h-[88vh] w-auto max-w-full object-contain shadow-2xl" />
      <button type="button" autoFocus onClick={onClose} className="absolute right-4 font-body text-[13px] font-semibold uppercase tracking-wide text-white/85 hover:text-white" style={{ top: 'calc(1rem + env(safe-area-inset-top))' }}>Close</button>
    </div>
  )
}

function Stepper({ value, min, max, onChange }) {
  return (
    <div className="flex items-center gap-3" role="group" aria-label="Number of sets">
      <button type="button" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label="One set fewer"
        className="flex h-11 w-11 items-center justify-center rounded-full border-2 text-[22px] leading-none disabled:opacity-25" style={{ borderColor: GREEN, color: GREEN }}>−</button>
      <span className="w-10 text-center font-anton text-[34px] leading-none tabular-nums" style={{ color: INK }} data-xmas-qty>{value}</span>
      <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label="One more set"
        className="flex h-11 w-11 items-center justify-center rounded-full text-[22px] leading-none disabled:opacity-25" style={{ background: GREEN, color: CREAM }}>+</button>
    </div>
  )
}

export default function Christmas({ cfg }) {
  const [params] = useSearchParams()
  const preview = params.get('preview') === '1'
  const [menu, setMenu] = useState(cfg.menu)
  const [info, setInfo] = useState({ payments: 'off', state: localState(cfg.menu), closes_text: closesText(cfg.menu.closes), boxes_left: null, live: false })
  const [qty, setQty] = useState(1)
  const [where, setWhere] = useState('')            // a slot id, or 'delivery'
  const [address, setAddress] = useState('')
  const [f, setF] = useState({ name: '', email: '', phone: '', allergies: '', note: '', company: '' })
  const [state, setState] = useState({ status: 'idle', error: '' })
  const [showBank, setShowBank] = useState(false)
  const [copied, setCopied] = useState(false)
  const [big, setBig] = useState(false)
  const closeBig = useCallback(() => setBig(false), [])
  const payRef = useRef(null)
  const bank = CLEAN_DREAM.bank
  const setK = (k, v) => setF((p) => ({ ...p, [k]: v }))

  useEffect(() => { prefill(setF) }, [])
  useEffect(() => {
    document.title = `Christmas pre-orders · ${cfg.name}`
    if (!API) return
    fetch(`${API}/${SETTINGS.enquiryToken}?offer=${encodeURIComponent(cfg.slug)}`).then((r) => (r.ok ? r.json() : Promise.reject(r))).then((d) => {
      if (d.offer?.items?.length) setMenu(d.offer)
      setInfo({ payments: d.payments, state: d.state, closes_text: d.closes_text || closesText(d.offer?.closes), boxes_left: d.boxes_left ?? null, live: true })
    }).catch(() => {})
  }, [cfg.slug, cfg.name])

  const item = menu.items?.[0] || cfg.menu.items[0]
  const unit = priceNow(item)
  const onSale = item.sale && unit < Number(item.price)
  const lastDay = saleLastDay(item.sale?.until)
  const maxSets = Math.max(1, Math.min(cfg.maxSets || 5, info.boxes_left ?? 99))
  const total = useMemo(() => Math.round(unit * qty * 100) / 100, [unit, qty])
  const slots = menu.slots || []
  const delivery = menu.delivery?.enabled
  const slot = slots.find((s) => s.id === where)
  const open = info.state === 'open'
  const card = API && info.payments === 'stripe'
  const ready = !!where && (where !== 'delivery' || address.trim()) && f.name.trim() && f.email.trim() && f.phone.trim()
  const missing = [!where && 'where you’re collecting from', where === 'delivery' && !address.trim() && 'the delivery address', !f.name.trim() && 'your name', !f.phone.trim() && 'your phone', !f.email.trim() && 'your email'].filter(Boolean)
  const first = (f.name.trim().split(' ')[0] || 'Set').slice(0, 30)
  const payload = () => ({
    ...f, offer: cfg.slug, date: menu.date,
    fulfilment: where === 'delivery' ? 'delivery' : 'collection', slot_id: where === 'delivery' ? '' : where, delivery_address: where === 'delivery' ? address.trim() : '',
    boxes: Array.from({ length: qty }, (_, i) => ({ item_id: item.id, for: qty > 1 ? `${first} · set ${i + 1} of ${qty}` : f.name.trim().slice(0, 60), choices: {} })),
  })
  const whereText = where === 'delivery' ? `Special delivery to ${address.trim() || 'your address'}` : slot ? `${slot.label}: ${slot.place}${slot.time ? `, ${slot.time}` : ''}` : ''
  const bankText = () => `${bank.name}\n${bank.bank}\nAccount number ${bank.account}\nSort code ${bank.sort}\nReference ${f.name || 'your name'}\nAmount ${money(total)}`
  const copyBank = async () => { try { await navigator.clipboard.writeText(bankText()); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch {} }
  const waText = () => [`${cfg.name}: pre-order for ${prettyDay(menu.date)}`, `Name: ${f.name} · ${f.phone} · ${f.email}`,
    `${qty} × ${item.name} at ${money(unit)}`, `Total ${money(total)}`, whereText, `Payment: bank transfer${showBank ? ' sent' : ''}, reference ${f.name}`,
    f.allergies ? `Allergies: ${f.allergies}` : '', f.note ? `Notes: ${f.note}` : ''].filter(Boolean).join('\n')

  async function submit(e) {
    e.preventDefault()
    if (!ready || state.status === 'sending') return
    setState({ status: 'sending', error: '' })
    const post = (path, body) => fetch(`${API}/${SETTINGS.enquiryToken}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    if (preview) {
      if (API) {
        try {
          const r = await post('/preview', payload()); const j = await r.json().catch(() => ({}))
          if (!r.ok) { setState({ status: 'error', error: j.detail || 'Something in the order needs a second look.' }); return }
          setState({ status: 'placed', error: '', preview: true, emails: j.emails }); return
        } catch {}
      }
      setState({ status: 'placed', error: '', preview: true }); return
    }
    if (card) {
      try {
        const r = await post('', { ...payload(), return_url: window.location.origin })
        const j = await r.json().catch(() => ({}))
        if (!r.ok) throw new Error(j.detail || 'Something went wrong placing that order.')
        if (j.url) { window.location.href = j.url; return }
        throw new Error('No payment page came back. Please try again.')
      } catch (ex) { setState({ status: 'error', error: ex.message }); return }
    }
    if (API) {
      try {
        const r = await post('/bank', payload()); const j = await r.json().catch(() => ({}))
        if (r.ok) { setState({ status: 'placed', error: '', public_id: j.public_id, total: j.total }); return }
        if (r.status === 422 || r.status === 429) { setState({ status: 'error', error: j.detail || 'Something in the order needs a second look.' }); return }
      } catch {}
    }
    // Command couldn't be reached: hand the order over by WhatsApp (or email) so it is never lost.
    const text = encodeURIComponent(waText())
    const href = CONTACT.whatsapp ? `https://wa.me/${CONTACT.whatsapp}?text=${text}` : `mailto:${CONTACT.email}?subject=${encodeURIComponent(`${cfg.name} pre-order`)}&body=${text}`
    setState({ status: 'handoff', error: '', href })
    window.location.href = href
  }

  const closedCopy = cfg.closed[info.state]
  const stateLine = open ? `Pre-orders close ${info.closes_text || closesText(menu.closes)}${info.boxes_left != null ? ` · ${info.boxes_left} ${info.boxes_left === 1 ? 'set' : 'sets'} left` : ''}` : closedCopy?.[0]

  return (
    <div style={{ background: CREAM, color: INK }} data-xmas={cfg.slug}>
      {/* Hero: her flyer's lockup, the price and the flyer itself */}
      <section className="relative overflow-hidden pt-28 pb-14 sm:pt-36 sm:pb-20" style={DOTS}>
        <div className="mx-auto w-full max-w-page px-5 sm:px-8 lg:px-12">
          <div className="flex items-start justify-between gap-6 font-body text-[13px] font-semibold lowercase sm:text-[15px]">
            <p>{cfg.day}</p>
            <p className="max-w-[11rem] text-right leading-snug sm:max-w-none">{cfg.feeds}</p>
          </div>
          <div className="mt-6 grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-7">
              <h1 className="font-anton lowercase" aria-label={cfg.name} data-xmas-lockup>
                <FitLine max={210} className="leading-[0.86] tracking-[-0.01em]" style={{ color: GREEN }}>christmas</FitLine>
                <FitLine max={92} className="mt-1 leading-[0.95]">
                  <span style={{ color: INK }} className="text-[0.62em]">with the </span>
                  <span style={{ color: MAROON }}>creatiste </span>
                  <span style={{ color: INK }}>catering</span>
                </FitLine>
              </h1>
              <p className="mt-6 max-w-xl font-body text-[16px] font-semibold leading-relaxed sm:text-[17px]" style={{ color: MAROON }}>{cfg.intro}</p>

              <div className="mt-8 flex flex-wrap items-end gap-x-8 gap-y-4" data-xmas-price>
                <p className="font-anton text-[40px] uppercase leading-none sm:text-[48px]" style={{ color: GREEN }}>5 trays. 1 price.</p>
                <div className="flex items-end gap-3">
                  <span className="font-anton text-[64px] leading-[0.85] sm:text-[78px]" style={{ color: MAROON }} data-xmas-unit>{money(unit)}</span>
                  {onSale ? <span className="pb-1 font-anton text-[28px] leading-none line-through decoration-2 opacity-60" data-xmas-was>{money(item.price)}</span> : null}
                </div>
              </div>
              {onSale ? (
                <p className="mt-4 inline-flex flex-wrap items-center gap-2 px-4 py-2 font-body text-[13px] font-semibold uppercase tracking-wide" style={{ background: GREEN, color: CREAM }} data-xmas-sale>
                  {item.sale.label || 'Sale'} · until {lastDay}, then {money(item.price)}
                </p>
              ) : null}

              <p className="mt-6 inline-block border-2 px-4 py-2 font-body text-[13px] font-semibold uppercase tracking-wide" style={{ borderColor: INK }} data-xmas-state={info.state}>{stateLine}</p>
              <div className="mt-7 flex flex-wrap gap-3">
                {open ? <a href="#order" className="px-7 py-4 font-body text-[14px] font-semibold uppercase tracking-wide transition-opacity hover:opacity-90" style={{ background: GREEN, color: CREAM }} data-xmas-cta>Pre-order now</a> : null}
                <a href="#menu" className="border-2 px-7 py-[14px] font-body text-[14px] font-semibold uppercase tracking-wide" style={{ borderColor: INK }}>See the menu</a>
              </div>
              {preview ? <p className="mt-6 max-w-xl border-2 px-4 py-3 font-body text-[13px] font-medium" style={{ borderColor: MAROON, color: MAROON }} data-preview-banner>Preview mode: place a practice order. Nothing is saved, emailed or charged.</p> : null}
              {params.get('cancelled') ? <p className="mt-6 max-w-xl border-2 px-4 py-3 font-body text-[13px]" style={{ borderColor: INK }}>Payment was cancelled, so nothing was ordered. Your order is below whenever you’re ready.</p> : null}
            </div>
            <div className="lg:col-span-5">
              <button type="button" onClick={() => setBig(true)} className="mx-auto block w-full max-w-[460px]" aria-label="See the menu full size">
                <img src={asset(cfg.cover.src)} srcSet={`${asset(cfg.cover.small)} 600w, ${asset(cfg.cover.src)} 1080w`} sizes="(min-width: 1024px) 460px, 92vw" width="1080" height="1350"
                  alt={cfg.cover.alt} className="block h-auto w-full shadow-[0_24px_60px_rgba(23,16,11,.28)]" data-xmas-cover />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* The menu: the tan panel and maroon rules from the flyer */}
      <section id="menu" className="scroll-mt-20 border-t-[6px] py-14 sm:py-20" style={{ background: TAN, borderColor: MAROON }}>
        <div className="mx-auto w-full max-w-page px-5 sm:px-8 lg:px-12">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="font-anton text-[44px] uppercase leading-none sm:text-[80px]" style={{ color: INK }}><span className="whitespace-nowrap">5 trays.</span> <span className="whitespace-nowrap">1 price.</span></h2>
            <p className="font-body text-[14px] font-semibold lowercase sm:text-[16px]">{cfg.feeds}</p>
          </div>
          <ol className="mt-8" data-xmas-trays>
            {cfg.trays.map((t, n) => (
              <li key={t} className="flex items-baseline gap-4 border-b-[5px] py-4 sm:gap-6 sm:py-5" style={{ borderColor: MAROON }}>
                <span className="w-9 shrink-0 font-anton text-[22px] sm:text-[26px]" style={{ color: MAROON }}>0{n + 1}</span>
                <span className="font-anton text-[30px] lowercase leading-[1.02] sm:text-[46px] lg:text-[54px]" style={{ color: INK }}>{t}</span>
              </li>
            ))}
          </ol>
          <p className="mt-6 max-w-2xl font-body text-[15px] font-semibold" style={{ color: INK }} data-xmas-setnote>{cfg.setNote} Please tell us about any allergies before you pay.</p>
        </div>
      </section>

      {/* How it works */}
      <section style={{ background: CREAM }}>
        <ol className="mx-auto grid w-full max-w-page gap-x-8 gap-y-8 px-5 py-12 sm:grid-cols-2 sm:px-8 lg:grid-cols-4 lg:px-12">
          {cfg.how.map(([t, d], n) => (
            <li key={t} className="border-t-[3px] pt-4" style={{ borderColor: GREEN }}>
              <p className="font-anton text-[34px] leading-none" style={{ color: MAROON }}>0{n + 1}</p>
              <p className="mt-2 font-anton text-[24px] lowercase leading-none" style={{ color: GREEN }}>{t}</p>
              <p className="mt-2 font-body text-[14px] leading-relaxed text-black/70">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Order */}
      <section id="order" className="scroll-mt-20 py-14 sm:py-20" style={{ background: PAPER }}>
        <div className="mx-auto w-full max-w-page px-5 sm:px-8 lg:px-12">
          <h2 className="font-anton text-[56px] lowercase leading-none sm:text-[80px]" style={{ color: GREEN }}>pre-order</h2>
          {open ? (
            <form onSubmit={submit} className="mt-8 grid gap-10 lg:grid-cols-12" data-xmas-form>
              <div className="space-y-10 lg:col-span-7">
                <div>
                  <p className="font-body text-[13px] font-semibold uppercase tracking-wide" style={{ color: MAROON }}>1 · How many sets?</p>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-5 border-2 p-4 sm:p-5" style={{ borderColor: 'rgba(23,16,11,.15)' }}>
                    <div className="min-w-0">
                      <p className="font-anton text-[26px] lowercase leading-none">the christmas trays</p>
                      <p className="mt-1.5 font-body text-[13px] leading-relaxed text-black/60">All five trays, {money(unit)} a set. {cfg.setNote}</p>
                    </div>
                    <Stepper value={qty} min={1} max={maxSets} onChange={setQty} />
                  </div>
                  {qty >= maxSets && info.boxes_left == null ? <p className="mt-2 font-body text-[12px] text-black/55">Need more than {maxSets}? Message us and we’ll sort it.</p> : null}
                </div>

                <fieldset>
                  <legend className="font-body text-[13px] font-semibold uppercase tracking-wide" style={{ color: MAROON }}>2 · Where are you collecting from?</legend>
                  <p className="mt-1 font-body text-[13px] text-black/60">Collection is on {prettyDay(menu.date)}. {cfg.updates}</p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2" data-xmas-where>
                    {slots.map((s) => (
                      <label key={s.id} className="flex cursor-pointer gap-3 border-2 p-4 transition-colors" style={where === s.id ? { borderColor: GREEN, background: 'rgba(27,57,11,.06)' } : { borderColor: 'rgba(23,16,11,.15)' }} data-slot={s.id}>
                        <input type="radio" name="xmas-where" value={s.id} checked={where === s.id} onChange={() => setWhere(s.id)} className="mt-1 h-4 w-4 shrink-0" style={{ accentColor: GREEN }} />
                        <span>
                          <span className="block font-body text-[15px] font-semibold">{s.label}</span>
                          <span className="mt-0.5 block font-body text-[14px] text-black/70">{s.place}</span>
                          <span className="mt-1 block font-body text-[12px] text-black/55">{s.time ? `Time slot: ${s.time}` : 'Time slot emailed closer to the day'}</span>
                        </span>
                      </label>
                    ))}
                    {delivery ? (
                      <label className="flex cursor-pointer gap-3 border-2 p-4 transition-colors sm:col-span-2" style={where === 'delivery' ? { borderColor: GREEN, background: 'rgba(27,57,11,.06)' } : { borderColor: 'rgba(23,16,11,.15)' }} data-slot="delivery">
                        <input type="radio" name="xmas-where" value="delivery" checked={where === 'delivery'} onChange={() => setWhere('delivery')} className="mt-1 h-4 w-4 shrink-0" style={{ accentColor: GREEN }} />
                        <span>
                          <span className="block font-body text-[15px] font-semibold">Special delivery <span className="font-normal text-black/60">· surcharge</span></span>
                          <span className="mt-0.5 block font-body text-[13px] leading-relaxed text-black/65">{cfg.delivery}</span>
                        </span>
                      </label>
                    ) : null}
                  </div>
                  {where === 'delivery' ? (
                    <div className="mt-4">
                      <label htmlFor="x-address" className="font-body text-[12px] font-medium uppercase tracking-wide text-black/60">Delivery address and postcode *</label>
                      <textarea id="x-address" rows={2} className="field-ivory mt-1 resize-y" autoComplete="street-address" value={address} onChange={(e) => setAddress(e.target.value)} data-xmas-address />
                    </div>
                  ) : null}
                </fieldset>

                <div>
                  <p className="font-body text-[13px] font-semibold uppercase tracking-wide" style={{ color: MAROON }}>3 · Your details</p>
                  <div className="mt-3 grid gap-5 sm:grid-cols-2">
                    <div className="sm:col-span-2"><label htmlFor="x-name" className="font-body text-[12px] font-medium uppercase tracking-wide text-black/60">Full name *</label><input id="x-name" className="field-ivory mt-1" autoComplete="name" value={f.name} onChange={(e) => setK('name', e.target.value)} /></div>
                    <div><label htmlFor="x-phone" className="font-body text-[12px] font-medium uppercase tracking-wide text-black/60">Phone *</label><input id="x-phone" type="tel" className="field-ivory mt-1" autoComplete="tel" value={f.phone} onChange={(e) => setK('phone', e.target.value)} /></div>
                    <div><label htmlFor="x-email" className="font-body text-[12px] font-medium uppercase tracking-wide text-black/60">Email *</label><input id="x-email" type="email" className="field-ivory mt-1" autoComplete="email" value={f.email} onChange={(e) => setK('email', e.target.value)} /><p className="mt-1 font-body text-[11.5px] text-black/50">Your confirmation and time slot come here.</p></div>
                    <div className="sm:col-span-2"><label htmlFor="x-all" className="font-body text-[12px] font-medium uppercase tracking-wide text-black/60">Allergies & dietary needs</label><input id="x-all" className="field-ivory mt-1" placeholder="Please tell us before you pay" value={f.allergies} onChange={(e) => setK('allergies', e.target.value)} /></div>
                    <div className="sm:col-span-2"><label htmlFor="x-note" className="font-body text-[12px] font-medium uppercase tracking-wide text-black/60">Notes</label><textarea id="x-note" rows={3} className="field-ivory mt-1 resize-y" placeholder="Anything you’d like us to know" value={f.note} onChange={(e) => setK('note', e.target.value)} data-xmas-note /></div>
                    <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true"><label htmlFor="x-company">Company</label><input id="x-company" tabIndex={-1} autoComplete="off" value={f.company} onChange={(e) => setK('company', e.target.value)} /></div>
                  </div>
                </div>
                <p className="font-body text-[12px] leading-relaxed text-black/55">{cfg.terms} <Link to="/terms" className="underline">Terms</Link>.</p>
              </div>

              {/* Summary + pay */}
              <div className="lg:col-span-5">
                <div ref={payRef} className="sticky top-24 p-6 sm:p-8" style={{ background: GREEN, color: CREAM }} data-xmas-pay>
                  <p className="font-anton text-[30px] lowercase leading-none">your order</p>
                  <ul className="mt-4 divide-y border-y" style={{ borderColor: 'rgba(248,236,215,.25)' }}>
                    <li className="flex justify-between gap-4 py-3 font-body text-[15px]" style={{ borderColor: 'rgba(248,236,215,.25)' }}>
                      <span className="min-w-0">{qty} × the Christmas trays{onSale ? <span className="mt-0.5 block font-body text-[12px] opacity-75">{item.sale.label || 'Sale'} price</span> : null}</span>
                      <span className="shrink-0 tabular-nums">{money(total)}</span>
                    </li>
                    <li className="py-3 font-body text-[13px] leading-relaxed opacity-85" style={{ borderColor: 'rgba(248,236,215,.25)' }} data-xmas-where-line>
                      {prettyDay(menu.date)} · {whereText || 'choose where you’re collecting from'}
                      {where === 'delivery' ? <span className="mt-1 block opacity-90">Delivery surcharge confirmed by email.</span> : null}
                    </li>
                  </ul>
                  <div className="mt-4 flex items-baseline justify-between"><p className="font-body text-[13px] font-semibold uppercase tracking-wide">{where === 'delivery' ? 'Trays total' : 'Total'}</p><p className="font-anton text-[42px] leading-none tabular-nums" data-xmas-total>{money(total)}</p></div>
                  {state.error ? <p className="mt-4 bg-white/90 px-3 py-2 font-body text-[13px] text-red-800" data-xmas-error>{state.error}</p> : null}

                  {state.status === 'placed' ? (
                    <div className="mt-5 border-l-4 py-1 pl-4" style={{ borderColor: CREAM }} data-xmas-placed>
                      <p className="font-anton text-[28px] lowercase leading-none">{state.preview ? 'preview complete' : `thank you${f.name ? `, ${first.toLowerCase()}` : ''}`}</p>
                      <p className="mt-2 font-body text-[13px] leading-relaxed opacity-90">
                        {state.preview ? 'This is where a real order is placed. Nothing was saved, emailed or charged.'
                          : `Your order is in and a copy is on its way to ${f.email}. We accept it once your transfer reaches us, then email your confirmation. Your collection time slot follows by email closer to the day.${getCustomer() ? ' It is also saved in your account.' : ''}`}
                      </p>
                      {state.public_id ? <p className="mt-2 font-body text-[12px] opacity-70">Reference {state.public_id}</p> : null}
                      {state.preview && state.emails?.awaiting ? (
                        <details className="mt-3 font-body text-[12px] opacity-90"><summary className="cursor-pointer underline">The email they would receive</summary><pre className="mt-2 whitespace-pre-wrap font-body text-[12px]">{state.emails.awaiting.subject}{'\n\n'}{state.emails.awaiting.body}</pre></details>
                      ) : null}
                    </div>
                  ) : card ? (
                    <>
                      <button type="submit" disabled={!ready || state.status === 'sending'} className="mt-6 w-full py-4 font-body text-[15px] font-semibold uppercase tracking-wide disabled:opacity-40" style={{ background: CREAM, color: GREEN }} data-xmas-pay-card>
                        {state.status === 'sending' ? 'Taking you to payment…' : `Pay ${money(total)} by card`}
                      </button>
                      <p className="mt-3 font-body text-[12px] leading-relaxed opacity-80">Secure payment by Stripe. Your confirmation is emailed to you.</p>
                    </>
                  ) : (
                    <>
                      {!showBank ? (
                        <button type="button" onClick={() => setShowBank(true)} disabled={!ready} className="mt-6 w-full py-4 font-body text-[15px] font-semibold uppercase tracking-wide disabled:opacity-40" style={{ background: CREAM, color: GREEN }} data-xmas-pay-bank>Pay {money(total)} by bank transfer</button>
                      ) : (
                        <div className="mt-6 p-5" style={{ background: CREAM, color: INK }} data-xmas-bank>
                          <p className="font-body text-[12px] font-semibold uppercase tracking-wide" style={{ color: MAROON }}>Bank transfer</p>
                          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-5 gap-y-1.5 font-body text-[14px]">
                            <dt className="text-black/55">Name</dt><dd className="font-medium">{bank.name}</dd>
                            <dt className="text-black/55">Bank</dt><dd>{bank.bank}</dd>
                            <dt className="text-black/55">Account number</dt><dd className="tabular-nums">{bank.account}</dd>
                            <dt className="text-black/55">Sort code</dt><dd className="tabular-nums">{bank.sort}</dd>
                            <dt className="text-black/55">Reference</dt><dd>{f.name || 'Your name'}</dd>
                            <dt className="text-black/55">Amount</dt><dd className="font-medium">{money(total)}</dd>
                          </dl>
                          <button type="button" onClick={copyBank} className="mt-4 font-body text-[13px] font-semibold uppercase tracking-wide underline" style={{ color: MAROON }}>{copied ? 'Copied' : 'Copy the details'}</button>
                        </div>
                      )}
                      {showBank ? <button type="submit" disabled={!ready || state.status === 'sending'} className="mt-4 w-full py-4 font-body text-[15px] font-semibold uppercase tracking-wide disabled:opacity-40" style={{ background: MAROON, color: CREAM }} data-xmas-place>{state.status === 'sending' ? 'Placing your order…' : 'I’ve paid, place my order'}</button> : null}
                      <p className="mt-3 font-body text-[12px] leading-relaxed opacity-85">{showBank ? 'Your order is placed with us straight away and a copy is emailed to you. We accept it once your transfer reaches us and email your confirmation.' : 'Tap to see the bank details, make the transfer, then place your order.'}</p>
                      {state.status === 'handoff' ? <p className="mt-4 font-body text-[13px] opacity-90" data-xmas-handoff>{CONTACT.whatsapp ? 'WhatsApp should have opened with your order ready to send.' : 'Your email app should have opened with your order ready to send.'} If not, <a href={state.href} className="underline">open it here</a>.</p> : null}
                    </>
                  )}
                  {!ready && state.status !== 'placed' ? <p className="mt-3 font-body text-[12px] opacity-75" data-xmas-missing>To continue, add {missing.join(', ').replace(/, ([^,]*)$/, ' and $1')}.</p> : null}
                </div>
              </div>
            </form>
          ) : (
            <div className="mt-8 max-w-2xl border-l-4 py-2 pl-5" style={{ borderColor: MAROON }} data-xmas-closed>
              <p className="font-anton text-[34px] lowercase leading-none" style={{ color: MAROON }}>{closedCopy?.[0]}</p>
              <p className="mt-3 font-body text-[15px] leading-relaxed text-black/75">{closedCopy?.[1]}</p>
              <div className="mt-5 flex flex-wrap gap-3">
                <a href={`https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent('Hi Ellice, a question about the Christmas trays: ')}`} target="_blank" rel="noreferrer" className="px-6 py-3 font-body text-[13px] font-semibold uppercase tracking-wide" style={{ background: MAROON, color: CREAM }}>Message us</a>
                <Link to="/whats-up" className="border-2 px-6 py-[10px] font-body text-[13px] font-semibold uppercase tracking-wide" style={{ borderColor: MAROON, color: MAROON }}>What’s up with us?</Link>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* The flyer's footer line, while pre-orders are open */}
      {open ? <section style={{ background: INK, color: CREAM }}>
        <div className="mx-auto flex w-full max-w-page flex-wrap items-center justify-between gap-3 px-5 py-6 font-body text-[13px] font-semibold lowercase sm:px-8 lg:px-12">
          <p>order now thecreatistecatering.com / christmas</p>
          <p>pre orders close 17 dec 9am</p>
        </div>
      </section> : null}
      {big ? <Lightbox src={cfg.cover.src} alt={cfg.cover.alt} onClose={closeBig} /> : null}
    </div>
  )
}
