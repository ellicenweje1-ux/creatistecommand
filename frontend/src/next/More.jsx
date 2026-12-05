/* More: only the tools you switched on, then the places to make the Command yours. */
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'
import { Icon } from '../ui'
import { Box, H1, ItemLink, Lede, Sec, T1, T3, useMoney } from './kit'
import { MODS, toolOn, toolPages } from './modules'

function Row({ icon, title, sub, onClick, ...rest }) {
  return (
    <ItemLink onClick={onClick} {...rest}>
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] border border-line bg-parchment text-copper"><Icon name={icon} size={18} /></span>
      <div className="min-w-0 flex-1"><T1>{title}</T1>{sub ? <T3>{sub}</T3> : null}</div>
    </ItemLink>
  )
}

export default function More() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const money = useMoney()
  const [owed, setOwed] = useState(null)
  const [site, setSite] = useState(null)
  useEffect(() => {
    if (toolOn(user, 'invoices')) api.get('/next/money').then((m) => setOwed(m)).catch(() => {})
    if (!user?.is_staff) api.get('/next/site').then(setSite).catch(() => {})
  }, [user])
  const tools = toolPages(user).filter((m) => m.to !== '/app/phone')
  const onCount = MODS.filter((m) => toolOn(user, m.k)).length
  const linked = site ? site.parts.filter((p) => p.linked).length : 0
  const subFor = (m) => {
    if (m.k === 'invoices' && owed) return owed.owed.length ? `${owed.owed.length} awaiting payment · ${money(owed.totals.owed)}` : 'Invoices and payments'
    return m.d
  }
  return (
    <div>
      <H1>More</H1>
      <Lede>Only the tools you switched on show here.</Lede>
      {tools.length ? (
        <Box list data-more-tools>
          {tools.map((m) => <Row key={m.k} icon={m.i} title={m.n} sub={subFor(m)} onClick={() => navigate(m.to)} data-more={m.k} />)}
        </Box>
      ) : null}
      <Sec>Make it yours</Sec>
      <Box list>
        {!user?.is_staff ? <Row icon="grid" title="Your tools" sub={`${onCount} on · ${MODS.length - onCount} off`} onClick={() => navigate('/app/tools')} data-more="tools" /> : null}
        {!user?.is_staff ? <Row icon="globe" title="Your website" sub={site?.url ? `${site.url} · ${linked} of ${site.parts.length} parts linked` : 'Link your website'} onClick={() => navigate('/app/website')} data-more="website" /> : null}
        {!user?.is_staff ? <Row icon="calendar" title="Your services" sub="How each service runs: its shop and prep days, packages, usual times" onClick={() => navigate('/app/services')} data-more="services" /> : null}
        <Row icon="mobile" title="Phone & notifications" sub="Your diary on your iPhone in colour, and pop-up reminders" onClick={() => navigate('/app/phone')} data-more="phone" />
        <Row icon="settings" title="Settings" sub="Profile, invoice details, receipts, membership" onClick={() => navigate('/app/settings')} data-more="settings" />
        <Row icon="help" title="Help & FAQs" sub="Answers, and a message to us" onClick={() => navigate('/app/support')} data-more="help" />
        {user?.role === 'admin' ? <Row icon="shield" title="Platform admin" sub="Chefs, pricing, onboarding calls" onClick={() => navigate('/app/admin')} /> : null}
        <ItemLink onClick={logout} chevron={false}>
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] border border-line bg-parchment text-fg/50"><Icon name="logout" size={18} /></span>
          <T1 className="flex-1 text-fg/70">Log out</T1>
        </ItemLink>
      </Box>
    </div>
  )
}
