/* Shopping and prep lists in the new Command, one look and one set of actions for a job's own lists (the Job page) and for
   every list on one day (the day's lists, where the same thing for two jobs is one line to tick).

   A change is a few small "set this" operations, sent to POST /next/list-items and applied here first in exactly the same
   way as on the server (backend/app/routers/nextapp.py apply_list_op: keep the two in step). So the page answers at once,
   works with no signal (the change waits in the outbox and replays safely), and every saved copy of the same list agrees:
   the day's lists, the Job page and the classic Shopping page. */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { api } from '../api'
import { cachePut, updateCached } from '../offline'
import { Icon, toast, toastErr } from '../ui'
import { Box, Btn, Chip, Empty, Item, ItemLink, Lab, NInput, Sheet, T3, Tick, first } from './kit'

export const rid = () => Math.random().toString(36).slice(2, 10)
export const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9£.\s]/g, ' ').replace(/\s+/g, ' ').trim()
export const shopOf = (it) => String(it?.shop || '').trim() || 'Anywhere'
const txt = (v, n) => (v == null ? '' : String(v)).trim().slice(0, n)
const sameShop = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase()
export const uniq = (arr) => {
  const seen = new Set()
  return arr.filter((s) => { const k = String(s || '').trim().toLowerCase(); if (!k || seen.has(k)) return false; seen.add(k); return true })
}
/* "Rita", "Rita and Kofi", "Rita, Kofi and Ama" (full names when two share a first name). */
export function joinNames(names) {
  const full = uniq(names.filter(Boolean))
  const firsts = full.map(first)
  const show = new Set(firsts).size < full.length ? full : firsts
  return show.length > 1 ? `${show.slice(0, -1).join(', ')} and ${show[show.length - 1]}` : show[0] || ''
}

/* A quantity typed in front: "2kg rice", "3 tins tomatoes", "2x limes", "x2 limes". A plain "2 limes" stays as it is. */
const UNITS = 'kg|g|l|ml|cl|lb|lbs|oz|x|pack|packs|pk|bag|bags|tin|tins|can|cans|jar|jars|bottle|bottles|box|boxes|bunch|bunches|tray|trays|pc|pcs|dozen|doz'
const QTY_RE = new RegExp(`^(\\d+(?:[.,]\\d+)?)\\s*(${UNITS})\\b\\.?\\s+(\\S.*)$`, 'i')
const X_RE = /^x\s*(\d+)\s+(\S.*)$/i
export function parseQty(text) {
  const t = String(text || '').trim()
  let m = t.match(QTY_RE)
  if (m) { const u = m[2].toLowerCase(); return { qty: m[1].replace(',', '.'), unit: u === 'x' ? '' : u, rest: m[3].trim() } }
  m = t.match(X_RE)
  if (m) return { qty: m[1], unit: '', rest: m[2].trim() }
  return { qty: '', unit: '', rest: t }
}

/* ───────────────────────── the operations (mirror of the server) ───────────────────────── */
function cleanAdd(kind, a) {
  if (kind === 'prep') return { id: txt(a.id, 40) || rid(), n: txt(a.n, 300), done: false }
  const it = { id: txt(a.id, 40) || rid(), name: txt(a.name, 200), qty: txt(a.qty, 20), unit: txt(a.unit, 20), shop: txt(a.shop, 80) || 'Anywhere', purchased: false }
  if (txt(a.note, 300)) it.note = txt(a.note, 300)
  return it
}
function cleanSet(kind, s) {
  const out = {}
  if (kind === 'prep') {
    if ('done' in s) out.done = !!s.done
    if ('n' in s && txt(s.n, 300)) out.n = txt(s.n, 300)
    return out
  }
  if ('purchased' in s) out.purchased = !!s.purchased
  if ('name' in s && txt(s.name, 200)) out.name = txt(s.name, 200)
  if ('shop' in s) out.shop = txt(s.shop, 80) || 'Anywhere'
  if ('qty' in s) out.qty = txt(s.qty, 20)
  if ('unit' in s) out.unit = txt(s.unit, 20)
  return out
}
const NONE = []
/* One operation on one list's items. Returns the same array when nothing changes. */
export function applyItems(kind, items, op) {
  const list = items || NONE
  if (op.add && typeof op.add === 'object') {
    const it = cleanAdd(kind, op.add)
    if (!(kind === 'prep' ? it.n : it.name) || list.some((x) => String(x.id) === it.id)) return items
    return [...list, it]
  }
  const ref = txt(op.item, 40)
  if (!list.some((x) => String(x.id) === ref)) return items
  if (op.remove) return list.filter((x) => String(x.id) !== ref)
  if (op.set && typeof op.set === 'object') { const s = cleanSet(kind, op.set); return list.map((x) => (String(x.id) === ref ? { ...x, ...s } : x)) }
  return items
}

const byId = (a, b) => (a.id ?? 1e15) - (b.id ?? 1e15)

/* The day's lists (GET /next/day/:day): {day, jobs: [{id, list, prep_list}], day_lists}. */
export function applyToDay(data, ops) {
  if (!data || !Array.isArray(data.jobs)) return data
  let jobs = data.jobs
  let dayLists = data.day_lists || []
  let changed = false
  const setJob = (id, fn) => { jobs = jobs.map((j) => (j.id === id ? fn(j) : j)) }
  for (const op of ops) {
    if (op.kind === 'prep') {
      const j = jobs.find((x) => x.id === op.job)
      if (!j) continue
      const next = applyItems('prep', j.prep_list, op)
      if (next !== j.prep_list) { setJob(j.id, (x) => ({ ...x, prep_list: next })); changed = true }
      continue
    }
    const j = op.job != null ? jobs.find((x) => x.id === op.job) : op.list != null ? jobs.find((x) => x.list && x.list.id === op.list) : null
    if (j || op.job != null) {
      if (!j) continue
      const base = j.list || (op.add ? { id: null, booking_id: j.id, shop_date: '', items: [] } : null)
      if (!base) continue
      const next = applyItems('shop', base.items, op)
      if (next !== base.items) { setJob(j.id, (x) => ({ ...x, list: { ...base, items: next } })); changed = true }
      continue
    }
    let i = -1
    if (op.list != null) i = dayLists.findIndex((l) => l.id === op.list)
    else if (op.day && op.day === data.day) {
      i = dayLists.length ? 0 : -1          // the first one is the day's own list (the server picks it the same way)
      if (i < 0 && op.add) { dayLists = [{ id: null, booking_id: null, shop_date: data.day, items: [] }]; i = 0 }
    }
    if (i < 0) continue
    const next = applyItems('shop', dayLists[i].items, op)
    if (next !== dayLists[i].items) { dayLists = dayLists.map((l, k) => (k === i ? { ...l, items: next } : l)); changed = true }
  }
  return changed ? { ...data, jobs, day_lists: dayLists } : data
}

/* A Job page (GET /next/jobs/:id): {job: {id}, shopping, page: {prep}}. */
export function applyToJob(data, ops) {
  if (!data?.job) return data
  const jid = data.job.id
  let shopping = data.shopping
  let page = data.page || { prep: [], memo: '', ticks: [] }
  let changed = false
  for (const op of ops) {
    if (op.kind === 'prep') {
      if (op.job !== jid) continue
      const next = applyItems('prep', page.prep, op)
      if (next !== page.prep) { page = { ...page, prep: next }; changed = true }
      continue
    }
    if (!(op.job === jid || (op.list != null && shopping && shopping.id === op.list))) continue
    const base = shopping || (op.add && op.job === jid ? { id: null, booking_id: jid, shop_date: '', items: [] } : null)
    if (!base) continue
    const next = applyItems('shop', base.items, op)
    if (next !== base.items) { shopping = { ...base, items: next }; changed = true }
  }
  return changed ? { ...data, shopping, page } : data
}

/* The classic Shopping page's saved lists. A list this change makes appears there when the page next loads. */
function applyToLists(lists, ops, single = false) {
  let out = lists
  for (const op of ops) {
    if (op.kind === 'prep') continue
    let t = null
    if (op.list != null) t = out.find((l) => l.id === op.list)
    else if (!single && op.job != null) t = out.filter((l) => l.booking_id === op.job).sort(byId)[0]
    else if (!single && op.day) t = out.filter((l) => !l.booking_id && l.shop_date === op.day).sort(byId)[0]
    if (!t) continue
    const next = applyItems('shop', t.items, op)
    if (next !== t.items) out = out.map((l) => (l === t ? { ...l, items: next } : l))
  }
  return out
}

export function patchCachedLists(ops, skip) {
  return updateCached((path, data) => {
    if (path === skip || !data) return undefined
    if (/^\/next\/day\/\d{4}-\d{2}-\d{2}$/.test(path)) return applyToDay(data, ops)
    if (/^\/next\/jobs\/\d+$/.test(path)) return applyToJob(data, ops)
    if (path === '/shopping' && Array.isArray(data)) return applyToLists(data, ops)
    if (/^\/shopping\/\d+$/.test(path) && data.id != null) return applyToLists([data], ops, true)[0]
    return undefined
  }).catch(() => {})
}

/* What the server sent back, folded into the page. */
export function absorbDay(d, res) {
  if (!d) return d
  let jobs = d.jobs
  let dayLists = [...(d.day_lists || [])]
  for (const l of res.lists || []) {
    if (l.booking_id) {
      jobs = jobs.map((j) => (j.id === l.booking_id && (!j.list || j.list.id == null || j.list.id === l.id) ? { ...j, list: l } : j))
      continue
    }
    const i = dayLists.findIndex((x) => x.id === l.id)
    if (i >= 0) dayLists[i] = l
    else if (l.shop_date === d.day) {
      const p = dayLists.findIndex((x) => x.id == null)
      if (p >= 0) dayLists[p] = l
      else dayLists.push(l)
    }
  }
  for (const [jid, pg] of Object.entries(res.pages || {})) jobs = jobs.map((j) => (String(j.id) === jid ? { ...j, prep_list: pg.prep } : j))
  return { ...d, jobs, day_lists: dayLists.sort(byId) }
}
export function absorbJob(d, res) {
  if (!d?.job) return d
  const jid = d.job.id
  let { shopping, page } = d
  for (const l of res.lists || []) if (l.booking_id === jid && (!shopping || shopping.id == null || shopping.id === l.id)) shopping = l
  const pg = (res.pages || {})[String(jid)]
  if (pg) page = { ...(page || {}), prep: pg.prep }
  return { ...d, shopping, page }
}

/* Send changes: shown at once, saved on this device, sent one batch at a time (so two quick adds never make two lists). */
export function useListOps({ setData, apply, absorb, cacheKey, reload }) {
  const pending = useRef([])
  const chain = useRef(Promise.resolve())
  const key = useRef(cacheKey)
  key.current = cacheKey
  return useCallback((ops) => {
    const list = (ops || []).filter(Boolean)
    if (!list.length) return
    const batch = { ops: list }
    pending.current = [...pending.current, batch]
    const k = key.current
    setData((d) => { if (!d) return d; const n = apply(d, list); if (n !== d) cachePut(k, n); return n })
    patchCachedLists(list, k)
    chain.current = chain.current.then(async () => {
      try {
        const res = await api.post('/next/list-items', { ops: list })
        pending.current = pending.current.filter((b) => b !== batch)
        if (res && (res.lists || res.pages)) {
          setData((d) => { if (!d) return d; const n = pending.current.reduce((acc, b) => apply(acc, b.ops), absorb(d, res)); cachePut(k, n); return n })
        }
      } catch (e) {
        pending.current = pending.current.filter((b) => b !== batch)
        toastErr(e)
        if (reload) reload()
      }
    })
  }, [setData, apply, absorb, reload])
}

/* ───────────────────────── one line per thing ───────────────────────── */
/* sources: [{ref: {job}|{list}|{day}, who, items}] → shops in order, each with its lines; the same thing (same shop, same
   name) on several lists is one line with a copy per list. */
export function shopRows(sources) {
  const groups = []
  const byShop = new Map()
  for (const src of sources) {
    for (const it of src.items || []) {
      const k = norm(it.name)
      if (!k) continue
      const shop = shopOf(it)
      let g = byShop.get(shop.toLowerCase())
      if (!g) { g = { shop, rows: [], byKey: new Map() }; byShop.set(shop.toLowerCase(), g); groups.push(g) }
      let r = g.byKey.get(k)
      if (!r) { r = { key: `${shop.toLowerCase()}|${k}`, name: it.name, copies: [] }; g.byKey.set(k, r); g.rows.push(r) }
      r.copies.push({ ref: src.ref, who: src.who || '', it })
    }
  }
  groups.sort((a, b) => (a.shop === 'Anywhere') - (b.shop === 'Anywhere'))
  return groups.map(({ shop, rows }) => ({
    shop,
    rows: rows.map((r) => ({ ...r, done: r.copies.every((c) => c.it.purchased), some: r.copies.some((c) => c.it.purchased) })),
  }))
}
export function prepRows(sources) {
  const rows = []
  const byKey = new Map()
  for (const src of sources) {
    for (const it of src.items || []) {
      const k = norm(it.n)
      if (!k) continue
      let r = byKey.get(k)
      if (!r) { r = { key: k, n: it.n, copies: [] }; byKey.set(k, r); rows.push(r) }
      r.copies.push({ job: src.job, who: src.who || '', it })
    }
  }
  return rows.map((r) => ({ ...r, done: r.copies.every((c) => c.it.done), some: r.copies.some((c) => c.it.done) }))
}
export const countRows = (rows) => ({ total: rows.length, done: rows.filter((r) => r.done).length })

/* "3 kg" when every list has a number in the same unit, else "Rita 2 kg · Kofi 1 bag". */
export function qtyText(copies) {
  const qs = copies.map((c) => ({ q: String(c.it.qty || '').trim(), u: String(c.it.unit || '').trim(), who: c.who }))
  const withQ = qs.filter((x) => x.q || x.u)
  if (!withQ.length) return ''
  if (qs.length === 1) return [qs[0].q, qs[0].u].filter(Boolean).join(' ')
  const nums = qs.map((x) => (x.q === '' ? NaN : Number(x.q.replace(',', '.'))))
  if (nums.every((n) => Number.isFinite(n)) && qs.every((x) => x.u.toLowerCase() === qs[0].u.toLowerCase())) {
    const total = Math.round(nums.reduce((a, b) => a + b, 0) * 100) / 100
    return [String(total), qs[0].u].filter(Boolean).join(' ')
  }
  return withQ.map((x) => [x.who ? first(x.who) : '', x.q, x.u].filter(Boolean).join(' ')).join(' · ')
}
const whoOf = (copies) => joinNames(copies.map((c) => c.who))

/* ───────────────────────── typing with suggestions ───────────────────────── */
/* Type-ahead over [{n, s?, src}]: every typed word must appear, starts-with first. With `parse`, a quantity typed in front
   ("2kg rice") is kept aside and comes back with the pick. */
export function Suggest({ value, onChange, pool, onPick, placeholder, testid, inputRef, parse = false }) {
  const [hi, setHi] = useState(0)
  const pq = parse ? parseQty(value) : { qty: '', unit: '', rest: String(value || '').trim() }
  const q = norm(pq.rest)
  const words = q.split(' ').filter(Boolean)
  const list = !q ? [] : pool.filter((c) => { const n = norm(c.n); return words.every((w) => n.includes(w)) })
    .sort((a, b) => Number(norm(b.n).startsWith(q)) - Number(norm(a.n).startsWith(q))).slice(0, 6)
  useEffect(() => { setHi(0) }, [value])
  const pick = (c) => onPick({ ...c, qty: pq.qty, unit: pq.unit })
  return (
    <div className="relative">
      <NInput ref={inputRef} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} autoComplete="off" data-ac={testid}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setHi((h) => Math.min(h + 1, list.length - 1)) }
          if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => Math.max(h - 1, 0)) }
          if (e.key === 'Enter') { e.preventDefault(); if (list[hi]) pick(list[hi]); else if (pq.rest) pick({ n: pq.rest }) }
          if (e.key === 'Escape') onChange('')
        }} />
      {list.length ? (
        <div className="mt-1.5 overflow-hidden rounded-xl border border-line bg-card" data-suggestions={testid}>
          {list.map((c, i) => (
            <button key={`${c.n}-${i}`} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => pick(c)}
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

/* "Put new items in…": the shop for what you add next. */
function ShopPicker({ open, onClose, value, options, onPick }) {
  const [text, setText] = useState('')
  const pick = (v) => { onPick(v); setText(''); onClose() }
  return (
    <Sheet open={open} onClose={onClose} title="Put new items in…" sub="The shop for what you add next. “Usual shop” puts each thing where you bought it before.">
      <Box list className="mt-2" data-shop-picker>
        {[['', 'Usual shop'], ...options.map((s) => [s, s]), ['Anywhere', 'Anywhere']].map(([v, label]) => (
          <ItemLink key={label} chevron={false} onClick={() => pick(v)} data-pick-shop={label}>
            <span className="min-w-0 flex-1">{label}</span>
            {value === v ? <Icon name="check" size={17} className="shrink-0 text-copper" /> : null}
          </ItemLink>
        ))}
      </Box>
      <Lab>A new shop</Lab>
      <div className="flex gap-2">
        <NInput value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. Costco" data-new-pick-shop
          onKeyDown={(e) => { if (e.key === 'Enter' && text.trim()) pick(text.trim()) }} />
        <Btn onClick={() => text.trim() && pick(text.trim())}>Use</Btn>
      </div>
    </Sheet>
  )
}

/* Change one line: its name, how much (for each list it's on), and its shop. */
function ItemSheet({ row, shops, onClose, run }) {
  const single = row.copies.length === 1
  const [name, setName] = useState(row.name)
  const [shop, setShop] = useState(shopOf(row.copies[0].it))
  const [qty, setQty] = useState(() => row.copies.map((c) => ({ q: c.it.qty || '', u: c.it.unit || '' })))
  const [adding, setAdding] = useState(false)
  const [newShop, setNewShop] = useState('')
  const options = uniq([...shops, shop, 'Anywhere'])
  const setQ = (i, k, v) => setQty((cur) => cur.map((x, j) => (j === i ? { ...x, [k]: v } : x)))
  const takeNew = () => { const v = newShop.trim(); if (v) { setShop(v); setAdding(false); setNewShop('') } }
  const save = () => {
    run(row.copies.map((c, i) => ({ kind: 'shop', ...c.ref, item: c.it.id, set: { name: name.trim() || row.name, shop, qty: qty[i].q.trim(), unit: qty[i].u.trim() } })))
    onClose()
  }
  const remove = (c) => { run([{ kind: 'shop', ...c.ref, item: c.it.id, remove: true }]); onClose() }
  return (
    <Sheet open onClose={onClose} title={row.name} sub={single ? '' : `On the lists for ${whoOf(row.copies) || 'the day'}.`}>
      <div data-item-sheet>
        <Lab>Name</Lab>
        <NInput value={name} onChange={(e) => setName(e.target.value)} data-edit-name />
        <Lab>{single ? 'How much' : 'How much, for each'}</Lab>
        {row.copies.map((c, i) => (
          <div key={`${c.it.id}-${i}`} className="mb-2 flex items-center gap-2">
            {!single ? <span className="w-[72px] shrink-0 truncate text-sm text-fg/70">{c.who ? first(c.who) : 'The day'}</span> : null}
            <div className="w-[76px] shrink-0">
              <NInput value={qty[i].q} onChange={(e) => setQ(i, 'q', e.target.value)} placeholder="2" inputMode="decimal" aria-label="How much" data-edit-qty={i} />
            </div>
            <div className="min-w-0 flex-1">
              <NInput value={qty[i].u} onChange={(e) => setQ(i, 'u', e.target.value)} placeholder="kg, bags, tins" aria-label="Unit" data-edit-unit={i} />
            </div>
            {!single ? (
              <button type="button" aria-label={`Take it off ${c.who ? first(c.who) + '’s' : 'the day’s'} list`} onClick={() => remove(c)}
                className="grid h-9 w-9 shrink-0 place-items-center text-fg/40 hover:text-red-500"><Icon name="x" size={16} /></button>
            ) : null}
          </div>
        ))}
        <Lab>Shop</Lab>
        <div className="flex flex-wrap gap-1.5" data-edit-shops>
          {options.map((s) => <Chip key={s} on={sameShop(s, shop)} onClick={() => setShop(s)} data-shop-choice={s}>{s}</Chip>)}
          {!adding ? <Chip gold icon="plus" onClick={() => setAdding(true)} data-add-shop>New shop</Chip> : null}
        </div>
        {adding ? (
          <div className="mt-2 flex gap-2">
            <NInput autoFocus value={newShop} onChange={(e) => setNewShop(e.target.value)} placeholder="Shop name" data-new-shop
              onKeyDown={(e) => { if (e.key === 'Enter') takeNew() }} />
            <Btn onClick={takeNew}>Use</Btn>
          </div>
        ) : null}
        <Btn variant="gold" wide className="mt-4" onClick={save} data-save-item>Save</Btn>
        {single ? <Btn variant="danger" wide className="mt-1" onClick={() => remove(row.copies[0])} data-remove-item>Take it off the list</Btn> : null}
      </div>
    </Sheet>
  )
}

const forLine = (r) => {
  const who = whoOf(r.copies)
  if (!who) return ''
  const n = r.copies.length
  const got = r.copies.filter((c) => c.it.purchased ?? c.it.done).length
  return `for ${who}${n > 1 && got && got < n ? ` · ${got} of ${n} done` : ''}`
}

/* A shopping list: type to add (with the shop you choose), tap a line to change it, tick it off. `targets` say whose list a
   new item goes on ([{label, refs: [ref], everyone?}], the first is the default); `tags` shows who each line is for. */
export function ShopList({ sources, run, pool = [], shops = [], targets, tags = false, empty, routeOn = false, onRoute }) {
  const [text, setText] = useState('')
  const [pin, setPin] = useState('')
  const [ti, setTi] = useState(0)
  const [picker, setPicker] = useState(false)
  const [edit, setEdit] = useState(null)
  const inputRef = useRef(null)
  const groups = useMemo(() => shopRows(sources), [sources])
  const all = useMemo(() => sources.flatMap((s) => s.items || []), [sources])
  const target = targets[Math.min(ti, targets.length - 1)]
  const options = useMemo(() => uniq([...shops, ...groups.map((g) => g.shop)]).filter((s) => s !== 'Anywhere'), [shops, groups])

  const guess = (name) => {
    const k = norm(name)
    const hit = pool.find((x) => norm(x.n) === k && x.s) || pool.find((x) => x.s && k && (norm(x.n).includes(k) || k.includes(norm(x.n))))
    return hit?.s || ''
  }
  const add = (c) => {
    if (!c?.n) return
    const ref = target.refs[0]
    const mine = target.everyone ? sources : sources.filter((s) => (ref.job != null && s.ref.job === ref.job) || (ref.list != null && s.ref.list === ref.list))
    if (mine.some((s) => (s.items || []).some((x) => norm(x.name) === norm(c.n)))) { toast('Already on the list'); setText(''); return }
    run([{ kind: 'shop', ...ref, add: { id: rid(), name: c.n, qty: c.qty || '', unit: c.unit || '', shop: pin || c.s || guess(c.n) || 'Anywhere' } }])
    setText('')
  }
  const tick = (r) => {
    const on = !r.done
    run(r.copies.filter((c) => !!c.it.purchased !== on).map((c) => ({ kind: 'shop', ...c.ref, item: c.it.id, set: { purchased: on } })))
  }
  const chips = pool.filter((x) => x.src !== 'Price book' && !all.some((it) => norm(it.name) === norm(x.n))).slice(0, 8)
  const routeShops = uniq(all.filter((x) => !x.purchased).map(shopOf)).filter((s) => s !== 'Anywhere')

  return (
    <div data-shop-list>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <Suggest value={text} onChange={setText} pool={pool} onPick={add} inputRef={inputRef} parse placeholder="Add an item" testid="shop" />
        </div>
        <button type="button" onClick={() => setPicker(true)} data-shop-pill
          className={'flex min-h-[48px] max-w-[42%] shrink-0 items-center gap-1.5 rounded-xl border px-3 text-sm ' + (pin ? 'border-copper/60 bg-copper/10 text-copper' : 'border-line bg-card text-fg/70')}>
          <Icon name="cart" size={15} className="shrink-0" />
          <span className="truncate">{pin || 'Usual shop'}</span>
          <Icon name="chevronDown" size={14} className="shrink-0 opacity-60" />
        </button>
      </div>
      {targets.length > 1 ? (
        <label className="mt-2 flex items-center gap-2 text-sm text-fg/60">
          <span>For</span>
          <select value={ti} onChange={(e) => setTi(Number(e.target.value))} data-for-select="shop"
            className="min-h-[36px] max-w-full rounded-full border border-line bg-card px-3 text-sm text-fg focus:border-copper focus:outline-none">
            {targets.map((t, i) => <option key={i} value={i}>{t.label}</option>)}
          </select>
        </label>
      ) : null}
      {['From your recipes', 'Bought before'].map((label) => {
        const cs = chips.filter((c) => (c.src.startsWith('From your') ? 'From your recipes' : c.src) === label)
        return cs.length ? (
          <div key={label}>
            <T3 className="mb-1.5 mt-2.5">{label}, tap to add</T3>
            <div className="flex flex-wrap gap-1.5">{cs.map((c) => <Chip key={c.n} gold icon="plus" onClick={() => add(c)} data-shop-chip>{c.n}</Chip>)}</div>
          </div>
        ) : null
      })}
      <div className="mt-1.5">
        {groups.length ? groups.map((g) => (
          <div key={g.shop} data-shop-group={g.shop}>
            <div className="mb-0.5 mt-3 flex items-center gap-2">
              <span className="text-[13px] font-medium text-copper">{g.shop}</span>
              <button type="button" onClick={() => { setPin(g.shop === 'Anywhere' ? 'Anywhere' : g.shop); inputRef.current?.focus() }}
                aria-label={`Add to ${g.shop}`} data-add-to={g.shop}
                className="ml-auto inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs text-fg/45 hover:text-copper">
                <Icon name="plus" size={12} /> Add
              </button>
            </div>
            {g.rows.map((r) => {
              const q = qtyText(r.copies)
              const who = tags ? forLine(r) : ''
              return (
                <Item key={r.key} done={r.done} data-item="shop" data-row={r.name}>
                  <Tick on={r.done} onClick={() => tick(r)} label={r.name} />
                  <button type="button" onClick={() => setEdit(r)} className="min-w-0 flex-1 text-left" data-open-item={r.name}>
                    <span className={r.done ? 'line-through' : ''}>{r.name}</span>
                    {q ? <span className="text-fg/45"> · {q}</span> : null}
                    {who ? <span className="block text-[13px] text-fg/45" data-for-line>{who}</span> : null}
                  </button>
                  {r.copies.length === 1 ? (
                    <button type="button" aria-label="Remove" onClick={() => run([{ kind: 'shop', ...r.copies[0].ref, item: r.copies[0].it.id, remove: true }])}
                      className="grid h-8 w-8 place-items-center text-fg/40"><Icon name="x" size={16} /></button>
                  ) : null}
                </Item>
              )
            })}
          </div>
        )) : <Empty>{empty || 'Nothing yet. Type above or tap a suggestion.'}</Empty>}
      </div>
      {routeOn && routeShops.length ? (
        <Btn wide className="mt-2.5" icon="map" onClick={onRoute} data-plan-route>Plan my route · {routeShops.length} shop{routeShops.length > 1 ? 's' : ''}</Btn>
      ) : null}
      <ShopPicker open={picker} onClose={() => setPicker(false)} value={pin} options={options} onPick={(v) => { setPin(v); setTimeout(() => inputRef.current?.focus(), 50) }} />
      {edit ? <ItemSheet row={edit} shops={options} run={run} onClose={() => setEdit(null)} /> : null}
    </div>
  )
}

/* Change a prep task (on every list it's on), or take it off one. */
function PrepSheet({ row, onClose, run }) {
  const [n, setN] = useState(row.n)
  const single = row.copies.length === 1
  const save = () => { const v = n.trim(); if (v) run(row.copies.map((c) => ({ kind: 'prep', job: c.job, item: c.it.id, set: { n: v } }))); onClose() }
  const remove = (c) => { run([{ kind: 'prep', job: c.job, item: c.it.id, remove: true }]); onClose() }
  return (
    <Sheet open onClose={onClose} title="Prep task" sub={single ? '' : `On the lists for ${whoOf(row.copies)}.`}>
      <div data-prep-sheet>
        <NInput autoFocus value={n} onChange={(e) => setN(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') save() }} data-edit-prep />
        {!single ? (
          <Box list className="mt-3">
            {row.copies.map((c, i) => (
              <Item key={`${c.job}-${i}`}>
                <span className="min-w-0 flex-1 text-sm">{c.who || 'This job'}{c.it.done ? ' · done' : ''}</span>
                <button type="button" aria-label={`Take it off ${first(c.who)}’s list`} onClick={() => remove(c)} className="grid h-8 w-8 place-items-center text-fg/40"><Icon name="x" size={16} /></button>
              </Item>
            ))}
          </Box>
        ) : null}
        <Btn variant="gold" wide className="mt-4" onClick={save} data-save-prep>Save</Btn>
        {single ? <Btn variant="danger" wide className="mt-1" onClick={() => remove(row.copies[0])}>Take it off the list</Btn> : null}
      </div>
    </Sheet>
  )
}

/* A prep list: type to add (for one job, or for everyone that day), tick it off, tap to change it. */
export function PrepList({ sources, run, pool = [], targets, tags = false, empty }) {
  const [text, setText] = useState('')
  const [ti, setTi] = useState(0)
  const [edit, setEdit] = useState(null)
  const rows = useMemo(() => prepRows(sources), [sources])
  const target = targets[Math.min(ti, targets.length - 1)]
  const add = (c) => {
    if (!c?.n) return
    const id = rid()
    const ops = target.refs.filter((ref) => !(sources.find((s) => s.job === ref.job)?.items || []).some((x) => norm(x.n) === norm(c.n)))
      .map((ref) => ({ kind: 'prep', job: ref.job, add: { id, n: c.n } }))
    if (!ops.length) { toast('Already on the list'); setText(''); return }
    run(ops)
    setText('')
  }
  const tick = (r) => { const on = !r.done; run(r.copies.filter((c) => !!c.it.done !== on).map((c) => ({ kind: 'prep', job: c.job, item: c.it.id, set: { done: on } }))) }
  const chips = pool.filter((x) => !rows.some((r) => norm(r.n) === norm(x.n))).slice(0, 8)
  const labels = uniq(chips.map((c) => c.src))
  return (
    <div data-prep-list>
      <Suggest value={text} onChange={setText} pool={pool} onPick={add} placeholder="Add a prep task: start typing" testid="prep" />
      {targets.length > 1 ? (
        <label className="mt-2 flex items-center gap-2 text-sm text-fg/60">
          <span>For</span>
          <select value={ti} onChange={(e) => setTi(Number(e.target.value))} data-for-select="prep"
            className="min-h-[36px] max-w-full rounded-full border border-line bg-card px-3 text-sm text-fg focus:border-copper focus:outline-none">
            {targets.map((t, i) => <option key={i} value={i}>{t.label}</option>)}
          </select>
        </label>
      ) : null}
      {labels.map((label) => (
        <div key={label}>
          <T3 className="mb-1.5 mt-2.5">{label}, tap to add</T3>
          <div className="flex flex-wrap gap-1.5">{chips.filter((c) => c.src === label).map((c) => <Chip key={c.n} gold icon="plus" onClick={() => add(c)} data-prep-chip>{c.n}</Chip>)}</div>
        </div>
      ))}
      <div className="mt-1.5">
        {rows.length ? rows.map((r) => {
          const who = tags ? forLine(r) : ''
          return (
            <Item key={r.key} done={r.done} data-item="prep" data-row={r.n}>
              <Tick on={r.done} onClick={() => tick(r)} label={r.n} />
              <button type="button" onClick={() => setEdit(r)} className="min-w-0 flex-1 text-left" data-open-prep={r.n}>
                <span className={r.done ? 'line-through' : ''}>{r.n}</span>
                {who ? <span className="block text-[13px] text-fg/45" data-for-line>{who}</span> : null}
              </button>
              {r.copies.length === 1 ? (
                <button type="button" aria-label="Remove" onClick={() => run([{ kind: 'prep', job: r.copies[0].job, item: r.copies[0].it.id, remove: true }])}
                  className="grid h-8 w-8 place-items-center text-fg/40"><Icon name="x" size={16} /></button>
              ) : null}
            </Item>
          )
        }) : <Empty>{empty || 'Nothing yet. Type above or tap a suggestion.'}</Empty>}
      </div>
      {edit ? <PrepSheet row={edit} run={run} onClose={() => setEdit(null)} /> : null}
    </div>
  )
}

/* The shops still to visit, in list order, opened in Google Maps with the addresses from Supplier prices. */
export function RouteSheet({ open, onClose, items, suppliers, label }) {
  const left = items.filter((x) => !x.purchased)
  const shops = uniq(left.map(shopOf)).filter((s) => s !== 'Anywhere')
  const addr = (s) => { const m = suppliers.find((x) => sameShop(x.name, s)); return m?.address || s }
  const places = shops.map(addr)
  const url = places.length ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(places[places.length - 1])}${places.length > 1 ? `&waypoints=${encodeURIComponent(places.slice(0, -1).join('|'))}` : ''}&travelmode=driving` : ''
  return (
    <Sheet open={open} onClose={onClose} title="Your shop route" sub={`The shops still on ${label}, in list order, starting from where you are.`}>
      <Box list className="mt-2">
        {shops.map((s, i) => (
          <Item key={s}>
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-copper text-sm text-copper">{i + 1}</span>
            <div className="min-w-0 flex-1">
              <div className="font-medium">{s}</div>
              <T3>{addr(s) !== s ? addr(s) : 'Add its address under Supplier prices to route straight there'}</T3>
            </div>
            <T3>{uniq(left.filter((x) => sameShop(shopOf(x), s)).map((x) => norm(x.name))).length} to buy</T3>
          </Item>
        ))}
      </Box>
      {url ? <a href={url} target="_blank" rel="noreferrer" className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-copper bg-copper px-4 font-medium text-ink" data-maps><Icon name="map" size={17} /> Open in Google Maps</a> : <Empty>Give the items a shop and they’ll appear here.</Empty>}
    </Sheet>
  )
}
