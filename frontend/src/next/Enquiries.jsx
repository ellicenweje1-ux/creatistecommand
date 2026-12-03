/* Enquiries: every enquiry from the website in one clear inbox. Open one to reply (WhatsApp or email with your saved
   message), hold the date, build the invoice, or say it's not for you. */
import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'
import { InvoiceEditorModal } from '../pages/Finance'
import { Icon, Spinner, toast, toastErr } from '../ui'
import { Box, Btn, Btns, Empty, H1, Lede, Sec, T1, T2, T3, Tag, ago, dayLong, dayShort, first } from './kit'
import { toolOn } from './modules'
import { HoldSheet, ReplySheet, useServices } from './sheets'
import { refreshBadges } from './Shell'

const STATE_TAG = {
  new: ['New', 'new'], replied: ['Replied', 'plain'], held: ['Date held', 'gold'], invoiced: ['Invoiced', 'wait'], booked: ['Booked', 'paid'], closed: ['Closed', 'plain'],
}
const what = (e) => e.service || e.lane || 'Enquiry'

function EnquiryCard({ e, onClick }) {
  const [label, tone] = STATE_TAG[e.state] || STATE_TAG.new
  const bits = [what(e), e.date ? dayShort(e.date) : '', e.guests ? `${e.guests} ${e.guests > 1 ? 'people' : 'person'}` : '', e.area].filter(Boolean).join(' · ')
  return (
    <button type="button" onClick={onClick} className="mb-2.5 block w-full rounded-2xl border border-line bg-card p-3.5 text-left hover:border-copper/45" data-enquiry={e.id} data-state={e.state}>
      <div className="flex items-center gap-2"><T1 className="min-w-0 flex-1 truncate">{e.name}</T1><Tag tone={tone}>{e.state === 'invoiced' && e.invoice?.status === 'paid' ? 'Paid' : label}</Tag></div>
      <T2 className="mt-0.5">{bits}</T2>
      {e.message ? <p className="mt-1.5 line-clamp-2 text-sm text-fg/65">“{e.message}”</p> : null}
      <T3 className="mt-1.5">{ago(e.received)}{e.lane ? ` · ${e.lane} form` : e.from_site ? ' · your enquiry form' : ''}</T3>
    </button>
  )
}

export default function NextEnquiries() {
  const navigate = useNavigate()
  const [rows, setRows] = useState(null)
  useEffect(() => { api.get('/next/enquiries').then((r) => setRows(r.enquiries)).catch(toastErr) }, [])
  if (!rows) return <div className="flex justify-center py-16"><Spinner /></div>
  const fresh = rows.filter((e) => e.state === 'new')
  const moving = rows.filter((e) => ['replied', 'held', 'invoiced', 'booked'].includes(e.state))
  const closed = rows.filter((e) => e.state === 'closed')
  return (
    <div data-next-enquiries>
      <H1>Enquiries</H1>
      <Lede>Straight from the enquiry form on your website.</Lede>
      <Sec>New</Sec>
      {fresh.length ? fresh.map((e) => <EnquiryCard key={e.id} e={e} onClick={() => navigate(`/app/enquiries/${e.id}`)} />) : <Empty>You’re all caught up.</Empty>}
      {moving.length ? <><Sec>In progress</Sec>{moving.map((e) => <EnquiryCard key={e.id} e={e} onClick={() => navigate(`/app/enquiries/${e.id}`)} />)}</> : null}
      {closed.length ? <><Sec>Closed</Sec>{closed.map((e) => <EnquiryCard key={e.id} e={e} onClick={() => navigate(`/app/enquiries/${e.id}`)} />)}</> : null}
    </div>
  )
}

export function NextEnquiry() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const services = useServices()
  const [e, setE] = useState(null)
  const [reply, setReply] = useState(false)
  const [hold, setHold] = useState(false)
  const [invoice, setInvoice] = useState(false)
  const [confirmClose, setConfirmClose] = useState(false)
  const load = useCallback(() => { api.get(`/next/enquiries/${id}`).then(setE).catch(toastErr) }, [id])
  useEffect(() => { load() }, [load])
  if (!e) return <div className="flex justify-center py-16"><Spinner /></div>

  const setState = async (state, msg) => {
    try { setE(await api.patch(`/next/enquiries/${e.id}`, { state })); refreshBadges(); if (msg) toast(msg) } catch (err) { toastErr(err) }
  }
  const close = async () => {
    if (!confirmClose) { setConfirmClose(true); return }
    await setState('closed', 'Closed')
    navigate('/app/enquiries')
  }
  const invoices = toolOn(user, 'invoices')
  const svc = services.find((s) => `${e.service} ${e.lane}`.toLowerCase().includes(s.name.toLowerCase()))
  const svcText = what(e).toLowerCase()
  const rows = [['Service', what(e)], ['Date', e.date ? dayLong(e.date) : 'Not set'], ['Guests', e.guests || ''], ['Area', e.area], ['Budget', e.budget]]
    .concat(e.answers.filter(([k, v]) => !(k.toLowerCase() === 'service' && svcText.includes(String(v).toLowerCase()))))
    .filter((r) => r[1])
  const perGuest = e.guests > 2 && svc && /event/i.test(svc.category || '')
  const client = { id: e.client_id, name: e.name, phone: e.phone, email: e.email }

  return (
    <div data-next-enquiry={e.id}>
      <Box>
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <div className="font-display text-[20px] font-semibold">{e.name}</div>
            <T3>{[e.phone, e.email].filter(Boolean).join(' · ') || 'No phone or email'}</T3>
          </div>
          {e.client_id ? <Btn size="sm" onClick={() => navigate(`/app/clients/${e.client_id}`)}>Client</Btn> : null}
        </div>
      </Box>
      <Box>
        <T3 className="mb-1.5">{ago(e.received)}{e.lane ? ` · ${e.lane} form` : ''}</T3>
        {e.message ? <p className="mb-2.5 font-display text-[17px] italic leading-snug">“{e.message}”</p> : null}
        {rows.map(([k, v], i) => (
          <div key={`${k}-${i}`} className="flex gap-3 border-t border-line py-1.5">
            <span className="w-24 shrink-0 text-[13px] text-fg/45">{k}</span>
            <span className="min-w-0 text-sm">{v}</span>
          </div>
        ))}
      </Box>
      {e.state === 'held' ? (
        <Box gold data-held>
          <T1><Icon name="flag" size={16} className="mr-1 inline text-copper" /> {dayLong(e.date)} is held for {first(e.name)}</T1>
          <T3>{e.deposit_owed ? 'In your Diary as booked, with the deposit owed. Mark it received from the client’s page.' : 'Pencilled in your Diary and on the client’s page.'}</T3>
        </Box>
      ) : null}
      {e.invoice ? (
        <Box>
          <button type="button" className="flex w-full items-center gap-3 text-left" onClick={() => navigate('/app/money')}>
            <Icon name="coins" className="text-copper" />
            <span className="min-w-0 flex-1 text-sm">Invoice {e.invoice.number || ''} · {e.invoice.status}</span>
          </button>
        </Box>
      ) : null}
      {e.state === 'closed' ? (
        <>
          <Empty>You closed this enquiry.</Empty>
          <Btn size="sm" onClick={() => setState('new', 'Opened again')}>Open it again</Btn>
        </>
      ) : (
        <>
          <Btns>
            <Btn variant="gold" icon="chat" onClick={() => setReply(true)} data-reply>Reply</Btn>
            {e.state !== 'held' && e.state !== 'booked' ? <Btn icon="flag" onClick={() => setHold(true)} data-hold>Hold the date</Btn> : null}
            {invoices && !e.invoice ? <Btn icon="coins" onClick={() => setInvoice(true)} data-build-invoice>Build invoice</Btn> : null}
            {!invoices && e.state !== 'booked' ? <Btn icon="check" onClick={() => setState('booked', 'Booked in and in your Diary')}>Book it in</Btn> : null}
          </Btns>
          <Btn variant="danger" wide className="mt-2" onClick={close} data-not-for-us>{confirmClose ? 'Tap again to close it' : 'Not for us'}</Btn>
        </>
      )}

      <ReplySheet open={reply} onClose={() => setReply(false)} client={client} enquiry={e}
        onReplied={async () => { setReply(false); if (e.state === 'new') await setState('replied', 'Marked as replied') }} />
      <HoldSheet open={hold} onClose={() => setHold(false)} enquiry={e} onDone={(r) => setE(r)} />
      {invoices ? (
        <InvoiceEditorModal open={invoice} onClose={() => setInvoice(false)} currency={user?.currency || 'GBP'} bookingId={e.id}
          prefill={{ client_id: e.client_id, booking_id: e.id, service_date: e.date || '', service_type: svc?.name || '' }}
          prefillItems={perGuest ? [{ id: Math.random().toString(36).slice(2, 10), description: `${svc.name} · per guest`, qty: e.guests, unit_price: 0 }] : null}
          onSaved={async () => { setInvoice(false); try { setE(await api.patch(`/next/enquiries/${e.id}`, { state: 'invoiced' })) } catch { load() } refreshBadges(); toast('Invoice saved. It’s on this client and in your Diary.') }} />
      ) : null}
    </div>
  )
}
