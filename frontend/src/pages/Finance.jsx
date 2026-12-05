import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'
import { cls, fmtDate, fmtMoney, INVOICE_STATUSES, INVOICE_TONES, invoiceTotal, SYMBOLS, todayISO, uid } from '../format'
import { Badge, Button, Card, ComboInput, EmptyState, Field, IconButton, Input, Modal, PageHeader, SearchInput, Select, Spinner, StatCard, Tabs, Textarea, toast, toastErr } from '../ui'
import ExampleCard from '../examples'
import { QuotesPanel } from './Quotes'
import { ChargesMenu } from '../charges'
import { MenuItemsMenu, fetchMenuItems } from '../menulines'
import { PriceBookSearch } from '../pricebook'
import { GripHandle, SortableList } from '../sortable'
import { DocPreview, PreviewModal } from '../receiptpreview'
import { parseTime, showTime, timeHint, addHours } from '../timeinput'
import { LineAhead, useLineSuggestions } from '../lineahead'
import { hexOf } from '../diarycolours'

/* ------------------------------ invoice editor ------------------------------ */
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const plusDays = (iso, n) => { const d = new Date(`${iso}T00:00:00`); d.setDate(d.getDate() + n); return ymd(d) }
const weekOf = (iso) => { const d = new Date(`${iso}T00:00:00`); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return ymd(d) }
const daysApart = (a, b) => Math.round((new Date(`${b}T00:00:00`) - new Date(`${a}T00:00:00`)) / 86400000)
const WEEKDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const dayName = (iso) => (iso ? WEEKDAY[new Date(`${iso}T00:00:00`).getDay()] : '')
const stepKey = (st) => `${st.kind}|${String(st.name || '').trim().toLowerCase()}`
const stepLabel = (st) => (st.kind === 'shop' || st.kind === 'prep' ? `${st.name} day` : st.name)
const stepType = (st) => (st.kind === 'shop' || st.kind === 'prep' ? st.kind : 'custom')
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const dayLabel = (iso) => { const d = new Date(`${iso}T00:00:00`); return `${WEEKDAY[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}` }
// Where a job sits in the Diary, in one line: "Event Mon 7 Dec, 9:30am · Prep Sat 5 Dec · Cook Sun 6 Dec · Shop Fri 4 Dec (suggested)".
export function whereText(w) {
  if (!w) return ''
  const first = `${w.day_label || 'Service day'} ${(w.days || []).map(dayLabel).join(', ')}${w.time ? `, ${showTime(w.time)}` : ''}`
  const steps = (w.steps || []).map((s) => `${s.label} ${dayLabel(s.day)}${s.time ? ` ${showTime(s.time)}` : ''}${s.auto ? ' (suggested)' : ''}`)
  return [first, ...steps].join(' · ')
}
// Where a step sits until a day is picked: the last working day of its window, counted back from the job's first day
// (the same rule the calendar uses). work = working weekdays, 0 = Monday.
const suggestDay = (anchor, st, work) => {
  if (!anchor) return ''
  const hi = plusDays(anchor, -(Number(st.to) || 0))
  const lo = plusDays(anchor, -(Number(st.from) || 0))
  for (let d = hi; d >= lo; d = plusDays(d, -1)) if (work.includes((new Date(`${d}T00:00:00`).getDay() + 6) % 7)) return d
  return hi
}
// "Birthday cake £45": a price typed on the end of the description goes into the price box.
const PRICE_AT_END = /^(.*\S)\s+[£$€]\s?(\d+(?:\.\d{1,2})?)$/
const withTypedPrice = (it) => {
  const m = PRICE_AT_END.exec(String(it.description || ''))
  return m && !(Number(it.unit_price) > 0) ? { ...it, description: m[1], unit_price: Number(m[2]) } : it
}
// Step days as saved on an invoice, or null when there are none (anything malformed counts as none).
const stepsData = (v) => (v && typeof v === 'object' && Array.isArray(v.steps) ? v : null)
// The job's first day. Its shop / prep days are counted back from it.
const anchorOf = (f) => [f.service_date, ...(f.service_days || [])].filter(Boolean).sort()[0] || ''

export function InvoiceEditorModal({ open, onClose, onSaved, initial = null, bookingId = null, clientId = null, prefillItems = null, prefill = null, currency = 'GBP' }) {
  const { user } = useAuth()
  const blank = {
    number: '', status: 'draft', issue_date: todayISO(), due_date: '', paid_date: '',
    items: [], tax_rate: 0, discount: 0, deposit_type: '', deposit_value: 0, notes: '', service_date: '', service_type: '',
    service_time: '', service_package: '', service_days: [], service_steps: null,
  }
  const [form, setForm] = useState(blank)
  const [clients, setClients] = useState([])
  const [bookings, setBookings] = useState([])
  const [menuItems, setMenuItems] = useState([])
  const [linkedBooking, setLinkedBooking] = useState(null)  // the booking this invoice is for (to offer its date-hold deposit as a credit)
  const [sendPreview, setSendPreview] = useState(null)  // { url, email, invoiceId } — confirm before sending
  // Once any save has happened (Save draft / Preview / Send), the invoice exists — later
  // saves PATCH it (no accidental duplicates) and closing refreshes the parent list.
  const [savedId, setSavedId] = useState(null)
  const [savedMidEdit, setSavedMidEdit] = useState(false)
  const [services, setServices] = useState([])   // how each service runs (Calendar → Your services): names, steps, packages
  const [timeText, setTimeText] = useState('')    // the time on the day, as typed ("12", "4:30pm")
  const [workDays, setWorkDays] = useState([0, 1, 2, 3, 4, 5])   // 0 = Monday (Calendar → Your services → working days)
  // What the last save did in the Diary: {where} (the job's days as the Diary has them) or {error} (why it isn't there).
  const [diary, setDiary] = useState(null)
  const [newClient, setNewClient] = useState(null)   // {name, email, phone} while adding a client from here

  useEffect(() => {
    if (!open) return
    setSavedId(initial?.id || null)
    setSavedMidEdit(false)
    setDiary(null)
    setNewClient(null)
    api.get('/clients').then(setClients).catch(() => {})
    api.get('/jobs/setup').then((r) => setServices(r.services || [])).catch(() => {})
    api.get('/diary/rules').then((r) => { if (Array.isArray(r?.work_days)) setWorkDays(r.work_days) }).catch(() => {})
    if (!bookingId) api.get('/bookings').then(setBookings).catch(() => {})
    setTimeText(showTime(initial?.service_time || prefill?.service_time || ''))
    if (initial) setForm({ ...blank, ...initial, service_days: initial.service_days || [], service_steps: stepsData(initial.service_steps), items: (initial.items || []).map((it) => ({ ...it, id: it.id || uid() })) })
    else {
      // Seed a new invoice with the chef's saved defaults (notes + deposit) from Settings → Invoices,
      // plus any prefilled line items (e.g. "Build an invoice from this menu").
      const seeded = {
        ...blank, ...(prefill || {}), client_id: clientId ?? prefill?.client_id ?? null,
        items: prefillItems || [],
        notes: user?.invoice_notes_default || '',
        deposit_type: user?.invoice_deposit_percent ? 'percent' : '',
        deposit_value: user?.invoice_deposit_percent || 0,
      }
      setForm(seeded)
      api.get('/finance/next-invoice-number').then(({ number }) => setForm((f) => ({ ...f, number: f.number || number }))).catch(() => {})
    }
  }, [open, initial]) // eslint-disable-line react-hooks/exhaustive-deps

  // The job's shop / prep days as they are on the calendar right now (picked there, by Mise or on this invoice before),
  // so this invoice shows them and saving it never undoes them.
  useEffect(() => {
    const jobId = bookingId ?? initial?.booking_id
    if (!open || !jobId || !(initial?.service_date || prefill?.service_date)) return
    api.get(`/jobs/${jobId}`).then((j) => {
      if (!j?.steps?.length) return
      const steps = j.steps.map((st) => ({
        kind: st.kind, name: st.name,
        sessions: (st.sessions || []).map((s) => (s.auto ? { day: '', time: '' } : { day: s.day || '', time: s.time || '' })),
      }))
      setForm((f) => ({ ...f, service_steps: { anchor: (j.days || [])[0] || anchorOf(f), steps } }))
    }).catch(() => {})
  }, [open, initial]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const id = bookingId ?? form.booking_id
    if (!open || !id) { setLinkedBooking(null); return }
    api.get(`/bookings/${id}`).then(setLinkedBooking).catch(() => setLinkedBooking(null))
  }, [open, bookingId, form.booking_id]) // eslint-disable-line react-hooks/exhaustive-deps

  // Priced dishes to pull onto a line — refreshed when the linked booking changes
  // (same as the quote editor), so picking a booking mid-edit surfaces its menu.
  useEffect(() => {
    if (!open) return
    fetchMenuItems(bookingId ?? form.booking_id ?? null).then(setMenuItems).catch(() => {})
  }, [open, form.booking_id]) // eslint-disable-line react-hooks/exhaustive-deps

  // Start typing a line and it suggests what you've charged for before, your menus, packages and charges.
  const charges = useMemo(() => user?.service_charges || [], [user])
  const pool = useLineSuggestions({ open, menuItems, charges, services })

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  const [moreDay, setMoreDay] = useState('')
  // The service decides the job's shop / prep steps; a package can cover several days and sets how long each runs.
  const svc = services.find((x) => x.name.toLowerCase() === (form.service_type || '').trim().toLowerCase())
  const svcPackage = (svc?.packages || []).find((p) => p.name === form.service_package)
  const multiDay = !!svcPackage && svcPackage.days > 1
  const spread = (week, n) => (n === 3 ? [0, 2, 4] : n === 5 ? [0, 1, 2, 3, 4] : [...Array(Math.min(n, 7)).keys()]).map((i) => plusDays(week, i))
  // Moving the service day (or a package's days) moves the shop / prep days you picked by the same number of days, so
  // the gap you chose stays. Suggested days simply follow.
  const update = (next) => {
    setDiary(null)
    const a = anchorOf(form), b = anchorOf(next)
    if (next.service_steps?.steps && a && b && a !== b) {
      const n = daysApart(a, b)
      next = { ...next, service_steps: { anchor: b, steps: next.service_steps.steps.map((st) => ({ ...st, sessions: (st.sessions || []).map((s) => (s.day ? { ...s, day: plusDays(s.day, n) } : s)) })) } }
    }
    setForm(next)
  }
  const pickPackage = (name) => {
    const p = (svc?.packages || []).find((x) => x.name === name)
    const days = p && p.days > 1 ? spread(weekOf(form.service_date || todayISO()), p.days) : []
    update({ ...form, service_package: name, service_days: days, service_date: days[0] || form.service_date })
  }
  const toggleServiceDay = (iso) => {
    const cur = form.service_days || []
    const days = (cur.includes(iso) ? cur.filter((d) => d !== iso) : [...cur, iso]).sort()
    update({ ...form, service_days: days, service_date: days[0] || form.service_date })
  }
  const parsedStart = parseTime(timeText)
  const items = form.items || []
  const setItem = (i, key, value) => setForm({ ...form, items: items.map((it, idx) => (idx === i ? { ...it, [key]: value } : it)) })
  const addItem = (line) => setForm({ ...form, items: [...items, line] })
  const dupItem = (i) => setForm({ ...form, items: [...items.slice(0, i + 1), { ...items[i], id: uid() }, ...items.slice(i + 1)] })
  const removeItem = (i) => setForm({ ...form, items: items.filter((_, idx) => idx !== i) })
  // A suggestion fills the line: its wording and price (and, for a dish, which menu dish it is, so the booking's menu follows).
  const pickSuggestion = (i, s) => setForm((f) => ({
    ...f,
    items: (f.items || []).map((it, idx) => {
      if (idx !== i) return it
      const { course, name, ...rest } = it // eslint-disable-line no-unused-vars
      return { ...rest, description: s.label, unit_price: Number(s.price) > 0 ? Number(s.price) : it.unit_price, qty: Number(it.qty) > 0 ? it.qty : 1,
        ...(s.course || s.name ? { course: s.course || '', name: s.name || '' } : {}) }
    }),
  }))
  const commitLine = (i) => setForm((f) => ({ ...f, items: (f.items || []).map((it, idx) => (idx === i && !it.section ? withTypedPrice(it) : it)) }))
  // Enter on a line: its price is read off the end ("£45"), then on to the next line (a new one after the last).
  const nextLine = (i) => {
    const id = uid()
    let target = null
    setForm((f) => {
      const its = (f.items || []).map((it, idx) => (idx === i && !it.section ? withTypedPrice(it) : it))
      const after = its.slice(i + 1).find((x) => !x.section)
      if (after) { target = after.id; return { ...f, items: its } }
      target = id
      return { ...f, items: [...its, { id, description: '', qty: 1, unit_price: 0 }] }
    })
    setTimeout(() => { if (target) document.querySelector(`[data-line-desc="${target}"]`)?.focus() }, 40)
  }
  const [uploadingReceipt, setUploadingReceipt] = useState(false)
  // Grocery reimbursement (personal chef services): upload the shop receipt and it becomes a line
  // the client can open from the invoice. The chef types the amount; the receipt link rides on the line.
  // A deposit the client has already paid, taken off as a minus line. If this invoice's booking has a paid deposit,
  // the line is marked so saving the invoice records the deposit as used.
  const deductDeposit = (v) => {
    if (!v) return
    let amt = Number(v)
    if (v === 'other') {
      const typed = window.prompt('Deposit amount already paid')
      amt = Number(String(typed || '').replace(/[^0-9.]/g, ''))
    }
    if (!(amt > 0)) return
    const credit = !!(linkedBooking?.deposit_paid && !linkedBooking.deposit_applied && !items.some((it) => it.deposit_credit))
    addItem({ id: uid(), description: 'Deposit already paid', qty: 1, unit_price: -amt, ...(credit ? { deposit_credit: true } : {}) })
  }
  const uploadReceipt = (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setUploadingReceipt(true)
    api.upload(file)
      .then(({ url }) => { addItem({ id: uid(), description: 'Groceries (receipt attached)', qty: 1, unit_price: 0, receipt_url: url }); toast('Receipt attached — type the amount on the new line') })
      .catch(toastErr).finally(() => setUploadingReceipt(false))
  }
  const total = invoiceTotal(form)
  const depositDue = form.deposit_type === 'percent'
    ? Math.max(0, total * (Number(form.deposit_value) || 0) / 100)
    : form.deposit_type === 'amount' ? Math.min(Number(form.deposit_value) || 0, total) : 0

  // Several dates on one invoice without a package (one payment for two visits): the first day + the extra days.
  const extraDays = multiDay ? [] : [...new Set((form.service_days || []).filter((d) => d && d !== form.service_date))].sort()
  const allDays = [...new Set([form.service_date, ...extraDays].filter(Boolean))].sort()

  // The service's own steps (shop, prep, anything you added, e.g. Cook), each on the day picked here or its suggested day.
  const anchor = anchorOf(form)
  const svcSteps = (svc?.steps || []).filter((st) => st.on)
  const sessionsOf = (st) => {
    const p = (form.service_steps?.steps || []).find((x) => stepKey(x) === stepKey(st))
    return p?.sessions?.length ? p.sessions : [{ day: '', time: '' }]
  }
  const setSessions = (st, fn) => {
    setDiary(null)
    setForm((f) => {
      const cur = f.service_steps?.steps || []
      const have = cur.find((x) => stepKey(x) === stepKey(st))
      const sessions = fn(have?.sessions?.length ? have.sessions : [{ day: '', time: '' }])
      const steps = have ? cur.map((x) => (x === have ? { ...x, sessions } : x)) : [...cur, { kind: st.kind, name: st.name, sessions }]
      return { ...f, service_steps: { anchor: anchorOf(f), steps } }
    })
  }
  // A client who isn't in Clients yet (a first booking) is added from here, so the invoice can still put the job in the Diary.
  const addClient = () => {
    const name = (newClient?.name || '').trim()
    if (!name) return
    api.post('/clients', { name, email: (newClient.email || '').trim(), phone: (newClient.phone || '').trim() })
      .then((c) => {
        setClients((cs) => [...cs, c])
        setForm((f) => ({ ...f, client_id: c.id }))
        setNewClient(null)
        setDiary(null)
        toast(`${c.name} added to your clients`, 'sage')
      })
      .catch(toastErr)
  }
  const newClientKey = (e) => { if (e.key === 'Enter') { e.preventDefault(); addClient() } if (e.key === 'Escape') { e.stopPropagation(); setNewClient(null) } }
  const setStepDay = (st, ii, day) => setSessions(st, (ss) => ss.map((s, k) => (k === ii ? { ...s, day } : s)))
  const addStepDay = (st) => setSessions(st, (ss) => [...ss, { day: '', time: '' }])
  const removeStepDay = (st, ii) => setSessions(st, (ss) => (ss.length > 1 ? ss.filter((_, k) => k !== ii) : [{ day: '', time: '' }]))

  const buildPayload = () => {
    const serviceDate = multiDay ? form.service_date : (allDays[0] || '')
    const serviceDays = multiDay ? [...(form.service_days || [])].sort() : (allDays.length > 1 ? allDays : [])
    return {
      ...form, tax_rate: Number(form.tax_rate) || 0, discount: Number(form.discount) || 0,
      service_time: parseTime(timeText) || '',
      service_date: serviceDate,
      service_days: serviceDays,
      service_package: svcPackage ? svcPackage.name : '',
      // Only sent once days have been picked here or read from the calendar: an invoice that never had any keeps its job as it is.
      service_steps: stepsData(form.service_steps)
        ? { anchor: [serviceDate, ...serviceDays].filter(Boolean).sort()[0] || '', steps: form.service_steps.steps }
        : (initial?.service_steps ?? null),
      deposit_type: form.deposit_type || '', deposit_value: Number(form.deposit_value) || 0,
      client_id: form.client_id ? Number(form.client_id) : null,
      booking_id: bookingId ?? (form.booking_id ? Number(form.booking_id) : null),
      // A completely blank line (no wording, no price, nothing attached) is left off: Enter makes a fresh line ready to type.
      items: items.filter((it) => it.section || String(it.description || '').trim() || Number(it.unit_price) || it.receipt_url).map((it) => (it.section
        ? { id: it.id, description: it.description, section: true }             // a break/heading — no qty/price
        : ((t) => ({ ...t, qty: Number(t.qty) || 0, unit_price: Number(t.unit_price) || 0 }))(withTypedPrice(it)))),
    }
  }
  // When an invoice tied to a booking is saved, pull its menu items into that booking's Menu
  // tab so the menu isn't entered twice. Non-destructive: only adds dishes not already there,
  // matched by course+name; skips section breaks and charges/custom lines (a line counts as a
  // menu item if it came from the menu picker or is typed "Course | Name").
  const syncMenuToBooking = async (inv) => {
    const bkId = inv?.booking_id
    if (!bkId) return
    const dishes = (form.items || []).filter((it) => !it.section).map((it) => {
      let { course, name } = it
      if (course == null && name == null) {
        const parts = String(it.description || '').split(' | ')
        if (parts.length >= 2) { course = parts[0].trim(); name = parts.slice(1).join(' | ').trim() }
      }
      return { course: (course || '').trim(), name: (name || '').trim(), price: Number(it.unit_price) || 0 }
    }).filter((d) => d.name)
    if (!dishes.length) return
    try {
      const bk = await api.get(`/bookings/${bkId}`)
      const menu = bk.menu || []
      const key = (d) => `${(d.course || '').toLowerCase()}|${(d.name || '').toLowerCase()}`
      const have = new Set(menu.map(key))
      // Grow `have` as we add so two lines of the same dish (e.g. its 32oz and 58oz
      // sizes, which share the base dish name) only add it once.
      const additions = dishes.filter((d) => !have.has(key(d)) && have.add(key(d)))
        .map((d) => ({ id: uid(), course: d.course, name: d.name, recipe_id: null, serves: '', price: d.price, notes: '' }))
      if (additions.length) await api.patch(`/bookings/${bkId}`, { menu: [...menu, ...additions] })
    } catch { /* best-effort — never block the invoice save */ }
  }
  const persist = () => (savedId ? api.patch(`/invoices/${savedId}`, buildPayload()) : api.post('/invoices', buildPayload()))
    .then(async (inv) => {
      setSavedId(inv.id); setSavedMidEdit(true)
      // Invoice-first: a client + a service date puts this work in the Diary (a linked booking is created or kept in step),
      // with the shop / prep days picked above. What happened is always said back: where the job is now, or why it isn't.
      let note = null
      if (inv.service_date && inv.client_id) {
        try {
          const r = await api.post(`/invoices/${inv.id}/sync-booking`)
          if (r?.booking_id) { inv = { ...inv, booking_id: r.booking_id }; setForm((f) => ({ ...f, booking_id: r.booking_id })) }
          if (r?.ok === false) note = { error: r.reason || 'It isn’t in your Diary yet.' }
          else if (r?.where) note = { where: r.where }
        } catch (err) {
          note = { error: `It couldn’t go in your Diary just now${err?.message ? ` (${err.message})` : ''}. Save again in a moment.` }
        }
      } else if (inv.service_date) {
        note = { error: 'Choose the client to put this job in your Diary.' }
      }
      setDiary(note)
      await syncMenuToBooking(inv)
      // A date-hold deposit credited on this invoice is now spent: don't offer it again on the next one.
      if (linkedBooking && !linkedBooking.deposit_applied && (form.items || []).some((it) => it.deposit_credit)) {
        try { const b = await api.patch(`/bookings/${linkedBooking.id}`, { deposit_applied: true }); setLinkedBooking(b) } catch { /* best-effort */ }
      }
      return { ...inv, diary: note }
    })
  const tellDiary = (inv) => {
    if (inv?.diary?.where) toast(`Saved. In your Diary: ${whereText(inv.diary.where)}`, 'sage')
    else if (inv?.diary?.error) toast(`Saved. ${inv.diary.error}`, 'red')
  }
  const save = (e) => { e.preventDefault(); persist().then((inv) => { tellDiary(inv); onSaved(inv) }).catch(toastErr) }
  // Save where you are and keep editing — for long invoices filled in over several sittings.
  const saveDraft = () => persist()
    .then((inv) => (inv?.diary?.error ? tellDiary(inv) : toast('Draft saved — pick it up any time from your invoices list', 'sage')))
    .catch(toastErr)
  // If anything was saved mid-edit, closing must refresh the parent list (onSaved closes too).
  const close = () => (savedMidEdit ? onSaved() : onClose())
  // Preview the polished invoice document (saving first), in a new tab — also the print/PDF view.
  const preview = () => {
    persist()
      .then((inv) => api.post(`/invoices/${inv.id}/share`))
      .then((r) => window.open(r.public_url, '_blank'))
      .catch(toastErr)
  }
  // Sending now goes through a confirm-with-preview step so nothing goes out too soon.
  const openSendPreview = () => {
    persist()
      .then((inv) => api.post(`/invoices/${inv.id}/share`).then((r) => {
        const client = clients.find((c) => String(c.id) === String(form.client_id))
        setSendPreview({ url: r.public_url, email: client?.email || '', invoiceId: inv.id })
      }))
      .catch(toastErr)
  }
  const confirmSend = () => {
    api.post(`/invoices/${sendPreview.invoiceId}/share?send=true`)
      .then((r) => {
        navigator.clipboard?.writeText(r.public_url)
        toast(r.emailed ? 'Invoice emailed to your client — link copied too' : 'Invoice link copied to share', 'sage')
        setSendPreview(null)
        onSaved()
      })
      .catch(toastErr)
  }
  const duplicate = () => {
    if (savedId) api.post(`/invoices/${savedId}/duplicate`)
      .then(() => { toast('Invoice duplicated — new draft added to your list', 'sage'); onSaved() }).catch(toastErr)
  }
  const remove = () => {
    if (savedId && window.confirm('Delete this invoice?')) api.del(`/invoices/${savedId}`).then(onSaved).catch(toastErr)
  }

  return (
    <>
    <Modal open={open} onClose={close} title={savedId ? `Edit ${form.number || 'invoice'}` : 'New invoice'} wide>
      <form onSubmit={save} className="space-y-5">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Field label="Number"><Input value={form.number} onChange={set('number')} /></Field>
          <Field label="Status">
            <Select value={form.status} onChange={set('status')}>
              {INVOICE_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </Select>
          </Field>
          <Field label="Issued"><Input type="date" value={form.issue_date} onChange={set('issue_date')} /></Field>
          <Field label="Due"><Input type="date" value={form.due_date} onChange={set('due_date')} /></Field>
          {form.status === 'paid' && <Field label="Paid on"><Input type="date" value={form.paid_date || ''} onChange={set('paid_date')} /></Field>}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2" data-invoice-who>
          <Field label="Client">
            <Select value={form.client_id || ''} data-invoice-client
              onChange={(e) => { setDiary(null); if (e.target.value === '__new') setNewClient({ name: '', email: '', phone: '' }); else { setNewClient(null); set('client_id')(e) } }}>
              <option value="">— None —</option>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              <option value="__new">+ Add a new client</option>
            </Select>
          </Field>
          <Field label="Service" hint="Sets the shop, prep and other days below.">
            <ComboInput value={form.service_type || ''} onChange={(e) => update({ ...form, service_type: e.target.value, service_package: '', service_days: form.service_package ? [] : extraDays })} options={[...new Set([...services.map((x) => x.name), ...(user?.services || [])])]} data-service-type />
          </Field>
          {svc?.packages?.length ? (
            <Field label="Package" hint={svcPackage ? `${svcPackage.days} day${svcPackage.days > 1 ? 's' : ''} · ${svcPackage.hours} hours a day` : 'Optional'}>
              <Select value={form.service_package || ''} onChange={(e) => pickPackage(e.target.value)} data-service-package>
                <option value="">No package</option>
                {svc.packages.map((p) => <option key={p.id || p.name} value={p.name}>{p.name}</option>)}
              </Select>
            </Field>
          ) : null}
          {!bookingId && (
            <Field label="Booking (optional)" hint="Menu items on this invoice sync to the booking’s Menu tab.">
              <Select value={form.booking_id || ''} onChange={set('booking_id')}>
                <option value="">— None —</option>
                {bookings.map((b) => <option key={b.id} value={b.id}>{b.title || `Booking #${b.id}`}</option>)}
              </Select>
            </Field>
          )}
          {newClient ? (
            <div className="rounded-xl border border-copper/50 p-3 sm:col-span-2" data-new-client>
              <p className="label">New client</p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <Input value={newClient.name} onChange={(e) => setNewClient({ ...newClient, name: e.target.value })} onKeyDown={newClientKey}
                  placeholder="Name" aria-label="New client's name" autoFocus data-new-client-name />
                <Input type="email" value={newClient.email} onChange={(e) => setNewClient({ ...newClient, email: e.target.value })} onKeyDown={newClientKey}
                  placeholder="Email (to send the invoice)" aria-label="New client's email" data-new-client-email />
                <Input type="tel" value={newClient.phone} onChange={(e) => setNewClient({ ...newClient, phone: e.target.value })} onKeyDown={newClientKey}
                  placeholder="Phone (optional)" aria-label="New client's phone" data-new-client-phone />
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Button type="button" size="sm" onClick={addClient} disabled={!newClient.name.trim()} data-new-client-add>Add client</Button>
                <Button type="button" size="sm" variant="ghost" onClick={() => setNewClient(null)}>Cancel</Button>
                <span className="text-xs text-fg/45">They go into Clients too.</span>
              </div>
            </div>
          ) : null}
        </div>

        <section className="rounded-xl border border-line p-3 sm:p-4" data-job-days>
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h3 className="font-display text-[15px] font-semibold">Days for this job</h3>
            <p className="text-xs text-fg/50">They go straight into your Diary and onto your phone.</p>
          </div>
          {anchor && !form.client_id && !newClient ? (
            <p className="mb-3 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200" data-diary-warning>
              Choose the client above, or <button type="button" className="font-semibold underline" onClick={() => setNewClient({ name: '', email: '', phone: '' })}>add a new client</button>, so this job goes in your Diary with these days.
            </p>
          ) : null}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label={multiDay ? 'First day' : svc?.day_label ? `Service day · ${svc.day_label}` : 'Service day'} hint={form.service_date ? 'Puts this job on your calendar, with the days below.' : 'The day you are cooking or delivering. Add it to put this job on your calendar.'}>
              <Input type="date" value={form.service_date || ''} onChange={(e) => update({ ...form, service_date: e.target.value, service_days: multiDay && e.target.value ? spread(weekOf(e.target.value), svcPackage.days) : extraDays })} data-service-date className={!form.service_date && form.client_id ? 'ring-1 ring-amber-400/60' : ''} />
            </Field>
            <Field label="Time on the day (optional)" hint={parsedStart && svcPackage ? `Shows as ${showTime(parsedStart)} to ${showTime(addHours(parsedStart, svcPackage.hours))}.` : timeHint(timeText, 'Type it how you like, e.g. 12 or 4:30pm. You can add it later.')}>
              <Input value={timeText} onChange={(e) => { setDiary(null); setTimeText(e.target.value) }} placeholder="e.g. 12 or 4:30pm" data-service-time className={parsedStart === null ? 'ring-1 ring-amber-400/60' : ''} />
            </Field>
            {multiDay ? (
              <div className="sm:col-span-2" data-service-days>
                <p className="label">Which days <span className="normal-case tracking-normal text-fg/45">({(form.service_days || []).length} of {svcPackage.days} for {svcPackage.name})</span></p>
                <div className="flex flex-wrap gap-1.5">
                  {Array.from({ length: 7 }, (_, i) => plusDays(weekOf(form.service_date || todayISO()), i)).map((iso) => {
                    const on = (form.service_days || []).includes(iso)
                    return <button key={iso} type="button" onClick={() => toggleServiceDay(iso)} aria-pressed={on} data-service-day={iso}
                      className={cls('rounded-full border px-3 py-1 text-xs', on ? 'border-copper bg-copper text-ink' : 'border-line text-fg/65 hover:border-copper/60')}>{fmtDate(iso)}</button>
                  })}
                </div>
              </div>
            ) : null}
            {!multiDay && form.service_date ? (
              <div className="sm:col-span-2" data-more-days>
                <p className="label">More days on this invoice <span className="normal-case tracking-normal text-fg/45">(optional: when one payment covers several dates)</span></p>
                <div className="flex flex-wrap items-center gap-1.5">
                  {extraDays.map((iso) => (
                    <span key={iso} className="inline-flex items-center gap-1.5 rounded-full border border-copper/60 px-3 py-1 text-xs" data-extra-day={iso}>
                      {fmtDate(iso)}
                      <button type="button" aria-label={`Remove ${fmtDate(iso)}`} className="text-fg/50 hover:text-fg" onClick={() => update({ ...form, service_days: extraDays.filter((d) => d !== iso) })}>×</button>
                    </span>
                  ))}
                  <Input type="date" className="!w-40" value={moreDay} onChange={(e) => setMoreDay(e.target.value)} aria-label="Another day" data-more-day />
                  <Button type="button" size="sm" variant="secondary" disabled={!moreDay || moreDay === form.service_date || extraDays.includes(moreDay)}
                    onClick={() => { update({ ...form, service_days: [...extraDays, moreDay] }); setMoreDay('') }} data-add-day>Add this day</Button>
                </div>
              </div>
            ) : null}
          </div>

          {anchor && svcSteps.length ? (
            <div className="mt-4 border-t border-line pt-3" data-step-days>
              <p className="label">Before the day</p>
              <div className="divide-y divide-line/60">
                {svcSteps.map((st) => {
                  const sessions = sessionsOf(st)
                  return sessions.map((s, ii) => {
                    const day = s.day || suggestDay(anchor, st, workDays)
                    return (
                      <div key={`${stepKey(st)}-${ii}`} className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 py-2" data-step-day={st.kind} data-step-name={st.name}>
                        <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: hexOf(stepType(st)) }} aria-hidden="true" />
                        <span className="w-[4.75rem] text-sm font-medium leading-tight sm:w-32">{stepLabel(st)}{sessions.length > 1 ? ` ${ii + 1}` : ''}</span>
                        <Input type="date" value={day} onChange={(e) => setStepDay(st, ii, e.target.value)} className="!w-36 sm:!w-40" aria-label={stepLabel(st)} data-step-date />
                        <span className="w-8 text-xs text-fg/55">{dayName(day)}</span>
                        {!s.day
                          ? <span className="rounded-full border border-dashed border-fg/30 px-2 py-0.5 text-[11px] text-fg/55" data-step-suggested>suggested</span>
                          : <button type="button" className="text-xs font-medium text-copper hover:underline" onClick={() => setStepDay(st, ii, '')} data-step-reset>Use the suggested day</button>}
                        {sessions.length > 1 ? <button type="button" className="ml-auto px-1 text-fg/45 hover:text-red-500" aria-label={`Remove this ${stepLabel(st).toLowerCase()}`} onClick={() => removeStepDay(st, ii)} data-step-remove>×</button> : null}
                      </div>
                    )
                  })
                })}
              </div>
              <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
                {svcSteps.map((st) => (
                  <button key={stepKey(st)} type="button" className="text-xs font-medium text-copper hover:underline" onClick={() => addStepDay(st)} data-step-add={st.kind}>+ Another {stepLabel(st).toLowerCase()}</button>
                ))}
              </div>
              <p className="mt-2 text-xs text-fg/50">Pick any day that suits this job. A suggested day comes from Calendar → Your services and moves with the service day.</p>
            </div>
          ) : anchor && svc && !svcSteps.length ? (
            <p className="mt-3 text-xs text-fg/55">No shop or prep for {svc.name}. Switch them on under Calendar → Your services.</p>
          ) : null}
          {diary?.where ? (
            <p className="mt-3 rounded-lg bg-sage/10 px-3 py-2 text-sm" data-diary-where>
              <span className="font-semibold text-sage">In your Diary:</span> <span className="text-fg/75">{whereText(diary.where)}</span>
            </p>
          ) : diary?.error ? (
            <p className="mt-3 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-200" data-diary-error>
              {diary.error}
            </p>
          ) : null}
        </section>

        <div>
          <p className="label">Line items</p>
          <p className="mb-1.5 text-xs text-fg/45">Start typing and pick a suggestion, or type a price on the end (e.g. Birthday cake £45). Enter goes to the next line. Drag the ⠿ handle to reorder.</p>
          <SortableList items={items} onReorder={(next) => setForm({ ...form, items: next })} className="space-y-2.5 sm:space-y-1.5">
            {(it, sort) => {
              const i = items.indexOf(it)
              return (
                <li key={it.id} {...sort.row} className={cls('flex items-start gap-1', sort.active && 'cursor-grabbing')}>
                  <GripHandle handle={sort.grip} />
                  {it.section ? (
                    <div className="grid flex-1 grid-cols-12 items-center gap-1.5 rounded-lg bg-parchment/40 px-1 py-0.5">
                      <Input className="col-span-10 font-display font-semibold" placeholder="Section heading — e.g. DAY 1 (no price)"
                        value={it.description} onChange={(e) => setItem(i, 'description', e.target.value)} />
                      <IconButton icon="copy" label="Duplicate line" className="col-span-1 justify-self-center self-center" onClick={() => dupItem(i)} />
                      <IconButton icon="trash" label="Remove line" className="col-span-1 justify-self-center self-center" onClick={() => removeItem(i)} />
                    </div>
                  ) : (
                    <div className="grid flex-1 grid-cols-12 gap-1.5">
                      <div className="relative col-span-12 flex items-center gap-1 sm:col-span-5">
                        <LineAhead className="min-w-0 flex-1" value={it.description} pool={pool} currency={currency}
                          onChange={(v) => setItem(i, 'description', v)} onPick={(s) => pickSuggestion(i, s)}
                          onEnter={() => nextLine(i)} onBlur={() => commitLine(i)} data-line-desc={it.id} />
                        {it.receipt_url && <a href={it.receipt_url} target="_blank" rel="noreferrer" className="shrink-0 text-xs text-copper underline" title="Open the attached receipt" data-line-receipt>receipt</a>}
                      </div>
                      <Input className="col-span-4 sm:col-span-2" type="number" step="any" placeholder="Qty" aria-label="Quantity" value={it.qty} onChange={(e) => setItem(i, 'qty', e.target.value)} />
                      <Input className="col-span-6 sm:col-span-3" type="number" step="0.01" placeholder="Unit price" aria-label="Unit price" value={it.unit_price} onChange={(e) => setItem(i, 'unit_price', e.target.value)} />
                      <IconButton icon="copy" label="Duplicate line" className="col-span-1 justify-self-center self-center" onClick={() => dupItem(i)} />
                      <IconButton icon="trash" label="Remove line" className="col-span-1 justify-self-center self-center" onClick={() => removeItem(i)} />
                    </div>
                  )}
                </li>
              )
            }}
          </SortableList>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Button type="button" size="sm" variant="secondary" icon="plus" onClick={() => addItem({ id: uid(), description: '', qty: 1, unit_price: 0 })} data-add-line>Add line</Button>
            <Button type="button" size="sm" variant="ghost" icon="menu" onClick={() => addItem({ id: uid(), description: '', section: true })}>Add break</Button>
            <MenuItemsMenu items={menuItems} currency={currency} className="w-auto" onAdd={addItem} />
            <ChargesMenu saved={user?.service_charges || []} className="w-auto" onAdd={addItem} />
            <select value="" onChange={(e) => deductDeposit(e.target.value)} className="rounded-lg border border-fg/15 bg-transparent px-2.5 py-1 text-xs font-medium" aria-label="Deduct a deposit" data-deduct-deposit>
              <option value="">− Deduct a deposit…</option>
              {linkedBooking?.deposit_amount > 0 && Number(linkedBooking.deposit_amount) !== 15 ? <option value={String(linkedBooking.deposit_amount)}>{fmtMoney(linkedBooking.deposit_amount, currency)} deposit paid</option> : null}
              <option value="15">{fmtMoney(15, currency)} date-hold deposit</option>
              <option value="other">Another amount…</option>
            </select>
            <label className={cls('inline-flex cursor-pointer items-center gap-1 rounded-lg border border-fg/15 px-2.5 py-1 text-xs font-medium hover:bg-fg/5', uploadingReceipt && 'opacity-60')} title="Grocery reimbursement: attach the shop receipt as a line the client can open">
              <input type="file" accept=".pdf,.png,.jpg,.jpeg,.webp" className="sr-only" onChange={uploadReceipt} disabled={uploadingReceipt} data-receipt-upload />
              {uploadingReceipt ? 'Uploading…' : '+ Upload a grocery receipt'}
            </label>
          </div>
          {linkedBooking?.deposit_paid && linkedBooking.deposit_amount > 0 && !linkedBooking.deposit_applied && !items.some((it) => it.deposit_credit) && (
            <div className="mt-2 flex flex-wrap items-center gap-2 rounded-lg border border-copper/50 bg-copper/5 px-3 py-2 text-sm" data-deposit-credit>
              <span>This booking has a <strong>{fmtMoney(linkedBooking.deposit_amount, currency)}</strong> date-hold deposit already paid.</span>
              <Button type="button" size="sm" variant="secondary" onClick={() => addItem({ id: uid(), description: 'Date-hold deposit already paid', qty: 1, unit_price: -Number(linkedBooking.deposit_amount), deposit_credit: true })} data-deposit-credit-btn>Take it off this invoice</Button>
            </div>
          )}
          <p className="mt-1 text-xs text-fg/45">Grocery reimbursement: upload the shop receipt, then type the amount on the line it adds. The client gets a “View receipt” link on the invoice.</p>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <Field label={`${user?.invoice_tax_label || 'Tax'} rate %`}><Input type="number" step="0.1" value={form.tax_rate} onChange={set('tax_rate')} /></Field>
          <Field label="Discount"><Input type="number" step="0.01" value={form.discount} onChange={set('discount')} /></Field>
          <div className="self-end rounded-lg bg-ink px-4 py-2 text-right text-cream">
            <p className="text-[10px] uppercase tracking-wider text-cream/50">Total</p>
            <p className="font-display text-lg font-semibold" data-invoice-total>{fmtMoney(total, currency)}</p>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Payment terms">
            <Select value={form.deposit_type} onChange={set('deposit_type')}>
              <option value="">Pay in full</option>
              <option value="percent">Deposit (%)</option>
              <option value="amount">Deposit (fixed)</option>
            </Select>
          </Field>
          {form.deposit_type
            ? <Field label={form.deposit_type === 'percent' ? 'Deposit %' : 'Deposit amount'}>
                <Input type="number" step={form.deposit_type === 'percent' ? '1' : '0.01'} min="0" value={form.deposit_value} onChange={set('deposit_value')} />
              </Field>
            : <div />}
          {form.deposit_type
            ? <div className="self-end rounded-lg border border-line bg-parchment/40 px-3 py-2 text-right text-sm">
                <p className="text-[10px] uppercase tracking-wider text-fg/45">Deposit · Balance</p>
                <p className="font-semibold">{fmtMoney(depositDue, currency)} · {fmtMoney(total - depositDue, currency)}</p>
              </div>
            : <div />}
        </div>
        <Field label="Notes" hint="Press Enter for a new line — it shows as a new line on the invoice."><Textarea rows={3} value={form.notes} onChange={set('notes')} placeholder="Payment terms, delivery details, anything the client should know…" /></Field>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            {savedId && <Button type="button" variant="danger" icon="trash" onClick={remove}>Delete</Button>}
            {savedId && <Button type="button" variant="ghost" icon="copy" onClick={duplicate}>Duplicate</Button>}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="ghost" onClick={close}>Cancel</Button>
            <Button type="button" variant="secondary" icon="doc" onClick={saveDraft}>{!form.status || form.status === 'draft' ? 'Save draft' : 'Save & continue'}</Button>
            <Button type="button" variant="ghost" icon="external" onClick={preview}>Preview / print</Button>
            <Button type="button" variant="secondary" icon="mail" onClick={openSendPreview}>Send to client</Button>
            <Button>{savedId ? 'Save invoice' : 'Create invoice'}</Button>
          </div>
        </div>
      </form>
    </Modal>

    {/* Confirm-before-send: a real preview of the invoice, then one deliberate click to send. */}
    <Modal open={!!sendPreview} onClose={() => setSendPreview(null)} title="Preview & send" wide>
      {sendPreview && (
        <div className="space-y-3">
          <p className="text-sm text-fg/70">
            {sendPreview.email
              ? <>This will email the invoice to <span className="font-semibold text-fg">{sendPreview.email}</span> from your business address, and copy the link.</>
              : <>This client has no email on file — confirming marks the invoice sent and copies the link for you to share.</>}
          </p>
          <div className="overflow-hidden rounded-lg border border-line bg-white">
            <iframe title="Invoice preview" src={sendPreview.url} className="h-[60vh] w-full" />
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setSendPreview(null)}>Cancel</Button>
            <Button type="button" variant="ghost" icon="external" onClick={() => window.open(sendPreview.url, '_blank')}>Open in new tab</Button>
            <Button type="button" icon="mail" onClick={confirmSend}>{sendPreview.email ? 'Confirm & send' : 'Confirm & mark sent'}</Button>
          </div>
        </div>
      )}
    </Modal>
    </>
  )
}

/* ------------------------------ expense modal ------------------------------- */
const EXPENSE_CATS = ['Ingredients', 'Equipment', 'Travel', 'Staff', 'Kitchen', 'Marketing', 'Insurance', 'Other']

export function ExpenseFormModal({ open, onClose, onSaved, initial = null, bookingId = null }) {
  const { user } = useAuth()
  const cur = user?.currency || 'GBP'
  const sym = SYMBOLS[cur] || '£'
  const blank = { category: 'Ingredients', description: '', amount: '', date: todayISO(), supplier: '', receipt_url: '', items: [], booking_id: null }
  const [form, setForm] = useState(blank)
  const [bookings, setBookings] = useState([])
  useEffect(() => {
    if (!open) return
    setForm(initial ? { ...blank, ...initial, items: initial.items || [] } : { ...blank, booking_id: bookingId })
    if (!bookingId) api.get('/bookings').then(setBookings).catch(() => {})
  }, [open, initial]) // eslint-disable-line react-hooks/exhaustive-deps

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  const items = form.items || []
  const usingItems = items.length > 0
  const itemsTotal = items.filter((i) => !i.section).reduce((a, i) => a + (Number(i.cost) || 0), 0)
  const amount = usingItems ? itemsTotal : (Number(form.amount) || 0)
  const setItem = (i, k, v) => setForm({ ...form, items: items.map((it, idx) => (idx === i ? { ...it, [k]: v } : it)) })
  const addItem = (line) => setForm({ ...form, items: [...items, line] })
  const removeItem = (i) => setForm({ ...form, items: items.filter((_, idx) => idx !== i) })
  const addFromPrice = (p) => addItem({ id: uid(), name: p.item_name, qty: p.quantity || '', unit: p.unit || '', cost: p.price || 0 })
  const pickBooking = (e) => {
    const id = e.target.value ? Number(e.target.value) : null
    const bk = bookings.find((b) => b.id === id)
    setForm((f) => ({ ...f, booking_id: id, description: f.description || (bk ? `${bk.title || 'Event'} — ${(f.category || 'expenses').toLowerCase()}` : f.description) }))
  }

  const save = (e) => {
    e.preventDefault()
    const payload = { ...form, amount, items, booking_id: initial?.booking_id ?? bookingId ?? form.booking_id }
    const req = initial?.id ? api.patch(`/expenses/${initial.id}`, payload) : api.post('/expenses', payload)
    req.then(onSaved).catch(toastErr)
  }
  const remove = () => {
    if (initial?.id && window.confirm('Delete this expense?')) api.del(`/expenses/${initial.id}`).then(onSaved).catch(toastErr)
  }
  const uploadReceipt = (e) => {
    const file = e.target.files?.[0]
    if (file) api.upload(file).then(({ url }) => setForm((f) => ({ ...f, receipt_url: url }))).catch(toastErr)
  }

  return (
    <Modal open={open} onClose={onClose} title={initial?.id ? 'Edit expense' : 'Log an expense'} wide>
      <form onSubmit={save} className="space-y-4">
        {!bookingId && bookings.length > 0 && (
          <Field label="For a booking (optional)" hint="Links the spend to an event and titles it for you.">
            <Select value={form.booking_id || ''} onChange={pickBooking}>
              <option value="">— None —</option>
              {bookings.map((b) => <option key={b.id} value={b.id}>{b.title || `Booking #${b.id}`}</option>)}
            </Select>
          </Field>
        )}
        <Field label="Description"><Input value={form.description} onChange={set('description')} placeholder="New Covent Garden produce" required /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Category">
            <Select value={form.category} onChange={set('category')}>
              {EXPENSE_CATS.map((c) => <option key={c}>{c}</option>)}
            </Select>
          </Field>
          <Field label="Date"><Input type="date" value={form.date} onChange={set('date')} /></Field>
        </div>
        <Field label="Supplier / store"><Input value={form.supplier} onChange={set('supplier')} placeholder="Tesco, New Covent Garden…" /></Field>

        <div>
          <p className="label">Items (optional) — build it from your price book</p>
          <PriceBookSearch onPick={addFromPrice} currency={cur}
            placeholder="Search your price book (e.g. cream) then press Enter to add" />
          {items.length > 0 && (
            <div className="mt-2 space-y-1.5">
              {items.map((it, i) => (it.section ? (
                <div key={it.id || i} className="grid grid-cols-12 items-center gap-1.5 rounded-lg bg-parchment/40 px-1 py-0.5">
                  <Input className="col-span-11 font-display font-semibold" placeholder="Store / section — e.g. Tesco" value={it.name || ''} onChange={(e) => setItem(i, 'name', e.target.value)} />
                  <IconButton icon="trash" label="Remove" className="col-span-1 justify-self-center self-center" onClick={() => removeItem(i)} />
                </div>
              ) : (
                <div key={it.id || i} className="grid grid-cols-12 items-center gap-1.5">
                  <Input className="col-span-5" placeholder="Item" value={it.name || ''} onChange={(e) => setItem(i, 'name', e.target.value)} />
                  <Input className="col-span-2" placeholder="Qty" value={it.qty ?? ''} onChange={(e) => setItem(i, 'qty', e.target.value)} />
                  <Input className="col-span-2" placeholder="Unit" value={it.unit ?? ''} onChange={(e) => setItem(i, 'unit', e.target.value)} />
                  <div className="col-span-2 flex items-center gap-1">
                    <span className="shrink-0 text-sm text-fg/50">{sym}</span>
                    <Input type="number" step="0.01" className="min-w-0 flex-1 px-2" placeholder="0" aria-label="Cost" value={it.cost ?? ''} onChange={(e) => setItem(i, 'cost', e.target.value)} />
                  </div>
                  <IconButton icon="trash" label="Remove" className="col-span-1 justify-self-center self-center" onClick={() => removeItem(i)} />
                </div>
              )))}
            </div>
          )}
          <div className="mt-2 flex flex-wrap gap-2">
            <Button type="button" size="sm" variant="secondary" icon="plus" onClick={() => addItem({ id: uid(), name: '', qty: '', unit: '', cost: '' })}>Add item</Button>
            <Button type="button" size="sm" variant="ghost" icon="menu" onClick={() => addItem({ id: uid(), section: true, name: '' })}>Add break</Button>
          </div>
        </div>

        <Field label="Amount" hint={usingItems ? 'Summed from the items above.' : undefined}>
          {usingItems
            ? <div className="rounded-lg border border-line bg-parchment/30 px-3 py-2 font-display text-lg font-semibold">{fmtMoney(amount, cur)}</div>
            : <Input type="number" step="0.01" min="0" value={form.amount} onChange={set('amount')} required />}
        </Field>
        <Field label="Receipt" hint={form.receipt_url ? 'Receipt attached ✓' : 'Photo or PDF up to 10MB'}>
          <input type="file" accept="image/*,.pdf" onChange={uploadReceipt} className="block w-full text-sm text-fg/60 file:mr-3 file:rounded-lg file:border-0 file:bg-ink file:px-3 file:py-2 file:text-xs file:font-medium file:text-cream" />
        </Field>
        <div className="flex justify-between gap-2">
          {initial?.id ? <Button type="button" variant="danger" icon="trash" onClick={remove}>Delete</Button> : <span />}
          <div className="flex gap-2">
            <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
            <Button>{initial?.id ? 'Save' : 'Log expense'}</Button>
          </div>
        </div>
      </form>
    </Modal>
  )
}

/* -------------------------------- mini chart -------------------------------- */
function MonthlyChart({ monthly, currency }) {
  const max = Math.max(...monthly.map((m) => Math.max(m.paid, m.expenses, m.invoiced)), 1)
  const MONTHS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D']
  return (
    <div>
      <div className="flex h-44 items-end gap-1.5">
        {monthly.map((m, i) => (
          <div key={i} className="group relative flex flex-1 items-end justify-center gap-0.5">
            <div className="w-1/3 rounded-t bg-sage/80" style={{ height: `${(m.paid / max) * 100}%` }} />
            <div className="w-1/3 rounded-t bg-copper/30" style={{ height: `${(m.invoiced / max) * 100}%` }} />
            <div className="w-1/3 rounded-t bg-red-300" style={{ height: `${(m.expenses / max) * 100}%` }} />
            <div className="pointer-events-none absolute bottom-full mb-1 hidden whitespace-nowrap rounded bg-ink px-2 py-1 text-[10px] text-cream group-hover:block">
              paid {fmtMoney(m.paid, currency)} · inv {fmtMoney(m.invoiced, currency)} · exp {fmtMoney(m.expenses, currency)}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-1.5">
        {MONTHS.map((m, i) => <span key={i} className="flex-1 text-center text-[10px] text-fg/40">{m}</span>)}
      </div>
      <div className="mt-2 flex justify-center gap-4 text-[11px] text-fg/55">
        <span><span className="mr-1 inline-block h-2 w-2 rounded-sm bg-sage/80" />Paid</span>
        <span><span className="mr-1 inline-block h-2 w-2 rounded-sm bg-copper/30" />Invoiced</span>
        <span><span className="mr-1 inline-block h-2 w-2 rounded-sm bg-red-300" />Expenses</span>
      </div>
    </div>
  )
}

/* ----------------------------------- page ----------------------------------- */
export default function Finance() {
  const { user } = useAuth()
  const cur = user?.currency || 'GBP'
  const [params, setParams] = useSearchParams()
  const [tab, setTab] = useState(() => (['overview', 'quotes', 'invoices', 'expenses'].includes(params.get('tab')) ? params.get('tab') : 'overview'))
  const [summary, setSummary] = useState(null)
  const [invoices, setInvoices] = useState([])
  const [expenses, setExpenses] = useState([])
  const [invoiceModal, setInvoiceModal] = useState({ open: false, initial: null })
  const [expenseModal, setExpenseModal] = useState({ open: false, initial: null })
  const [clients, setClients] = useState([])
  const [q, setQ] = useState('')
  const [receipting, setReceipting] = useState(null)
  const [receiptPreview, setReceiptPreview] = useState(null) // {inv, to, subject, body, marks_paid}

  const load = () => {
    api.get('/finance/summary').then(setSummary).catch(toastErr)
    api.get('/invoices').then(setInvoices).catch(toastErr)
    api.get('/expenses').then(setExpenses).catch(toastErr)
    api.get('/clients').then(setClients).catch(() => setClients([]))
  }
  const clientName = (inv) => clients.find((c) => c.id === inv.client_id)?.name || ''
  // Term search: number, client, status, and every line item (so "jollof" finds every invoice it was ever on).
  const needle = q.trim().toLowerCase()
  const shownInvoices = !needle ? invoices : invoices.filter((inv) => {
    const hay = [inv.number, clientName(inv), inv.status, inv.notes, ...(inv.items || []).map((it) => it.description || it.name || '')].join(' ').toLowerCase()
    return hay.includes(needle)
  })
  const matchingLines = (inv) => needle ? (inv.items || []).filter((it) => (it.description || it.name || '').toLowerCase().includes(needle)).map((it) => it.description || it.name) : []
  // Preview first: the exact email the client will get, then one deliberate confirm.
  const sendReceipt = async (inv) => {
    try { const p = await api.get(`/invoices/${inv.id}/receipt-preview`); setReceiptPreview({ inv, ...p }) } catch (e) { toastErr(e) }
  }
  const confirmReceipt = async () => {
    const inv = receiptPreview?.inv
    if (!inv) return
    setReceipting(inv.id)
    try {
      const r = await api.post(`/invoices/${inv.id}/receipt`)
      toast(r.emailed ? 'Receipt emailed to the client' : 'Marked paid. No client email on file, so nothing was sent.')
      setReceiptPreview(null)
      load()
    } catch (e) { toastErr(e) } finally { setReceipting(null) }
  }
  useEffect(load, [])
  // Opened from Today, Paid & booked or the assistant: /app/finance?tab=invoices&invoice=12 (or &receipt=12).
  useEffect(() => {
    const openId = Number(params.get('invoice')), receiptId = Number(params.get('receipt'))
    if (!openId && !receiptId) return
    const inv = invoices.find((i) => i.id === (openId || receiptId))
    if (!inv) return
    if (openId) setInvoiceModal({ open: true, initial: inv }); else sendReceipt(inv)
    const p = new URLSearchParams(params); p.delete('invoice'); p.delete('receipt'); setParams(p, { replace: true })
  }, [invoices, params]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!summary) return <Spinner />

  return (
    <div>
      <PreviewModal open={!!receiptPreview} onClose={() => setReceiptPreview(null)} title={receiptPreview?.marks_paid ? 'Confirm paid + send this receipt?' : 'Send this receipt?'}
        confirmLabel={receiptPreview?.to ? (receiptPreview?.marks_paid ? 'Confirm paid & send' : 'Send receipt') : 'Mark paid (nothing to send)'} onConfirm={confirmReceipt} busy={receipting === receiptPreview?.inv?.id}>
        {receiptPreview ? <DocPreview url={receiptPreview.receipt_url} to={receiptPreview.to} subject={receiptPreview.subject} body={receiptPreview.body}
          note={receiptPreview.marks_paid ? `This is the receipt ${clientName(receiptPreview.inv) || 'the client'} will receive. ${receiptPreview.inv.number || 'The invoice'} is marked paid today on confirm, and the email below carries the link.` : 'The invoice is already marked paid. This receipt and the email below go to the client exactly as shown.'} /> : null}
      </PreviewModal>
      <PageHeader title="Finance" sub="Quotes approved, invoices out, expenses in — profit visible."
        actions={
          <>
            <Button variant="secondary" icon="plus" onClick={() => setExpenseModal({ open: true, initial: null })}>Expense</Button>
            <Button icon="plus" onClick={() => setInvoiceModal({ open: true, initial: null })}>Invoice</Button>
          </>
        } />
      <ExampleCard k="finance" />

      <Tabs value={tab} onChange={setTab} tabs={[
        { id: 'overview', label: 'Overview' },
        { id: 'quotes', label: 'Quotes' },
        { id: 'invoices', label: 'Invoices', count: invoices.length },
        { id: 'expenses', label: 'Expenses', count: expenses.length },
      ]} />

      {tab === 'quotes' && <QuotesPanel locked={user?.role !== 'admin' && (user?.plan_level ?? 1) < 3} />}

      {tab === 'overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="Paid (all time)" value={fmtMoney(summary.totals.paid, cur)} tone="sage" icon="coins" />
            <StatCard label="Outstanding" value={fmtMoney(summary.totals.outstanding, cur)} tone={summary.totals.outstanding ? 'copper' : 'ink'} icon="clock" />
            <StatCard label="Expenses" value={fmtMoney(summary.totals.expenses, cur)} icon="cart" />
            <StatCard label="Profit" value={fmtMoney(summary.totals.profit, cur)} tone={summary.totals.profit >= 0 ? 'sage' : 'red'} icon="flame" />
          </div>
          <Card title={`Monthly view — ${summary.year}`}>
            <MonthlyChart monthly={summary.monthly} currency={cur} />
          </Card>
          <div className="grid gap-5 lg:grid-cols-2">
            <Card title="Awaiting payment" pad={false}>
              {summary.open_invoices.length === 0 ? <p className="p-5 text-sm text-fg/45">Nothing outstanding. 🎉</p> : (
                <ul className="divide-y divide-line/70">
                  {summary.open_invoices.map((inv) => (
                    <li key={inv.id} className="flex cursor-pointer items-center justify-between px-4 py-3 hover:bg-parchment/40"
                      onClick={() => setInvoiceModal({ open: true, initial: inv })}>
                      <div><p className="text-sm font-medium">{inv.number}</p><p className="text-xs text-fg/45">due {fmtDate(inv.due_date)}</p></div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{fmtMoney(inv.total, cur)}</span>
                        <Badge tone={INVOICE_TONES[inv.status]}>{inv.status}</Badge>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            <Card title="Spend by category" pad={false}>
              {summary.by_category.length === 0 ? <p className="p-5 text-sm text-fg/45">No expenses logged yet.</p> : (
                <ul className="divide-y divide-line/70">
                  {summary.by_category.map((c) => (
                    <li key={c.category} className="px-4 py-2.5">
                      <div className="mb-1 flex justify-between text-sm"><span>{c.category}</span><span className="font-medium">{fmtMoney(c.amount, cur)}</span></div>
                      <div className="h-1.5 rounded-full bg-fg/8">
                        <div className="h-full rounded-full bg-copper/60" style={{ width: `${(c.amount / (summary.by_category[0]?.amount || 1)) * 100}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </div>
      )}

      {tab === 'invoices' && (
        invoices.length === 0 ? <EmptyState icon="coins" title="No invoices yet" action={<Button icon="plus" onClick={() => setInvoiceModal({ open: true, initial: null })}>New invoice</Button>} /> : (
          <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SearchInput value={q} onChange={setQ} placeholder="Search invoices: client, number or any line item…" className="w-full sm:w-96" />
            <Button size="sm" variant="secondary" icon="down" onClick={() => api.download('/finance/export/invoices.csv', 'creatiste-invoices.csv').catch(toastErr)}>Export CSV</Button>
          </div>
          {needle ? <p className="text-xs text-fg/60" data-invoice-search-count>{shownInvoices.length} of {invoices.length} invoices match “{q.trim()}”</p> : null}
          <div className="overflow-hidden rounded-xl border border-line bg-card shadow-card">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-line bg-parchment/50 text-left text-[11px] uppercase tracking-wider text-fg/45">
                <th className="px-4 py-2.5">Number</th><th className="px-4 py-2.5">Client</th><th className="hidden px-4 py-2.5 sm:table-cell">Issued</th><th className="hidden px-4 py-2.5 md:table-cell">Due</th><th className="px-4 py-2.5 text-right">Total</th><th className="px-4 py-2.5">Status</th><th className="px-4 py-2.5"></th>
              </tr></thead>
              <tbody className="divide-y divide-line/60">
                {shownInvoices.map((inv) => (
                  <tr key={inv.id} className="cursor-pointer hover:bg-parchment/40" onClick={() => setInvoiceModal({ open: true, initial: inv })} data-invoice-row>
                    <td className="px-4 py-3 font-medium">{inv.number || `#${inv.id}`}</td>
                    <td className="px-4 py-3" data-invoice-client>
                      <span className="font-medium">{clientName(inv) || <span className="text-fg/40">No client</span>}</span>
                      {matchingLines(inv).length ? <p className="mt-0.5 text-xs text-copper">{matchingLines(inv).slice(0, 2).join(' · ')}{matchingLines(inv).length > 2 ? ` +${matchingLines(inv).length - 2}` : ''}</p> : null}
                    </td>
                    <td className="hidden px-4 py-3 text-fg/60 sm:table-cell">{fmtDate(inv.issue_date)}</td>
                    <td className="hidden px-4 py-3 text-fg/60 md:table-cell">{fmtDate(inv.due_date)}</td>
                    <td className="px-4 py-3 text-right font-semibold">{fmtMoney(invoiceTotal(inv), cur)}</td>
                    <td className="px-4 py-3"><Badge tone={INVOICE_TONES[inv.status]}>{inv.status}</Badge></td>
                    <td className="px-4 py-3 text-right" onClick={(ev) => ev.stopPropagation()}>
                      {inv.status !== 'void' && !inv.file_url ? (
                        <Button size="sm" variant={inv.status === 'paid' ? 'ghost' : 'secondary'} disabled={receipting === inv.id} onClick={() => sendReceipt(inv)} data-send-receipt title={inv.status === 'paid' ? 'Email the client a receipt of payment' : 'Mark paid and email the client a receipt'}>
                          {receipting === inv.id ? 'Sending…' : inv.status === 'paid' ? 'Send receipt' : 'Confirm paid + receipt'}
                        </Button>
                      ) : null}
                    </td>
                  </tr>
                ))}
                {needle && !shownInvoices.length ? <tr><td colSpan={7} className="px-4 py-6 text-center text-sm text-fg/60">Nothing matches. Try a client’s name or a dish from the invoice.</td></tr> : null}
              </tbody>
            </table>
          </div>
          </div>
        )
      )}

      {tab === 'expenses' && (
        expenses.length === 0 ? <EmptyState icon="cart" title="No expenses logged" action={<Button icon="plus" onClick={() => setExpenseModal({ open: true, initial: null })}>Log expense</Button>} /> : (
          <div className="space-y-3">
          <div className="flex justify-end">
            <Button size="sm" variant="secondary" icon="down" onClick={() => api.download('/finance/export/expenses.csv', 'creatiste-expenses.csv').catch(toastErr)}>Export CSV</Button>
          </div>
          <div className="overflow-hidden rounded-xl border border-line bg-card shadow-card">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-line bg-parchment/50 text-left text-[11px] uppercase tracking-wider text-fg/45">
                <th className="px-4 py-2.5">Description</th><th className="hidden px-4 py-2.5 sm:table-cell">Category</th><th className="px-4 py-2.5">Date</th><th className="px-4 py-2.5 text-right">Amount</th>
              </tr></thead>
              <tbody className="divide-y divide-line/60">
                {expenses.map((e) => (
                  <tr key={e.id} className="cursor-pointer hover:bg-parchment/40" onClick={() => setExpenseModal({ open: true, initial: e })}>
                    <td className="px-4 py-3 font-medium">{e.description}{e.receipt_url && <a href={e.receipt_url} target="_blank" rel="noreferrer" onClick={(ev) => ev.stopPropagation()} className="ml-2 text-copper underline">receipt</a>}</td>
                    <td className="hidden px-4 py-3 text-fg/60 sm:table-cell">{e.category}</td>
                    <td className="px-4 py-3 text-fg/60">{fmtDate(e.date)}</td>
                    <td className="px-4 py-3 text-right font-semibold">{fmtMoney(e.amount, cur)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </div>
        )
      )}

      <InvoiceEditorModal open={invoiceModal.open} initial={invoiceModal.initial} currency={cur}
        onClose={() => setInvoiceModal({ open: false, initial: null })}
        onSaved={() => { setInvoiceModal({ open: false, initial: null }); load() }} />
      <ExpenseFormModal open={expenseModal.open} initial={expenseModal.initial}
        onClose={() => setExpenseModal({ open: false, initial: null })}
        onSaved={() => { setExpenseModal({ open: false, initial: null }); load() }} />
    </div>
  )
}
