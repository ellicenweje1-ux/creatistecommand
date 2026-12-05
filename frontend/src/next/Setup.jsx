/* Setting up the new Command: an intro, then 1 · Link your website, then 2 · Choose your tools. Nothing changes for the
   business until "Open my Command" (and the classic Command stays one tap away afterwards). */
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'
import { Flame, Icon, toast, toastErr } from '../ui'
import { Btn, H1, Lab, Lede, NInput, NText, Note, Sec } from './kit'
import { MODS, defaultOn, presetFor, toolOn } from './modules'
import { ToolsList } from './Tools'
import { EmbedHelp, SiteParts } from './Website'

const DIFF = [
  ['globe', 'Your site’s enquiry form, menus, services and order pages feed the Command.'],
  ['grid', 'You switch on only the tools you use. The rest are off, not tucked under a menu.'],
  ['doc', 'One job page holds the invoice, the days, the shopping list, the route and the prep list.'],
  ['knife', 'On a cook day, your running order and each client’s pack list are written from their invoices.'],
  ['sparkle', 'Start typing and it suggests from your own menu and what you’ve charged before.'],
]

export default function Setup() {
  const { user, setUser } = useAuth()
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [url, setUrl] = useState(user?.modules?.site?.url || user?.socials?.website || (user?.role === 'admin' ? 'thecreatistecatering.com' : ''))
  const [menuText, setMenuText] = useState('')
  const [site, setSite] = useState(null)
  const [busy, setBusy] = useState(false)
  const savedOn = Array.isArray(user?.modules?.on) ? user.modules.on : null
  const [on, setOn] = useState(savedOn || defaultOn(user).filter((k) => toolOn({ ...user, modules: { on: defaultOn(user) } }, k)))
  const [preset, setPreset] = useState(user?.modules?.preset || (savedOn ? '' : presetFor(user)?.id || ''))

  if (user?.is_staff) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <H1>The new Command</H1>
        <Lede>The business owner sets this up for everyone. Ask them to switch it on.</Lede>
        <Link to="/app" className="text-copper">Back to my day</Link>
      </div>
    )
  }

  const read = async () => {
    setBusy(true)
    try {
      const s = await api.post('/next/site/read', { url, menu_text: menuText })
      setSite(s)
      setUser({ ...user, modules: { ...(user.modules || {}), site: { ...(user.modules?.site || {}), url: s.url, read: true } } })
    } catch (e) { toastErr(e) } finally { setBusy(false) }
  }
  const finish = async () => {
    setBusy(true)
    try {
      const u = await api.put('/auth/me', { modules: { mode: 'new', on, preset, setup_done: true } })
      setUser(u)
      toast(`Your Command is ready. ${MODS.filter((m) => m.core || on.includes(m.k)).length} tools on.`)
      navigate('/app', { replace: true })
    } catch (e) { toastErr(e) } finally { setBusy(false) }
  }

  return (
    <div className="min-h-screen bg-base" data-next-setup>
      <div className="mx-auto max-w-xl px-4 pb-16 pt-[calc(env(safe-area-inset-top)+1.25rem)] sm:px-6">
        <div className="mb-4 flex items-center justify-between">
          {step > 0 ? (
            <button type="button" onClick={() => setStep(step - 1)} className="inline-flex items-center gap-1 text-sm text-fg/60 hover:text-copper"><Icon name="chevronLeft" size={16} /> Back</button>
          ) : <span />}
          <Link to="/app" className="text-sm text-fg/50 hover:text-copper">Not now</Link>
        </div>

        {step === 0 ? (
          <div data-setup-step="intro">
            <Flame size={40} />
            <H1 className="mt-4 text-[34px]">Your Command, rebuilt around your day</H1>
            <Lede>Link your website, choose your tools, and every job runs from enquiry to delivery in one place.</Lede>
            <ul className="mb-5 mt-3 space-y-1">
              {DIFF.map(([icon, text]) => (
                <li key={text} className="flex gap-2.5 py-1.5 text-[15px] text-fg/70"><Icon name={icon} size={18} className="mt-0.5 shrink-0 text-copper" /><span>{text}</span></li>
              ))}
            </ul>
            <Btn variant="gold" wide onClick={() => setStep(1)} data-setup-start>Start: link my website</Btn>
            <Btn variant="ghost" wide className="mt-2" onClick={() => setStep(2)}>Skip to choosing my tools</Btn>
            <Note>It’s your real Command with a new layout: the same clients, invoices and diary. The classic screens stay one tap away.</Note>
          </div>
        ) : null}

        {step === 1 ? (
          <div data-setup-step="site">
            <p className="text-[13px] text-fg/45">Step 1 of 2</p>
            <H1>Link your website</H1>
            <Lede>We read your site once and connect each part of it to your Command.</Lede>
            <Lab htmlFor="setup-url">Your website</Lab>
            <div className="flex gap-2">
              <NInput id="setup-url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="yourbusiness.com" autoComplete="off" />
              <Btn variant="gold" onClick={read} disabled={busy || !url.trim()} data-setup-link>{busy ? 'Reading…' : site ? 'Linked' : 'Link'}</Btn>
            </div>
            {user?.role !== 'admin' && !site ? (
              <>
                <Lab htmlFor="setup-menu">Your price list (optional)</Lab>
                <NText id="setup-menu" rows={5} value={menuText} onChange={(e) => setMenuText(e.target.value)}
                  placeholder={'One dish a line with its price:\nJollof rice £38\nChicken thigh £9 / £15'} />
                <Note>Pasted once, it’s suggested as you type invoices. You can add it later under More → Your website.</Note>
              </>
            ) : null}
            {site ? (
              <>
                <Sec>Found on your site</Sec>
                <SiteParts site={site} animate />
                <EmbedHelp link={site.enquiry_link} />
                <Btn variant="gold" wide onClick={() => setStep(2)} data-setup-next>Next: choose your tools</Btn>
              </>
            ) : null}
          </div>
        ) : null}

        {step === 2 ? (
          <div data-setup-step="tools">
            <p className="text-[13px] text-fg/45">Step 2 of 2</p>
            <H1>Choose your tools</H1>
            <Lede>Switch on what your business uses. Change it any time under More, Your tools.</Lede>
            <ToolsList user={user} on={on} preset={preset} onChange={(next, p) => { setOn(next); setPreset(p) }} />
            <Btn variant="gold" wide className="mt-4" onClick={finish} disabled={busy} data-setup-finish>Open my Command</Btn>
          </div>
        ) : null}
      </div>
    </div>
  )
}
