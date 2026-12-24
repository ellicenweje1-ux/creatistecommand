/* ─────────────────────────────────────────────────────────────────────────────
   The Creatiste Catering. All site copy and settings live here.
   Edit words in this file; the pages read from it. Lines marked "TODO Ellice"
   are placeholders waiting on her. House style: no em dashes in copy.
   ───────────────────────────────────────────────────────────────────────────── */

export const SETTINGS = {
  // Pricing stays private by default. Flip to true to show the "from" figures set on services below.
  showFromPrices: false,
  // Where the enquiry form and the Clean Dream order page talk to The Creatiste Command.
  apiBase: (import.meta.env.VITE_API_BASE || '').replace(/\/$/, ''),
  enquiryToken: import.meta.env.VITE_ENQUIRY_TOKEN || '',
}

export const CONTACT = {
  email: 'enquiries@thecreatistecatering.com',
  phone: '07471 081237',
  instagram: 'thecreatistecatering',
  tiktok: 'thecreatistecatering',
  linktree: 'https://linktr.ee/thecreatistecatering', // TODO Ellice: confirm the Linktree URL
  whatsapp: '447471081237', // the number from the Clean Dream menu, in international digits
  area: 'Based in West London, serving all areas in London, Berkshire, Surrey and surrounding areas',
}

/* The main menu. Each title opens a dropdown of that page's sections (desktop: hover; phone: tap the +).
   Sub-links point at section ids on the page, so adding a section here means giving it that id. */
export const NAV_MENU = [
  { to: '/personal-chef', label: 'Personal Chef', sub: [
    { to: '/personal-chef#batchfully-made', label: 'Batchfully Made' },
    { to: '/personal-chef#the-home-edit', label: 'The Home Edit' },
    { to: '/personal-chef#sorted-and-served', label: 'Sorted & Served' },
    { to: '/enquire?lane=personal-chef', label: 'Enquire' },
  ] },
  { to: '/private-catering', label: 'Private Catering', sub: [
    { to: '/private-catering#how-its-served', label: 'How it’s served' },
    { to: '/private-catering#corporate-curations', label: 'Corporate Curations' },
    { to: '/private-catering#private-and-personal', label: 'Private & Personal' },
    { to: '/private-catering#the-creatiste-table', label: 'The Creatiste Table' },
    { to: '/enquire?lane=private-catering', label: 'Enquire' },
  ] },
  { to: '/the-loaded-bar', label: 'The Loaded Bar', sub: [
    { to: '/the-loaded-bar#included', label: 'What’s included' },
    { to: '/the-loaded-bar#menu', label: 'The bowl menus' },
    { to: '/the-loaded-bar#requirements', label: 'Information & requirements' },
    { to: '/docs/the-loaded-bar.pdf', label: 'Grab the brochure', external: true },
  ] },
  { to: '/the-menus', label: 'Menus', sub: [
    { to: '/the-menus#personal-chef', label: 'Personal chef' },
    { to: '/the-menus#private-catering', label: 'Private catering' },
    { to: '/the-menus#lunch-service', label: 'Lunch service' },
  ] },
  { to: '/whats-up', label: 'What’s Up With Us?', sub: [
    { to: '/whats-up#weekday-lunch-service', label: 'Clean Dream · weekday lunch' },
    { to: '/cleandream', label: 'Order Clean Dream' },
    { to: '/whats-up#pop-up', label: 'Pop-ups & events' },
    { to: '/christmas', label: 'Pre-order Christmas trays', until: '2026-12-17' },
    { to: '/soulfood', label: 'Pre-order Soulfood Friday', until: '2026-11-20' },
    { to: '/whats-up#past-events', label: 'Past events' },
    { to: '/whats-up#availability', label: 'Our availability' },
    { to: '/whats-up#careers', label: 'Careers' },
  ] },
  { to: '/portfolio', label: 'Our Portfolio', sub: [
    { to: '/portfolio#selected-work', label: 'Selected work' },
    { to: '/portfolio#gallery', label: 'The Gallery' },
    { to: '/portfolio#testimonials', label: 'Client testimonials' },
    { to: '/portfolio#leave-a-review', label: 'Leave us a review' },
  ] },
  { to: '/the-chef', label: 'About the Chef', sub: [
    { to: '/the-chef#about-me', label: 'About me' },
    { to: '/the-chef#specialisms', label: 'Specialisms & profile' },
    { to: '/the-chef#accreditations', label: 'Accreditations & certificates' },
    { to: '/creatiste-command', label: 'Creatiste Command · our kitchen software' },
  ] },
]

/* The Creatiste Command: the management platform Ellice built, which this business runs on.
   A landing page for other chefs and caterers, with a "Try it now" into the platform itself. */
export const COMMAND = {
  url: 'https://creatistecommand.onrender.com',
  tryUrl: 'https://creatistecommand.onrender.com/register',
  introUrl: 'https://creatistecommand.onrender.com/',
  eyebrow: 'For chefs & caterers',
  title: 'The Creatiste Command',
  strap: 'The platform we built to run our own kitchen.',
  intro: 'Every enquiry on this site, every Clean Dream order, every review and the live availability calendar runs through The Creatiste Command: the all-in-one management platform founded by our chef, Ellice Nweje, for private chefs, caterers and all culinary professionals. We use it every day to manage our kitchen, and now you can too.',
  photo: '/photos/prep-labelled.jpg',
  tagline: 'Flavour. Freedom. Finesse. Now for your business as well as your food.',
  useTitle: 'How we use it, every week.',
  uses: [
    ['Enquiries land in a pipeline', 'The Enquire Now form on this site lands straight in our bookings pipeline: enquiry, quoted, confirmed, in prep. Nothing gets lost in an inbox.'],
    ['Quotes and invoices in our branding', 'Menus become quotes, quotes become invoices, invoices send receipts. Deposits, bank details, grocery receipts and our own numbering, all in one place.'],
    ['Clean Dream orders, priced and recorded', 'The order page you see at thecreatistecatering.com/cleandream is powered by Command: every bowl is priced server-side, every paid order becomes a booking on our calendar.'],
    ['The diary and the public calendar', 'Our availability calendar on What’s Up With Us reads from the Command diary: standing commitments, prep days and booking rules decide which dates show as open.'],
    ['Shopping, prep and packing from the menu', 'Each event has its own shopping list, prep tasks, supplier route and packing list, built from the menu, with drag-to-reorder checklists on the phone.'],
    ['Reviews, approved by us', 'The review form on Our Portfolio goes to Command for approval before it shows here. Customers can sign in to see their orders and enquiries.'],
  ],
  featuresTitle: 'What’s inside.',
  features: [
    ['Bookings & clients', 'Every event from enquiry to final presentation, with the client, the menu, the money and the prep in one place.'],
    ['Menus & recipes', 'Set menus with PDFs, recipe sheets, serving sizes and a 14-allergen matrix that prints as an FSA-style table.'],
    ['Quotes, invoices & receipts', 'Branded documents with approval links, deposits, receipts and your own number format.'],
    ['Shopping, suppliers & routes', 'A price book per supplier, shopping lists that become route stops, and packing lists for the van.'],
    ['Diary & availability', 'Rules by booking type, prep days, days off, and a public availability calendar for your own website.'],
    ['Pre-orders & reviews', 'Take paid pre-orders for a lunch service or pop-up, and approve customer reviews before they show on your site.'],
    ['Mise, your AI sous-chef', 'Named for mise en place: drafts shopping lists, prep plans and recipe sheets from a menu, when you ask.'],
    ['Works offline on your phone', 'Installs as an app, keeps working with no signal in the kitchen or the van, and syncs when you are back online.'],
  ],
  trialTitle: 'Try it now.',
  trialBody: 'Start with a free trial, no card needed for the trial. Every new account begins with a short onboarding call so you are set up properly from day one.',
  tryLabel: 'Try it now',
  introLabel: 'Watch the one-minute intro',
  note: 'The Creatiste Command is a separate product from The Creatiste Catering, run by the same founder.',
}

export const HOURS = [
  { label: 'Client enquiries & consultations', value: 'Mon to Fri, 9:00am to 6:00pm' },
  { label: 'Personal chef bookings', value: 'Sun to Thurs' },
  { label: 'Private catering bookings', value: 'Mon to Sun, by request' },
]

export const HERO = {
  eyebrow: 'The Creatiste Catering',
  title: ['The Art of Premium,', 'Bespoke Catering'],
  sub: 'Providing culinary-crafted, flavour-forward, hearty meals tailored to your home, workload or your milestone moment.',
  strip: 'Personal Chef · Private Catering Services · Brand-led Pop-ups & Food Activations',
  photo: '/photos/serving-bowl.jpg',
  /* The hero slideshow: highlight images that crossfade every few seconds. Order matters; the first is the poster. */
  slides: [
    { src: '/photos/serving-bowl.jpg', pos: '70% 30%' },
    { src: '/photos/kasa-dinner.jpg', pos: '50% 40%' },
    { src: '/photos/plated-steak.jpg', pos: '50% 50%' },
    { src: '/photos/g4-buffet.jpg', pos: '50% 60%' },
    { src: '/photos/clean-dream-boxes.jpg', pos: '50% 50%' },
    { src: '/photos/canapes-terrazzo.jpg', pos: '50% 55%' },
  ],
  interval: 6000,
}

export const ABOUT = {
  eyebrow: 'About',
  title: 'Flavour. Freedom. Finesse.',
  tagline: 'Curated for the Committed.',
  body: 'The Creatiste Catering is a new-age personal chef and private catering service. It is designed to bridge the gap between busy lifestyles and hearty, flavourful home-cooked food, all curated with premium, chef-level flair.',
  pillars: [
    { k: 'Flavour', v: 'Flavour-forward food curated to your exact tastes and requirements, with premium ingredients so your plates are full of vibrant colours and textures.' },
    { k: 'Freedom', v: 'Putting crucial time back into the client’s day by handling planning, shopping, prepping, cooking, and cleaning.' },
    { k: 'Finesse', v: 'Providing a seamless service where every element, from the menu to the packaging, reflects creativity and refinement.' },
  ],
  photos: ['/photos/buffet-ellice.jpg', '/photos/jollof-box.jpg'],
}

export const MISSION = {
  eyebrow: 'What we do',
  title: 'No two days look the same with us.',
  body: 'Our mission is to bridge the gap between busy lifestyles and nourishing meals, giving you freedom to eat well, without compromise.',
}

/* The Home Edit packages, from the package options document. Labour is billed at £23 per hour;
   weekly figures are indicative and confirmed at consultation. Groceries are paid at cost by the client. */
export const HOME_EDIT_PACKAGES = {
  rate: 23,
  docUrl: '/docs/the-home-edit-packages.pdf',
  /* Four key packages (Ellice: fewer choices). The Midweek Dinner and The Twice Weekly were retired from the site;
     anything in between is shaped at consultation. */
  items: [
    { n: '01', name: 'The Full Table', cover: 'Five days, breakfast, lunch & dinner', weekly: 690, hours: '30 hours a week, around 6 hours on site a day', body: 'Every meal handled, Monday to Friday. You never have to think about food.' },
    { n: '02', name: 'The Daily Dinner', cover: 'Five days, dinner', weekly: 287.5, hours: '12.5 hours a week, around 2.5 hours an evening', body: 'A fresh dinner every weekday evening, served hot or stored for later.' },
    { n: '03', name: 'The Half Week', cover: 'Three days, lunch & dinner', weekly: 276, hours: '12 hours a week, around 4 hours on site a day', body: 'Lunch and dinner covered on three chosen days.' },
    { n: '04', name: 'The Prep Day', cover: 'One full day, five days of meals batch-prepped in house', weekly: 184, hours: 'One full day of around 8 hours', body: 'One full day in your kitchen preparing the week’s meals, fridge-ready and labelled, with that evening’s dinner served hot and fresh. The lowest cost per meal across all packages.' },
  ],
  week: [
    ['Menu design', 'A fresh weekly menu curated around your tastes and dietary needs.'],
    ['Invoicing', 'The week’s invoice sent and settled ahead of service.'],
    ['Shopping ordered', 'The full grocery order arranged and delivered to the door.'],
    ['Cook day', 'Everything cooked fresh on site, served hot or portioned and stored, whatever suits your day.'],
    ['Meals stored', 'Remaining portions labelled and stored fridge-ready.'],
    ['Clean down', 'The kitchen left spotless after every visit.'],
  ],
  goodToKnow: [
    'Dietary requirements, such as halal, allergies and dislikes, are submitted at the very start and shape every menu.',
    'Every meal served includes a dessert or snack option, or a fresh juice.',
    'Groceries are paid at cost, directly by you. The weekly service fee covering menu design, the shopping list, equipment and travel is agreed at consultation.',
  ],
}

/* Recommended starting budgets shown on the enquiry form, by service and billing frequency.
   TODO Ellice: confirm these figures. Home Edit figures follow the lightest package (The Prep Day). */
/* All budgets are weekly (Ellice: more standardised). The Home Edit figure is read from the packages
   so it can never disagree with the package guide. */
export const RECOMMENDED_BUDGET = {
  'Batchfully Made': '£55 to £70 a week',
  'The Home Edit': `from £${Math.min(...HOME_EDIT_PACKAGES.items.map((p) => p.weekly)).toLocaleString('en-GB')} a week for the lightest package (${HOME_EDIT_PACKAGES.items.reduce((a, b) => (a.weekly <= b.weekly ? a : b)).name}) to £${Math.max(...HOME_EDIT_PACKAGES.items.map((p) => p.weekly)).toLocaleString('en-GB')} for ${HOME_EDIT_PACKAGES.items.reduce((a, b) => (a.weekly >= b.weekly ? a : b)).name}`,
  'Sorted & Served': 'from £46 per order (two hours of labour; you order the ingredients to us, we cook and deliver)',
}

export const PERSONAL_CHEF = {
  slug: 'personal-chef',
  name: 'Personal Chef Services',
  short: 'Personal Chef',
  intro: 'For clients who are committed to their ambitious lifestyles, but not always to their food. Weekly, by demand, or whenever the week gets away from you.',
  services: [
    {
      slug: 'batchfully-made',
      name: 'Batchfully Made',
      strap: 'Batch-cooked components, dropped to your door.',
      body: 'Freshly batched and prepared meal components curated around your food focuses, from proteins to sides to sauces. Delivered portioned to perfection so you can plate your meals, your way.',
      includes: [
        'Individually priced batch containers in two sizes, 32oz and 58oz per component',
        'Curated from a standard dish list, or built around your requests',
        'Delivered chilled and labelled, ready to dish up through the week',
        'Weekly or ad hoc, with no subscription and no commitment beyond the batch',
      ],
      note: 'Component-based batch prep in 32oz and 58oz containers, built around your preferences. Not on the menu? Let us know, we’ll make it and add it.',
      docUrl: '/docs/batchfully-made-price-list.pdf', docLabel: 'Download the price list',
      photo: '/photos/batch-containers.jpg',
    },
    {
      slug: 'the-home-edit',
      name: 'The Home Edit',
      strap: 'In-home personal chef service.',
      body: 'In-house personal chef service where all meals are cooked and served fresh in the comfort of your home, covering breakfast, lunch, dinner and even the snacks in between, enough to fuel your day and perfectly store the rest to fulfil your week ahead.',
      includes: [
        'All-inclusive: planning, shopping, travel, cooking, packaging and cleaning',
        'Fresh meals served hot on the day, the rest packaged for the week ahead',
        'Ingredients sourced and bought on your behalf',
        'Six set packages, from one prep day a week to every weekday meal',
      ],
      packages: true,
      photo: '/photos/batch-salmon.jpg',
    },
    {
      slug: 'sorted-and-served',
      name: 'Sorted & Served',
      strap: 'Your ingredients, our hands. Portioned to your preference.',
      body: 'A mid-range service to provide the perfect balance between our personal chef services: you simply provide the ingredients, we do the cooking. We prep and portion to your preference, and deliver straight to you.',
      includes: [
        'Labour-only pricing, you supply the ingredients',
        'Cooked, portioned into batch containers and delivered',
        'Ideal for regular weekly clients who like to do their own shop',
        'The same chef-level standard, a simpler process',
      ],
      photo: '/photos/prep-labelled.jpg',
    },
  ],
}

/* Private catering: two event types, both served live from The Loaded Bar station. */
export const PRIVATE_CATERING = {
  slug: 'private-catering',
  name: 'Private Catering Services',
  short: 'Private Catering',
  intro: 'Two kinds of occasion, one way of serving. Every private catering booking is cooked and served in the room from The Loaded Bar, our portable hot food station. No foil trays dropped at the door.',
  howServed: {
    eyebrow: 'How it’s served',
    title: 'The Loaded Bar comes to you.',
    body: 'A live, chef-run station serving customisable loaded bowls. Guests build their own from a base, proteins, toppings, a side and sauces, and everything is set up and cleared away by us. The full details, menu and brochure live on its own page.',
    link: '/the-loaded-bar',
  },
  services: [
    {
      slug: 'corporate-curations',
      name: 'Corporate Curations',
      strap: 'Offices, launches and client-facing moments.',
      body: 'The CC Loaded Bar brought into your office, launch or client-facing moment, with menus tailored to the room and served hot and fresh, so your team stays fuelled and focused.',
      includes: ['Team lunches, launches and away days', 'Served live from The Loaded Bar', 'Dietary needs labelled and handled'],
      menuId: 'corporate',
      photo: '/photos/bowls-table.jpg',
    },
    {
      slug: 'private-and-personal',
      name: 'Private & Personal',
      strap: 'Birthdays, anniversaries and intimate gatherings.',
      body: 'The CC Loaded Bar for birthdays, anniversaries and intimate gatherings, with food catered hot and served beautifully, so your guests remember the food when they think of your special day.',
      includes: ['Intimate gatherings in large homes and private spaces', 'Hot, served live, never a tray drop', 'Menus built around the occasion'],
      menuId: 'personal',
      photo: '/photos/buffet-ellice.jpg',
    },
    {
      slug: 'the-creatiste-table',
      name: 'The Creatiste Table',
      strap: 'A dedicated private chef experience, by special request only.',
      body: 'A highly exclusive and dedicated private chef experience for your bespoke event, with beautifully curated dishes, so hosts stay present while we run the kitchen with precision. For tables starting at 5 guests to 12 max.',
      includes: ['By special request only', 'A seasonal menu, priced per head', 'Courses tailored to dietary requirements and preferences', 'Tables from 5 guests to 12 max'],
      special: true,
      tableMenu: true,
      photo: '/photos/kasa-dinner.jpg',
    },
  ],
}

/* The Creatiste Table set menu (seasonal). Generalised from the printed menu. */
export const TABLE_MENU = {
  title: 'The Creatiste Table',
  season: 'Autumn menu', // TODO Ellice: season label
  perHead: '£43',
  perHeadNote: 'Travel fee and staffing may be charged, subject to final consultation.',
  courses: [
    { name: 'On arrival', dishes: [{ d: 'Marinated olives, stuffed mini peppers, glazed sausage bites' }] },
    { name: 'Starter', note: 'Served sharing style with warm rosemary focaccia', dishes: [
      { d: 'Burrata plate with fresh tomatoes, balsamic, extra virgin olive oil, chilli flakes', tag: 'V' },
      { d: 'Roasted aubergine and red pepper dip with pomegranate, crispy onions and fresh herbs', tag: 'VG' },
      { d: 'Caesar salad with crispy calamari' },
    ] },
    { name: 'Main', dishes: [{ d: 'Spiced fruit braised duck leg, on creamy butter bean orzo, charred purple sprouting broccoli, garlic and herb pangrattato, with charred lemon' }] },
    { name: 'Dessert', dishes: [{ d: 'Cardamom and orange tiramisu, finished with rose petals and pistachio' }] },
  ],
  footer: 'Vegan, nut-free and gluten-free plates available upon request',
  docUrl: '/docs/the-creatiste-table-menu.pdf',
}

export const LOADED_BAR = {
  eyebrow: 'The CC Loaded Bar',
  title: 'The Loaded Bar',
  sub: 'Experience a live hot food station at your next event.',
  body: 'Customisable loaded bowls, endless combinations, and a premium catering experience.',
  from: '£19 per head',
  photo: '/photos/loaded-bar.png', // the station exactly as Ellice supplied it (with its glow), placed on plain black
  included: {
    title: 'What’s included',
    intro: 'Bring the excitement of a live, chef-curated hot food station to your celebration. The Loaded Bar serves customisable loaded bowls so every guest can build something they love.',
    line: 'Our service is sleek, compact, and built for almost any venue.',
    items: [
      ['2-hour live service', 'a catered hot food station run by our qualified catering team.'],
      ['Fully customisable', 'your choice of 1 bowl base, 2 proteins, 6 toppings, 1 side, and 3 sauces or seasonings.'],
      ['Endless combinations', 'guests create fully personalised bowls.'],
      ['Professional setup', 'full setup and breakdown, with a custom printed menu and component name cards.'],
      ['Complete essentials', 'disposable 1.5L bowls, cutlery and napkins, with allergen labelling and food safety compliance.'],
      ['Upgrades', 'personalised bowl branding, and cart branding tailored to your event.'],
    ],
  },
  /* Two bowl menus from the brochure: one for corporate bookings, one for private. The Loaded Bar page
     toggles between them; each Private Catering service shows its own. */
  menu: {
    title: 'The bowl menus',
    menus: [
      { id: 'corporate', name: 'Corporate Curations', groups: [
        { name: 'Base', pick: 'choose one', items: ['Seasoned rice', 'Sweet potato mash', 'Spring mix', 'Creamy mac & cheese (+£1.50 per head)', 'Roasted tomato & red pepper bulgur', 'Cubed roasted red potatoes'], extra: 'Add one additional base: +£2.50 per head' },
        { name: 'Protein', pick: 'choose two', items: ['Sweet chilli chicken thigh', 'Stewed pepper steak', 'Baked teriyaki salmon bites', 'Blackened Cajun prawns', 'Roasted Med vegetables with grilled halloumi (V)', 'Honey harissa roasted chickpeas & sweet potato (VG)', 'Fried tofu bites (VG)'], extra: 'Add one additional protein: +£4 per head' },
        { name: 'Toppings', pick: 'choose six', items: ['Crispy onions', 'Red onion', 'Sweetcorn', 'Cucumber', 'Tomato', 'Pickled pink slaw', 'Sliced jalapeños', 'Fresh coriander', 'Fresh parsley', 'Grated Padano cheese', 'Pomegranate', 'Crumbled feta (+£0.50 per head)', 'Smashed avocado (+£0.80 per head)'] },
        { name: 'Sauce & seasoning', pick: 'choose three', items: ['Garlic white sauce', 'Sweet chilli BBQ', 'Hot honey', 'Balsamic glaze', 'Sriracha', 'Cholula hot sauce', 'Olive oil', 'Salt & pepper', 'Chilli flakes', 'Peri peri salt', 'Lemon wedges', 'Lime wedges'] },
        { name: 'Side', pick: 'choose one', items: ['Pitta chips', 'Tortilla nacho chips', 'Mini naan breads'] },
      ] },
      { id: 'personal', name: 'Private & Personal', groups: [
        { name: 'Base', pick: 'choose one', items: ['Steamed coconut rice', 'Jollof rice', 'Creamy mac & cheese (+£1.50 per head)', 'Cubed roasted sweet potatoes'], extra: 'Add one additional base: +£2.50 per head' },
        { name: 'Protein', pick: 'choose two', items: ['Baked smothered chicken', 'Stewed pepper steak', 'Baked teriyaki salmon bites', 'Blackened Cajun prawns', 'Roasted Med vegetables with grilled halloumi (V)', 'Honey harissa roasted chickpeas & sweet potato (VG)', 'Fried tofu bites (VG)'], extra: 'Add one additional protein: +£4 per head' },
        { name: 'Sides & toppings', pick: 'choose six', items: ['Steamed veg', 'Garlic sweetcorn cobs', 'Fried plantain', 'Pitta chips', 'Crispy onions', 'Red onion', 'Tomato & cucumber', 'Pickled pink slaw', 'Sliced jalapeños', 'Fresh coriander / parsley', 'Grated Padano cheese', 'Pomegranate'] },
        { name: 'Sauce & seasoning', pick: 'choose three', items: ['Garlic white sauce', 'Sweet chilli BBQ', 'Hot honey', 'Sriracha', 'Cholula hot sauce', 'Salt & pepper', 'Chilli flakes', 'Lemon wedges', 'Lime wedges'] },
      ] },
    ],
  },
  requirements: {
    title: 'Information & requirements',
    items: [
      ['Guest count', 'minimum 15 guests, maximum 50 (larger events considered on request).'],
      ['Site requirements', 'access to a 13-amp double plug outlet, running water, and ramp or lift accessibility if above ground level.'],
      ['Lead time', 'book at least 14 days in advance. A 50% booking fee secures your date.'],
      ['Extra time', 'additional service time available by the hour, covering the extended station, hot holding, staffing and equipment.'],
      ['Portions', 'food is priced per head and served as one bowl per guest. Additional food can be added separately. Once all guests have been served, surplus food is distributed at the client’s discretion.'],
    ],
  },
  deckUrl: '/docs/the-loaded-bar.pdf',
}

/* "What's up with Us?" What is happening in real time. Items with `live: false` do not render on the home strip. */
/* An item with an `until` date stays up through that day, then drops off What's Up and the live bar by itself. */
export const nowActive = (i) => !i.until || i.until >= new Date().toISOString().slice(0, 10)
export const NOW = {
  eyebrow: 'Find out what’s happening now',
  title: 'What’s up with Us?',
  intro: 'Lunch services, pop-ups and the occasional private hosted event. This page will be kept updated, so check back or ask to be kept posted.',
  items: [
    {
      live: true,
      until: '2026-12-24', // drops off What's Up and the live bar after Christmas Eve
      kind: 'Christmas',
      name: 'Christmas with The Creatiste Catering',
      sub: '5 trays · 1 price',
      when: 'Collect Thursday 24 December · pre-orders close 17 December, 9am',
      detail: 'Providing our clients & friends with the perfect accompaniments to your Christmas spread this year, full of flavour, full of colour. Five trays, each feeding 10 to 15 people.',
      // The Black Friday price leads until the sale ends (end of Saturday 5 December, London time), then the full price.
      meta: londonNow() < '2026-12-06T00:00' ? ['£219 Black Friday price', 'Until Sat 5 Dec, then £250', 'Collect Thu 24 Dec', 'W5 or SW15'] : ['5 trays · £250', 'Collect Thu 24 Dec', 'W5 or SW15', 'Closes 17 Dec, 9am'],
      footnote: 'Special delivery available for a surcharge, confirmed by email.',
      flyer: { src: '/flyers/christmas/menu.webp', alt: 'Christmas with The Creatiste Catering. 5 trays, 1 price: jollof rice; mac & cheese; cranberry & smoked turkey cornbread stuffing; orange & maple rainbow carrots & parsnips; roasted spiced plantain halves. Feeds 10 to 15 people per tray. Thursday 24 December. Pre-orders close 17 December at 9am.' },
      preorder: { label: 'Pre-order now', to: '/christmas' },
      link: '/christmas',
    },
    {
      live: true,
      kind: 'Weekday Lunch Service',
      name: 'Clean Dream',
      when: 'Monday to Friday',
      detail: 'Clean, whole-food lunch bowls, cooked fresh and served hot. Order by 10am for collection at 1pm or 2:30pm, or delivery between locations by arrangement.',
      meta: ['Order by 10:00am', 'Collection W5 · 1pm', 'Collection SW15 · 2:30pm'],
      cta: { label: 'Order Clean Dream', to: '/cleandream' },
      link: '/cleandream',
    },
    {
      live: true,
      until: '2026-11-20', // drops off the page and the live bar after the night itself
      kind: 'Pop-up',
      name: 'Soulfood Friday 2.0',
      sub: 'Thanksgiving pop-up',
      when: 'Friday 20 November · 6.30pm till late · London',
      detail: 'We’re back. Come. Eat. Be thankful. A one-night Thanksgiving soul food table. RSVPs are open and spaces are limited.',
      meta: ['Fri 20 Nov', '6.30pm till late', 'London'],
      footnote: 'Live updates via Partiful: RSVP to get them.',
      flyer: { src: '/flyers/soulfood-friday-2.webp', alt: 'Flyer: We’re back. Soulfood Friday 2.0, a Thanksgiving pop-up on Friday 20 November in London. Come. Eat. Be thankful. RSVPs open, limited spaces.' },
      preorder: { label: 'Pre-order now', to: '/soulfood' },
      cta: { label: 'RSVP now', href: 'https://partiful.com/e/W4FoWq5EC4V1RDj6lua7?c=U5d0J40B' },
      link: '/soulfood',
    },
    {
      live: false,
      kind: 'Event',
      name: 'A Creatiste event',
      when: 'Coming soon',
      detail: 'Hosted by The Creatiste. Details and tickets to follow.',
      meta: [],
      cta: { label: 'Register interest', to: '/enquire?lane=events' },
    },
  ],
}

/* Past events on What's Up With Us: what we've hosted, so visitors can see the work. Each one links to its entry in
   Our Portfolio (`work` = the portfolio entry's name). Newest first. */
export const PAST_EVENTS = {
  eyebrow: 'Past events',
  title: 'Tables we’ve already set.',
  intro: 'The pop-ups and hosted nights that have been and gone. See the food, the room and the film in our portfolio.',
  items: [
    {
      kind: 'Pop-up',
      name: 'Soulfood Friday 2.0',
      sub: 'Thanksgiving pop-up',
      when: 'Friday 20 November 2026 · London',
      detail: 'A one-night Thanksgiving soul food table: smothered cajun butter wings, jerk pot roast, crispy fried shrimp with hot honey, sweet potato yams, creamy mac, smoked turkey greens, honey butter cornbread and plantain caramel sponge cake. RSVPs filled, so we opened more spaces.',
      flyer: { src: '/flyers/soulfood-friday-2.webp', alt: 'Flyer: We’re back. Soulfood Friday 2.0, a Thanksgiving pop-up on Friday 20 November in London.' },
      work: 'Soulfood Friday 2.0',
      cta: 'See it in our portfolio',
    },
  ],
}

/* Soulfood Friday 2.0: the pop-up's own order page at thecreatistecatering.com/soulfood.
   The menu and prices are held in The Creatiste Command (Pre-orders → Soulfood Friday 2.0), which prices every order and
   takes the payment; `menu` below is a mirror so the page still shows the full menu if Command can't be reached. */
const SF_PROTEINS = [
  { name: 'Smothered cajun butter wings', desc: 'Fried, then baked in a creamy, cajun butter-style sauce with peppers and onions.' },
  { name: 'Jerk pot roast', desc: 'Spicy slow-braised beef with butter beans.' },
  { name: 'Crispy fried shrimp', desc: 'Fried golden, finished with a hot honey drizzle.' },
]
const SF_VEG = { name: 'Deep fried smoked tofu', desc: 'Vegetarian. Finished with a hot honey drizzle.' }
const SF_SIDES = ['Sweet potato yams', 'Creamy mac', 'Smoked turkey greens', 'Garlic parm fried corn', 'Honey butter cornbread', 'Croissant milk rolls']
const SF_DESSERTS = ['Plantain caramel sponge cake, whipped cream', 'Plantain caramel sponge cake, custard']
const SF_WORDS = { 1: 'one', 2: 'two', 3: 'three', 4: 'four', 6: 'six' }
const sfExtras = () => [
  { id: 'extra_protein', label: 'Extra protein', pick: 'optional · £5.50 each', min: 0, max: 6, repeat: true, options: [...SF_PROTEINS, SF_VEG].map((p) => ({ ...p, surcharge: 5.5 })) },
  { id: 'extra_side', label: 'Extra side', pick: 'optional · £3.50 each', min: 0, max: 12, repeat: true, options: SF_SIDES.map((name) => ({ name, surcharge: 3.5 })) },
  { id: 'dessert', label: 'Dessert', pick: 'optional · £6.50 each', min: 0, max: 6, repeat: true, desc: 'Plantain caramel sponge cake: sweet mascarpone glaze, caramelised apples, with whipped cream or custard.', options: SF_DESSERTS.map((name) => ({ name, surcharge: 6.5 })) },
]
const sfCombo = (id, name, price, proteins, sides) => ({
  id, name, price, desc: `${proteins} protein${proteins > 1 ? 's' : ''} + ${sides} sides`,
  groups: [
    { id: 'protein', label: proteins === 1 ? 'Protein' : 'Proteins', pick: `choose ${SF_WORDS[proteins]}`, min: proteins, max: proteins, repeat: true, options: [...SF_PROTEINS, SF_VEG].map((p) => ({ ...p })) },
    { id: 'sides', label: 'Sides', pick: `choose ${SF_WORDS[sides]}`, min: sides, max: sides, repeat: true, options: SF_SIDES.map((name) => ({ name })) },
    ...sfExtras(),
  ],
})

export const SOULFOOD = {
  slug: 'soulfood-friday-2',
  path: '/soulfood',
  name: 'Soulfood Friday 2.0',
  tag: 'soulfood friday 2.0',
  when: 'friday 20 november',
  where: 'london · 6.30pm till late',
  sub: 'A one-night Thanksgiving soul food pop-up. On the night it’s first come, first served, so pre-order now, pay online, and your food is boxed and waiting under your name.',
  cover: { src: '/flyers/soulfood/the-menu.webp', alt: 'Soulfood Friday 2.0, the menu. Friday 20 November. First come, first served: don’t be late, or pre-order now.' },
  rsvp: 'https://partiful.com/e/W4FoWq5EC4V1RDj6lua7?c=U5d0J40B',
  how: [
    ['Build your box', 'Choose a combo, pick your proteins and sides, add extras or dessert, and name who it’s for.'],
    ['Pay online', 'Pay securely by card. Your order is confirmed straight away and a receipt is emailed to you.'],
    ['Collect on the night', 'Come to the pop-up on Friday 20 November and collect your box under your name.'],
  ],
  /* Her menu slides exactly as posted, in /flyers/soulfood/ (a 600px copy, name-600.webp, sits beside each). The tofu has
     no slide yet, so it gets a card set in the same style: send a slide and swap `card` for `img`. */
  priceCard: { img: 'prices' },
  slides: [
    { img: 'wings', name: 'Smothered cajun butter wings', desc: 'Fried, then baked in a creamy, cajun butter-style sauce with peppers and onions.' },
    { img: 'jerk-pot-roast', name: 'Jerk pot roast', desc: 'Spicy slow-braised beef with butter beans.' },
    { img: 'crispy-fried-shrimp', name: 'Crispy fried shrimp', desc: 'Fried golden, finished with a hot honey drizzle.' },
    { card: { lines: ['deep fried', 'smoked', 'tofu'], note: 'finished with a hot honey drizzle', bg: '#18110B', fg: '#F8ECD6' }, name: 'Deep fried smoked tofu', desc: 'The vegetarian option. Finished with a hot honey drizzle.' },
    { img: 'yams-mac', name: 'Sweet potato yams, creamy mac', desc: 'Self-explanatory. Take your pick, or both.' },
    { img: 'greens-corn', name: 'Smoked turkey greens, garlic parm fried corn', desc: 'Self-explanatory. Take your pick, or both.' },
    { img: 'cornbread-milk-rolls', name: 'Honey butter cornbread, croissant milk rolls', desc: 'Self-explanatory. Take your pick, or both.' },
    { img: 'plantain-cake', name: 'Plantain caramel sponge cake', desc: 'Finished with a sweet mascarpone glaze, caramelised apples, and whipped cream or custard.' },
  ],
  /* What the price card says, for screen readers and search. */
  prices: [['combo 1', '1 protein + 3 sides', 17], ['combo 2', '2 proteins + 3 sides', 21], ['combo 3', '2 proteins + 4 sides', 23], ['all in', '3 proteins + all sides', 30]],
  addOns: [['add dessert', 6.5], ['extra protein', 5.5], ['extra side', 3.5]],
  notes: ['Vegetarian? Pick the deep fried smoked tofu in place of any protein.', 'Tap a card to see it full size.'],
  collect: 'Collect under your name at the pop-up in London on Friday 20 November, from 6.30pm. Live updates via Partiful, and we will message you before the night.',
  terms: 'Pre-orders are paid in advance and collected on the night. Can’t make it? Tell us before pre-orders close and we will refund you; after that, payment is non-refundable as your food is made for you.',
  closed: {
    closed: ['Pre-orders have closed.', 'Thank you to everyone who ordered. Come down on the night: it’s first come, first served.'],
    sold_out: ['Pre-orders are full.', 'Every pre-order box has gone. Come down on the night: it’s first come, first served.'],
    paused: ['Pre-orders are paused.', 'We will open them again shortly. Follow our Instagram for updates.'],
    finished: ['That’s a wrap.', 'Soulfood Friday 2.0 has been and gone. Thank you for coming. Follow our Instagram for the next one.'],
  },
  menu: {
    slug: 'soulfood-friday-2', title: 'Soulfood Friday 2.0', kind: 'popup', path: 'soulfood', currency: 'GBP',
    date: '2026-11-20', closes: '2026-11-18T09:00', pay: 'card', capacity: 0,
    items: [
      sfCombo('combo-1', 'Combo 1', 17, 1, 3),
      sfCombo('combo-2', 'Combo 2', 21, 2, 3),
      sfCombo('combo-3', 'Combo 3', 23, 2, 4),
      { id: 'all-in', name: 'All in', price: 30, desc: '3 proteins + all sides', groups: [
        { id: 'protein', label: 'Proteins', pick: 'all three', min: 3, max: 3, fixed: true, options: SF_PROTEINS.map((p) => ({ ...p })) },
        { id: 'sides', label: 'Sides', pick: 'all six', min: 6, max: 6, fixed: true, options: SF_SIDES.map((name) => ({ name })) },
        ...sfExtras(),
      ] },
      { id: 'dessert-only', name: 'Dessert', price: 6.5, desc: 'Plantain caramel sponge cake on its own: sweet mascarpone glaze, caramelised apples, with whipped cream or custard.', groups: [
        { id: 'dessert', label: 'Dessert', pick: 'whipped cream or custard', min: 1, max: 1, options: SF_DESSERTS.map((name) => ({ name })) },
      ] },
    ],
    slots: [{ id: 'popup', label: 'Collect at the pop-up', place: 'London', time: '6.30pm till late' }],
    delivery: { enabled: false },
  },
}

/* "YYYY-MM-DDTHH:MM" in London time now: the clock the order pages and the server agree on. */
export function londonNow() {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(new Date()).map((p) => [p.type, p.value]))
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`
}
/* An item's price right now: its sale price until the sale ends (`sale.until`, London time, exclusive), else full price.
   Command sends `price_now` (its own clock decides what an order is charged); this is the fallback when it can't be reached. */
export const priceNow = (item) => (item?.price_now != null ? Number(item.price_now)
  : item?.sale?.until && londonNow() < item.sale.until ? Number(item.sale.price) : Number(item?.price || 0))

/* Christmas with The Creatiste Catering: the Christmas tray pre-order page at thecreatistecatering.com/christmas.
   Five trays sold as one set at one price, collected on Christmas Eve. The Creatiste Command holds the menu and prices
   (Pre-orders → Christmas with The Creatiste Catering), prices every order (the Black Friday price runs to the end of Saturday
   5 December) and records it; `menu` below is a mirror so the page still shows everything if Command can't be reached.
   Colours and type are her flyer's: cream, Christmas green, maroon, ink, the tan menu panel; Anton + Jost. */
const XMAS_TRAYS = ['Jollof rice', 'Mac & cheese', 'Cranberry & smoked turkey cornbread stuffing', 'Orange & maple rainbow carrots & parsnips', 'Roasted spiced plantain halves']
export const CHRISTMAS = {
  slug: 'christmas-2026',
  path: '/christmas',
  name: 'Christmas with The Creatiste Catering',
  tag: 'christmas with the creatiste catering',
  day: 'thurs 24th dec',
  feeds: 'feeds 10 - 15 people per tray',
  intro: 'Providing our clients & friends with the perfect accompaniments to your Christmas spread this year, full of flavour, full of colour.',
  cover: { src: '/flyers/christmas/menu.webp', small: '/flyers/christmas/menu-600.webp',
    alt: 'Christmas with The Creatiste Catering. 5 trays, 1 price: jollof rice; mac & cheese; cranberry & smoked turkey cornbread stuffing; orange & maple rainbow carrots & parsnips; roasted spiced plantain halves. Feeds 10 to 15 people per tray. Thursday 24 December. Pre-orders close 17 December at 9am.' },
  trays: XMAS_TRAYS,
  how: [
    ['Pre-order by 17 December', 'Choose how many sets and where you’re collecting from, add any notes, and place your order. Pre-orders close Thursday 17 December at 9am.'],
    ['Pay by bank transfer', 'Tap pay to see the bank details, send the transfer with your name as the reference, then place your order. A copy comes to your email straight away.'],
    ['Confirmed by email', 'Once your payment reaches us, your order is accepted and your confirmation is emailed to you.'],
    ['Collect on Christmas Eve', 'Collect on Thursday 24 December from the collection point you chose. Time slots are set closer to the day and emailed to you.'],
  ],
  setNote: 'A set menu: we can’t make any additions or amendments.',
  delivery: 'Special delivery is available for a surcharge, worked out from your address and confirmed by email. Pay for your trays now and the delivery charge follows by email; your order is accepted once the full amount has reached us.',
  updates: 'Time slots are set closer to the day. Every update, including your collection time, comes to the email address you give here.',
  collect: 'Collect on Thursday 24 December from the collection point you chose. Your time slot is emailed to you closer to the day.',
  terms: 'By ordering you agree to collect on Thursday 24 December at your chosen collection point, at the time slot we email you closer to the day. Change of plans? Tell us before pre-orders close on 17 December and we will refund you; after that, payment is non-refundable because your food is made for you.',
  closed: {
    closed: ['Pre-orders have closed.', 'Thank you to everyone who ordered. Your collection details come by email. Missed it? Message us and we will see what we can do.'],
    sold_out: ['Every set has gone.', 'Christmas pre-orders are full. Message us to go on the list in case a set comes free.'],
    paused: ['Pre-orders are paused.', 'We will open them again shortly. Follow our Instagram for updates.'],
    finished: ['Merry Christmas.', 'Christmas Eve has been and gone. Thank you to everyone who ordered, and see you next year.'],
  },
  maxSets: 5,
  menu: {
    slug: 'christmas-2026', title: 'Christmas with The Creatiste Catering', kind: 'seasonal', path: 'christmas', currency: 'GBP',
    date: '2026-12-24', closes: '2026-12-17T09:00', pay: 'bank', capacity: 0,
    items: [{
      id: 'christmas-trays', name: 'The Christmas trays', price: 250,
      sale: { price: 219, until: '2026-12-06T00:00', label: 'Black Friday flash sale' },
      desc: 'Five trays, each feeding 10 to 15 people. A set menu: no additions or amendments.',
      groups: [{ id: 'trays', label: 'Trays', pick: 'all five', min: 5, max: 5, fixed: true, options: XMAS_TRAYS.map((name) => ({ name })) }],
    }],
    slots: [
      { id: 'w5', label: 'Collection point 1', place: 'Sandringham Mews Car Park, W5', time: '' },
      { id: 'sw15', label: 'Collection point 2', place: 'Sainsbury’s Putney Car Park, SW15', time: '' },
    ],
    delivery: { enabled: true, label: 'Special delivery (surcharge confirmed by email)' },
  },
}
/* The Black Friday price shows (chips, the What's Up card) until the sale ends. */
export const XMAS_SALE_ON = () => londonNow() < CHRISTMAS.menu.items[0].sale.until

/* Clean Dream: the public copy. The menu, slots and prices are served by The Creatiste Command
   (the offer is edited there), so prices are never trusted from the browser. */
export const CLEAN_DREAM = {
  eyebrow: 'Lunch by The Creatiste Catering',
  /* The live order menu. Mirrors the offer held in The Creatiste Command (which prices and takes
     payment for each order); if Command is reachable its copy wins, so the two never drift. */
  menu: {
    title: 'Clean Dream', currency: 'GBP', cutoff: '10:00', days: [0, 1, 2, 3, 4], days_ahead: 5,
    items: [{
      id: 'bowl', name: 'Build your own bowl', price: 8, desc: 'Whole-food lunch bowl, cooked fresh and served hot.',
      groups: [
        { id: 'base', label: 'Base', pick: 'choose one, or two for half and half', min: 1, max: 2, options: [{ name: 'Whole sweet potato' }, { name: 'Tomato & pepper bulgur' }, { name: 'Spring mix' }] },
        { id: 'protein', label: 'Protein', pick: 'choose one', min: 1, max: 1, options: [{ name: 'Beef mince' }, { name: 'Chicken mince' }, { name: 'Tofu mince' }, { name: 'Steak', surcharge: 3 }, { name: 'Blackened prawns', surcharge: 2 }] },
        { id: 'toppings', label: 'Toppings', pick: 'choose up to five', min: 0, max: 5, extra_price: 0.5, extra_premium_price: 1, options: [
          { name: 'Avocado', premium: true }, { name: 'Feta', premium: true }, { name: 'Cottage cheese', premium: true }, { name: 'Boiled egg', premium: true }, { name: 'Fried egg', premium: true },
          { name: 'Cherry tomatoes' }, { name: 'Red onion' }, { name: 'Sweetcorn' }, { name: 'Pomegranate' }, { name: 'Pickled pink slaw' }, { name: 'Sliced pickles' }, { name: 'Pickled jalapeño' },
          { name: 'Coriander' }, { name: 'Parsley' }, { name: 'Rocket' },
          /* sauces count as toppings; beyond the five they are 25p each rather than 50p */
          { name: 'Hot honey', extra_price: 0.25 }, { name: 'Sriracha', extra_price: 0.25 }, { name: 'Balsamic glaze', extra_price: 0.25 }, { name: 'Raspberry balsamic glaze', extra_price: 0.25 }] },
        { id: 'extra_protein', label: 'Extra protein', pick: 'optional', min: 0, max: 2, options: [{ name: 'Beef mince', surcharge: 2 }, { name: 'Chicken mince', surcharge: 2 }, { name: 'Tofu mince', surcharge: 2 }, { name: 'Steak', surcharge: 4 }, { name: 'Blackened prawns', surcharge: 3 }] },
        /* Only asked when steak is in the bowl (protein or extra protein); then it must be answered. */
        { id: 'steak_cooked', label: 'Steak', pick: 'medium or well done', min: 1, max: 1, requires: { groups: ['protein', 'extra_protein'], option: 'Steak' }, options: [{ name: 'Medium' }, { name: 'Well done' }] },
      ],
    }],
    slots: [
      { id: 'w5', label: 'Collection point 1', place: 'Sandringham Mews Car Park, W5', time: '1:00pm' },
      { id: 'sw15', label: 'Collection point 2', place: 'Sainsbury’s Putney Car Park, SW15', time: '2:30pm' },
    ],
    delivery: { enabled: true, per_mile: 0.65, note: 'Deliveries available between the collection locations upon request, at an additional £0.65 per mile. We confirm delivery by WhatsApp after you order and the delivery fee is charged separately.' },
  },
  /* Paying today is by bank transfer: the Pay step reveals these details behind a button, and the order
     comes to Ellice by WhatsApp. Card payment (Stripe via Command) takes over automatically once its key is set. */
  bank: { name: 'Ellice Nweje', bank: 'Monzo Bank', account: '22278287', sort: '04-00-06' },
  confirm: 'Your order will be confirmed once I send a receipt of payment and final collection/delivery details via WhatsApp.',
  title: 'Clean Dream',
  sub: 'Clean, whole-food lunch bowls, cooked fresh and served hot. Comforting, home-cooked and beautiful, built to keep you going.',
  photo: '/photos/clean-dream-four.jpg',
  /* The hero: her photos crossfade across the top of the page. `pos` is the focal point when a photo is cropped. */
  slides: [
    { src: '/photos/clean-dream-four.jpg', pos: '50% 72%' },
    { src: '/photos/clean-dream-steak-pair.jpg', pos: '45% 70%' },
    { src: '/photos/clean-dream-beef-bulgur.jpg', pos: '50% 62%' },
    { src: '/photos/clean-dream-three.jpg', pos: '50% 70%' },
    { src: '/photos/clean-dream-feta-pair.jpg', pos: '50% 60%' },
  ],
  interval: 5000,
  /* Videos under the hero, played one after another (never two at once), then round again.
     Each: { src: '/videos/<name>.mp4', poster: '/videos/<name>.jpg' }. Shrink first: scripts/make_video.sh.
     The section stays hidden while this list is empty. */
  videos: [],
  reel: { eyebrow: 'In the kitchen', title: 'Made fresh, every weekday', body: 'From the pan to the box to your hands. Every bowl is built to order, named for the person eating it, and ready for collection or delivery by lunchtime.' },
  how: [
    ['Order by 10am', 'Orders in by 10:00am are made the same day, Monday to Friday. After 10am, your order rolls to the next weekday. An order cancelled after the 10am cut-off on its day results in loss of payment.'],
    ['Collect at 1pm or 2:30pm', 'Two collection points each day. Pick the one that suits you at checkout.'],
    ['Or have it delivered', 'Deliveries between the two locations by request, at +£0.65 per mile. We confirm by WhatsApp after you order and the delivery fee is charged separately.'],
    ['Confirmed by WhatsApp', 'Pay by bank transfer at checkout and place your order. Once your payment lands we send a receipt and the final collection or delivery details by WhatsApp. Every box is named so each person’s food is labelled correctly.'],
  ],
}

export const PROCESS = {
  eyebrow: 'How it works',
  title: 'Consultation first.',
  steps: [
    ['Tell us about your table', 'A short enquiry: who it’s for, when, and roughly what you have in mind.'],
    ['A conversation', 'We reply personally, usually within one business day, and arrange a consultation to understand your tastes, requirements and budget.'],
    ['Your proposal', 'A tailored breakdown, designed around your consultation, and amended until you are 100% happy to lock it in.'],
    ['Delivery day', 'We prep, cook, serve and everything in between. You stay happy, and remain present.'],
  ],
}

export const CHEF = {
  eyebrow: 'Meet the chef',
  lead: 'the chef behind it all.',
  name: 'Ellice Nweje',
  role: 'Personal Chef & Private Caterer',
  photo: '/photos/buffet-ellice.jpg',
  facts: [
    'Born & raised in London',
    'Self-taught, an avid home cook since age 11',
    '8 plus years of food service & FMCG industry experience',
    'BSc Food Science with Business',
    'Currently studying MSc Food Business Management',
    'Former Food Product Developer in industry',
  ],
  story: 'Ellice launched The Creatiste [kree·ay·teest] Catering in September 2025, a concept aimed to serve those who are committed to their ambitious lifestyles, but not always to their food.',
  /* About me, in her words (from the profile she supplied). */
  about: [
    'Hi, I’m Ellice. A self-taught chef with 8 plus years working in food service and experience at large FMCG industry companies, including time as a Food Product Developer. I bring a wealth of academic and practical knowledge with a BSc in Food Science with Business, and am currently studying an MSc in Food Business Management.',
    'I operate primarily through my business, The Creatiste Catering, offering personal chef and private catering services specialising in batch meal preps, in-home cooking and corporate and private catering.',
    'I focus on creating delicious, hearty meals that are nourishing, and aim to make life that little bit easier by covering the planning, shopping, prepping, cooking, storing and cleaning. All my clients need to do is eat and relax.',
  ],
  specialisms: ['Batch meal preps', 'In-home personal chef', 'Corporate & private catering', 'Live-service catering', 'Allergen-aware menus'],
  dietary: 'Vegan, vegetarian and gluten-free diets catered for, adhering to food safety and hygiene standards throughout.',
  profile: [
    ['Certified', 'CPD Level 2 Food Hygiene and Safety for Catering'],
    ['Travel', 'Travels and comfortably covers most surrounding areas'],
    ['Standards', 'Reputable, reliable and conscientious'],
    ['Education', 'BSc Food Science with Business; MSc Food Business Management (in progress)'],
    ['Experience', '8 plus years in food service and at large FMCG companies, including time as a Food Product Developer'],
    ['Based', 'West London, serving all areas in London, Berkshire, Surrey and surrounding areas'],
  ],
  accreditations: [
    // TODO Ellice: add each certificate as { name, issuer, year, file: '/docs/….pdf' }
    { name: 'Level 2 Food Hygiene and Safety for Catering', issuer: 'High Speed Training · issued 11 March 2025, renewal due March 2028', year: '2025', file: '/docs/level-2-food-hygiene-and-safety-for-catering.pdf' },
    { name: 'Food Allergy Online Training', issuer: 'Food Standards Agency · completed 9 September 2018 · 3 hours CPD', year: '2018', file: '/docs/fsa-food-allergy-online-training.jpg' },
    { name: 'Public liability insurance', issuer: 'Simply Business · valid 9 December 2026 to 8 December 2027', year: '', file: '/docs/public-liability-insurance-2026.pdf' },
    { name: 'Food hygiene rating', issuer: 'Local authority', year: '' },
  ],
}

export const PORTFOLIO = {
  eyebrow: 'Our portfolio',
  title: 'Who we’ve worked with',
  intro: 'A few of the tables, teams and rooms we’ve fed. More to come as the diary fills.',
  /* The chips at the top are built from `features` below and jump to each entry. Each entry can carry a
     `logo` (the person or business, a photo or logo file in /photos/clients/) shown beside the name. */
  /* Selected work. Each entry: the photo of the person or booking sits beside its highlight header
     (`kind`), with the name and the details of the event below. */
  /* Each entry reads, top to bottom: the service type (`umbrella`), the service (`service`), the client (`name`) with their
     profession or company (`role`) and the month of the booking (`date`), then the description (`body`). `logo` is the
     client's logo or photo for the circle beside the name (files in /photos/clients/). */
  features: [
    { umbrella: 'Pop-ups & Events', service: 'Brand-led Pop-up', name: 'Soulfood Friday 2.0', role: 'Our own Thanksgiving pop-up · London', date: '20 November 2026',
      // The film plays in the photo slot (poster = Ellice seasoning a plate on the night); `photos` sit under the description.
      // `playY` sets how far down the play button sits, so it doesn't cover the seasoning falling onto the plate.
      video: { src: '/video/soulfood-friday-2.mp4', poster: '/photos/soulfood/cover.webp', title: 'Soulfood Friday 2.0, the film', length: '0:46', playY: '76%' },
      photo: '/photos/soulfood/cover.webp', logo: '/photos/soulfood/logo.webp',
      photos: [
        { src: '/photos/soulfood/plate.webp', alt: 'A loaded Soulfood Friday plate: crispy fried shrimp, smoked turkey greens, sweet potato yams, creamy mac, honey butter cornbread and garlic parm corn' },
        { src: '/photos/soulfood/plating.webp', alt: 'Ellice moving crispy fried shrimp from the fryer into a tray on the night' },
      ],
      body: 'Our second soul food night, hosted by us for Thanksgiving. Everything was cooked ahead and served hot from the line, with guests building their own plates: smothered cajun butter wings, jerk pot roast with butter beans, crispy fried shrimp and deep fried smoked tofu with a hot honey drizzle, sweet potato yams, creamy mac, smoked turkey greens, garlic parm corn, honey butter cornbread and croissant milk rolls, finished with plantain caramel sponge cake. RSVPs filled ahead of the night, so we opened more spaces, and pre-orders were boxed and waiting under each name.' },
    { umbrella: 'Private Catering', service: 'Corporate Curations', name: 'Forte Network', role: 'Autumn Apex Fitness Event', date: 'September 2025',
      photo: '/photos/serving-bowl.jpg', logo: '/photos/clients/forte-network.jpg',
      body: 'Cooking for Forte Network at the Autumn Apex Fitness Event 2025: bowls built to order and served hot from The Loaded Bar, fuelling a full day of training and talks.' },
    { umbrella: 'Private Catering', service: 'Corporate Curations', name: 'Alicia’s Charity Sports Day', role: 'Charity sports day · In advocation for Sickle Cell Disease', date: '25 July 2026',
      photo: '/photos/loaded-bar.png', fit: 'contain', logo: '/photos/clients/acsd.jpg', // TODO Ellice: a photo from the day
      body: 'The official vendor for Alicia’s Charity Sports Day. We brought our live food station concept to the day: bowls built to order and served hot from The Loaded Bar, keeping players and supporters fed from the first whistle to the last.' },
    { umbrella: 'Private Catering', service: 'The Creatiste Table', name: '15 Under 30 × Kasa', role: 'Community of entrepreneurs under 30', date: '',
      photo: '/photos/kasa-dinner.jpg', logo: '/photos/clients/15-under-30.jpg',
      body: 'A four-course menu served for a private community of 15 entrepreneurs aged under 30, to celebrate their achievements as a collective. Vegan guests and gluten-free and nut-free diets were covered throughout.' },
    { umbrella: 'Private Catering', service: 'Private & Personal', name: 'G4 Boys', role: 'International music artists', date: 'May 2026',
      photo: '/photos/g4-buffet.jpg', logo: '/photos/clients/g4.jpg',
      body: 'A private chef booking for international music artists from the US during their stay for the London tour: a full spread cooked in-house and set out against the skyline, with every course on the table before the room sat down.' },
    { umbrella: 'Personal Chef', service: 'Batchfully Made', name: 'Ra’ees Bangura-Williams', role: 'Professional footballer', date: '',
      photo: '/photos/batch-black-spread.jpg', logo: '/photos/clients/raees.jpg',
      body: 'Proteins, sides and vegetables batch-cooked in 32oz and 58oz containers, fuelling him between match days during training week, delivered labelled and ready to plate.' },
    { umbrella: 'Personal Chef', service: 'Sorted & Served', name: 'Indigo Kxd', role: 'Producer & label owner', date: '',
      photo: '/photos/batch-meals-indigo.jpg', logo: '/photos/clients/indigo.jpg',
      body: 'A personal chef service for a producer and label owner with a packed studio diary: gluten-free meals, batch cooked, weighed and portioned to meet his macros, and labelled so the food keeps pace with the schedule.' },
  ],
}

export const GALLERY = {
  eyebrow: 'The Gallery',
  title: 'Premium Hospitality. Immaculate Presentation.',
  follow: 'Follow along on Instagram and TikTok',
  photos: [
    { src: '/photos/serving-bowl.jpg', alt: 'Serving a bowl at a live station', w: 3, h: 4 },
    { src: '/photos/duck-salad.jpg', alt: 'Crispy duck salad with pomegranate', w: 3, h: 4 },
    { src: '/photos/buffet-ellice.jpg', alt: 'Ellice at a buffet spread', w: 3, h: 4 },
    { src: '/photos/bowls-table.jpg', alt: 'Build-your-own bowls on a glass table', w: 3, h: 4 },
    { src: '/photos/canape-prep.jpg', alt: 'Plating canapés on bamboo boards', w: 3, h: 4 },
    { src: '/photos/jollof-box.jpg', alt: 'Jollof rice, puff puff and corn salad with pressed juices', w: 3, h: 4 },
    { src: '/photos/spring-rolls.jpg', alt: 'Filo rolls with micro herbs', w: 4, h: 4 },
    { src: '/photos/batch-salmon.jpg', alt: 'Sweet chilli salmon, rice and chicken, batch prepared', w: 3, h: 4 },
    { src: '/photos/prep-labelled.jpg', alt: 'Labelled meal prep boxes', w: 3, h: 4 },
    { src: '/photos/lamb-plate.jpg', alt: 'Lamb chops, mac and cheese and wings', w: 3, h: 4 },
    { src: '/photos/batch-containers.jpg', alt: 'A week of batch cooking', w: 3, h: 4 },
    { src: '/photos/chafing-hall.jpg', alt: 'Chafing dishes at a hall', w: 3, h: 4 },
    { src: '/photos/clean-dream-boxes.jpg', alt: 'Clean Dream lunch boxes', w: 3, h: 4 },
    { src: '/photos/kasa-dinner.jpg', alt: 'A seated dinner for 15 Under 30 × Kasa', w: 4, h: 3 },
    { src: '/photos/soup-pour.jpg', alt: 'Chilli oil poured over a roasted pepper soup', w: 3, h: 4 },
    { src: '/photos/canapes-terrazzo.jpg', alt: 'Canapés on a terrazzo table', w: 4, h: 3 },
    { src: '/photos/g4-buffet.jpg', alt: 'A private menu set out against the London skyline', w: 9, h: 16 },
    { src: '/photos/dessert-dusting.jpg', alt: 'Ellice dusting a dessert to finish', w: 3, h: 4 },
    { src: '/photos/batch-steak.jpg', alt: 'A week of batch meals: steak, salmon and stuffed peppers', w: 3, h: 4 },
    { src: '/photos/soup-table.jpg', alt: 'Soup served at the table', w: 4, h: 3 },
    { src: '/photos/guests-canapes.jpg', alt: 'Guests enjoying canapés', w: 1, h: 1 },
    { src: '/photos/batch-lidded.jpg', alt: 'Labelled meal prep containers', w: 9, h: 16 },
    { src: '/photos/island-spread.jpg', alt: 'Ellice setting out a spread at the kitchen island', w: 3, h: 4 },
    { src: '/photos/trays-jollof.jpg', alt: 'Jollof rice, rice and peas and wings, tray style', w: 3, h: 4 },
    { src: '/photos/juice-boxes.jpg', alt: 'Pressed juice and glass meal boxes', w: 3, h: 4 },
    { src: '/photos/batch-kitchen.jpg', alt: 'Batch meals cooling in the kitchen', w: 9, h: 16 },
    { src: '/photos/trays-mac.jpg', alt: 'Jollof, chicken and mac and cheese, tray style', w: 9, h: 16 },
    { src: '/photos/clean-dream-box.jpg', alt: 'A Clean Dream bowl: beef mince, bulgur, avocado and pickled slaw', w: 4, h: 5 },
    { src: '/photos/clean-dream-four.jpg', alt: 'Four Clean Dream bowls: sweet potato, fried eggs, avocado and steak', w: 3, h: 4 },
    { src: '/photos/clean-dream-steak-pair.jpg', alt: 'Two Clean Dream bowls with steak, egg, avocado and pickled slaw', w: 3, h: 4 },
    { src: '/photos/clean-dream-three.jpg', alt: 'Three Clean Dream bowls loaded with steak, sweetcorn, tomatoes and avocado', w: 3, h: 4 },
    { src: '/photos/clean-dream-feta-pair.jpg', alt: 'Two Clean Dream bowls with feta, parsley, chicken and pink slaw', w: 3, h: 4 },
    { src: '/photos/plated-steak.jpg', alt: 'Steak on mash with tenderstem and vine tomatoes, and a lemon pasta', w: 3, h: 4 },
    { src: '/photos/batch-black-spread.jpg', alt: 'A Batchfully Made week: corn, peppers, salad, rice, pasta and salmon', w: 3, h: 4 },
    { src: '/photos/steak-bulgur-bowl.jpg', alt: 'Steak and bulgur bowl with coriander', w: 3, h: 4 },
    { src: '/photos/trays-prawns.jpg', alt: 'Jollof, curry, breaded prawns and mac and cheese for a party', w: 3, h: 4 },
    { src: '/photos/salad-plates.jpg', alt: 'Chicken caesar and a watermelon, feta and cucumber salad', w: 3, h: 4 },
    { src: '/photos/trays-metal.jpg', alt: 'Trays of corn, rice, wings, chicken stew and jerk chicken', w: 3, h: 4 },
    { src: '/photos/batch-stacked.jpg', alt: 'Stacked, labelled batch containers ready to go', w: 3, h: 4 },
  ],
  /* Social mirror: paste Instagram post or reel links here (public posts). They render as
     official Instagram embeds, pictures and videos alike. TODO Ellice: your best 6 to 9 posts. */
  instagram: [],
  /* A live, auto-updating grid of the latest posts: paste the embed URL from a free feed widget here
     (LightWidget, SnapWidget or Elfsight give one after you connect the Instagram account once). Leave
     blank and the site shows Instagram's own profile embed of the latest posts instead. */
  feedEmbedUrl: '',
}

export const MENUS_PAGE = {
  eyebrow: 'Menus',
  title: 'Every menu, in one place.',
  intro: 'The brochures and menus from across the site, tidy and ready to download.',
  groups: ['Personal chef', 'Private catering', 'Lunch service'],
  items: [
    { title: 'The Loaded Bar', kind: 'Brochure', umbrella: 'Private catering', body: 'What’s included, the Corporate Curations and Private & Personal bowl menus, requirements and terms for the live hot food station. Both menus are in this one brochure.', file: '/docs/the-loaded-bar.pdf', to: '/the-loaded-bar' },
    { title: 'The Creatiste Table', kind: 'Seasonal menu', umbrella: 'Private catering', body: 'The current set menu, from £43* per head. *Subject to final consultation. Travel fee and staffing may be charged.', file: '/docs/the-creatiste-table-menu.pdf', to: '/private-catering#the-creatiste-table' },
    { title: 'Batchfully Made', kind: 'Price list', umbrella: 'Personal chef', body: 'Proteins, pastas, sides, vegetables and sauces, individually priced in 32oz and 58oz containers. Not on the menu? Ask and we’ll add it.', file: '/docs/batchfully-made-price-list.pdf', to: '/personal-chef#batchfully-made' },
    { title: 'The Home Edit', kind: 'Package options', umbrella: 'Personal chef', body: 'The four packages for the in-home personal chef service, how each week looks, and the pricing basis.', file: '/docs/the-home-edit-packages.pdf', to: '/personal-chef#the-home-edit' },
    { title: 'Clean Dream', kind: 'Lunch menu', umbrella: 'Lunch service', body: 'Build your own bowl: bases, proteins, toppings and extras for the weekday lunch service.', file: '/docs/clean-dream-menu.pdf', to: '/cleandream' },
    // TODO Ellice: Corporate Curations and Private & Personal menu offerings when ready
  ],
}

export const KIND_WORDS = {
  eyebrow: 'Client testimonials',
  title: 'What clients remember',
  /* Real client words only. Reviews approved in her account show on their own (newest first); add a quote here only with
     the client's permission, as { text, who }. (The first build carried a made-up placeholder here; Ellice had it removed.) */
  quotes: [],
}

export const ENQUIRE = {
  eyebrow: 'Contact',
  title: 'Tell us about your table',
  sub: 'Choose your enquiry type to open the right form. We reply personally, usually within one business day.',
  lanes: [
    { id: 'personal-chef', label: 'Personal Chef Services', hint: 'Batchfully Made · The Home Edit · Sorted & Served' },
    { id: 'private-catering', label: 'Private Catering', hint: 'Corporate Curations · Private & Personal · The Loaded Bar' },
    { id: 'creatiste-table', label: 'The Creatiste Table', hint: 'Private chef dinner, by special request' },
    { id: 'events', label: 'Pop-ups & Events', hint: 'Keep me posted, or let’s collaborate' },
  ],
  followUp: 'After we receive your enquiry, we’ll contact you to arrange a consultation and finalise menu and service details, including a fuller discussion of dietary requirements, in which you will then receive a full quotation breakdown.',
}

export const FOOTER = {
  tagline: 'A new-age personal chef & private catering service bridging the gap between busy lifestyles and hearty, flavourful home-cooked food, curated with premium, chef-level flair.',
}

/* Privacy notice and terms: linked from the footer only. Plain English, UK-oriented. TODO Ellice: have a
   solicitor read these once before relying on them; add a registered business address if you have one. */
/* Reserve your date: regular and already-consulted personal chef clients hold a day from their account with a
   small deposit. The amount, hours and rules are set on the Command side; these words only describe them. */
export const DATE_HOLD = {
  eyebrow: 'Book ahead',
  title: 'Lock in your dates.',
  intro: 'You are one of our regulars, so you can book the dates you need well in advance. Choose the service, tick every day you need, and we hold them for you straight away.',
  how: [
    'Choose the service, then tick every date you need.',
    'We hold them for you at once and confirm we are free.',
    'Send the deposit for each date, and it is locked in.',
  ],
  rules: [
    'Your dates are held the moment you ask, so nobody else can take them.',
    'Once we confirm we are free, the date is booked in for you. Send the deposit by bank transfer to secure it.',
    'The deposit is non-refundable, but it can be moved to a later date if you need to change. It is taken off your final invoice.',
    'Every service can be booked ahead. Each needs some notice: when you choose a service we show the first date you can ask for, and tapping any date tells you why it is or isn’t free.',
  ],
  moveNote: 'Need to move a date or its deposit? Message us on WhatsApp or reply to your confirmation email.',
  // Shown to a signed-in visitor who isn't a regular yet, so they can see where booking ahead will live.
  locked: {
    title: 'Book your dates ahead.',
    body: 'Once you are one of our regulars, this is where you lock in the dates you need, weeks in advance: choose the service, tick your dates, and we hold them for you straight away. It opens after your first consultation or once you have booked with us.',
    hint: 'Already a client? Sign in with the email address your invoices go to, or message us and we will link it up.',
    cta: 'Enquire now',
  },
}

export const LEGAL = {
  updated: '26 October 2026',
  privacy: {
    title: 'Privacy notice',
    intro: 'The Creatiste Catering is run by Ellice Nweje, based in Slough, England. This notice explains what we collect through this website and what we do with it.',
    sections: [
      ['What we collect', 'When you enquire, place an order (Clean Dream, a pop-up or the Christmas trays), leave a review or sign in to your account, we collect what you type into the form: your name, email address, phone number, the details of your event or order (dates, guest numbers, venue, dietary needs and allergies) and any message you write. We also receive the usual technical information a browser sends, such as your IP address, which we use only to keep the forms free of spam.'],
      ['Your account', 'If you choose to sign in, we email you a one-time six-digit code (no password is stored) and keep you signed in on that device for up to 90 days. Your account simply groups the enquiries, orders and reviews sent with your email address. Sign out at any time from Your account; to have the account removed, email us.'],
      ['How we use it', 'To reply to your enquiry, arrange a consultation and quote; to prepare, confirm and deliver your order and email you updates about it (such as a collection time); to label food correctly and keep you safe where you have told us about allergies; and to show your review on this site once you have left one and we have approved it. We do not sell your details or use them for advertising.'],
      ['Where it is kept', 'Enquiries, orders and reviews are stored in The Creatiste Command, the booking system we run for the business, hosted in the cloud with Render. Confirmation emails are sent through Resend. This website is served by Cloudflare. Orders sent by WhatsApp are handled by WhatsApp under its own terms.'],
      ['How long we keep it', 'Enquiries and orders are kept as part of our booking records for up to six years, as required for accounts and tax. Reviews stay on the site until you ask us to remove them. You can ask us to delete anything we hold about you at any time, subject to what we must keep by law.'],
      ['Your rights', 'Under UK data protection law you can ask to see the information we hold about you, have it corrected or deleted, or object to how we use it. Email enquiries@thecreatistecatering.com and we will respond within one month. You can also complain to the Information Commissioner’s Office at ico.org.uk.'],
      ['Cookies', 'This website sets no tracking cookies. If the Instagram feed is shown, Instagram may set its own cookies within that frame under Meta’s privacy policy.'],
    ],
  },
  terms: {
    title: 'Terms of service',
    intro: 'The short version of how we work. A full quotation, once accepted, forms the contract for a catering booking; these terms cover everything else on this site.',
    sections: [
      ['Bookings and payment', 'Every booking begins with a consultation. We then send a tailored quotation; nothing is confirmed until you have accepted it in writing and paid what it states. Full payment is required for all personal chef services (Batchfully Made, The Home Edit and Sorted & Served) before the service begins. Private catering (The Loaded Bar, Corporate Curations, Private & Personal and The Creatiste Table) is secured with a 50% deposit, with the balance due by the date on the quotation. Private catering must be booked at least 14 days before the event; a private catering booking made within 14 days of the event requires full payment at the time of booking. Personal chef services need at least 7 days’ notice before the start date, subject to availability. Final guest numbers, dietary requirements and allergies must be confirmed by the date given on the quotation.'],
      ['Reserving a date', 'Regular and already-consulted clients can ask for dates in advance from their account, for any of our services. A date you ask for is held for you straight away while we confirm that we are free. Once we confirm, the date is booked in and a £15 deposit per date is paid by bank transfer to secure it. The deposit is non-refundable, but it can be moved to a later date on request, and it is taken off the final invoice. Each service needs a minimum amount of notice, shown when you choose it (personal chef services usually one week, private catering two weeks), and Sundays are not available.'],
      ['Pop-up pre-orders', 'Pre-orders for a pop-up (such as Soulfood Friday) are paid in advance online and collected under your name on the night. They close at the time shown on the order page, or sooner if every box has gone. If you can’t make it, tell us before pre-orders close and we will refund you; after they close, payment is non-refundable because your food is made for you. Please tell us about any allergies before you pay.'],
      ['Christmas tray pre-orders', 'The Christmas trays are a set menu of five trays sold together at one price; we cannot make additions or amendments. Pre-orders close on Thursday 17 December at 9am, or sooner if every set has gone. Payment is by bank transfer using the details shown at checkout, and your order is accepted once your payment has reached us, when we email your confirmation. Orders are collected on Thursday 24 December from the collection point you choose, at the time slot we email you closer to the day; all updates are sent by email. Special delivery is available for a surcharge worked out from your address and confirmed by email, and an order with delivery is accepted once the full amount, including delivery, has reached us. If your plans change, tell us before pre-orders close and we will refund you; after they close, payment is non-refundable because your food is made for you. Please tell us about any allergies before you pay.'],
      ['Clean Dream orders', 'Orders placed by 10:00am are made the same day, Monday to Friday; orders after 10:00am roll to the next weekday. Payment is by bank transfer using the details shown at checkout. Your order is confirmed only once we have sent a receipt of payment and the final collection or delivery details by WhatsApp. Delivery between the collection points is by request and charged separately at £0.65 per mile. Because every order is cooked fresh for you, an order cancelled after the 10:00am cut-off on its day results in loss of payment; no refund is given.'],
      ['Allergies and dietary needs', 'Tell us about every allergy and dietary requirement when you enquire or order, and again if anything changes. Our food is prepared in a kitchen that handles all fourteen major allergens, so we cannot guarantee any dish is entirely free of an allergen even where we have left it out. Every box and dish is labelled with the details you give us.'],
      ['Cancellations and changes', 'Deposits and booking payments are non-refundable once paid, because they hold a date we then turn other work away from. Changes to a confirmed booking are by agreement and may change the price. If we have to cancel for reasons within our control, you will receive a full refund of everything paid.'],
      ['Reviews', 'Reviews left on this site are read before they appear and may be declined or removed if they are abusive, misleading or not about our food or service. By leaving a review you let us show your first name, the event you mention and your words on this site.'],
      ['This website', 'The photographs, menus and words on this site belong to The Creatiste Catering and may not be reused without permission. Prices shown in downloadable guides are indicative; a quotation is the final figure. These terms are governed by the law of England and Wales.'],
    ],
  },
}

/* Frequently asked questions. Shown on the Enquire page (under #faq) so there is no extra page to maintain;
   the footer links straight to it. Keep these in step with the terms above and the service pages. */
export const FAQ = {
  eyebrow: 'Frequently asked questions',
  title: 'Before you enquire.',
  intro: 'The questions we are asked most, answered plainly. Anything else: start a live chat on WhatsApp or send the form above.',
  // Each answer is a list of short points, one sentence each, so it reads quickly on a phone.
  items: [
    { q: 'How do I book?', a: [
      'Choose your enquiry type above and tell us about your event or your week.',
      'We reply personally, usually within one business day, and arrange a short consultation call within the next seven days.',
      'After the consultation you receive a full quotation breakdown, amended until you are happy.',
      'Your date is secured once the quotation is accepted and paid.',
    ] },
    { q: 'How far in advance do I need to book?', a: [
      'Private catering: at least 14 days before the event. The Loaded Bar always needs 14 days.',
      'A private catering booking made inside 14 days may still be possible, but it requires full payment at the time of booking.',
      'Personal chef services: at least 7 days before your start date, as long as the date is available.',
    ] },
    { q: 'How does payment work?', a: [
      'Personal chef services (Batchfully Made, The Home Edit and Sorted & Served) are paid in full before the service begins.',
      'Private catering (The Loaded Bar, Corporate Curations, Private & Personal and The Creatiste Table) is secured with a 50% deposit, with the balance due by the date on your quotation.',
      'Clean Dream orders are paid by bank transfer at checkout.',
    ] },
    { q: 'Why are there no prices on the site?', a: [
      'Because every service booked is designed around its consultation, and a figure without the conversation would be a guess.',
      'Guides are available for The Home Edit packages and Batchfully Made (see Menus).',
      'The Creatiste Table starts at £43 per head.',
      'Every quotation is a full, itemised breakdown.',
    ] },
    { q: 'What is the minimum number of guests?', a: [
      'The Loaded Bar serves a minimum of 15 guests and up to 50. Larger events are considered on request.',
      'The Creatiste Table seats 5 to 12 guests.',
      'Personal chef services are for one to four people in your home.',
    ] },
    { q: 'Do you cater for allergies and dietary requirements?', a: [
      'Yes. Vegan, vegetarian and gluten-free plates are available on request.',
      'Every box and dish is labelled with the details you give us.',
      'Our food is prepared in a kitchen that handles all fourteen major allergens, so tell us about every allergy when you enquire, and again if anything changes.',
    ] },
    { q: 'Can you provide standard catering trays dropped off to my event?', a: [
      'No, we no longer provide this service at the moment.',
      'Private catering is served live from The Loaded Bar, our mobile serving station, with a chef present.',
      'Personal chef services are cooked in your home or delivered in labelled, portioned containers.',
    ] },
    { q: 'How does Clean Dream work?', a: [
      'Build your bowls on the Clean Dream page, choose a weekday and a collection point (W5 at 1pm or SW15 at 2:30pm), then pay by bank transfer.',
      'Orders in by 10am are made the same day, Monday to Friday. After 10am your order rolls to the next weekday.',
      'An order cancelled after the 10am cut-off on its day results in loss of payment.',
      'Your order is confirmed once we send a receipt of payment and the final collection or delivery details by WhatsApp.',
      'Delivery between the collection points is by request at £0.65 per mile.',
    ] },
    { q: 'How do I pre-order for a pop-up?', a: [
      'Each pop-up has its own order page, for example thecreatistecatering.com/soulfood for Soulfood Friday.',
      'Build your box, pay online by card, and collect it under your name on the night.',
      'Pre-orders close at the time shown on the page, or sooner if every box has gone.',
    ] },
    { q: 'Can I see which dates you have free?', a: [
      'Yes. The live availability calendar on What’s Up With Us shows every day for the next few months as open, limited or fully booked, straight from our diary.',
      'Tap an open or limited day and the enquiry form opens with that date filled in.',
      'A date is only held once your quotation is accepted.',
    ] },
    { q: 'Do I need an account?', a: [
      'No, but it helps.',
      'Sign in with a code sent to your email (no password) and your enquiries, Clean Dream orders and reviews are logged under Your account.',
      'Your details are remembered on every form, and a repeat Clean Dream order is one tap.',
    ] },
    { q: 'Can I book my dates in advance?', a: [
      'If you are a regular or already consulted client, yes.',
      'Sign in to Your account with the email on your invoices, choose the service and tick every date you need.',
      'We hold them for you at once, confirm we are free, and then you send a £15 deposit for each date to lock it in.',
      'The deposit is non-refundable, can be moved to a later date, and is taken off your final invoice.',
      'It works for every service, Clean Dream included. Each needs some notice (personal chef services usually a week, private catering two weeks), and the calendar shows the first date you can ask for.',
    ] },
    { q: 'Which areas do you cover?', a: [
      'We are based in West London, serving all areas in London, Berkshire, Surrey and surrounding areas.',
      'For events further afield, a travel fee is confirmed at consultation.',
    ] },
    { q: 'How quickly will I hear back?', a: [
      'Enquiries are answered within one business day.',
      'For a quick question, use the live chat button (bottom right) and you will reach us on WhatsApp during our operating hours, listed in the footer.',
    ] },
    { q: 'Can I leave a review?', a: [
      'Please do. There is a review form on Our Portfolio under Client testimonials.',
      'Reviews are read before they appear on the site.',
    ] },
  ],
}

/* Careers: shown on What's Up With Us. Applications come in by email (and WhatsApp). */
export const CAREERS = {
  eyebrow: 'Join the team',
  title: 'We’re hiring.',
  intro: 'Two roles open right now. Tell us a little about yourself and why you’d like to work with us.',
  email: 'enquiries@thecreatistecatering.com',
  roles: [
    {
      title: 'Delivery driver',
      type: 'Paid per job · you need to be flexible',
      where: 'Slough or the surrounding areas, preferably',
      body: 'Collecting from our kitchen and delivering Clean Dream orders and event food to clients, reliably and on time. You bring your own car and a friendly, professional manner; we pay per job.',
      asks: ['Own car, full UK licence and insurance', 'Based in or near Slough, and flexible: weekdays and some weekends, at short notice when needed', 'Careful with food: on time, kept level, handed over with a smile'],
    },
    {
      title: 'Social media coordinator',
      type: 'Volunteer · remote, with travel to bookings reimbursed',
      where: 'Remote, travelling to bookings when needed',
      body: 'Capturing content at bookings, editing it, and shaping a content plan that shows what we do. A real portfolio piece for someone building a career in food and hospitality content.',
      asks: ['Comfortable filming and photographing on a phone at live events', 'Editing for Instagram and TikTok, with an eye for our look', 'Able to put together a simple monthly content plan', 'Travel to bookings is required and reimbursed'],
    },
  ],
}

/* Batchfully Made price list, rendered as a document (and printed to /docs/batchfully-made-price-list.pdf).
   Prices per container: 32oz and 58oz. */
export const BATCHFULLY_LIST = {
  title: 'Batchfully Made',
  sub: 'Meal prep · Price list',
  intro: 'Component-based batch prep in 32oz and 58oz containers, built around your preferences.',
  columns: ['32oz', '58oz'],
  sections: [
    { name: 'Proteins', items: [['Garlic & herb prawns', 13, 22], ['Salmon bites', 10.5, 17.5], ['Salmon', 10, 16.5], ['Blackened Cajun basa', 9, 15], ['Tuna fishcakes', 9, 15], ['Chicken thigh', 9, 15], ['Chicken wings', 8.5, 14], ['Chicken drumsticks', 8.5, 14], ['Turkey meatballs', 9, 15], ['Beef mince', 9.5, 15.5], ['Lamb koftas', 10, 16.5]] },
    // Baked dishes that can't go in the black containers come in foil packs, 17oz and 23oz (her standard baked sizes).
    { name: 'Pastas', items: [['Prawn pasta', 10, 15], ['Creamy Alfredo pasta', 8, 13], ['Chicken pasta', 8, 13], ['Sausage pasta', 8, 13], ['Tuna pasta salad', 8, 13]],
      baked: { label: 'Baked', columns: ['17oz', '23oz'], note: 'foil pack', items: [['Mac & cheese', 6, 8.5]] } },
    { name: 'Sides', items: [['Creamy red potato mash', 6.5, 10], ['Sweet potato & halloumi hash', 7, 10.5], ['Roast cubed sweet potato', 6, 7.5], ['Whole roasted sweet potato', 5.5, 7.5], ['Baked plantain', 6, 9], ['Fragrant coconut white rice', 6, 9], ['Rice & peas', 6.5, 9.5], ['Tomato & red pepper bulgur', 6, 9], ['Seasoned rice', 5.5, 8.5], ['Boiled eggs', 5.5, 8.5]] },
    { name: 'Vegetables', items: [['Asparagus & tenderstem broccoli', 6.5, 10], ['Honey glazed carrots', 5.5, 8.5], ['Mixed salad with avocado', 5.5, 8.5], ['Sweetcorn cobettes', 5, 7.5], ['Steamed mixed veg', 5, 7.5], ['Beetroot', 5, 7.5]] },
    { name: 'Sauces & dressings', single: true, items: [['Sweet chilli BBQ sauce', 2], ['Garlic white sauce', 2], ['Hot honey dressing', 0.5], ['Balsamic & honey dressing', 0.5]] },
  ],
  footer: 'Not on the menu? Let us know, we’ll make it and add it.',
}
