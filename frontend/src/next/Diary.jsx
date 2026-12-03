/* The Diary: a month at a glance in her colour code, then the day you tap. Jobs open their Job page; a batch cook day opens
   its running order. */
import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../api'
import { useAssistantChanged } from '../assistant'
import { useAuth } from '../auth'
import { chipStyle, typeOf } from '../diarycolours'
import { InvoiceEditorModal } from '../pages/Finance'
import { BlockModal, ColourKey, blankBlock } from '../pages/Calendar'
import { cls } from '../format'
import { Icon, Spinner, toast, toastErr } from '../ui'
import { Box, Btn, Btns, Empty, H1, Lede, Sec, at, dayLong, first, isoOf, monthLong, plus, todayIso } from './kit'
import { toolOn } from './modules'
import { HoldSheet } from './sheets'
import { EntryRow, dayHasLists } from './Today'

const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const ORDER = { day: 0, held: 1, shop: 2, prep: 3, custom: 3, block: 4, calendar: 4, todo: 5 }

function monthCells(ym) {
  const firstDay = at(`${ym}-01`)
  const start = new Date(firstDay)
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7))
  const end = new Date(firstDay.getFullYear(), firstDay.getMonth() + 1, 0)
  end.setDate(end.getDate() + (6 - ((end.getDay() + 6) % 7)))
  const out = []
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) out.push(isoOf(d))
  return out
}
// The colour says what it is (paid, shop, prep…), so a chip just names who it's for.
const chipText = (e) => (e.kind === 'todo' || e.kind === 'block' || e.kind === 'calendar' ? e.who : first(e.who) || e.who)

export default function NextDiary() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const today = todayIso()
  const ym = params.get('m') || today.slice(0, 7)
  const [sel, setSel] = useState(params.get('d') || today)
  const [data, setData] = useState(null)
  const [hold, setHold] = useState(false)
  const [invoiceDay, setInvoiceDay] = useState('')
  const [block, setBlock] = useState(null)
  const cells = monthCells(ym)

  const load = useCallback(() => {
    api.get(`/next/diary?from_date=${cells[0]}&to_date=${cells[cells.length - 1]}`).then(setData).catch(toastErr)
  }, [ym]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setData(null); load() }, [load])
  useAssistantChanged(load)

  const go = (n) => {
    const d = at(`${ym}-01`)
    d.setMonth(d.getMonth() + n)
    const m = isoOf(d).slice(0, 7)
    setParams({ m }, { replace: true })
    setSel(m === today.slice(0, 7) ? today : `${m}-01`)
  }
  const pick = (d) => { setSel(d); if (d.slice(0, 7) !== ym) setParams({ m: d.slice(0, 7) }, { replace: true }) }
  const byDay = Object.fromEntries((data?.days || []).map((d) => [d.date, d]))
  const show = (e) => toolOn(user, 'days') || !['shop', 'prep', 'custom'].includes(e.kind)
  const selDay = byDay[sel] || { entries: [], workday: true }
  const selEntries = selDay.entries.filter(show)
  const cook = toolOn(user, 'prep') && data?.cook_days?.[sel]
  const invoices = toolOn(user, 'invoices')

  const saveBlock = async (f) => {
    const payload = { ...f, weekdays: f.repeat === 'weekly' ? f.weekdays : [], end_date: f.kind === 'off' ? f.end_date : '' }
    try {
      if (f.id) await api.patch(`/diary/blocks/${f.id}`, payload); else await api.post('/diary/blocks', payload)
      toast(f.id ? 'Updated' : 'Blocked out in your Diary'); setBlock(null); load()
    } catch (e) { toastErr(e) }
  }
  const deleteBlock = async (f) => {
    if (!window.confirm('Remove this from your Diary?')) return
    try { await api.del(`/diary/blocks/${f.id}`); toast('Removed'); setBlock(null); load() } catch (e) { toastErr(e) }
  }

  return (
    <div data-next-diary>
      <H1>Diary</H1>
      <Lede>Every job lands here from its invoice, with its shop and prep days.</Lede>
      <div className="mb-2.5 flex items-center gap-2">
        <button type="button" onClick={() => go(-1)} aria-label="Previous month" className="grid h-10 w-10 place-items-center rounded-xl border border-line bg-card"><Icon name="chevronLeft" size={18} /></button>
        <div className="min-w-0 flex-1 text-center font-display text-[19px] font-semibold" data-month={ym}>{monthLong(`${ym}-01`)}</div>
        <button type="button" onClick={() => go(1)} aria-label="Next month" className="grid h-10 w-10 place-items-center rounded-xl border border-line bg-card"><Icon name="chevronRight" size={18} /></button>
      </div>
      {!data ? <div className="flex justify-center py-16"><Spinner /></div> : (
        <>
          {data.requests?.length && toolOn(user, 'requests') ? (
            <button type="button" onClick={() => navigate(`/app/clients/${data.requests[0].client_id}`)} className="mb-2.5 flex w-full items-center gap-2 rounded-xl border border-copper/50 bg-copper/10 px-3 py-2 text-left text-sm" data-diary-requests>
              <Icon name="flag" size={16} className="text-copper" />
              <span className="flex-1">{data.requests.length} date request{data.requests.length > 1 ? 's' : ''} waiting for you</span>
              <Icon name="chevronRight" size={16} className="text-fg/40" />
            </button>
          ) : null}
          <div className="grid grid-cols-7 gap-1" data-month-grid>
            {WEEK.map((w) => <div key={w} className="pb-0.5 text-center text-xs text-fg/45">{w}</div>)}
            {cells.map((d) => {
              const day = byDay[d] || { entries: [], workday: true }
              const es = day.entries.filter(show).slice().sort((a, b) => (ORDER[a.kind] ?? 9) - (ORDER[b.kind] ?? 9))
              const out = d.slice(0, 7) !== ym
              return (
                <button key={d} type="button" onClick={() => pick(d)} aria-label={`${dayLong(d)}, ${es.length} things`} data-mday={d}
                  className={cls('flex min-h-[74px] flex-col gap-0.5 overflow-hidden rounded-[10px] border p-1 text-left',
                    d === sel ? 'border-copper ring-1 ring-inset ring-copper' : d === today ? 'border-copper/70' : 'border-line',
                    day.workday ? 'bg-card' : 'bg-parchment/60', out && d !== today && 'opacity-40')}>
                  <span className={cls('px-0.5 text-xs', d === today ? 'font-semibold text-copper' : 'text-fg/60')}>
                    {at(d).getDate()}{data.cook_days?.[d] && toolOn(user, 'prep') ? <Icon name="knife" size={10} className="ml-0.5 inline text-copper" /> : null}
                  </span>
                  {es.slice(0, 3).map((e, i) => (
                    <span key={i} className="block truncate rounded-[4px] px-1 text-[10.5px] leading-[1.4]" style={chipStyle(e)} data-chip={typeOf(e)}>{chipText(e)}</span>
                  ))}
                  {es.length > 3 ? <span className="truncate whitespace-nowrap px-0.5 text-[10.5px] text-fg/45">+{es.length - 3}<span className="hidden sm:inline"> more</span></span> : null}
                </button>
              )
            })}
          </div>
          <div className="mt-3"><ColourKey days={data.days} /></div>

          <Sec id="day-panel">{dayLong(sel)}{sel === today ? ' · today' : ''}{!selDay.workday ? ' · day off' : ''}</Sec>
          <Box list data-day-panel>
            {selEntries.length ? selEntries.map((e, i) => (
              <EntryRow key={i} e={e} onChanged={load}
                onOpen={e.kind === 'block' && e.block_id ? () => api.get(`/diary/blocks/${e.block_id}`).then(setBlock).catch(toastErr) : undefined} />
            )) : <Empty>Nothing on this day yet.</Empty>}
          </Box>
          <Btns>
            {dayHasLists(selEntries, user) ? <Btn size="sm" variant="gold" icon="cart" onClick={() => navigate(`/app/day/${sel}`)} data-open-day>Shopping &amp; prep list</Btn> : null}
            {cook ? <Btn size="sm" variant="gold" icon="knife" onClick={() => navigate(`/app/cook/${sel}`)} data-open-cook>Open the cook day</Btn> : null}
            <Btn size="sm" icon="flag" onClick={() => setHold(true)} data-hold-day>Hold this date</Btn>
            {invoices ? <Btn size="sm" icon="coins" onClick={() => setInvoiceDay(sel)} data-invoice-day>Invoice for this day</Btn> : null}
            <Btn size="sm" icon="lock" onClick={() => setBlock(blankBlock(sel))} data-block-day>Block it out</Btn>
          </Btns>
          <div className="mt-3 flex gap-3 text-sm">
            <button type="button" className="text-copper" onClick={() => { setParams({}, { replace: true }); setSel(today) }}>Back to today</button>
            <button type="button" className="text-fg/55" onClick={() => pick(plus(sel, 7))}>A week on</button>
          </div>
        </>
      )}
      <HoldSheet open={hold} onClose={() => setHold(false)} day={sel} onDone={load} />
      {invoices ? (
        <InvoiceEditorModal open={!!invoiceDay} onClose={() => setInvoiceDay('')} currency={user?.currency || 'GBP'}
          prefill={{ service_date: invoiceDay }} onSaved={() => { setInvoiceDay(''); load() }} />
      ) : null}
      <BlockModal form={block} onClose={() => setBlock(null)} onSave={saveBlock} onDelete={deleteBlock} />
    </div>
  )
}
