/* Sheets shared by the new Command's screens: hold a date, reply to / message a client. */
import { useEffect, useMemo, useState } from 'react'
import { api } from '../api'
import { useAuth } from '../auth'
import { DEFAULT_CONTACT_TEMPLATE, fillTemplate } from '../contact'
import { toast, toastErr } from '../ui'
import { Btn, Btns, Lab, NInput, NSelect, NText, Note, Sheet, dayLong, first, plus, todayIso } from './kit'
import { toolOn } from './modules'
import { refreshBadges } from './Shell'

export function useServices() {
  const [services, setServices] = useState([])
  useEffect(() => { api.get('/jobs/setup').then((r) => setServices(r.services || [])).catch(() => {}) }, [])
  return services
}

/* Hold a date: for an enquiry (`enquiry`), a client (`clientId`) or a day (`day`, pick the client). */
export function HoldSheet({ open, onClose, enquiry = null, clientId = null, day = '', onDone }) {
  const { user } = useAuth()
  const services = useServices()
  const [clients, setClients] = useState([])
  const [form, setForm] = useState({ client_id: '', date: '', service: '', deposit: true, email: true })
  const [busy, setBusy] = useState(false)
  const deposits = toolOn(user, 'deposits')
  useEffect(() => {
    if (!open) return
    setForm({
      client_id: String(clientId || enquiry?.client_id || ''), date: day || enquiry?.date || plus(todayIso(), 7),
      service: '', deposit: deposits, email: true,
    })
    if (!enquiry && !clientId) api.get('/clients').then(setClients).catch(() => {})
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  const svcGuess = useMemo(() => {
    const t = `${enquiry?.service || ''} ${enquiry?.lane || ''}`.toLowerCase()
    return (services.find((s) => t.includes(s.name.toLowerCase())) || {}).name || ''
  }, [services, enquiry])
  const service = form.service || svcGuess
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const save = async () => {
    if (!form.date) { toast('Pick a date'); return }
    setBusy(true)
    try {
      const body = { date: form.date, service, deposit: deposits && form.deposit, email: form.email }
      const r = enquiry
        ? await api.post(`/next/enquiries/${enquiry.id}/hold`, body)
        : await api.post('/next/holds', { ...body, client_id: form.client_id })
      toast(`${dayLong(form.date)} held for ${first(r.name)}${r.emailed ? '. We’ve emailed the deposit details.' : ', in your Diary'}`)
      refreshBadges()
      onDone && onDone(r)
      onClose()
    } catch (e) { toastErr(e) } finally { setBusy(false) }
  }
  const who = enquiry?.name
  return (
    <Sheet open={open} onClose={onClose} title="Hold a date" sub="It goes in your Diary and sits on the client’s page until it’s booked.">
      {who || clientId ? <p className="mt-3 font-medium">{who || ''}</p> : (
        <>
          <Lab htmlFor="hold-client">Client</Lab>
          <NSelect id="hold-client" value={form.client_id} onChange={set('client_id')}>
            <option value="">Choose a client…</option>
            {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </NSelect>
        </>
      )}
      <Lab htmlFor="hold-date">Date</Lab>
      <NInput id="hold-date" type="date" value={form.date} onChange={set('date')} />
      <Lab htmlFor="hold-svc">Service</Lab>
      <NSelect id="hold-svc" value={service} onChange={set('service')}>
        <option value="">Choose…</option>
        {services.map((s) => <option key={s.id || s.name} value={s.name}>{s.name}</option>)}
      </NSelect>
      {deposits ? (
        <>
          <label className="mt-4 flex items-center gap-2.5 text-sm text-fg/70">
            <input type="checkbox" checked={form.deposit} onChange={set('deposit')} className="h-[22px] w-[22px] accent-[#BFA987]" />
            Ask for the deposit ({user?.currency === 'GBP' || !user?.currency ? '£15' : 'deposit'}). It goes in as booked, with the deposit owed.
          </label>
          {form.deposit ? (
            <label className="mt-2 flex items-center gap-2.5 text-sm text-fg/70">
              <input type="checkbox" checked={form.email} onChange={set('email')} className="h-[22px] w-[22px] accent-[#BFA987]" />
              Email them your bank details for it
            </label>
          ) : <Note>Without a deposit it’s pencilled in.</Note>}
        </>
      ) : null}
      <Btn variant="gold" wide className="mt-4" onClick={save} disabled={busy || (!enquiry && !clientId && !form.client_id)} data-hold-save>{busy ? 'Holding…' : 'Hold this date'}</Btn>
    </Sheet>
  )
}

const waDigits = (phone) => {
  const d = (phone || '').replace(/\D/g, '')
  return d.startsWith('0') ? `44${d.slice(1)}` : d
}

/* Reply to an enquiry or message a client: the saved message filled in, then WhatsApp or email from the phone. */
export function ReplySheet({ open, onClose, client, enquiry = null, onReplied }) {
  const { user } = useAuth()
  const [msg, setMsg] = useState('')
  useEffect(() => {
    if (!open) return
    const business = user?.business_name || user?.name || ''
    if (enquiry) {
      const what = enquiry.service || enquiry.lane || 'your enquiry'
      const when = enquiry.date ? ` on ${dayLong(enquiry.date)}` : ''
      const tpl = user?.contact_template
      setMsg(tpl ? fillTemplate(tpl, { client: first(client?.name) || 'there', business, event: what, date: enquiry.date ? dayLong(enquiry.date) : '' })
        : `Hi ${first(client?.name) || 'there'}, thank you for getting in touch about ${what}${when}. I’d love to help. Could we have a quick call this week to talk through the menu and any dietary needs? I’ll send a full breakdown after.\n\n${first(user?.name) || ''}${business ? `, ${business}` : ''}`.trim())
    } else {
      setMsg(fillTemplate(user?.contact_template || DEFAULT_CONTACT_TEMPLATE, { client: first(client?.name) || 'there', business, event: '', date: '' }))
    }
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!client) return null
  const phone = waDigits(client.phone)
  const email = (client.email || '').trim()
  const subject = user?.business_name || 'A message'
  return (
    <Sheet open={open} onClose={onClose} title={`${enquiry ? 'Reply to' : 'Message'} ${first(client.name)}`} sub="Your saved message, filled in. Change anything, then send from your phone.">
      <NText rows={7} value={msg} onChange={(e) => setMsg(e.target.value)} data-reply-text />
      <Btns>
        {phone ? <a className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-copper bg-copper px-4 font-medium text-ink" href={`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`} target="_blank" rel="noreferrer" data-reply-wa>WhatsApp</a> : null}
        {email ? <a className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-line bg-card px-4 font-medium" href={`mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(msg)}`} data-reply-email>Email</a> : null}
        {enquiry ? <Btn variant="ghost" onClick={() => onReplied && onReplied()} data-mark-replied>Mark as replied</Btn> : null}
      </Btns>
      <Note>{[client.phone, client.email].filter(Boolean).join(' · ') || 'No phone or email saved for this client yet.'}</Note>
    </Sheet>
  )
}
