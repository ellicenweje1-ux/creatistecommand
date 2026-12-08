/* Building blocks for the new Command: the look of the approved prototype (big Playfair titles, calm cards, gold accents,
   big tick boxes for thumbs), drawn with the app's theme tokens so dark and light both work. */
import { forwardRef, useEffect } from 'react'
import { useAuth } from '../auth'
import { cls, fmtMoney } from '../format'
import { Icon, IconButton } from '../ui'

export const H1 = ({ children, className = '' }) => (
  <h1 className={cls('mb-1 mt-1 font-display text-[28px] font-semibold leading-[1.12] tracking-[-0.01em] sm:text-[32px]', className)}>{children}</h1>
)
export const Lede = ({ children, className = '' }) => <p className={cls('mb-4 text-[15px] text-fg/60', className)}>{children}</p>

export function Sec({ children, action, id, className = '' }) {
  return (
    <div id={id} className={cls('mb-2 mt-6 flex items-baseline justify-between gap-2 text-sm font-medium text-fg/60', className)}>
      <span className="min-w-0">{children}</span>
      {action || null}
    </div>
  )
}

export function Box({ children, className = '', gold = false, list = false, as: Tag = 'div', ...rest }) {
  return (
    <Tag {...rest} className={cls('mb-2.5 block rounded-2xl border bg-card', list ? 'px-3.5 py-0.5' : 'p-3.5',
      gold ? 'border-copper/55 bg-gradient-to-br from-copper/[0.10] to-transparent' : 'border-line', className)}>
      {children}
    </Tag>
  )
}

/* A tappable card (a button) with the chevron on the right. */
export function TapBox({ children, onClick, gold = false, className = '', ...rest }) {
  return (
    <button type="button" onClick={onClick} {...rest}
      className={cls('mb-2.5 flex w-full items-center gap-3 rounded-2xl border bg-card p-3.5 text-left transition-colors hover:border-copper/45',
        gold ? 'border-copper/55 bg-gradient-to-br from-copper/[0.10] to-transparent' : 'border-line', className)}>
      {children}
      <Icon name="chevronRight" size={18} className="shrink-0 text-fg/35" />
    </button>
  )
}

export function Item({ children, className = '', done = false, ...rest }) {
  return <div {...rest} className={cls('flex items-center gap-3 border-b border-line py-2.5 last:border-0', done && 'text-fg/40', className)}>{children}</div>
}

/* A row that's a button (opens something). */
export function ItemLink({ children, onClick, className = '', chevron = true, ...rest }) {
  return (
    <button type="button" onClick={onClick} {...rest}
      className={cls('flex w-full items-center gap-3 border-b border-line py-2.5 text-left last:border-0 hover:opacity-85', className)}>
      {children}
      {chevron ? <Icon name="chevronRight" size={16} className="shrink-0 text-fg/30" /> : null}
    </button>
  )
}

export function Tick({ on, onClick, label = 'Done', size = 28 }) {
  return (
    <button type="button" onClick={onClick} aria-label={on ? `${label}: done` : `${label}: not done`} aria-pressed={!!on}
      style={{ width: size, height: size }}
      className={cls('grid shrink-0 place-items-center rounded-[9px] border-[1.5px] transition-colors',
        on ? 'border-copper bg-copper text-ink' : 'border-copper/65 hover:bg-copper/10')}>
      {on ? <Icon name="check" size={16} strokeWidth={2.4} /> : null}
    </button>
  )
}

/* A coloured or icon square in place of a tick (for rows that aren't tickable). */
export function Mark({ icon, color, dashed = false }) {
  return (
    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-[9px] border-[1.5px] text-copper"
      style={color ? { borderColor: color, borderStyle: dashed ? 'dashed' : 'solid', color } : undefined}>
      {icon ? <Icon name={icon} size={15} /> : <span className="h-3 w-3 rounded-[3px]" style={{ background: color }} />}
    </span>
  )
}

export function Switch({ on, onClick, label, locked = false, ...rest }) {
  return (
    <button type="button" role="switch" aria-checked={!!on} aria-label={label} onClick={onClick} {...rest}
      className={cls('relative h-[30px] w-12 shrink-0 rounded-full transition-colors', on ? 'bg-copper' : 'bg-fg/20', locked && 'opacity-50')}>
      <span className={cls('absolute top-1 h-[22px] w-[22px] rounded-full shadow transition-all', on ? 'left-[22px] bg-ink' : 'left-1 bg-cream/80')} />
    </button>
  )
}

export function Chip({ children, on = false, gold = false, onClick, icon, className = '', ...rest }) {
  const Tag = onClick ? 'button' : 'span'
  return (
    <Tag type={onClick ? 'button' : undefined} onClick={onClick} {...rest}
      className={cls('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-[13px] transition-colors',
        on ? 'border-copper bg-copper text-ink' : gold ? 'border-copper/55 bg-card text-copper hover:bg-copper/10' : 'border-line bg-card text-fg/80 hover:border-copper/40',
        className)}>
      {icon ? <Icon name={icon} size={13} /> : null}{children}
    </Tag>
  )
}

const TAG_TONES = {
  new: 'border-copper bg-copper text-ink',
  gold: 'border-copper/50 text-copper',
  paid: 'border-emerald-500/40 text-emerald-600 dark:text-emerald-300',
  wait: 'border-amber-500/45 text-amber-600 dark:text-amber-300',
  red: 'border-red-500/45 text-red-600 dark:text-red-300',
  plain: 'border-line text-fg/60',
}
export function Tag({ tone = 'plain', children, className = '', ...rest }) {
  return <span {...rest} className={cls('inline-block whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium', TAG_TONES[tone] || TAG_TONES.plain, className)}>{children}</span>
}

const BTN = {
  gold: 'border-copper bg-copper text-ink hover:bg-copper-dark',
  plain: 'border-line bg-card text-fg hover:border-copper/50',
  ghost: 'border-transparent bg-transparent text-fg/70 hover:bg-fg/5',
  danger: 'border-transparent bg-transparent text-red-600 hover:bg-red-500/10 dark:text-red-300',
}
export function Btn({ variant = 'plain', size = 'md', wide = false, icon, children, className = '', type = 'button', ...rest }) {
  return (
    <button type={type} {...rest}
      className={cls('inline-flex items-center justify-center gap-2 rounded-xl border font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        size === 'sm' ? 'min-h-[36px] px-3 text-sm' : 'min-h-[44px] px-4 text-[15px]', wide && 'w-full', BTN[variant] || BTN.plain, className)}>
      {icon ? <Icon name={icon} size={size === 'sm' ? 15 : 17} /> : null}{children}
    </button>
  )
}
export const Btns = ({ children, className = '' }) => <div className={cls('mt-3 flex flex-wrap gap-2', className)}>{children}</div>

export const Empty = ({ children }) => <p className="py-1.5 text-sm text-fg/45">{children}</p>
export const Note = ({ children, className = '', ...rest }) => <p {...rest} className={cls('mt-2.5 text-[13px] text-fg/45', className)}>{children}</p>
export const T1 = ({ children, className = '', ...rest }) => <div {...rest} className={cls('font-medium', className)}>{children}</div>
export const T2 = ({ children, className = '', ...rest }) => <div {...rest} className={cls('text-sm text-fg/65', className)}>{children}</div>
export const T3 = ({ children, className = '', ...rest }) => <div {...rest} className={cls('text-[13px] text-fg/45', className)}>{children}</div>

export const NInput = forwardRef(function NInput({ className = '', ...props }, ref) {
  return <input ref={ref} {...props} className={cls('min-h-[48px] w-full rounded-xl border border-line bg-card px-3.5 text-[16px] text-fg placeholder:text-fg/35 focus:border-copper focus:outline-none', className)} />
})
export const NText = ({ className = '', ...props }) => (
  <textarea rows={4} {...props} className={cls('w-full rounded-xl border border-line bg-card px-3.5 py-3 text-[16px] leading-[1.45] text-fg placeholder:text-fg/35 focus:border-copper focus:outline-none', className)} />
)
export const NSelect = ({ className = '', children, ...props }) => (
  <select {...props} className={cls('min-h-[48px] w-full rounded-xl border border-line bg-card px-3 text-[16px] text-fg focus:border-copper focus:outline-none', className)}>{children}</select>
)
export const Lab = ({ children, htmlFor }) => <label htmlFor={htmlFor} className="mb-1.5 mt-3 block text-sm text-fg/60">{children}</label>

/* A bottom sheet on phones, a centred panel on wider screens. Close with the X or Escape (never by tapping outside, so a
   half-typed form isn't lost). */
export function Sheet({ open, onClose, title, children, sub }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const was = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = was }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/60 backdrop-blur-[2px] sm:items-center sm:p-6" data-sheet>
      <div role="dialog" aria-modal="true" aria-label={title}
        className="relative max-h-[90vh] w-full overflow-y-auto rounded-t-[22px] border-t border-line bg-base px-4 pb-[calc(22px+env(safe-area-inset-bottom))] pt-1.5 shadow-pop sm:max-w-lg sm:rounded-[22px] sm:border">
        <div className="mx-auto mb-3 mt-1.5 h-[5px] w-[42px] rounded-full bg-fg/15 sm:hidden" />
        <div className="absolute right-2 top-2"><IconButton icon="x" label="Close" onClick={onClose} size={20} /></div>
        {title ? <h3 className="mb-1 pr-10 font-display text-[22px] font-semibold">{title}</h3> : null}
        {sub ? <p className="text-sm text-fg/60">{sub}</p> : null}
        <div className="mt-2">{children}</div>
      </div>
    </div>
  )
}

/* Money in the business's currency. */
export function useMoney() {
  const { user } = useAuth()
  return (n) => fmtMoney(n, user?.currency || 'GBP')
}

/* ---- dates and times, the way she writes them ---- */
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const WDL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const MOL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
export const at = (iso) => { const [y, m, d] = (iso || '').slice(0, 10).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1) }
export const isoOf = (dt) => `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`
export const plus = (iso, n) => { const d = at(iso); d.setDate(d.getDate() + n); return isoOf(d) }
export const todayIso = () => isoOf(new Date())
export const dayShort = (iso) => (iso ? `${WD[at(iso).getDay()]} ${at(iso).getDate()} ${MO[at(iso).getMonth()]}` : 'No date yet')
export const dayLong = (iso) => (iso ? `${WDL[at(iso).getDay()]} ${at(iso).getDate()} ${MOL[at(iso).getMonth()]}` : '')
export const monthLong = (iso) => `${MOL[at(iso).getMonth()]} ${at(iso).getFullYear()}`
export const wdShort = (iso) => WD[at(iso).getDay()]
export const dayNum = (iso) => at(iso).getDate()
export const monShort = (iso) => MO[at(iso).getMonth()]
export function timeShort(t) {
  if (!t) return ''
  let [a, b] = t.split(':').map(Number)
  const pm = a >= 12
  a = a % 12 || 12
  return `${a}${b ? `:${String(b).padStart(2, '0')}` : ''}${pm ? 'pm' : 'am'}`
}
export const first = (name) => (name || '').split(' ')[0]
export function ago(isoTs) {
  if (!isoTs) return ''
  const t = new Date(isoTs)
  const mins = Math.round((Date.now() - t.getTime()) / 60000)
  if (mins < 60) return mins <= 1 ? 'Just now' : `${mins} minutes ago`
  const hrs = Math.round(mins / 60)
  if (hrs < 24 && t.getDate() === new Date().getDate()) return `${hrs} hour${hrs === 1 ? '' : 's'} ago`
  const y = new Date(); y.setDate(y.getDate() - 1)
  const hm = timeShort(`${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`)
  if (t.toDateString() === y.toDateString()) return `Yesterday, ${hm}`
  return dayShort(isoOf(t))
}
