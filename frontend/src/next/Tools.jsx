/* Your tools: switch on what the business uses. Off means gone from the menus, pages and lists. */
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'
import { Icon, toast, toastErr } from '../ui'
import { Box, Btn, Chip, H1, Item, Lede, Note, Sec, Switch, T1, T3 } from './kit'
import { GROUPS, MODS, lockedByPlan, presetsFor, toolOn } from './modules'

/* The list of tools with switches. `on` is the array of switched-on keys; `onChange(nextOn, preset)` is called on every
   change. Core places show as always on. */
export function ToolsList({ user, on, preset, onChange }) {
  const set = new Set(on)
  const count = MODS.filter((m) => m.core || set.has(m.k)).length
  const flip = (m) => {
    if (m.core) { toast(`${m.n} is always on`); return }
    if (lockedByPlan(user, m)) { toast(`${m.n} comes with a bigger plan. Settings → Membership.`); return }
    const next = set.has(m.k) ? on.filter((k) => k !== m.k) : [...on, m.k]
    onChange(next, '', m, !set.has(m.k))
  }
  const pick = (p) => onChange(p.on.filter((k) => !lockedByPlan(user, MODS.find((m) => m.k === k) || {})), p.id)
  return (
    <div data-tools>
      <Sec>Start from</Sec>
      <div className="flex flex-wrap gap-1.5" data-presets>
        {presetsFor(user).map((p) => <Chip key={p.id} on={preset === p.id} onClick={() => pick(p)} data-preset={p.id}>{p.n}</Chip>)}
      </div>
      <p className="mt-3 text-sm text-fg/60" data-tool-count>{count} tools on · {MODS.length - count} off</p>
      {GROUPS.map((g) => (
        <div key={g}>
          <Sec>{g}</Sec>
          <Box list>
            {MODS.filter((m) => m.g === g).map((m) => {
              const isOn = m.core || set.has(m.k)
              const locked = lockedByPlan(user, m)
              return (
                <Item key={m.k} data-tool={m.k} data-on={isOn ? '1' : '0'}>
                  <span className={'grid h-9 w-9 shrink-0 place-items-center rounded-[10px] border border-line bg-parchment ' + (isOn ? 'text-copper' : 'text-fg/35')}><Icon name={m.i} size={18} /></span>
                  <div className="min-w-0 flex-1">
                    <T1 className={isOn ? '' : 'text-fg/60'}>{m.n}</T1>
                    <T3>{locked ? 'Comes with a bigger plan' : m.d}</T3>
                  </div>
                  <Switch on={isOn} locked={m.core || locked} label={m.n} onClick={() => flip(m)} />
                </Item>
              )
            })}
          </Box>
        </div>
      ))}
    </div>
  )
}

export default function Tools() {
  const { user, setUser } = useAuth()
  const navigate = useNavigate()
  const on = Array.isArray(user?.modules?.on) ? user.modules.on : MODS.filter((m) => !m.core && toolOn(user, m.k)).map((m) => m.k)
  const [busy, setBusy] = useState(false)
  if (user?.is_staff) {
    return (<div><H1>Your tools</H1><Lede>The business owner chooses the tools. Ask them if you need one switched on.</Lede></div>)
  }
  const save = async (next, preset, m, nowOn) => {
    setBusy(true)
    try {
      const u = await api.put('/auth/me', { modules: { on: next, preset } })
      setUser(u)
      toast(m ? `${m.n} switched ${nowOn ? 'on' : 'off'}` : 'Tools set')
    } catch (e) { toastErr(e) } finally { setBusy(false) }
  }
  const classic = async () => {
    if (!window.confirm('Go back to the classic Command? Your tools stay saved, and you can switch back any time from Settings or Today.')) return
    try {
      const u = await api.put('/auth/me', { modules: { mode: 'classic' } })
      setUser(u)
      navigate('/app')
      toast('Back on the classic Command')
    } catch (e) { toastErr(e) }
  }
  return (
    <div aria-busy={busy}>
      <H1>Your tools</H1>
      <Lede>Off means gone from your menus, pages and lists, not tucked away. Switch it back on any time.</Lede>
      <ToolsList user={user} on={on} preset={user?.modules?.preset || ''} onChange={save} />
      <Sec>The classic Command</Sec>
      <Box>
        <T1>Prefer the old screens for now?</T1>
        <T3>Everything you do in either one is the same data. Switch back whenever you like.</T3>
        <Btn size="sm" className="mt-3" icon="replay" onClick={classic} data-go-classic>Go back to the classic Command</Btn>
      </Box>
      <Note>Your tools are saved for the whole business: staff logins see the same ones.</Note>
    </div>
  )
}
