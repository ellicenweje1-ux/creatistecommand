/* Money: who owes you, what's paid this month, and every invoice (opened in the same invoice editor as before, with all
   its features). Each invoice keeps its "Confirm paid + receipt" / "Send receipt" button, the same as the classic list. */
import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../api'
import { useAssistantChanged } from '../assistant'
import { useAuth } from '../auth'
import { InvoiceEditorModal } from '../pages/Finance'
import { canReceipt, receiptLabel, useInvoiceReceipt } from '../receiptpreview'
import { SearchInput, Spinner, toastErr } from '../ui'
import { Box, Btn, Empty, H1, ItemLink, Lede, Sec, T1, T3, Tag, dayShort, useMoney } from './kit'
import { refreshBadges } from './Shell'

const TONE = { paid: ['Paid', 'paid'], sent: ['Awaiting payment', 'wait'], overdue: ['Overdue', 'red'], draft: ['Draft', 'plain'] }

export default function NextMoney() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const money = useMoney()
  const [params, setParams] = useSearchParams()
  const [data, setData] = useState(null)
  const [q, setQ] = useState('')
  const [editor, setEditor] = useState(null)   // {initial} | {new: true}
  const load = useCallback(() => { api.get('/next/money').then(setData).catch(toastErr) }, [])
  useEffect(() => { load() }, [load])
  useAssistantChanged(load)
  const receipt = useInvoiceReceipt({ onDone: () => { load(); refreshBadges() } })
  // /app/money?invoice=12 opens it; /app/money?receipt=12 goes straight to its receipt (from Mise, Paid & booked, Today).
  useEffect(() => {
    const id = params.get('invoice'), rid = params.get('receipt')
    if (id) api.get(`/invoices/${id}`).then((inv) => setEditor({ initial: inv })).catch(() => {})
    else if (rid) api.get(`/invoices/${rid}`).then((inv) => receipt.start(inv)).catch(() => {})
    if (id || rid) { const p = new URLSearchParams(params); p.delete('invoice'); p.delete('receipt'); setParams(p, { replace: true }) }
  }, [params]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!data) return <div className="flex justify-center py-16"><Spinner /></div>
  const open = async (row) => { try { setEditor({ initial: await api.get(`/invoices/${row.id}`) }) } catch (e) { toastErr(e) } }
  const ql = q.trim().toLowerCase()
  const match = (r) => !ql || `${r.client} ${r.number} ${r.service_type} ${r.status}`.toLowerCase().includes(ql)
  const block = (title, rows, key) => {
    const shown = rows.filter(match)
    if (!shown.length) return null
    return (
      <>
        <Sec>{title}</Sec>
        <Box list data-money-block={key}>
          {shown.map((r) => {
            const [label, tone] = TONE[r.status] || [r.status, 'plain']
            return (
              <div key={r.id} className="flex flex-wrap items-center gap-x-3 border-b border-line last:border-0" data-money-row={r.id}>
                <ItemLink onClick={() => open(r)} chevron={false} className="min-w-0 flex-1 basis-[58%] !border-b-0" data-invoice-row={r.id}>
                  <div className="min-w-0 flex-1">
                    <T1>{r.client || 'No client'}</T1>
                    <T3>{[r.number, r.service_type, r.service_date ? dayShort(r.service_date) : ''].filter(Boolean).join(' · ')}</T3>
                  </div>
                  <span className="whitespace-nowrap font-medium">{money(r.total)}</span>
                  {key !== 'paid' ? <Tag tone={tone}>{label}</Tag> : null}
                </ItemLink>
                {canReceipt(r) ? (
                  <Btn size="sm" variant={r.status === 'paid' ? 'ghost' : 'plain'} icon={r.status === 'paid' ? 'mail' : 'check'} className="mb-2.5 ml-auto sm:mb-0"
                    disabled={receipt.busyId === r.id} onClick={() => receipt.start(r, r.client)} data-send-receipt={r.id}
                    title={r.status === 'paid' ? 'Email the client a receipt of payment' : 'Mark paid and email the client a receipt'}>
                    {receipt.busyId === r.id ? 'Opening…' : receiptLabel(r)}
                  </Btn>
                ) : null}
              </div>
            )
          })}
        </Box>
      </>
    )
  }
  return (
    <div data-next-money>
      <H1>Money</H1>
      <Lede>Invoices built from your menu, and who has paid.</Lede>
      <div className="grid grid-cols-2 gap-2.5">
        <Box className="mb-0"><T3>Owed to you</T3><div className="font-display text-[26px] font-semibold text-amber-600 dark:text-amber-300">{money(data.totals.owed)}</div><T3>{data.owed.length} invoice{data.owed.length === 1 ? '' : 's'}</T3></Box>
        <Box className="mb-0"><T3>Paid this month</T3><div className="font-display text-[26px] font-semibold text-emerald-600 dark:text-emerald-300">{money(data.totals.paid_month)}</div><T3>{data.totals.paid_month_n} invoice{data.totals.paid_month_n === 1 ? '' : 's'}</T3></Box>
      </div>
      <Btn variant="gold" wide icon="plus" className="mt-3" onClick={() => setEditor({ new: true })} data-money-new>New invoice</Btn>
      <div className="mt-3"><SearchInput value={q} onChange={setQ} placeholder="Search a client, number or service" /></div>
      {block('Awaiting payment', data.owed, 'owed')}
      {block('Drafts', data.drafts, 'drafts')}
      {block('Paid', data.paid, 'paid')}
      {!data.owed.length && !data.drafts.length && !data.paid.length ? <Empty>No invoices yet. Start one above, or from an enquiry.</Empty> : null}
      <div className="mt-4 flex justify-center"><Btn size="sm" variant="ghost" icon="pulse" onClick={() => navigate('/app/finance')}>Takings, expenses and quotes</Btn></div>
      {receipt.modal}
      <InvoiceEditorModal open={!!editor} onClose={() => setEditor(null)} currency={user?.currency || 'GBP'} initial={editor?.initial || null}
        onSaved={() => { setEditor(null); load(); refreshBadges() }} />
    </div>
  )
}
