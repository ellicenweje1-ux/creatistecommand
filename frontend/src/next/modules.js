/* The new Command's tools. Four places are always there; every other tool is switched on or off by the business owner
   (More → Your tools, or the second step of setting up). Off means gone from the menus, pages and lists, not tucked away.
   Keep the keys in step with backend/app/routers/nextapp.py (CORE, TOOLS). `to` = the page the tool opens from More. */

export const MODS = [
  { k: 'today', g: 'Always on', n: 'Today', d: 'Your day at a glance, with a jot pad', i: 'sun', core: true },
  { k: 'enquiries', g: 'Always on', n: 'Enquiries', d: 'Every enquiry from your website, in one clear inbox', i: 'inbox', core: true },
  { k: 'diary', g: 'Always on', n: 'Diary', d: 'Every job, shop day and prep day on one calendar', i: 'calendar', core: true },
  { k: 'clients', g: 'Always on', n: 'Clients', d: 'Each client with their dates, jobs and invoices', i: 'users', core: true },

  { k: 'requests', g: 'Get booked', n: 'Date requests', d: 'Regular clients ask to hold dates on your website', i: 'flag' },
  { k: 'orders', g: 'Get booked', n: 'Order pages', d: 'Pre-orders like Clean Dream and the Christmas trays', i: 'bag', to: '/app/preorders', min: 2 },
  { k: 'quotes', g: 'Get booked', n: 'Quotes', d: 'A quote the client approves on their phone', i: 'doc', to: '/app/finance?tab=quotes', min: 3, owner: true },
  { k: 'reviews', g: 'Get booked', n: 'Reviews', d: 'Approve client reviews before they show on your site', i: 'star', to: '/app/reviews', min: 2 },
  { k: 'tastings', g: 'Get booked', n: 'Tastings', d: 'Book and track menu tastings', i: 'fork', to: '/app/tastings', min: 2 },

  { k: 'invoices', g: 'Get paid', n: 'Invoices', d: 'Built from your menu, sent, and marked paid', i: 'coins', to: '/app/money', min: 2, owner: true },
  { k: 'standing', g: 'Get paid', n: 'Paid & booked', d: 'Who has paid, who has a date, and what doesn’t match', i: 'checks', to: '/app/standing', min: 2, owner: true },
  { k: 'deposits', g: 'Get paid', n: 'Deposits', d: 'Hold a date with a deposit, taken off the invoice', i: 'lock' },
  { k: 'receipts', g: 'Get paid', n: 'Receipts', d: 'A designed receipt once the money lands', i: 'doc' },
  { k: 'expenses', g: 'Get paid', n: 'Expenses', d: 'What you spend (shop receipts, petrol, kit) and your profit, on the Money page', i: 'coins', to: '/app/money', min: 2, owner: true },

  { k: 'days', g: 'Get ready', n: 'Shop & prep days', d: 'Every job gets its shop, prep and delivery days', i: 'calendar' },
  { k: 'shopping', g: 'Get ready', n: 'Shopping lists', d: 'Type as you go, with suggestions from the menu', i: 'cart', to: '/app/shopping' },
  { k: 'route', g: 'Get ready', n: 'Shop route', d: 'Your shops in order, opened in Google Maps', i: 'map' },
  { k: 'prep', g: 'Get ready', n: 'Prep lists & cook days', d: 'What to do for each job, and a running order for batch mornings', i: 'knife' },
  { k: 'packing', g: 'Get ready', n: 'Packing lists', d: 'Kit to load for events', i: 'box', to: '/app/packing' },
  { k: 'recipes', g: 'Get ready', n: 'Recipes', d: 'Recipe sheets that feed your shopping suggestions', i: 'book', to: '/app/recipes' },
  { k: 'menus', g: 'Get ready', n: 'Menus', d: 'Set menus and price lists, suggested on invoices', i: 'doc', to: '/app/menus' },
  { k: 'allergens', g: 'Get ready', n: 'Allergen sheet', d: 'The 14 allergens for any menu, ready to print', i: 'grid', to: '/app/allergens' },
  { k: 'stock', g: 'Get ready', n: 'Stock', d: 'What you have in, with use-by dates', i: 'box', to: '/app/inventory' },
  { k: 'suppliers', g: 'Get ready', n: 'Supplier prices', d: 'Your shops and your price book', i: 'tag', to: '/app/suppliers', min: 2 },

  { k: 'phone', g: 'Run the business', n: 'Phone calendar', d: 'Jobs and shop days on your iPhone calendar, in colour', i: 'mobile', to: '/app/phone' },
  { k: 'notify', g: 'Run the business', n: 'Notifications', d: 'A ping for enquiries, orders and reminders', i: 'bell', to: '/app/phone' },
  { k: 'mise', g: 'Run the business', n: 'Mise, the assistant', d: 'Tell it in plain words: “Jade paid £86.50”', i: 'sparkle' },
  { k: 'todos', g: 'Run the business', n: 'To-dos', d: 'Your own list, with reminders before they’re due', i: 'checks', to: '/app/tasks' },
  { k: 'team', g: 'Run the business', n: 'Team', d: 'Staff logins and rotas', i: 'users', to: '/app/team', min: 3, owner: true },
  { k: 'designs', g: 'Run the business', n: 'Design studio', d: 'Menus, labels and flyers', i: 'pen', to: '/app/designs', min: 2 },
  { k: 'ideas', g: 'Run the business', n: 'Ideas board', d: 'Dishes and plans for later', i: 'bulb', to: '/app/ideas' },
  { k: 'insights', g: 'Run the business', n: 'Insights', d: 'Takings month by month and by service, on the Money page', i: 'pulse', to: '/app/money', min: 2, owner: true },
]
export const BY_KEY = Object.fromEntries(MODS.map((m) => [m.k, m]))
export const GROUPS = [...new Set(MODS.map((m) => m.g))]

const MINE = ['requests', 'orders', 'reviews', 'invoices', 'standing', 'deposits', 'receipts', 'expenses', 'days', 'shopping', 'route', 'prep', 'phone', 'notify', 'mise', 'todos', 'insights']
export const PRESETS = [
  { id: 'creatiste', n: 'The Creatiste Catering', on: MINE, owner: true },
  { id: 'chef', n: 'Private chef', on: ['invoices', 'deposits', 'receipts', 'days', 'shopping', 'prep', 'requests', 'recipes', 'allergens', 'phone', 'todos'] },
  { id: 'caterer', n: 'Caterer', on: ['invoices', 'standing', 'deposits', 'receipts', 'quotes', 'days', 'shopping', 'route', 'prep', 'packing', 'allergens', 'team', 'reviews', 'phone'] },
  { id: 'mealprep', n: 'Meal prep', on: ['invoices', 'receipts', 'orders', 'requests', 'days', 'shopping', 'route', 'prep', 'stock', 'suppliers', 'phone'] },
  { id: 'bakery', n: 'Bakery & cakes', on: ['invoices', 'receipts', 'orders', 'deposits', 'days', 'shopping', 'prep', 'allergens', 'designs'] },
  { id: 'popup', n: 'Pop-ups & street food', on: ['orders', 'invoices', 'shopping', 'prep', 'packing', 'reviews', 'designs'] },
]

/* The website parts the new Command links to (More → Your website). */
export const SITE_PARTS = [
  { k: 'form', n: 'Enquiry form', icon: 'inbox' },
  { k: 'menu', n: 'Menus & price list', icon: 'doc' },
  { k: 'services', n: 'Services', icon: 'calendar' },
  { k: 'reserve', n: 'Reserve your date', icon: 'flag' },
  { k: 'ordering', n: 'Order pages', icon: 'bag' },
  { k: 'reviews', n: 'Reviews', icon: 'star' },
]

const planLevel = (user) => (user?.role === 'admin' ? 3 : user?.plan_level ?? 1)

/* Is the business running the new Command? */
export const isNew = (user) => user?.modules?.mode === 'new'

/* Is a tool switched on (and allowed by the plan, and visible to this login)? Core places are always on. With no saved
   choice yet (setting up), the preset that fits is used. */
export function toolOn(user, k) {
  const m = BY_KEY[k]
  if (!m) return false
  if (m.core) return true
  if (m.owner && user?.is_staff) return false
  if (m.min && planLevel(user) < m.min) return false
  const on = user?.modules?.on
  return Array.isArray(on) ? on.includes(k) : defaultOn(user).includes(k)
}

export function defaultOn(user) {
  const p = presetFor(user)
  return p ? p.on : []
}

export function presetFor(user) {
  const owner = user?.role === 'admin'
  return owner ? PRESETS[0] : PRESETS[1]
}

/* Presets this account can pick from (her own business preset only on her account). */
export const presetsFor = (user) => PRESETS.filter((p) => !p.owner || user?.role === 'admin')

export const lockedByPlan = (user, m) => !!(m.min && planLevel(user) < m.min)

/* The switched-on tools that open a page, one entry per page (phone calendar + notifications share one; invoices,
   expenses and insights are all the Money page), named as the page is. */
export function toolPages(user) {
  const seen = new Set()
  const out = []
  MODS.filter((m) => !m.core && m.to && toolOn(user, m.k)).forEach((m) => {
    if (seen.has(m.to)) return
    seen.add(m.to)
    const name = m.to === '/app/money' ? 'Money' : m.to === '/app/phone' ? 'Phone & notifications' : m.n
    out.push({ ...m, n: name })
  })
  return out
}
