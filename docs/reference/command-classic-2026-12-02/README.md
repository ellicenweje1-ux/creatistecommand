# The Creatiste Command, as it was live on 2 December 2026

A reference of every screen of the platform as it was live before the redesign, kept so nothing is lost while the new
version is built. Ellice asked for it on 2 December 2026: "keep a sample version of my current platform so I have a reference in
case there's anything I've missed I want to keep or go back to in my new version".

- **Browse it:** https://claude.ai/artifact/T2aahypEuEjSAzLVBetfBZ (private to Ellice; every screen, what it does, a phone view where
  there is one, and a **Keep this** mark + note per screen). The same page works offline from `index.html` in this folder (open it in a
  browser; marks only work on claude.ai).
- **Read her marks before building each part of the new version:** ArtifactData `list` on that URL, collection `keep`; one document per
  screen id below: `{keep: true|false, note: "...", at: ISO time}`.
- **The exact code:** commit `176582b` on `main` (28 Nov 2026, the last deploy before 2 Dec). It is in the history of `main` and of every
  branch made from it, so it can't be lost. Look at it or run it beside the new version with
  `git worktree add ../command-classic 176582b`; bring one file back with `git checkout 176582b -- <path>`. (A tag `classic-2026-12-02`
  was made but this session may only push its own branch, so it isn't on GitHub; Ellice can make a permanent named copy in GitHub:
  Releases, Draft a new release, tag `classic-2026-12-02`, target `main`, before the next merge.)
- **Not in the pictures:** the 2 Dec work (per-invoice shop/prep/cook days, diary colours + iPhone colour calendars, invoice type-ahead,
  search ×), ready on `claude/creative-platform-scan-03hsi4` but not live; Mise (needs the live AI key); the catering website (`site/`).
  Names, orders and money are sample data (demo chef with her own services copied in).
- **How it was made (to re-shoot):** `scripts/reference_setup.py` fills a fresh database through the API using the code at `176582b`
  (demo chef, her services, invoices, a date request, pre-orders, a review, a pending chef), `scripts/reference_capture.js` photographs
  the 75 screens (1280 wide, plus 24 at phone width) with Playwright; WebP at quality 78, phone shots resized to 488 px wide.

## Your everyday screens

The seven on your menu, and the windows that open from them.

- **Today** (`today`, Your home screen, first on the menu · phone view too): Waiting for you: date requests to answer, deposits owed, new orders, reviews and enquiries, overdue invoices. A Paid & booked line when something needs sorting out. Today and Coming up: every shop, prep and service day with its time, plus to-dos you tick in place. On your account Mise sits at the top (it needs the live AI key, so it isn’t in this picture).
- **Calendar, month view** (`calendar-month`, Calendar · phone view too): The whole month, Monday to Sunday, with each job’s day showing the client’s first name. Shop and prep days sit on a suggested day, dashed, until you give them a day of your own. Date requests across the top: “I’m free · Confirm” or “Can’t do it”. Tap a day for its full list, “Invoice for this day” or “Block it out”; Block time and New invoice at the top.
- **Calendar, week view** (`calendar-week`, Calendar, then Week): Seven columns with every entry’s time, client and service. The same entries as the month view, one week at a time. To-dos and blocked-out time show on their day.
- **Job window** (`calendar-job`, Calendar, tap any entry · phone view too): One job: its days, service, client and invoice. Each shop or prep step: pick a day in its window, then write the time however you like (“930”, “2pm”). Add or remove extra runs, move the day, set the time on the day. Open the invoice, or make one if there isn’t one yet.
- **Your services** (`services`, Calendar, then Your services · phone view too): A card for each service: Batchfully Made, The Home Edit, Clean Dream and the rest. Shop, prep and your own steps, each on or off, with how many days before (for example shop 2 to 1 days before). Day label, usual start and end times, packages with their days, hours and price. Which services regular clients can request, how much notice, which days; your working days.
- **Phone & notifications** (`phone`, Calendar, then Phone & notifications): Your two calendars: whether your phone is collecting Command’s calendar, and which of your own calendars Command reads. Pop-up notifications on this device and which ones you want, with how long before a job. The link that puts your jobs, shop and prep days into iPhone Calendar, with the steps. Your iCloud calendars: busy times there close those dates in Command.
- **Paid & booked** (`standing`, Paid & booked · phone view too): Every client with anything live: their dates (requested, deposit owed, booked, done, lapsed) and their invoices. Needs a look: paid with no date, unpaid, no invoice, doubles, each with a one-tap fix. Send update: a ready-made message to copy, WhatsApp or email. Tidied up for you: doubles it joined by itself.
- **Pre-orders** (`preorders`, Pre-orders · phone view too): Your order pages (Clean Dream, pop-ups) with their link, card or bank transfer, a private link, pause. Collection places and times, closing time, box limit, Email everyone. Orders by day with every named box and allergies: Mark paid (receipt shown first), Copy WhatsApp receipt, Mark collected. Upcoming and Past orders; a kitchen count for pop-up nights.
- **Clients** (`clients`, Clients · phone view too): Everyone you’ve worked with, searchable; each card has contact details, notes and the Regular tick. Their bookings and reviews in one place. Contact: WhatsApp or email with your template message, and a menu PDF attached. Import from a spreadsheet, Export.
- **To-dos** (`tasks`, To-dos · phone view too): Quick add with a day, a time and a priority (or none). Grouped Overdue, Today, Tomorrow, each day, No date, in time order within each day. Tick off, edit, link to an event.
- **Finance overview** (`finance`, Finance): Money in, waiting, spent and profit at a glance. Monthly view for the year, invoices awaiting payment, spend by category. Tabs for Quotes, Invoices and Expenses; + Expense and + Invoice.
- **Invoices** (`invoices`, Finance, then Invoices · phone view too): Every invoice with its number, client, dates, total and status. Search by client, number or any line item. Confirm paid + receipt: you see the receipt first, then it sends; Export CSV.
- **Invoice editor** (`invoice-editor`, Finance, open an invoice · phone view too): Number, status, dates; client, booking, service, package, service day and time, more days on one invoice. Lines: add a menu item or a saved charge, breaks such as DAY 1 and DAY 2, copy a line, drag to reorder, attach a grocery receipt. Deposit or pay in full, deduct a deposit already paid, notes. Save draft, Preview / print, Send to client (preview first), Duplicate, Delete.
- **Quotes** (`quotes`, Finance, then Quotes): Quotes with the same lines, breaks and charges as invoices. Send a link: your client approves or declines online. Save & create invoice turns a quote into an invoice in one step.
- **Expenses** (`expenses`, Finance, then Expenses): Everything you spend, by date and category, with the receipt attached. Build an expense item by item from your price book, grouped by shop; the total adds itself up. Link an expense to an event; Export CSV.
- **Your simpler menu** (`your-menu`, The menu on the left): Today, Calendar, Paid & booked, Pre-orders, Clients, To-dos and Finance stay in view. Everything else waits under More tools. Change it in Settings, Appearance, Your menu.

## Running events

Planning and running an event. These sit under More tools on your menu.

- **Worked example cards** (`examples`, Top of each tools page): A sample entry showing how to fill the page in, with a few tips. “Got it, remove” for one page, or “Hide all examples”. Bring them back in Settings, Appearance.
- **Guide** (`guide`, More tools, Guide): Every tool as a round bubble, grouped by what it’s for. Tap one for what it does, why it helps, how to use it well and a chef’s tip. Tools above your plan show a lock.
- **Dashboard** (`dashboard`, More tools, Dashboard · phone view too): Upcoming bookings, next tasks, orders in transit. “Use it or lose it” (stock near its date), running low, shopping lists. Notes pinned from My Brain.
- **Bookings** (`bookings`, More tools, Bookings · phone view too): Every event, upcoming, past or all, with status, date, guests and price. Date requests and deposits waiting, at the top. New booking; List, Pipeline and Calendar views.
- **Bookings pipeline** (`pipeline`, Bookings, then Pipeline): Four columns: enquiry, quoted, confirmed, in prep. Each card shows what the client sent: date, guests, venue, budget, message. One tap moves it on; Edit details opens it.
- **One event** (`booking`, Bookings, open a booking · phone view too): Everything for one event: details, the client card with Contact, the menu. Getting ready: menu, shopping, prep tasks, route and packing with progress, and Start prep. Menu builder: dishes with serves and price, sizes, from a saved menu or pulled in from an invoice; build a quote or invoice from it. Tabs for Money, Shopping, Orders, Tasks, Route, Packing and Designs.
- **Event: Money** (`booking-money`, One event, Money tab): This event’s invoices and quotes, paid and owed. Upload an invoice made elsewhere as a PDF; a shortcut to your invoice app. A new invoice or quote starts already linked to the event.
- **Event: Shopping** (`booking-shopping`, One event, Shopping tab): This event’s shopping lists, grouped by shop and ticked as you buy. A new list starts already linked to the event.
- **Event: Orders** (`booking-orders`, One event, Orders tab): Supplier orders for this event: what’s coming, from whom, cost and status.
- **Event: Tasks** (`booking-tasks`, One event, Tasks tab): Prep and service tasks for this event, with their days.
- **Event: Route** (`booking-route`, One event, Route tab): The shopping run for this event: stops and addresses in order. Build from shopping lists makes the stops from the shops on its lists; opens in Google Maps.
- **Event: Packing** (`booking-packing`, One event, Packing tab): The van list for this event by category, ticked as you pack.
- **Event: Designs** (`booking-designs`, One event, Designs tab): Table plans and layouts drawn for this event.
- **Tastings & consultations** (`tastings`, More tools, Tastings): Tastings and consultation calls with the date, time, client and place. Notes on what they tried and what was decided.
- **Route planner** (`routes`, More tools, Routes): Prep-day runs: stops with addresses, what each is for, in order. Add stops from a shopping list: its shops become stops, addresses from your suppliers. Open the whole route in Google Maps.
- **Team** (`team`, More tools, Team): Rota: shifts by day with who, when, where and their role. Staff logins (they never see money), assignments, and a trail of who did what.

## Kitchen

Recipes, menus, stock, shopping and packing.

- **Menus** (`menus`, More tools, Menus · phone view too): Set menus built from your dishes; each course can link a recipe sheet. Menu type, price per head, more than one size (for example 32oz and 58oz). A PDF attached to share; live or archived. Menu names appear in the booking form.
- **Recipe master sheets** (`recipes`, More tools, Recipes · phone view too): Every recipe with photo, ingredients, method, yield, allergens and cost. Filter by course: canapé, starter, main, side, dessert, sauce and more. Feeds the allergen matrix and your menus.
- **Allergen matrix** (`allergens`, More tools, Allergens): Your dishes against the 14 allergens, ticked from your recipe sheets. Print or save as an A4 landscape PDF for the table, with the FSA allergy statement. Download as CSV.
- **Inventory** (`inventory`, More tools, Inventory): Stock with quantity, unit, supplier, cost and use-by date. Expiring and Low stock filters; plus and minus to adjust. Pull items in from your price book.
- **Shopping lists** (`shopping`, More tools, Shopping · phone view too): Lists for an event or the week, items grouped by shop (your suppliers). Big tick boxes on phone, drag to reorder, edit an item, add from your price book. Shopping for: your active bookings at the top, one tap to start their list.
- **Online orders** (`orders`, More tools, Orders): Deliveries you’re waiting for: what’s in it, supplier, cost, tracking link, event. Active, done or all.
- **Supplier price book** (`suppliers`, More tools, Suppliers): Each supplier with contact details and address. Price book: item, pack size, price, last checked; edit in place, copy, A to Z. Feeds shopping lists, expenses, inventory, orders and routes.
- **Packing checklists** (`packing`, More tools, Packing · phone view too): Checklists by category, ticked as you pack, drag to reorder. Stand-alone or linked to an event.

## Business

Reviews, drawing, ideas and help.

- **Reviews** (`reviews`, More tools, Reviews): Reviews left on your website wait here for your approval. Approve to show one on your site, feature it on your home page, hide or delete. Reviews added on a client’s card live here too.
- **Design studio** (`designs`, More tools, Designs): Draw table plans, station layouts and labels. Link a design to an event.
- **My Brain** (`ideas`, More tools, My Brain): Catch ideas, dishes and notes the moment they come. Pin the important ones to the Dashboard.
- **Help & FAQs** (`support`, Help & FAQs, bottom of the menu): Every question answered in plain words. Ask Mise, or send a message straight to support.

## Settings

Every settings page, in the order they appear.

- **Profile** (`settings-profile`, Settings · phone view too): Your name, email, phone, business name and photo.
- **Business** (`settings-business`, Settings, Business): Logo, description, the services you offer (they fill the event type list), business email, social links, gallery. Contacting clients: WhatsApp or email, and your message template. Ask to be featured on the Creatiste Command website.
- **Invoices** (`settings-invoices`, Settings, Invoices): Brand colour and number format (for example 23200626) with a live preview. Bank details and a pay-online link, default deposit and notes, footer line, tax label. Saved charges such as delivery per mile; receipt wording for email and WhatsApp, with samples.
- **Security** (`settings-security`, Settings, Security): Change your password.
- **Appearance** (`settings-appearance`, Settings, Appearance): Dark (signature) or light theme. Your menu: which tools stay in view; Show everything or Keep it simple. Bring the worked examples back.
- **Membership** (`settings-membership`, Settings, Membership): Your plan and status; switch plan. Cancelling offers a smaller plan first.
- **App & integrations** (`settings-integrations`, Settings, App & integrations): Install Command as an app that also works offline. Phone notifications, the calendar link for your phone, export your data as CSV. Mise and email status, your public enquiry form link.
- **Recently deleted** (`settings-recycle`, Settings, Recently deleted): Anything deleted in the last 30 days, ready to restore.
- **Version** (`settings-about`, Settings, Version): What changed in each version.

## Platform admin

Only you see these, as the owner of the platform.

- **Admin overview** (`admin`, Admin): Chefs by status and recent payments. Download a full backup of the database, or restore one.
- **Chefs** (`admin-chefs`, Admin, Chefs): Every chef account with plan and status. Open one to change plan or status, make it complimentary, reset the password or delete it.
- **Onboarding calls** (`admin-onboarding`, Admin, Onboarding): Your calendar of onboarding calls; block out slots, days off and holidays. Complete a call to start the chef’s free trial; notes, transcript and an AI summary.
- **Founders** (`admin-founders`, Admin, Founders): Seats, the lifetime rate and the secret invite link. Close or reopen the programme; members and their check-in answers.
- **Payments** (`admin-payments`, Admin, Payments): Every subscription payment received.
- **Support messages** (`admin-support`, Admin, Support): Messages chefs send from Help & FAQs.
- **Showcase** (`admin-showcase`, Admin, Showcase): Approve which chefs’ logos and testimonials appear on the Command website.
- **Pricing** (`admin-pricing`, Admin, Pricing): Plans, monthly prices, onboarding fees, trial length and what each plan includes.

## What clients and visitors see

Public pages, the documents you send, and the sign-up journey.

- **Command website** (`landing`, creatistecommand.onrender.com · phone view too): The public home page: the one-minute intro film, “Have you ever…”, every feature. Plan comparison and prices, featured chefs, how joining works.
- **Public FAQ** (`faq`, The website’s FAQs page): Answers for people deciding whether to sign up.
- **Terms of service** (`terms`, The website’s Terms page): Plain-English terms, including the food safety and allergen note.
- **Privacy policy** (`privacy`, The website’s Privacy page): What’s collected, who processes it, and people’s rights.
- **Log in** (`login`, The website’s Log in page · phone view too): Email and password with show and hide; Forgot password.
- **Create an account** (`register`, The website’s sign-up page): Choose a plan and agree to the terms; a video onboarding call comes next.
- **Forgot password** (`forgot`, From Log in): Sends a reset link by email.
- **Founders invite** (`founders-invite`, The secret invite link · phone view too): The page founding members join from: perks, seats left, the lifetime rate.
- **Book your onboarding call** (`onboarding`, Straight after signing up · phone view too): A new chef picks a time for their video call; the workspace opens once it’s done.
- **Invoice, as your client sees it** (`public-invoice`, The link you send · phone view too): Your logo and colour, the lines, total, deposit and balance, bank details. Print or save as PDF.
- **Receipt** (`public-receipt`, The link in a receipt email): The “paid in full” document your client keeps.
- **Quote, as your client sees it** (`public-quote`, The link you send): Same layout as the invoice, with Approve and Decline.
- **Pre-order receipt** (`preorder-receipt`, The link in a paid order’s email): What a Clean Dream customer keeps: every box, the total, where to collect.
- **Enquiry form** (`enquiry-form`, Your public enquiry link · phone view too): The form behind your enquiry link; each one lands in Bookings as an enquiry.
