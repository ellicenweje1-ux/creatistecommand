import { useEffect, useMemo, useState } from 'react'
import { api } from './api'
import { chargeToLine } from './charges'
import { cls, fmtMoney } from './format'

/* Type-ahead for invoice lines: start typing and Command suggests what you've charged for before (at the price you last
   charged), your menus' dishes (each size its own line), your packages and your saved charges. Typing "s jerk" or
   "l jerk" picks the small or the large size of a sized dish. Tap a suggestion, or press Enter for the highlighted one. */

export const norm = (s) => String(s || '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9£$€.\s]/g, ' ').replace(/\s+/g, ' ').trim()

/* Every line ever invoiced, newest first: one entry per wording, with the last price and how often it was used. */
function pastLines(invoices) {
  const seen = new Map()
  const sorted = [...(invoices || [])].sort((a, b) =>
    String(b.issue_date || '').localeCompare(String(a.issue_date || '')) || (Number(b.id) || 0) - (Number(a.id) || 0))
  for (const inv of sorted) {
    if (inv.status === 'void') continue
    for (const it of inv.items || []) {
      if (it.section || it.deposit_credit || it.receipt_url) continue
      const label = String(it.description || '').trim()
      const price = Number(it.unit_price) || 0
      if (!label || price <= 0) continue
      const key = norm(label)
      const hit = seen.get(key)
      if (hit) hit.count += 1
      else seen.set(key, { label, price, count: 1, course: it.course || '', name: it.name || '', group: 'Used before', source: 'past' })
    }
  }
  return [...seen.values()]
}

/* Everything that can be suggested, best source first; one entry per wording (the first wins). */
export function buildPool({ past = [], menuItems = [], charges = [], services = [] }) {
  const all = [
    ...menuItems.map((m) => ({
      label: m.label, price: m.price, course: m.course || '', name: m.name || '', group: m.group || 'Menu',
      source: m.group === 'This booking’s menu' ? 'booking' : 'menu', sizeIdx: m.sizeIdx, sizeCount: m.sizeCount,
    })),
    ...past,
    ...services.flatMap((s) => (s.packages || []).filter((p) => Number(p.price) > 0)
      .map((p) => ({ label: `${p.name} (${s.name})`, price: Number(p.price), group: 'Package', source: 'package' }))),
    ...charges.map((c) => { const line = chargeToLine(c); return { label: line.description, price: line.unit_price, group: 'Your charge', source: 'charge' } }),
  ]
  const seen = new Set()
  const pool = []
  for (const e of all) {
    const key = norm(e.label)
    if (!key || seen.has(key)) continue
    seen.add(key)
    pool.push({ ...e, key })
  }
  return pool
}

const RANK = { booking: 0, past: 1, menu: 2, package: 3, charge: 4 }
// true / false when an entry has a size; null when it has none.
function fitsSize(e, letter) {
  if (e.sizeCount > 1 && e.sizeIdx != null) return letter === 's' ? e.sizeIdx === 0 : e.sizeIdx === e.sizeCount - 1
  if (/\b(32oz|small)\b/.test(e.key)) return letter === 's'
  if (/\b(58oz|large)\b/.test(e.key)) return letter === 'l'
  return null
}
function score(e, q) {
  const words = q.split(' ')
  if (!words.every((w) => e.key.includes(w))) return -1
  if (e.key.startsWith(q)) return 0
  if (e.key.split(' ').some((kw) => kw.startsWith(words[0]))) return 1
  return 2
}

export function suggest(pool, text, limit = 8) {
  const q = norm(text)
  if (q.length < 2) return []
  const size = /^(s|l) (.+)$/.exec(q)
  const hits = []
  for (const e of pool) {
    if (size) {
      const s2 = score(e, size[2])
      if (s2 >= 0) {
        const fit = fitsSize(e, size[1])
        if (fit === true) hits.push({ e, s: s2 - 10 })
        else if (fit === null) hits.push({ e, s: s2 })
        continue
      }
    }
    const s = score(e, q)
    if (s >= 0) hits.push({ e, s })
  }
  hits.sort((a, b) => a.s - b.s || (RANK[a.e.source] ?? 9) - (RANK[b.e.source] ?? 9) || (b.e.count || 0) - (a.e.count || 0) || a.e.label.localeCompare(b.e.label))
  return hits.slice(0, limit).map((h) => h.e)
}

/* The pool for one invoice editor: past lines are read once when it opens. */
export function useLineSuggestions({ open, menuItems, charges, services }) {
  const [past, setPast] = useState([])
  useEffect(() => {
    if (!open) return
    api.get('/invoices').then((rows) => setPast(pastLines(rows))).catch(() => setPast([]))
  }, [open])
  return useMemo(() => buildPool({ past, menuItems, charges, services }), [past, menuItems, charges, services])
}

/* The description box of one line, with its suggestions underneath. Its parent must be `relative`. */
export function LineAhead({ value, onChange, onPick, onEnter, onBlur, pool, currency = 'GBP', placeholder = 'Description', className = '', ...props }) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const hits = useMemo(() => (open ? suggest(pool, value) : []), [open, pool, value])
  const show = open && hits.length > 0 && !(hits.length === 1 && hits[0].key === norm(value))
  useEffect(() => { setActive(0) }, [value])
  const pick = (h) => { onPick(h); setOpen(false) }
  const onKeyDown = (e) => {
    if (show && e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, hits.length - 1)) }
    else if (show && e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)) }
    else if (e.key === 'Enter') { e.preventDefault(); if (show) pick(hits[active]); else { setOpen(false); onEnter?.() } }
    else if (e.key === 'Escape' && show) { e.stopPropagation(); setOpen(false) }
  }
  return (
    <>
      <input {...props} value={value ?? ''} placeholder={placeholder} autoComplete="off" role="combobox" aria-expanded={show} aria-autocomplete="list"
        className={cls('input', className)}
        onChange={(e) => { onChange(e.target.value); setOpen(true) }}
        onFocus={() => setOpen(true)}
        onBlur={() => { setTimeout(() => setOpen(false), 120); onBlur?.() }}
        onKeyDown={onKeyDown} />
      {show ? (
        <div role="listbox" className="absolute left-0 right-0 top-full z-30 mt-1 max-h-72 min-w-[16rem] overflow-y-auto rounded-lg border border-line bg-card py-1 shadow-pop" data-line-suggestions>
          {hits.map((h, i) => (
            <button key={h.key} type="button" role="option" aria-selected={i === active} data-suggestion={h.source}
              onMouseDown={(e) => e.preventDefault()} onClick={() => pick(h)}
              className={cls('flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm', i === active ? 'bg-copper/15' : 'hover:bg-fg/5')}>
              <span className="min-w-0">
                <span className="block truncate font-medium">{h.label}</span>
                <span className="block text-[11px] text-fg/50">{h.group}{h.count > 1 ? ` · ${h.count} times` : ''}</span>
              </span>
              {h.price ? <span className="shrink-0 font-medium">{fmtMoney(h.price, currency)}</span> : null}
            </button>
          ))}
        </div>
      ) : null}
    </>
  )
}
