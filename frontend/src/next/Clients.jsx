/* Clients: everyone you cook for. A client's page holds their date requests (accept or say you can't), held dates and
   deposits, their jobs, their invoices and their enquiries. */
import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'
import { InvoiceEditorModal } from '../pages/Finance'
import { SearchInput, Spinner, toast, toastErr } from '../ui'
import { Box, Btn, Btns, Empty, H1, Item, ItemLink, Lab, Lede, NInput, NText, Note, Sec, Sheet, T1, T2, T3, Tag, dayLong, dayShort, first, useMoney } from './kit'
import { toolOn } from './modules'
import { HoldSheet, ReplySheet } from './sheets'
import { refreshBadges } from './Shell'

function ClientForm({ open, onClose, initial, onSaved }) {
  const [f, setF] = useState({})
  const [busy, setBusy] = useState(false)
  useEffect(() => { if (open) setF({ name: '', phone: '', email: '', company: '', notes: '', regular: false, ...(initial || {}) }) }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const save = async () => {
    if (!f.name?.trim()) { toast('Give them a name'); return }
    setBusy(true)
    try {
      const body = { name: f.name.trim(), phone: f.phone || '', email: f.email || '', company: f.company || '', notes: f.notes || '', regular: !!f.regular }
      const c = f.id ? await api.patch(`/clients/${f.id}`, body) : await api.post('/clients', body)
      onSaved(c)
      onClose()
    } catch (e) { toastErr(e) } finally { setBusy(false) }
  }
  return (
    <Sheet open={open} onClose={onClose} title={f.id ? 'Edit client' : 'New client'}>
      <Lab htmlFor="c-name">Name</Lab><NInput id="c-name" value={f.name || ''} onChange={set('name')} />
      <Lab htmlFor="c-phone">Phone</Lab><NInput id="c-phone" type="tel" value={f.phone || ''} onChange={set('phone')} />
      <Lab htmlFor="c-email">Email</Lab><NInput id="c-email" type="email" value={f.email || ''} onChange={set('email')} />
      <Lab htmlFor="c-company">Company (optional)</Lab><NInput id="c-company" value={f.company || ''} onChange={set('company')} />
      <Lab htmlFor="c-notes">Notes</Lab><NText id="c-notes" rows={3} value={f.notes || ''} onChange={set('notes')} placeholder="Likes, dislikes, where to leave the order…" />
      <label className="mt-3 flex items-center gap-2.5 text-sm text-fg/70">
        <input type="checkbox" checked={!!f.regular} onChange={set('regular')} className="h-[22px] w-[22px] accent-[#BFA987]" />
        Regular: they can ask to hold dates on your website (with the email they use there)
      </label>
      <Btn variant="gold" wide className="mt-4" onClick={save} disabled={busy}>{f.id ? 'Save' : 'Add client'}</Btn>
    </Sheet>
  )
}

export default function NextClients() {
  const navigate = useNavigate()
  const [rows, setRows] = useState(null)
  const [q, setQ] = useState('')
  const [adding, setAdding] = useState(false)
  const load = useCallback(() => { api.get('/next/clients').then(setRows).catch(toastErr) }, [])
  useEffect(() => { load() }, [load])
  if (!rows) return <div className="flex justify-center py-16"><Spinner /></div>
  const ql = q.trim().toLowerCase()
  const shown = rows.filter((c) => !ql || `${c.name} ${c.company} ${c.email} ${c.phone}`.toLowerCase().includes(ql))
  return (
    <div data-next-clients>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1"><H1>Clients</H1><Lede>Everyone you cook for, with their dates and invoices.</Lede></div>
        <Btn size="sm" icon="plus" className="mt-2" onClick={() => setAdding(true)} data-new-client>New</Btn>
      </div>
      <SearchInput value={q} onChange={setQ} placeholder="Search clients" />
      <Box list className="mt-2.5" data-client-list>
        {shown.length ? shown.map((c) => (
          <ItemLink key={c.id} onClick={() => navigate(`/app/clients/${c.id}`)} data-client={c.id}>
            <div className="min-w-0 flex-1">
              <T1>{c.name}{c.company ? <span className="ml-1.5 text-[13px] font-normal text-fg/45">{c.company}</span> : null}</T1>
              <T3>{c.next ? `Next: ${dayShort(c.next.date)} · ${c.next.service}` : c.enquiry ? `Enquiry · ${c.enquiry.service}` : 'No upcoming jobs'}</T3>
            </div>
            {c.regular ? <Tag tone="gold">Regular</Tag> : null}
            {c.asked ? <Tag tone="new">Asked</Tag> : null}
            {c.owes ? <Tag tone="wait">Owes</Tag> : null}
          </ItemLink>
        )) : <Empty>{rows.length ? 'No one by that name.' : 'No clients yet. Enquiries from your website add them for you.'}</Empty>}
      </Box>
      <ClientForm open={adding} onClose={() => setAdding(false)} onSaved={(c) => { toast(`${c.name} added`); navigate(`/app/clients/${c.id}`) }} />
    </div>
  )
}

/* Accept / can't do / deposit in: each shows the email the client will get before anything is sent. */
function EmailCheck({ open, onClose, title, preview, confirmLabel, onConfirm, withReason = false, note = '' }) {
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { if (open) setReason('') }, [open])
  const mail = preview?.customer?.to ? preview.customer : null
  return (
    <Sheet open={open} onClose={onClose} title={title} sub={mail ? 'This is what the client gets. Nothing is sent until you tap the button.' : ''}>
      {mail ? (
        <div className="mt-2 rounded-xl border border-line bg-card p-3 text-sm" data-email-preview>
          <T3>To {mail.to}</T3>
          <T1 className="mt-1">{mail.subject}</T1>
          <pre className="mt-2 whitespace-pre-wrap font-body text-[13.5px] text-fg/75">{mail.body}</pre>
        </div>
      ) : <Note>{note || 'No email on file for this client, so nothing is sent: tell them yourself.'}</Note>}
      {withReason ? (<><Lab htmlFor="why">A line for them (optional)</Lab><NText id="why" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. I’m fully booked that week, could the 19th work?" /></>) : null}
      <Btn variant="gold" wide className="mt-4" disabled={busy} onClick={async () => { setBusy(true); try { await onConfirm(reason) } finally { setBusy(false) } }} data-email-confirm>{confirmLabel}</Btn>
    </Sheet>
  )
}

export function NextClient() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const money = useMoney()
  const [d, setD] = useState(null)
  const [msg, setMsg] = useState(false)
  const [hold, setHold] = useState(false)
  const [edit, setEdit] = useState(false)
  const [invoice, setInvoice] = useState(null)   // {initial} | {new: true}
  const [check, setCheck] = useState(null)       // {kind, row, preview}
  const load = useCallback(() => { api.get(`/next/clients/${id}`).then(setD).catch(toastErr) }, [id])
  useEffect(() => { load() }, [load])
  if (!d) return <div className="flex justify-center py-16"><Spinner /></div>
  const c = d.client
  const invoices = toolOn(user, 'invoices')
  const requests = toolOn(user, 'requests') ? d.requests : []

  const ask = async (kind, row) => {
    try {
      const preview = kind === 'decline' ? null : await api.get(`/holds/${row.id}/${kind === 'paid' ? 'paid' : 'confirm'}-preview`)
      setCheck({ kind, row, preview, note: kind === 'decline' && c.email ? `We’ll email ${first(c.name)} that ${dayLong(row.date)} doesn’t work, with your line below if you add one.` : '' })
    } catch (e) { toastErr(e) }
  }
  const act = async (reason) => {
    const { kind, row } = check
    try {
      if (kind === 'accept' || kind === 'putback') { await api.post(`/holds/${row.id}/confirm`); toast(`${dayLong(row.date)} is in your Diary${c.email ? `, and ${first(c.name)} has the deposit details` : ''}`) }
      if (kind === 'decline') { await api.post(`/holds/${row.id}/decline`, { reason }); toast(`We’ve let ${first(c.name)} know ${dayShort(row.date)} doesn’t work`) }
      if (kind === 'paid') { await api.post(`/holds/${row.id}/paid`); toast(`Deposit in. ${first(c.name)} is booked for ${dayShort(row.date)}.`) }
      setCheck(null)
      refreshBadges()
      load()
    } catch (e) { toastErr(e) }
  }
  const release = async (row) => {
    if (!window.confirm(`Let ${dayShort(row.date)} go?`)) return
    try { await api.post(`/holds/${row.id}/release`); toast(`${dayShort(row.date)} released`); load() } catch (e) { toastErr(e) }
  }
  const openInvoice = async (inv) => { try { setInvoice({ initial: await api.get(`/invoices/${inv.id}`) }) } catch (e) { toastErr(e) } }
  const STATUS = { paid: ['Paid', 'paid'], sent: ['Sent', 'wait'], overdue: ['Overdue', 'red'], draft: ['Draft', 'plain'] }

  return (
    <div data-next-client={c.id}>
      <Box>
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <div className="font-display text-[22px] font-semibold leading-tight">{c.name}</div>
            {c.company ? <T3>{c.company}</T3> : null}
          </div>
          {c.regular ? <Tag tone="gold">Regular</Tag> : null}
        </div>
        <T2 className="mt-1.5">{[c.phone, c.email].filter(Boolean).join(' · ') || 'No phone or email yet'}</T2>
        {c.notes ? <p className="mt-2 whitespace-pre-line text-sm text-fg/65">{c.notes}</p> : null}
        <Btns>
          <Btn size="sm" icon="chat" onClick={() => setMsg(true)} data-message>Message</Btn>
          {invoices ? <Btn size="sm" icon="coins" onClick={() => setInvoice({ new: true })} data-client-invoice>New invoice</Btn> : null}
          <Btn size="sm" icon="flag" onClick={() => setHold(true)} data-client-hold>Hold a date</Btn>
          <Btn size="sm" variant="ghost" icon="edit" onClick={() => setEdit(true)}>Edit</Btn>
        </Btns>
      </Box>

      {requests.length ? (
        <Box gold data-requests>
          <T1>Asked to hold {requests.length > 1 ? 'these dates' : 'this date'}</T1>
          <T3>{requests[0].service ? `${requests[0].service} · ` : ''}from your website</T3>
          {requests.map((r) => (
            <div key={r.id} className="flex flex-wrap items-center gap-2 pt-2.5" data-request={r.id}>
              <T1 className="min-w-0 flex-1">{dayLong(r.date)}</T1>
              <Btn size="sm" variant="gold" onClick={() => ask('accept', r)} data-accept>Accept</Btn>
              <Btn size="sm" variant="ghost" onClick={() => ask('decline', r)} data-decline>Can’t do it</Btn>
            </div>
          ))}
          {toolOn(user, 'deposits') ? <Note>Accepting puts the date in your Diary and emails {first(c.name)} the deposit details.</Note> : null}
        </Box>
      ) : null}

      {d.holds.length ? (
        <>
          <Sec>Held dates</Sec>
          <Box list data-holds>
            {d.holds.map((h) => (
              <Item key={h.id} data-hold-row={h.id}>
                <div className="min-w-0 flex-1">
                  <T1>{dayLong(h.date)}</T1>
                  <T3>{[h.service, h.stage === 'lapsed' ? 'lapsed under the old 12-hour rule' : `${money(h.amount)} deposit owed`].filter(Boolean).join(' · ')}</T3>
                </div>
                {h.stage === 'lapsed'
                  ? <><Btn size="sm" onClick={() => ask('putback', h)}>Put back</Btn><Btn size="sm" variant="ghost" onClick={() => release(h)}>Leave it</Btn></>
                  : <><Btn size="sm" variant="gold" onClick={() => ask('paid', h)} data-deposit-in>Deposit in</Btn><Btn size="sm" variant="ghost" onClick={() => release(h)} aria-label="Release">Release</Btn></>}
              </Item>
            ))}
          </Box>
        </>
      ) : null}

      <Sec>Jobs</Sec>
      <Box list data-client-jobs>
        {d.jobs.length ? d.jobs.slice().reverse().map((j) => (
          <ItemLink key={j.id} onClick={() => navigate(`/app/job/${j.id}`)}>
            <div className="min-w-0 flex-1"><T1>{dayShort(j.date)}</T1><T3>{j.service}</T3></div>
            {j.status === 'quoted' ? <Tag tone="gold">Pencilled</Tag> : j.pay === 'paid' ? <Tag tone="paid">Paid</Tag> : <Tag tone="wait">Not paid yet</Tag>}
          </ItemLink>
        )) : <Empty>No jobs yet.</Empty>}
      </Box>

      {invoices && d.invoices.length ? (
        <>
          <Sec>Invoices</Sec>
          <Box list data-client-invoices>
            {d.invoices.map((i) => {
              const [label, tone] = STATUS[i.status] || [i.status, 'plain']
              return (
                <ItemLink key={i.id} onClick={() => openInvoice(i)} chevron={false}>
                  <div className="min-w-0 flex-1"><T1>{i.number || 'Invoice'}</T1><T3>{[i.service_type, i.service_date ? dayShort(i.service_date) : ''].filter(Boolean).join(' · ')}</T3></div>
                  <span className="whitespace-nowrap">{money(i.total)}</span>
                  <Tag tone={tone}>{label}</Tag>
                </ItemLink>
              )
            })}
          </Box>
        </>
      ) : null}

      {d.enquiries.length ? (
        <>
          <Sec>Enquiries</Sec>
          <Box list>
            {d.enquiries.map((e) => (
              <ItemLink key={e.id} onClick={() => navigate(`/app/enquiries/${e.id}`)}>
                <div className="min-w-0 flex-1"><T1>{e.service || e.lane || 'Enquiry'}</T1><T3>{[e.date ? dayShort(e.date) : '', e.state].filter(Boolean).join(' · ')}</T3></div>
              </ItemLink>
            ))}
          </Box>
        </>
      ) : null}

      <ReplySheet open={msg} onClose={() => setMsg(false)} client={c} />
      <HoldSheet open={hold} onClose={() => setHold(false)} clientId={c.id} onDone={load} />
      <ClientForm open={edit} onClose={() => setEdit(false)} initial={c} onSaved={() => { toast('Saved'); load() }} />
      <EmailCheck open={!!check} onClose={() => setCheck(null)} preview={check?.preview}
        title={check ? { accept: `Accept ${dayShort(check.row.date)}`, putback: `Put ${dayShort(check.row.date)} back`, decline: `Can’t do ${dayShort(check.row.date)}`, paid: 'Deposit received' }[check.kind] : ''}
        confirmLabel={check ? { accept: 'Accept & email', putback: 'Put back & email', decline: 'Let them know', paid: 'Confirm & send receipt' }[check.kind] : ''}
        withReason={check?.kind === 'decline'} note={check?.note || ''} onConfirm={act} />
      {invoices ? (
        <InvoiceEditorModal open={!!invoice} onClose={() => setInvoice(null)} currency={user?.currency || 'GBP'}
          initial={invoice?.initial || null} clientId={invoice?.new ? c.id : null}
          onSaved={() => { setInvoice(null); load() }} />
      ) : null}
    </div>
  )
}
