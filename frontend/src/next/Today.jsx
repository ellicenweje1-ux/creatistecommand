/* Today: the screen to open in the morning. On a cook day the running order sits at the top; then the assistant, what's
   waiting for you, today's list (tick shop and prep days off), the jot pad and the rest of the week. */
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api'
import { AssistantBox, useAssistantChanged } from '../assistant'
import { useAuth } from '../auth'
import { hexOf, typeOf } from '../diarycolours'
import { InvoiceEditorModal } from '../pages/Finance'
import { Icon, Spinner, toast, toastErr } from '../ui'
import { CookPanel } from './Cook'
import { Box, Btn, Chip, Empty, H1, Item, ItemLink, Lede, Mark, NInput, Sec, Sheet, T1, T3, TapBox, Tick, at, dayLong, dayNum, dayShort, first, monShort, timeShort, useMoney, wdShort } from './kit'
import { joinNames } from './lists'
import { toolOn } from './modules'
import { HoldSheet } from './sheets'
import { refreshBadges } from './Shell'

const greet = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening' }
const STEP_ICON = { shop: 'cart', prep: 'knife', custom: 'knife', held: 'flag', calendar: 'calendar', block: 'lock', day: 'truck', todo: 'checks' }
const MAPPED = { '/app/calendar': '/app/diary', '/app/bookings?view=pipeline': '/app/enquiries' }

export function entryText(e) {
  if (e.kind === 'todo') return e.who
  if (e.kind === 'block' || e.kind === 'calendar') return e.who
  return `${e.label} · ${first(e.who) || e.who}`
}
export function entrySub(e) {
  return [e.time ? timeShort(e.time) + (e.end ? `–${timeShort(e.end)}` : '') : '', e.kind === 'day' ? e.sub : e.kind === 'held' ? e.sub : e.sub,
    e.auto ? 'suggested day' : '', e.kind === 'day' && !e.preorder && e.pay !== 'paid' ? 'not paid yet' : '', e.overdue ? 'overdue' : '']
    .filter(Boolean).join(' · ')
}

/* Does a day have a shopping or prep list to open? A shop day, or a prep day or a day of your own (like "Cook") for a job
   that isn't batch work (batch work is cooked from its cook day's running order, not a prep list). */
export function dayHasLists(entries, user) {
  return entries.some((e) => e.job_id && ((e.kind === 'shop' && toolOn(user, 'shopping'))
    || ((e.kind === 'prep' || e.kind === 'custom') && !e.batch && !(e.kind === 'prep' && e.label === 'Cook') && toolOn(user, 'prep'))))
}

/* The day's one shopping list and one prep list, as a card: who they're for and what's left. */
export function ListsCard({ lists, day, user, when = 'Today’s' }) {
  const navigate = useNavigate()
  if (!lists) return null
  const shop = toolOn(user, 'shopping') && (lists.shop.length > 0 || lists.to_buy > 0)
  const prep = toolOn(user, 'prep') && lists.prep.length > 0
  if (!shop && !prep) return null
  const shopText = `${lists.shop.length ? `for ${joinNames(lists.shop)}, ` : ''}${lists.to_buy} to buy`
  const prepText = `for ${joinNames(lists.prep)}, ${lists.to_prep} to do`
  const sub = shop && prep ? `Shopping ${shopText} · prep ${prepText}` : shop ? shopText : prepText
  return (
    <TapBox gold onClick={() => navigate(`/app/day/${day}`)} data-today-lists>
      <Icon name={shop ? 'cart' : 'knife'} className="shrink-0 text-copper" />
      <div className="min-w-0 flex-1">
        <T1>{when} {shop && prep ? 'shopping and prep' : shop ? 'shopping' : 'prep'}</T1>
        <T3>{sub.charAt(0).toUpperCase() + sub.slice(1)} · one list</T3>
      </div>
    </TapBox>
  )
}

/* One line of a day: a tick for shop / prep days and to-dos, a coloured mark for the rest; tap to open the job. */
export function EntryRow({ e, onChanged, onOpen }) {
  const navigate = useNavigate()
  const hex = hexOf(typeOf(e))
  const tickable = (e.job_id && e.tick) || e.kind === 'todo'
  const done = e.kind === 'todo' ? e.done : e.ticked
  const toggle = async () => {
    try {
      if (e.kind === 'todo') await api.patch(`/tasks/${e.task_id}`, { status: e.done ? 'todo' : 'done' })
      else await api.post(`/next/jobs/${e.job_id}/tick`, { tick: e.tick, on: !e.ticked })
      if (!done && e.kind !== 'todo') toast(`${e.label} done for ${first(e.who)}`)
      onChanged && onChanged()
    } catch (err) { toastErr(err) }
  }
  const open = () => {
    if (onOpen) onOpen(e)
    else if (e.job_id) navigate(`/app/job/${e.job_id}`)
    else if (e.hold_id) navigate('/app/clients')
    else if (e.kind === 'todo') navigate('/app/tasks')
  }
  return (
    <Item done={done} data-entry={e.kind} data-type={typeOf(e)}>
      {tickable ? <Tick on={done} onClick={toggle} label={entryText(e)} /> : <Mark icon={STEP_ICON[e.kind]} color={hex} dashed={!!e.auto || e.kind === 'held'} />}
      <button type="button" onClick={open} className="min-w-0 flex-1 text-left">
        <div className={'font-medium ' + (done ? 'text-fg/40 line-through' : '')}>
          <span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-[3px] align-middle" style={{ background: hex }} aria-hidden="true" />
          {entryText(e)}
        </div>
        <T3>{entrySub(e)}</T3>
      </button>
      {e.job_id || onOpen ? <Icon name="chevronRight" size={16} className="shrink-0 text-fg/30" /> : null}
    </Item>
  )
}

function JotPad({ jots, onChanged, user }) {
  const [text, setText] = useState('')
  const [move, setMove] = useState(null)       // {jot, to: 'shop'|'prep'}
  const [jobs, setJobs] = useState([])
  const add = async () => {
    const t = text.trim()
    if (!t) return
    setText('')
    try { await api.post('/jots', { text: t }); onChanged() } catch (e) { toastErr(e) }
  }
  const done = async (j) => { try { await api.del(`/jots/${j.id}`); onChanged() } catch (e) { toastErr(e) } }
  const openMove = (jot, to) => { setMove({ jot, to }); api.get('/next/upcoming-jobs').then(setJobs).catch(() => {}) }
  const moveTo = async (job) => {
    const { jot, to } = move
    try {
      if (to === 'shop') {
        const page = await api.get(`/next/jobs/${job.id}`)
        const item = { id: Math.random().toString(36).slice(2, 10), name: jot.text, qty: '', unit: '', shop: 'Anywhere', purchased: false }
        if (page.shopping) await api.patch(`/shopping/${page.shopping.id}`, { items: [...(page.shopping.items || []), item] })
        else await api.post('/shopping', { title: `${job.who} · shopping`, booking_id: job.id, shop_date: '', items: [item] })
      } else {
        const page = await api.get(`/next/jobs/${job.id}`)
        await api.patch(`/next/jobs/${job.id}/page`, { prep: [...(page.page.prep || []), { id: Math.random().toString(36).slice(2, 10), n: jot.text, done: false }] })
      }
      await api.del(`/jots/${jot.id}`)
      toast(`Added to ${first(job.who)}’s ${to === 'shop' ? 'shopping' : 'prep'} list`)
      setMove(null)
      onChanged()
    } catch (e) { toastErr(e) }
  }
  const shop = toolOn(user, 'shopping')
  const prep = toolOn(user, 'prep')
  return (
    <Box>
      <NInput value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') add() }}
        placeholder="Type, press enter. Sort it later." data-jot-input autoComplete="off" />
      {jots.length ? (
        <div className="mt-1.5">
          {jots.map((j) => (
            <Item key={j.id} data-jot={j.id}>
              <span className="min-w-0 flex-1">{j.text}</span>
              {shop ? <Chip onClick={() => openMove(j, 'shop')} aria-label="Send to a shopping list"><Icon name="cart" size={14} /></Chip> : null}
              {prep ? <Chip onClick={() => openMove(j, 'prep')} aria-label="Send to a prep list"><Icon name="knife" size={14} /></Chip> : null}
              <button type="button" aria-label="Done" onClick={() => done(j)} className="grid h-8 w-8 place-items-center text-fg/45 hover:text-copper"><Icon name="check" size={18} /></button>
            </Item>
          ))}
          {shop || prep ? (
            <p className="mt-2 text-[13px] text-fg/45">
              {shop ? <><Icon name="cart" size={13} className="inline" /> sends it to a job’s shopping list{prep ? ', ' : '.'}</> : null}
              {prep ? <><Icon name="knife" size={13} className="inline" /> to its prep list.</> : null}
            </p>
          ) : null}
        </div>
      ) : null}
      <Sheet open={!!move} onClose={() => setMove(null)} title="Add to which job?" sub={move ? `“${move.jot.text}” goes on its ${move.to === 'shop' ? 'shopping' : 'prep'} list.` : ''}>
        <Box list>
          {jobs.length ? jobs.map((j) => (
            <ItemLink key={j.id} onClick={() => moveTo(j)}>
              <div className="min-w-0 flex-1"><T1>{first(j.who)} · {j.service}</T1><T3>{dayShort(j.date)}</T3></div>
            </ItemLink>
          )) : <Empty>No jobs coming up yet.</Empty>}
        </Box>
      </Sheet>
    </Box>
  )
}

export default function NextToday() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const money = useMoney()
  const [data, setData] = useState(null)
  const [hold, setHold] = useState(false)
  const [newInvoice, setNewInvoice] = useState(false)
  const load = useCallback(() => { api.get('/next/today').then(setData).catch(toastErr) }, [])
  useEffect(() => { load() }, [load])
  useAssistantChanged(load)
  if (!data) return <div className="flex justify-center py-16"><Spinner /></div>

  const today = data.days[0] || { entries: [] }
  const invoices = toolOn(user, 'invoices')
  const requests = toolOn(user, 'requests') ? data.requests : []
  const deposits = toolOn(user, 'deposits') ? data.deposits : []
  const wait = []
  if (data.enquiries.length) {
    wait.push(
      <TapBox key="enq" gold onClick={() => navigate('/app/enquiries')} data-wait="enquiries">
        <Icon name="inbox" className="shrink-0 text-copper" />
        <div className="min-w-0 flex-1">
          <T1>{data.enquiries.length} new enquir{data.enquiries.length > 1 ? 'ies' : 'y'}</T1>
          <T3>{data.enquiries.slice(0, 3).map((e) => first(e.name)).join(', ')}{data.enquiries.length > 3 ? ' and more' : ''}, from your website</T3>
        </div>
      </TapBox>,
    )
  }
  const byClient = {}
  requests.forEach((r) => { (byClient[r.client_id] = byClient[r.client_id] || []).push(r) })
  Object.values(byClient).forEach((rs) => wait.push(
    <TapBox key={`req-${rs[0].client_id}`} onClick={() => navigate(`/app/clients/${rs[0].client_id}`)} data-wait="request">
      <Icon name="flag" className="shrink-0 text-copper" />
      <div className="min-w-0 flex-1">
        <T1>{first(rs[0].client)} asked to hold {rs.length > 1 ? `${rs.length} dates` : 'a date'}</T1>
        <T3>{rs.map((r) => dayShort(r.date)).join(' and ')}{rs[0].service ? ` · ${rs[0].service}` : ''}</T3>
      </div>
    </TapBox>,
  ))
  if (invoices && data.owed.length) {
    const late = data.owed.filter((i) => i.status === 'overdue').length
    wait.push(
      <TapBox key="owed" onClick={() => navigate('/app/money')} data-wait="owed">
        <Icon name="coins" className="shrink-0 text-amber-500" />
        <div className="min-w-0 flex-1">
          <T1>{data.owed.length} invoice{data.owed.length > 1 ? 's' : ''} awaiting payment{late ? ` · ${late} overdue` : ''}</T1>
          <T3>{[...new Set(data.owed.map((i) => first(i.client)).filter(Boolean))].slice(0, 4).join(', ')}</T3>
        </div>
        <span className="whitespace-nowrap font-medium">{money(data.owed.reduce((a, i) => a + i.total, 0))}</span>
      </TapBox>,
    )
  }
  if (deposits.length) {
    wait.push(
      <TapBox key="dep" onClick={() => navigate(`/app/clients/${deposits[0].client_id}`)} data-wait="deposits">
        <Icon name="lock" className="shrink-0 text-amber-500" />
        <div className="min-w-0 flex-1">
          <T1>{deposits.length} deposit{deposits.length > 1 ? 's' : ''} owed</T1>
          <T3>{deposits.slice(0, 3).map((d) => `${first(d.client)}, ${dayShort(d.date)}`).join(' · ')}</T3>
        </div>
      </TapBox>,
    )
  }
  data.needs.filter((n) => ['order', 'review', 'lapsed'].includes(n.kind)).forEach((n) => {
    if (n.kind === 'order' && !toolOn(user, 'orders')) return
    if (n.kind === 'review' && !toolOn(user, 'reviews')) return
    wait.push(
      <TapBox key={`n-${n.kind}-${n.id || ''}`} onClick={() => navigate(MAPPED[n.url] || n.url)} data-wait={n.kind}>
        <Icon name={{ order: 'bag', review: 'star', lapsed: 'alert' }[n.kind]} className="shrink-0 text-copper" />
        <div className="min-w-0 flex-1"><T1>{n.text}</T1><T3>{n.sub}</T3></div>
      </TapBox>,
    )
  })
  if (toolOn(user, 'standing') && data.sort?.fix) {
    wait.push(
      <TapBox key="sort" onClick={() => navigate('/app/standing')} data-wait="standing">
        <Icon name="checks" className="shrink-0 text-copper" />
        <div className="min-w-0 flex-1"><T1>{data.sort.fix} thing{data.sort.fix > 1 ? 's' : ''} don’t match yet</T1><T3>Money and dates, in Paid &amp; booked</T3></div>
      </TapBox>,
    )
  }

  const entries = today.entries.filter((e) => toolOn(user, 'days') || !['shop', 'prep', 'custom'].includes(e.kind))
  const week = data.days.slice(1)

  return (
    <div data-next-today>
      <H1>{greet()}{data.first_name ? `, ${data.first_name}` : ''}</H1>
      <Lede className="mb-2">{dayLong(data.today)}</Lede>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {invoices ? <Chip gold icon="plus" onClick={() => setNewInvoice(true)} data-new-invoice>New invoice</Chip> : null}
        <Chip gold icon="plus" onClick={() => setHold(true)} data-hold-date>Hold a date</Chip>
        {invoices || toolOn(user, 'insights') ? <Chip icon="coins" onClick={() => navigate('/app/money')} data-today-money>Money</Chip> : null}
      </div>

      {toolOn(user, 'prep') && data.cook ? <CookPanel day={data.today} compact /> : null}
      <ListsCard lists={data.lists} day={data.today} user={user} />

      {toolOn(user, 'mise') ? <div className="mb-2.5"><AssistantBox status={data.assistant} /></div> : null}

      {wait.length ? <><Sec>Waiting for you</Sec>{wait}</> : null}

      <Sec>Today</Sec>
      <Box list data-today-list>
        {entries.length ? entries.map((e, i) => <EntryRow key={`${e.kind}-${e.job_id || e.task_id || e.block_id || e.hold_id || i}-${i}`} e={e} onChanged={load} />)
          : <Empty>Nothing on today.</Empty>}
      </Box>

      <Sec>Jot it down</Sec>
      <JotPad jots={data.jots} onChanged={load} user={user} />

      <Sec>The rest of the week</Sec>
      <Box list data-week>
        {week.map((d) => {
          const es = d.entries.filter((e) => e.kind !== 'todo' && (toolOn(user, 'days') || !['shop', 'prep', 'custom'].includes(e.kind)))
          return (
            <Item key={d.date}>
              <div className="w-[62px] shrink-0"><T1>{wdShort(d.date)}</T1><T3>{dayNum(d.date)} {monShort(d.date)}</T3></div>
              <div className="min-w-0 flex-1">
                {es.length ? es.map((e, i) => (
                  <button key={i} type="button" onClick={() => e.job_id && navigate(`/app/job/${e.job_id}`)} className="block w-full truncate text-left text-[15px]">
                    <span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-[3px] align-middle" style={{ background: hexOf(typeOf(e)) }} aria-hidden="true" />
                    {entryText(e)}{e.time ? <span className="text-fg/45"> · {timeShort(e.time)}</span> : null}
                  </button>
                )) : <T3>{d.workday ? 'Nothing booked' : 'Day off'}</T3>}
              </div>
              {dayHasLists(d.entries, user) ? (
                <Chip icon="cart" onClick={() => navigate(`/app/day/${d.date}`)} aria-label={`Shopping and prep list for ${dayLong(d.date)}`} data-week-lists={d.date}>List</Chip>
              ) : null}
            </Item>
          )
        })}
      </Box>
      <div className="mt-3 flex justify-center"><Btn size="sm" variant="ghost" icon="calendar" onClick={() => navigate('/app/diary')}>Open the Diary</Btn></div>

      <HoldSheet open={hold} onClose={() => setHold(false)} onDone={load} />
      {invoices ? (
        <InvoiceEditorModal open={newInvoice} onClose={() => setNewInvoice(false)} currency={user?.currency || 'GBP'}
          onSaved={() => { setNewInvoice(false); load(); refreshBadges() }} />
      ) : null}
    </div>
  )
}

export { at }
