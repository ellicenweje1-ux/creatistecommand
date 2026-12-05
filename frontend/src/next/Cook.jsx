/* The cook day: the morning's running order and each client's pack list, written from that day's batch invoices. Tick as
   you go, tap a line to change it, add your own lines or a new time ("10.30"). It remembers what you did on this device and
   on the server. */
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '../api'
import { Icon, Spinner, toastErr } from '../ui'
import { Box, Btn, Empty, H1, Item, Lede, NInput, Sec, T1, T3, Tag, Tick, dayLong, first, timeShort } from './kit'
import { containers, packList, runningOrder } from './cookplan'

const TIME_RE = /^(\d{1,2})(?:[.:](\d{2}))?\s*(am|pm)?$/i
const newKey = () => `x${Math.random().toString(36).slice(2, 9)}`

export function CookPanel({ day, compact = false, onLoaded }) {
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [st, setSt] = useState({ done: {}, edits: {}, extra: [], packed: {} })
  const [editing, setEditing] = useState(null)
  const [editText, setEditText] = useState('')
  const [add, setAdd] = useState('')
  const timer = useRef(null)

  useEffect(() => {
    let live = true
    api.get(`/next/cook/${day}`).then((d) => {
      if (!live) return
      setData(d)
      setSt({ done: {}, edits: {}, extra: [], packed: {}, ...(d.state || {}) })
      onLoaded && onLoaded(d)
    }).catch(toastErr)
    return () => { live = false }
  }, [day]) // eslint-disable-line react-hooks/exhaustive-deps

  const save = useCallback((next) => {
    setSt(next)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => { api.put(`/next/cook/${day}`, { state: next }).catch(toastErr) }, 350)
  }, [day])
  useEffect(() => () => clearTimeout(timer.current), [])

  if (!data) return compact ? null : <div className="flex justify-center py-16"><Spinner /></div>
  if (!data.jobs.length) return compact ? null : <Empty>No batch orders to cook on this day.</Empty>

  const all = runningOrder(data.jobs).concat(st.extra || [])
  const steps = all.filter((x) => !x.time)
  const doneN = steps.filter((x) => st.done[x.key]).length
  const flip = (k, key) => save({ ...st, [k]: { ...st[k], [key]: !st[k][key] } })
  const startEdit = (x) => { setEditing(x.key); setEditText(st.edits[x.key] || x.text) }
  const saveEdit = (x) => {
    const v = editText.trim()
    if (v) {
      const own = (st.extra || []).find((e) => e.key === x.key)
      save(own ? { ...st, extra: st.extra.map((e) => (e.key === x.key ? { ...e, text: v } : e)) } : { ...st, edits: { ...st.edits, [x.key]: v } })
    }
    setEditing(null)
  }
  const addLine = () => {
    const t = add.trim()
    if (!t) return
    const tm = t.match(TIME_RE)
    const item = tm ? { key: newKey(), time: `${tm[1]}:${tm[2] || '00'}${tm[3] ? tm[3].toLowerCase() : ''}` } : { key: newKey(), text: t }
    save({ ...st, extra: [...(st.extra || []), item] })
    setAdd('')
  }
  const remove = (key) => save({ ...st, extra: (st.extra || []).filter((e) => e.key !== key) })
  const names = data.jobs.map((j) => first(j.who))

  return (
    <div data-cook-panel={day}>
      <Box gold>
        <div className="flex items-center gap-3">
          <Icon name="knife" className="shrink-0 text-copper" />
          <div className="min-w-0 flex-1">
            <T1>Cook day · {names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0]}</T1>
            <T3>{containers(data.jobs)} containers · written from their invoices, change anything</T3>
          </div>
          {compact ? <Btn size="sm" onClick={() => navigate(`/app/cook/${day}`)}>Open</Btn> : null}
        </div>
      </Box>
      <Sec>Running order <span className="text-[13px] text-fg/45">{doneN} of {steps.length} done</span></Sec>
      <Box list data-running-order>
        {all.map((x) => {
          const own = String(x.key).startsWith('x')
          const rm = own ? <button type="button" aria-label="Remove" onClick={() => remove(x.key)} className="grid h-8 w-8 place-items-center text-fg/40"><Icon name="x" size={16} /></button> : null
          if (x.time) {
            return (
              <div key={x.key} className="flex items-center justify-between border-b border-line pb-1 pt-3.5 font-display text-base font-semibold text-copper" data-cook-time>
                <span>{x.time}</span>{rm}
              </div>
            )
          }
          if (editing === x.key) {
            return (
              <Item key={x.key}>
                <NInput autoFocus value={editText} onChange={(e) => setEditText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') saveEdit(x); if (e.key === 'Escape') setEditing(null) }} />
                <Btn size="sm" variant="gold" onClick={() => saveEdit(x)}>Save</Btn>
              </Item>
            )
          }
          return (
            <Item key={x.key} done={!!st.done[x.key]} data-cook-line={x.key}>
              <Tick on={!!st.done[x.key]} onClick={() => flip('done', x.key)} label={st.edits[x.key] || x.text} />
              <button type="button" onClick={() => startEdit(x)} className={'min-w-0 flex-1 text-left ' + (st.done[x.key] ? 'line-through' : '')}>{st.edits[x.key] || x.text}</button>
              {rm}
            </Item>
          )
        })}
        <div className="pb-3 pt-2.5">
          <NInput value={add} onChange={(e) => setAdd(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') addLine() }}
            placeholder="Add a line, or type 10.30 for a new time" data-cook-add />
        </div>
      </Box>
      <Sec>Pack lists</Sec>
      {data.jobs.map((j) => {
        const items = packList(j)
        const packed = items.filter((x) => st.packed[x.key]).length
        return (
          <Box key={j.id} data-pack-list={j.id}>
            <div className="flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <T1>{j.who} {j.pay !== 'paid' ? <Tag tone="wait" className="ml-1 align-middle">not paid yet</Tag> : null}</T1>
                <T3>{j.day_label || 'Deliver'} {dayLong(j.date) === dayLong(day) ? '' : dayLong(j.date)}{j.time ? ` ${timeShort(j.time)}` : ''} · {packed} of {items.length} packed</T3>
              </div>
              <Btn size="sm" onClick={() => navigate(`/app/job/${j.id}`)}>Job</Btn>
            </div>
            {items.map((x) => (
              <Item key={x.key} done={!!st.packed[x.key]}>
                <Tick on={!!st.packed[x.key]} onClick={() => flip('packed', x.key)} label={x.text} />
                <span className={'min-w-0 flex-1 ' + (st.packed[x.key] ? 'line-through' : '')}>{x.text}</span>
              </Item>
            ))}
          </Box>
        )
      })}
    </div>
  )
}

export default function CookDayPage() {
  const { day } = useParams()
  return (
    <div>
      <H1>Cook day</H1>
      <Lede>{dayLong(day)}</Lede>
      <CookPanel day={day} />
    </div>
  )
}
