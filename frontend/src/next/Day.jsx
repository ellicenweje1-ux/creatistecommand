/* One day's lists: everything to buy and to prep on that day, for every job whose shop or prep day it is, as one shopping
   list and one prep list. The same thing for two jobs is one line (tick it once, it's ticked for both); each job keeps its
   own list underneath, on its Job page. Made for the shop floor: it answers at once and keeps working with no signal. */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '../api'
import { useAssistantChanged } from '../assistant'
import { useAuth } from '../auth'
import { cachePut } from '../offline'
import { Icon, Spinner, toast, toastErr } from '../ui'
import { Box, Btn, Chip, Empty, Lede, Note, Sec, T1, T3, TapBox, dayLong, first, plus, todayIso } from './kit'
import { PrepList, RouteSheet, ShopList, absorbDay, applyToDay, countRows, joinNames, prepRows, shopRows, useListOps } from './lists'
import { toolOn } from './modules'

export default function NextDay() {
  const { day } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [d, setD] = useState(null)
  const [sug, setSug] = useState({ shop: [], prep: [], shops: [] })
  const [suppliers, setSuppliers] = useState([])
  const [route, setRoute] = useState(false)
  const [busy, setBusy] = useState(false)

  const load = useCallback(() => {
    api.get(`/next/day/${day}`).then(setD).catch(toastErr)
    api.get(`/next/day/${day}/suggest`).then(setSug).catch(() => {})
  }, [day])
  useEffect(() => { setD(null); load() }, [load])
  useEffect(() => { if (toolOn(user, 'route')) api.get('/suppliers').then(setSuppliers).catch(() => {}) }, [user])
  useAssistantChanged(load)
  const run = useListOps({ setData: setD, apply: applyToDay, absorb: absorbDay, cacheKey: `/next/day/${day}`, reload: load })

  const jobs = useMemo(() => d?.jobs || [], [d])
  const shopJobs = useMemo(() => jobs.filter((j) => j.shop), [jobs])
  const prepJobs = useMemo(() => jobs.filter((j) => j.prep), [jobs])
  const sources = useMemo(() => [
    ...shopJobs.map((j) => ({ ref: { job: j.id }, who: j.who, items: j.list?.items || [] })),
    ...(d?.day_lists || []).map((l) => ({ ref: l.id != null ? { list: l.id } : { day }, who: '', items: l.items || [] })),
  ], [shopJobs, d, day])
  const prepSources = useMemo(() => prepJobs.map((j) => ({ job: j.id, who: j.who, items: j.prep_list || [] })), [prepJobs])
  const shopTargets = useMemo(() => [{ label: 'Everyone', refs: [{ day }], everyone: true }, ...shopJobs.map((j) => ({ label: j.who, refs: [{ job: j.id }] }))], [shopJobs, day])
  const prepTargets = useMemo(() => [
    ...(prepJobs.length > 1 ? [{ label: 'Everyone', refs: prepJobs.map((j) => ({ job: j.id })), everyone: true }] : []),
    ...prepJobs.map((j) => ({ label: j.who, refs: [{ job: j.id }] })),
  ], [prepJobs])

  const go = (n) => navigate(`/app/day/${plus(day, n)}`, { replace: true })
  if (!d) return <div className="flex justify-center py-16"><Spinner /></div>

  const shopping = toolOn(user, 'shopping')
  const prepping = toolOn(user, 'prep')
  const shopCount = countRows(shopRows(sources).flatMap((g) => g.rows))
  const prepCount = countRows(prepRows(prepSources))
  const stepsOf = (list, kinds) => list.flatMap((j) => j.steps.filter((s) => kinds.includes(s.kind)).map((s) => ({ job: j, s })))
  const openShop = stepsOf(shopJobs, ['shop']).filter((x) => !x.s.ticked)
  // The prep list's days: prep days and days of your own like "Cook" (a batch job's cook is on its cook day instead).
  const openPrep = stepsOf(prepJobs, ['prep', 'custom']).filter((x) => !x.s.ticked)
  const prepWhat = [...new Set(openPrep.map((x) => x.s.label))].join(' & ') || 'Prep'
  const today = todayIso()

  // Tick the shop (or prep) day off for every job on it, in one go.
  const markDone = async (list, what) => {
    setBusy(true)
    try {
      for (const x of list) await api.post(`/next/jobs/${x.job.id}/tick`, { tick: x.s.tick, on: true })
      const keys = new Set(list.map((x) => `${x.job.id}|${x.s.tick}`))
      setD((cur) => {
        const n = { ...cur, jobs: cur.jobs.map((j) => ({ ...j, steps: j.steps.map((s) => (keys.has(`${j.id}|${s.tick}`) ? { ...s, ticked: true } : s)) })) }
        cachePut(`/next/day/${day}`, n)
        return n
      })
      toast(`${what} done for ${joinNames(list.map((x) => x.job.who))}`)
    } catch (e) { toastErr(e) } finally { setBusy(false) }
  }

  const covers = [
    shopping && shopJobs.length ? `Shopping for ${joinNames(shopJobs.map((j) => j.who))}.` : '',
    prepping && prepJobs.length ? `Prep for ${joinNames(prepJobs.map((j) => j.who))}.` : '',
  ].filter(Boolean).join(' ')
  const nothing = !jobs.length && !(d.day_lists || []).some((l) => (l.items || []).length)

  return (
    <div data-next-day={day}>
      <div className="mb-1 mt-1 flex items-center gap-2">
        <button type="button" onClick={() => go(-1)} aria-label="The day before" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-line bg-card"><Icon name="chevronLeft" size={18} /></button>
        <div className="min-w-0 flex-1 text-center">
          <h1 className="font-display text-[23px] font-semibold leading-tight sm:text-[28px]" data-day-title>{dayLong(day)}</h1>
          <T3>{day === today ? 'Today' : day === plus(today, 1) ? 'Tomorrow' : day === plus(today, -1) ? 'Yesterday' : ''}</T3>
        </div>
        <button type="button" onClick={() => go(1)} aria-label="The day after" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-line bg-card"><Icon name="chevronRight" size={18} /></button>
      </div>
      <Lede className="mb-3 mt-2 text-center">{covers || 'One shopping list and one prep list for everything on this day.'}</Lede>

      {jobs.length ? (
        <div className="mb-3 flex flex-wrap justify-center gap-1.5" data-day-jobs>
          {jobs.map((j) => (
            <Chip key={j.id} onClick={() => navigate(`/app/job/${j.id}`)} data-day-job={j.id}>
              {first(j.who)} · {[...new Set(j.steps.map((s) => s.label))].join(', ')}
            </Chip>
          ))}
        </div>
      ) : null}

      {prepping && d.cook ? (
        <TapBox gold onClick={() => navigate(`/app/cook/${day}`)} data-day-cook>
          <Icon name="knife" className="shrink-0 text-copper" />
          <div className="min-w-0 flex-1">
            <T1>Cook day · {joinNames(d.cook.clients)}</T1>
            <T3>{d.cook.containers ? `${d.cook.containers} containers · ` : ''}the running order and pack lists</T3>
          </div>
        </TapBox>
      ) : null}

      {shopping ? (
        <>
          <Sec id="day-shop">Shopping list <span className="text-[13px] text-fg/45">{shopCount.done} of {shopCount.total} bought</span></Sec>
          <Box data-day-shopping>
            <ShopList sources={sources} run={run} pool={sug.shop} shops={sug.shops || []} targets={shopTargets} tags
              routeOn={toolOn(user, 'route')} onRoute={() => setRoute(true)}
              empty={shopJobs.length ? 'Nothing on their lists yet. Type above or tap a suggestion.' : 'No shopping on this day yet. Anything you add here goes on the day’s own list.'} />
            {openShop.length ? (
              <Btn wide className="mt-3" icon="check" disabled={busy} onClick={() => markDone(openShop, 'Shopping')} data-shop-done>
                Shopping done for {joinNames(openShop.map((x) => x.job.who))}
              </Btn>
            ) : shopJobs.length ? <Note data-shop-ticked>Shopping ticked off for everyone.</Note> : null}
          </Box>
        </>
      ) : null}

      {prepping && prepJobs.length ? (
        <>
          <Sec id="day-prep">Prep list <span className="text-[13px] text-fg/45">{prepCount.done} of {prepCount.total} done</span></Sec>
          <Box data-day-prep>
            <PrepList sources={prepSources} run={run} pool={sug.prep} targets={prepTargets} tags />
            {openPrep.length ? (
              <Btn wide className="mt-3" icon="check" disabled={busy} onClick={() => markDone(openPrep, prepWhat)} data-prep-done>
                {prepWhat} done for {joinNames(openPrep.map((x) => x.job.who))}
              </Btn>
            ) : <Note>Prep ticked off for everyone.</Note>}
          </Box>
        </>
      ) : null}

      {nothing && !shopping ? <Empty>Nothing to buy or prep on this day.</Empty> : null}
      <div className="mt-4 flex justify-center"><Btn size="sm" variant="ghost" icon="calendar" onClick={() => navigate(`/app/diary?m=${day.slice(0, 7)}&d=${day}`)}>See this day in the Diary</Btn></div>

      <RouteSheet open={route} onClose={() => setRoute(false)} items={sources.flatMap((s) => s.items)} suppliers={suppliers} label="the day’s list" />
    </div>
  )
}
