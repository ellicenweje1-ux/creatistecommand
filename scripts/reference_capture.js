// Photograph every screen of a running Command (see scripts/reference_setup.py for the data).
// REF_DATA=<data_dir with ref_info.json> REF_OUT=<folder for the PNGs> node scripts/reference_capture.js
const { chromium } = require('playwright')
const fs = require('fs')
const path = require('path')
const BASE = process.env.REF_BASE || 'http://127.0.0.1:8001'
const OUT = process.env.REF_OUT || path.join(process.cwd(), 'reference-png')
fs.mkdirSync(OUT, { recursive: true })
const info = JSON.parse(fs.readFileSync(path.join(process.env.REF_DATA || 'ref-db', 'ref_info.json'), 'utf8'))

const tab = (label) => async (p) => { await p.locator('div.border-b button', { hasText: label }).first().click(); await p.waitForTimeout(700) }
const click = (sel) => async (p) => { await p.locator(sel).first().click(); await p.waitForTimeout(700) }
// [id, account, url, {phone, modal, act, cap}]
const SCREENS = [
  ['examples', 'chef', '/app/bookings', {}],
  ['today', 'chef', '/app', { phone: true }],
  ['calendar-month', 'chef', '/app/calendar', { phone: true }],
  ['calendar-week', 'chef', '/app/calendar', { act: click('[data-view="week"]') }],
  ['calendar-job', 'chef', `/app/calendar?job=${info.job}`, { phone: true, modal: true, after: click('[data-view="month"]') }],
  ['services', 'chef', '/app/calendar?tab=services', { phone: true }],
  ['phone', 'chef', '/app/calendar?tab=phone', {}],
  ['standing', 'chef', '/app/standing', { phone: true }],
  ['preorders', 'chef', '/app/preorders', { phone: true }],
  ['clients', 'chef', '/app/clients', { phone: true }],
  ['tasks', 'chef', '/app/tasks', { phone: true }],
  ['finance', 'chef', '/app/finance', {}],
  ['invoices', 'chef', '/app/finance?tab=invoices', { phone: true }],
  ['invoice-editor', 'chef', `/app/finance?tab=invoices&invoice=${info.invoice_draft}`, { phone: true, modal: true }],
  ['quotes', 'chef', '/app/finance?tab=quotes', {}],
  ['expenses', 'chef', '/app/finance?tab=expenses', {}],
  ['guide', 'chef', '/app/guide', {}],
  ['dashboard', 'chef', '/app/dashboard', { phone: true }],
  ['bookings', 'chef', '/app/bookings', { phone: true }],
  ['pipeline', 'chef', '/app/bookings?view=pipeline', {}],
  ['booking', 'chef', `/app/bookings/${info.booking}`, { phone: true }],
  ['booking-money', 'chef', `/app/bookings/${info.booking}`, { act: tab('Money') }],
  ['booking-shopping', 'chef', `/app/bookings/${info.booking}`, { act: tab('Shopping') }],
  ['booking-orders', 'chef', `/app/bookings/${info.booking}`, { act: tab('Orders') }],
  ['booking-tasks', 'chef', `/app/bookings/${info.booking}`, { act: tab('Tasks') }],
  ['booking-route', 'chef', `/app/bookings/${info.booking}`, { act: tab('Route') }],
  ['booking-packing', 'chef', `/app/bookings/${info.booking}`, { act: tab('Packing') }],
  ['booking-designs', 'chef', `/app/bookings/${info.booking}`, { act: tab('Designs') }],
  ['tastings', 'chef', '/app/tastings', {}],
  ['routes', 'chef', '/app/routes', {}],
  ['team', 'chef', '/app/team', {}],
  ['menus', 'chef', '/app/menus', { phone: true }],
  ['recipes', 'chef', '/app/recipes', { phone: true }],
  ['allergens', 'chef', '/app/allergens', {}],
  ['inventory', 'chef', '/app/inventory', {}],
  ['shopping', 'chef', '/app/shopping', { phone: true }],
  ['orders', 'chef', '/app/orders', {}],
  ['suppliers', 'chef', '/app/suppliers', {}],
  ['packing', 'chef', '/app/packing', { phone: true }],
  ['reviews', 'chef', '/app/reviews', {}],
  ['designs', 'chef', '/app/designs', {}],
  ['ideas', 'chef', '/app/ideas', {}],
  ['support', 'chef', '/app/support', { cap: 2600 }],
  ['settings-profile', 'chef', '/app/settings', { phone: true }],
  ['settings-business', 'chef', '/app/settings/business', {}],
  ['settings-invoices', 'chef', '/app/settings/invoices', {}],
  ['settings-security', 'chef', '/app/settings/security', {}],
  ['settings-appearance', 'chef', '/app/settings/appearance', {}],
  ['settings-membership', 'chef', '/app/settings/membership', {}],
  ['settings-integrations', 'chef', '/app/settings/integrations', {}],
  ['settings-recycle', 'chef', '/app/settings/recycle', {}],
  ['settings-about', 'chef', '/app/settings/about', {}],
  ['your-menu', 'admin', '/app', {}],
  ['admin', 'admin', '/app/admin', {}],
  ['admin-chefs', 'admin', '/app/admin', { act: tab('Chefs') }],
  ['admin-onboarding', 'admin', '/app/admin', { act: tab('Onboarding') }],
  ['admin-founders', 'admin', '/app/admin', { act: tab('Founders') }],
  ['admin-payments', 'admin', '/app/admin', { act: tab('Payments') }],
  ['admin-support', 'admin', '/app/admin', { act: tab('Support') }],
  ['admin-showcase', 'admin', '/app/admin', { act: tab('Showcase') }],
  ['admin-pricing', 'admin', '/app/admin', { act: tab('Pricing') }],
  ['landing', 'none', '/', { phone: true, cap: 3400 }],
  ['faq', 'none', '/faq', {}],
  ['terms', 'none', '/terms', { cap: 2000 }],
  ['privacy', 'none', '/privacy', { cap: 2000 }],
  ['login', 'none', '/login', { phone: true }],
  ['register', 'none', '/register', {}],
  ['forgot', 'none', '/forgot-password', {}],
  ['founders-invite', 'none', `/founders/${info.founders_code}`, { phone: true }],
  ['onboarding', 'pending', '/onboarding', { phone: true }],
  ['public-invoice', 'none', `/i/${info.share}`, { phone: true }],
  ['public-receipt', 'none', `/i/${info.share}/receipt`, {}],
  ['public-quote', 'none', `/q/${info.quote}`, {}],
  ['preorder-receipt', 'none', `/r/${info.receipt}`, {}],
  ['enquiry-form', 'none', `/enquire/${info.enquiry_token}`, { phone: true }],
]

;(async () => {
  const login = async (email, password) => (await (await fetch(`${BASE}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) })).json()).token
  const tokens = {
    chef: await login('chef@demo.kitchen', 'demo12345'),
    admin: await login('admin@creatistecommand.com', 'admin12345'),
    pending: await login(info.pending_email, info.pending_password),
    none: '',
  }
  const b = await chromium.launch({ args: ['--lang=en-GB'] })
  const errors = []
  const shoot = async (id, account, url, opts, mobile) => {
    const view = mobile ? { width: 390, height: opts.modal ? 1500 : 844 } : { width: 1280, height: opts.modal ? 1600 : 900 }
    const ctx = await b.newContext({ viewport: view, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile, locale: 'en-GB', timezoneId: 'Europe/London' })
    await ctx.addInitScript(([t, cal]) => { try { if (t) localStorage.setItem('cc_token', t); localStorage.setItem('cc_cal_view', cal) } catch {} }, [tokens[account], 'month'])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errors.push(`${id}: ${e}`))
    await p.goto(BASE + url, { waitUntil: 'networkidle' }).catch(() => {})
    await p.waitForTimeout(900)
    if (opts.act) await opts.act(p).catch((e) => errors.push(`${id} act: ${e.message.split('\n')[0]}`))
    await p.waitForTimeout(500)
    const cap = mobile ? Math.min(opts.cap || 2200, 2400) : (opts.cap || 2600)
    const file = path.join(OUT, `${id}-${mobile ? 'm' : 'd'}.png`)
    if (opts.modal) await p.screenshot({ path: file })
    else {
      const h = await p.evaluate(() => Math.max(document.documentElement.scrollHeight, document.body.scrollHeight))
      await p.screenshot({ path: file, fullPage: true, clip: { x: 0, y: 0, width: view.width, height: Math.min(h, cap) } })
    }
    if (opts.after) await opts.after(p).catch(() => {})
    await ctx.close()
  }
  for (const [id, account, url, opts] of SCREENS) {
    await shoot(id, account, url, opts, false)
    if (opts.phone) await shoot(id, account, url, opts, true)
    if (id === 'examples') {   // from here on, the worked-example cards are hidden, as on her own account
      await fetch(`${BASE}/api/auth/me`, { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.chef}` }, body: JSON.stringify({ examples_hidden: ['all'] }) })
    }
    process.stdout.write(`${id} `)
  }
  await b.close()
  console.log(`\n${fs.readdirSync(OUT).length} screenshots; page errors: ${errors.length ? errors.join(' | ') : 'none'}`)
})()
