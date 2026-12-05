/* Your website: each part of the chef's site and what it feeds in the Command. */
import { useEffect, useState } from 'react'
import { api } from '../api'
import { useAuth } from '../auth'
import { Icon, Spinner, toast, toastErr } from '../ui'
import { Box, Btn, H1, Item, Lab, Lede, NInput, NText, Note, Sec, Switch, T1, T3 } from './kit'
import { SITE_PARTS } from './modules'

const ICON = Object.fromEntries(SITE_PARTS.map((p) => [p.k, p.icon]))

export function SiteParts({ site, onMenu, animate = false }) {
  if (!site) return null
  return (
    <Box list data-site-parts>
      {site.parts.map((p, i) => (
        <Item key={p.k} data-part={p.k} data-linked={p.linked ? '1' : '0'} style={animate ? { animation: `nextRise .45s ${i * 0.14}s both` } : undefined}>
          <span className={'grid h-8 w-8 shrink-0 place-items-center rounded-full ' + (p.linked ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300' : 'bg-fg/5 text-fg/35')}>
            <Icon name={p.linked ? 'check' : ICON[p.k] || 'link'} size={15} />
          </span>
          <div className="min-w-0 flex-1">
            <T1>{p.name}</T1>
            <T3>{p.stat}</T3>
            <div className="text-sm text-copper">{p.to}</div>
          </div>
          {p.k === 'menu' && site.menu && onMenu ? <Switch on={p.linked} label={`Use ${p.name}`} onClick={() => onMenu(!p.linked)} /> : null}
        </Item>
      ))}
    </Box>
  )
}

export function EmbedHelp({ link }) {
  const url = link ? `${window.location.origin}${link}` : ''
  return (
    <details className="mb-2.5 rounded-2xl border border-line bg-card p-3.5">
      <summary className="cursor-pointer font-medium">How this works for any website</summary>
      <p className="mt-2 text-sm text-fg/65">
        Built on Squarespace, Wix, WordPress or Shopify? Paste this where your enquiry form should go, or point your existing form at
        your Command. Enquiries land in your Enquiries inbox.
      </p>
      {url ? (
        <pre className="mt-2 whitespace-pre-wrap break-all rounded-xl border border-line bg-base p-3 text-[13px] text-copper">{`<iframe src="${url}"\n  style="width:100%;min-height:720px;border:0"></iframe>`}</pre>
      ) : null}
      {url ? <Btn size="sm" className="mt-2" icon="copy" onClick={() => { navigator.clipboard?.writeText(url).then(() => toast('Link copied')).catch(() => {}) }}>Copy your form link</Btn> : null}
    </details>
  )
}

export default function Website() {
  const { user } = useAuth()
  const [site, setSite] = useState(null)
  const [url, setUrl] = useState('')
  const [menuText, setMenuText] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    api.get('/next/site').then((s) => { setSite(s); setUrl(s.url || user?.socials?.website || '') }).catch(toastErr)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  if (!site) return <div className="flex justify-center py-16"><Spinner /></div>
  const owner = !user?.is_staff
  const read = async () => {
    setBusy(true)
    try {
      const s = await api.post('/next/site/read', { url, menu_text: menuText })
      setSite(s)
      toast(s.found_menu ? `Linked. ${s.menu?.dishes || 0} dishes from your price list are suggested as you type.` : 'Linked')
    } catch (e) { toastErr(e) } finally { setBusy(false) }
  }
  const menu = async (on) => {
    try { setSite(await api.post('/next/site/menu', { on })); toast(on ? 'Price list suggestions on' : 'Price list suggestions off') } catch (e) { toastErr(e) }
  }
  return (
    <div>
      <H1>Your website</H1>
      <Lede>{site.url ? `${site.url} is linked. Each part of it feeds your Command.` : 'Link your website and each part of it feeds your Command.'}</Lede>
      <SiteParts site={site} onMenu={owner ? menu : null} />
      {owner ? (
        <>
          <Lab htmlFor="site-url">Your website</Lab>
          <div className="flex gap-2">
            <NInput id="site-url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="yourbusiness.com" autoComplete="off" />
            <Btn variant="gold" onClick={read} disabled={busy} data-read-site>{busy ? 'Reading…' : site.read ? 'Read again' : 'Link'}</Btn>
          </div>
          {!site.owner_site ? (
            <>
              <Lab htmlFor="menu-text">Your price list (optional)</Lab>
              <NText id="menu-text" rows={6} value={menuText} onChange={(e) => setMenuText(e.target.value)}
                placeholder={'One dish a line with its price, headings on their own line:\nMains\nJollof rice £38\nChicken thigh £9 / £15'} />
              <Note>Reading any website’s menu by itself is coming. Until then, paste it here once and it’s suggested as you type invoices.</Note>
            </>
          ) : <Note>Your price list is read from thecreatistecatering.com. Changed a price on the site? Tap Read again.</Note>}
        </>
      ) : null}
      <Sec>For any other website</Sec>
      <EmbedHelp link={site.enquiry_link} />
    </div>
  )
}
