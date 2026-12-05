/* The new Command's frame: five tabs at the bottom on a phone (Today · Enquiries · Diary · Clients · More), a quiet side
   column on a laptop with the switched-on tools under the four places. Pages that aren't one of the five get a back
   arrow and their own title. */
import { useCallback, useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { api } from '../api'
import { AssistantLauncher } from '../assistant'
import { useAuth } from '../auth'
import FounderExperience from '../founders'
import { cls } from '../format'
import { useOfflineState } from '../offline'
import { Brand, Icon } from '../ui'
import { VersionStamp } from '../version'
import { toolOn, toolPages } from './modules'

const TABS = [
  { to: '/app', end: true, icon: 'sun', label: 'Today' },
  { to: '/app/enquiries', icon: 'inbox', label: 'Enquiries', badge: 'enquiries' },
  { to: '/app/diary', icon: 'calendar', label: 'Diary' },
  { to: '/app/clients', icon: 'users', label: 'Clients', end: true },
  { to: '/app/more', icon: 'dots', label: 'More' },
]
const TOP = new Set(['/app', '/app/', '/app/enquiries', '/app/diary', '/app/clients', '/app/more'])

const TITLES = [
  [/^\/app\/enquiries\/\d+/, 'Enquiry'], [/^\/app\/clients\/\d+/, 'Client'], [/^\/app\/job\//, 'Job'], [/^\/app\/cook\//, 'Cook day'],
  [/^\/app\/day\//, 'Shop & prep'],
  [/^\/app\/money/, 'Money'], [/^\/app\/tools/, 'Your tools'], [/^\/app\/website/, 'Your website'], [/^\/app\/services/, 'Your services'],
  [/^\/app\/phone/, 'Phone & notifications'], [/^\/app\/preorders/, 'Order pages'], [/^\/app\/reviews/, 'Reviews'],
  [/^\/app\/standing/, 'Paid & booked'], [/^\/app\/finance/, 'Finance'], [/^\/app\/settings/, 'Settings'], [/^\/app\/support/, 'Help'],
  [/^\/app\/shopping/, 'Shopping lists'], [/^\/app\/packing/, 'Packing lists'], [/^\/app\/recipes/, 'Recipes'], [/^\/app\/menus/, 'Menus'],
  [/^\/app\/allergens/, 'Allergen sheet'], [/^\/app\/inventory/, 'Stock'], [/^\/app\/suppliers/, 'Supplier prices'], [/^\/app\/tasks/, 'To-dos'],
  [/^\/app\/team/, 'Team'], [/^\/app\/designs/, 'Design studio'], [/^\/app\/ideas/, 'Ideas board'], [/^\/app\/tastings/, 'Tastings'],
  [/^\/app\/admin/, 'Platform admin'],
]
const titleFor = (path) => (TITLES.find(([re]) => re.test(path)) || [null, ''])[1]

export const BADGES_CHANGED = 'cc-next-badges'
export const refreshBadges = () => window.dispatchEvent(new Event(BADGES_CHANGED))

function OfflineChip() {
  const { online, pending, syncing } = useOfflineState()
  if (online && !pending && !syncing) return null
  const text = !online ? (pending ? `Offline · ${pending} change${pending === 1 ? '' : 's'} saved on this device` : 'Offline · your work is saved on this device')
    : syncing ? 'Back online · syncing…' : `${pending} change${pending === 1 ? '' : 's'} waiting to sync`
  return (
    <div className={cls('fixed bottom-[calc(4.6rem+env(safe-area-inset-bottom))] left-1/2 z-[60] -translate-x-1/2 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-medium shadow-lg backdrop-blur lg:bottom-4',
      !online ? 'border-amber-500/40 bg-amber-500/15 text-amber-600 dark:text-amber-300' : 'border-copper/40 bg-copper/15 text-copper')}>
      {text}
    </div>
  )
}

export default function NextShell() {
  const { user, logout } = useAuth()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [badges, setBadges] = useState({})
  const [syncEpoch, setSyncEpoch] = useState(0)

  const loadBadges = useCallback(() => { api.get('/next/badges').then(setBadges).catch(() => {}) }, [])
  useEffect(() => {
    loadBadges()
    const onFocus = () => loadBadges()
    window.addEventListener(BADGES_CHANGED, loadBadges)
    window.addEventListener('focus', onFocus)
    window.addEventListener('cc-assistant-changed', loadBadges)
    const bump = () => setSyncEpoch((n) => n + 1)
    window.addEventListener('cc-synced', bump)
    return () => {
      window.removeEventListener(BADGES_CHANGED, loadBadges)
      window.removeEventListener('focus', onFocus)
      window.removeEventListener('cc-assistant-changed', loadBadges)
      window.removeEventListener('cc-synced', bump)
    }
  }, [loadBadges])
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])

  const top = TOP.has(pathname)
  const title = titleFor(pathname)
  const tools = toolPages(user)
  const back = () => { if (window.history.state && window.history.state.idx > 0) navigate(-1); else navigate('/app') }

  return (
    <div className="min-h-screen bg-base lg:pl-64 print:bg-white print:pl-0" data-next-shell>
      {/* Laptop: the four places, then the tools you switched on */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-line bg-base lg:flex print:!hidden">
        <div className="px-5 pb-4 pt-6"><Link to="/app"><Brand small /></Link></div>
        <nav className="scrollbar-thin flex-1 space-y-0.5 overflow-y-auto px-3 pb-3" data-next-side>
          {TABS.slice(0, 4).map((t) => (
            <NavLink key={t.to} to={t.to} end={t.end}
              className={({ isActive }) => cls('flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium', isActive ? 'bg-copper/15 text-copper' : 'text-fg/70 hover:bg-fg/5 hover:text-fg')}>
              <Icon name={t.icon} size={19} /><span className="flex-1">{t.label}</span>
              {t.badge && badges[t.badge] ? <span className="grid h-5 min-w-[20px] place-items-center rounded-full bg-copper px-1.5 text-[11px] font-semibold text-ink">{badges[t.badge]}</span> : null}
            </NavLink>
          ))}
          {tools.length ? <p className="px-3 pb-1 pt-5 text-[11px] font-semibold uppercase tracking-[0.16em] text-fg/35">Your tools</p> : null}
          {tools.map((m) => (
            <NavLink key={m.k} to={m.to}
              className={({ isActive }) => cls('flex items-center gap-3 rounded-xl px-3 py-2 text-sm', isActive ? 'bg-copper/15 text-copper' : 'text-fg/60 hover:bg-fg/5 hover:text-fg')}>
              <Icon name={m.i} size={17} />{m.n}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-line p-3">
          <NavLink to="/app/more" className={({ isActive }) => cls('flex items-center gap-3 rounded-xl px-3 py-2 text-sm', isActive ? 'bg-copper/15 text-copper' : 'text-fg/60 hover:bg-fg/5 hover:text-fg')}>
            <Icon name="dots" size={17} /> More &amp; settings
          </NavLink>
          <button type="button" onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-fg/60 hover:bg-fg/5 hover:text-fg">
            <Icon name="logout" size={17} /> Log out
          </button>
          <p className="mt-2 truncate px-3 text-xs text-fg/35">{user?.business_name || user?.email}{user?.is_staff ? ' · staff' : ''}</p>
        </div>
      </aside>

      {/* Phone: brand on the five places, a back arrow everywhere else */}
      <header className="sticky top-0 z-40 flex min-h-[56px] items-center gap-2.5 border-b border-line bg-base/95 px-4 pb-2.5 pt-[calc(env(safe-area-inset-top)+0.6rem)] backdrop-blur lg:hidden print:hidden" data-next-top>
        {top ? (
          <Link to="/app" className="flex-1"><Brand small /></Link>
        ) : (
          <>
            <button type="button" onClick={back} aria-label="Back" data-next-back
              className="grid h-10 w-10 place-items-center rounded-xl border border-line bg-card text-fg/80"><Icon name="chevronLeft" size={20} /></button>
            <h2 className="min-w-0 flex-1 truncate font-display text-[19px] font-semibold">{title}</h2>
          </>
        )}
      </header>
      {/* Laptop: a back link above pages that aren't one of the places */}
      {!top ? (
        <div className="mx-auto hidden w-full max-w-3xl px-6 pt-6 lg:block print:hidden">
          <button type="button" onClick={back} className="inline-flex items-center gap-1 text-sm text-fg/55 hover:text-copper"><Icon name="chevronLeft" size={16} /> Back</button>
        </div>
      ) : null}

      <FounderExperience />
      <main className={cls('mx-auto w-full px-4 pb-28 pt-4 sm:px-6 lg:pb-12', /^\/app\/(diary|finance|standing|preorders|shopping|recipes|menus|allergens|inventory|suppliers|tasks|team|designs|ideas|tastings|packing|settings|support|admin|reviews|phone|services)/.test(pathname) ? 'max-w-5xl' : 'max-w-3xl', top ? 'lg:pt-8' : 'lg:pt-3')}>
        <Outlet key={syncEpoch} />
        <footer className="mt-10 flex justify-center border-t border-line/60 pt-5 print:hidden">
          <VersionStamp to="/app/settings/about" />
        </footer>
      </main>

      <OfflineChip />
      {toolOn(user, 'mise') ? <AssistantLauncher /> : null}

      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-base/95 px-1 pb-[env(safe-area-inset-bottom)] pt-1 backdrop-blur lg:hidden print:hidden" aria-label="Main" data-next-tabs>
        {TABS.map((t) => (
          <NavLink key={t.to} to={t.to} end={t.end}
            className={({ isActive }) => cls('relative flex flex-col items-center gap-0.5 py-1.5 text-[11.5px] font-medium', isActive ? 'text-copper' : 'text-fg/45')}>
            <Icon name={t.icon} size={22} />
            <span>{t.label}</span>
            {t.badge && badges[t.badge] ? (
              <span className="absolute left-[calc(50%+6px)] top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-copper px-1 text-[11px] font-semibold text-ink" data-badge={t.badge}>{badges[t.badge]}</span>
            ) : null}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
