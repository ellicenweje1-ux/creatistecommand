import { useEffect, useRef, useState } from 'react'
import { api } from '../api'
import { useAuth } from '../auth'
import { cls } from '../format'
import { Button, Card, Field, Icon, Input, PageHeader, Textarea, toastErr } from '../ui'

const FAQS = [
  ['What is The Creatiste Command?',
   'A command centre for private chefs and caterers: bookings, recipes, inventory with shelf life, shopping lists by shop, packing, tasks, route planning, tastings, clients, quotes, invoices, staff rotas and more — built to be used on the move.'],
  ['Is it just for chefs and caterers?',
   'No — it’s for all food & beverage service providers: private chefs, caterers, bakers and cake makers, cocktail and drinks businesses, grazing-table and dessert vendors, supper clubs, food trucks and pop-ups. Anywhere you plan events, build menus, shop, prep, deliver and bill, it fits. (It isn’t a full-service restaurant system — there’s no table service or in-house POS — it’s built around event and order-based food businesses.)'],
  ['How do the plans work?',
   'There are three tiers: Solo Chef (the core kitchen toolkit), Pro Caterer (adds clients, tastings, orders, routes, the design studio, supplier price book, public enquiry form and invoicing) and Elite Kitchen (adds Mise the AI sous-chef, staff logins with rotas & oversight, and client quote approval links). You can upgrade any time from Settings → Membership.'],
  ['How does the free trial work?',
   'After you sign up, you book a personal onboarding video call — that’s how every kitchen is verified and set up. The moment it’s complete, your 5-day free trial unlocks (no card needed for the trial). When it ends, you pay a one-time onboarding fee plus your first month to keep your kitchen. Everything you added during the trial stays.'],
  ['What is the onboarding session?',
   'A short video call with the platform founder before your workspace opens: we set up your kitchen together, answer questions and verify your account. You book it right after signing up, and you can rebook the time whenever you need.'],
  ['What is the new Command, and how do I switch to it?',
   'A simpler layout built around your day: five places (Today · Enquiries · Diary · Clients · More), one page per job, and only the tools you choose. Tap “Try the new Command” on Today, link your website (step 1), then switch on the tools your business uses (step 2) and tap Open my Command. It’s the same Command underneath: the same clients, invoices, diary and settings, so nothing is moved or lost. To go back, open More → Your tools → Go back to the classic Command; Today then offers “Switch back to the new Command” whenever you like.'],
  ['What do “Your tools” do in the new Command?',
   'Each tool (date requests, order pages, invoices, deposits, shop & prep days, shopping lists, shop route, prep lists & cook days, Mise and more) can be on or off under More → Your tools, or start from a preset that fits your business. Off means gone from the menus, the pages and the lists, not tucked away: switch it back on any time and everything you made with it is still there. Your choice is saved for the whole business, so staff logins see the same tools.'],
  ['Where do enquiries from my website land?',
   'In the new Command, in Enquiries: new ones at the top with the message, the date, guests, area, budget and every answer from your form. Open one to Reply (your saved message, filled in, sent from your phone by WhatsApp or email), Hold the date (pencilled in, or booked with the deposit owed and the bank details emailed to them), Build invoice (the editor opens with the client, service and day filled in) or Not for us. In the classic Command they’re in Bookings → Pipeline.'],
  ['What is on a Job page?',
   'Everything for one client’s service in one place: its status (paid, not paid yet, pencilled, deposit owed), the day and time, the invoice, the shop and prep days (tick them off, or move any of them to another day under Change the days, and the invoice follows), what’s on the menu from the invoice, the shopping list (type as you go: it suggests ingredients from your recipe sheets for the dishes on the invoice, things you’ve bought before and your price book, and groups them by shop; the shop button beside the box picks the shop for what you add next, or leave it on “Usual shop”; tap anything on the list to change its name, how much, or its shop; type “2kg rice” and the 2 kg goes in the quantity), Plan my route (your shops in order, opened in Google Maps with the addresses from Supplier prices), the prep list and your own notes. Open a job from Today, the Diary, a client or Money.'],
  ['Where do I see my turnover, what I’m owed and my profit?',
   'In the new Command, open Money (from More, or the side menu on a laptop). At the top: your turnover all time, this year and this month. Turnover is everything that has come in: paid invoices, paid orders from your order pages (Clean Dream, pop-ups, Christmas trays) and paid date deposits (they come off the final invoice, so they are counted here instead). Below that: who owes you (and how many are overdue), your profit after what you spent, then Month by month (tap a month for its figures, the arrows change the year, or see every month as a table), By service (which services and order pages brought the money in) and Spent (by category, with every expense: tap one to change it, or “Expense” to add one). Then every invoice, all of them, searchable: “Confirm paid + receipt” on any invoice shows you the receipt first and only sends it when you confirm (the job then shows as booked in your Diary), and “Send receipt” on a paid one sends it again. Month by month and By service come with the Insights tool, Spent and profit with the Expenses tool (More → Your tools). At the bottom you can download your invoices and expenses as a spreadsheet for your accountant. The classic Finance page is still there with the same figures.'],
  ['Can I see one shopping list for everything on the same day?',
   'Yes. When two or more jobs have their shop (or prep) on the same day, open that day’s list: tap “Today’s shopping” on Today, “Shopping & prep list” on a day in the Diary, “List” beside a day in the rest of the week, or “Also shopping … for …” on a Job page. It’s one shopping list for the whole day, grouped by shop, with one route, and one prep list. The same thing for two jobs is one line with the amounts added up (“for Rita and Kofi”): tick it once and it’s ticked on both jobs. Add things for everyone (they go on the day’s own list) or for one job, and “Shopping done for …” ticks the shop off on every job at once. Each job still keeps its own list on its Job page. It keeps working with no signal: changes wait on your phone and sync when you’re back online.'],
  ['How does the cook day work?',
   'For batch work (like meal prep), the morning’s running order is written for you from the invoices of everyone you’re cooking for that day: starches and roasting first, then mac and veg, bases and sauces counted, mince and seafood, the proteins at 7:30 counted small and large, then pack up at 9. Below it, each client gets a pack list in shorthand (“S + L Skinless jerk thigh”, S = 32oz, L = 58oz). Tick as you go, tap a line to change it, add your own lines or type “10.30” for a new time: it all stays saved. It shows at the top of Today on a cook day, and from the Diary or the job. The cook day is the day of the job’s Cook (prep) step, which you set on the invoice or the job.'],
  ['What is the jot pad on Today?',
   'In the new Command, “Jot it down” is your notes app inside Command: type a line and press enter. Later, send it onto a job’s shopping list or prep list with one tap, or tick it off.'],
  ['What is Mise?',
   'Mise is your AI sous-chef (Elite plan), named after mise en place — the chef’s discipline of having everything prepped and in its place before service. It drafts recipe sheets from a sentence, builds a shopping list from a booking’s menu minus what’s already in stock, plans prep timelines backwards from event day, suggests menus from client preferences and polishes rough notes in My Brain.'],
  ['How do staff logins work?',
   'On the Elite plan, go to Team → Staff and create a login for each team member. They sign in with their own email, see the workspace, work their rota and assignments — and every change they make is recorded in Team → Activity for the owner to review. Staff never see Finance or Quotes.'],
  ['How do client quote approvals work?',
   'Draft a quote under Finance → Quotes and hit Send. You get a private link to share — your client opens it on their phone, sees the quote in the same clean, branded layout as your invoices, and taps Approve or Decline. You’re notified instantly. On a booking’s menu, you’ll see two buttons — “Build a quote from this menu” and “Build an invoice from this menu” — either one drops every dish in as a line (sized dishes add one line per size) so you can price it and send. Add delivery, mileage or a service fee with “Add a charge”. The smoothest flow is menu → quote → invoice, all in here.'],
  ['What is the public enquiry form?',
   'A branded page you can link from your website or Instagram bio. Enquiries land straight in your Bookings as new leads with the client attached — open the Pipeline view there to fill in the rough details and progress the lead. Find your personal link in Settings → App & integrations.'],
  ['Can my business be featured on your site?',
   'Yes. In Settings → Business, add your logo, a link to your website or socials, a star rating and an optional testimonial, then tap “Submit for review”. We check every listing before it goes live (to catch typos and keep the site tidy) — once approved, your logo appears in the scrolling bar on our landing page and your testimonial on the wall. It’s opt-in, you can remove it any time, and founding members get a “Founding member” badge.'],
  ['How does the allergen matrix work?',
   'It reads the allergen tags on your recipe sheets and builds a dish-by-allergen table (the UK’s 14 regulated allergens) for any booking’s menu. Tap “Print / PDF” and it lays out as a tidy A4 card for the dining table — with the FSA “speak to a member of staff” allergy statement and a Natasha’s Law note built in — or download it as CSV. Always double-check against actual labels; cross-contamination isn’t represented.'],
  ['What are the “Example” cards at the top of each page?',
   'Worked examples — each module opens with a sample entry (Jane Doe’s booking, a filled-in shopping list…) showing what a well-filled entry looks like, plus quick tips on using the page. They’re just illustrations, not real data in your account. Once you’re confident, tap “Got it — remove” to clear one, or “Hide all examples” to clear the lot; bring them back any time from Settings → Appearance.'],
  ['I deleted something by accident — can I get it back?',
   'Yes. Go to Settings → Recently deleted. Anything you delete (a recipe, menu, client, list, supplier, task and more) is kept there for 30 days — tap Restore and it comes straight back exactly as it was. After 30 days it clears automatically. So a mis-tap is never the end of your work.'],
  ['Can I use it on my phone?',
   'Yes — the whole platform is built mobile-first: check off shopping at the market, tick packing in the van, follow your route in Google Maps, capture ideas at the event. The tick boxes on shopping and packing lists are extra-large on a phone so they’re easy to hit on the move, and you can drag the grip handle to reorder any item. You can also install it as an app and keep working offline — see Settings → App & integrations.'],
  ['Can Command send pop-up notifications to my phone?',
   'Yes, like any app: a banner on your phone even when Command is closed. You get one for a new date request, a new pre-order, a new review waiting for approval and a new enquiry, plus a reminder before each planned shop, prep and job time (you choose how long before, from “at the time” to two hours) and before a task is due. Steps with no time set pop up at 8am on their day, and anything still unplanned gets a nudge at 6pm the evening before its last possible day. Turn it on in Calendar → Phone & notifications (or Settings → App & integrations) on each device you want pinged, and choose which kinds you want. On iPhone, add the app to your Home Screen first (Share → Add to Home Screen) and open it from there: Apple only delivers notifications to the installed app. Tapping a notification opens the right page.'],
  ['How are my tasks ordered, and can I leave the priority blank?',
   'Tasks group by date — Overdue, then Today, Tomorrow and each day ahead, then anything with no date — and within each day they sort automatically by their time. Add the date, the time to complete and a priority right in the quick-add bar at the top; priority is optional, so just pick “No priority” if it doesn’t need one.'],
  ['Can I edit, reorder or build a shopping list from my price book?',
   'Yes. Open a list and use the “Add from your price book” search — type an item, press Enter (or tap a result) and it drops in with its price and supplier as the shop. You can also add items by hand. Tap the pencil on any item to amend its name, quantity, shop, cost or note, and drag the grip handle to reorder items within a shop (handy to match your route round the aisles). The Shopping page also shows your active bookings at the top, so you can start a list for an upcoming event in one tap.'],
  ['Can I build a route from a shopping list?',
   'Yes. The “Shop” on each shopping-list item is steered from your Suppliers (add them under Suppliers, with addresses). On Routes, open a route and choose “Add stops from a shopping list” — each shop on that list becomes a stop, with its address filled in from your Suppliers, ready to open in Google Maps. No more zig-zagging across town. (In each supplier’s price book, prices are listed A–Z; record each item’s pack size and unit — e.g. 2 l — tap the pencil to amend, or the copy icon to duplicate a line.)'],
  ['Can I build an expense from my price book?',
   'Yes. When you log an expense (Finance → Expense), pick a booking to title it automatically, then search your price book and press Enter to drop items straight in. Use “Add a break” to separate stores (e.g. Tesco, then the fishmonger), and the amount totals itself from the items. Prefer a single figure? Just leave the items empty and type the amount.'],
  ['How does the Calendar work?',
   'Calendar opens on the whole month in one block: each day shows who is on it, shop and prep, held dates, time blocked out and to-dos, each in its own colour (the key sits above the calendar). Tap a day to see everything on it underneath, make an invoice for that day or block it out. Week view is one tap away and the app remembers which you prefer. Every job starts from an invoice. Save an invoice with the client, the service, the day and (if you know it) the time, and the job lands on its day, with the shop, prep and cook days you picked on the invoice. Any you left alone sit on a suggested day from that service’s settings (Calendar → Your services), shown dashed. Tap one to give it any day you like and type the time however you would write it on a pad (8, 930, 2pm), or simply tell Mise: “shop for Rita on Monday at 8”. A day you change on the calendar shows on the invoice too. Move a job’s day and its shop and prep move with it, keeping the same gap. To-dos with a date show on their day, and a tap ticks them off. Block time off, answer date requests at the top, and the same calendar goes to your phone (Calendar → Phone & notifications).'],
  ['What is Today?',
   'Today is the first screen you see. At the top is Mise, your assistant: type or speak what you need. Under it: what is waiting for you (date requests, deposits, orders, reviews, enquiries, overdue invoices), anything that doesn’t match between money and dates, what is on today and over the next few days, and your to-dos. Tap any line to deal with it. The old module guide is still there under Guide.'],
  ['What can Mise, the assistant, do for me?',
   'Say or type it the way you would to a person, from Today or the Mise button on any page. “Rita paid, her dates are the 24th and 26th.” “Remind me to call the bank tomorrow and book the MOT.” “Draft Iva’s invoice, same as last time, for Tuesday.” “Zed paid me £180 for two Home Edit visits.” “Block out Friday afternoon.” “Who hasn’t paid?” “Write Sam a message chasing his invoice.” It adds to-dos (business or personal), notes, draft invoices, payments, dates on your calendar, shop and prep times, shopping items and blocked-out time, and answers questions about your week and your money. Everything it does comes back as a card with an Undo. Nothing it does is ever sent to a client: invoices, receipts and messages are drafts until you send them yourself. Mise is part of the Elite Kitchen plan and is for the business owner.'],
  ['Can I speak to Mise instead of typing?',
   'Yes. Tap the microphone in the Mise box, say what you need, and tap it again to stop: your words appear in the box for you to check and send. The recording is turned into text and not kept. If you don’t see a microphone in the box, voice isn’t switched on for your account yet; you can still tap the microphone on your phone’s keyboard to dictate.'],
  ['What is Paid & booked?',
   'One page that shows where every client stands: the dates they have, what they have paid, what they still owe, and (in amber) anything that doesn’t match yet. Paid but no date in your diary: add the date (or several dates, when one payment covers more than one day), or mark it “already done”. A date with no invoice: one tap opens the invoice, filled in. Sent but not paid: mark it paid, with or without a receipt. Date requests and deposits are answered at the top. “Send update” writes that client a plain summary of their dates and payments for you to send by WhatsApp or email. You can also just tell Mise: “Iva’s payment was for the 24th and 26th.”'],
  ['Why did some entries join together on their own?',
   'Command tidies up doubles by itself. The same person entered twice as a client (the same email or phone and the same first name, or the same full name) is joined into one, with all their bookings and invoices. Two entries for the same client on the same day for the same service (say a date request and the booking you typed in by hand) become one, keeping the invoice, any deposit and the furthest-on status. Paid & booked shows what was tidied in the last week. Nothing is sent to anyone and no invoice is ever changed. What it can’t safely decide (two invoices for one day, two different services on one day, or a day with more booked than fits) is pointed out on Paid & booked for you to settle with one tap. A client joined by mistake can be brought back from Settings → Recently deleted, and won’t be joined again.'],
  ['Can one invoice cover more than one date?',
   'Yes. On the invoice, under the service day, use “More days on this invoice” to add each extra date (for example one payment for two visits). Packages that cover several days a week still pick their own days. Every date lands on your calendar and closes on your website.'],
  ['My menu has too many sections. Can I simplify it?',
   'Yes. Settings → Appearance → Your menu. Switch off the sections you don’t use every day and they move under “More tools”, one tap away. Nothing is deleted or switched off. “Keep it simple” leaves Today, Calendar, Paid & booked, Clients, Finance, Pre-orders and To-dos; “Show everything” brings the full menu back.'],
  ['How do I set up how my services run?',
   'Calendar → Your services. Each service has its steps before the day (Shop and Prep, which you can switch off, plus any of your own, like “Collect hire kit”), each with a window from so many days before to so many days before (this only sets the suggested day: on each invoice you can pick any day), what the day itself is called, an optional usual time, and packages (how many days a week and how many hours a day). Tick “Regular clients can request dates for this” for the services your website’s date requests should offer, then choose the notice clients must give for that service (for example a week for meal prep, two weeks for events) and, if it only runs on some days, which days they can ask for (Clean Dream, say, Monday to Friday). A new service starts from a template you choose (meal prep delivered, in-home cooking, events and catering, same-day orders) and is yours to change. Changes apply to new invoices; jobs already planned keep their steps. Your working days live at the bottom of the same page. Changes show a “Save changes” bar at the bottom of the screen; tap it to save (if you leave the page without tapping it, your changes are saved anyway). Each package can carry a price, which fills in the invoice when you pick it.'],
  ['Can my iPhone calendar show my jobs and shop times?',
   'Yes. In Calendar → Phone & notifications, copy the link in “Command → your phone’s calendar”. On iPhone: Settings → Apps → Calendar → Calendar Accounts → Add Account → Other → Add Subscribed Calendar (older iPhones: Settings → Calendar → Accounts), paste the link, Next, Save, then in the Calendar app tap Calendars and make sure it is ticked. Every job day and every planned shop and prep session appears with the client’s name, and changes you make in Command follow, usually within the hour. The “Your two calendars” panel tells you when your phone last collected it, so you can see it’s working. On the phone they are read-only, so there is only one place to keep right. Want the same colours as your Diary? Use “Your colours on your iPhone” on the same page: an iPhone colours whole calendars, not single events, so Command sends each colour as its own calendar (Jobs paid, Not paid yet, Pre-orders, Shop, Prep, Cook & other steps, Date requests, To-dos). In Safari on your iPhone tap “Add them all to my iPhone”, Allow, then Settings → Profile Downloaded → Install. If a colour comes in different, tap its ⓘ in the Calendar app and pick the colour shown. If you already had the single Command calendar, delete it, or everything shows twice.'],
  ['Can my customers sign in on my website?',
   'Yes (Pro+, no extra set-up). A visitor types their email on your site, we email them a six-digit code, and they are signed in for 90 days. Their account shows the enquiries, pre-orders and reviews sent with that email, keeps their details filled in on forms, and lets them re-order a previous Clean-Dream-style order in one tap. Nothing changes for you: they appear as Clients exactly as before. Sign-in needs email to be configured (it is on the live platform).'],
  ['How do my clients book dates in advance with a deposit?',
   'A client who is marked “Regular / already consulted” on their Clients card, or who has already paid you an invoice (no tagging needed), signs in on your website with the email on their invoices. On your website they sign in and go to their account (Your account), where a “Book ahead” section lets them choose the service first (the ones you ticked under Calendar → Your services), then tick every date they need on a calendar (up to six at a time, up to 60 days ahead). Each service has its own notice and days, set under Calendar → Your services (a week by default, two weeks for events and catering), and the website tells them the first date they can ask for. Only days that service genuinely fits are offered, and tapping a date that isn’t free says why: too soon, a day that service doesn’t run, or already booked. Each date is held for them the moment they ask, so it vanishes from everyone else’s calendar, and you get an email and a pop-up. At the top of your Calendar, under “Date requests”, press “I’m free · Confirm” (you see the email first; it books the date straight into your Calendar, marked “deposit owed”, and asks for the £15 deposit) or “Can’t do it” (releases the date and tells them, with an optional line from you). When the money lands, press “£15 received”: the date is locked in and their invoice opens, ready to send, with the deposit one tap from coming off it (or use “Deduct a deposit” beside Add line on any invoice: £15, the booking’s deposit, or another amount). Nothing is ever released automatically: a request waiting for you, and a date you have accepted, both stay until you act. The deposit is £15 per date (two dates, £30), non-refundable but movable to a later date. Visitors who aren’t regulars yet see the same section with a note on how it opens up, so they know it’s there. To see it yourself, add a client with your own email and tick “Regular”, then sign in on your website with that email.'],
  ['What is “Pencil in”?',
   'The quick version of writing a promise on your notepad. In Bookings press “Pencil in”, type who it’s for, the day and what for, and it tells you straight away whether the day can take it (and why not, if it can’t). It counts on your calendar the moment you save, so you stop over-promising by word of mouth. When you later invoice that client for that day, the invoice adopts the pencilled entry instead of creating a second one.'],
  ['Do I have to create a booking before I invoice?',
   'No. Invoice first: it is the main way in. On the invoice, add the client, the “Service” (it sets the shop and prep steps), a package if it has them (it sets the days and how long each runs), then under “Days for this job” the service day, the time if you know it, and the shop, prep and any other days for this job (each starts on its suggested day; change any of them). Saving the invoice quietly creates the job for you (quoted while the invoice is a draft, confirmed once it is sent or paid), so your calendar, your phone, shopping, tasks and the deposit credit all work without opening Bookings. Booking first still works too, and the two join up either way. Older invoices with no service day are listed under your Calendar as “Invoices not on your calendar yet” so you can date them in one tap each.'],
  ['Can I set the shop, prep and cook days on the invoice?',
   'Yes. On the invoice, choose the client, pick the service, then under “Days for this job” set the service day and every step that service has: Shop day, Prep day and any you added under Calendar → Your services (for example Cook). Each starts on its suggested day (marked “suggested”); pick any other day, even weeks ahead, and it is yours for this job only (“Use the suggested day” puts it back). “+ Another shop day” adds a second shop run. Move the service day and the days you picked move with it, keeping the same gap. Saving puts them all in your Diary and on your phone, and the invoice tells you where: “In your Diary: Event Mon 7 Dec · Prep Sat 5 Dec · Cook Sun 6 Dec”. A day you later change on the calendar shows on the invoice too. A day of your own like Cook gets a “List” button too, with that job’s prep list.'],
  ['I picked days on an invoice but they aren’t in my Diary. Why?',
   'The invoice needs a client to go in your Diary. If the person isn’t in Clients yet, choose “+ Add a new client” in the Client box (name, and an email if you want to send the invoice), then save again. The invoice now says it straight away: a yellow note in “Days for this job” while no client is chosen, and after saving either “In your Diary: …” with every day, or what is missing. A job with two invoices (for example one made again from its Job page) takes the days from whichever invoice you save last, and the other invoice shows them too; change one invoice to another day and it becomes its own job on that day.'],
  ['What do the colours on my calendar mean?',
   'Each kind of thing has its own colour, the same on the Calendar, on Today and in each job: gold, a job that is paid; orange, a job not paid yet (a draft or sent invoice, or no invoice); purple, pre-order days; green, shop; blue, prep; teal, cook and your other steps; pink, date requests; grey, to-dos, blocked-out time and events from your other calendar. Dashed means a suggested day (or a date request not yet confirmed). The key sits above the calendar.'],
  ['Does the invoice suggest items as I type?',
   'Yes. Start typing on a line and it suggests what you have charged for before (at the price you last charged), the dishes on your menus (each size as its own line), your packages and your saved charges. Tap one, or use the arrow keys and Enter, and the line fills in with its price. Type “s” or “l” before a dish (“s jerk”, “l jerk”) for its small or large size. You can also type a price on the end, like “Birthday cake £45”, and it moves into the price box. Enter takes you to the next line, so you can type a whole invoice without reaching for the mouse.'],
  ['How do I clear a search box?',
   'Tap the × at the end of the box (it appears once you have typed something), or press Escape. It empties the box in one go and keeps the cursor there, ready for the next search.'],
  ['Can my own phone calendar close dates in Command automatically?',
   'Yes. Go to Calendar → Phone & notifications. The “Your two calendars” panel at the top shows whether each direction is working. To bring your phone’s events in, use “Your phone’s calendar → Command”: on iPhone open the Calendar app, tap Calendars, tap the ⓘ beside the calendar you use, switch on Public Calendar, tap Share Link…, Copy, then paste it, name it (e.g. Home) and tap Connect. Add each calendar you use (up to five, e.g. Home and Work). Gmail calendars: copy the “Secret address in iCal format” from Google Calendar’s settings on a computer; Outlook: publish the calendar and copy the ICS link. Command reads them every ten minutes and whenever you tap “Read them again now”. A whole-day event closes that day, on your website too; an event with times makes the day limited. Events marked free and cancelled ones are ignored, and anything Command itself sent to your phone is ignored so nothing is counted twice. If one calendar can’t be reached, we keep what we last read from it and tell you. Google can take several hours to pass on a new event; iCloud is quicker. Your links are secret: never shown back, and Remove forgets one and reopens its dates.'],
  ['Can I take pre-orders for a pop-up?',
   'Yes. Pre-orders → Your order pages. Besides your main order page (a lunch service, say), each pop-up gets its own page on your website, for example yoursite.com/soulfood: the menu, a box builder (combos, choose your proteins and sides, extras), a basket and checkout. Customers pay by card through your Stripe account, or by bank transfer until card is switched on, and get a receipt by email. On that page in Command you set the date, where and when people collect, when pre-orders close and, if you like, the most boxes to take; you can pause orders at any time. Orders arrive day by day with a kitchen list for the night, grouped the way your menu is (proteins, sides, desserts) with every portion counted in its group and extras counted in with them, and the night shows as one booking on your calendar. “Add a pop-up page” starts a new one from a ready-made menu you can change. Once pre-orders have closed you can still let chosen people order: under the pop-up, tap “Make a private link” and send it to them. The public page stays closed; the private link keeps it open for whoever has it, bank transfer only, and their orders land with the rest, marked “Private link” (box limit and pause still apply). “New link” makes a fresh one and stops the old; “Turn off” closes it.'],
  ['How do I tell everyone who ordered about a time slot or a change?',
   'Pre-orders → Your order pages → “Email everyone” on that page. Write the update (the collection times, a change of place, anything they need to know) and press “Check who it goes to”: you see every customer it will reach and the first email in full before anything is sent. Each customer gets their own copy, one per email address, with their collection point (as it is set on the page now) and their order reference underneath; tick or untick orders still awaiting a bank transfer. You get a copy of what went out, and the page keeps a short log of updates sent. A page with more than one collection point (two car parks, say) lists each one under the page with its own place and time slot: leave the time blank until it is set, and once it is saved it also appears on receipts sent from then on.'],
  ['Can an order page run a sale price for a few days?',
   'Yes. A menu item can carry a sale price with the date and time it ends (“sale” in the advanced menu editor: the price, the London date-time it ends, and a label such as “Black Friday flash sale”). Until then every order is charged the sale price, worked out on the server at the moment the order is placed, so the change happens on time without you doing anything; your website shows the sale price with the full price struck through, and Your order pages shows both.'],
  ['What is a bank-transfer pre-order?',
   'If your site offers bank transfer instead of (or as well as) card, an order arrives under Pre-orders as “awaiting bank transfer”, with both of you emailed. Once the money lands, tap “Mark paid”: that confirms it, rolls it into the day’s pre-order booking, creates the client and emails the customer, exactly like a card payment would.'],
  ['How does the kitchen list on Pre-orders work?',
   'Each day’s orders (each order page separately) start with a kitchen list: how many of each box, then one block per part of your menu, in the order your menu asks (for a bowl: Base, Protein, Toppings, Steak), with every ingredient counted inside its block, most used first. Extras are counted in with their part, the full quantity first and the extras beside it: “Beef mince 5 (1 extra)” means five portions of beef mince to cook, one of them an extra; an extra side sits in Sides the same way. The steak block counts steaks, so a bowl with steak and an extra steak counts twice in how it’s cooked. A half-and-half bowl counts once in each base. Orders still awaiting a bank transfer are counted too, so you can shop the day before; untick the box at the top of the list to see paid orders only. Cancelled orders and card payments that never went through are left out.'],
  ['A customer says they placed an order or sent an enquiry, but it isn’t in Command. Why?',
   'Every order, enquiry and review that reaches Command is saved, and both of you are emailed straight away; an order waiting for a bank transfer also shows under “Waiting for you” on Today and under Pre-orders. Until 10 December 2026 a hidden spam check on the website’s forms could throw a real one away when the customer’s browser had filled in their details for them (a saved address with a company name in it), while the page still told them it was received and that a copy had been emailed. That is fixed: orders never go through a spam check now, and the check on enquiries and reviews can no longer be filled in by a browser. If someone says they ordered before then and it isn’t there, look in your bank for their transfer (their name is the reference) and ask them to send the order again, or by WhatsApp.'],
  ['Can I search my invoices for a dish, and send a receipt once I’m paid?',
   'Yes. The Invoices tab (Finance) now shows the client on every row and has a search box that matches the number, the client, the status and every line item, so typing “jollof” lists every invoice that dish was ever on (with the matching lines shown under the client). Each row also has “Confirm paid + receipt”: it marks the invoice paid today (if it isn’t already) and emails the client a receipt of payment with a link to the paid invoice. On an invoice already marked paid the button reads “Send receipt”. Nothing sends if the client has no email on file. In the new Command the same button is on every invoice on the Money page, and inside every invoice wherever you open it (Money, a Job page, a client’s page): it saves what’s on screen first, then shows you the receipt.'],
  ['Can I change the wording of my receipts?',
   'Yes. Settings → Invoices → Receipts has two boxes: the receipt-of-payment email sent from an invoice (“Confirm paid + receipt”) and the WhatsApp receipt copied from Pre-orders. Write them in your own words and keep the curly-brace placeholders ({client}, {amount}, {boxes}, {total} and so on) where the figures should go; they’re filled in automatically. Leave a box blank to use the built-in wording.'],
  ['How do I bill a client for groceries I bought for them (reimbursement)?',
   'On the invoice editor, under the line items, use “+ Upload a grocery receipt”: pick the photo or PDF of the shop receipt and it adds a “Groceries (receipt attached)” line. Type the amount on that line (and rename it if you like), then save and “Send to client” as usual. The client sees a “View receipt” link beside that line on the invoice, so personal chef grocery reimbursements go out on the same invoice as your fee.'],
  ['What does the client actually receive as a receipt, and can I see it first?',
   'A designed receipt document in your branding (logo, colour, business details): “RECEIPT”, the amount paid, the date, what it was for, and “Paid in full”, laid out like your invoices and printable. For an invoice it lives at the invoice link with /receipt on the end; for a pre-order at its own /r/ link. The email carries that link. “Confirm paid + receipt” on an invoice and “Mark paid” on a bank-transfer pre-order both open a preview of that document first, with the email folded underneath and one confirm button; nothing is sent until you press it. The WhatsApp receipt opens as an editable preview you can tweak before copying. Settings → Invoices → Receipts shows both email templates filled with sample details as you type.'],
  ['Can I try my website’s order page as a customer would, without placing a real order?',
   'Yes. Open your order page with ?preview=1 on the end of the address (Pre-orders has a “Preview as a customer” button once your website is set under Settings → Business). The whole journey runs as a customer sees it, but nothing is saved, emailed or charged, and at the end it shows the emails they would receive: the awaiting-payment copy and the receipt that goes out when you mark the order paid.'],
  ['How do I send a WhatsApp receipt for a pre-order?',
   'On Pre-orders, any paid or collected order has “Copy WhatsApp receipt”: it copies a ready-made message (every box, the total, the day, the collection point or delivery address, with blanks for the delivery window and fee) so you paste it into WhatsApp and fill in the figures. The customer also gets an email receipt automatically the moment you mark the order paid.'],
  ['Can visitors leave reviews on my website?',
   'Yes (Pro+). A review form on your own site posts to your enquiry token (the same one as the public enquiry form) with a star rating, name, event and date. Each review lands under Reviews as “Awaiting approval” and emails you; nothing shows publicly until you approve it. Approved reviews are served to your site straight away, and you can hide or delete any of them. Reviews you type in on a client’s card stay private unless you choose “Show on site”. Two steps control where a review appears: Approve puts it on your site’s Our Portfolio page under Client testimonials, and “Feature on home page” (approved reviews only) also makes it a rotating highlight on your home page. Both are reversible, and the Reviews page has a short “Where reviews go” guide.'],
  ['Can customers order and pay on my own website? (Pre-orders)',
   'Yes — Pre-orders (Pro+) lets a lunch service or pop-up take orders on your own site, paid by card before they count. Your “offer” (the menu with choice groups and prices, collection slots, delivery policy and order cut-off) lives in Pre-orders and every order is priced from it on the server, so nobody can change a price in the browser. Each box is named by the customer so labelling is a read-off. Paid orders arrive by email to you and the customer, appear in Pre-orders grouped by day, and roll into one confirmed booking per day on your calendar (so they show on your dashboard and calendar feed without flooding the diary); the customer becomes a client. Card payments go into your own business’s Stripe account, never anyone else’s, and the page shows “Card payments are live” once it’s connected; until then customers pay by bank transfer (each order arrives as “awaiting bank transfer” and you mark it paid when the money lands), or your site hands the order over by WhatsApp or email.'],
  ['Can I pull price-book items into online orders and my inventory?',
   'Yes — the same price-book search is on both. When you track an online order, search above the “What’s in it” box: each pick joins the item summary, adds its price to the cost and fills in the supplier if it’s empty. You can also link the order to a booking, so it shows on that event’s Orders tab and nothing arrives after prep day. When you add a stock item to Inventory, the search fills the whole form — item, quantity, unit, cost per unit (worked out from the pack price) and supplier — ready to adjust before you save.'],
  ['Can a menu dish be offered in more than one size?',
   'Yes. On any dish (Menus, or a booking’s Menu tab) tap “Offer multiple sizes” and add each size with its own price — e.g. 32oz £9, 58oz £15. Each size then appears as its own option when you pull the dish onto an invoice or quote.'],
  ['Can I add my bookings to my phone calendar?',
   'Yes. Calendar → Phone & notifications has your private calendar link: add it to Apple, Google or Outlook calendar (subscribe by URL) and your jobs, shop, prep, tastings and to-dos appear alongside everything else, updating by themselves as you change them here. For your Diary’s colours on an iPhone, use “Your colours on your iPhone” on the same page. It’s read-only and the links are private to you.'],
  ['Can I brand my invoices?',
   'Yes. All of it lives in its own Settings → Invoices tab: your brand colour (a picker with a live preview colours the heading, total and table line), numbering format, how clients pay you, deposits, default notes and your footer line. Your logo and business name come from Settings → Business. You can also rename the tax line to suit where you trade — VAT, BTW, TVA and so on — under Settings → Invoices → Invoice defaults. When building an invoice, use “Add a menu item” to pull a priced dish straight onto a line, or “Add a charge” for delivery/service fees. Link the invoice to a booking and its menu items copy into that booking’s Menu tab when you save — so you never enter the menu twice. It works the other way round too: if you invoice first, open the booking’s Menu card and choose “Pull the menu in from an invoice” — every line becomes a dish with the full breakdown kept (quantities fold into the price and show as ×N, day/section headings carry over as each dish’s note; charges are left out).'],
  ['Can I show my bank details and take a deposit on invoices?',
   'Yes — in Settings → Invoices → “How clients pay you”, fill in your account name, bank, sort code and account number; they print as a single payment line on every invoice. You can also add a payment link (Stripe, PayPal, SumUp or Monzo.me) so clients can pay online — set the button label too. For deposits, set a default deposit % in “Invoice defaults” (0 = pay in full), or choose “Payment terms” on any individual invoice; the invoice then shows the deposit due and the balance. The closing footer line is customisable too — blank uses “Thank you for your business.”'],
  ['Can I duplicate an invoice, reorder lines or add day/section headings?',
   'Yes. Open any invoice and tap “Duplicate” to start a fresh draft copy (new number, nothing sent). On the line items, the copy icon duplicates a single line, and “Add break” inserts a heading row with no price — handy for grouping (e.g. DAY 1, DAY 2) on one invoice. Drag the ⠿ handle beside any line to move it up or down. Notes keep their line breaks, so press Enter for new lines. And when you tap “Send to client”, you’ll now get a preview of the invoice and a confirm step before anything is emailed. Building a long one over several sittings? Tap “Save draft” at any point — your work is stored and the editor stays open, and the same button on quotes works the same way; pick a saved draft back up any time from your invoices or quotes list.'],
  ['Can I set my own invoice and quote numbers?',
   'Yes — fully. In Settings → Invoices → “Invoice & quote numbering”, build the format from simple tokens: {n}/{nn}/{nnn} for the running number and {DD} {MM} {YY} {YYYY} for the date. So “INV-{YYYY}-{nnn}” gives INV-2026-001, and “{nn}{DD}{MM}{YY}” gives 23200626 (your 23rd invoice, dated today). A live preview shows your next number as you type. Already generate invoices in another app? On a booking’s Money tab, tap “Upload” to attach the PDF — it shows as a preview on the booking and in Finance.'],
  ['Can I import my existing clients?',
   'Yes — on the Clients page tap “Import”, and upload a CSV file (from Excel or Google Sheets: File → Download → CSV). The first row should be headers; a Name column is required, and Email, Phone, Company, Address, Allergies and Notes come along when present. Anyone already in your list (same name or email) is skipped, never duplicated — so you can safely re-run an import.'],
  ['Can I export my data?',
   'Always — your data is yours. Settings → App & integrations → “Export your data” downloads CSV files of your bookings, clients, invoices and expenses (open them in any spreadsheet or hand them to your accountant). There are quick export buttons on the Clients, Finance and Allergen-matrix pages too.'],
  ['How do I cancel or change my plan?',
   'Settings → Membership shows your plan and payment history, and lets you switch tier (upgrade or downgrade) yourself and cancel any time. With card billing a tier change is prorated on your next invoice; on the Founders Membership, contact support so your lifetime rate is preserved. When you go to cancel, we’ll first offer a smaller plan in case a lighter tier suits better — you can switch and keep everything, or cancel anyway.'],
  ['How do I see what’s new when the platform updates?',
   'Open Settings → Version (or tap the version at the foot of any page) for the release notes — short bullet points of what changed in each update, newest first, like an app’s “What’s New”. Each release has its own version number that updates whenever we ship something new.'],
]

function Faq({ q, a }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="rounded-xl border border-line bg-card shadow-card">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center gap-3 px-4 py-3.5 text-left">
        <Icon name={open ? 'chevronDown' : 'chevronRight'} size={15} className="shrink-0 text-copper" />
        <span className="flex-1 text-sm font-medium">{q}</span>
      </button>
      {open && <p className="border-t border-line/60 px-4 py-3 text-sm leading-relaxed text-fg/65">{a}</p>}
    </div>
  )
}

function MiseChat({ onEscalate }) {
  const [messages, setMessages] = useState([
    { role: 'assistant', content: 'Hi — I’m Mise. Ask me anything about using The Creatiste Command.' },
  ])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [offline, setOffline] = useState(false)
  const endRef = useRef(null)
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages, busy])

  const send = (e) => {
    e.preventDefault()
    const text = input.trim()
    if (!text || busy) return
    const next = [...messages, { role: 'user', content: text }]
    setMessages(next)
    setInput('')
    setBusy(true)
    api.post('/ai/support-chat', { messages: next })
      .then((r) => setMessages((m) => [...m, { role: 'assistant', content: r.reply }]))
      .catch((err) => {
        if (err.status === 503) {
          setOffline(true)
          setMessages((m) => [...m, { role: 'assistant', content: 'I’m offline right now — please use the support request form below and a human will get back to you.' }])
        } else {
          setMessages((m) => [...m, { role: 'assistant', content: `Something went wrong (${err.message}). Try again, or send a support request below.` }])
        }
      })
      .finally(() => setBusy(false))
  }

  return (
    <Card title="Ask Mise" pad={false}>
      <div className="scrollbar-thin max-h-72 space-y-2.5 overflow-y-auto px-4 py-3">
        {messages.map((m, i) => (
          <div key={i} className={cls('flex', m.role === 'user' ? 'justify-end' : 'justify-start')}>
            <p className={cls('max-w-[85%] rounded-xl px-3 py-2 text-sm leading-relaxed',
              m.role === 'user' ? 'bg-copper text-ink' : 'bg-parchment/70 text-fg/80')}>
              {m.content}
            </p>
          </div>
        ))}
        {busy && <p className="text-xs text-fg/40">Mise is typing…</p>}
        <div ref={endRef} />
      </div>
      <form onSubmit={send} className="flex gap-2 border-t border-line/70 p-3">
        <Input placeholder="e.g. How do I add a staff member?" value={input} onChange={(e) => setInput(e.target.value)} disabled={offline} />
        <Button size="sm" disabled={busy || offline}>Send</Button>
      </form>
      <p className="border-t border-line/60 px-4 py-2 text-xs text-fg/45">
        Still stuck? <button className="font-medium text-copper underline" onClick={onEscalate}>Send a support request</button> — a human will reply by email.
      </p>
    </Card>
  )
}

export default function Support() {
  const { user } = useAuth()
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(null)
  const formRef = useRef(null)

  const submit = (e) => {
    e.preventDefault()
    setBusy(true)
    api.post('/support/request', { subject, message })
      .then((r) => setDone(r.ticket_id))
      .catch(toastErr)
      .finally(() => setBusy(false))
  }

  return (
    <div>
      <PageHeader title="Help & FAQs" sub="Answers first, Mise second, a human whenever you need one." />
      <div className="grid gap-5 lg:grid-cols-5">
        <div className="space-y-2 lg:col-span-3">
          {FAQS.map(([q, a]) => <Faq key={q} q={q} a={a} />)}
        </div>
        <div className="space-y-5 lg:col-span-2">
          {user?.is_founder && (
            <div className="flex items-start gap-2.5 rounded-xl border border-copper/40 bg-copper/10 px-4 py-3">
              <Icon name="star" size={16} className="mt-0.5 shrink-0 text-copper" />
              <p className="text-sm leading-relaxed text-fg/75">
                <span className="font-semibold text-copper">Founders direct line</span> — as Founding member
                #{user.founder_number}, your requests go straight to the founder and jump the queue.
              </p>
            </div>
          )}
          <MiseChat onEscalate={() => formRef.current?.scrollIntoView({ behavior: 'smooth' })} />
          <div ref={formRef}>
            <Card title="Send a support request">
              {done ? (
                <div className="py-4 text-center">
                  <Icon name="check" size={26} className="mx-auto text-sage" />
                  <p className="mt-2 font-display font-semibold">Request #{done} sent</p>
                  <p className="mt-1 text-sm text-fg/55">We'll reply to {user?.email} as soon as possible.</p>
                </div>
              ) : (
                <form onSubmit={submit} className="space-y-3">
                  <Field label="Subject"><Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="What's it about?" required /></Field>
                  <Field label="Tell us what's happening">
                    <Textarea rows={4} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="The more detail, the faster we can help…" required />
                  </Field>
                  <Button className="w-full" disabled={busy}>{busy ? 'Sending…' : 'Send request'}</Button>
                  <p className="text-xs text-fg/40">Goes straight to the support inbox, and we reply to your account email.</p>
                </form>
              )}
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
