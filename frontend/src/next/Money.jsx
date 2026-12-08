/* Money: what has come in (turnover: paid invoices, order pages and date deposits), who owes you, what it cost, month by
   month and by service, then every invoice (opened in the same invoice editor as before, with all its features) and
   every expense. Insights (month by month, by service) and Expenses (spent, profit) show when those tools are on. */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../api'
import { useAssistantChanged } from '../assistant'
import { useAuth } from '../auth'
import { cls } from '../format'
import { ExpenseFormModal, InvoiceEditorModal } from '../pages/Finance'
import { DocPreview, PreviewModal } from '../receiptpreview'
import { Icon, SearchInput, Spinner, toast, toastErr } from '../ui'
import { Box, Btn, Empty, H1, ItemLink, Lede, Sec, T1, T3, Tag, dayShort, useMoney } from './kit'
import { toolOn } from './modules'
import { refreshBadges } from './Shell'

const TONE = { paid: ['Paid', 'paid'], sent: ['Awaiting payment', 'wait'], overdue: ['Overdue', 'red'], draft: ['Draft', 'plain'] }
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const KIND = { invoices: 'Invoices', orders: 'Order pages', deposits: 'Deposits' }
// Chart colours (checked for colour-blind separation and contrast on the card in both themes): money in, spent.
const IN_BAR = 'bg-[#B08436] dark:bg-[#B8914A]'
const OUT_BAR = 'bg-[#3B7DD8] dark:bg-[#3D88E8]'
const PAID_SHOWN = 25

function niceMax(v) {
  if (!(v > 0)) return 100
  const p = 10 ** Math.floor(Math.log10(v))
  return [1, 2, 4, 5, 10].map((m) => m * p).find((m) => m >= v)    // halves stay round: £500, £1K, £2K, £2.5K
}

/* Money with pennies shown as pennies (£86.50, not £86.5); whole pounds stay whole. */
function useFull() {
  const money = useMoney()
  return useCallback((n) => { const s = money(n); return /[.,]\d$/.test(s) ? `${s}0` : s }, [money])
}

function Tile({ label, value, sub, tone = '', className = '', ...rest }) {
  return (
    <Box {...rest} className={cls('mb-0 min-w-0', className)}>
      <T3>{label}</T3>
      <div className={cls('mt-0.5 truncate text-[22px] font-semibold leading-tight', tone)}>{value}</div>
      {sub ? <T3 className="mt-0.5">{sub}</T3> : null}
    </Box>
  )
}

/* Twelve months of a year: money in (gold) and spent (blue), side by side from one baseline. Tap or hover a month for its
   figures underneath; the table shows every month at once. */
function MonthChart({ months, year, isThisYear, spentOn }) {
  const full = useFull()
  const money = useMoney()
  const sym = money(0).replace(/0$/, '')
  const nowM = new Date().getMonth()
  const lastWith = months.reduce((at, m, i) => (m.in || m.spent ? i : at), -1)
  const [sel, setSel] = useState(isThisYear ? nowM : Math.max(lastWith, 0))
  const [table, setTable] = useState(false)
  useEffect(() => { setSel(isThisYear ? nowM : Math.max(lastWith, 0)) }, [year]) // eslint-disable-line react-hooks/exhaustive-deps
  const top = niceMax(Math.max(...months.map((m) => Math.max(m.in, spentOn ? m.spent : 0)), 0))
  const tick = (v) => (v >= 1000 ? `${sym}${(v / 1000).toFixed(v % 1000 ? 1 : 0)}K` : `${sym}${Math.round(v)}`)
  const pct = (v) => `${Math.max(0, Math.min(100, (v / top) * 100))}%`
  const m = months[sel] || months[0]
  const parts = Object.keys(KIND).filter((k) => m[k] > 0)
  return (
    <div data-month-chart>
      <div className="flex gap-1.5">
        <div className="relative w-9 shrink-0 text-right text-[10px] tabular-nums text-fg/45" aria-hidden="true">
          <span className="absolute right-0 top-0 -translate-y-1/2">{tick(top)}</span>
          <span className="absolute right-0 top-1/2 -translate-y-1/2">{tick(top / 2)}</span>
          <span className="absolute bottom-0 right-0 translate-y-1/2">{tick(0)}</span>
        </div>
        <div className="relative h-40 flex-1">
          <div className="absolute inset-x-0 top-0 border-t border-line" aria-hidden="true" />
          <div className="absolute inset-x-0 top-1/2 border-t border-line" aria-hidden="true" />
          <div className="absolute inset-x-0 bottom-0 border-t border-fg/25" aria-hidden="true" />
          <div className="absolute inset-0 flex">
            {months.map((mo, i) => (
              <button key={i} type="button" onClick={() => setSel(i)} onMouseEnter={() => setSel(i)} onFocus={() => setSel(i)}
                aria-label={`${MONTHS[i]} ${year}: ${full(mo.in)} in${spentOn ? `, ${full(mo.spent)} spent` : ''}`} aria-pressed={sel === i}
                className={cls('flex h-full flex-1 items-end justify-center gap-[2px] rounded-md px-[1px] transition-colors', sel === i ? 'bg-fg/[0.07]' : 'hover:bg-fg/[0.04]')}
                data-month={i + 1}>
                <span className={cls('w-full max-w-[12px] rounded-t-[4px]', IN_BAR)} style={{ height: pct(mo.in) }} />
                {spentOn ? <span className={cls('w-full max-w-[12px] rounded-t-[4px]', OUT_BAR)} style={{ height: pct(mo.spent) }} /> : null}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="ml-[42px] mt-1 flex">
        {months.map((_, i) => <span key={i} className={cls('flex-1 text-center text-[10px]', sel === i ? 'font-semibold text-fg' : 'text-fg/45')}>{MONTHS[i][0]}</span>)}
      </div>
      {spentOn ? (
        <div className="mt-2 flex justify-center gap-4 text-xs text-fg/60" data-chart-legend>
          <span className="inline-flex items-center gap-1.5"><span className={cls('h-2.5 w-2.5 rounded-[3px]', IN_BAR)} />Money in</span>
          <span className="inline-flex items-center gap-1.5"><span className={cls('h-2.5 w-2.5 rounded-[3px]', OUT_BAR)} />Spent</span>
        </div>
      ) : null}
      <div className="mt-3 rounded-xl bg-fg/[0.04] px-3 py-2.5" data-month-readout aria-live="polite">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <T1>{MONTHS[sel]} {year}</T1>
          <span className="font-semibold">{full(m.in)} in</span>
        </div>
        {parts.length > 1 ? <T3>{parts.map((k) => `${KIND[k]} ${full(m[k])}`).join(' · ')}</T3> : null}
        {spentOn ? <T3>{full(m.spent)} spent · {full(m.in - m.spent)} profit</T3> : null}
      </div>
      <button type="button" className="mt-2 text-[13px] text-copper underline-offset-2 hover:underline" onClick={() => setTable((v) => !v)} data-chart-table-toggle>
        {table ? 'Hide the table' : 'See every month as a table'}
      </button>
      {table ? (
        <table className="mt-2 w-full text-sm tabular-nums" data-chart-table>
          <thead><tr className="text-left text-xs text-fg/50"><th className="py-1 font-medium">Month</th><th className="py-1 text-right font-medium">In</th>
            {spentOn ? <><th className="py-1 text-right font-medium">Spent</th><th className="py-1 text-right font-medium">Profit</th></> : null}</tr></thead>
          <tbody className="divide-y divide-line">
            {months.map((mo, i) => (
              <tr key={i}><td className="py-1.5">{MONTHS[i].slice(0, 3)}</td><td className="py-1.5 text-right">{full(mo.in)}</td>
                {spentOn ? <><td className="py-1.5 text-right">{full(mo.spent)}</td><td className="py-1.5 text-right">{full(mo.in - mo.spent)}</td></> : null}</tr>
            ))}
          </tbody>
        </table>
      ) : null}
    </div>
  )
}

/* One row per thing, longest bar first: each bar is its share of the biggest. */
function BarList({ rows, color, data, empty }) {
  const full = useFull()
  if (!rows.length) return <Empty>{empty}</Empty>
  const top = rows[0].amount || 1
  return (
    <Box list {...data}>
      {rows.map((r) => (
        <div key={r.key} className="border-b border-line py-2.5 last:border-0" data-bar-row={r.name}>
          <div className="flex items-baseline justify-between gap-3">
            <div className="min-w-0 truncate"><span className="font-medium">{r.name}</span>{r.note ? <span className="ml-1.5 text-[13px] text-fg/45">{r.note}</span> : null}</div>
            <span className="whitespace-nowrap font-medium">{full(r.amount)}</span>
          </div>
          <div className="mt-1.5 h-1.5 rounded-full bg-fg/[0.07]"><div className={cls('h-full rounded-full', color)} style={{ width: `${Math.max(2, (r.amount / top) * 100)}%` }} /></div>
        </div>
      ))}
    </Box>
  )
}

export default function NextMoney() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const full = useFull()
  const [params] = useSearchParams()
  const [data, setData] = useState(null)
  const [q, setQ] = useState('')
  const [year, setYear] = useState(String(new Date().getFullYear()))
  const [editor, setEditor] = useState(null)        // {initial} | {new: true}
  const [expense, setExpense] = useState(null)      // {initial} | {new: true}
  const [allPaid, setAllPaid] = useState(false)
  const [allSpent, setAllSpent] = useState(false)
  const [receipt, setReceipt] = useState(null)      // {row, to, subject, body, marks_paid, receipt_url}
  const [sending, setSending] = useState(false)
  const load = useCallback(() => { api.get('/next/money').then(setData).catch(toastErr) }, [])
  useEffect(() => { load() }, [load])
  useAssistantChanged(load)
  useEffect(() => {
    const id = params.get('invoice')
    if (id) api.get(`/invoices/${id}`).then((inv) => setEditor({ initial: inv })).catch(() => {})
  }, [params])
  const ov = data?.overview
  const years = useMemo(() => Object.keys(ov?.years || {}).sort(), [ov])
  if (!data) return <div className="flex justify-center py-16"><Spinner /></div>

  const invoicesOn = toolOn(user, 'invoices')
  const insightsOn = toolOn(user, 'insights')
  const spentOn = toolOn(user, 'expenses')
  const receiptsOn = toolOn(user, 'receipts')
  const quotesOn = toolOn(user, 'quotes')
  const yr = ov.years[year] || ov.years[String(ov.year)]
  const isThisYear = year === String(ov.year)
  const yi = years.indexOf(year)

  const open = async (row) => { try { setEditor({ initial: await api.get(`/invoices/${row.id}`) }) } catch (e) { toastErr(e) } }
  const openExpense = async (row) => { try { setExpense({ initial: await api.get(`/expenses/${row.id}`) }) } catch (e) { toastErr(e) } }
  const askReceipt = async (row) => {
    try { setReceipt({ row, ...(await api.get(`/invoices/${row.id}/receipt-preview`)) }) } catch (e) { toastErr(e) }
  }
  const sendReceipt = async () => {
    const row = receipt?.row
    if (!row) return
    setSending(true)
    try {
      const r = await api.post(`/invoices/${row.id}/receipt`)
      // A paid invoice moves its job on in the Diary (confirmed, gold "paid" colour).
      if (row.service_date && row.client_id) await api.post(`/invoices/${row.id}/sync-booking`).catch(() => {})
      toast(r.emailed ? `Receipt sent to ${row.client || 'the client'}` : `${row.number || 'Invoice'} marked paid. No email on file, so nothing was sent.`)
      setReceipt(null)
      load()
      refreshBadges()
    } catch (e) { toastErr(e) } finally { setSending(false) }
  }

  const ql = q.trim().toLowerCase()
  const match = (r) => !ql || `${r.client} ${r.number} ${r.service_type} ${r.status}`.toLowerCase().includes(ql)
  const row = (r, key) => {
    const [label, tone] = TONE[r.status] || [r.status, 'plain']
    const owedRow = key !== 'paid' && key !== 'drafts'
    const action = receiptsOn && !r.file && (owedRow || (key === 'paid' && r.email))
    return (
      <div key={r.id} className="flex items-center gap-2 border-b border-line py-2.5 last:border-0" data-invoice-row={r.id}>
        <button type="button" onClick={() => open(r)} className="flex min-w-0 flex-1 items-center gap-3 text-left hover:opacity-85">
          <div className="min-w-0 flex-1">
            <T1 className="truncate">{r.client || 'No client'}</T1>
            <T3 className="truncate">{[r.number, r.service_type, r.service_date ? dayShort(r.service_date) : ''].filter(Boolean).join(' · ')}</T3>
          </div>
          <div className="shrink-0 text-right">
            <div className="whitespace-nowrap font-medium">{full(r.total)}</div>
            {key === 'paid' && r.paid_date ? <T3 className="whitespace-nowrap">paid {dayShort(r.paid_date)}</T3> : null}
          </div>
          {key !== 'paid' ? <Tag tone={tone}>{label}</Tag> : null}
        </button>
        {action ? (
          <Btn size="sm" variant={owedRow ? 'plain' : 'ghost'} className="shrink-0 px-2.5" onClick={() => askReceipt(r)} data-receipt-btn={r.id}>
            {owedRow ? (r.email ? 'Paid + receipt' : 'Mark paid') : 'Receipt'}
          </Btn>
        ) : null}
      </div>
    )
  }
  const block = (title, rows, key, limit) => {
    const shown = rows.filter(match)
    if (!shown.length) return null
    const cut = limit && !ql && shown.length > limit ? shown.slice(0, limit) : shown
    return (
      <>
        <Sec>{title}{key === 'paid' ? <span className="ml-1.5 text-fg/40">{shown.length}</span> : null}</Sec>
        <Box list data-money-block={key}>{cut.map((r) => row(r, key))}</Box>
        {cut.length < shown.length ? <Btn size="sm" variant="ghost" wide onClick={() => setAllPaid(true)} data-show-all-paid>Show all {shown.length} paid invoices</Btn> : null}
      </>
    )
  }
  const services = (yr?.services || []).map((s) => ({
    key: `${s.kind}-${s.name}`, name: s.name, amount: s.amount,
    note: s.kind === 'orders' ? `order page · ${s.n} order${s.n === 1 ? '' : 's'}` : s.kind === 'deposits' ? `${s.n} date${s.n === 1 ? '' : 's'}` : `${s.n} invoice${s.n === 1 ? '' : 's'}`,
  }))
  const cats = (yr?.categories || []).map((c) => ({ key: c.category, name: c.category, amount: c.amount }))
  const yearExpenses = ov.expenses.filter((e) => (e.date || '').startsWith(year) || (!e.date && isThisYear))
  const spentRows = allSpent ? yearExpenses : yearExpenses.slice(0, 8)
  const breakdown = Object.keys(KIND).filter((k) => ov[k] > 0)
  const yearSwitch = years.length > 1 ? (
    <span className="flex items-center gap-1" data-year-switch>
      <button type="button" aria-label="Year before" disabled={yi <= 0} onClick={() => setYear(years[yi - 1])} className="grid h-8 w-8 place-items-center rounded-lg border border-line disabled:opacity-30"><Icon name="chevronLeft" size={15} /></button>
      <span className="w-11 text-center font-semibold text-fg" data-year>{year}</span>
      <button type="button" aria-label="Year after" disabled={yi >= years.length - 1} onClick={() => setYear(years[yi + 1])} className="grid h-8 w-8 place-items-center rounded-lg border border-line disabled:opacity-30"><Icon name="chevronRight" size={15} /></button>
    </span>
  ) : <span className="font-semibold text-fg">{year}</span>

  return (
    <div data-next-money>
      <H1>Money</H1>
      <Lede>What has come in, who owes you{spentOn ? ', what it cost' : ''} and every invoice.</Lede>

      <Box gold className="mb-2.5" data-money-turnover>
        <T3>Turnover · all time</T3>
        <div className="mt-1 text-[42px] font-semibold leading-none tracking-[-0.01em] sm:text-[50px]" data-turnover-value>{full(ov.turnover)}</div>
        <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-sm">
          <span><span className="text-fg/55">This year </span><span className="font-semibold" data-turnover-year>{full(ov.this_year)}</span></span>
          <span><span className="text-fg/55">{MONTHS[new Date().getMonth()]} </span><span className="font-semibold" data-turnover-month>{full(ov.this_month)}</span></span>
        </div>
        {breakdown.length > 1 ? <T3 className="mt-1.5" data-turnover-breakdown>{breakdown.map((k) => `${KIND[k]} ${full(ov[k])}`).join(' · ')}</T3> : null}
      </Box>
      <div className="grid grid-cols-2 gap-2.5">
        <Tile label="Owed to you" value={full(ov.owed)} tone="text-amber-600 dark:text-amber-300" className={spentOn ? '' : 'col-span-2'} data-money-owed
          sub={ov.owed_n ? `${ov.owed_n} invoice${ov.owed_n === 1 ? '' : 's'}${ov.overdue_n ? ` · ${ov.overdue_n} overdue` : ''}` : 'Nothing owed'} />
        {spentOn ? <Tile label="Profit · all time" value={full(ov.profit)} tone={ov.profit < 0 ? 'text-red-600 dark:text-red-300' : 'text-emerald-600 dark:text-emerald-300'}
          sub={`after ${full(ov.spent)} spent`} data-money-profit /> : null}
      </div>
      <div className="mt-3 flex gap-2">
        {invoicesOn ? <Btn variant="gold" icon="plus" className="flex-1" onClick={() => setEditor({ new: true })} data-money-new>New invoice</Btn> : null}
        {spentOn ? <Btn icon="plus" className={invoicesOn ? '' : 'flex-1'} onClick={() => setExpense({ new: true })} data-money-expense>Expense</Btn> : null}
      </div>

      {invoicesOn ? <div className="mt-3"><SearchInput value={q} onChange={setQ} placeholder="Search a client, number or service" /></div> : null}
      {invoicesOn ? block('Awaiting payment', data.owed, 'owed') : null}
      {invoicesOn ? block('Drafts', data.drafts, 'drafts') : null}

      {insightsOn && !ql ? (
        <>
          <Sec action={yearSwitch} id="month-by-month">Month by month</Sec>
          <Box data-money-months>
            <MonthChart months={yr.months} year={year} isThisYear={isThisYear} spentOn={spentOn} />
            <T3 className="mt-3 border-t border-line pt-2.5" data-year-total>
              {isThisYear ? `${year} so far` : year}: {full(yr.in)} in{spentOn ? ` · ${full(yr.spent)} spent · ${full(yr.profit)} profit` : ''}
            </T3>
          </Box>
          <Sec id="by-service">By service · {year}</Sec>
          <BarList rows={services} color={IN_BAR} data={{ 'data-money-services': true }} empty={`Nothing came in during ${year}.`} />
        </>
      ) : null}

      {spentOn && !ql ? (
        <>
          <Sec id="spent" action={<span className="font-semibold text-fg">{full(yr?.spent || 0)}</span>}>Spent · {year}</Sec>
          {cats.length ? <BarList rows={cats} color={OUT_BAR} data={{ 'data-money-categories': true }} /> : null}
          {yearExpenses.length ? (
            <Box list data-money-expenses>
              {spentRows.map((e) => (
                <ItemLink key={e.id} onClick={() => openExpense(e)} chevron={false} data-expense-row={e.id}>
                  <div className="min-w-0 flex-1"><T1 className="truncate">{e.description || 'Expense'}</T1><T3 className="truncate">{[e.category, e.date ? dayShort(e.date) : 'No date', e.supplier].filter(Boolean).join(' · ')}</T3></div>
                  <span className="whitespace-nowrap font-medium">{full(e.amount)}</span>
                </ItemLink>
              ))}
            </Box>
          ) : <Empty>No expenses logged for {year}. Add one with “Expense” above (a shop receipt, petrol, kit).</Empty>}
          {!allSpent && yearExpenses.length > spentRows.length ? <Btn size="sm" variant="ghost" wide onClick={() => setAllSpent(true)} data-show-all-spent>Show all {yearExpenses.length} expenses</Btn> : null}
        </>
      ) : null}

      {invoicesOn ? block('Paid', data.paid, 'paid', allPaid ? 0 : PAID_SHOWN) : null}
      {invoicesOn && !data.owed.length && !data.drafts.length && !data.paid.length ? <Empty>No invoices yet. Start one above, or from an enquiry.</Empty> : null}
      {invoicesOn && ql && ![...data.owed, ...data.drafts, ...data.paid].some(match) ? <Empty>No invoice matches “{q.trim()}”.</Empty> : null}

      <Sec>More</Sec>
      <Box list>
        {quotesOn ? <ItemLink onClick={() => navigate('/app/finance?tab=quotes')} data-money-quotes><Icon name="doc" size={17} className="text-copper" /><T1 className="flex-1">Quotes</T1></ItemLink> : null}
        <ItemLink onClick={() => api.download('/finance/export/invoices.csv', 'creatiste-invoices.csv').catch(toastErr)} chevron={false} data-money-csv="invoices">
          <Icon name="down" size={17} className="text-copper" /><div className="flex-1"><T1>Download invoices</T1><T3>A spreadsheet (CSV) of every invoice, for your accountant</T3></div>
        </ItemLink>
        {spentOn ? (
          <ItemLink onClick={() => api.download('/finance/export/expenses.csv', 'creatiste-expenses.csv').catch(toastErr)} chevron={false} data-money-csv="expenses">
            <Icon name="down" size={17} className="text-copper" /><div className="flex-1"><T1>Download expenses</T1><T3>A spreadsheet (CSV) of every expense</T3></div>
          </ItemLink>
        ) : null}
        <ItemLink onClick={() => navigate('/app/finance')} data-money-classic><Icon name="pulse" size={17} className="text-copper" /><div className="flex-1"><T1>The classic Finance page</T1><T3>The same figures as before, with quotes and expenses in tabs</T3></div></ItemLink>
      </Box>

      <InvoiceEditorModal open={!!editor} onClose={() => setEditor(null)} currency={user?.currency || 'GBP'} initial={editor?.initial || null}
        onSaved={() => { setEditor(null); load(); refreshBadges() }} />
      <ExpenseFormModal open={!!expense} initial={expense?.initial || null} onClose={() => setExpense(null)}
        onSaved={() => { setExpense(null); load() }} />
      <PreviewModal open={!!receipt} onClose={() => setReceipt(null)} busy={sending}
        title={receipt?.marks_paid ? (receipt?.to ? 'Confirm paid + send this receipt?' : 'Mark this invoice paid?') : 'Send this receipt?'}
        confirmLabel={receipt?.to ? (receipt?.marks_paid ? 'Confirm paid & send' : 'Send receipt') : 'Mark paid (nothing to send)'} onConfirm={sendReceipt}>
        {receipt ? <DocPreview url={receipt.receipt_url} to={receipt.to} subject={receipt.subject} body={receipt.body}
          note={receipt.marks_paid ? `This is the receipt ${receipt.row.client || 'the client'} will get. ${receipt.row.number || 'The invoice'} is marked paid today when you confirm.` : 'The invoice is already marked paid. This receipt and the email below go to the client exactly as shown.'} /> : null}
      </PreviewModal>
    </div>
  )
}
