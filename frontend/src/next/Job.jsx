/* The one Job page: everything for one client's service. The days (tick them off, move them to any day), what's on the
   menu (from the invoice), the shopping list (type as you go, suggestions from the dishes and what you've bought before,
   grouped by shop, then the route in Google Maps), the prep list (or, for batch work, the cook day it goes into) and notes. */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '../api'
import { useAssistantChanged } from '../assistant'
import { useAuth } from '../auth'
import { hexOf } from '../diarycolours'
import { InvoiceEditorModal } from '../pages/Finance'
import { Icon, Spinner, toast, toastErr } from '../ui'
import { Box, Btn, Btns, Chip, Empty, Item, NInput, NText, Note, Sec, Sheet, T1, T2, T3, Tag, Tick, dayLong, dayShort, first, timeShort, todayIso, useMoney } from './kit'
import { toolOn } from './modules'
import { ReplySheet } from './sheets'

const rid = () => Math.random().toString(36).slice(2, 10)
const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9£.\s]/g, ' ').replace(/\s+/g, ' ').trim()
const stepName = (category, st) => (st.kind === 'prep' && category === 'delivered' ? 'Cook' : st.name)

/* Type-ahead over a list of {n, s?, src}: every typed word must appear; starts-with first. */
function Suggest({ value, pool, onPick, onEnter, placeholder, testid }) {
  const [hi, setHi] = useState(0)
  const q = norm(value)
  const words = q.split(' ').filter(Boolean)
  const list = !q ? [] : pool.filter((c) => { const n = norm(c.n); return words.every((w) => n.includes(w)) })
    .sort((a, b) => Number(norm(b.n).startsWith(q)) - Number(norm(a.n).startsWith(q))).slice(0, 6)
  useEffect(() => { setHi(0) }, [value])
  return (
    <div className="relative">
      <NInput value={value} onChange={(e) => onEnter(null, e.target.value)} placeholder={placeholder} autoComplete="off" data-ac={testid}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setHi((h) => Math.min(h + 1, list.length - 1)) }
          if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => Math.max(h - 1, 0)) }
          if (e.key === 'Enter') { e.preventDefault(); if (list[hi]) onPick(list[hi]); else if (value.trim()) onPick({ n: value.trim() }) }
          if (e.key === 'Escape') onEnter(null, '')
        }} />
      {list.length ? (
        <div className="mt-1.5 overflow-hidden rounded-xl border border-line bg-card" data-suggestions={testid}>
          {list.map((c, i) => (
            <button key={`${c.n}-${i}`} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => onPick(c)}
              className={'flex w-full items-center gap-2.5 border-b border-line px-3 py-2.5 text-left text-[15px] last:border-0 ' + (i === hi ? 'bg-copper/10' : '')}>
              <span className="min-w-0 flex-1 truncate">{c.n}</span>
              {c.s ? <span className="whitespace-nowrap text-sm text-fg/50">{c.s}</span> : null}
              <span className="whitespace-nowrap text-xs text-copper">{c.src}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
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

function RouteSheet({ open, onClose, items, suppliers, who }) {
  const shops = [...new Set(items.filter((x) => !x.purchased).map((x) => (x.shop || 'Anywhere').trim()).filter((s) => s && s !== 'Anywhere'))]
  const addr = (s) => { const m = suppliers.find((x) => x.name.trim().toLowerCase() === s.toLowerCase()); return m?.address || s }
  const places = shops.map(addr)
  const url = places.length ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(places[places.length - 1])}${places.length > 1 ? `&waypoints=${encodeURIComponent(places.slice(0, -1).join('|'))}` : ''}&travelmode=driving` : ''
  return (
    <Sheet open={open} onClose={onClose} title="Your shop route" sub={`The shops still on ${first(who)}’s list, in list order, starting from where you are.`}>
      <Box list className="mt-2">
        {shops.map((s, i) => (
          <Item key={s}>
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-copper text-sm text-copper">{i + 1}</span>
            <div className="min-w-0 flex-1"><T1>{s}</T1>{addr(s) !== s ? <T3>{addr(s)}</T3> : <T3>Add its address under Supplier prices to route straight there</T3>}</div>
            <T3>{items.filter((x) => !x.purchased && (x.shop || '').trim() === s).length} to buy</T3>
          </Item>
        ))}
      </Box>
      {url ? <a href={url} target="_blank" rel="noreferrer" className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-copper bg-copper px-4 font-medium text-ink" data-maps><Icon name="map" size={17} /> Open in Google Maps</a> : <Empty>Give the items a shop and they’ll appear here.</Empty>}
    </Sheet>
  )
}

export default function NextJob() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const money = useMoney()
  const [d, setD] = useState(null)
  const [sug, setSug] = useState({ shop: [], prep: [], dishes: [] })
  const [suppliers, setSuppliers] = useState([])
  const [shopText, setShopText] = useState('')
  const [prepText, setPrepText] = useState('')
  const [editing, setEditing] = useState(null)   // {list, id, text}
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

  const items = useMemo(() => d?.shopping?.items || [], [d])
  const prep = useMemo(() => d?.page?.prep || [], [d])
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
      setD({ ...d, page: { ...d.page, ticks: r.ticks } })
      if (!ticks.has(s.key)) toast(`${stepName(category, s.st)} done for ${first(job.who)}`)
    } catch (e) { toastErr(e) }
  }

  // ---- shopping list (made on the first item)
  const saveItems = async (next) => {
    try {
      const firstShop = sessions.find((s) => s.st.kind === 'shop')?.day || ''
      const lst = d.shopping
        ? await api.patch(`/shopping/${d.shopping.id}`, { items: next })
        : await api.post('/shopping', { title: `${first(job.who)} · ${job.service}`, booking_id: job.id, shop_date: firstShop, items: next })
      setD((cur) => ({ ...cur, shopping: lst }))
    } catch (e) { toastErr(e) }
  }
  const guessShop = (name) => {
    const k = norm(name)
    const hit = sug.shop.find((x) => norm(x.n) === k && x.s) || sug.shop.find((x) => x.s && (norm(x.n).includes(k) || k.includes(norm(x.n))))
    return hit?.s || 'Anywhere'
  }
  const addShop = (c) => {
    if (!c?.n) return
    if (items.some((x) => norm(x.name) === norm(c.n))) { toast('Already on the list'); setShopText(''); return }
    saveItems([...items, { id: rid(), name: c.n, qty: '', unit: '', shop: c.s || guessShop(c.n), purchased: false }])
    setShopText('')
  }
  const toggleItem = async (it) => {
    try { const lst = await api.post(`/shopping/${d.shopping.id}/toggle`, { item_id: it.id }); setD((cur) => ({ ...cur, shopping: lst })) } catch (e) { toastErr(e) }
  }
  const shopChips = sug.shop.filter((x) => x.src !== 'Price book' && !items.some((it) => norm(it.name) === norm(x.n))).slice(0, 8)
  const groups = [...new Set(items.map((x) => (x.shop || 'Anywhere').trim() || 'Anywhere'))].sort((a, b) => (a === 'Anywhere') - (b === 'Anywhere'))
  const routeShops = [...new Set(items.filter((x) => !x.purchased).map((x) => (x.shop || '').trim()).filter((s) => s && s !== 'Anywhere'))]

  // ---- prep list
  const savePrep = async (next) => {
    try { const r = await api.patch(`/next/jobs/${job.id}/page`, { prep: next }); setD((cur) => ({ ...cur, page: { ...cur.page, prep: r.prep } })) } catch (e) { toastErr(e) }
  }
  const addPrep = (c) => {
    if (!c?.n) return
    if (prep.some((x) => norm(x.n) === norm(c.n))) { toast('Already on the list'); setPrepText(''); return }
    savePrep([...prep, { id: rid(), n: c.n, done: false }])
    setPrepText('')
  }
  const prepChips = sug.prep.filter((x) => !prep.some((p) => norm(p.n) === norm(x.n))).slice(0, 8)

  const saveEdit = () => {
    const t = editing?.text?.trim()
    if (t && editing.list === 'shop') saveItems(items.map((x) => (x.id === editing.id ? { ...x, name: t } : x)))
    if (t && editing.list === 'prep') savePrep(prep.map((x) => (x.id === editing.id ? { ...x, n: t } : x)))
    setEditing(null)
  }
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

  // A plain function (not a component) so the edit box keeps its focus while typing.
  const itemRow = (it, list) => {
    const done = list === 'shop' ? it.purchased : it.done
    const text = list === 'shop' ? it.name : it.n
    if (editing && editing.id === it.id) {
      return (
        <Item key={it.id}>
          <NInput autoFocus value={editing.text} onChange={(e) => setEditing({ ...editing, text: e.target.value })}
            onKeyDown={(e) => { if (e.key === 'Enter') saveEdit(); if (e.key === 'Escape') setEditing(null) }} />
          <Btn size="sm" variant="gold" onClick={saveEdit}>Save</Btn>
        </Item>
      )
    }
    return (
      <Item key={it.id} done={done} data-item={list}>
        <Tick on={done} onClick={() => (list === 'shop' ? toggleItem(it) : savePrep(prep.map((x) => (x.id === it.id ? { ...x, done: !x.done } : x))))} label={text} />
        <button type="button" onClick={() => setEditing({ list, id: it.id, text })} className={'min-w-0 flex-1 text-left ' + (done ? 'line-through' : '')}>
          {text}{list === 'shop' && (it.qty || it.unit) ? <span className="text-fg/45"> · {[it.qty, it.unit].filter(Boolean).join(' ')}</span> : null}
        </button>
        <button type="button" aria-label="Remove" onClick={() => (list === 'shop' ? saveItems(items.filter((x) => x.id !== it.id)) : savePrep(prep.filter((x) => x.id !== it.id)))}
          className="grid h-8 w-8 place-items-center text-fg/40"><Icon name="x" size={16} /></button>
      </Item>
    )
  }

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
          <Sec id="sec-shop">Shopping list <span className="text-[13px] text-fg/45">{items.filter((x) => x.purchased).length} of {items.length} bought</span></Sec>
          <Box data-job-shopping>
            <Suggest value={shopText} pool={sug.shop} onPick={addShop} onEnter={(_, v) => setShopText(v)} placeholder="Add an item: start typing" testid="shop" />
            {['From your recipes', 'Bought before'].map((label) => {
              const chips = shopChips.filter((c) => (c.src.startsWith('From your') ? 'From your recipes' : c.src) === label)
              return chips.length ? (
                <div key={label}>
                  <T3 className="mb-1.5 mt-2.5">{label}, tap to add</T3>
                  <div className="flex flex-wrap gap-1.5">{chips.map((c) => <Chip key={c.n} gold icon="plus" onClick={() => addShop(c)} data-shop-chip>{c.n}</Chip>)}</div>
                </div>
              ) : null
            })}
            <div className="mt-1.5">
              {items.length ? groups.map((g) => (
                <div key={g}>
                  <div className="mb-0.5 mt-3 text-[13px] font-medium text-copper">{g}</div>
                  {items.filter((x) => ((x.shop || 'Anywhere').trim() || 'Anywhere') === g).map((it) => itemRow(it, 'shop'))}
                </div>
              )) : <Empty>Nothing yet. Type above or tap a suggestion.</Empty>}
            </div>
            {toolOn(user, 'route') && routeShops.length ? (
              <Btn wide className="mt-2.5" icon="map" onClick={() => setRoute(true)} data-plan-route>Plan my route · {routeShops.length} shop{routeShops.length > 1 ? 's' : ''}</Btn>
            ) : null}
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
          <Sec id="sec-prep">Prep list <span className="text-[13px] text-fg/45">{prep.filter((x) => x.done).length} of {prep.length} done</span></Sec>
          <Box data-job-prep>
            <Suggest value={prepText} pool={sug.prep} onPick={addPrep} onEnter={(_, v) => setPrepText(v)} placeholder="Add a prep task: start typing" testid="prep" />
            {prepChips.length ? (
              <>
                <T3 className="mb-1.5 mt-2.5">{prepChips[0].src}, tap to add</T3>
                <div className="flex flex-wrap gap-1.5">{prepChips.map((c) => <Chip key={c.n} gold icon="plus" onClick={() => addPrep(c)}>{c.n}</Chip>)}</div>
              </>
            ) : null}
            <div className="mt-1.5">{prep.length ? prep.map((it) => itemRow(it, 'prep')) : <Empty>Nothing yet. Type above or tap a suggestion.</Empty>}</div>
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
      <RouteSheet open={route} onClose={() => setRoute(false)} items={items} suppliers={suppliers} who={job.who} />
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
