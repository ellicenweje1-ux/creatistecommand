/* The one Job page: everything for one client's service. The days (tick them off, move them to any day), what's on the
   menu (from the invoice), the shopping list (type as you go, pick the shop, suggestions from the dishes and what you've
   bought before, grouped by shop, then the route in Google Maps), the prep list (or, for batch work, the cook day it goes
   into) and notes. When other jobs shop or prep on the same day, it points at the one list for that day. */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '../api'
import { useAssistantChanged } from '../assistant'
import { useAuth } from '../auth'
import { hexOf } from '../diarycolours'
import { InvoiceEditorModal } from '../pages/Finance'
import { Icon, Spinner, toast, toastErr } from '../ui'
import { Box, Btn, Btns, Item, NText, Note, Sec, Sheet, T1, T2, T3, Tag, TapBox, Tick, dayLong, dayShort, first, timeShort, todayIso, useMoney } from './kit'
import { PrepList, RouteSheet, ShopList, absorbJob, applyToJob, countRows, joinNames, prepRows, shopRows, useListOps } from './lists'
import { toolOn } from './modules'
import { ReplySheet } from './sheets'

const stepName = (category, st) => (st.kind === 'prep' && category === 'delivered' ? 'Cook' : st.name)

/* "Also shopping Thu 10 Dec for Kofi": the one list for everything on that day. */
function Mates({ list, kind, navigate }) {
  return (list || []).map((m) => (
    <TapBox key={m.day} onClick={() => navigate(`/app/day/${m.day}`)} data-mates={kind}>
      <Icon name={kind === 'shop' ? 'cart' : 'knife'} className="shrink-0 text-copper" />
      <div className="min-w-0 flex-1">
        <T1>Also {kind === 'shop' ? 'shopping' : 'prepping'} {dayShort(m.day)} for {joinNames(m.who)}</T1>
        <T3>See one list for everything that day</T3>
      </div>
    </TapBox>
  ))
}

function DaysSheet({ open, onClose, job, category, onChanged }) {
  const [busy, setBusy] = useState(false)
  if (!job) return null
  const call = async (fn) => { setBusy(true); try { onChanged(await fn()) } catch (e) { toastErr(e) } finally { setBusy(false) } }
  const setDay = (si, ii, day, time) => call(() => api.patch(`/jobs/${job.id}/session`, { si, ii, day, time }))
  const addRun = (si) => call(() => api.post(`/jobs/${job.id}/session`, { si }))
  const removeRun = (si, ii) => call(() => api.del(`/jobs/${job.id}/session?si=${si}&ii=${ii}`))
  return (
    <Sheet open={open} onClose={onClose} title="The days" sub={`${first(job.who)} · ${job.day_label.toLowerCase()} ${dayLong(job.days[0])}. Each starts on the suggested day for ${job.service}: move it to any day.`}>
      <Box list className="mt-2">
        {job.steps.map((st, si) => st.sessions.map((s, ii) => (
          <Item key={`${si}-${ii}`} data-day-row={`${st.kind}-${ii}`}>
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-[9px] border border-line text-copper"><Icon name={st.kind === 'shop' ? 'cart' : 'knife'} size={15} /></span>
            <div className="min-w-0 flex-1">
              <T1>{stepName(category, st)}{st.sessions.length > 1 ? ` ${ii + 1}` : ''}</T1>
              <T3>{s.auto ? 'Suggested day' : 'Your day'}{s.time ? ` · ${timeShort(s.time)}` : ''}</T3>
            </div>
            <input type="date" value={s.day || ''} disabled={busy} onChange={(e) => setDay(si, ii, e.target.value, s.time)}
              className="min-h-[40px] rounded-xl border border-line bg-card px-2 text-sm" aria-label={`${stepName(category, st)} day`} data-day-input />
            {st.sessions.length > 1 ? <button type="button" aria-label="Remove" onClick={() => removeRun(si, ii)} className="grid h-8 w-8 place-items-center text-fg/40"><Icon name="x" size={16} /></button> : null}
          </Item>
        )))}
        <Item>
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-[9px] border border-copper text-copper"><Icon name="truck" size={15} /></span>
          <div className="min-w-0 flex-1"><T1>{job.day_label}</T1><T3>{job.days.map(dayShort).join(', ')}{job.start_time ? ` · ${timeShort(job.start_time)}` : ''}</T3></div>
        </Item>
      </Box>
      <Btns>
        {job.steps.map((st, si) => <Btn key={si} size="sm" icon="plus" disabled={busy} onClick={() => addRun(si)}>Another {stepName(category, st).toLowerCase()} day</Btn>)}
      </Btns>
      <Note>The service day itself moves on the invoice. Days you pick here go onto the invoice too, and onto your phone.</Note>
      <Btn variant="gold" wide className="mt-3" onClick={onClose}>Done</Btn>
    </Sheet>
  )
}

export default function NextJob() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const money = useMoney()
  const [d, setD] = useState(null)
  const [sug, setSug] = useState({ shop: [], prep: [], dishes: [], shops: [] })
  const [suppliers, setSuppliers] = useState([])
  const [daysOpen, setDaysOpen] = useState(false)
  const [route, setRoute] = useState(false)
  const [msg, setMsg] = useState(false)
  const [invoice, setInvoice] = useState(null)
  const [memo, setMemo] = useState('')
  const memoTimer = useRef(null)

  const load = useCallback(() => {
    api.get(`/next/jobs/${id}`).then((r) => { setD(r); setMemo(r.page.memo || '') }).catch(toastErr)
    api.get(`/next/jobs/${id}/suggest`).then(setSug).catch(() => {})
  }, [id])
  useEffect(() => { load(); api.get('/suppliers').then(setSuppliers).catch(() => {}) }, [load])
  useAssistantChanged(load)
  useEffect(() => () => clearTimeout(memoTimer.current), [])
  const run = useListOps({ setData: setD, apply: applyToJob, absorb: absorbJob, cacheKey: `/next/jobs/${id}`, reload: load })

  const jobId = d?.job?.id
  const items = useMemo(() => d?.shopping?.items || [], [d])
  const prep = useMemo(() => d?.page?.prep || [], [d])
  const shopSources = useMemo(() => [{ ref: { job: jobId }, who: '', items }], [jobId, items])
  const prepSources = useMemo(() => [{ job: jobId, who: '', items: prep }], [jobId, prep])
  const targets = useMemo(() => [{ label: '', refs: [{ job: jobId }] }], [jobId])
  if (!d) return <div className="flex justify-center py-16"><Spinner /></div>
  const job = d.job
  const category = d.category
  const today = todayIso()

  // ---- days
  const sessions = job.steps.flatMap((st, si) => st.sessions.map((s, ii) => ({ ...s, si, ii, st, key: `${st.kind}|${st.name}|${s.day}` })))
    .filter((s) => s.day).sort((a, b) => a.day.localeCompare(b.day))
  const ticks = new Set(d.page.ticks || [])
  const tick = async (s) => {
    try {
      const r = await api.post(`/next/jobs/${job.id}/tick`, { tick: s.key, on: !ticks.has(s.key) })
      const next = r?.ticks || (ticks.has(s.key) ? [...ticks].filter((t) => t !== s.key) : [...ticks, s.key])   // offline: as tapped
      setD((cur) => ({ ...cur, page: { ...cur.page, ticks: next } }))
      if (!ticks.has(s.key)) toast(`${stepName(category, s.st)} done for ${first(job.who)}`)
    } catch (e) { toastErr(e) }
  }

  // ---- shopping and prep lists (the shopping list is made on the first item)
  const shopCount = countRows(shopRows(shopSources).flatMap((g) => g.rows))
  const prepCount = countRows(prepRows(prepSources))
  const onMemo = (v) => {
    setMemo(v)
    clearTimeout(memoTimer.current)
    memoTimer.current = setTimeout(() => { api.patch(`/next/jobs/${job.id}/page`, { memo: v }).catch(toastErr) }, 500)
  }

  const status = job.preorder ? ['Pre-orders', 'gold'] : job.status === 'quoted' && !job.invoice ? ['Pencilled', 'gold']
    : job.date_hold && !job.deposit_paid ? ['Deposit owed', 'wait'] : job.pay === 'paid' ? ['Paid', 'paid'] : ['Not paid yet', 'wait']
  const invoices = toolOn(user, 'invoices')
  const openInvoice = async () => { try { setInvoice({ initial: await api.get(`/invoices/${job.invoice.id}`) }) } catch (e) { toastErr(e) } }
  const isCook = toolOn(user, 'prep') && category === 'delivered'

  return (
    <div data-next-job={job.id}>
      <Box>
        <div className="flex items-start gap-3">
          <button type="button" className="min-w-0 flex-1 text-left" onClick={() => d.client && navigate(`/app/clients/${d.client.id}`)}>
            <div className="font-display text-[21px] font-semibold leading-tight">{job.who}</div>
            <T2>{job.service}{job.package ? ` · ${job.package}` : ''}</T2>
          </button>
          <Tag tone={status[1]} data-job-status>{status[0]}</Tag>
        </div>
        <div className="mt-2.5 flex items-center gap-2.5">
          <Icon name="truck" size={18} className="shrink-0 text-copper" />
          <T1 className="min-w-0 flex-1">{job.day_label} · {job.days.map(dayShort).join(', ')}{job.start_time ? ` · ${timeShort(job.start_time)}` : ''}</T1>
        </div>
        {d.venue ? <T3 className="mt-1 pl-7">{d.venue}</T3> : null}
        {invoices && job.invoice ? (
          <button type="button" onClick={openInvoice} className="mt-2.5 flex w-full items-center gap-2.5 text-left" data-job-invoice>
            <Icon name="coins" size={18} className="shrink-0 text-copper" />
            <span className="min-w-0 flex-1 text-sm text-fg/70">Invoice {job.invoice.number || ''} · {job.invoice.status}</span>
            <span className="whitespace-nowrap font-medium">{money(job.invoice.total)}</span>
            <Icon name="chevronRight" size={16} className="text-fg/30" />
          </button>
        ) : null}
        {invoices && !job.invoice && !job.preorder ? <Btn size="sm" icon="coins" className="mt-3" onClick={() => setInvoice({ new: true })} data-build-job-invoice>Build the invoice</Btn> : null}
      </Box>

      {toolOn(user, 'days') && job.steps.length ? (
        <>
          <Sec>The days</Sec>
          <Box list data-job-days>
            {sessions.map((s) => (
              <Item key={`${s.si}-${s.ii}`} done={ticks.has(s.key)} data-day={s.st.kind}>
                <Tick on={ticks.has(s.key)} onClick={() => tick(s)} label={stepName(category, s.st)} />
                <div className="min-w-0 flex-1">
                  <T1 className={ticks.has(s.key) ? 'text-fg/40 line-through' : ''}>
                    <span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-[3px] align-middle" style={{ background: hexOf(s.st.kind === 'shop' ? 'shop' : s.st.kind === 'prep' ? 'prep' : 'custom') }} aria-hidden="true" />
                    {stepName(category, s.st)}
                  </T1>
                  <T3>{dayLong(s.day)}{s.day === today ? ' · today' : ''}{s.time ? ` · ${timeShort(s.time)}` : ''}{s.auto ? ' · suggested day' : ''}</T3>
                </div>
              </Item>
            ))}
            <Item>
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-[9px] border-[1.5px] border-copper text-copper"><Icon name="truck" size={15} /></span>
              <div className="min-w-0 flex-1"><T1>{job.day_label}</T1><T3>{job.days.map(dayLong).join(', ')}{job.start_time ? ` · ${timeShort(job.start_time)}` : ''}</T3></div>
            </Item>
            <div className="pb-2.5 pt-1.5"><Btn size="sm" wide onClick={() => setDaysOpen(true)} data-change-days>Change the days</Btn></div>
          </Box>
        </>
      ) : null}

      {invoices && d.lines.length ? (
        <>
          <Sec>On the menu <span className="text-[13px] text-fg/45">from invoice {job.invoice?.number || ''}</span></Sec>
          <Box list data-job-menu>
            {d.lines.map((l, i) => (
              <Item key={i}><span className="w-9 shrink-0 text-copper">{Number(l.qty)}×</span><span className="min-w-0 flex-1">{l.description}</span></Item>
            ))}
          </Box>
        </>
      ) : null}

      {toolOn(user, 'shopping') ? (
        <>
          <Sec id="sec-shop">Shopping list <span className="text-[13px] text-fg/45">{shopCount.done} of {shopCount.total} bought</span></Sec>
          <Mates list={d.mates?.shop} kind="shop" navigate={navigate} />
          <Box data-job-shopping>
            <ShopList sources={shopSources} run={run} pool={sug.shop} shops={sug.shops || []} targets={targets}
              routeOn={toolOn(user, 'route')} onRoute={() => setRoute(true)} />
          </Box>
        </>
      ) : null}

      {toolOn(user, 'prep') ? (isCook ? (
        <>
          <Sec id="sec-prep">Cooking</Sec>
          <Box data-job-cooking>
            <T1>Cooked {d.cook_day ? dayLong(d.cook_day) : 'on its day'}</T1>
            <T3>Its dishes go into that morning’s running order, and it gets its own pack list.</T3>
            {d.cook_day && d.lines.length ? <Btn size="sm" icon="knife" className="mt-2.5" onClick={() => navigate(`/app/cook/${d.cook_day}`)} data-open-cook-day>Open the cook day</Btn> : null}
          </Box>
        </>
      ) : (
        <>
          <Sec id="sec-prep">Prep list <span className="text-[13px] text-fg/45">{prepCount.done} of {prepCount.total} done</span></Sec>
          <Mates list={d.mates?.prep} kind="prep" navigate={navigate} />
          <Box data-job-prep>
            <PrepList sources={prepSources} run={run} pool={sug.prep} targets={targets} />
          </Box>
        </>
      )) : null}

      <Sec>Notes</Sec>
      <NText rows={3} value={memo} onChange={(e) => onMemo(e.target.value)} placeholder="Anything to remember" data-job-memo />
      {d.notes ? (
        <details className="mt-2 rounded-xl border border-line bg-card p-3 text-sm">
          <summary className="cursor-pointer text-fg/60">From the enquiry and the booking</summary>
          <p className="mt-2 whitespace-pre-line text-fg/70">{d.notes}</p>
        </details>
      ) : null}
      {d.client ? <Btns><Btn icon="chat" onClick={() => setMsg(true)}>Message {first(d.client.name)}</Btn></Btns> : null}

      <DaysSheet open={daysOpen} onClose={() => setDaysOpen(false)} job={job} category={category} onChanged={(j) => setD((cur) => ({ ...cur, job: { ...cur.job, ...j } }))} />
      <RouteSheet open={route} onClose={() => setRoute(false)} items={items} suppliers={suppliers} label={`${first(job.who)}’s list`} />
      {d.client ? <ReplySheet open={msg} onClose={() => setMsg(false)} client={d.client} /> : null}
      {invoices ? (
        <InvoiceEditorModal open={!!invoice} onClose={() => setInvoice(null)} currency={user?.currency || 'GBP'}
          initial={invoice?.initial || null} bookingId={invoice?.new ? job.id : null}
          prefill={invoice?.new ? { client_id: d.client?.id || null, booking_id: job.id, service_date: job.days[0], service_type: job.service } : null}
          onSaved={() => { setInvoice(null); load() }} />
      ) : null}
    </div>
  )
}
