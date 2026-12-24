# CLAUDE.md — project handover & working notes

Read this first in every new session. It replaces lost chat history.

**Founder / platform owner:** Ellice Nweje — founder of The Creatiste Command
(account owner, ellicenweje1@gmail.com). Ellice runs The Creatiste Catering and built
this platform; all decisions are hers. (Git-history heads-up: some early commits were
authored under a relative's Google login that was used to access Claude, so older
commit authorship may show a different name/email — the project is entirely Ellice's.)

## Owner feedback backlog — live list, collected from 2026-06-16 (Ellice, from real use)
Ellice is sending pointers "in bits" from using the live platform. Capture each here as it lands
so nothing is lost between sessions. Status: 🔲 not started · 🛠️ in progress · ✅ done · ❓ answered.

1. ✅ **"Keep me logged in" / stay signed in — DONE (22nd wave).** Fixed by the persistent disk (#2):
   `DATA_DIR/.secret_key` now survives deploys, so the SQLite-wipe logout cause is gone. (Original analysis below.) Today: JWT in `localStorage` (`cc_token`),
   `TOKEN_TTL_DAYS=7` — sessions already persist ~7 days, then 401 → `/login`. The likely real
   cause of surprise logouts is the **free-tier SQLite wipe on every deploy** (user row vanishes →
   `get_current_user` 401 "User no longer exists" → `api.js` clears the token). Plan: add the
   persistent disk (infra — see #2) AND optionally lengthen the TTL + add sliding refresh and/or a
   "Remember me" choice on login.
2. ✅ **"How do my updates affect live users in real time?" — answered; and its URGENT disk caveat is now DONE (22nd wave): the persistent disk + always-on Starter are live & verified, so deploys no longer wipe data.** — answered in chat. Merge→`main`→
   Render redeploys (~1–3 min build; brief blip on the free tier's single instance); existing
   logins survive a deploy (token is client-side, `SECRET_KEY` is a stable env var); a user with the
   app already open keeps the old frontend until they reload/navigate (SW is network-first, so a
   reload picks up the new build); `ensure_columns` migrations are additive and auto-run at boot.
   **URGENT caveat: on the free tier every deploy/restart WIPES the SQLite DB** — all chef data gone,
   only the admin recreated. So right now a deploy = total data loss for any live chef. **Add
   `DATA_DIR=/var/data` + a paid persistent disk on Render before any real chef signs up.** (Also
   the true fix for #1's logouts.)
3. 🔲 **Keep the FAQs pages continuously up to date (standing instruction).** Two FAQ surfaces now: the
   detailed in-app help is the `FAQS` array in `frontend/src/pages/Support.jsx`, and the **public, pre-sign-up
   FAQ** is the `Faq` component in `frontend/src/pages/Legal.jsx` (route `/faq`, same format as Terms/Privacy) —
   plus a few Q&As on Landing/Home. Whenever a feature ships or changes, update BOTH to match — part of "done".
4. ✅ **Support feature — confirmed working (Ellice, 2026-06-16).** The Support page (`/app/support`)
   posts `/support/request` → creates a SupportTicket (Admin → Support) + emails `SUPPORT_EMAIL`
   (`command@thecreatistecatering.com` via Resend), and Ellice confirms this works. The **“Ask
   Mise” AI chat** is now **live too** (22nd wave — `ANTHROPIC_API_KEY` set); its 503 fallback to the
   support form only appears if the key is ever removed. So: support = live, Mise chat = live.
5. ✅ **Split Settings into individual pages — DONE (14th wave).** `/app/settings` is now a layout
   with a sub-nav (Profile · Security · Appearance · Membership · App & integrations); each section
   is its own route/page. Details in the fourteenth-wave notes below.
6. ✅ **Bookings pending/open-enquiries pipeline — DONE (14th wave).** New "Pipeline" view on
   Bookings: a 4-stage lead board (enquiry→quoted→confirmed→in_prep) showing the client's rough
   details on each card, with quick edit + one-tap advance. Details in the fourteenth-wave notes.

7. ✅ **Menu master page — DONE (16th wave).** New **Menus** section (Kitchen nav, all plans): set
   menus built from recipe items (each course can link a recipe sheet), **a PDF attached per menu**
   to share, plus menu type, price/head and live/archive. New `menus` table via `crud_router`. The
   menu's title feeds a **"Menu" dropdown on New Booking** (new `bookings.menu_type` column, shown on
   the booking detail). Sharing the PDF to **enquired** clients rides on #8 (WhatsApp/email contact).
   Details in the sixteenth-wave notes below.
8. ✅ **WhatsApp / email "Contact client" — DONE (17th wave).** A **Contact client** button on a
   booking (Client card) and on each client opens a modal: the chef's **template message** pre-filled
   (placeholders {client}/{business}/{event}/{date}) with **Open in WhatsApp** (`wa.me/<digits>`) and
   **Open in email** (`mailto:`), plus an **Attach a menu PDF** picker that drops the menu's public
   `/uploads/…pdf` link into the message — the way set menus get shared to enquired clients. The chef
   sets the **preferred channel + template** in **Settings → Business → Contacting clients**. Details
   in the seventeenth-wave notes below.
9. ✅ **Business profile page — DONE (15th wave). Internal** (Ellice's call: chefs keep their own
   public sites/booking, so no public page). New **Settings → Business**: logo (reuses `avatar_url`),
   description, **services list** (editable chips), business contact email, social links, and a
   **gallery** (multi-photo upload). The **services list now powers the New-Booking "Event type"
   dropdown** (free text still works). Owner-only. Stored as additive `users` columns. Menu-type
   dropdown follows with #7. Details in the fifteenth-wave notes below.
10. ✅ **Tastings icon — DONE.** Was `cup`→`spoon` (14th wave); Ellice then changed it to a **`fork`**
    glyph in `ui.jsx`. Every Tastings usage (sidebar, Home guide, Landing, Tastings empty state, intro
    film) points at `fork`; the old `cup` and `spoon` glyphs are removed. (Live on `main`.)
11. ✅ **Modal: stop discarding entries on accidental click-off — DONE (14th wave, follow-on).** The
    shared `Modal` (`ui.jsx`) no longer closes on a backdrop click — close only via the X or Escape.
    Fixes the data loss across every form modal in the app.

### Second batch (collected 2026-06-17, twenty-first wave)
12. ✅ **Shopping-page "Shop" dropdown steered from the Supplier page — DONE (21st wave).** The shop
    field on each shopping-list item is now driven authoritatively by the chef's **Suppliers** (the
    generic starter shops only show until they've added suppliers), with an inline hint linking to
    Suppliers. Ties into #16. `frontend/src/pages/Shopping.jsx`. (It already pulled supplier names —
    this makes suppliers the source of truth + wires the shop→supplier→route-address chain.)
13. ✅ **Founders tab stays after every seat is filled — DONE (21st wave).** Was already structurally
    true (the admin Founders tab is unconditional and the price/seats fields are always editable, even
    when the programme is "closed"/full). Added explicit copy in `FoundersPanel` (`pages/Admin.jsx`):
    "This tab stays here for good … adjust the lifetime rate below if you ever need to." So Ellice can
    always track members + amend pricing.
14. ✅ **Admin email notifications for account events — DONE (21st wave).** New `mailer.notify_admin()`
    → emails **`SUPPORT_EMAIL`** (the verified `command@thecreatistecatering.com`) on: a **chef
    sign-up** (`auth_router.register`), a **new subscription/activation** (`billing._activate`, fires
    once per checkout — idempotent), a **plan change** (`billing.change_plan`, says upgraded/
    downgraded), a **cancellation** (`billing.cancel`), plus webhook **payment-failed → suspended** and
    **Stripe-side cancel/period-end** (guarded against duplicates). Best-effort/no-op until email is
    configured. ⚠️ Ellice wrote the inbox as `command@creatistecatering.com` (missing "the") — routed
    to the real verified `command@thecreatistecatering.com` (= `SUPPORT_EMAIL`); change the env var if
    she truly wants a different address.
15. ✅ **Unsubscribe retention — offer a lesser plan — DONE (21st wave).** Clicking "Cancel
    subscription" (Settings → Membership) now opens a **retention modal** first: it offers the
    cheaper tier(s) with a **"Switch & stay"** button (reuses `/billing/change-plan`), plus "Cancel
    anyway" / "Never mind". Smallest-plan chefs see a gentle goodbye; founders see a lifetime-rate
    warning. Pure frontend (`pages/Settings.jsx`).
16. ✅ **Saved shopping lists → route stops dropdown — DONE (21st wave).** The route editor
    (`pages/RoutesPage.jsx`) has an **"Add stops from a shopping list…"** picker: choosing a list turns
    each distinct shop on it into a stop, with the **address auto-filled from the matching Supplier**
    (skips "Anywhere"/blanks and shops already on the route). Pairs with #12. Pure frontend.

**Sequencing:** first batch all done (4 confirmed; 3 standing). Second batch (12–16) all done in the 21st
wave. **1 & 2 (stay-logged-in / real-time) — ✅ DONE (22nd wave, 2026-06-19):** the persistent disk +
always-on Starter instance are live and verified, so the SQLite DB and `.secret_key` survive deploys.
**Mise AI chat is live too** (`ANTHROPIC_API_KEY` set, `AI_MODEL=claude-sonnet-4-6`). **The whole backlog is
now cleared** — only the standing FAQ rule (#3) remains ongoing.

### Third batch (collected 2026-06-25, twenty-third wave — on-the-go amendments from live use)
All built + verified this wave (branch `claude/optimistic-meitner-yqvl2l`) — **merge to `main` to deploy**.
17. ✅ **Tasks: priority dropdown in the quick-add bar, with a blank "No priority" option** — was only in
    the edit modal before; now in the composer (`Tasks.jsx`). Blank priority stores `""` and shows no badge.
18. ✅ **Tasks: due *time* in the quick-add bar** (`due_time` already existed on the model; just exposed it).
19. ✅ **Tasks: grouped by date chronologically (Overdue · Today · Tomorrow · each day · No date), and
    auto-ordered by time within each day** — untimed sink to the bottom; overdue stays red at the top.
20. ✅ **Shopping: active bookings pulled into the page header** — a "Shopping for · active bookings" strip
    (confirmed/in-prep, date≥today) with a one-tap "List" to start a shopping list for that event.
21. ✅ **Shopping: amend an item already on a list** — pencil → Edit-item modal (name/qty/unit/shop/cost/note).
22. ✅ **Shopping & Packing: bigger tick boxes on phone** — `h-7 w-7` on mobile, `h-5` desktop (verified 28px vs 20px).
23. ✅ **All checklist items: drag to reorder** — new touch-friendly `frontend/src/sortable.jsx` (`DragList` +
    `GripHandle`, Pointer Events so it works with finger or mouse), wired into Shopping + Packing item lists
    (reorders **within a shop/category group**; refills that group's positions in the master JSON array, other
    groups untouched). NOT added to Tasks — those auto-order by date/time per #17–19 (would conflict).
24. ✅ **Supplier price book: amend a logged price inline** (pencil → row becomes an edit form; saving stamps
    `last_checked`=today) **and it's listed A–Z** (backend already ordered by item_name; also sorted client-side).
25. ✅ **Tasks: phone notification before a task times out** — full **Web Push**, *inert until VAPID keys are set*
    (house pattern). See the wave notes below for the env vars + the iOS "add to Home Screen" caveat.

### Fourth batch (2026-11-30) — THE REDESIGN BRIEF (supersedes piecemeal fixes)
26. ✅ **Rebuild Command as a modular, site-linked platform** — **BUILT on 3 Dec 2026 as "the new Command", a switchable
    version on the same data, and MERGED to `main` the same day on her word ("Merge")**. See the 3 Dec
    session below. (Her 2 Dec reply asked for changes to the classic UI first, items 27–31; on 3 Dec she made clear the
    "new version" she meant is the prototype itself.)

### Sixth batch (2026-12-03) — "I meant the version you showed me… where I can select my features and everything is new"
33. ✅ **The new Command built** (the 30 Nov prototype for real, switchable, same data): setup (link website → choose tools), Today with
    cook day + jot pad, Enquiries inbox, Diary, Clients with date requests, one Job page, cook day, Money, More, Your tools, Your website.
    Verified and **merged to `main` on 3 Dec 2026 ("Merge")**. See the 3 Dec session.

### Seventh batch (2026-12-03, after the merge) — from her first use of the new Job page
Built + verified on branch `claude/creative-platform-scan-03hsi4` and **merged to `main` on 3 Dec 2026 ("Merge all changes")**. See the follow-on under the 3 Dec session.
34. ✅ **"I need to be able to amend the shop when putting ingredients in"**: a shop button beside the add box (sticky, "Usual shop" by
    default) + tap any item to change its name, how much and its shop (chips + "New shop"); "2kg rice" fills the quantity.
35. ✅ **"One overall shop / prep list if the days are the same for different bookings… instead of switching between pages when out and
    about"**: the day's lists page (`/app/day/<date>`): one shopping list + one prep list for every job shopping/prepping that day, the same
    thing for two jobs = one line, one route, works with no signal.

### Eighth batch (2026-12-03, evening) — "It's not letting me click to make a list for Patricia. I've selected the cook and prep day in the invoice and isn't reflecting here"
Built + verified on branch `claude/creative-platform-scan-03hsi4` and **merged to `main` on 3 Dec 2026 ("Merge")**. See the second follow-on under the 3 Dec session.
36. ✅ **An invoice's picked days always reach the Diary, or the invoice says why**: no client = a yellow note + "+ Add a new client" in the
    Client box; after saving, "In your Diary: Event Mon 7 Dec · Prep Sat 5 Dec · Cook Sun 6 Dec" (or what's missing); two invoices on one job
    and days picked weeks ahead both work now; a day of your own like "Cook" gets a List button with the job's prep list.

### Ninth batch (2026-12-08) — "I also now can't see my total turnover overall or other money elements"
Built + verified on branch `claude/creative-platform-scan-03hsi4` and **merged to `main` on 8 Dec 2026 ("Merge")**. See the third follow-on under the 3 Dec session.
37. ✅ **Money shows the money again**: turnover all time / this year / this month (paid invoices + order pages + date deposits), owed,
    profit after spent, month by month (year switch, table), by service, spent by category + every expense, every invoice (no 60 cap),
    the 6 Dec receipt button kept on every row (a receipt now also moves the job to booked), spreadsheet downloads; a Money chip on Today.
    Insights + Expenses switched on for her once.

### Tenth batch (2026-12-10) — "This order isn't come in on my end." (screenshot: Ife's Clean Dream order, "Order received")
Built + verified on branch `claude/creative-platform-scan-03hsi4` and **merged to `main` on 10 Dec 2026 ("Merge")**. See the fourth follow-on under the 3 Dec session.
38. ✅ **No order, enquiry or review is ever thrown away because the customer's browser filled in their details**: the hidden spam-trap
    box was called "Company" and Chrome's autofill filled it from a saved address, so Command silently dropped the submission while the
    page said "received". Orders now have no trap at all; enquiries/reviews/sign-in use a box autofill can't recognise.
39. ✅ **"Full order attached I need it in my system"** (her two screenshots of Ife's ten bowls): put back on her account at start-up,
    exactly as on Ife's screen, awaiting the bank transfer, nothing emailed (Mark paid sends Ife the usual receipt).

### Eleventh batch (2026-12-10, evening) — "I need the pre order kitchen list grouped by component so bases proteins etc"
Built + verified on branch `claude/creative-platform-scan-03hsi4` and **merged to `main` on 11 Dec 2026 ("Merge")**. See the fifth follow-on under the 3 Dec session.
40. ✅ **The Pre-orders kitchen list is grouped by part of the menu** (Base, Protein, Toppings, Steak; a pop-up's own groups), each
    ingredient counted in its block, most used first; orders awaiting a bank transfer count too (one tick box shows paid only). Her
    follow-up, same evening: **"Don't separate extras that's confusing the extras should be defined next to the full quantity"** → extras
    are counted in their main block, the full quantity with the extras beside it ("Beef mince 5 (1 extra)"); no Extra block, no "In all".

### Twelfth batch (2026-12-23) — "Using my invoice system in Creatiste command can you generate the breakdown as follows in the excel sheet you created attached. And save as draft so I can amend"
Built + verified on branch `claude/creative-platform-scan-03hsi4` and **merged to `main` on 23 Dec 2026 ("Merge")**; the draft lands on her
live account at the Render restart. See the sixth follow-on under the 3 Dec session.
41. ✅ **A draft invoice on her account from the "Meal prices" tab of her Claude Sheet "Caroline fight camp meal costing"**: first made
    for 4 weeks (£430), then her **"No just 1 week 10 meal breakdown please"** → one heading + the five meal lines for ONE week (3 / 2 / 2 /
    2 / 1 = 10 meals, £107.50), the delivery line in the notes, left as a draft for her to amend.

### Fifth batch (2026-12-02) — on the current UI, from her reply to the prototype
All built + verified on branch `claude/creative-platform-scan-03hsi4` and **merged to `main` on 2 Dec 2026 on Ellice's word (deployed)**; see the 2 Dec session.
27. ✅ **Per-invoice shop / prep / cook days** ("my cook days, shop days etc always change"): defaults from Your services, any day per invoice, straight into the Diary + phone.
28. ✅ **Type-ahead on invoice lines** (past lines with last price, menus incl. sizes, packages, charges; "s"/"l" = small/large size; "£45" typed on the end).
29. ✅ **Diary colour code** (paid / not paid yet / pre-orders / shop / prep / cook & other / date requests / to-dos / blocked).
30. ✅ **Colours mirrored on iPhone**: one coloured calendar per colour + a one-tap iPhone profile that adds them all.
31. ✅ **× on every search box** (clears in one tap; Escape too). Existing invoices proven untouched (drill below).
32. ✅ **A reference of the platform as it is live today** ("keep a sample version of my current platform… in case there's anything I've
    missed"): every screen photographed + described, with a Keep mark per screen. See the follow-on under the 2 Dec session.

## Latest session (2026-12-03 — THE NEW COMMAND: the approved prototype built for real, switchable, same data)
- **Her words:** after the 2 Dec merge she kept saying "Still old", then: "But I meant to have the version you showed me in a sample
  version. Where I can select my features etc and everything is new." = she expected the 30 Nov redesign prototype (link your website →
  choose your tools → five places → one Job page → cook day), not the classic screens with the 2 Dec additions. **Built today**, as a
  version she switches to (and back) with all her real data. Her Keep marks on the reference artifact were read first: none set.
- **Switch:** additive **`users.modules` JSON** (NULL = classic, every account until its owner opts in): `{mode: new|classic, on: [tool
  keys], preset, setup_done, site: {url, read, linked}}`. In the model + the single `users` key of `ensure_columns`; `PUT /auth/me`
  `{modules}` (owner only, cleaned by `nextapp.clean_modules`: unknown keys dropped, core places never stored); `enriched_user` overlays
  `modules` from the owner (staff follow). Frontend: `App.jsx AppFrame` renders `next/Shell.jsx` or the classic `AppShell`; `ByMode`
  swaps route elements (index → `next/Today`, clients → `next/Clients`, diary → `next/Diary`, money → `next/Money`; in new mode
  `/app/calendar?job=` → `/app/job/:id`, `?tab=services|phone` → `/app/services|phone`, `/app/bookings` → Enquiries, `/app/bookings/:id` →
  the Job page). **Way in:** a gold "Try the new Command" card on the classic Today, **shown on the platform owner's account only**
  (`role admin`; to offer it to every chef, drop that check in `pages/Today.jsx NewCommandCard`) → **`/setup`** (full screen: intro → 1 ·
  Link your website → 2 · Choose your tools → Open my Command). Back: More → Your tools → "Go back to the classic Command"; the classic card
  then reads "Switch back to the new Command" (one tap, no setup again).
- **Tools (`frontend/src/next/modules.js`, keys mirrored in `nextapp.CORE/TOOLS`):** 4 always on (Today, Enquiries, Diary, Clients) + 28
  switchable in 4 groups (Get booked / Get paid / Get ready / Run the business), incl. Paid & booked, To-dos and Menus beyond the prototype's
  list. `toolOn(user, k)` gates nav, More, Today cards, Job sections, Diary steps; plan-locked and owner-only tools respect the plan/staff.
  Presets: **The Creatiste Catering (her account only)**, Private chef, Caterer, Meal prep, Bakery & cakes, Pop-ups. `toolPages()` = one
  entry per page (invoices → "Money"; phone calendar + notifications → one "Phone & notifications").
- **Backend `routers/nextapp.py` (prefix `/api/next`):** `enquiries` (website enquiries = bookings whose notes carry "received via the
  public enquiry form", plus enquiry-status bookings and any with `enquiry_state`; `parse_enquiry` reads back the lane, service, budget, the
  customer's own message and every "Key: value" answer the catering site puts in the notes), `PATCH enquiries/{id}` {state: new|replied|
  invoiced|booked|closed} (closed = "Not for us" → cancelled, reopen restores), `POST enquiries/{id}/hold` and `POST holds` (Hold a date:
  without a deposit → `quoted` = pencilled; with one → `date_hold` + `awaiting_deposit` + confirmed, exactly like an accepted website
  request, and `email:true` sends `holds.confirm_emails`), `today` (snapshot + new enquiries, requests, deposits owed, owed invoices, cook
  summary, jots, ticks), `diary?from&to` (calendar_days + ticks + cook days + requests), `clients`, `clients/{id}` (requests, held dates
  incl. lapsed, jobs with pay state, invoices, enquiries), `jobs/{id}` (job_detail + menu lines from the invoice + its shopping list + page),
  `PATCH jobs/{id}/page` {prep, memo, ticks}, `POST jobs/{id}/tick`, `jobs/{id}/suggest` (shop: ingredients of recipes whose title
  matches a dish on the invoice, "bought before" from past lists with their shop, the price book with its supplier; prep: earlier jobs of the
  same service, then "Every job" defaults), `cook/{day}` GET/PUT, `cook-days`, `money`, `site`, `POST site/read`, `POST site/menu`,
  `upcoming-jobs`, `badges`. New additive **`bookings.enquiry_state`** (single `bookings` key) and new tables **`jots`** (crud at
  `/api/jots`), **`job_pages`** (prep list, memo, ticks per job: kept OUT of `job_plan` so the jobs engine is untouched), **`cook_days`**
  (ticks/edits/extra lines/packed per day); all three in the admin purge cascade. Step tick key = `"<kind>|<step name>|<day>"`; a batch
  (category `delivered`) job's prep step reads **"Cook"** on Today/Diary/Job (display only, key unchanged).
- **Cook day:** jobs of category `delivered`, status confirmed+, whose prep/Cook session is that day (no step → the job day).
  `frontend/src/next/cookplan.js` writes the running order from the invoices (her V2 note's stages: 5:30 wash & set up, starches/roasting,
  mac & veg, bases counted, mince & seafood merged "Cook mince & prawns", 7:30 proteins counted "1 small + 1 large", 9:00 pack up; a table
  for her dishes + keyword fallback) and pack lists in her S/L shorthand ("S + L Skinless jerk thigh", "S Mac"). Ticks, edits, added lines
  and "10.30" times are saved per day. It sits at the top of Today on a cook day; Diary marks cook days with a knife.
- **Your website:** her site (`OWNER_SITE` thecreatistecatering.com, owner account only) is "read" into ONE saved Menu (`menu_type` "From
  your website", 37 dishes with 32/58oz and 17/23oz foil-pack sizes) from **`OWNER_SITE_MENU` in nextapp.py: KEEP IT IN STEP with
  `BATCHFULLY_LIST` in `site/src/content/site.js`** (Read again refreshes it). Other chefs paste a price list (one dish a line, "£9 / £15" =
  two sizes, a line with no price = a heading). The 2 Dec invoice type-ahead already suggests saved menus with sizes, so linking makes the
  price list suggest as she types; the menu switch sets it inactive and `menulines.fetchMenuItems` skips ONLY that inactive website menu.
  The other five parts are real connections shown with live counts (enquiries, services, requestable services, order pages, reviews).
  Reading any website's menu by itself is NOT built (said on the page).
- **Screens (`frontend/src/next/`):** `kit.jsx` (the prototype's look on the theme tokens: H1/Box/TapBox/Item/Tick/Switch/Chip/Tag/Btn/Sheet,
  date helpers), `Shell.jsx` (phone: brand on the five places, back arrow + title elsewhere, 5 tabs with the enquiries badge; laptop: side
  column with the switched-on tools), `Setup`, `Today` (+ `EntryRow`, jot pad with "send to a job's shopping/prep list"), `Enquiries`
  (+ detail), `Diary` (month grid, colour chips naming the client, ColourKey/BlockModal reused from Calendar.jsx, now exported), `Clients`
  (+ client page: Accept / Can't do it / Deposit in / Put back each SHOW THE EMAIL FIRST via the holds preview endpoints), `Job`, `Cook`,
  `Money`, `More`, `Tools`, `Website`, `sheets.jsx` (Hold a date, Reply/Message with the saved template → WhatsApp/email). **The invoice
  editor is the classic `InvoiceEditorModal`, reused everywhere (all her invoice features kept).** Services and Phone & notifications reuse
  the Calendar's `ServicesTab`/`PhoneTab` (exported) at `/app/services` and `/app/phone`.
- **FAQ (rule #3):** Support: what the new Command is + switching, Your tools, where enquiries land, the Job page, the cook day, the jot pad.
  Public `/faq`: "Can I choose which tools I see?".
- **Verified:** backend `scratchpad/test_next.py` **51/51**; 2 Dec suite `test_days.py` **56/56**; invoice-safety drill (`drill_make.py` on an
  origin/main worktree = today's live code, then `drill_check2.py`, the drill compared like-with-like) gives the SAME 16/17 as the live code
  on its own copy (the one difference is live behaviour: re-syncing writes calendar days back onto an invoice); upgrade drill **22/22**
  (columns + tables added, every account still classic, every /api/next and classic endpoint 200 on old data, every booking opens as a Job
  page); browser `scratchpad/next_e2e.js` (`next_run.sh` reseeds with `next_seed.py`) **76/76** desktop 1280 + phone 390, zero page errors:
  setup → tools → new Today (cook panel, running order, ticks, jot moves to a job), Enquiries (message/answers, reply → wa.me, hold with
  deposit, build invoice prefilled), Diary (chips, key, day panel, cook day), cook page (timed blocks, merged steps, pack lists, saved
  ticks/lines), Job (suggestions from recipe + price book + bought before, grouped by shop, route → Maps with the supplier address, prep,
  notes kept, a moved day shows), Clients (badges, accept → email shown → held with deposit owed → deposit in), Money, More, tools off
  removes the job's shopping section, old links redirect, classic and back, phone: no sideways scroll on 12 pages, 5 tabs + badge, back
  arrow; another chef stays classic with no card. Light theme checked by screenshot.
- **For Ellice:** after the merge (her word), Today shows "Try the new Command": tap it, link the website, keep or change the tools, Open my
  Command. On the phone, if the old page still shows: close the app fully and open it again (twice), see the 2 Dec cache note.
  One setting to change once: Batchfully Made's Prep step → the delivery day (her cook morning), under More → Your services.
- **MERGED to `main` on 3 Dec 2026 ("Merge")**, a fast-forward of the branch (main had not moved since 659d68e). Pre-merge: `npm run build`
  clean, the backend loads, the drills above (existing invoices as the live code leaves them, upgrade drill 22/22) and the e2e 76/76.
- **Not built yet / next:** reading any website's menu automatically; tools don't change the public website (switching "Date requests" off
  only hides them in Command); no FAB "new" button; the classic Bookings list/BookingDetail tabs (Orders, Packing, Designs per booking) are not
  in the Job page yet (Packing lists and others open from More).
- **No version bump** (standing rule).

### Follow-on (same 3 Dec session, after the merge — pick the shop as you add, amend the shop, ONE shopping & prep list per day)
- **Her words** (with a screenshot of the Job page's shopping list, an item open in the old name-only edit box): "i need to be able to amend
  the shop when putting ingredients in" and "i would need one overall shop / prep list etc if the days are the same for different bookings.
  instead of me switching between one page and other when out and about".
- **Shared list code `frontend/src/next/lists.jsx`** (used by the Job page AND the new day page): `ShopList` (add box + **shop button**
  `[data-shop-pill]` → `ShopPicker` sheet: Usual shop / each shop / Anywhere / a new shop; sticky until changed; each shop heading has
  "+ Add" that sets it; `parseQty` turns a leading "2kg rice" / "3 tins tomatoes" / "2x limes" into qty + unit (a plain "2 limes" stays a
  name); suggestion chips; **tap a line → `ItemSheet`**: name, how much (one row per list it's on), shop chips + "New shop", Save / "Take it
  off the list"), `PrepList` + `PrepSheet`, `RouteSheet` (moved from Job.jsx, `label` prop), `Suggest` (moved), `joinNames`.
  **Merging:** `shopRows(sources)` = groups by shop (case-insensitive, first spelling shown, Anywhere last), one row per normalised name with
  a copy per list; `qtyText` adds the amounts when every copy has a number in the same unit ("3 kg"), else "Rita 2 kg · Kofi 1 bag"; rows
  carry "for Rita and Kofi" (`tags`) and "1 of 2 done" when partly ticked. Ticking a row sets every copy; removal of a merged line is per
  list in the sheet. `prepRows` merges the same prep task across jobs the same way.
- **Changes are small ops, `POST /api/next/list-items`** `{ops: [{kind: shop|prep, list|job|day, add:{id,…} | item + set:{…} | item +
  remove}]}` → `{lists, pages}`. `job` = that booking's FIRST list (made on the first item: title "<first name> · <service>", shop_date =
  its first shop day, same as the Job page did); `day` = the first standalone list (booking_id null/0) with that shop_date (made on the first
  item: "Shopping · Thu 3 Dec"; the classic Shopping page shows it). Adds carry the browser's id (a replay adds nothing twice), set/remove on
  something gone (or another business's list/job) is skipped, so offline replays are safe. `apply_list_op` (server) and `applyItems`
  (browser) are MIRRORS: keep them identical (parity checked step by step by bundling lists.jsx with esbuild: 13/13). The browser applies ops
  first (`useListOps`: optimistic, one request at a time so two quick adds never make two lists, re-applies still-pending ops on top of each
  server answer, reloads on error), writes the page's own saved copy (`cachePut`) and patches every other saved copy (`patchCachedLists` →
  new `offline.js updateCached`: the day pages, Job pages, `/shopping` and `/shopping/<id>`); `offline.js patchCaches` returns `{queued}` for
  this path (no junk cache rows). The Job page's shopping AND prep now go through ops (its toggle/PATCH-the-whole-list calls are gone); memo +
  step ticks still use `PATCH /next/jobs/{id}/page` and `/tick`.
- **The day's lists:** `GET /api/next/day/{day}` (`_day_data`: `_day_steps` = every step session in a range from the SAME jobs the Diary
  shows (`_jobs_between` start-7 … end+MAX_BEFORE+1, plans ensured); per job: who, service, category, its steps that day with tick keys +
  ticked, flags `shop`, `prep` (non-batch prep) and `cook` (a batch job's prep = its cook day), its first list, its prep list; plus
  `day_lists` (standalone lists dated that day) and `cook` (cook_summary)), `GET /api/next/day/{day}/suggest` (`_suggest` = the old job
  suggestions generalised to several jobs: dishes of every invoice, recipe ingredients, bought before, price book, prep, and **`shops`**:
  supplier names then shops used on lists before; the Job page's `/suggest` returns `shops` too). Page `frontend/src/next/Day.jsx` at
  **`/app/day/:day`** (phone header "Shop & prep"): date with ‹ › for the day before/after, "Shopping for … Prep for …", a chip per job (→ its
  Job page), the cook-day card, the shopping list (For: Everyone = the day's own list, or one client), the prep list (For: Everyone = every
  prep job's list, or one), "Plan my route" across all the day's shops, **"Shopping done for …" / "Prep done for …"** (ticks that step on every
  job), "See this day in the Diary".
- **Ways in:** Today `ListsCard` (`[data-today-lists]`, from `today.lists` = `day_summary`: who + what's left, the same thing for two jobs
  counted once) under the cook panel; a "List" chip on each day of "The rest of the week" with a shop/prep day (`dayHasLists`); the Diary
  day panel's **"Shopping & prep list"** (`[data-open-day]`); the Job page's **"Also shopping Thu 3 Dec for Kofi"** card (`[data-mates]`,
  from `job_page.mates` = `_mates`: other jobs sharing this job's shop / prep days; a batch job's cook doesn't count as a prep list).
- **FAQ (rule #3):** Support — Job page answer (shop button, tap to change, "2kg rice"), new "Can I see one shopping list for everything on
  the same day?"; public `/faq` — one line in "Can I choose which tools I see?".
- **Verified:** backend `scratchpad/test_daylists.py` **46/46** (three jobs on one day, lists made on the first item with the right title/date,
  the day's own list, merged summary counts, ticks/moves/amounts, replay + junk + gone + other business skipped, removal, a classic list dated
  that day joins, day adds go on the first list, shop ticks, mates both ways, suggestions + shops, cancelled job leaves, 422s); parity 13/13;
  `test_next.py` 51/51, `test_days.py` 56/56 (run with `PYTHONPATH=backend … <data dir>`); browser `scratchpad/dl_e2e.js` (`dl_run.sh` reseeds
  with `dl_seed.py`) **53/53** desktop 1280 + phone 390: Today card + week List chip, merged rice = one line "3 kg for Marcia and Kofi", one
  tick buys both, shop picker → day's list, For Kofi + "2 tins coconut milk", move both copies to a typed new shop keeping each amount, route
  with addresses, merged prep + add for everyone, shopping done for both, day arrows, Job page: mates link, recipe chip into the picked shop,
  amend an existing item's shop + amount, Diary button, phone: no sideways scroll, pill on screen, edit sheet fits with both boxes visible,
  **no signal: tick + add show at once, survive a reload offline, nothing sent until back online, then both sync**; zero page errors.
- **Harness lessons:** kit `Note` dropped data-attributes (now forwards `...rest`, like the old Badge gotcha); **`NInput` has `w-full`, so a
  width class on it loses to it**: wrap the input in a sized div instead (the edit sheet's amount box pushed the unit box off the phone).
- **Not built:** packing lists aren't on the day page; a job with two shop days shows its one list on both days (ticks are shared).
- **Her "i still cant choose. a shop" (with a screenshot of the OLD Job page: name-only edit box, typed "Red Potatoes (Red Rooster)" under
  Aldi) = she was on the live version before this merge**, not a bug. Her typed "(Red Rooster)" items fix by tapping them (rename + shop).
- **MERGED to `main` on 3 Dec 2026 ("Merge all changes")**, a fast-forward of the branch (main had not moved since 3b829aa). Pre-merge:
  `npm run build` clean, the backend loads, the suites above.
- **No version bump** (standing rule).

### Second follow-on (same 3 Dec, evening — invoice days that never reached the Diary; "make a list for Patricia")
- **Her words** (screenshot of the new Today's week: Sun 6 Dec has a grey "Patricia and Breakfast · 10pm" = a phone-calendar / blocked
  line, and no Patricia job anywhere): "It's not letting me click to make a list for Patricia. I've selected the cook and prep day in the
  invoice and isn't reflecting here". Her data can't be read from here, so every way an invoice's picked days could stay out of the Diary
  without a word was found (probe `scratchpad/test_invdays.py`, 9/16 on the old code) and fixed:
  1. **No client on the invoice → never synced, silently** (the most likely one: a first-time client isn't in Clients and the Client box was
     pick-only). `sync-booking` reasons are now split ("Choose the client to put this job in your Diary." / "Add the service day to put
     this job in your Diary."). **Invoice editor (`Finance.jsx InvoiceEditorModal`):** amber `[data-diary-warning]` at the top of "Days for
     this job" while a service day is set and no client; the Client select gains **"+ Add a new client"** (`__new` → inline
     `[data-new-client]`: name / email / phone, Enter adds, Escape cancels, `POST /clients`, then picked); after every save `diary` state =
     `{where}` → `[data-diary-where]` "In your Diary: Event Mon 7 Dec, 10am · Shop Sat 5 Dec (suggested) · Prep Sat 5 Dec · Cook Sun 6 Dec"
     or `{error}` → `[data-diary-error]` (sync errors are no longer swallowed); Save & close toasts it ("Saved. In your Diary: …" sage /
     "Saved. Choose the client…" red); editing any day / the client / the time clears the line until the next save. `whereText(w)` is
     exported from Finance.jsx. Both sync replies carry **`where`** = `jobs.job_where()` (job_id, status, day_label, days, time, steps
     [{kind, label, day, time, auto}], a batch job's prep labelled "Cook").
  2. **Two invoices on one job** (one made again from its Job page, a deposit and the rest): sync returned `shared` before applying anything,
     so NEITHER invoice could change the job's days again. Now, same day → **`jobs.apply_invoice_days()`** (the picked step days + the time
     only; the job's day(s), service, package and price untouched) then `write_back` so the other invoice shows them, and a sent / paid
     second invoice still moves the job forward (`forward()`: never back, an unpaid date request waits for its deposit); different day →
     the invoice leaves that job and adopts / creates the job on its own day.
  3. **A day picked more than ~31 days before its job never showed** (the calendar, the day page, mates and reminders only looked 31 days past
     the window, though `plan_session` and the invoice allow any day). New **`jobs.jobs_touching(db, uid, lo, hi)`** = the near jobs as before
     + jobs up to **`STEP_REACH` = 366** days later that have a PICKED (non-suggested) session in range (`picked_between`); used by
     `calendar_days` and `nextapp._day_steps`; the reminder loop adds far jobs with a picked session today. The cook-day lookups
     (`cook_jobs`, `/next/cook-days`) keep their +31 reach (batch cooks are on / just before delivery).
  4. **Days of your own (custom steps, e.g. "Cook") are list days:** `_day_data` flags `prep` for custom steps of non-batch jobs (their prep
     list shows on that day); `apply_ticks` adds `e.batch` to Today/Diary entries; `dayHasLists` counts custom steps when `!e.batch` (a batch
     job's "Cook" stays on its cook day, as designed); the day page's done button covers prep + custom steps and names them ("Cook done for
     Patricia").
- **FAQ (rule #3):** Support "Can I set the shop, prep and cook days on the invoice?" (client first, any day even weeks ahead, the "In your
  Diary" line, Cook days get a List) + new "I picked days on an invoice but they aren't in my Diary. Why?"; public `/faq` "Can I just
  invoice…" (client, the invoice says where the job sits, add a client from the invoice).
- **Verified:** backend `scratchpad/test_invdays.py` **32/32** (normal + custom Cook, where summary, no client / no day reasons, second invoice
  keeps the job's price and applies its time, a paid second invoice confirms the job, shared-job day change + the other invoice follows, second invoice moved to another day = its own
  job, a prep day 48 days before its job on the calendar + day page + Today, batch job's prep called Cook, custom Cook day = prep list day,
  `batch` flags), `test_daylists` 46/46, `test_next` 51/51, `test_days` 56/56. Browser `scratchpad/pat_e2e.js` (`pat_run.sh`, seed
  `pat_seed.py` = her case: a client-less invoice with Prep Sat 5 / Cook Sun 6 / event Mon 7 Dec + a "Patricia and Breakfast" block) **31/31**
  desktop 1280 + phone 390: warning, add Patricia from the invoice (Enter doesn't save the invoice), "In your Diary" line, Today shows Prep /
  Cook / Event · Patricia with List on both days, the cook day's page has her prep list ("Cook done for Patricia"), a client-less save says so
  (panel + toast), choosing a client clears it, Save & close toast, phone fits with no sideways scroll, zero page errors; light theme checked.
  Earlier suites: `dl_e2e` 53/53, `next_e2e` 76/76, 2 Dec `e2e.js` 57/57 (two of its checks failed identically on the PRE-change code: the
  drill's sample jobs are dated from today, so on 3 Dec Kofi's shop landed on the test's day and `.first()` planned Kofi's job; write_back
  was proven working on Kofi's invoice; the test now clicks Rita's line).
- **Harness lessons:** don't pipe `reset_e2e.sh` (its backgrounded server keeps the pipe open and the run stalls): send it to a file. Sample
  data dated from today drifts into fixed-date tests: pick entries by name, not `.first()`.
- **For Ellice:** after the merge, open Patricia's invoice (Money), choose Patricia in Client (or "+ Add a new client"), Save: it says "In your
  Diary: …" and Today shows her Prep and Cook days with a List button. If it says something is missing, it says what.
- **MERGED to `main` on 3 Dec 2026 ("Merge")**, a fast-forward of the branch (main had not moved since 7b9e37c). Pre-merge: `npm run build`
  clean, the backend loads, the suites above.
- **No version bump** (standing rule).

### Receipts restored in the new Command (2026-12-06)
- **Her words:** "You've removed send receipts to clients on invoices. I wanted my features to be kept the same." The new Money page
  (`next/Money.jsx`) listed invoices without the classic Finance row button, so "Confirm paid + receipt" was only reachable through
  "Takings, expenses and quotes" → the classic Invoices tab.
- **One shared flow:** `receiptpreview.jsx` now exports `useInvoiceReceipt({onDone})` → `{start(inv, clientName), modal, busyId}` (GET
  `/invoices/{id}/receipt-preview` → `DocPreview` in `PreviewModal` → POST `/invoices/{id}/receipt`), plus `receiptLabel(inv)` and
  `canReceipt(inv)` (not void, not an uploaded PDF: `file_url` or Money's `file` flag). Used by the classic Finance list (same labels,
  titles, confirm wording as before), **every Money row** (`[data-send-receipt=<id>]`, wraps under the row on a phone), and **the invoice
  editor footer** (`[data-editor-receipt]`, so it's on Job / client / Today / Money invoices too: it saves what's on screen first, then
  opens the preview; confirm closes the editor via `onSaved`). `/app/money?receipt=<id>` opens the preview (and `?invoice=` the editor),
  then clears the address. The switchable "Receipts" tool in `next/modules.js` still gates nothing: the button always shows on invoices
  (her ask: keep the feature as it was).
- **Verified:** Playwright `scratchpad/rcpt/e2e.cjs` 34/35 (the miss = the startup weekly-backup email counted by the test, not a receipt):
  buttons per status, preview shows the real receipt document + client email, nothing marked/sent before confirm, confirm marks paid + emails,
  paid → Send receipt, no email → "Mark paid (nothing to send)", Not yet changes nothing, editor saves the edit then sends, uploaded PDF has
  no button, deep link, client page invoice, classic list unchanged, phone 390 no sideways scroll, zero page errors. FAQ (rule #3) updated.

### Third follow-on (8 Dec 2026 — the money figures back on the new Command's Money page)
- **Her words:** "I also now can't see my total turnover overall or other money elements". **Cause:** the new Money page only had "Owed to you"
  + "Paid this month" and the lists; the classic Finance overview (Paid all time, Outstanding, Expenses, Profit, the monthly chart, spend by
  category, quotes, expenses) sat behind a small ghost link at the bottom; her preset (`MINE`) had Insights + Expenses OFF; the paid list was cut
  at 60; there was no way to send a receipt from Money.
- **Backend (`nextapp.py`):** `GET /api/next/money` keeps its old keys (`owed`, `drafts`, `paid` (now ALL paid), `totals` for Today/More) and
  adds `overview` = `money_overview()`: **turnover = paid invoices + paid order pages (PreOrder status paid|collected, `subtotal`, day = `paid_at`
  else `for_date`) + paid date-hold deposits (Booking `deposit_paid` and `deposit_amount` > 0, not a tidy-up merged-away copy (`tidy.MERGED_NOTE`
  in notes), day = the booking date: a deposit has no paid date of its own)**. Deposits count because the final invoice carries them as a minus
  line. Invoices count from `paid_date` else `issue_date` (as classic). Fields: turnover/invoices/orders/deposits/spent/profit all time,
  this_year/spent_year/profit_year, this_month/spent_month, owed/owed_n/overdue_n, `years{"YYYY": {months[12]{in, invoices, orders, deposits,
  invoiced (sent/overdue/paid by issue date, drafts out), spent}, in, spent, profit, invoiced, services[{name, kind, amount, n}] (paid invoices by
  service_type, else the job's plan service, else event_type, else "No service set"; order pages by offer_title; "Date deposits"),
  categories}}` (the current year always present), `expenses` (every expense, newest first). Rows carry `email` (client has one).
- **One-off for her account:** `OWNER_MODULE_UPDATES = {"money-1": ("insights", "expenses")}` + `apply_owner_modules(db)` (called from
  `main.bootstrap` after `apply_owner_preset`): adds both to her saved `modules.on` once, recorded in `modules["applied"]` (kept by
  `clean_modules`), only when tools were already picked; switching one off later sticks. `MINE` preset now includes both. The **Insights** and
  **Expenses** tools now open `/app/money` (sections of Money; `toolPages` names any `/app/money` row "Money", so More has one Money row).
- **Frontend `next/Money.jsx` (rewritten):** gold Turnover box (`[data-money-turnover]`, `[data-turnover-value|year|month|breakdown]`, sans
  42–50px), Owed (`[data-money-owed]`, overdue count) + Profit (`[data-money-profit]`, "after £X spent"; Expenses tool) tiles, New invoice +
  Expense buttons, search (hides the charts while searching), Awaiting payment / Drafts, **Month by month** (`MonthChart`: 12 month buttons
  `[data-month]`, money in `#B08436` light / `#B8914A` dark, spent `#3B7DD8` / `#3D88E8`, checked with the dataviz validator for colour-blind
  separation and contrast on the card `#FFFFFF` / `#1A150E` (the brand gold itself fails the chroma floor, so it isn't the bar colour); tap/hover a
  month → `[data-month-readout]`; "See every month as a table"; year arrows `[data-year-switch]`), **By service** bars, **Spent** (categories +
  `[data-expense-row]` → `ExpenseFormModal`; Expenses tool), **Paid** (25 then `[data-show-all-paid]`; paid date under the amount), and
  on every row the 6 Dec shared receipt button (section above: `useInvoiceReceipt`, `[data-send-receipt=<id>]`, "Confirm paid + receipt" /
  "Send receipt", always shown, wraps under the row on a phone; `?receipt=` / `?invoice=` deep links kept); the tap area is `[data-invoice-row]`
  inside the row `[data-money-row]`. **The shared flow now also calls `sync-booking` after a receipt marks an invoice paid** (when it has a
  service day + client), so its job moves on to booked in the Diary everywhere (Money, the editor, the classic list). More box: Quotes (tool),
  CSV downloads, "The classic Finance page". Today gets a **Money** chip (`[data-today-money]`). kit `T1/T2/T3` now forward data attributes.
- **Merged with the 6 Dec receipts change (another session, on `main` as 2a3235d with the Clean Dream reel work 8a122d1):** main had moved, so
  `origin/main` was merged into the branch; `Money.jsx` resolved as this page + their shared receipt flow (my own receipt buttons dropped), notes kept.
- **FAQ (rule #3):** Support "Where do I see my turnover, what I’m owed and my profit?"; public `/faq` "Can I see my turnover and profit?".
- **Verified:** `scratchpad/test_money.py` **32/32** (every source counted once, cancelled/waiting/refunded orders and merged deposits left out,
  month/year/service/category splits, >60 paid all listed, receipt → owed down + turnover up, staff 403); one-off update **8/8** (classic untouched,
  added once, survives a save, an untick sticks, no tools picked = nothing added); browser `scratchpad/money_e2e.js` (`money_run.sh`, seed
  `money_seed.py` = her tools as before + invoices over two years, order pages, a deposit, expenses) **51/51** desktop 1280 + phone 390, zero page
  errors, light theme checked by screenshot. Regressions: test_next 51, test_days 56, test_daylists 46, test_invdays 32, next_e2e 76, dl_e2e 53,
  pat_e2e 31 (one check was date drift: on Tue 8 Dec Patricia's suggested shop day falls on her cook day, so her chip reads "Shop, Cook"; loosened).
- **Harness lessons:** the classic `Modal` has no `role="dialog"` (select `div.fixed.inset-0.z-50`); `pat_run.sh` lost its execute bit (run with bash).
- **After the merge with main:** `money_e2e` **51/51** on the merged code (receipt buttons are the shared ones, `[data-send-receipt]`, every
  non-PDF row; a receipt on a pencilled draft with a day + client moves its booking quoted → confirmed), the editor's own receipt button
  (`scratchpad/rcpt_editor_check.js`) 5/5, next_e2e 76, dl_e2e 53, pat_e2e 31; no backend file came in with the merge.
- **MERGED to `main` on 8 Dec 2026 ("Merge")**: main had moved (2a3235d receipts, 8a122d1 Clean Dream reel), so `origin/main` was merged into
  the branch (0dd6764) and main fast-forwarded to the branch. Pre-merge: `npm run build` clean, the backend loads, the suites above.
- **For Ellice:** after the deploy, Money (More → Money, or the Money button on Today) leads with the turnover. If the old page shows on the
  phone: close the app fully and open it again (twice).
- **No version bump** (standing rule).

### Fourth follow-on (10 Dec 2026 — a Clean Dream order the website said was "received" never reached Command: autofill filled the spam trap)
- **Her words:** "This order isn't come in on my end." Screenshot (a laptop on the live /cleandream): a customer, Ife, several bowls, £98.75,
  Fri 11 Dec, Delivery, bank transfer, "Order received. Thank you, Ife. … A copy has been emailed to …". Not preview mode.
- **Cause (proven):** every public form had a hidden off-screen "honeypot" box labelled **Company** (`o-company`, `x-company`, `p-company`,
  `c-company`, `rv-company`, and Command's own `/enquire/<token>`). **Chrome's address autofill fills a box it reads as "company" from the
  customer's saved address even when it is off-screen, `tabIndex=-1`, `aria-hidden` and `autocomplete="off"`.** The server treated a filled
  `company` as a robot and returned a fake 201 without saving or emailing anything, so the page said "received", the customer got no email
  and nothing reached the chef. A customer with a business name saved in their browser lost every order they placed. The same
  silent drop applied to enquiries (`public.py`), reviews (`reviews.py`) and sign-in codes (`customers.py`), and to Christmas tray /
  pop-up orders, since the site went live. **Lost submissions left no trace** (nothing saved, no log line), so how many is unknowable.
- **Reproduced with Chrome's real autofill:** `Autofill.trigger` over CDP works only on the **full Chromium** (`chromium.launch({channel:
  'chromium'})`; the default headless shell has no Autofill domain) and only over http(s), after the form has been on screen ~1s. Fields are
  Chrome's type names (`NAME_FULL`, `COMPANY_NAME`, `EMAIL_ADDRESS`, `PHONE_HOME_WHOLE_NUMBER`, `ADDRESS_HOME_STREET_ADDRESS`…).
  `scratchpad/ife/ife_e2e.cjs` (`ife_boot.sh`: fresh DB + her account, Command on :8000 with emails captured to `mail.jsonl`, the site built
  against it on :4174): old code + a saved company → the page says "Order received", **0 orders, 0 emails**; the same with no company → 1
  order + 2 emails.
- **Fix:** new `backend/app/spamtrap.py` (`TRAP_KEY = "leave_empty"`, `caught(payload, where)` logs a warning each time). **Orders (bank +
  card) never use a trap** (they must carry bowls built and priced by the page; losing a real one costs far more than a fake one; the per-IP
  limit of 8 per 10 min stays). Enquiry / review / customer sign-in check only `leave_empty`; **the old `company` key is ignored
  everywhere** (a page cached in someone's browser may still send it, filled by autofill). Site: shared `SpamTrap` in `site/src/ui.jsx`
  (label "Leave this box empty", id `*-leave-empty`, `autoComplete="off"`, `data-1p-ignore`, `data-lpignore`, `data-bwignore`,
  `data-form-type="other"`) on Enquire + the review form; the trap box and the `company` key are gone from Clean Dream, Christmas and PopUp;
  Account sign-in no longer sends `company`. Command's `PublicEnquiry.jsx` the same. Either side deploying first is safe (new site sends no
  `company`; new Command ignores it).
- **The new Command already showed waiting bank orders** ("N orders waiting for payment" under Waiting for you on Today → Pre-orders, with
  the Order pages tool on, which hers is), so a saved order could not have been missed: it was never saved.
- **FAQ (rule #3):** Support "A customer says they placed an order or sent an enquiry, but it isn’t in Command. Why?". Public `/faq` and the
  site FAQ say nothing about spam checks, so unchanged.
- **Verified:** `scratchpad/ife/test_trap.py` **24/24** (bank order with `company` saved + both emails, even `leave_empty` on an order saves,
  card path with `company` takes its normal route, preview unchanged, Pre-orders + Today list it with her name, Mark paid → paid + receipt +
  Diary day, enquiry with `company` saved + client + email, robot enquiry via `leave_empty` dropped + logged, review same, sign-in same,
  8-then-429 unchanged). Browser with real Chrome autofill: `ife_e2e.cjs` fixed site → 1 order + 2 emails; **the website as live now
  against the fixed Command** (worktree of 0306e13 built on :4175, autofill still fills its Company box) → saved + 2 emails; Christmas tray
  order via autofill on both builds → saved + 2 emails (`ife_xmas.cjs`); `ife_forms.cjs` **15/15** (enquiry + review via autofill: trap box
  stays empty, both land in Command and the new Enquiries; no Company box on /cleandream, /christmas, /soulfood; zero page errors);
  `ife_command.cjs` **8/8** (Command's own enquiry page via autofill; phone Today shows "2 orders waiting for payment · Ife" → Pre-orders
  lists her "awaiting bank transfer"); `ife_account.cjs` (sign-in code emailed, her order in her account). Regressions: test_next 51,
  test_money 32, test_days 56, test_daylists 46, test_invdays 32; site + Command builds clean.
- **LESSONS:** never name a spam-trap box after anything a browser or password manager fills (name, email, phone, address, company, title);
  `autocomplete="off"` does not stop Chrome's address autofill; never silently drop a submission that carries money (orders); a trap
  must leave a trace when it fires.
- **For Ellice:** Ife's order is nowhere in Command (it was thrown away before saving, and her "copy" email never went): contact her today
  for the order (WhatsApp) or ask her to place it again once this is live (orders for Friday stay open until 10am Friday). Anyone else who
  says they ordered or enquired and isn't in Command may have hit the same thing: check the bank for transfers with no matching order.
- **MERGED to `main` on 10 Dec 2026 ("Merge")**: a fast-forward (main had not moved since 0306e13) to 3d6e247.
- **Her answer: "I can't ask them to resubmit an order for 10 people, it's unprofessional" → she got the full order from Ife's screen
  (two screenshots) → "I need it in my system".** Nothing on the server kept it (only CORS middleware, no body logging; the site keeps the
  basket only in the open page's memory). Put back by a one-off at start-up: **`preorders.RESTORED_ORDERS`** (the ten boxes as tuples:
  who, bases, protein, toppings IN THE ORDER PICKED (the 6th/7th topping's price depends on it), extra proteins, steak, price shown) +
  **`restore_lost_orders(db)`**, called from `main.bootstrap` after `apply_owner_offers` inside a try/except that logs and rolls back, so it can
  never stop the app starting. Her account only (ADMIN_EMAIL + role admin), only while the order's date is still ahead (`_now()`, so tests
  can fix the clock), skipped when ANY order from that email for that day exists (placed again on the site, or this one after she cancels
  it), so never twice. Each box is validated, summarised and priced by her live menu (`price_box`), then given the price Ife was shown; if
  the menu no longer reads the same, the box keeps the screenshot text (fallback). Status `pending_payment`, `pay_method` bank, delivery
  (`slot_label` "Delivery (confirmed by WhatsApp)"), no phone or address (not on the screenshots; she confirms delivery by WhatsApp as
  usual and the receipt reads fine without one), random `public_id`, **nothing emailed or pushed**. `RESTORED_ORDERS` stops applying after
  11 Dec and can be emptied then. Pre-orders card: the "· phone · email" line now skips blank parts (it showed "· ·").
- **Verified:** `scratchpad/ife/test_restore.py` **46/46** (one order after two start-ups, her account, awaiting transfer, Clean Dream
  delivery, every bowl's words identical to her screenshots (typed in a second time separately) and each price, her menu prices every bowl
  the same, choices kept for the kitchen list, nothing emailed, Pre-orders + Today ("1 order waiting for payment · Ife") + receipt preview
  (all ten names, £98.75, Friday 11 December, delivery by WhatsApp), Mark paid → paid + Ife's receipt + Friday's Clean Dream day + client,
  still one after another start-up, re-placed by her = nothing added, Friday passed = nothing, another chef untouched, a renamed menu option =
  screenshot text kept, a failure inside never stops the app starting). **Drill on a database made by the live code** (worktree of
  3d6e247 with three real orders: another customer on Friday, a paid Monday one, a cancelled one) booted twice with the new code **10/10**:
  Ife's order once, the three orders identical, order pages unchanged, nothing emailed. Phone screenshots of Today and Pre-orders, zero page
  errors. Regressions: test_next 51, test_money 32, test_days 56, test_daylists 46, test_invdays 32, test_trap 24 (two of its counts made
  relative: until 11 Dec every fresh test database gets Ife's order on the admin account at start-up).
- **No version bump** (standing rule).

### Fifth follow-on (10 Dec 2026, evening — the Pre-orders kitchen list grouped by part of the menu)
- **Her words:** "I need the pre order kitchen list grouped by component so bases proteins etc so I can see the tally of ingredients more
  easily". Before: one flat list of every name across all groups (a protein and the same extra protein added together), and orders awaiting
  a bank transfer only as a line ("Plus 1 order awaiting bank transfer: 10 × Build your own bowl"), so Friday (Ife's unpaid ten) showed
  "Nothing paid yet".
- **Frontend only (`pages/Preorders.jsx` `KitchenList` + `kitchenTally`):** one block per choice group in the order the menu asks, named
  by the order page's own labels (`pages.pages[].offer.items[].groups`, found by the orders' `offer_slug`, else title, else the main page;
  if a group has gone from the menu, the label comes from the box's own `summary` ("Base: …; Protein: …", same order as `choices`), else the
  id made readable). Rows = name × count, most used first, ties A–Z. **Extras are folded into their main block** (her follow-up: "Don't
  separate extras that's confusing the extras should be defined next to the full quantity"; the first cut had an Extra protein block + an
  "In all" section): a group whose id or label starts "extra" goes into the group with the most shared option names (Extra protein →
  Protein, Extra side → Sides), else the one whose id/label matches the rest of its name; rows show the full quantity with `(N extra)` beside
  it (`[data-kitchen-extra]`, a slot only in blocks that have extras). **A follow-up question (`requires`, e.g. Steak: Medium / Well done)
  counts once per required option in the box**, so a bowl with steak + extra steak counts 2 and the Steak block adds up to the steaks. A
  half-and-half bowl counts once in each base (counts are picks, never halves). **Orders awaiting a bank transfer count by default**; the tick
  box `[data-kitchen-waiting]` ("Count the order awaiting bank transfer (10 boxes)") turns them off; the Boxes line says "(including 10
  awaiting payment)". Cancelled orders and unpaid card attempts never count. Blocks flow in CSS columns (`columns-1 sm:columns-2
  lg:columns-3`, `break-inside-avoid`) so a long Toppings block doesn't leave a gap beside Base and Protein. Test hooks:
  `[data-kitchen-group=<id>]`, `[data-kitchen-row=<name>]`, `[data-kitchen-count]`, `[data-kitchen-extra]`, `[data-kitchen-boxes]`.
- **FAQ (rule #3):** Support "How does the kitchen list on Pre-orders work?" (new: extras beside the full quantity, steaks counted per steak)
  + the pop-up answer's kitchen-list line; public `/faq` pre-orders paragraph ("part by part of your menu").
- **Verified:** `scratchpad/ife/kl_e2e.cjs` (boot `kl_boot.sh` = fresh DB, her account, Ife's restored order) **49/49** laptop 1280 + phone
  390: Ife's 10 awaiting + a paid 2-bowl order (steak as protein and extra, a half-and-half) + a cancelled one (with an extra) + a Christmas
  order + a pop-up from the Soulfood template moved to Fri 18 Dec (extra proteins + two extra sides); blocks Base, Protein, Toppings, Steak
  with her labels, counts checked against a count made straight from `RESTORED_ORDERS` in Python, Protein "Steak 6 (1 extra) · Beef mince 5
  (1 extra) · Blackened prawns 2 (1 extra) · Chicken mince 2", Steak block Medium 3 + Well done 3 = 6, no extras column on Base/Toppings,
  cancelled left out, untick = paid only, the pop-up = Protein / Sides / Dessert with "Sweet potato yams 4 (2 extra)", Christmas = one Trays
  block, rows on one line, no sideways scroll, zero page errors. Screenshots dark + light. No backend change.
- **MERGED to `main` on 11 Dec 2026 ("Merge")**: a fast-forward (main had not moved since fa685a7). Pre-merge: `npm run build` clean, the
  backend loads, the 49/49 run above.
- **No version bump** (standing rule).

### Sixth follow-on (23 Dec 2026 — a draft invoice made from her costing sheet, put on her account at start-up)
- **Her words:** "Using my invoice system in Creatiste command can you generate the breakdown as follows in the excel sheet you created
  attached. And save as draft so I can amend", with the link to her Claude Sheet "Caroline fight camp meal costing" (an artifact, read
  through the Claude Docs connector, never written to). Its **"Meal prices"** tab = what the client pays: lunch chicken & brown rice Mon–Wed
  3 × £10.50, lunch chicken pasta Thu–Fri 2 × £9.50, dinner salmon & sweet potato Mon–Tue 2 × £10.50, dinner turkey & mash Wed–Thu 2 ×
  £9.50, dinner fillet steak & sweet potato Fri 1 × £17; £107.50 a week (10 meals), £430 for 4 weeks; delivery 65p a mile, discounted for
  a social media collaboration. Its ingredient cost / margin columns and the "Breakdown" / "Prices" tabs are her own costing and stay OFF the invoice.
- **No way to write into her live database from here (and never ask for her password)**, so the same pattern as Ife's order:
  **`finance.OWNER_DRAFTS`** (a tuple of drafts: `key`, `client_first_name`, `items`, `notes`) + **`finance.add_owner_drafts(db)`**, called
  from `main.bootstrap` after `restore_lost_orders` in its own try/except that logs and rolls back (never stops the app starting). Her account
  only (ADMIN_EMAIL + role admin); **once only**: the key goes into `users.job_setup["applied"]` (the `jobs.OWNER_UPDATES` list, kept by
  `PUT /jobs/setup` and the tidy-up), so a draft she deletes never comes back. The draft = what a new invoice in her editor gets: status
  draft, issue date today (Europe/London), number = her own format's next number (`/finance/next-invoice-number`), **moved on past any
  number already in use** (the count-based next number can clash after a deletion), her default notes after the delivery line, her
  default deposit %. Rows (her "No just 1 week 10 meal breakdown please", before anything went live, so the same key): a section heading
  "Fight camp meal plan · 1 week · 10 meals" + five lines "Lunch: chicken & brown rice · Mon–Wed" 3 × £10.50, "Lunch: chicken pasta ·
  Thu–Fri" 2 × £9.50, "Dinner: salmon & sweet potato · Mon–Tue" 2 × £10.50, "Dinner: turkey & mash · Wed–Thu" 2 × £9.50, "Dinner: fillet
  steak & sweet potato · Fri" 1 × £17; total £107.50; notes = the delivery line. Client: linked only when exactly one of her clients has
  the first name Caroline, else blank for her to choose. No service day, no service: nothing reaches the Diary until she adds one; nothing
  emailed. Classic Finance's "invoiced" figure counts drafts (as for any draft she makes); the new Money turnover, paid and owed don't change.
  (Command prints money without a trailing zero, "£107.5", on every invoice: house `fmtMoney`, unchanged.)
- **Verified:** `scratchpad/caroline/test_draft.py` **40/40** (one draft after two start-ups, every line/qty/price, £107.50, 10 meals, notes, deposit,
  number, marker, nothing emailed, Money/Today/Paid & booked/summary answer, Save draft + sync with no day books nothing, deleted = not
  back even after a Your-services save, one Caroline linked, two Carolines / a "Carolina" / another chef's Caroline not, another chef
  untouched, her own number format "23DDMMYY" = what her editor showed and the next one moves on, a used number skipped, a failure inside
  never stops start-up); **drill on a database made by the live code** (worktree of 6c5b76c: four real-shaped invoices, one deleted so the
  editor's next number was taken, a synced paid job) booted twice with the new code **24/24** (every existing invoice identical in every
  column, one draft numbered past the clash, linked, bookings unchanged, paid/owed/turnover unchanged, services kept); browser
  `scratchpad/caroline/e2e.cjs` (`boot.sh` + `seed.py`: her account in the new Command with her tools) **26/26** laptop 1280 + phone 390:
  Money → Drafts row with Caroline and £107.50, the editor shows the heading, the five lines, £107.50, the notes, Caroline, draft, "Save
  draft"; Preview shows the client's invoice (heading, five meals, £107.50, Bill to Caroline) and keeps it a draft; on the phone steak 1 → 2
  = £124.50, Save draft keeps one draft and the editor open; no sideways scroll, zero page errors, nothing emailed. Regressions: test_next 51,
  test_days 56, test_daylists 46, test_invdays 32, test_trap 24; test_money 31/32 and test_restore fail identically on the code before this
  change (date drift: a "this month" figure and Ife's 11 Dec order date have passed).
- **No FAQ change** (data on her account, no feature changed). `OWNER_DRAFTS` can be emptied once she has it.
- **MERGED to `main` on 23 Dec 2026 ("Merge")**: main had moved (8bcfcab..6c5b76c, another session's site changes: insurance certificate,
  "based in West London"), so `origin/main` was merged into the branch first (124cf75, no conflicts), the one-week change and every run
  above were made on the merged code, then main fast-forwarded to the branch.
- **No version bump** (standing rule).

### Seventh follow-on (24 Dec 2026 — a 2026 Wrapped brief; the made-up testimonial taken off the website)
- **The brief:** a Claude Doc, "2026 Wrapped brief for Muse" (https://claude.ai/artifact/9KKx1nLKg5EDeKtGpth7Mb, private to her), for her
  assistant Muse's Instagram post. Her answers, kept here: the **first soul food night and the 15 Under 30 × Kasa dinner were both in March
  2026** (the site's Kasa portfolio entry has no date); months, not exact dates; the real testimonial is from her client **Sam**; 2027 = "big
  things, nothing set in stone"; **never mention The Creatiste Command in anything for the catering business's posts.**
- **Her words: "Remove the host review it was your placeholder."** The site's one written-in testimonial ("They listened to dietary needs
  without compromising joy on the plate. Guests are still texting about dessert." · Host, milestone celebration) was a placeholder from the
  v1 build (b1bc5d6), shown as a client quote since launch. **`KIND_WORDS.quotes` is now `[]`: real client words only, with permission.**
  Home `KindWords`: featured reviews, else the newest 3 approved reviews, else `KIND_WORDS.quotes`, else the section is left out (an empty
  list used to crash it). Portfolio: the testimonial grid renders only when it has something; the review form stays.
- **Verified:** site build clean; Playwright `scratchpad/caroline/reviews_e2e.cjs` **23/23** laptop 1280 + phone 390 (no reviews = no home
  section and no crash, approved = newest real review on Home and all on Portfolio, featured = only the featured one, empty feed = no
  section, the placeholder words nowhere, zero page errors). The brief's testimonial line was corrected the same turn.
- **No version bump** (standing rule).

## Previous session (2026-12-02 — per-invoice days, invoice type-ahead, Diary colour code + iPhone colours, search ×)
- **Her words:** "My cook days shop days etc always change. I like how my existing invoices features are set up please keep all
  those features. I don't mind if the layout changes… Also I want the start typing auto populate recommendations… The only changes
  will be adding the days of prep, shop etc based on what I select for that persons service. So there will be a default based on my
  settings. But per invoice I will select service day, prep day shop day etc. then those dates will then populate automatically into
  my diaries. I need a diary colour code system. And is there a way for this colour code to be mirrored into my iPhone diary. For any
  page overall, when I type to search something I need an x button at the end of field to clear all in one go. Do not lose any of my
  existing invoices!!"
- **Per-invoice days (data):** new additive **`invoices.service_steps` JSON** (model + the ONE `invoices` key in `ensure_columns`):
  `{"anchor": first service day they were picked for, "steps": [{kind, name, sessions: [{day, time}]}]}`; a blank day = the suggested
  day. **NULL on every existing invoice = the invoice has no say** (its job keeps whatever its plan has), so nothing old changes.
  `jobs.apply_invoice` → `invoice_steps(inv, first_day)` (if the service day moved since they were picked — Mise, a calendar move, a
  tidy-up — the picked days move by the same number of days and the invoice is rewritten with the new anchor) → `apply_steps()` (match by
  kind + name, case-insensitive; blank → suggested; steps it doesn't mention keep theirs; an unchanged day + time keeps its reminder
  `sent` mark). **`write_back(db, owner, bk)`** puts calendar-side changes (`plan_session`, `add_session`, `remove_session`, `update_job`)
  back onto every invoice linked to that job with a service date, so re-saving the invoice never undoes the calendar.
- **Windows are only suggestions now:** `plan_session` accepts ANY date (within a year of the job); the assistant's `t_plan_step` lost
  its window check; the job modal's planner keeps the window chips (days off now selectable, marked) plus "Or any other day" (date
  input, `[data-plan-any-day]`). **`ensure_plan` behaviour change:** when a job's first day moves, days the chef picked herself move
  WITH it by the same delta (`shifted` count, returned by `PATCH /jobs/{id}`) instead of being cleared back to suggested when they fell
  outside the window; `cleared` is kept in the return for old callers and is always 0. Suggested days still recompute.
- **Invoice editor (`Finance.jsx InvoiceEditorModal`, rewritten, every feature kept — verified button by button):** order is now
  Number/Status/Issued/Due(/Paid on) → `[data-invoice-who]` Client · Service · Package · Booking → **`[data-job-days]` "Days for this
  job"** (service day labelled with the service's day label, e.g. "Service day · Cook & deliver", time on the day, package day chips or
  "More days on this invoice", then **"Before the day": one row per ON step of the service (`[data-step-day=kind]`, date input
  `[data-step-date]`, weekday, "suggested" chip or "Use the suggested day", "+ Another shop day", × for extra runs)** → line items →
  totals → payment terms → notes → buttons. Suggested days are computed client-side with the same rule as `suggest_day` (needs
  `/diary/rules` work_days). Changing the service day / package days / service shifts picked days by the same delta (`update()`), and
  an existing invoice (or a new invoice made from a job) loads the job's current days from `/jobs/{booking_id}`. `service_steps` is only
  sent once days exist (picked or loaded); malformed saved data counts as none (`stepsData`). The first effect now sets the seeded form
  synchronously (the next number arrives after), fixing a flash of the previous invoice. **Completely blank lines are left off on save**
  (Enter makes a fresh line ready to type).
- **Type-ahead (`frontend/src/lineahead.jsx`):** `LineAhead` replaces the line description input (`[data-line-desc=<id>]`, dropdown
  `[data-line-suggestions]`, rows `[data-suggestion=source]`). Pool (`useLineSuggestions`): booking menu + saved menus (sized dishes as
  one entry per size; `menulines.jsx dishEntries` now adds `sizeIdx`/`sizeCount`), **past invoice lines** (newest price, use count;
  sections, deposits, receipts and £0 lines skipped), packages with a price ("The Full Table (The Home Edit)"), saved charges. Dedupe by
  normalised wording, first source wins. Matching: every typed word must appear; starts-with > word-start > contains; then booking >
  past > menu > package > charge. **"s …" / "l …"** = first / last size (or labels with 32oz/small vs 58oz/large; wrong sizes hidden).
  Arrow keys + Enter pick; **Enter with no suggestion → price typed on the end ("Birthday cake £45") moves into the price box, then the
  next line (a new one after the last) gets the cursor**; Escape closes the list without closing the modal. On phones each line is two
  rows (description full width, then qty · price · copy · delete).
- **Diary colour code (`frontend/src/diarycolours.js`, the one source on the frontend):** paid `#BFA987` (brand gold) · not paid yet
  `#F4511E` · pre-orders `#8E24AA` · shop `#43A047` · prep `#1E88E5` · cook & other steps `#00897B` · date requests `#D81B60` ·
  to-dos `#8E8E93` · blocked / other calendar grey (dashed). Styles are inline (tint `hex2E` + solid left bar + theme text), dashed for
  suggested days / holds / blocks; verified legible on dark and light. Calendar month chips + week/day cards carry `data-type`;
  `ColourKey` (`[data-colour-key]`) lists the main four + whatever is on screen; JobModal dots and Today's list use the same colours.
  **Backend:** `jobs.pay_states()` = paid once every non-void invoice on the job is paid; no invoice → paid only if `no_invoice` or a
  Pre-order day. Day entries (calendar_days) gain `pay` + `preorder`; `job_detail` gains `pay`.
- **iPhone colours (`routers/calendar_feed.py`):** an iPhone colours whole calendars, never single events, so: `FEEDS` (keep the hexes
  in step with `diarycolours.js`) → **`GET /api/calendar/<token>/<type>.ics`** for paid · unpaid · preorder · shop · prep · custom · held ·
  todo (appointments go with to-dos), each with `X-WR-CALNAME:Command · <label>`, **`X-APPLE-CALENDAR-COLOR`**, a 1-hour refresh hint, and
  its own UIDs (`…-<type>@creatistecommand`, still ignored by calsync). **`GET /api/calendar/<token>/iphone.mobileconfig`** = an Apple
  configuration profile of 8 `com.apple.subscribedcalendar.account` payloads (stable uuid5 ids so re-installing replaces; https taken from
  X-Forwarded-Proto/Host). `build_events()` now feeds both; **the original `/api/calendar/<token>.ics` output is byte-for-byte identical**
  (drilled). UI: `ColourFeedsCard` (`[data-colour-feeds]`) at the top of Calendar → Phone & notifications: swatches, "Add them all to my
  iPhone" (`[data-feed-profile]`, Safari → Allow → Settings → Profile Downloaded → Install), "pick the colour shown if one differs", "delete
  the old single Command calendar or everything shows twice", and per-colour Copy links for Google/Mac/Outlook. ⚠️ Not testable here: a
  real iPhone install of the profile and whether iOS honours X-APPLE-CALENDAR-COLOR on subscribe (macOS does; the card says how to set it
  if not). The all-in-one card (`CalendarFeedCard`) is unchanged below it.
- **Search ×:** `ui.jsx ClearButton` + `SearchInput` (× when there is text, keeps focus; Escape clears) and `pricebook.jsx
  PriceBookSearch`. Covers Clients, Finance invoices, Inventory, Recipes, Suppliers, Admin, Ideas, Menus, Paid & booked, and every
  price-book search (Shopping, Orders, Inventory, expenses).
- **FAQ (rule #3):** Support — Calendar answer (colours, any day, days on the invoice), Your services (window = suggestion), iPhone answer
  (colour calendars), invoice-first answer (Days for this job), the old "Settings → App & integrations" phone answer corrected, new: "Can I
  set the shop, prep and cook days on the invoice?", "What do the colours on my calendar mean?", "Does the invoice suggest items as I
  type?", "How do I clear a search box?". Public `/faq` invoice answer. Diary example card + Your services intro reworded.
- **Verified:** **invoice-safety drill** (`scratchpad/drill_make.py` run on an `origin/main` worktree builds 8 real-shaped invoices: draft
  with sections/sized/deposit-credit lines + discount + deposit %, a 3-day package with time, a paid event with a calendar-planned shop,
  no-date, uploaded PDF, void, two dates, shared + receipted, a duplicate; then `drill_check.py` boots the NEW code on a copy) **19/19**:
  column added, every original field of every invoice identical in the DB and the API, finance summary, calendar entries, to-plan, every
  job plan and job detail unchanged, the original phone feed byte-identical, re-syncing an old invoice changes nothing. **New behaviour**
  `scratchpad/test_days.py` **56/56** (picked days land outside the window, suggested + custom Cook, anchor shift, no double shift,
  calendar → invoice write-back, re-save doesn't undo, calendar move shifts both picked days + keeps time + invoice follows, extra run both
  ways, junk ignored, reminder mark kept, pay states, 8 colour feeds add up to the all-in-one, 404s, profile parses with 8 https
  payloads + stable ids + every link works, Mise any day). **Browser** `scratchpad/e2e.js` **57/57** desktop 1280 + phone 390 (days
  section, suggested/picked/shift/extra runs, type-ahead incl. "s jerk", Enter flow, typed price, tap pick, total, every old control
  present, save with 3 lines + shop day, calendar chip green on the picked day, unpaid/paid colours, any-day planner writes back to the
  invoice and the re-opened invoice shows it, week + Today colours, phone tab, search × on three pages, phone layout/no sideways scroll,
  zero page errors). Light theme checked by screenshot.
- **Harness notes:** a fresh DB gives the admin its `calendar_token` only on the SECOND boot (enter `TestClient(app)` twice); field
  labels are CSS-uppercased (compare `.toLowerCase()`); a job modal opened from a step already has that step's planner open (its
  `[data-plan-open]` button is hidden, so `.first()` hits the next step).
- **For Ellice:** download a backup first (Admin → Overview → Database backup) — belt and braces, the drill shows nothing is touched.
  Then merge. Set her usual days once under Calendar → Your services (e.g. Batchfully: shop the day before, prep on the day) so the
  suggestions start right; each invoice can still change them. iPhone: Calendar → Phone & notifications → "Add them all to my iPhone"
  in Safari, then delete the old single Command calendar.
- **MERGED to `main` on 2 Dec 2026 ("Ok let's merge the new version")**, a fast-forward of the branch (main had not moved since
  176582b). Pre-merge check: the new code booted on a copy of a database made by the live 176582b code: `invoices.service_steps` added,
  all 5 invoices identical in every original column, finance/today/standing/calendar/holds/pre-orders 200, all three phone feeds work
  (18/18); `npm run build` clean.
- **"Still the old version" after the merge = the browser's saved copy of the page; fixed + merged the same evening.** The SPA
  catch-all in `main.py` served `index.html` (and `sw.js`, `manifest.json`) with NO Cache-Control, so browsers used heuristic freshness
  (10% of the file's age: a build 4 days old stays "fresh" ~10 hours) and the service worker's navigation handler (`fetch(request)`)
  reused that copy, so the old bundle kept loading after every deploy (Render was fine). Fix: `main.py` sends `Cache-Control: no-cache`
  on index.html / sw.js / manifest.json (hashed `/assets` unchanged) and `sw.template.js` fetches page navigations through `freshPage()`
  = `new Request(request, {cache: 'no-cache'})` (falls back to `fetch(request)` if a browser can't copy a navigate request). Proven with
  `scratchpad/stale_test.js` (real uvicorn + Chromium; the live 6d652ee build with its page dated 28 Nov, then the fixed build): first
  open after the deploy still shows the old page, the new worker installs itself, the next open shows the new version, a fresh device gets
  it at once, the offline shell still opens (10/10); the control run deploying a rebuild WITHOUT the fix still shows the old page on the
  next open. A phone heals by itself: open once (the new worker installs), close fully, open again. **LESSON: always serve the SPA's HTML
  and service worker with `Cache-Control: no-cache`.**
- **No version bump** (standing rule).

### Follow-on (same 2 Dec session — THE CLASSIC REFERENCE: every live screen kept, with Keep marks)
- **Her ask:** "Can you keep a sample version of my current platform so I have a reference in case there's anything I've missed I want to
  keep or go back to in my new version".
- **The code = commit `176582b`** (`main`, 28 Nov, the live deploy on 2 Dec). It's in the history of `main` and of this branch, so it
  can't be lost; run it beside anything with `git worktree add ../command-classic 176582b`, bring a file back with
  `git checkout 176582b -- <path>`. A local tag `classic-2026-12-02` was made but **the push was refused (403: this session may push only
  its own branch)**; not retried. Ellice can make a permanent named copy herself: GitHub → Releases → Draft a new release → tag
  `classic-2026-12-02`, Target → Recent commits → 176582b ("What's Up Christmas copy shortened…", 28 Nov); main has moved on since.
- **The browsable reference = artifact "Command Classic Reference"** https://claude.ai/artifact/T2aahypEuEjSAzLVBetfBZ (private to her;
  copy in `docs/reference/command-classic-2026-12-02/`: `index.html` works offline, `README.md` lists all 75 screens with what each does,
  `shots/` = 75 desktop + 24 phone WebP). Sections: everyday (her 7 menu items + their windows), running events (More tools), kitchen,
  business, settings, platform admin, what clients and visitors see. Each screen: picture (tap = whole screen, Desktop/Phone), where it
  lives, what it does, **Keep this** + an optional note.
- **⚠️ BEFORE BUILDING ANY PART OF THE NEW VERSION, read her marks:** ArtifactData `list` on that URL, collection `keep` (doc id = screen
  id, `{keep, note, at}`; empty when published). The page uses the `db` capability with default rules (she writes; view-only people see).
  The wake subscription failed to register, so nothing notifies this session when she marks: read them when the build starts.
- **How it was made:** `scripts/reference_setup.py` (fresh DB through the API with the 176582b code: the demo chef + her services from
  `OWNER_PRESET`, invoices INV-2026-001..005 incl. a DAY 1/DAY 2 draft, a date request, pre-orders, a review, a pending chef for the
  onboarding screen) and `scripts/reference_capture.js` (Playwright, 1280 wide + 390 phone, en-GB dates, example cards shown only on the
  first screen). Not in the pictures: the 2 Dec work (not live yet), Mise (needs the AI key), the catering site. Harness notes: a fresh DB
  only mints tokens on the second boot; the system python's PIL is broken here (use `backend/.venv/bin/python` for Pillow); the
  onboarding slots API returns `{days:[{date,times}]}`; invoices made through the API have no number unless you set one.
- **No version bump** (standing rule).

## Previous session (2026-11-30 — THE REDESIGN BRIEF: modular, site-linked Command; clickable prototype for approval)
- **Her words (summarised closely):** Command should let *anyone with a website* link their site's features to the
  back end first, then tailor Command from a **full list of customisable modules** that suit the business. "It suits
  specifics I needed help with on the spot. It's no longer generic. Very over complicated and still not streamlined.
  At this moment I don't use Command for what I initially made it for. It's overwhelming, over complicated, over done.
  I still use my notes app. Everything should become seamless and effortless in one." Her flow for The Creatiste
  Catering: (1) a client leaves an enquiry → a **very clear enquiry area** to review and answer; (2) for existing
  clients she **builds an invoice from the menu items on her live site** → they pay → (3) it **lands in her diary**;
  (4) she then sets **prep days, shop days, service/delivery day**; (5) a **hold-a-date** request lands in the
  **client's area** to process; (6) **autocomplete**: typing a menu item suggests from past entries and her site;
  (7) opening the job's **shop** part from the calendar gives an easy-to-type list with suggestions from recipes/menu
  **plus the shop route**; (8) **prep**: easy to check, easy to edit lists.
- **Diagnosis (why three rounds of "simplify" failed):** she said "over complicated, I still use my notepad" on 9 Nov and
  "an absolute mess" on 16 Nov; each fix ADDED a layer (day shares, hold stages, service windows/packages/notice/request
  days, Paid & booked flags, Mise with 15 tools + voice, the tidy-up engine, `nav_hidden` "More tools"). Today there are
  **24 nav items**, **two overlapping job views** (Calendar job modal vs BookingDetail tabs), and her **site's menus live
  in `site/src/content/site.js`, not in Command data**, so invoices can't suggest them. The answer is structural, not
  another layer: fewer places, one job page, modules that are genuinely OFF (not tucked away), the site as the source.
- **Delivered: clickable prototype (artifact) "Command Redesign Prototype"** — https://claude.ai/artifact/MWXEm6rqmaXaBEhynTX9So
  (source kept at `docs/prototypes/command-redesign-2026-11-30.html`; open it in a browser). Phone-first, her brand,
  her real services + Batchfully price list (37 dishes, 32/58oz prices) + Home Edit packages + Clean Dream; sample
  clients. Shows: **Link your website** (6 linked parts: enquiry form, menus & price list, services, reserve your date,
  order pages, reviews) → **Choose your tools** (29 modules in 4 always-on + Get booked / Get paid / Get ready / Run the
  business; presets by business type, hers = 16 on) → **5 tabs: Today · Enquiries · Diary · Clients · More** → enquiry
  (Reply with template → WhatsApp/email, Hold the date, Build invoice, Not for us) → **invoice with autocomplete** (site
  menu + "used before"; per-guest line prefilled from the enquiry's guest count; "Birthday cake £45" typed-price lines;
  More options collapsed) → **Mark paid → "It's in your Diary" → suggested shop/prep days** (from each service's usual
  offsets, Sundays skipped) → **one Job page** (days with ticks, on-the-menu, shopping list with suggestion chips from
  the dishes + "bought before", grouped by shop, **route → Google Maps**; prep list with "from last time" chips; notes)
  → client page with **date requests to Accept / Can't do → held → deposit in → booked**. Switching a module off removes
  it everywhere (e.g. Prep lists off → no prep section); unlinking the site menu removes its suggestions. Today has a
  **jot pad** (her Notes-app habit) whose lines move onto a job's shopping/prep list. Verified with Playwright 34/34
  (phone 390 + desktop 1440, zero page errors, no sideways scroll).
- **Build plan once she approves (phased, all reversible, nothing deleted, data untouched):**
  1. **Modules:** `users.modules` JSON (null = classic, everything as today, so other chefs see no change) + a
     `frontend/src/modules.js` registry that gates nav, routes, Today cards, job sections and settings; replaces
     `nav_hidden`/"More tools". 5-tab shell. Presets by business type. Setup wizard (link site → choose tools) for new chefs.
  2. **Your website:** Settings → Your website with the linked parts. Her site: Command becomes the menu source of truth
     (or the site build publishes its menus as JSON that Command reads); other chefs: paste a URL → read schema.org/menu
     text through an SSRF-guarded fetch (reuse calsync's guard) → menu library; enquiry-form embed snippet + a lenient
     form webhook (field aliases) for existing forms.
  3. **Enquiries page** over enquiry-status bookings with the four actions.
  4. **One Job page** merging the Calendar job modal + BookingDetail: days (job_plan steps as plain dates; no window UI),
     menu from the invoice, the job's ShoppingList with suggestions (dishes → recipes/history, price book) + Maps route,
     prep checklist, notes. Diary opens it; a shop/prep day opens it at that section.
  5. **Invoice editor slimmed** (client, service, day/time, autocomplete from menu library + history, More options);
     Mark paid → Diary + days sheet. Keep receipts/deposits/numbering behind it.
  6. **Today simplified** (waiting for you, today's ticks, jot pad, the week). Mise/Paid & booked/tidy-up become modules.
- **Questions for her (asked in chat):** does the flow match how she works; which tools stay on (Mise, Paid & booked?);
  should a sent-but-unpaid invoice pencil its date (prototype: yes, dashed) or only paid ones show. **Build after her yes.**
- **⚠️ KEY INPUT, same day (prototype Version 2): her real iPhone Notes page for "today's clients" (sent at 03:04).** It's a
  **timed running order for ALL of the day's batch clients together** ("5.30 Wash" · "Boil pastas / Rice on / potato steaming /
  sweet potato & plantain roasting" · "Mac made / fry plantain" · "Mix pasta base corn season x 2 Small" · "Cook mince & Prawns -
  small sweet chilli for Pasta" · "7.30 am" · "Large + small skinless Jerk" · "A couple boneless sweet chilli for pasta" · "Teriyaki
  drums" · "9 Final pack up & get ready" · a personal line "Tires"), then **one pack list per client** in **S/L shorthand** ("S Baked
  Plantain", "S Creamy Mash", "Mac", "S + L Skinless Jerk Thigh"; S = 32oz, L = 58oz). LESSONS for the build:
  (1) **for batch work the unit is the COOK DAY, not the job** — a per-job prep list is wrong for Batchfully Made; she cooks every
  client's order in one morning run, ordered by stage (starches/roasting → mac/veg → bases → mince & seafood → proteins at 7:30 →
  pack at 9); (2) every line is **derivable from that day's invoices** (she does the counting in her head today); (3) she names dishes
  her own way (**Skinless jerk thigh, Teriyaki drums, Ginger soy beef, Coconut rice, Garlic prawn, Creamy mash, Mac**), several are
  protein + flavour variants not on the site list, so the menu library must learn her names/aliases and the invoice must accept
  "s garlic prawn" / "l jerk"; (4) **Batchfully cooks on the delivery morning, shopping the day before** (the live `OWNER_PRESET`
  has prep 2→1 days before: wrong for the cook step); (5) free personal lines belong on the same page. **Prototype V2 builds all
  of this:** Today on a cook day = "Cook day · <clients> · N containers" → running order generated from the invoices (dish → stage
  table `COOK`, protein counts "1 small + 1 large", same-verb steps merged "Cook mince & prawns", fixed 5:30/7:30/9:00 blocks; tick,
  tap-to-edit, add a line or "10.30" for a new time) → pack lists per client in her shorthand with ticks. Batch jobs' pages link to
  their cook day instead of a prep list; event jobs (Corporate, Table, Loaded Bar) keep their own prep list. The sample clients in the
  prototype are renamed (Marcia, Kofi) but their orders mirror her note exactly. Verified Playwright **50/50** (V2 test adds 16 checks).
  **In the real build, the cook day goes in step 4 (job page) / step 6 (Today)**: generate from paid batch invoices whose cook day is
  that date; remember her block times and her edits/order from last time; a per-dish "stage" set once (defaults from names).
- **No version bump** (standing rule).

## Previous session (2026-10-24, twenty-eighth wave — THE CREATISTE CATERING public website, v1 built)
- Branch `claude/creatiste-catering-site-bh4dsh`. Ellice's ask: finally build the **official catering business
  website** (thecreatistecatering.com — domain owned, DNS at Cloudflare jill+quinton). A site had been made for her as
  a gift earlier in the year on a website builder, then effectively revoked; she sent a **screen recording of it** +
  her **logo PDF** (Canva). Brief: keep the subtext copy she liked, make it "a million and ten times better" — sleek,
  modern, high-end; **dark/sultry black base, ivory/nude info panels with black text, gold accents**; NO public price
  lists (consultation-led; a pricing guide on request); a **"what's happening now" highlight** area (pop-ups, the
  **Clean Dream** Mon–Fri lunch service, events) left blank-ready; and a **diary/slot-booking** way of working for
  her own time (phase 2 — see below).
- **Decision: the catering site is the first real client of The Creatiste Command.** It's a separate static site in
  **`site/`** (own Vite + React 18 + Tailwind build, mirrors `frontend/` tooling) whose live pieces use the Command
  backend. Today: the **Enquire form posts to `POST /api/public/enquiry/{token}`** (Ellice's own enquiry token, from
  Settings → App & integrations) → lands as an **enquiry-status Booking in her Pipeline + a Client + email**. Verified
  end-to-end against a local Command (`site` on :4174 → API on :8000, CORS is `*`): one booking, date/guests/venue
  mapped, lane answers composed into `notes`, client created with phone. **Without the token it falls back to a
  `mailto:` to `enquiries@thecreatistecatering.com`** so nothing is ever lost.
- **Structure (React Router, 8 routes):** `/` Home (hero · **"Happening now" ticker strip** fed by `NOW` · About
  "Flavour. Freedom. Finesse." · the two service umbrellas as cards · Loaded Bar feature · gallery mosaic · chef teaser
  · "Consultation first. Always." 4-step · kind words · enquire band · footer with the **standard operating hours** from
  the old site), `/personal-chef` (**Batchfully Made** — 32oz/58oz batch containers, price list on request · **The Home
  Edit** — in-home all-inclusive · **The Pantry Edit** — NEW NAME I suggested for her labour-only "client buys the
  ingredients, I cook + deliver" service; flagged `suggested: true`, rename freely), `/private-catering` (**The Loaded
  Bar** = primary · Corporate Curations · Private & Personal · **The Creatiste Table** = private chef dinner "by special
  request"; explicit "no foil-tray drop-offs"), `/the-loaded-bar` (what's included + information & requirements from
  the old site; "Grab the deck" button appears once `LOADED_BAR.deckUrl` is set, else "Request the deck"), `/whats-on`
  (Clean Dream live card: orders by 11am, delivery 1–4pm or collection; pop-up + event cards `live:false` until she
  flips them), `/the-chef` (bio bullets from the old site + specialisms + **accreditations list** with "certificate to
  follow" slots), `/gallery` (masonry + lightbox), `/enquire` (**6 lanes** → lane-specific questions → contact →
  Command: personal chef · private catering · Creatiste Table · Clean Dream · **Request the pricing guide** (lead
  magnet that replaces public prices) · pop-ups & events; honeypot `company`; deep links `?lane=&service=&deck=1`).
  **Dropped from the old site: "Perfectly Prepped"** (she didn't list it this time — confirm) and all "from £" figures
  (kept on the data, hidden behind `SETTINGS.showFromPrices=false`).
- **Every word lives in `site/src/content/site.js`** (`TODO Ellice` marks placeholders: WhatsApp number, Linktree URL,
  area wording, Flavour pillar line, specialisms, accreditations, deck PDF, more quotes, Clean Dream collection point).
  Design system in `site/tailwind.config.js` (ink `#0B0A08`, ivory `#FFFBF5`, linen `#F4EEE4`, **gold `#BCA47B`
  sampled from her logo**), primitives in `site/src/ui.jsx` (`Section/Heading/Eyebrow/Button/Frame/Reveal`).
  **Fonts self-hosted** (Playfair Display + Jost variable woff2 in `site/src/fonts/`, from google/fonts GitHub raw,
  converted with fontTools) — no Google-Fonts request in production (and it renders in the sandbox).
- **Brand assets from her logo PDF** (a 15.7k² CMYK raster in a Canva PDF): `site/public/brand/lockup-dark.png`
  (transparent, for ink), `lockup-light.png` (white→ink recolour, gold kept, for ivory), `flame.png` (the mark alone),
  favicons/apple-touch/icon-512. Recipe: `pdftoppm -scale-to 4000` → un-premultiply against black for alpha.
- **Photos are TEMPORARY low-res stand-ins cut from the recording** (`site/public/photos/*.jpg`, ~340px) — replace with
  her real photography, list in `GALLERY.photos`. Hero deliberately has no photo (dark field + breathing gold glow +
  faint flame) until real imagery arrives.
- **Deploy (not yet done — needs her yes):** Cloudflare Pages, build `cd site && npm ci && npm run build`, output
  `site/dist`, env `VITE_API_BASE` + `VITE_ENQUIRY_TOKEN`, custom domain thecreatistecatering.com (CNAME, grey cloud).
  `site/README.md` has the recipe. Static hosts without SPA fallback: `VITE_ROUTER=hash VITE_BASE=./`.
- **Verified:** `npm run build` clean (45 modules). Playwright **26/26** desktop 1440 + mobile 390 (zero pageerrors /
  console errors on all 9 routes, fonts actually loaded, ticker, mobile menu open/navigate, enquire deep-link preselects
  lane+service+deck, submit disabled until required, lane switch, gallery lightbox) + the Command e2e above. A
  **clickable preview was published as a Claude artifact** (hash-router build with a "design preview" banner; Google
  Fonts link swapped in because the artifact host only trusts that font origin).
- **LESSONS:** (1) `backdrop-filter` on a fixed header makes it the **containing block for `position:fixed`
  descendants** — the mobile menu sheet collapsed to 0 height until moved out to a sibling. (2) Full-page Playwright
  screenshots don't trigger `loading="lazy"` images — scroll through first. (3) `text-transform: uppercase` changes
  `innerText`, so match case-insensitively in tests. (4) Playwright chromium here is `/opt/pw-browsers/chromium`
  (1243), not the 1194 path in older notes; `pip install playwright` was needed.
- **PHASE 2 (agreed direction, not built): the diary.** "Everyone books their slot" = **request-and-confirm**, not instant
  self-booking. Build in Command: standing commitments (Clean Dream Mon–Fri as recurring blocks), per-day capacity rules
  (max events/day, lunch-day → evening-only, buffer days), a public per-chef **availability endpoint** (open/limited/
  full per day, no detail) read by a `/diary` page on the site, date requests landing in the Pipeline with preferred +
  backup dates, and a Mon–Sun weekly diary view on the Command dashboard. Also: make the site's **"Now" strip editable
  from Command** (public endpoint) so a pop-up date needs no deploy; a **pricing-guide PDF** auto-emailed via Resend on
  the pricing-guide lane; Clean Dream waitlist/order flow; FAQ rule #3 is untouched (no Command feature changed).
- **No version bump** (standing rule).

### Follow-on (same 28th-wave session — Ellice's first feedback batch + real photos + CLEAN DREAM ORDERING = the "Pre-orders" Command feature)
Ellice reviewed the preview and sent 12 real photos, 4 PDFs (Loaded Bar brochure, Home Edit package options, the
Clean Dream printed menu, a Creatiste Table event menu) and a pointer list. **All built + verified; branch pushed,
NOT merged** (the site is still pre-launch; the Command changes are additive and inert until keys are set).
- **Site changes (`site/`):** "What's on" → **"What’s Up With Us?"** (`/whats-up`, old route kept); new **Portfolio**
  page (`/portfolio`: who we've worked with + selected work + kind words); Gallery → **"The Gallery"** (`/the-gallery`)
  with the 12 real photos + a **social mirror** (`site/src/social.jsx`: official Instagram post/reel embeds from
  `GALLERY.instagram` links — a live auto-feed needs the Instagram Graph API + a Business token, offered as a later
  Command-side job); **no em dashes anywhere in copy** (house rule now; verified by test); **mobile menu refined**
  (19px Playfair, hairlines, 01–07 numbering, Title Case labels everywhere incl. desktop nav + footer); **hero now
  carries a real photo** (serving-bowl) with a gradient; Home Edit gets the **six packages** (from her PDF, prices
  hidden behind `showFromPrices`, guide PDF in `site/public/docs/`) and the enquiry form gets a package select, people
  **1/2/3/4+**, **Postcode** only, and a **recommended starting budget** hint that follows the chosen frequency
  (`RECOMMENDED_BUDGET` in content — figures are my placeholders, TODO Ellice); **The Pantry Edit → "Sorted & Served"**
  ("Your ingredients, our hands. Portioned to your preference."); **Private Catering restructured**: a "How it’s
  served" block (The Loaded Bar is the serving method, linking to its own page) + the two event types (Corporate
  Curations, Private & Personal, each with a "menu offerings to follow" note) + **The Creatiste Table** ("by special
  request only", seasonal set menu per head, **5 to 12 guests**) with the **set menu rendered as a document card**
  (`TableMenu.jsx`, generalised from the "15 under 30 x Kasa" PDF, bottom line now "Vegan, nut-free and gluten-free
  plates available upon request") **+ a printed PDF** `site/public/docs/the-creatiste-table-menu.pdf` (Playwright
  print of `/the-creatiste-table-menu`, A4); Loaded Bar page gains the **full bowl menu** + the **brochure PDF**
  ("Grab the deck"); consultation box ends "…in which you will then receive a full quotation breakdown"; footer
  "Private catering bookings". Clean Dream is **no longer an enquiry lane** — it has its own order page.
- **CLEAN DREAM ORDER PAGE (`/clean-dream`) = a NEW GENERIC COMMAND FEATURE, "Pre-orders"** (Ellice's roadmap "pop-up
  pre-orders" item, built now because she asked for the order page). **Backend:** `routers/preorders.py` (public
  `/api/public/preorder/{token}` GET offer+open dates, POST place order → Stripe Checkout URL; `/confirm` (landing
  back, works without a webhook), `/status/{public_id}`, `/webhook`; chef `/api/preorders` list, `PATCH` status,
  `GET/PUT /preorders/offer`), new **`preorders` table** (`create_all`) + additive **`users.preorder_offer` JSON**
  (model + `ensure_columns`, single-key), `PreOrder` in the admin purge cascade, **`config.PREORDER_STRIPE_SECRET_KEY`
  / `PREORDER_STRIPE_WEBHOOK_SECRET`** (the CATERING business's Stripe account, deliberately separate from the
  platform's subscription Stripe). **Every order is priced server-side from the chef's offer** (`price_box`: base/
  protein surcharges, toppings beyond `max` charged at `extra_price`/`extra_premium_price`, min/max enforced, unknown
  options 422, every box must be named). Dates honour the **11:00 cut-off in Europe/London** (`open_dates`). On
  payment (`mark_paid`, idempotent): client created/updated, **one confirmed Booking per day per offer**
  ("Clean Dream pre-orders", event_type `Pre-order`, boxes appended to notes + menu, guest_count = boxes) so it shows
  on calendar/dashboard/ICS without flooding the diary, and **two emails** (customer confirmation + chef) listing
  every box by name. `DEFAULT_OFFER` = Clean Dream exactly as her printed menu (bowl £8; steak +£3 / prawns +£2;
  5 toppings then 50p / £1 premium; extra protein +£2, steak +£4, prawns +£3; collection W5 @ 1pm & SW15 @ 2:30pm;
  delivery +£0.65/mi confirmed by WhatsApp). **INERT until the key is set**: the offer endpoint says `payments: off`,
  placing an order 503s, and the site's page falls back to composing the order as a **WhatsApp message**
  (`CONTACT.whatsapp` = the number on her menu) or email. **Command UI:** new **Pre-orders** page (`/app/preorders`,
  Operations nav after Bookings, Pro+): orders grouped by day with named boxes + allergies, Mark collected/Cancel,
  the offer summary + a JSON editor with "Load template". FAQ (rule #3): Support FAQ + public `/faq` Q&A + a Home
  guide bubble (`key: 'preorders'`).
- **Site order page:** reads the offer from Command (single source of truth), bowl builder with chips honouring
  min/max/extras, per-box **"Who is this box for?"** (her labelling need) + note, cart with total, day select (open
  dates), collection point radios / delivery address, name/phone/email/allergies, honeypot; **Pay & place order** →
  Stripe → `/clean-dream/confirmed?order=…&session_id=…` which calls `/confirm` and shows the paid summary.
- **⚠️ ACTION for Ellice to switch card payment ON (no code):** create/choose the **catering business's Stripe
  account** (not the Command one), set **`PREORDER_STRIPE_SECRET_KEY`** on Render, add a webhook to
  `https://creatistecommand.onrender.com/api/public/preorder/webhook` (event `checkout.session.completed`) and set
  **`PREORDER_STRIPE_WEBHOOK_SECRET`**. The site needs `VITE_API_BASE` + `VITE_ENQUIRY_TOKEN` (her token, shown on
  the Pre-orders page). Delivery fee is still charged by her via WhatsApp (her spec).
- **Verified:** backend TestClient **36/36** (`scratchpad/test_preorders.py`: offer/dates/cut-off, pricing rules,
  validation incl. honeypot, checkout session, confirm-before-paid stays pending, confirm-after-paid → booking +
  client + 2 emails, webhook replay idempotent, same-day order joins the day's booking, chef list/patch/offer save,
  **existing-table migration drill** for `users.preorder_offer`, payments-off → 503). Playwright **45/45**
  (`verify_v2.py`, Command booted via `app_e2e.py` with Stripe stubbed): all 10 routes zero errors desktop+mobile,
  no em dashes in visible copy, mobile menu, packages/Sorted & Served/Table menu/no prices, enquiry form changes,
  **full Clean Dream flow in the browser** (build 2 named bowls → £19 → collection point 2 → Pay → fake Stripe →
  paid → confirmed page shows boxes → order paid in Command → one Pre-order booking), Command Pre-orders page
  (list, edit offer, mark collected), Table menu PDF generated. Builds clean: site 49 modules, Command 88 modules.
- **GOTCHA:** FastAPI matches routes in declaration order — `POST /preorder/confirm` and `/webhook` were swallowed by
  `POST /preorder/{token}` until moved above it. And `text-transform: uppercase` changes `innerText` (match
  case-insensitively in tests).
- **Still TODO from Ellice:** rest of the photos (next batch), corporate + private menu offerings, Table per-head
  price, accreditations/certificates, Instagram post links for the mirror, confirm recommended budgets, Linktree,
  more quotes, the catering Stripe keys, and the go-ahead to deploy (Cloudflare Pages) + merge.

### Follow-on (same 28th-wave session — second feedback batch: stepped Clean Dream ordering ON THE SITE, Lora italic, The Menus page, consultation date)
Ellice's second list, all built + verified (branch pushed, not merged). Key clarification she gave: **"clean dream ordering
to be from my website, command is separate"** — so the order flow now lives fully in the site: the menu is held in
`CLEAN_DREAM.menu` in `site/src/content/site.js` (a mirror of Command's `DEFAULT_OFFER`), the page renders and works
with NO backend (the preview artifact shows the whole flow), and Command is only the invisible payment/record backend
(its copy of the offer overrides the local one when reachable so prices can't drift; without it, checkout hands the
order to WhatsApp/email). **The customer never sees Command.**
- **`/clean-dream` rebuilt as steps** (`site/src/pages/CleanDream.jsx`): a step rail per choice group (1 Base → 2 Protein →
  3 Toppings → 4 Extra protein → 5 Name it) with Next/Skip/Back, running price, **"Add to basket"** → sticky basket (named
  bowls, remove, total) → **Checkout** reveals an ivory section with Step 1 When & where (open days computed locally in
  Europe/London honouring the 11:00 cut-off, collection points / delivery address), Step 2 Your details, Step 3 Pay
  (order summary; "Pay £x & place order" when Command+Stripe are live, else "Send order by message").
- **Site changes:** hero strip line → "Personal Chef · Private Catering Services · Brand-led Pop-ups & Food Activations"
  (now visible on mobile too); live bar → pulsing dot + **"Live now"** (visible on all widths) with "Clean Dream · Weekday
  Lunch Service"; Flavour pillar reworded (hers); **the italic voice swapped to Lora Italic** (self-hosted
  `site/src/fonts/Lora-Italic-var.woff2`; CSS rule `.font-display.italic, .display .italic` → Lora, so every strap/tagline
  changes without touching markup; Playfair stays for roman headings); the "Your week, cooked for you." / "Hot, fresh and
  served live." straps removed (umbrella pages' H1 is now the service name); Sorted & Served, Corporate Curations, Private
  & Personal (both start "The CC Loaded Bar…"), The Creatiste Table (no "freshly prepared set menu", no "calm", "5 guests
  to 12 max") reworded per her text; **Table menu shows £43 per head + "Travel fee and staffing may be charged, subject to
  final consultation"** (explicit from her, regardless of `showFromPrices`); **new "The Menus" page** (`/the-menus`,
  `MENUS_PAGE`) listing all PDFs incl. the Clean Dream printed menu (`site/public/docs/clean-dream-menu.pdf`, from her
  "To print" upload); nav renamed **"Enquire Now"** + **"About the Chef"**, 8 items now fit one line at ≥1280 (10.5px,
  tighter tracking, `xl:` breakpoint — hamburger below); Portfolio adds **G4 Boys (private chef, international artists,
  May 2026)** + **Indigo Kxd (personal chef, producer & label owner)**; About the Chef gets the vegan/vegetarian/
  gluten-free + food-safety line and a **Profile** list (`CHEF.profile`, placeholder rows — her attachment didn't come
  through this message; she'll resend); Loaded Bar page: brochure only (the "request the deck" fallback removed).
- **Enquiry form:** **consultation date at the end, limited to the next 7 days** (`ConsultPicker`: `min`=today, `max`=+7,
  out-of-range typed values cleared, **weekends rejected** with a Mon–Fri note, required on all lanes except pricing-guide
  and events; + a preferred-time select; composed into the Command notes as "Consultation: date, time"). The Loaded Bar
  deck checkbox is gone. **Bug fixed en route:** the `?service=the-loaded-bar` deep link stopped preselecting after The
  Loaded Bar left the private-catering services list — now maps to "The Loaded Bar for another occasion".
- **Instagram:** she "can't see the live feed" in the preview — expected: the preview host blocks third-party frames and
  no post links are set yet. The social mirror now falls back to Instagram's **public profile embed iframe**
  (`instagram.com/<handle>/embed/`), which shows on the live site with zero setup; curated post embeds still take over once
  `GALLERY.instagram` links are added; a true auto-updating feed = Instagram Graph API via Command, later.
- **Verified:** Playwright **58/58** (`scratchpad/verify_v3.py`): 11 routes zero errors desktop+mobile; strip/live bar/
  Flavour/no straps; **Lora loaded and applied to the hero italic**; nav one line at 1440; umbrella H1s; all reworded copy;
  Menus page 4 PDFs; chef profile; portfolio names; enquiry consultation date (min/max, >7 days cleared, weekend blocked,
  weekday enables send, deck gone); **the stepped flow offline** (step 1 base, Next gated, 6 toppings → £11.50 with the
  50p 6th topping, extra prawns bowl £11.00, basket £22.50, Checkout reveals steps, 5 weekdays + 2 slots, message
  handoff) **and live** (Pay £19.00 → fake Stripe → confirmed page). Build clean (51 modules). **Test-harness note:**
  many site elements are CSS-uppercased — compare `.lower()` (bit me three times this session).
- **Still TODO from Ellice:** the About-the-Chef attachment (profile details), more photos, Instagram links, budget figures,
  corporate/private menu offerings, certificates, catering Stripe keys, go-ahead to deploy + merge.

### Follow-on (same 28th-wave session — third feedback batch: 16 photos, portfolio layout, enquiry page, About the Chef profile)
Ellice's third list, all built + verified (Playwright **68/68**, `scratchpad/verify_v4.py`; build clean), branch pushed, NOT merged;
preview artifact republished (Version 4).
- **Photos:** 15 new real photos added to `site/public/photos/` (same pipeline: EXIF-transposed, ≤1800px, q82) and to
  `GALLERY.photos` (now 27). Her 16th upload was the **About-the-Chef profile screenshot** (text only, not a photo).
  **Clean Dream now uses the four-white-boxes photo** (`clean-dream-boxes.jpg`, her explicit call) on `/clean-dream`.
- **Portfolio restructured per her layout:** each selected work is an `<article>`: the **booking's photo beside its highlight
  header** (the service, e.g. "Corporate Curations", as a large gold heading) and the **name + details below** (title,
  `meta` line, body). Entries: **Alicia's Charity Sports Day** (Corporate Curations, live food station, "in advocation for
  Sickle Cell Disease"; photo = the live-station serving shot, TODO swap for one from the day), 15 Under 30 × Kasa (the
  long seated-dinner photo), G4 Boys (the skyline buffet), Indigo Kxd (labelled containers). The placeholder "office
  lunch"/"week of meals" features are gone. Clients chips include Alicia's.
- **Enquire page:** the **"Request the Pricing Guide" lane is removed entirely** (lane, fields, consult exemption, the
  EnquireBand button → now **"Order Clean Dream"**). **Choosing a lane smooth-scrolls to the form** (`formRef`,
  `scroll-mt-28`; only on a click, not on a deep link; focuses the first field on desktop). **Contact details moved to the
  top right of the hero**, letter-address style (`<address data-contact-card>`: business name, area, email, phone, IG/TikTok,
  the standard hours) and removed from the lanes aside. **Notes:** Creatiste Table guests → "Tables are 5 to 12 guests max.
  Anything outside this may be discussed as a special request at consultation."; Table budget → "Please be advised this
  service starts at £43 per head." (reads `TABLE_MENU.perHead`); Private Catering guests → pulled live from
  `LOADED_BAR.requirements.items` "Guest count" ("minimum 15 guests, maximum 50 (larger events considered on request)").
- **Clean Dream:** the per-bowl note label → **"Any notes for the kitchen"** (the order-level "Anything else" kept).
- **The Menus:** **Batchfully Made** added (kind "Price list", no PDF yet → **"Request the price list"** button deep-links
  to the personal-chef lane with Batchfully Made preselected; `Menus.jsx` renders Download PDF only when `file` is set).
- **About the Chef:** new **"About me · In her words"** linen section (`CHEF.about`, three paragraphs from her screenshot,
  lightly tidied, no em dashes); `CHEF.profile` filled (CPD Level 2 Food Hygiene and Safety for Catering · travels/covers
  surrounding areas · reputable, reliable and conscientious · education · experience · based); specialisms set to her real
  ones; first accreditation renamed to the CPD Level 2 certificate (file still to follow). **⚠️ Her screenshot says "8 plus
  years"; the old site said "over 9 years" — the page now reads 8 plus throughout for consistency; confirm with her.**
- **Instagram:** she sent the profile URL only (handle already `thecreatistecatering`, which the profile-embed fallback
  uses) — curated post embeds still await post links.
- **Still TODO from Ellice:** budget suggestions per enquiry type (she'll supply), corporate/private menu offerings, the
  Batchfully Made price list PDF, certificates, a Sports Day photo, Instagram post links, catering Stripe keys, go-ahead
  to deploy + merge.

### Follow-on (same 28th-wave session — fourth batch: bank-transfer pay step, Loaded Bar image + "brochure", Ra'ees, budgets, price list, 8 more photos)
All built + verified (Playwright **70/70**, `scratchpad/verify_v5.py`; build clean), branch pushed, NOT merged; preview artifact Version 5.
- **Clean Dream pays by BANK TRANSFER for now** (Ellice: "right now I want people to bank transfer"). Step 3 · Pay shows a
  **"Pay £x by bank transfer"** button that reveals her details (`CLEAN_DREAM.bank` in content: Ellice Nweje · Monzo Bank ·
  22278287 · 04-00-06, plus Reference = the customer's name and the Amount) with a **Copy the details** button; the submit
  then reads **"I’ve paid, send my order"** and opens WhatsApp with the order + `Payment: bank transfer sent, reference <name>`.
  The Stripe card path is untouched and takes over automatically when Command's `PREORDER_STRIPE_SECRET_KEY` is set.
  **Confirmation wording is hers:** "Your order will be confirmed once I send a receipt of payment and final collection/delivery
  details via WhatsApp." (`CLEAN_DREAM.confirm`, also the 4th how-step, now titled "Confirmed by WhatsApp"). NB the bank
  details are deliberately public on the site (her instruction) — they're receive-only details.
- **Loaded Bar:** her cut-out station image (transparent PNG, `site/public/photos/loaded-bar.png`) replaces the blurry
  recording still, rendered in a new **`<Frame fit="contain">`** mode (`.frame-contain`: gold radial glow on ink, object-contain)
  on the Loaded Bar hero, the Home feature and the Private Catering "How it’s served" block. "Grab the deck" → **"Grab the
  brochure"**. The brochure PDF she re-sent is byte-identical to the hosted one.
- **Portfolio:** **Ra’ees Bangura-Williams** (header "Batchfully Made", meta "Personal chef service · Professional footballer",
  photo = the black-container spread) added; **Alicia** reworded as **official vendor** for the Sports Day. Clients chips updated.
- **Budgets (her figures, `RECOMMENDED_BUDGET` now strings):** Batchfully Made £55 to £70 a week / around £220 to £280 a month;
  The Home Edit from £70 per visit / around £280 to £360 a month; Sorted & Served has no figure → the form says we advise at
  consultation. (No en dashes in copy either.)
- **Batchfully Made price list** PDF hosted at `site/public/docs/batchfully-made-price-list.pdf` (32oz/58oz prices per
  component): "Download the price list" button on the Personal Chef page (new generic `s.docUrl`/`s.docLabel` on umbrella
  services) + The Menus card (5 PDFs now). NB this is public pricing by her choice, like the Home Edit guide.
- **8 more photos** into `GALLERY.photos` (35 total): clean-dream-box, plated-steak, batch-black-spread, steak-bulgur-bowl,
  trays-prawns, salad-plates, trays-metal, batch-stacked.
- **Instagram live feed (her ask again):** the site ALREADY shows a live feed of her latest posts — Instagram's own public
  profile embed (`instagram.com/thecreatistecatering/embed/`), no account connection needed, now 720×640. It only looks
  "missing" in the preview because that host blocks third-party frames; it will show on the real domain. For the styled
  grid other sites use, added **`GALLERY.feedEmbedUrl`**: she connects her Instagram once at a free widget (LightWidget /
  SnapWidget / Elfsight), pastes the widget's embed URL there, and `social.jsx` renders it instead. A fully native feed =
  Instagram Graph API via Command (Business account + token), later.
- **Still TODO from Ellice:** a Sports Day photo, Sorted & Served budget, corporate/private menu offerings, certificates,
  Instagram post links or a widget URL, catering Stripe keys (when she wants card payment), go-ahead to deploy + merge.

### Follow-on (same 28th-wave session — fifth batch: brochure menus with a toggle, bank-free wording, REVIEWS (new Command feature), weekly budgets, certificate; THEN DEPLOY)
All built + verified (backend TestClient **23/23** `scratchpad/test_reviews.py`; Playwright **83/83** `scratchpad/verify_v6.py`
incl. the live review flow site → Command → site; both builds clean). Ellice: "lets deploy after this last batch and then do a full
site review" → **merged to `main`** (Command: Pre-orders + Reviews, both additive/inert) and the Cloudflare Pages steps given.
- **REVIEWS = new generic Command feature (Pro+).** Extends the existing `ClientReview` model (per-client reviews on the Clients page)
  with additive `client_reviews` columns `source` (chef|public), `status` ('' private | pending | approved | hidden), `reviewer_name`,
  `event_name`, `email` (model + `ensure_columns`, ONE table key). New `routers/reviews.py`: public `POST /api/public/review/{token}`
  (the chef's enquiry token; honeypot `company`; per-IP cap shared with the enquiry limits, counted only once a submission validates;
  rating 1–5, name + comment required; creates/matches a Client by email with tag `review`; lands `pending`; emails the chef) and
  `GET /api/public/reviews/{token}` (approved only, safe fields: id/rating/comment/date/reviewer_name/event_name/created_at); chef
  `GET /api/reviews` (+client_name), `PATCH /api/reviews/{id}` {status}, `DELETE`. Chef-entered reviews default to '' (private) and can
  be shown on the site with one tap. **Command UI:** new **Reviews** page (`/app/reviews`, Business nav after Finance, `star` icon) with
  three lanes (Awaiting approval / Showing on your site / Private & hidden), Approve · Hide · Show on site · Delete, live-average badge.
  FAQ (rule #3): Support FAQ "Can visitors leave reviews on my website?", public `/faq` Q&A, Home guide bubble `reviews`.
  **Migration drilled** as a fresh-process boot on an existing table missing the 5 columns.
- **Site "Leave us a review"** (`Portfolio.jsx ReviewForm`, under Client testimonials): 5 clickable stars, name, email (never shown),
  what we cooked for, date, review, honeypot → Command for approval (mailto fallback without a token). Approved reviews are fetched
  from Command and shown FIRST in the testimonials grid with stars, name · event · month, then the static `KIND_WORDS.quotes`.
  Google reviews can be plugged in beside this later (her note).
- **The Loaded Bar:** the NEW 5-page brochure (`site/public/docs/the-loaded-bar.pdf`, from £19) carries two bowl menus →
  `LOADED_BAR.menu.menus` (corporate / personal, transcribed from pages 4–5) + new shared **`site/src/menu.jsx BowlMenu`**: a
  **Corporate ↔ Private & Personal toggle** on the Loaded Bar page, and each Private Catering service (`menuId`) shows its own menu
  under its section (the "menu offerings to follow" notes are gone). **Station image: glow removed** (bright semi-transparent pixels
  of her cut-out zeroed; `loaded-bar.png` re-cut) on a **plain black** `.frame-contain`.
- **Copy:** PROCESS → "Consultation first." (no Always); step 2 "tastes, requirements and budget"; step 3 "A tailored breakdown,
  designed around your consultation, and amended until you are 100% happy to lock it in."; step 4 "Delivery day · We prep, cook,
  serve and everything in between. You stay happy, and remain present."; "Kind words" → **"Client testimonials"**; Home Edit "enough
  to fuel your day and perfectly store the rest to fulfil your week ahead."; Sorted & Served last bullet "a simpler process"; The
  Creatiste Table service photo = the seated Kasa dinner; Menus card "from £43* per head. *Subject to final consultation."; What's Up
  eyebrow "Find out what’s happening now" + "the occasional private hosted event. This page will be kept updated"; chef heading "What we
  do best."; nav **"Portfolio & Testimonials"** (desktop nav tightened to 10px/0.08em below 2xl so 8 items still fit one line at 1280).
- **Portfolio:** chips at the top are now built from the entries and **jump (smooth-scroll) to each**; every entry has a `logo` slot
  (the person/business photo or logo beside the name; an initial-letter badge until she supplies them, TODO Ellice); **Forte Network ·
  Autumn Apex Fitness Event 2025** added (the live-station photo was theirs); Alicia now shows the station image.
- **Budgets are WEEKLY only** (`RECOMMENDED_BUDGET` is a string per service; the frequency select is gone; payload sends "<figure> per
  week"): Batchfully Made £55 to £70 a week; **The Home Edit is derived from the packages** (from £172.5 a week for The Midweek Dinner to
  £690 for The Full Table — her point that it isn't £70/week); Sorted & Served from £46 per order (two hours' labour, client orders the
  ingredients to her, she delivers).
- **Certificate hosted:** `site/public/docs/level-2-food-hygiene-and-safety-for-catering.pdf` (High Speed Training, issued 11 Mar 2025,
  renewal Mar 2028) linked from the accreditations list ("View").
- **Still TODO from Ellice:** logos/photos of the people for each portfolio entry, more quotes, Instagram widget URL or post links,
  catering Stripe keys (card payment), Cloudflare Pages deploy (steps below), then the full site review.

### Follow-on (same 28th-wave session — sixth batch: glow back on black, hero slideshow, home streamlined, Our Portfolio, legal pages, 4 packages)
All built + verified (Playwright **52/52** `scratchpad/verify_v7.py`; build clean), branch pushed, **merged to `main`**; preview Version 7.
- **Loaded Bar image:** Ellice wants HER glow kept — the original cut-out (glow intact) now sits on the plain black `.frame-contain`
  (my de-glow of the previous batch is reverted; `loaded-bar.png` = her PNG trimmed, nothing else).
- **Home hero = slideshow:** `HERO.slides` (6 highlight photos with focal `pos`) crossfade every `HERO.interval` (6s) via stacked
  `.hero-slide` imgs (`is-active` → opacity .55); a thin gold progress-dash row bottom-right; honours reduced motion; `data-hero-slide`
  carries the active index (used by the test).
- **Home streamlined into ONE highlights feature:** the gallery grid, the Instagram mirror and the chef teaser are gone from Home,
  replaced by **`Highlights`**: a slow continuous strip (`.ticker.ticker-slow`, 90s) of the first 14 gallery photos, linking to The
  Gallery and `@thecreatistecatering` (a literal live Instagram mirror still needs the Graph API or a widget URL, see `GALLERY.feedEmbedUrl`;
  the strip is the curated stand-in). Home now: Hero · Now strip · About · Services · Loaded Bar · Highlights · Process · Testimonials · Enquire.
- **"Our Portfolio"** is the nav label (portfolio + testimonials were already one page).
- **Privacy notice + Terms** at `/privacy` and `/terms` (`site/src/pages/Legal.jsx`, copy in `LEGAL` in content): plain-English UK
  notice (what's collected, Command/Render/Resend/Cloudflare/WhatsApp as processors, retention, rights, no tracking cookies) and terms
  (consultation + quotation = contract, Loaded Bar 14 days + 50% fee, Clean Dream 11am cut-off / bank transfer / WhatsApp confirmation /
  £0.65 per mile delivery / no refund after cut-off, allergen disclaimer, review moderation, England & Wales law). **Footer-only links**
  (`data-legal-links`), not in the nav. TODO Ellice: a solicitor's once-over + registered address.
- **Home Edit = four packages** (Ellice: too much choice): The Full Table £690 · The Daily Dinner £287.50 · The Half Week £276 · The
  Prep Day £184. The Midweek Dinner and The Twice Weekly were removed from the site (the hosted package PDF still lists six — her Canva
  file; replace `site/public/docs/the-home-edit-packages.pdf` when she updates it). The weekly budget hint now reads from £184 (The Prep
  Day) to £690; the enquiry package select follows automatically.

### Follow-on (same 28th-wave session — seventh batch: gallery into Portfolio, 10am cut-off, DIARY + live availability calendar, CUSTOMER ACCOUNTS, bank-transfer pre-orders, FAQ, live chat, terms)
All built + verified (backend TestClient **64/64** `scratchpad/test_batch7.py` + `test_preorders.py` 36/36 + `test_reviews.py` 23/23; Playwright
**100/100** `scratchpad/verify_v8.py` incl. the live site↔Command flows below; both builds clean), branch pushed and **merged to `main`**; preview artifact
Version 8. Two NEW generic Command features (Diary, customer accounts) + one extension (bank-transfer pre-orders), all additive/inert for other chefs.
- **Site quick fixes:** The Gallery page is gone, the masonry + lightbox + Instagram mirror now live on **Our Portfolio** under `#gallery` (jump chips for The
  Gallery + Testimonials; `/the-gallery` and `/gallery` redirect to `/portfolio#gallery`; Highlights strip links there). The home About photo collage is
  removed (text column centred). **Loaded Bar hero is plain `bg-black`** (`data-loaded-bar-hero`) so the station image merges. **Clean Dream cut-off is 10:00**
  everywhere: site content/NOW/how/terms, `CleanDream.jsx` fallback, Command `DEFAULT_OFFER` + fallback in `preorders.py`, the Home guide tip. ⚠️ Her printed
  Clean Dream PDF menu (`site/public/docs/clean-dream-menu.pdf`) still says 11am; she has to re-export it from Canva. **WhatsApp float is now a "Live chat"
  pill** (`data-live-chat`: green dot, "Quick queries · faster replies", prefilled greeting). **FAQ** = `FAQ` in content (13 Q&As) rendered as a
  details/summary accordion on the **Enquire page under `#faq`** (no new page; footer "FAQs" link → `/enquire#faq`). **Terms "Bookings and payment"**: full
  payment for all personal chef services; private catering 50% deposit, balance by the quotation date; bookings at least 14 days ahead, inside 14 days = full
  payment at booking (mirrored in the FAQ).
- **DIARY (Command, all plans; `backend/app/routers/diary.py`, `frontend/src/pages/Diary.jsx`, Operations nav after Bookings, `clock` icon).** New
  **`diary_blocks`** table (`create_all`; crud at `/api/diary/blocks`, recoverable from the recycle bin): kind busy | standing (weekly, `weekdays` list,
  optional `until`) | prep | off (optional `end_date` for a holiday run), time window or all day. Additive **`users.diary_rules` JSON** {max_per_day 1,
  prep_days 1, public true, horizon_days 90} via `GET/PUT /api/diary/rules`. **`GET /api/diary/days?from_date&to_date`** computes each day: bookings
  quoted/confirmed/in_prep count (enquiries don't); ≥ max → **full**; a day-off block → full; an event under the cap, a prep day (auto, `prep_days` before
  each confirmed/in_prep event, or a manual prep block), or any timed/standing block → **limited**; else **open** (+ `why`, bookings with time windows, blocks,
  `prep_for`). **Public `GET /api/public/availability/{enquiry_token}`** returns only `{date, state}` from today to the horizon (empty when `public` is off).
  UI: Mon–Sun week (`[data-week] [data-day][data-state]`), "+ Block time" / "+ Booking" (opens `BookingForm` with the date), block modal (kind, title,
  date/until, times, weekly repeat + weekday chips), an **8-week table "as your website sees them"**, and the rules card with the "Show my availability on my
  website" toggle. NB `ui.jsx Card` now forwards `...rest` (data-attrs) — it silently dropped them before. **Site:** `site/src/availability.jsx` →
  **live calendar on What's Up With Us (`#availability`)**: 3 month grids, open (gold outline, links to `/enquire?date=`), limited (tinted), full
  (struck through), legend; a dashed placeholder when there's no API or the diary is hidden. Enquire reads `?date=` into the lane's date field.
- **CUSTOMER ACCOUNTS (Command + site; `backend/app/routers/customers.py`, `site/src/account.js`, `site/src/pages/Account.jsx` at `/account`).** New
  **`site_customers`** table. Public, keyed by the enquiry token: `POST …/customer/{token}/login` {email, name?} emails a **six-digit code** (hashed with
  SECRET_KEY, 15 min, 5 tries, per-IP cap 6/10 min, honeypot `company`, **503 when email isn't configured**); `POST …/verify` → a 90-day customer JWT
  (`typ: customer`, bound to the chef); `GET/PATCH …/me` → profile + **enquiries** (bookings of Clients with that email, pre-order bookings excluded) +
  **pre-orders** (by email, boxes incl. `item_id`/`choices`) + **reviews** (by email, status). Verify links/creates nothing itself: clients come from the
  existing enquiry/order/review flows; `PATCH me` also updates the linked Client's name/phone. Site: "Sign in" / "My account · Name" link (desktop nav,
  mobile sheet, footer; `data-account-link`), the account dashboard (details, orders with **"Order this again"**, enquiries, reviews, sign out), and
  `prefill()` fills the blanks on Enquire, Clean Dream checkout and the review form. Re-order parks the boxes in `sessionStorage` → `/clean-dream?reorder=1`
  rebuilds + re-prices them against the current menu and opens checkout. Ticketing for future events: not built (needs a ticket product first; the account is
  the natural home when it comes).
- **Bank-transfer pre-orders now land in Command.** `preorders.py`: `place_order` split into **`build_order()`** (shared validation/pricing) + Stripe; new
  **`POST /api/public/preorder/{token}/bank`** records the order `pending_payment` with additive **`preorders.pay_method='bank'`** (migration key
  `"preorders"`), emails chef + customer "awaiting payment"; `PATCH /api/preorders/{id}` `{status:'paid'}` on a bank order calls `mark_paid` (day booking +
  client + emails, idempotent). `price_box` now stores `item_id`. **Pre-orders page**: bank orders always show ("Awaiting bank transfer" + **Mark paid**),
  card attempts stay behind "Show unpaid attempts". **Site:** the "I’ve paid, send my order" button first POSTs the order to `/bank` (when Command is
  reachable), then opens WhatsApp as before; a `data-handoff` panel says it's logged and offers the WhatsApp link again. ⚠️ **Regression caught by the old
  suite**: the refactor left `customer_email=email` in the Stripe path → fixed to `order.email` (`test_preorders.py` 36/36 again).
- **FAQ (rule #3):** Support FAQ "How does the Diary work…", "Can my customers sign in on my website?", "What is a bank-transfer pre-order?"; public `/faq`
  "Can my website show which dates I have free?" + "Can my customers have an account…"; Home guide bubble `diary` + `examples.jsx` `diary` card; site FAQ
  "Can I see which dates you have free?" / "Do I need an account?"; privacy notice "Your account" section.
- **Verification notes:** Command e2e app (`scratchpad/app_e2e.py`) now sets `RESEND_API_KEY=re_test_fake` and captures `mailer._deliver` to
  `scratchpad/mail.jsonl` (sign-in codes read from there) + a `POST /__e2e/payments/off|on` toggle so the bank path can be driven with Stripe stubbed.
  Harness lessons: CSS-uppercased badges again (`.lower()`); the seeded demo chef already has Saturday events, so pick clean dates; repeated runs must
  delete their own bookings or `max_per_day` tests drift.
- **Still TODO from Ellice:** re-export the Clean Dream printed menu at 10am; set `VITE_API_BASE` + `VITE_ENQUIRY_TOKEN` on Cloudflare Pages (the diary
  calendar, accounts and bank-order logging all need them); switch "Show my availability on my website" on under Diary once her week looks right;
  photos/logos for the portfolio entries; Instagram widget URL; catering Stripe keys when she wants card payment.

### Follow-on (same 28th-wave session — order page address is `/cleandream`, no dash)
Ellice's flyer address: **thecreatistecatering.com/cleandream**. Routes renamed in `site/src/App.jsx` (`/cleandream`,
`/cleandream/confirmed`); every in-site link, the Account page and the Stripe `success_url`/`cancel_url` in `preorders.py`
follow. The dashed `/clean-dream` and `/clean-dream/confirmed` still work via a `MovedTo` redirect that keeps the query string
(so an old payment return still lands). Offer slug, photo and PDF filenames keep their dash. Verified 7/7 Playwright + the
pre-orders suite 36/36; merged to `main`.

### Follow-on (same 28th-wave session — FAQ as bullets + wording, lead times, Thanksgiving pop-up, clickable live bar, receipt email, 10am menu PDF)
All verified (12/12 Playwright desktop+mobile, pre-orders suite 36/36), merged to `main`, preview Version 9.
- **FAQ answers are now bullet points** (`FAQ.items[].a` is an array of one-sentence strings; `Enquire.jsx` renders a `<ul>`). Wording: "Why are
  there no prices" → "Because every service booked is designed around its consultation…"; lead times → **private catering at least 14 days** (inside
  14 = full payment at booking; Loaded Bar always 14), **personal chef services at least 7 days** as long as the date is available (terms updated to
  match); the foil-tray question is now **"Can you provide standard catering trays dropped off to my event?"** answered "No, we no longer provide
  this service at the moment…".
- **What's Up pop-up card is LIVE: "Thanksgiving Soul Food Pop-up · Friday 20 November · details coming soon"** (`NOW.items[1]`, `meta` chips,
  footnote). Cards carry `id` = slug of `kind` (`#pop-up`, `#weekday-lunch-service`) with `scroll-mt-24`.
- **Home "Live now" bar: every phrase is a link** to its item (`NOW.items[].link`: Clean Dream → `/cleandream`, pop-up → `/whats-up#pop-up`;
  falls back to `cta.to`, then `/whats-up`); the duplicated loop copy is `aria-hidden`/untabbable. `data-now-strip` for tests (NB the ticker
  moves, so Playwright needs `force=True`; closed `<details>` hide text from `innerText`, use `textContent`).
- **Portfolio gallery heading**: the "Follow along on Instagram and TikTok" line is gone (the social mirror below already says it).
- **Receipt (her question "does Command send a receipt once I've pressed Mark paid?"): YES.** `mark_paid` emails the customer, now subject
  **"Payment received: your Clean Dream order is confirmed for <date>"** with "This email is your receipt" + every box, and emails her too.
- **Clean Dream printed menu PDF replaced** with her 10am re-export (`site/public/docs/clean-dream-menu.pdf`, now also prints
  thecreatistecatering.com/cleandream).

### Follow-on (same 28th-wave session — SITE IS LIVE at thecreatistecatering.com; eighth batch: documents on one page, menus grouped, Clean Dream half & half / sauces / steak, bank flow simplified, careers, FSA cert, DIARY RULES BY BOOKING TYPE, invoice search + receipt, WhatsApp receipt)
Ellice completed the Cloudflare Pages setup ("all done") so **the site is live** (every merge to `main` now redeploys it). All built + verified
(backend `scratchpad/test_batch8.py` **23/23**, `test_batch7.py` 64/64, `test_preorders.py` 36/36; Playwright `scratchpad/verify_v9.py` **66/66** desktop+mobile
incl. the live bank-order and Command flows, `verify_v8.py` 99/100 where the miss is date drift in the test — the standing block only shows on the
weekdays left in the current week); merged to `main`; preview artifact Version 10.
- **Printed documents = one shared module `site/src/docs.jsx`** (`DocFrame`: black card, gold rules, small `h-7` lockup; `TableMenuCard`,
  `BatchfullyCard`, `HomeEditCard`; print routes `/the-creatiste-table-menu`, `/batchfully-made-price-list`, `/the-home-edit-packages`). All
  three PDFs in `site/public/docs/` are regenerated from these routes (Playwright `page.pdf` A4, `pdfinfo` = **1 page each**). `TableMenu.jsx` is now a
  re-export shim. **Batchfully Made** is content (`BATCHFULLY_LIST`, transcribed from her old PDF): **bold uppercase component headers**, every
  item in the same body face, 32oz/58oz columns. **The Home Edit** doc = the four packages + how the week looks + good to know (the six-package
  Canva PDF is gone). Regenerate after copy changes: boot `vite preview`, print the three routes (recipe in `verify` history / this note).
- **The Menus page groups by umbrella** (`MENUS_PAGE.groups` Personal chef · Private catering · Lunch service; each item has `umbrella`, shown small
  beside the kind). Home Edit card says four packages.
- **Clean Dream (site `CLEAN_DREAM.menu` + Command `DEFAULT_OFFER`, kept identical):** base `max: 2` ("choose one, or two for half and half", no
  surcharge); the four sauces (hot honey, sriracha, balsamic glaze, raspberry balsamic) moved out of toppings into a **`sauces` group at +£0.25
  each** (max 4); new **`steak_cooked` group** (Medium / Well done, min 1) with **`requires: {groups: ['protein','extra_protein'], option: 'Steak'}`**:
  only shown/enforced when steak is in the bowl (`groupActive` on the site; `price_box` skips inactive groups server-side, so a stray choice is
  ignored and a missing one 422s). ⚠️ **Her printed Clean Dream PDF (`clean-dream-menu.pdf`) still shows sauces free / no steak question** — a
  Canva re-export is on her list.
- **Bank-transfer flow simplified (her "is it over complicated?"):** with Command reachable, "I’ve paid, place my order" POSTs to `/bank` and shows an
  **"Order received" panel on the page** (`data-placed`; emails go to both; saved to the account). No WhatsApp hop for the customer any more; the
  WhatsApp/email handoff remains only when Command can't be reached. She confirms by WhatsApp once the money lands (her receipt).
- **Careers on What's Up (`CAREERS`, `#careers`):** Delivery driver (paid per job, Slough or surrounding, flexible) + volunteer Social media
  coordinator (remote, travel to bookings reimbursed), each with "Apply by email" (`mailto:` with subject) + WhatsApp. **Thanksgiving pop-up set
  back to `live: false`** (card shows the date as "coming"; off the live bar) until she flips it. **FSA Food Allergy Online Training** (9 Sep 2018,
  3h CPD) hosted at `site/public/docs/fsa-food-allergy-online-training.jpg` in the accreditations (the "Allergen awareness · issuer to confirm"
  placeholder is gone).
- **DIARY RULES BY BOOKING TYPE (Command):** `diary_rules.kinds` = `[{id, label, match[], max_per_day, prep_days, blocks_day}]`, defaults
  **Private catering** (match private catering/loaded bar/corporate/creatiste table/wedding/party; 1/day, 2 prep days, **takes the whole day**),
  **Personal chef** (personal chef/batchfully/home edit/sorted & served; 2/day, 0 prep), **Clean Dream** (pre-order/clean dream; 1/day). `kind_of()`
  matches keywords against `event_type + title` (the site's enquiry form writes "Lane · Service", pre-order bookings are `Pre-order`). Engine:
  day-off → full; a `blocks_day` kind present → full ("Private catering takes the day"); total ≥ `max_per_day` (**default now 2**) → full; a kind
  at its own cap → limited ("No more personal chef today"); any booking / prep day (per-kind `prep_days`) / timed block → limited. `why` carries
  "Type: n of max" lines; chef bookings carry `kind`. `PUT /diary/rules {kinds}` validates (label required, match string or list, ints clamped,
  ≤12 kinds, ids generated). **Diary.jsx rules card** gained a "Rules by booking type" editor (rows: type, keywords, per day, prep days,
  "Takes the whole day", remove; "Add a type"). NB `rules_for` returns the defaults until the chef saves kinds once.
- **Invoices (Command, Finance → Invoices):** **client name column** on every row (fetched from `/clients`), a **search box** matching number,
  client, status, notes and **every line item** (matching lines shown under the client, "n of m invoices match"), and **"Confirm paid + receipt"**
  per row → new `POST /invoices/{id}/receipt` (marks paid today if not already, mints the public link, emails the client "Receipt of payment:
  invoice … · This email is your receipt" with the total + link; "Send receipt" on an already-paid invoice; no email on file → marked paid, nothing
  sent). Hidden for void and uploaded-PDF invoices.
- **Pre-orders: "Copy WhatsApp receipt"** on paid/collected orders (`receiptText()`): greeting, RECEIPT OF PAYMENT, amount + method, ref, day,
  every box, total, collection point or **delivery address + blanks for window and fee (£0.65/mile)**, allergies, sign-off; copied to the clipboard.
  (Her ask for a manual template; the same text was given in chat.) FAQ (rule #3): Support FAQ diary entry extended for types; new "Can I search my
  invoices…receipt" + "How do I send a WhatsApp receipt for a pre-order?".
- **Harness notes:** the Clean Dream builder now has 5 group steps (+ a 6th when steak is picked) — suites that walk it need three Skips; the step
  rail carries `data-steps` (the page has other `<ol>`s). Repeated runs must use unique invoice numbers/emails (`RUN` suffix).
- **Still TODO from Ellice:** Canva re-export of the Clean Dream menu PDF (sauces 25p, half & half, steak cook), flip the Thanksgiving card live, the
  rest of the site-review list given in chat.

### Follow-on (same 28th-wave session — ninth batch: sauces as toppings, inline steak question, Menus, careers, docs headings, transparent frames, cancellation rule, RECEIPT TEMPLATES + GROCERY RECEIPTS on invoices, analytics)
All built + verified (backend `test_batch8.py` **24/24** (two sauce tests rewritten to the new rule), `test_batch7.py` 64/64, `test_preorders.py` 36/36;
Playwright `scratchpad/verify_v10.py` **83/83** desktop+mobile incl. the live Command flows; both builds clean; the three PDFs regenerated = 1 page each);
merged to `main`; preview artifact Version 11.
- **Clean Dream (site `CLEAN_DREAM.menu` + Command `DEFAULT_OFFER`, identical):** the separate **sauces step is gone** — the four sauces are
  ordinary **toppings** carrying `extra_price: 0.25`, so inside the five they're free and beyond the five a sauce is 25p (a plain extra
  topping stays 50p, premium £1). `price_box` honours a per-option `extra_price` first. The **steak doneness question is inline**: groups with
  `requires` are no longer steps; `inlineFor(g)` renders them inside the step where Steak is pressed (`[data-inline-group="steak_cooked"]`,
  Next gated until chosen). **Pay step:** before the bank button there is only the bank button + a note (the confusing "send by WhatsApp"
  ghost button is gone); after it, the details + the single "I've paid, place my order". **Terms/FAQ/how-steps:** an order cancelled after
  the 10am cut-off on its day = loss of payment. (Her printed Clean Dream PDF: **Ellice confirmed in batch 10 that the hosted
  `clean-dream-menu.pdf` is the correct, most up-to-date version** — do not flag it again.)
- **Site:** nav/eyebrow **"Menus"** (route stays `/the-menus`); Loaded Bar menus card says both bowl menus are in the one brochure (no separate
  corporate/private menus — her answer); **careers**: own car only, "you need to be flexible", email apply only (WhatsApp buttons removed);
  **`.frame` is transparent** (a blank frame shows the page background; only `.frame-contain` for her station cut-out stays black);
  **documents**: heading = the document name (BATCHFULLY MADE / THE HOME EDIT / THE CREATISTE TABLE) with the kind as the eyebrow
  ("Meal prep · Price list"), the one-liner on one line, items fully written (wrap, no ellipsis), Batchfully sauces £2 / dressings 50p
  (`BATCHFULLY_LIST` single section with a `note`); card tightened (12.5px rows, 96px price columns) so the list still prints on one A4 page.
- **Analytics:** Cloudflare Web Analytics beacon injected by `site/src/main.jsx` when **`VITE_CF_ANALYTICS_TOKEN`** is set on the Pages project
  (Cloudflare → Analytics & Logs → Web Analytics → add site → copy the token). Nothing loads without it. Alternative: the Pages project's own
  "Web Analytics" toggle (no env var).
- **Command — receipt templates (additive `users.receipt_email_template` + `users.receipt_whatsapp_template`, TEXT, in the model + the single
  `users` key of `ensure_columns`, whitelisted on `PUT /auth/me` at 3000 chars):** **Settings → Invoices → Receipts** card (`data-receipts-card`)
  with both textareas. `finance.send_receipt` fills the email template ({client} {number} {amount} {date} {link} {business}; blank = the
  built-in `DEFAULT_RECEIPT_EMAIL`); `Preorders.jsx receiptText(o, template, business)` fills the WhatsApp one ({first_name} {name} {date}
  {boxes} {total} {ref} {where} {allergies} {business} {title}; blank = the built-in text).
- **Command — grocery reimbursement on invoices (no schema change, `receipt_url` rides on the line item JSON):** invoice editor gains
  **"+ Upload a grocery receipt"** (`[data-receipt-upload]`, `api.upload`) → adds a "Groceries (receipt attached)" line (qty 1, price typed by
  the chef, `[data-line-receipt]` chip); `PublicInvoice.jsx` shows **"View receipt"** (`[data-view-receipt]`) beside that line, so the client
  pays the groceries on the same invoice as the fee. FAQ (rule #3): "Can I change the wording of my receipts?" + "How do I bill a client for
  groceries I bought for them?".
- **Render:** Ellice's screenshot showed **"This service has been suspended"** at creatistecommand.onrender.com — a Render account/billing
  matter (Billing → payment method / the service banner), not code. While Command is down the site falls back to email/WhatsApp for enquiries
  and orders; the diary calendar, accounts and reviews show their placeholders.
- **Harness notes:** the rail has no sauces/steak steps now (toppings → extra protein → name it: two Skips after protein); `/bank` returns
  **201**; `fmtMoney` prints `£162.5`; the Batchfully section note is CSS-uppercased (`.lower()`).

### Follow-on (same 28th-wave session — tenth batch: SECTION DROPDOWNS under every menu title, THE CREATISTE COMMAND landing page on the catering site)
All built + verified (Playwright `scratchpad/verify_v11.py` **21/21** desktop 1280 + mobile 390; `verify_v10.py` 83/83 regression; build clean);
merged to `main`; preview artifact Version 12. **Render is back live** (Ellice resolved the suspension; no code). **Clean Dream PDF confirmed
current by Ellice** (see the batch-9 note).
- **Nav dropdowns (`NAV_MENU` in `site/src/content/site.js`, rendered by `App.jsx`):** each of the 7 titles carries `sub: [{to, label, external?}]`
  pointing at section ids on its page (Personal Chef: the three services + Enquire · Private Catering: how it’s served + three services + Enquire ·
  The Loaded Bar: included / the bowl menus / requirements / the brochure PDF · Menus: the three umbrella groups · What’s Up: Clean Dream card /
  Order Clean Dream / pop-ups / availability / careers · Our Portfolio: selected work / gallery / testimonials / leave a review · About the Chef:
  about me / specialisms & profile / accreditations / **Creatiste Command**). **Desktop:** hover or keyboard focus (`group-hover` /
  `group-focus-within`) opens a dark panel under the title (`[data-nav-item] [data-nav-dropdown]`, chevron rotates); the 8-item row still fits one
  line at 1280. **Mobile:** each title row gets a chevron button (`[data-mobile-toggle]`) that expands that title’s sections (`[data-mobile-sub]`,
  one open at a time, reset when the sheet closes); the sheet now scrolls. **New section ids** so every sub-link lands: `how-its-served`
  (ServiceUmbrella), `menu` + `requirements` (LoadedBar), `about-me` / `specialisms` / `accreditations` (Chef), `selected-work` (Portfolio), the
  Menus group divs (`id` = slug of the group), `process` / `testimonials` / `creatiste-command` (Home), `start` (Enquire). **`main [id]
  { scroll-margin-top: 92px }`** clears the fixed header. **`ScrollToTop`** now keys on `location.key` too (the same hash twice still scrolls),
  resolves the id with `getElementById` (decoded) and defers 60ms so the mobile sheet’s body-scroll lock has lifted; the header closes the sheet on
  pathname **or hash** change (a same-page hash link used to leave it open). `SubLink` renders `external: true` entries (the brochure) as plain
  `<a target=_blank>` through `asset()`.
- **The Creatiste Command on the catering site (`/creatiste-command`, `site/src/pages/Command.jsx`, copy in `COMMAND`):** hero (eyebrow "For
  chefs & caterers", strap "The platform we built to run our own kitchen.", the labelled-containers photo, **Try it now** →
  `https://creatistecommand.onrender.com/register` in a new tab + "Watch the one-minute intro" → the platform landing), "How we use it, every week"
  (six real uses: enquiries → pipeline, quotes/invoices/receipts, Clean Dream orders, the diary → public calendar, shopping/prep/packing, reviews +
  customer accounts), "What’s inside" (eight feature cards incl. Mise and offline), tagline, a "Free trial" band (no card for the trial, onboarding
  call first) with Try it now + the site link, and a note that it is a separate product by the same founder. **No prices** (that stays on the
  platform’s own pricing section). Linked from: a **"Behind the scenes" band on Home** (`[data-command-band]`, before the enquire band), the
  **About the Chef dropdown**, and the **footer Explore list** (`[data-command-link]`). Not a 9th nav title (the row would overflow at 1280).
- **Harness notes:** the test reads `NAV_MENU` out of `site.js` with a regex and visits every hash target, so a renamed id fails loudly; hover
  the `> a` of a `[data-nav-item]`; section tops land 60–130px from the viewport top after the 60ms deferred scroll (wait ≥1.2s).

### Follow-on (same 28th-wave session — eleventh batch: beige grid cells, cached PDFs, CLEAN DREAM PREVIEW MODE, RECEIPT PREVIEWS before sending)
All built + verified (backend `test_preorders.py` 36/36, `test_batch8.py` 24/24, `test_batch7.py` 64/64; Playwright `scratchpad/verify_v12.py` **29/29**
incl. the live preview-mode rehearsal and every Command preview modal; both builds clean); merged to `main`; preview artifact Version 13.
- **"You haven't made changes" / "menu formats haven't changed" = CACHED PDFs.** Her Menus screenshot already showed batch-8 work, so Pages deploys
  fine; the documents keep the same filenames, so her browser kept the old copy. Fix: `site/vite.config.js` defines `__BUILD_ID__` (build timestamp)
  and `ui.jsx docUrl(p)` appends `?v=<id>` to every document link (Menus, umbrella pages, Loaded Bar brochure, Table menu, certificates, the nav
  brochure sub-link). Every deploy now busts the cache. (The sandbox proxy blocks thecreatistecatering.com, so the live site can't be fetched here.)
- **Beige blanks:** the `grid gap-px bg-sand` trick showed the sand colour through empty cells (Menus "Lunch service" with one card, Home Edit 4
  packages in 3 columns). Replaced everywhere with bordered cells (container `border-l border-t border-sand`, cells `border-b border-r border-sand`;
  Home process, Clean Dream how, Command uses, umbrella packages, Menus cards). The umbrella heading now says **"Four ways to hand over the week."**
- **CLEAN DREAM PREVIEW MODE (`/cleandream?preview=1`):** a gold banner "Preview mode… nothing is saved, emailed or charged"; the whole flow runs as a
  customer sees it; on "I’ve paid, place my order" the site POSTs **`/api/public/preorder/{token}/preview`** (new: `build_order` validation +
  pricing, saves nothing, returns `summary` + `emails.awaiting` / `emails.receipt`) and shows the order-received panel plus a **"What the customer
  receives next"** panel (`[data-preview-next]`, `[data-preview-email="awaiting|receipt"]`) with both emails word for word. The card path never goes
  to Stripe in preview. Without Command (plain build) the panel explains instead. **Pre-orders page** gains a "See it as a customer" card
  (`[data-customer-preview]`) with a **"Preview as a customer"** link built from `user.socials.website` (+ `/cleandream?preview=1`).
- **Email composers extracted in `preorders.py`:** `awaiting_emails(owner, order)` and `receipt_emails(owner, order)` (pure, `{customer, chef}` each
  with to/subject/body; `_pretty_date`) — `place_bank_order` and `mark_paid` send through them, the preview endpoints read them. New chef
  **`GET /api/preorders/{id}/receipt-preview`**. The customer awaiting email now says "Friday 30 October" rather than the ISO date.
- **RECEIPT PREVIEWS (Command):** shared `frontend/src/receiptpreview.jsx` (`EmailPreview` = to/subject/body block, `PreviewModal` = "Not yet" +
  one confirm). **Invoices:** "Confirm paid + receipt" now fetches **`GET /invoices/{id}/receipt-preview`** (new; `finance.render_receipt()` is the
  shared renderer used by `send_receipt`) and opens the modal → "Confirm paid & send" (or "Send receipt" / "Mark paid (nothing to send)" when no
  email); nothing is sent or marked until confirmed. **Pre-orders:** "Mark paid" opens the customer receipt email preview → "Mark paid & send
  receipt"; "Copy WhatsApp receipt" opens an **editable** textarea preview → "Copy to clipboard" (the edited text is what's copied). **Settings →
  Invoices → Receipts** shows both templates filled with sample details (`[data-receipt-sample="email|whatsapp"]`, live as you type). FAQ (rule #3):
  "Can I see a receipt before it goes to the client?" + "Can I try my website’s order page as a customer would…?".
- **Cloudflare Web Analytics:** her screenshot shows the "Automatic setup" step (the hostname is a Pages site) — click Next and Cloudflare injects the
  beacon itself; **do not also set `VITE_CF_ANALYTICS_TOKEN`** (that would double count). The env-token path stays as a fallback for other hosts.
- **Harness notes:** the e2e payments toggle must be OFF for the bank button to exist (`/__e2e/payments/off`); the Settings sample card's label line is
  CSS-uppercased and part of `inner_text`; the fixed header overlaps element screenshots taken mid-scroll.

### Follow-on (same 28th-wave session — twelfth batch: Table menu card on one line, DESIGNED RECEIPT DOCUMENTS with a visual preview)
All built + verified (backend suites 36/24/64 green; Playwright `scratchpad/verify_v13.py` **19/19**; both builds clean; Table menu PDF regenerated,
1 page); merged to `main`; preview artifact Version 14. **Cloudflare Web Analytics: done** (automatic setup, no env var).
- **Table menu card (`site/src/docs.jsx`):** the `DocFrame` heading is `whitespace-nowrap` with phone sizes (15px/0.16em, 18px from 420px, the
  26px/0.28em print size from `sm`) so **"THE CREATISTE TABLE" is one line at every width**; frame padding tightened on phones (`px-3`); dishes
  **13px on phone / 14px from `sm`** (`[data-doc-dish]`), so the long first dish sits on **one line on the document and from tablet width**. ⚠️ On a
  372px phone that 58-character line still wraps (it would need ~9px text) — told Ellice; not fixable without changing the copy.
- **RECEIPT DOCUMENTS (Ellice: "an actual receipt design preview that the client will receive, similar to the invoice preview"):**
  - **Invoice receipt** = `PublicInvoice` in `receipt` mode at **`/i/<token>/receipt`** (`[data-doc-kind="receipt"]`): "RECEIPT" heading, "For invoice
    N", **Paid in full**, a tinted summary strip (Amount paid · Paid on · Received by), "Received from", the lines, **Total paid**; no payment bar,
    deposit rows or due date; closing line "Payment received with thanks. This document is your receipt." `?preview=1` adds a "Preview · not yet
    paid" ribbon (`[data-preview-ribbon]`) and shows today as the paid date. `finance.receipt_preview` now **mints the public token** so the frame
    shows the real document and returns `receipt_url`; the receipt email `{link}` (and the default template: "Your receipt document is here to keep
    or print") points at the `/receipt` document.
  - **Pre-order receipt** = new **`frontend/src/pages/PublicReceipt.jsx`** at **`/r/<public_id>`** (`[data-doc-kind="preorder-receipt"]`) fed by new
    public **`GET /api/public/preorder/receipt/{public_id}`** (chef branding + order summary; **404 until paid unless `?preview=1`**; the id is the same
    unguessable one `/status` uses): RECEIPT, "Clean Dream · ref", "Paid by bank transfer", Amount paid / Paid on / For, Received from + collection or
    delivery, a For · Box · Amount table with each bowl's summary, Total paid, allergies, the delivery note. `receipt_url()` in `preorders.py`; the
    customer receipt email gains "Your receipt (keep or print): <link>"; the chef `receipt-preview` returns `receipt_url` (`?preview=1` while unpaid).
  - **Preview modals** (`receiptpreview.jsx DocPreview`): an **iframe of the document** (`[data-receipt-frame]`) + "Open in a new tab" + a folded
    `<details>` with the email (to/subject/body, `[data-email-details]`). Used by Finance "Confirm paid + receipt" and Pre-orders "Mark paid".
    `EmailPreview` remains for text-only cases. FAQ (rule #3) reworded: "What does the client actually receive as a receipt, and can I see it first?".
- **Harness notes:** read the framed document with `page.frame_locator('[data-receipt-frame]')`; `fmtDate` prints "Thu, Oct 29".

### Follow-on (same 28th-wave session — thirteenth batch: PORTFOLIO restructured with client logos, "&" in the generated menu documents)
Site-only (no backend change). Verified with Playwright (desktop 1280 + mobile 390, 21 checks: six entries in the new order, dates/professions,
new descriptions, no "review"/"testimonial" in the selected-work block, five logo images load, small text gap, zero JS errors; the three
documents contain no " and "); site build clean; the three PDFs regenerated = 1 page each; merged to `main`; preview artifact Version 15.
- **Portfolio entry structure (`PORTFOLIO.features` in `site/src/content/site.js`, `Portfolio.jsx`):** `{umbrella, service, name, role, date, photo, logo,
  body}`. Reads top to bottom: small "Selected work · 0N", big gold **service type** (`umbrella`: Private Catering / Personal Chef), the **service**
  in italic (Corporate Curations, The Creatiste Table, Private & Personal, Batchfully Made, Sorted & Served), then a divider with the client's
  circle logo + **name** + a line of **profession/company · month** (`role`, `date`), then the **description**. The text column is now
  `justify-center` (the old `lg:mt-auto` that pushed the client block to the bottom, leaving the big gap, is gone). `Heading` now forwards
  extra props (data-attrs). Jump chips use `name` + `service`. Her instruction: **no reference to reviews anywhere in this block** (she'll add
  client reviews later).
- **Entries (her wording, tidied, no em dashes):** Forte Network (Corporate Curations · Autumn Apex Fitness Event · September 2025) · Alicia's
  Charity Sports Day (Corporate Curations · charity sports day, in advocation for Sickle Cell Disease · 25 July 2026, official vendor) ·
  15 Under 30 × Kasa (The Creatiste Table · community of entrepreneurs under 30 · "a four-course menu served for a private community of 15
  entrepreneurs aged under 30… vegan guests and gluten-free and nut-free diets covered"; no date supplied) · G4 Boys (Private & Personal ·
  international music artists · May 2026 · "…from the US during their stay for the London tour") · Ra'ees Bangura-Williams (Personal Chef →
  Batchfully Made · professional footballer · "fuelling him between match days during training week, delivered labelled and ready to plate") ·
  Indigo Kxd (Personal Chef → Sorted & Served · producer & label owner · "Gluten-free meals, batch cooked, weighed and portioned to meet his
  macros."). Forte, Alicia's, G4 moved to **Private Catering** as the service type; the big heading is no longer the service name.
- **Client logos** (`site/public/photos/clients/`, 320px, from her five HEICs converted with `pillow-heif`): `forte-network.jpg`, `acsd.jpg`,
  `15-under-30.jpg` (circle logos auto-cropped to the circle's bounding box by thresholding), `g4.jpg` (the blue-hoodie duo, top-centre square),
  `raees.jpg` (headshot). Shown `rounded-full object-cover` beside the name and in the jump chips; **Indigo has no logo yet** (initial badge).
  IMG mapping: 0203 = Ra'ees, 1526 = Forte, 2013 = G4, 5882 = ACSD, 5918 = 15 Under 30.
- **"and" → "&" in the printed menu documents:** `amp()` (exported from `site/src/docs.jsx`) replaces whole-word "and" in the dish names, item names,
  package covers/hours/bodies, week/good-to-know lines, intros and footers of the **Table menu, Batchfully Made price list and Home Edit** cards (so
  the site cards and the PDFs agree). The **Loaded Bar brochure and the Clean Dream printed menu are her Canva files** — not editable here; she
  has to change those in Canva. Page copy on the Menus page cards was left alone (only the PDFs were asked about).
- **The open question above is ANSWERED and BUILT in the fourteenth batch (next section): the £15 date hold.**

### Follow-on (same 28th-wave session — fourteenth batch: Indigo photos, THE £15 DATE HOLD ("Reserve your date") for regular clients)
Built + verified (backend `/tmp/.../test_holds.py` **35/35** incl. an existing-table migration drill; Playwright **32/32** against a real Command + the built site:
Clients toggle, site reserve flow, Bookings strip with email preview + confirm, invoice deposit credit, Indigo photos, copy; zero JS errors on both apps; both
builds clean). Committed + pushed + merged to `main`; preview artifact Version 16. Ellice's answers that shaped it: regular = a **tag she sets on the client in
Command** (matched by the email used on invoices); the £15 is **non-refundable, transferable to a later date, taken off the final invoice**; a hold lasts
**12 hours**; **personal chef only**; **bank transfer only**.
- **Indigo (portfolio):** her IMG_9615 → square circle crop `site/public/photos/clients/indigo.jpg` (avoids the number plate; initial badge gone) and
  FullSizeRender → `site/public/photos/batch-meals-indigo.jpg` replaces his food photo (`PORTFOLIO.features`). The old `batch-lidded.jpg` stays in the gallery.
- **Command, Clients:** `clients.regular` (additive BOOLEAN) + a "Regular / already consulted" checkbox in the client form (`data-regular-toggle`) and a badge
  on the client card (`data-regular-badge`). **The email on that client must match the one the customer signs in with** (case-insensitive).
- **A hold is a `Booking`** (additive cols `date_hold`, `hold_expires_at` (ISO UTC string), `deposit_amount`, `deposit_applied`; model + `ensure_columns`, ONE
  `bookings` key; no new table so `PURGE_MODELS` is unchanged): status `enquiry`, `event_type "Personal chef · <service>"`, title "Date hold · <name>", note carries
  the bank reference (`"Rita 10Nov"`). `diary.compute_days` counts it **only while unexpired and unpaid** (or once confirmed), so the day shows as taken on the
  public calendar immediately. NB the Diary's own rules still apply: **personal chef allows 2 a day**, so a second personal chef booking on a held day is still
  possible (the client's own held dates are filtered out of their dropdown; they can't hold the same day twice).
- **`backend/app/routers/holds.py`** (all in one module): public `GET /api/public/customer/{token}/holds` (eligible?, free dates, the client's holds) and
  `POST …/hold` {date, service, note?}; chef `GET /api/holds`, `GET /api/holds/{id}/paid-preview`, `POST /api/holds/{id}/paid` (→ confirmed, `deposit_paid`, emails
  both), `POST /api/holds/{id}/release`. Expiry: `expire_holds()` runs in a daemon loop every 5 min (`start_expiry_loop`, started from the scheduler) **and** on
  every holds endpoint call, cancelling lapsed holds and emailing the client. Knobs in `config.py` (env-overridable, defaults): `DATE_HOLD_DEPOSIT=15`,
  `DATE_HOLD_HOURS=12`, `DATE_HOLD_MIN_DAYS=7` (at least a week ahead), `DATE_HOLD_MAX_ACTIVE=3` (unpaid holds per client), `DATE_HOLD_WEEKDAYS=6,0,1,2,3`
  (**Sun to Thu**, her personal chef days: change if wrong). Per-IP rate limit on placing holds. `customers.py /me` no longer lists date holds under
  "Enquiries and bookings" (they have their own card).
- **Command, Bookings:** a **"Date holds · waiting for the deposit"** strip (`HoldsStrip`, `data-holds-strip`): client, date, service, bank reference, £15, live
  "Xh left"; **"£15 received"** opens the same preview-then-confirm modal as receipts (email shown before anything sends) → "Confirm date & send"; **Release**
  lets a day go. List/pipeline badges "Date hold" / "Deposit paid".
- **Command, Finance:** an invoice linked to a booking whose deposit was paid and not yet applied shows a banner (`data-deposit-credit`) with **"Take it off this
  invoice"** adding a negative line "Date-hold deposit already paid" (`deposit_credit: true`); saving the invoice sets `bookings.deposit_applied`.
  **Moving the deposit to another date = edit the booking's date** (nothing else changes; the deposit stays attached).
- **Site (`account.js` unchanged; `pages/Account.jsx ReserveDate`, copy in `DATE_HOLD` in `site/src/content/site.js`):** a "Reserve your date" card appears at the
  top of the account dashboard **only for eligible clients**: date + service selects, optional note, **"Hold this date for £15.00"**, then each hold shows
  Awaiting/Confirmed, a live countdown, her **bank details (`CLEAN_DREAM.bank`)**, the reference and a copy button; the four rules sit under the form. Terms
  gained "Reserving a date", the site FAQ "Can I reserve my date myself?". Command FAQ (rule #3): Support "How do my regular clients reserve a date
  themselves…?" + public `/faq` "Can my regular clients book a date themselves?".
- **Gotchas:** `Badge` doesn't forward data attributes (wrap in a span). A clean `npm run build` doesn't prove the pages render; the Playwright run did.
  The hold email subject is "Your date is held: …" (tests once matched "hold"). Re-seeding the e2e DB changes the enquiry token, so rebuild the site with the
  new `VITE_ENQUIRY_TOKEN`.
- **Calendar picker (her next ask: "an actual calendar selection, only dates within the next 30 days"):** the date dropdown is now `HoldCalendar` in `Account.jsx`
  (`[data-hold-calendar]`, Monday-first month grid with prev/next month arrows only when the 30-day window crosses a month; free days gold and tappable
  `[data-cal-state=free]`, taken or too-soon days struck through, days beyond day 30 faint and inert; "Selected: …" line; submit disabled until a day is picked).
  New `config.DATE_HOLD_WINDOW_DAYS=30` caps `open_hold_dates` (and the API returns `window_days`), so the server enforces it too. The 7-day lead is unchanged, so
  the selectable range is day 7 to day 30. I read "month bookings" as "month calendar view"; **if she meant booking a whole month of a recurring service, ask.**
  Verified Playwright 37/37 (all free days within 7 to 30 days and Sun to Thu, nothing beyond 30 drawn, unavailable click selects nothing); holds backend 35/35.
- **Indigo's description (her note):** she preferred my ORIGINAL wording plus her macros line, so it now reads "A personal chef service for a producer and label owner
  with a packed studio diary: gluten-free meals, batch cooked, weighed and portioned to meet his macros, and labelled so the food keeps pace with the schedule."
  **Diary blocks drive the reserve calendar** (verified: a whole-day block or holiday run removes those dates from the client calendar, refuses a hold on them, and
  shows the day as full on the public calendar; a part-day block leaves the day holdable). NB the ICS calendar feed carries bookings (so live holds show on her phone
  calendar) but NOT diary blocks, and nothing is read back from her Google/Apple calendar: a two-way sync is possible but not built.
- **CALENDAR SYNC, her option 2 ("busy times in my main calendar close dates in Command automatically") + REVIEWS highlight (fifteenth batch, same session).**
  - **`backend/app/calsync.py`** (new). She pastes her calendar's private ICS link once in **Diary → "Your other calendar"** (`CalendarCard` in `Diary.jsx`, with Google /
    Apple / Outlook steps). Command reads it on connect, every 10 min (daemon loop started from `scheduler.py`, like the holds loop), on "Read it again now", and just
    before a date hold is placed (`holds.place_hold`, if the last read is over 5 min old). Events become **`diary_blocks` rows with `source='calendar'`** (additive
    columns `source`, `ext_uid`; ONE new `diary_blocks` key in `ensure_columns`; migration drilled on an existing table): all-day → kind `off` (day = Full) unless her
    toggle "An all-day event closes the whole day" is off (then `busy`, day = Limited); timed → `busy` window in Europe/London (UTC and floating times converted,
    BST correct, overnight events split across both days); weekly/recurring events expanded (`icalendar` + `recurring-ical-events`, both added to `requirements.txt`);
    ignored: `TRANSP:TRANSPARENT` (marked free), `STATUS:CANCELLED`, Outlook BUSYSTATUS FREE, and **any UID ending `@creatistecommand`** (our own ICS export, so subscribing
    Command's feed into the same calendar can't loop back). Blocks are replaced wholesale each sync; a failed fetch/parse keeps the last good blocks and records
    `last_error`; typed blocks (`source=''`) are never touched; the week view shows calendar blocks read-only ("from your calendar"). Settings live in
    `users.diary_rules["calendar"]` {url, all_day_closes, last_synced, last_error, count} (no new users column); **the link is a secret: `rules_for` strips it and
    `GET /api/diary/calendar` returns only the host**. Endpoints: `GET/PUT /api/diary/calendar` (PUT {url} proves the link works before saving, {url:""} disconnects and
    removes every calendar block, {all_day_closes} alone re-syncs), `POST /api/diary/calendar/sync`. **SSRF guard:** http/https/webcal(s) only, every host and every
    redirect hop must resolve to public IPs (`CALENDAR_ALLOW_PRIVATE=1` env exists for tests only), 8 MB cap, 12 s timeout. Verified: calsync suite 35/35
    (`test_calsync.py`: timed, all-day, 3-day holiday, free/cancelled/own-export ignored, weekly x3, BST, floating, overnight, beyond horizon, idempotent, move reopens
    old date, failure keeps blocks, toggle, typed blocks survive, not-a-calendar refused, disconnect, SSRF), real HTTP fetch incl. a redirect, Playwright 23/23.
    **Caveat to keep telling her: Google caches its secret ICS link for hours, so a new Google event can take a while to arrive; Apple/iCloud is quicker.** A true
    instant sync would need the Google Calendar API (OAuth free/busy), not built. Command to her calendar the other way (blocks in her ICS export) is NOT built
    and would need to exclude `source='calendar'` blocks to avoid a loop.
  - **Reviews: two-step visibility.** She asked where new review entries appear and how approval works. Website reviews (and ones typed on a client card) land on
    **Reviews (`/app/reviews`)** in "Awaiting approval" (website ones also email her). **Approve** puts them on the site's **Our Portfolio, Client testimonials**.
    New: additive **`client_reviews.featured`** (BOOLEAN, in the model + the single `client_reviews` key) + a **"Feature on home page" / "Remove from home page"**
    button on approved reviews (`PATCH /api/reviews/{id} {featured}`; 422 unless approved; hiding or un-approving clears it) and an "On your home page" badge; the public
    reviews endpoint returns `featured`. **Site Home `KindWords`** now shows the featured reviews as a rotating highlight (8 s, dots, stars, name · event, "Read more
    testimonials" link), falling back to the standing quote when none is featured. The Reviews page has a "Where reviews go" guide card. FAQs (rule #3): Support
    "Can my Google or Apple calendar close dates…" + the reviews FAQ extended; public `/faq` calendar Q&A.
  - Preview artifact NOT republished this batch (the artifact tools were disconnected in this session): the live site is the reference. Republish Version 19 next time.
- **CAPACITY OVERHAUL (seventeenth batch, 2026-11-09) — Ellice: "it feels over complicated, I still use my notepad, my books are filling up and I need clients to lock in dates in advance".**
  What she told us: she **invoices first and never creates bookings** (one invoice = one client's service; weekly batch clients get one invoice a week); she **never works Sundays**
  (church drop-offs aside); capacity is **not a count**: a morning of batch cooking leaves room for a Clean Dream order, an in-home day (4 hours) should be her only
  booking, an event is one a day, house-share cooks can sit with a batch drop-off; every job has a **shop day, prep day, cook day and drop-off**; a requested date must be
  **held straight away**, then **she confirms she is free, THEN the client pays the deposit**. Root causes found: invoices carried no service date so the Diary never saw her
  real work; enquiries/pencilled promises didn't count; there was no weekly limit; a booking was a 15-field form. Built:
  - **Day-share engine (`diary.py`, replaces max_per_day / prep_days / blocks_day).** Every booking takes a share of its day: `kinds` = `{id,label,match[],load,before1,before2}`
    (shares are quarters 0.25..1). Defaults: **Clean Dream** half; **Batch cooking & meal prep** (batchfully, sorted & served) half, day-before 0.25; **In-home cooking** (home edit,
    in-home, house share) full, day-before 0.25; **Private catering & events** full, day-before 0.5, two-days-before 0.25; unmatched = `default_load` half. A booking can override
    its own share with new **`bookings.day_load`** (0 = default). A day is **full at 1.0**, on a day-off block, or on a **non-working day**; `rules.work_days` (default Mon to Sat,
    **Sundays off**), `rules.week_max` (default 5, the weekly meter warns, never blocks). Shopping/prep slices **shift back off non-working days** (a Monday event preps on Saturday).
    Old saved `kinds` migrate on read (blocks_day -> full, prep_days -> slices). Day rows (chef view) now carry `load`, `free`, `workday`; `GET /api/diary/check?date&service&load`
    answers "would this fit?" with a plain reason. **Counting statuses** unchanged (quoted/confirmed/in_prep) **plus live date requests**.
  - **Pencil in** (`frontend/src/pencil.jsx`, buttons on Diary + Bookings + each Diary day): name, day, service, optional share; live yes/no from `/diary/check`; saves a `quoted`
    booking ("Pencilled in.") that counts at once. An invoice for the same client + day **adopts** it.
  - **Invoice-first.** New additive **`invoices.service_date` + `invoices.service_type`** (added to the single `invoices` key). The invoice editor has "Service day" + "Service"; saving
    calls **`POST /api/invoices/{id}/sync-booking`** which creates/keeps one linked booking (quoted while draft, confirmed once sent/paid, never moved backwards; adopts a matching
    pencilled/request booking; leaves a booking shared by another invoice alone; duplicates drop the link). Diary card **"Invoices not in your Diary yet"** backfills old unpaid invoices
    in one tap each. FAQ: "Do I have to create a booking before I invoice?" (rule #3).
  - **Date requests rewritten (`holds.py`).** Eligible = **Regular tag OR any client who has paid an invoice** (`eligible_client`; no tagging chore). The client picks the **service first**,
    then **ticks several dates** (up to 6, window **60 days**, min notice 7, max 8 open): only days that service fits are offered (`dates_by_service`). Stages via new additive
    **`bookings.hold_stage`**: `requested` (held at once, no clock, never auto-expires, emails both) -> chef presses **"I'm free · Confirm"** (preview email, starts the **12-hour deposit
    clock**, emails bank details) or **"Can't do it"** (releases, optional line to the client) -> `awaiting_deposit` -> **"£15 received"** -> confirmed (existing receipt + deposit
    credit on the invoice). Unpaid awaiting rows expire after 12 h (`expire_holds`); legacy rows with no stage count as awaiting. Chef UI: Bookings "Date requests · waiting for you" and
    "Waiting for the deposit" panels; Diary banner counts requests. Site `Account.jsx`: service select, multi-select month calendar, per-stage cards. Config:
    `DATE_HOLD_WINDOW_DAYS=60`, `DATE_HOLD_MAX_ACTIVE=8`, `DATE_HOLD_MAX_PER_REQUEST=6` (`DATE_HOLD_WEEKDAYS` is gone: the Diary's `work_days` decides).
  - **Diary UI:** weekly meter ("This week: 2.5 of 5 days of work"), per-day load bar, "held" tag, one plain "How your days work" card (work-day chips, most days a week, a kinds table with
    On the day / Day before / Two days before). The old per-day count boxes are gone. Booking form gets "How much of the day this takes".
  - **Corrections to earlier notes:** my fourteenth-batch default "Sun to Thu" for date holds was WRONG (she never works Sundays); it is now Mon to Sat via `work_days`. The £15 is **per date**.
    The pencilled/held rule means website **enquiry-form leads still do not count** (only date requests, pencilled bookings and invoiced work do).
  - **Verified:** backend `test_capacity.py` **60/60** (her exact day shapes: batch+Clean Dream fills a day, in-home is the only booking, house-share half-day override, pencilled counts,
    event prep skips Sunday, work-day setting, legacy kinds migrate; eligibility by paid invoice; multi-date request; requested never expires; confirm/decline/paid/expiry; invoice sync create/
    update/adopt/duplicate), `test_calsync.py` 35/35, migration drill (hold_stage, day_load, service_date, service_type on existing tables) , Playwright **31/31** (Diary rules/meter, pencil-in
    yes/no, invoice editor saves a booking, undated card, site service->calendar->two dates, Bookings confirm/decline/received, site stages incl. bank panel, zero JS errors). The old
    `test_holds.py` (single-date, 12h-from-request flow) is obsolete. **Harness gotcha:** `fuser -k` prints PIDs to stdout, so `./reset.sh | tail -1` can capture them into the enquiry token; read the token from the API instead.
  - **Open items for Ellice:** confirm the default shares (batch half, in-home full, event full, Clean Dream half) and `week_max` 5; **she must give each older invoice a service day** (Diary ->
    "Invoices not in your Diary yet"); Clean Dream standing block still only marks days "limited". Church Sunday drop-offs are not modelled: a Sunday booking can be entered by her but clients can't request Sundays.
- **"Sites not loading" / Diary spinner on one device (2026-11-09):** Ellice's laptop showed "You're offline and this hasn't been viewed yet" on the Diary while the phone worked.
  Cause: `api.js` refused to call the server when `navigator.onLine` was false (wrong on VPNs / Wi-Fi hand-offs / stuck DevTools Offline), so only previously cached pages
  appeared to work. Fix: GETs now always try the network first and only fall back to the cache on a real `TypeError`; the message says "can't reach the server from this
  device" when the browser claims to be online. Writes no longer queue just because `onLine` is false. Diagnosis tip: works on phone but not laptop = device-side
  (VPN, ad blocker, network filter, stale service-worker cache); check a private window first. The backend was verified clean on an old-schema DB (boot, migration, diary endpoints).
- **INVOICE-FIRST CALENDAR + POP-UP NOTIFICATIONS (eighteenth batch, 2026-11-10) — Ellice: "restart the booking/service/invoice/client system… my phone
  calendar should have the same content as my working calendar… invoicing is the easiest way to get underway… my calendar will show me when to shop, prep,
  cook/deliver".** She approved a clickable mock-up first (artifact "Command Calendar Mock-up" https://claude.ai/artifact/2fm5LCEZd8kkZmnECsE7cK), then asked for the
  build to stay generic for every chef with her own settings applied only to her account, all invoice features kept, and phone pop-ups "like a real app".
  - **Model:** every job is a Booking with additive **`bookings.job_plan`** JSON {service, package, days[], steps[{kind shop|prep|custom, name, from, to,
    sessions[{day, time, sent?}]}], built, sent[]} (single `bookings` key in `ensure_columns`). Steps come from the chef's service setup in additive
    **`users.job_setup`** JSON {services[{id,name,category,day_label,usual_start,usual_end,requestable,steps[],packages[{name,days,hours}]}], remind_unplanned}.
    Invoices gain additive **`service_time`, `service_package`, `service_days`** (in the single `invoices` key); duplicate copies package + time.
    `finance.sync_booking` now calls **`jobs.apply_invoice`** (days from the package, start/end time from the invoice + package hours, plan rebuilt). Bookings
    without a plan (old invoices, pre-order days, manual bookings) get one lazily when the calendar, feed or reminders read them.
  - **`backend/app/routers/jobs.py`:** generic **category templates** (sameday shop 0→0 · delivered shop/prep 2→1 · inhome shop 1→0, prep off · event shop 7→1,
    prep 4→1 · other) matched by generic words only; `setup_for` adds unsaved defaults for names the chef already uses (Business services, invoice service types,
    their pre-order offer title). **`OWNER_PRESET`** (her eight services, windows exactly as she gave them, Home Edit's four packages with days/hours, Clean Dream
    usual 1–4pm, Sorted & Served shop OFF because clients send ingredients, requestable = Batchfully / Sorted & Served / Home Edit) is loaded once at boot by
    `apply_owner_preset` onto **the platform owner's account (ADMIN_EMAIL, role admin) only, and only while it has no saved setup**. Endpoints: `GET /jobs/calendar`
    (days with entries: job days, step sessions, diary blocks incl. calendar-sourced, live date holds; `to_plan`; `requests`), `GET/PUT /jobs/setup` (owner only),
    `GET /jobs/{id}` (+invoice, work_days), `PATCH/POST/DELETE /jobs/{id}/session` (plan a day+time inside the window, add/remove runs), `PATCH /jobs/{id}`
    {date (single-day, not pre-orders), start} — the linked invoice's service day/time follow; sessions outside the new window go back to To plan.
  - **Date requests:** holds' hardcoded `SERVICES` list is gone; offered services = setup services ticked "Regular clients can request dates for this"
    (`holds.requestable`). Website availability (`diary.compute_days`) now counts every day of a multi-day package.
  - **Phone calendar (ICS):** `calendar_feed` emits planned jobs via `jobs.feed_events`: one event per job day ("Cook & deliver · Rita M."), each planned session
    ("Shop · Rita M.", timed = 1 hour), and optional all-day "To plan: …" on the last day of unplanned steps (`remind_unplanned`, default on). Plain website
    enquiries no longer go to the phone. UIDs all end `@creatistecommand` (calsync ignores them, no loop).
  - **Pop-up notifications (`backend/app/notify.py`, Web Push, VAPID already live):** per-business `users.notify_prefs` {requests, orders, reviews, enquiries,
    reminders, lead_minutes 0/15/30/60/90/120, default all on + 60}. Sent on a website date request (holds), a new review (reviews), a bank pre-order placed and a
    card pre-order paid (preorders), a website enquiry (public). **Reminder loop** (`jobs.start_reminder_loop`, every minute, started from the scheduler):
    timed session/job day → lead minutes before; untimed → 8am on the day; unplanned whose last day is tomorrow → 6pm nudge; each sent once (`sent` keys in the plan).
    Tapping opens `/app/calendar?job=<id>` (or Reviews / Pre-orders / Bookings). `GET/PUT /push/prefs`. iPhone needs the app added to the Home Screen.
  - **Frontend:** new **`pages/Calendar.jsx`** (`/app/calendar`, nav "Calendar" after Dashboard, also in the phone bottom bar; `/app/diary` redirects) with tabs
    **Calendar** (date requests strip = Bookings' `HoldsStrip`, now exported with `onPaid` → "£15 received" opens the invoice prefilled for that day with the
    deposit credit; To plan cards; Mon–Sun week; job modal with inline day chips + "write the time however you like" box, add/remove runs, move day, time on the
    day, Open/Make invoice; Block time; Invoices not on your calendar yet), **Your services** (steps on/off + from/to windows, custom steps, day label, usual times,
    packages, requestable toggle, add a service from a template, working days + "show free dates on my website"; sticky save bar) and **Phone & notifications**
    (NotificationsCard + new NotifyPrefs, CalendarFeedCard with iPhone steps, unplanned-reminders toggle, Your other calendar). `pages/Diary.jsx` deleted (its
    block modal, other-calendar card and undated-invoices card moved into Calendar.jsx); the shares-of-day rules UI is gone (engine unchanged, still feeds the
    website). **Invoice editor** (`Finance.jsx`): service options now come from the chef's setup (no hardcoded brand names), plus Package select, "Which days"
    chips for multi-day packages and a typed "Time on the day" (`timeinput.js`: "8", "930", "2pm" → HH:MM; 1–6 without am/pm read as pm). `/jobs/` added to the
    offline NO_QUEUE. FAQ (rule #3): Support "Can Command send pop-up notifications…", "How does the Calendar work?", "How do I set up how my services run?",
    "Can my iPhone calendar show my jobs and shop times?", date-request + invoice-first answers updated; public `/faq` "Can I just invoice…"; Home guide + example card.
  - **Verified:** `scratchpad/test_jobs.py` **66/66** (templates, owner preset only on the owner, setup cleaning, invoice→job, windows, planning validation, runs,
    calendar entries + To plan, moving clears sessions + invoice follows, 3-day package, availability counts package days, duplicate keeps package, pre-order plans,
    ICS content + UIDs + reminders toggle, enquiry/review pop-ups + prefs, reminder timing/once-only/8am/6pm nudge, requestable services); `test_capacity.py` 60/60
    (now ticks requestable services first); `test_preorders.py` 36/36; `test_calsync.py` 34/35 and `test_reviews.py` 22/23, `test_batch7/8` = the same out-of-date
    checks that fail on the previous commit (date drift / pre-overhaul engine), not regressions. Migration drill on a DB made by the previous commit: columns added,
    preset loaded, old booking gets a plan, finance/invoices/bookings/diary 200. Playwright `scratchpad/cal_e2e/verify_cal.py` **34/34**, zero page errors.
  - **For Ellice to do once:** on her iPhone add Command to the Home Screen, open it from there, Calendar → Phone & notifications → switch on "Notify me on this
    device"; copy the calendar link into iPhone Calendar (steps on that tab). Old invoices without a service day: Calendar → "Invoices not on your calendar yet".
- **PHONE ↔ COMMAND, BOTH DIRECTIONS MADE VISIBLE + "BOOK AHEAD" SHOWN TO NON-REGULARS (nineteenth batch, 2026-11-10).** Ellice: "my main phone calendar
  isn't showing up on my client one and vice versa", "is it £15 per date", "I can't see where clients make calendar holds (I've logged in)".
  - **Diagnosis:** both directions need a one-time setup and nothing told her whether either was working; the read-back card only had Mac/Google/Outlook
    steps (no iPhone); and the site's `ReserveDate` returned null for anyone not eligible, so signed in as herself she saw nothing.
  - **Command → phone:** `calendar_feed._note_fetch` records which calendar app last collected the ICS feed (`users.diary_rules["feed"]` {last, device,
    devices}; UA → "iPhone or iPad" (dataaccessd/iOS), "Mac Calendar", "Google Calendar", "Outlook"; a browser opening the link doesn't count; written at most
    every 5 min). `rules_for` strips `feed`. `CalendarFeedCard` (Settings.jsx, exported) is now "Command → your phone's calendar" with numbered iPhone steps.
  - **Phone → Command, several calendars:** `calsync` now keeps `links[{id,name,url,count,last_error,last_synced}]` (max 5; an old single `{url}` reads as link
    "main" and is upgraded on the next sync). Block `ext_uid` = `"<link id>|<uid>"`, so a failing link keeps its own last good blocks and Remove drops only its
    dates. `add_link` validates before saving; `PUT /diary/calendar` {url, name} adds, {remove: id} forgets one, {url: ""} disconnects all. The card leads with
    **iPhone (iCloud) steps**: Calendar app → Calendars → ⓘ → Public Calendar → Share Link → Copy (per calendar, e.g. Home + Work).
  - **"Your two calendars" panel** at the top of Calendar → Phone & notifications (`GET /api/jobs/phone-status`): green/amber/grey per direction with when the
    phone last collected the feed and which calendars are read in, plus "Show me how" jump buttons.
  - **Site:** a signed-in visitor who isn't eligible now sees **`ReserveLocked`** (`[data-reserve-locked]`: "Book your dates ahead.", the how-steps, "The
    deposit is £15.00 per date", sign-in-with-your-invoice-email hint, Enquire now; copy in `DATE_HOLD.locked`), shown only when the chef offers requestable
    services. The eligible form gains `[data-deposit-note]`: "Nothing to pay yet… £15.00 per date (£30.00 for these 2)". **Yes, £15 is per date** (config
    `DATE_HOLD_DEPOSIT`). To see the full form as Ellice: add a client with her own email ticked Regular, then sign in on the site with that email.
  - FAQ (rule #3): Support "Can my own phone calendar close dates…" (iPhone steps, several calendars, status panel), iPhone feed answer, date-request answer
    (where clients go, £15 per date, how to preview it).
  - **Verified:** `scratchpad/test_phone.py` **19/19** (two iCloud links, duplicates refused, one failing keeps its days, removal drops only its days, five max,
    legacy single-link upgrade without doubling, rules never leak calendar/feed, browser UA ignored, iPhone + Google recorded, status endpoint);
    `test_calsync.py` **35/35** (its Sunday date-drift check now tests "no imported block"), `test_jobs.py` 66/66, `test_capacity.py` 60/60, `test_preorders.py`
    36/36; Playwright `scratchpad/e2e/verify_phone.py` **18/18** desktop + phone (locked card + £15 per date, regular form deposit note, status panel before and
    after an iPhone collects the feed, no sideways scroll, zero page errors). Harness notes: accounts seeded after boot have no `calendar_token` until the next
    boot (set it in the DB); the customer sign-in limit (6 per 10 min per IP) trips on repeated runs, so reuse one sign-in per email.
- **EVERY SERVICE BOOKABLE AHEAD + PER-SERVICE NOTICE (twentieth batch, 2026-11-12).** Ellice: "I need ALL service types applied to the calendar
  including Clean Dream" and "Iva can't secure next week Tuesday but the other dates worked, why?". **Answer: the notice rule** — date requests needed
  `DATE_HOLD_MIN_DAYS=7` days' notice; Tuesday 17 Nov was 5 days from Thursday 12 Nov, so the site struck it through with no explanation.
  - **Per-service request settings in `users.job_setup` services** (no schema change): `notice_days` (0–90, default `CATEGORY_NOTICE`: event 14, else
    `config.DATE_HOLD_MIN_DAYS`=7) and `request_days` (weekday list, `[]` = any working day; a full week is stored as `[]`). Edited under **Calendar →
    Your services** in the "Regular clients can request dates" block (`[data-request-block]`: `[data-notice]` select, `[data-request-day]` chips).
  - **Her account:** `OWNER_PRESET` now has every service `requestable` (Clean Dream `request_days` Mon–Fri) and a **one-off owner update**
    `"all-requestable-1"` (`jobs.OWNER_UPDATES`, recorded in `job_setup["applied"]`, kept by `PUT /jobs/setup`) ticks every service on her SAVED setup
    once at boot, so a later untick sticks. Other chefs are untouched (still opt in per service).
  - **`holds.py`:** `hold_calendar` now measures from today; `dates_for_service(rules, rows, svc)` filters by the service's first date (today + notice),
    its `request_days`, working days, room. A request's label follows the service category (`jobs.CATEGORY_PREFIX`: "Private catering · …",
    "Same-day order · …", else "Personal chef · …") so the Diary's kinds recognise events (whole day). A service the kinds don't recognise stores its
    share on `bookings.day_load` from `jobs.CATEGORY_LOAD` (event/in-home 1.0, else the default half). Too-soon requests 422 with "is too soon: X needs at
    least N days' notice. The first date you can ask for is …". `GET …/holds` adds `service_rules {name: {notice_days, first_date, days}}` + `work_days`.
  - **Site `Account.jsx`:** a notice line under the service ("needs at least 7 days' notice, so the first date you can ask for is …", plus the days it runs),
    and every date is tappable: unavailable days explain themselves in `[data-cal-why]` (`soon` / `closed` (non-working day or a day the service doesn't
    run) / `taken` / `mine` = the client's own held date, gold-underlined). Copy: `DATE_HOLD.rules`, the terms "Reserving a date" and the site FAQ no
    longer say "personal chef only". Command FAQs (rule #3) updated (Support: services setup + date requests; public `/faq`).
  - **Verified:** `scratchpad/test_requests_all.py` **30/30** (all eight requestable, notices, Clean Dream weekdays, one-off migration + untick sticks +
    marker survives save, cleaning, website rules, too-soon 422 wording, Clean Dream Saturday refused, Corporate/Private & Personal take the whole day,
    Clean Dream half, unknown in-home service stores day_load 1, chef sees all); `test_jobs.py` 66/66 (two checks updated to the new rule),
    `test_phone` 19/19, `test_preorders` 36/36; `test_capacity` 59/60 and `test_calsync` 33/35 fail identically on the previous commit (date drift in
    those tests, not regressions). Playwright `scratchpad/req_e2e/verify_req.py` **31/31** desktop + phone against Command booted as the owner account.
    Harness: aria-disabled buttons can't be clicked by Playwright, so unavailable days carry no aria-disabled (they do something: explain).
- **SOULFOOD FRIDAY 2.0 PRE-ORDER PAGE, PAID IN ADVANCE (twenty-first batch, 2026-11-15) — live at thecreatistecatering.com/soulfood.**
  Ellice: "build my preorder page where people can place their order for the pop up and pay in advance. basket build similar to clean
  dream. menu attached. needs actual payment system like stripe or sumup and the exact page address". Pop-up = Friday 20 Nov 2026.
  - **Menu (from her printed card + slides):** Combo 1 £17 (1 protein + 3 sides) · Combo 2 £21 (2 + 3) · Combo 3 £23 (2 + 4) · All in £30
    (all 3 proteins + all 6 sides, `fixed` groups) · Dessert on its own £6.50; extras on every combo: protein £5.50, side £3.50, dessert
    £6.50. Proteins: smothered cajun butter wings, jerk pot roast, crispy fried shrimp, plus **"Vegetarian option"** (her card says one is
    available; NAME IT when she says what it is). Sides: sweet potato yams, creamy mac, smoked turkey greens, garlic parm fried corn, honey
    butter cornbread, croissant milk rolls. Dessert: plantain caramel sponge cake, whipped cream OR custard. Repeats allowed (2× mac = two sides).
  - **Command (generic "order pages"):** new additive **`users.preorder_offers`** JSON list (model + the single `users` key in
    `ensure_columns`; migration drilled in a fresh process) beside the main `preorder_offer`. Every public call names its page by slug
    (`GET /api/public/preorder/{token}?offer=soulfood-friday-2`, `"offer"` in order payloads; none = main page). Offer fields for one-off
    events: `date`, `closes` (local "YYYY-MM-DDTHH:MM", default **Thu 19 Nov 8pm**), `pay` card|bank, `capacity` (0 = no limit, counts paid +
    bank-pending boxes), `paused`, `path` (site page; Stripe success/cancel URLs use it), `collect_note` (added to both emails), one slot.
    `offer_state` = open|paused|closed|finished (+ sold_out). `price_box` gained **`fixed`** groups (all options, auto) and **`repeat`**
    groups (duplicates allowed; non-repeat groups now refuse duplicates — Clean Dream still passes 36/36). `SOULFOOD_OFFER` constant is
    loaded onto **her account only** at boot by `apply_owner_offers` (ADMIN_EMAIL + role admin, idempotent by slug, only until the date
    passes), which also sets her Clean Dream `pay: "bank"` once (her standing choice; switchable). Chef endpoints `GET /api/preorders/offers`,
    `PUT /api/preorders/offers/{slug}` (place, time, date, closes, capacity, paused, pay, collect_note, or `{offer}` for the whole menu),
    `POST /api/preorders/offers {template:"soulfood"}` (any chef can start a pop-up from it).
  - **Card payments are gated to the Stripe key's owner:** `card_ready(owner)` = `PREORDER_STRIPE_SECRET_KEY` set AND (owner email ==
    new env `PREORDER_STRIPE_ACCOUNT`, or, when that is blank, role admin). Fixes a latent risk: before this, any Pro chef's pre-order page
    would have taken card payments into Ellice's Stripe account. ⚠️ If her catering business ever turns out NOT to be the admin account,
    set `PREORDER_STRIPE_ACCOUNT` to its email (the Pre-orders page says "Stripe key belongs to a different account").
  - **Command UI (Pre-orders):** "Your order pages" cards (link + copy, state badge, Card (Stripe) / Bank transfer switch, and for a pop-up:
    collection place + time, event date, pre-orders close, box limit, how-to-collect note, Save, Pause, advanced menu JSON) and a
    **kitchen list per night** (boxes per combo + every portion counted across all choice groups, bank-pending orders listed separately).
    Orders are grouped by day AND page. "Add a pop-up page" when the template isn't on the account.
  - **Site:** `site/src/pages/PopUp.jsx` (generic pop-up page, `cfg` = `SOULFOOD` in content): maroon hero in her flyer colours (#5A1D20 /
    #F8ECD7 / #18100A / #FFA900 / #F24101), **Anton + Oswald self-hosted** (`site/src/fonts/`, from google/fonts via raw.githubusercontent.com
    — github.com/raw 403s through the proxy; Tailwind `font-anton`/`font-oswald`), her "the menu" cover (now her exact slide, `site/public/flyers/soulfood/the-menu.webp`),
    the price card, dish tiles set like her slides (`FitLines`: each line fitted to the card width, shrunk together to the height, room kept
    for descenders), stepped builder (box → proteins → sides → extras (steppers) → name it), basket, checkout (collect at the pop-up; card via
    Stripe Checkout when live, else bank transfer → `/bank`, else WhatsApp/email), `?preview=1`, closed/sold-out/paused/finished states,
    `/soulfood/confirmed` (`PopUpConfirmed`). Routes `/soulfood`, `/soulfood/confirmed`, `/soulfoodfriday` + `/soulfood-friday` redirect.
    What's Up featured pop-up: **Pre-order now** (+ RSVP), flyer links to the page; live bar link → `/soulfood`; nav What's Up sub-link
    "Pre-order Soulfood Friday" with `until: '2026-11-20'` (nav sub-links now honour `until`). Account page: "Your orders" (titles shown,
    "Order this again" only for Clean Dream; `/me` orders carry `offer_slug`). Terms "Pop-up pre-orders" (refund before close, none after —
    my default, flag to her) + site FAQ "How do I pre-order for a pop-up?". Command FAQs (rule #3): Support "Can I take pre-orders for a
    pop-up?" + public `/faq` line.
  - **Verified:** backend `scratchpad/test_popup.py` **51/51** (offer + prices, fixed/repeat pricing and refusals, card checkout → /soulfood
    return URLs, confirm → paid + booking "Soulfood Friday 2.0 pre-orders" + emails with the collect note, bank + box limit + sold out,
    closing at 8pm / reopen / pause / finished with a fixed clock, Command pages, gating for other chefs, fresh-process migration);
    `test_preorders.py` 36/36 (it now sets `PREORDER_STRIPE_ACCOUNT=chef@pre.test`); Playwright `scratchpad/pop_e2e/verify_pop.py` **57/57**
    desktop + phone with a fake Stripe page (fonts load, price card, 7 tiles, steppers 2-of-2, repeats, £31 box, All in, dessert, £67.50 →
    fake Stripe → confirmed; Command kitchen list; place/time save reaches the page; bank switch → bank order lands; closed state; redirect
    alias; What's Up button), zero page errors. Harness: the fake Stripe route must be moved ahead of Command's catch-all page route.
  - **For Ellice (no code):** card payments need the catering business's Stripe account key: Stripe → new account "The Creatiste Catering"
    (in her organisation, NOT the Command account) → live secret key → Render env **`PREORDER_STRIPE_SECRET_KEY`**; webhook
    `https://creatistecommand.onrender.com/api/public/preorder/webhook` (event `checkout.session.completed`) → **`PREORDER_STRIPE_WEBHOOK_SECRET`**.
    Until then the page takes bank transfers (orders land as "awaiting bank transfer"). Then set the place/time in Pre-orders when announced.
- **Soulfood follow-up (twenty-second batch, 2026-11-15): tofu, Wednesday 9am close, her EXACT slides, card payments through the COMMAND
  Stripe account.** Ellice: "Deep fried smoked tofu with hot honey drizzle / Orders close Wed 18th 9am / Can't I use the same stripe account
  as command / Use exacts attached".
  - Vegetarian protein = **Deep fried smoked tofu** ("Vegetarian. Finished with a hot honey drizzle."), as a protein and an extra, site mirror
    + `SOULFOOD_OFFER`. `closes` = **2026-11-18T09:00**. `SOULFOOD_OFFER["rev"] = 2`: `apply_owner_offers` pushes `items`, `closes`,
    `allergens_note`, `rev` onto her SAVED copy once when its rev is lower, keeping slots (place/time), pay, capacity, paused, collect_note.
    Bump `rev` again for any future menu/closing change to her live page.
  - **Stripe: `preorders.stripe_key()` = `PREORDER_STRIPE_SECRET_KEY or STRIPE_SECRET_KEY`** (`stripe_account()` own|command|""), so her
    pages take cards into the Command Stripe account with NO setup; `card_ready` gating unchanged (admin / `PREORDER_STRIPE_ACCOUNT`), so no
    other chef's page can pay into it. Clean Dream stays on bank transfer (her choice). **`settle_session(db, session_id, public_id="")`**
    retrieves the session from Stripe and marks paid only if Stripe says paid + metadata matches; used by `/confirm`, the pre-order webhook
    AND the **Command billing webhook** (`billing.webhook`: `checkout.session.completed` with `metadata.public_id` → settle, skips
    subscription logic), so the existing Command webhook confirms pre-orders and forged notifications can't (this closed a hole: the
    pre-order webhook used to trust an unsigned payload when no secret was set). Pre-order money does not create platform `Payment` rows.
    Trade-offs told to her: catering money shares the Command Stripe balance/payouts and its name on checkout + bank statements; a
    separate catering account later = set `PREORDER_STRIPE_SECRET_KEY` (+ its webhook) and it takes over automatically.
  - **Her exact images** in `site/public/flyers/soulfood/` (webp 1080 + `-600` copies; the-menu, prices, wings, jerk-pot-roast,
    crispy-fried-shrimp, yams-mac, greens-corn, cornbread-milk-rolls, plantain-cake). `SOULFOOD.cover/priceCard/slides` in content;
    PopUp.jsx: hero = her "the menu" slide, price card = her image (sticky on desktop, alt carries every price), 2-col grid of her 7 slides
    with captions + a **tofu card** in her style (`SlideCard`, sizes in `cqw` via `.slide-card` CSS; swap `card` for `img` when she sends a
    tofu slide), tap → `Viewer` (arrows/swipe/Escape). Old `soulfood-menu.webp` removed. Pre-orders page says "paid into your Creatiste
    Command Stripe account"; Support FAQ no longer mentions the env var.
  - **Time + place announced (follow-up):** 6.30pm till late, East Croydon, "Live updates via Partiful" on What's Up (meta + footnote), the pop-up hero, the collect note and the offer slot; `rev` 3 fills her saved slot only if it was still unset/"to be announced" and swaps the old Instagram collect note. Cover replaced with her version ending "/ soulfood".
  - Verified: `test_popup.py` 53/53, new `test_stripe_command.py` 28/28 (Command key, gating, forged/unknown sessions refused, Command
    webhook settles + idempotent, subscriptions still activate, rev-2 migration keeps her settings, own key takes over),
    `test_preorders.py` 37/37 (webhook tests now mark the fake session paid first); Playwright `pop_e2e/verify_pop.py` 78/78 with Command
    in Command-account mode (slides load, phone uses -600 copies, tofu card fits, viewer, Wednesday 9am, card flow, zero errors).
- **AUDIT + STEP 1 FIXES (2026-11-16) — Ellice: "Command is an absolute mess… Soulfood pre-orders paid on Stripe but not showing, can't
  see previous Clean Dream orders, accepted date holds don't land in my diary".** Full audit given in chat; she approved step 1 only (usage
  limited until Wednesday). Plan agreed: (1) these fixes ✅; (2) simple mode for her account: ~6 nav items + "More tools", one Today screen
  (she will send the list of sections she actually uses — ASK before building); (3) Calendar as the single home for dates; (4) resume the
  paused assistant. Built in step 1:
  - **ROOT CAUSE of the missing Soulfood orders: Render installs `stripe>=8.0` = v16, whose objects are NOT dicts (no `.get`).** Every
    `session.get(...)`/`data.get(...)` on a Stripe object raised, so `/confirm` and BOTH webhooks crashed: paid card orders stayed
    `pending_payment` (hidden behind "Show unpaid attempts"), and chef subscription confirm/webhooks were broken too. Old tests passed
    because the fakes were dicts. Fix: `utils.stripe_plain(obj)` (to_dict) wraps every Stripe read in billing.py (confirm, cancel,
    change_plan, webhook) and preorders.py (settle_session, webhook). The chef order list now also **asks Stripe about up to 15 stuck card
    orders each time it loads**, so stranded paid orders settle themselves (emails go out then). Stripe also retries failed webhooks for 3
    days. New `scratchpad/test_stripe_real.py` uses real `stripe.StripeObject`s (8/8; the old code crashes on it).
  - **Pre-orders page:** the "From" date (default today, which hid every past order) is replaced by **Upcoming / Past orders tabs**
    (`[data-order-tabs]`; past = most recent first, count shown); the summary counts upcoming paid orders only.
  - **Date holds:** pressing "I'm free · Confirm" now **books the date straight into the diary** (`holds._book_in`: status `confirmed`,
    `hold_stage` `awaiting_deposit`, no `hold_expires_at`, title "Booking ·"), email "you're booked in, please send the deposit".
    **Nothing auto-releases any more**: `expire_holds` only moves old-rule waiting holds into the diary. Holds the old 12-hour rule already
    cancelled (note "Date released: the deposit didn't arrive…", date still ahead) show as **"Dates that lapsed"** with "Put back in diary"
    (re-confirm, checks the day still has room) / "Leave it" (release). Bookings strip: "Deposit owed · in your diary"; Calendar job
    subtitle adds "deposit owed" (`jobs.sub_of`). Site + terms + Support FAQ copy lose the 12-hour rule.
  - **Invoices:** "− Deduct a deposit…" dropdown beside Add line (`[data-deduct-deposit]`): £15 date-hold deposit, the linked booking's
    deposit if different, or "Another amount…" (prompt). Adds a minus "Deposit already paid" line; marked `deposit_credit` when the linked
    booking has an unapplied paid deposit.
  - Verified: capacity 66/66 (rewritten hold checks), requests 30/30, jobs 66/66, phone 19/19, popup 53/53, stripe-command 29/29,
    preorders 37/37, real-Stripe 8/8; Playwright `pop_e2e/verify_step1.py` 6/6 (tabs, past order, invoice deposit lines, zero errors).
- **AUDIT STEPS 2 TO 4 SHIPPED (2026-11-17): TODAY + MISE THE ASSISTANT + PAID & BOOKED + SIMPLER MENU.** Ellice: "some have paid and
  I don't have dates, I'm confused and they're confused… get it all cleared up… implement the assistant so I can just update as and
  when." The paused assistant work (`b7c0c8e`, reverted by `5eb4cfc`) was restored with `git revert 5eb4cfc`, finished and deployed.
  - **ROOT CAUSE of "paid but no dates":** the old "Invoices not on your calendar yet" card skipped PAID invoices, so a payment with
    no service day was invisible everywhere. Fixed by Paid & booked.
  - **Paid & booked (`/app/standing`, `routers/standing.py`, `pages/Standing.jsx`; owner, Pro+).** `build()` lists every client with
    anything live: dates (state requested | deposit_owed | pencilled | booked | done | lapsed, with their invoices), invoices, paid/owed
    totals, and **flags** (`fix` or `watch`): `paid_no_date` (paid in the last 45 days, no service day), `unpaid_no_date`, `no_invoice`
    (fix when within 7 days or already done), `unpaid` (fix when overdue or the day is here), `deposit_owed`, `request`, `lapsed`,
    `draft`, `deposit_unused`, `no_client`. One-tap fixes: add the date(s) (PATCH invoice + sync-booking), "already done / no date
    needed", make the invoice, "no invoice needed", mark paid (no email) or paid + receipt. HoldsStrip sits at the top. "Send update"
    = `message_for()`, a plain summary to copy / WhatsApp / email. New additive columns **`invoices.no_date`, `bookings.no_invoice`**
    (in the single `invoices` / `bookings` keys; drilled). `POST /standing/settle {invoice_ids|booking_ids, undo}`.
    `sort_summary()` feeds Today; `lines_for_assistant()` feeds Mise. Website enquiries and pre-order days are left out.
  - **One invoice, several dates without a package:** `jobs.apply_invoice` now uses `service_days` whenever there are 2+ days; the
    invoice editor has "More days on this invoice" (`[data-more-days]`).
  - **Today (`/app`, `routers/today.py`, `pages/Today.jsx`) is the landing page for everyone.** Mise box, "Waiting for you" (needs:
    request → Calendar; deposit/lapsed → Paid & booked; orders, reviews, enquiries, overdue), the Paid & booked line, today + coming up
    (to-dos tick in place), undated to-dos, money line. `needs()` follows the new hold rule (accepted = confirmed + awaiting_deposit).
    The module guide moved to **`/app/guide`** ("Guide"); Dashboard stays at `/app/dashboard`.
  - **Mise (`routers/assistant.py`, `frontend/src/assistant.jsx`):** `AssistantBox` inline on Today, `AssistantLauncher` floating on
    every other page (same thread, kept in sessionStorage). Cards with Undo, links, "Open invoice" / "Email receipt" (go through
    Finance `?tab=invoices&invoice=ID` / `&receipt=ID`), message cards with Copy / WhatsApp / Email. Pages reload on the
    `cc-assistant-changed` event. 15 tools; new this wave: **`set_invoice_day`** (give an existing invoice its day(s) or `no_date`),
    **`draft_invoice paid:true`** ("X paid me £180" with no invoice), several dates on any invoice, context sections RECENTLY PAID +
    TO SORT OUT. `max_tokens` 16000 and a cut-off answer (`stop_reason max_tokens`) runs nothing. Owner only, Elite or admin, needs
    `ANTHROPIC_API_KEY` (set). Model = `ASSISTANT_MODEL` or `AI_MODEL` (hers: claude-sonnet-4-6). Nothing it does reaches a client.
  - **Voice:** the mic records (MediaRecorder) → `POST /assistant/transcribe` → text lands in the box for her to send. **Needs
    `ELEVENLABS_API_KEY` (or `OPENAI_API_KEY`) on Render; until then the mic is hidden** and a line says to use the keyboard mic.
  - **Suggested days (restored):** every shop/prep step sits on the last working day of its window (`auto: true`) until given a day;
    there is no "To plan" queue or "To plan:" phone entries any more. Calendar.jsx shows them dashed ("suggested day"), to-dos on
    their day (tap = tick). Morning summary push (`notify` "brief", time in Phone & notifications). Dated to-dos in the phone feed
    (`todos_in_feed`). Personal to-dos hidden from staff.
  - **Simpler menu:** `frontend/src/nav.js` holds NAV_GROUPS. `users.nav_hidden` paths move under **"More tools"** (sidebar section +
    phone More sheet). Her default (owner update `simple-menu-1`, once): Today, Calendar, Paid & booked, Pre-orders, Clients, To-dos,
    Finance in view; the other 17 under More tools. **Settings → Appearance → Your menu** has toggles, "Show everything", "Keep it
    simple". Other chefs keep the full grouped menu. Phone bottom bar: Today, Calendar, Paid & booked, To-dos, More.
  - Finance reads `?tab=`, `?invoice=`, `?receipt=`; Bookings reads `?view=pipeline`; Tasks page is titled "To-dos".
    `/assistant`, `/standing`, `/holds` are online-only (offline NO_QUEUE). FAQs (rule #3): Support (Today, Mise, voice, Paid &
    booked, several dates, simpler menu, Calendar rewritten) + public `/faq` (assistant, who has paid).
  - **Verified:** `test_standing.py` 39/39, `test_assistant.py` 104/104, capacity 66, jobs 66 (8 checks rewritten for suggested days),
    requests 30, phone 19, popup 53, stripe-command 29, preorders 37, stripe-real 8, calsync 35 (reviews 22/23 = the old known check).
    Playwright `scratchpad/mise_e2e/verify_mise.py` **70/70** desktop + phone + staff + another chef, zero page errors (stand-in model
    and speech service in `app_mise.py`; fake mic via `--use-fake-device-for-media-stream`). **Not testable here: the real model's
    answers and real speech-to-text**; first live use is the real test.
  - **Harness lessons:** changing tables from a second sqlite connection needs `engine.dispose()` before `ensure_columns()` in a test;
    `python -m app.seed` needs the same `DATA_DIR` env as the server; the invoice editor's save button has no `type="submit"`
    attribute (select by text); `NotifyPrefs` only shows when VAPID keys are set.
  - **For Ellice:** add her ElevenLabs key on Render as `ELEVENLABS_API_KEY` to switch voice on. Optional: `ASSISTANT_MODEL` for a
    stronger model just for Mise. If her greeting has no name, set her name in Settings → Profile.
- **SERVICES SAVE FIX + MONTH CALENDAR + AUTOMATIC TIDY-UP OF DOUBLES (2026-11-17, same day).** Ellice: "changes I'm making are not
  saving in Your services", "I need to see it as a monthly view calendar", "there are discrepancies, double dates, booked etc. the platform
  should automatically pick these up and clear up any doubles / mistakes".
  - **Services not saving = the "Save changes" bar was hidden behind the phone's bottom menu** (fixed bar at bottom-0, z-30, under the z-40
    nav). Now `bottom-[calc(3.6rem+safe-area)]`, `z-[46]`, `lg:bottom-0 lg:left-60`; and leaving the tab with unsaved changes saves them
    anyway (unmount effect in `ServicesTab`, via a `leaving` ref). Packages gained a **Price** field (phone layout: name on its own row,
    days/hours/price below). `PUT /jobs/setup` now also keeps `tidied` and `tidy_apart` in `job_setup`.
  - **Month view (`Calendar.jsx MonthGrid`) is the default**, Week one tap away (`[data-cal-view]`, remembered in localStorage
    `cc_cal_view`). The API already accepted any range ≤62 days; `monthRange(ym)` = whole Mon–Sun weeks covering the month. Each cell
    (`[data-mday]`) shows up to 3 chips (`[data-chip]`: day = gold client first name, held, shop/prep, blocks, to-dos) + "+n more";
    tapping a day opens `[data-day-panel]` underneath with the full `Entry` list, "Invoice for this day" (prefills service_date) and
    "Block it out". Pages reload on the assistant's `cc-assistant-changed` event.
  - **`backend/app/tidy.py` — the automatic tidy-up**, run (serialised per business with a thread lock, after a `db.commit()` so each run
    sees the last one's work) by `GET /today`, `/jobs/calendar`, `/standing` and `/holds`. (1) **Clients entered twice are joined**:
    same email or same phone **and the same first name**, or the same full name (2+ words) with no conflicting email/phone. A shared
    phone/inbox with different first names is never joined (a family, a PA). Everything that points at a client moves (Booking, Invoice,
    Quote, ClientReview, Appointment, PreOrder, SiteCustomer); the copy goes to the recycle bin; its id is remembered in
    `job_setup["tidy_apart"]` so a client restored from Recently deleted is never joined again. (2) **The same client on the same day**
    (live statuses + held requests, not website enquiries, not pre-order days), when the services match (`same_service`: "The Home
    Edit" = "Home edit" = "Personal chef · The Home Edit"; blank fits anything) and **not both invoiced**: merged into the entry with an
    invoice / furthest status / paid deposit; deposit, hold stage, times, venue, notes carried over; the other is cancelled with
    `MERGED_NOTE`. (3) A lapsed old-rule hold whose client is booked that day anyway is closed off. Log of what was done in
    `job_setup["tidied"]` (last 25), shown on Paid & booked as **"Tidied up for you"** (last 7 days). Never emails, never touches an
    invoice. **What it won't decide is flagged on Paid & booked:** `double` (two entries one day, different services or both invoiced;
    "Remove the extra entry" when not invoiced = PATCH booking cancelled), `double_invoice` (same client, day and total), and
    **`clashes`** (working days in the next 45 with more than a full day booked, from the diary's day shares).
  - Floating Mise button is icon-only on phones (it covered buttons). FAQs (rule #3): Support Calendar answer (month view), Your
    services (Save bar, saves on leaving, package price), new "Why did some entries join together on their own?"; public `/faq` line.
  - **LESSON (caught in testing): every seeded test client shared one phone number and the first version joined all seven into one.**
    Never join on a shared contact detail alone. And two screens loading together ran the tidy-up at the same time → the lock.
  - **Verified:** `scratchpad/test_tidy.py` **25/25** (email/phone/full-name joins, family phone and shared inbox kept apart, first name
    alone kept apart, references follow, recycle bin + restored client not re-joined, request + manual booking merged, accepted hold +
    invoiced job merged keeping deposit owed, paid deposit kept, two invoiced jobs / two services left and flagged, double invoice
    flagged and kept, different clients untouched, enquiries/pre-orders untouched, lapsed closed when booked, idempotent, services save
    keeps the log, clashes); all other suites green (standing 39, assistant 104, capacity 66, jobs 66, requests 30, phone 19, popup 53,
    stripe-command 29, preorders 37, stripe-real 8, calsync 35; reviews 22/23 old). Playwright `mise_e2e/verify_round2.py` **24/24**
    (phone: Save bar above the menu and tappable, package + price saved, saves on leaving; month on phone + desktop, day panel, job,
    invoice for the day, next month, week remembered; doubles joined/merged in the browser, clash shown, Today clear) and
    `verify_mise.py` **70/70**, zero page errors.

- **PRIVATE PRE-ORDER LINK (2026-11-18).** Ellice: "a private pre-order link, same page, open to close individuals, bank transfer; /soulfood stays
  closed to the public; the private orders sit with the rest." Generic, any order page with a `date` (pop-up).
  - **Server (`preorders.py`):** offer key **`private_key`** (`secrets.token_urlsafe(9)`), never public: `public_copy()` strips it from
    `public_offer` and from the chef `_page()['offer']`; `_page` returns `private_key` + `private_state` to the owner. `invited(offer, key)`
    (constant-time compare). `offer_state(..., private=True)` skips the closing time only (pause and a passed date still apply);
    `open_dates(..., private)`. Public `GET …/{token}?offer=&key=` → `private: true`, `payments: "off"` (bank only). `build_order` reads
    `payload.key`; private orders get additive **`preorders.via = "private"`** (model + the single `"preorders"` key; drilled), shown in
    `_summary` / the chef list; the card path refuses a key (422). Box limit still applies. Chef `PUT /preorders/offers/{slug}`
    `{private_link: "new"|"off"}`; the advanced `{offer}` editor keeps the existing key. Pop-up notification says "(private link)".
  - **Site (`PopUp.jsx`):** `?invite=<code>` → state "checking" until Command answers; valid → "Private pre-orders open" + amber
    `[data-private-banner]` (bank transfer, don't pass it on), `key` sent in every payload; invalid/off → page closed +
    `[data-private-expired]`. The public `/soulfood` is unchanged (closed).
  - **Command (`Preorders.jsx`):** pop-up card gains **Private link** (`[data-private-link]`: Make / Copy / New link (old stops) / Turn off,
    the full `site/<path>?invite=<code>` address); orders through it show a **"Private link"** badge (`[data-via-private]`) in the same
    day/page group, with Mark paid as usual (→ the night's booking, receipt).
  - Verified: `scratchpad/test_private_link.py` 24/24, popup 53, preorders 37, stripe-command 29, standing 39, assistant 104
    (`test_stripe_real` now fails identically without this change: it orders Soulfood for real and real pre-orders closed this morning);
    Playwright `pop_e2e/verify_private.py` 13/13 (Command make/copy/turn off, public closed, private open + bank only + order placed,
    wrong code closed, order in Command under the night with the badge, zero page errors). FAQs (rule #3): Support pop-up answer + public `/faq`.
- **Embroidery files of the logo (2026-11-18):** `brand/embroidery/creatiste-catering-logo-95mm.dst` (full lockup 95 × 50 mm, ~3,400
  stitches, fits a 10 × 10 hoop) and `creatiste-flame-50mm.dst` (flame + leaf, 22 × 50 mm), with `-preview.png` of each (drawn from the DST
  read back). Thread 1 gold (flame, CREATISTE), thread 2 ivory (leaf, THE, CATERING; use black on light garments). Made by
  `scripts/make_embroidery.py` from `site/public/brand/lockup-dark.png` (pyembroidery; tatami 0.4 mm rows, 3.5 mm stitches, vertical
  underlay, 0.12 mm pull compensation, 0.7 mm minimum width). Regenerate at a new size rather than scaling on the machine.
  **Fixed 2026-11-19 (Ellice: "continuously starting and stopping the machine"):** the first version put a TRIM (+ ties + jump) every
  time a fill block inside a letter ended: 120 trims / 131 jumps in the logo, and pyembroidery writes each DST trim as a run of 4 jumps,
  which trimming machines read as "stop and cut". Rewritten so **each separate shape sews in one continuous run**: underlay and fill
  blocks are joined by running-stitch travel routed inside the shape (Dijkstra on a 0.25 mm grid; unsewn cells cheap, over sewn fill
  dear, cheaper along the outline so it sinks in), next fill block = cheapest by real route, and several endings are tried per shape
  (`sew_shape_best`) keeping the one that shows least while the hop out stays one jump record. **Cuts only before hops longer than
  `TRIM_OVER` = 3 mm** (14 in the logo; shorter hops between neighbouring letters just jump; no cut at the colour change); letters are
  visited in the exact shortest order (Held-Karp, `plan_order`, a hop costs extra per additional jump record; a DST record moves up to
  12.1 mm per axis). **Her machine is a BAI 12-needle commercial (Instich Cloud) with a thread cutter**: it cut on the old file's
  4-jump groups (a pyembroidery DST trim = 3 jump records), seen in her video recorded before the fix. Result, logo: 14 cuts, 22 hops; the only multi-record moves are the start from
  the hoop centre, the hop after the colour change, and THE → CATERING (2 records, unavoidable: it crosses the gold line). ~4 cm of
  travel crosses finished fill mid-letter across the whole logo. Also writes **`.pes` (Brother) and `.jef` (Janome)**: those formats
  mark a cut at each hop between letters (never inside one), which is what those machines expect. `report()` + `dst_records()` print
  the counts; the old file decoded as 120 groups of 4 jump records.
- **Batchfully Made price list updated (2026-11-24, her uploaded PDF in our doc style):** proteins + Chicken drumsticks £8.50/£14, Beef
  mince £9.50/£15.50, Lamb koftas £10/£16.50; sides "Roast sweet potato" → "Roast cubed sweet potato", + Baked plantain £6/£9, Rice & peas
  £6.50/£9.50, Boiled eggs £5.50 32oz only (`'—'` string in the 58oz slot; `money()` passes strings through); vegetables + Beetroot £5/£7.50.
  Edited `BATCHFULLY_LIST` in `site/src/content/site.js`, reprinted `site/public/docs/batchfully-made-price-list.pdf` from
  `/batchfully-made-price-list` (node Playwright `page.pdf` preferCSSPageSize + printBackground; Python playwright isn't installed in a fresh
  container). Text identical to her file, 1 A4 page; the `?v=` build id busts her cached copy.
  **2026-11-26: foil packs for baked dishes.** Her standard sizes for baked dishes that can't go in the black containers are **17oz (0.5L)
  and 23oz foil packs**. The Pastas section carries a `baked` sub-block (`{label:'Baked', columns:['17oz','23oz'], note:'foil pack',
  items}`) rendered by `BatchfullyCard` under the pasta rows (`[data-doc-baked]`: "BAKED (foil pack)" on the left, then 17OZ / 23OZ in the
  same 96px two-column grid as every 32/58 header so the sizes and prices line up down the page). **Mac & cheese £6 / £8.50.** Add more
  baked dishes to `baked.items`. Same day: Boiled eggs now have a 58oz price (**£5.50 / £8.50**); the "Sauces £2 · Dressings 50p" note is
  gone from the Sauces & dressings header (her call). Still 1 A4 page.

- **Clean Dream hero photos + video reel (2026-12-05).** Her five bowl photos (`site/public/photos/clean-dream-{four,steak-pair,
  beef-bulgur,three,feta-pair}.jpg`, ≤1800px q82) now crossfade every 5 s across the top of `/cleandream` (`CLEAN_DREAM.slides`, `HeroSlides`
  in `CleanDream.jsx`, `.cd-slide` / `.cd-shade` in `index.css`): on a phone the photo fills the top 64% of the hero and fades into black under
  the words; from desktop it sits on the right 60%. `CLEAN_DREAM.photo` is now the four-box shot; four of them joined `GALLERY.photos`
  (beef-bulgur was already there as `clean-dream-box.jpg`). **Videos: she has 3, too big to attach.** `site/src/videoreel.jsx` (`VideoReel`) is
  built and verified (Playwright 30/30 with stand-in clips): ONE video plays at a time, then the next, then round again (her rule: consecutive,
  never simultaneous); muted autoplay only while on screen (pauses when scrolled away), sound button, tap to pause, top bars jump to a video,
  reduced motion waits for a tap; 9:16 frame capped at 78svh. The section under the hero ("In the kitchen", `CLEAN_DREAM.reel`) stays hidden
  while **`CLEAN_DREAM.videos` is `[]`**. When the videos arrive: `scripts/make_video.sh <file> clean-dream-1 [max seconds]` (H.264 long side
  1280, 30fps, AAC 96k, faststart + a poster jpg into `site/public/videos/`; Cloudflare Pages refuses files over 25 MB) for each, then list
  `{ src: '/videos/clean-dream-1.mp4', poster: '/videos/clean-dream-1.jpg' }` ×3 in `CLEAN_DREAM.videos`. Playwright's chromium here does play
  H.264 MP4. Getting them from her: send each to herself on WhatsApp (it shrinks them), save from WhatsApp, attach; or trim in Photos.
- **Insurance certificate (2026-12-14):** her Simply Business public liability certificate (9 Dec 2026 to 8 Dec 2027; cover amount left off the page at her request) is in
  `CHEF.accreditations` with a View link to `site/public/docs/public-liability-insurance-2026.pdf`. **On renewal (Dec 2027) swap the PDF + dates.**
- **Soulfood Friday 2.0 flyer on What's Up (sixteenth batch):** her flyer (`site/public/flyers/soulfood-friday-2.webp`, 1080x1350) now has a **featured block** on
  `/whats-up` (`Featured` in `WhatsOn.jsx`, `[data-featured="pop-up"]`, id `pop-up` so the nav "Pop-ups & events" link still lands): flyer beside the details, the
  flyer itself and the gold **"RSVP now"** button both link to her Partiful page (`NOW.items[1].cta.href`, new tab, `rel=noreferrer`). **Time and location are marked
  "to be announced"** (chips). The pop-up item is `live: true` with **`until: '2026-11-20'`**: new `nowActive()` in `content/site.js` drops any item past its `until`
  date from What's Up AND the Home live bar by itself the day after (verified with a faked clock: still up on the 20th, gone on the 21st), so no manual flip-down.
  The Home live-bar phrases for the pop-up now open the RSVP in a new tab (the ticker supports external links). Playwright 25/25 desktop + mobile. When the time and
  place are set, edit `meta` and `detail` in that item (`NOW` in `site.js`). The remaining What's Up cards sit in a 2-column grid under the featured block.
- **Portfolio heading (her correction, same day):** the eyebrow is now one line, "Selected work · 01 · Private Catering" (same font and size, umbrella in
  `[data-work-umbrella]`), the big gold heading is the **service** (`[data-work-service]`, e.g. Corporate Curations), then the client row and description. The italic
  service line is gone.
- **Mock of the regular-client account** (she asked to see it): `VITE_MOCK_ACCOUNT=1` makes `account.js` use `accountMock.js` (canned dates, one awaiting hold,
  one confirmed hold; any email and code signs in). Dead-code-eliminated from the live build (verified: no mock text in the prod bundle). Published as its own
  artifact "Regular Client Booking Page (Mock)" https://claude.ai/artifact/QHCxc6zfrLRvs5Ueqmengy ; main preview is Version 17. Build recipe: mock env + `VITE_API_BASE=http://mock.invalid
  VITE_ENQUIRY_TOKEN=mock VITE_ROUTER=hash VITE_BASE=./`, strip fonts/photos/docs, default hash `#/account`.
- **Still TODO from Ellice:** tick "Regular" on the clients she wants to have this (their email must match their invoices); say if Sun to Thu / one week lead /
  3 open holds are right; the earlier list (budgets, Instagram widget, menu offerings, Stripe keys when she wants cards).

- **CHRISTMAS TRAY PRE-ORDERS + PAST EVENTS + PORTFOLIO FILM (2026-11-28, branch `claude/christmas-preorders`, merged to `main`).** Ellice: a page in
  What's On where people pre-order the Christmas menu (her flyer attached, already printed with thecreatistecatering.com/christmas): **£250, Black
  Friday flash sale £219 until 5 Dec**; collect **Thursday 24 Dec** at a designated time/place (the Clean Dream collection points, W5 + SW15), time
  slots set closer to the day, **updates by email**; **special delivery = surcharge calculated on confirmation**; **pre-orders close 17 Dec (9am on her
  flyer)**; standard inputs + notes; **no additions or amendments**; **bank transfer, confirmed once she accepts (Mark paid) and the money lands, then
  an email confirmation**. Plus: keep a past events section on What's Up with a button to the portfolio, and add Soulfood Friday 2.0 to the
  portfolio with a description, photo and her video. ⚠️ **5 December 2026 is a SATURDAY** (24th Thu, 17th Thu): copy says "until Saturday 5 December"
  (the browser test caught my first "Friday").
  - **Command (`preorders.py`):** `CHRISTMAS_OFFER` (slug `christmas-2026`, kind `seasonal`, path `christmas`, date 2026-12-24, closes
    2026-12-17T09:00, pay `bank`, one item "The Christmas trays" £250 with **`sale: {price: 219, until: "2026-12-06T00:00", label}`** (`until` = when the
    sale ENDS, exclusive) and the five trays as a `fixed` group so the kitchen list counts them; slots w5/sw15 with blank `time`; delivery enabled with
    its own `label`/`awaiting_note`/`receipt_note`; `collect_note` + `confirm_note` in email wording) loaded onto her account by `apply_owner_offers`
    via the new generic **`_owner_page(extras, template, keep_keys, push_keys)`** (adds until the date passes; a higher `rev` pushes menu/closing onto
    her copy keeping slots, pay, capacity, pause, notes, private key, updates log). **`_now()`** is the one clock (tests patch it). **`item_price(item,
    now)`**: sale price until `sale.until`, used by `price_box(offer, box, now)`; `build_order` prices the whole order at one moment; `public_copy` adds
    **`price_now`** to items on sale (the server's clock decides, the site shows it). Emails: `confirm_note` replaces the WhatsApp line when a page has
    one (Clean Dream unchanged, verified), delivery label/notes come from the page, the collect note is skipped for delivery orders, and
    **`_slot_now`** reads the collection point from the page as it is NOW, so a time slot set after ordering reaches the receipt and updates. Chef side:
    `_page` returns `slots` (all), `price_now`/`sale` per item and the last `updates`; `PUT /preorders/offers/{slug}` takes **`slots: [{id, place,
    time}]`** (by id; the single place/time fields still edit slot 1); new **`POST /preorders/offers/{slug}/email` {subject, message, include_waiting,
    preview}** = "Email everyone": one email per customer address (paid + bank-pending unless include_waiting false), each with their own collection
    point (now) + reference, sent one after another off the request (0.6s apart for Resend), a copy to the owner, logged in the offer's `updates`
    (last 10); 503 when email isn't configured, 422 empty/no customers, staff 403.
  - **Command UI (`Preorders.jsx`):** a page with 2+ slots shows each collection point's Place + Time slot (`[data-f-slot]`); card header says
    "Seasonal · date"; items line shows "£219 (Black Friday flash sale, then £250)"; **"Email everyone"** (`EmailEveryone` in a `PreviewModal`: subject,
    message, include-waiting tick, "Check who it goes to" shows recipients + the first email, then "Send to N customers"); "Updates sent" log line.
    FAQs (rule #3): Support "How do I tell everyone who ordered…" + "Can an order page run a sale price…", public `/faq` pre-orders answer extended.
  - **Site:** `site/src/pages/Christmas.jsx` at **`/christmas`** (+ `/christmas/confirmed` = `PopUpConfirmed`, `/xmas` and `/christmas-trays` redirect),
    `CHRISTMAS` in content (mirror of the offer + copy). Her flyer's palette (cream #F8ECD7, green #1B390B, maroon #5A1D20, ink #17100B, tan #B79F7C,
    faint dot pattern) in Anton + Jost: hero lockup set with **`FitLine`** (each line fitted to its column; the hero grid is `grid-cols-1` +
    `min-w-0` or the phone column widens to the text), £219 with £250 struck + sale chip, closing line, flyer (`/flyers/christmas/menu.webp` +
    `-600`, tap = lightbox); tan menu panel with maroon rules; 4 how-steps; order form: sets stepper (1 to 5, `maxSets`), collection point radios +
    special delivery (address required), name/phone/email/allergies/notes, honeypot; summary + "Pay £x by bank transfer" (disabled until the form is
    complete) → bank details + copy → "I’ve paid, place my order" → `/bank` → thank-you with reference. Each set is a box named "First · set n of N".
    Card path + `?preview=1` + closed/paused/sold-out/finished states as PopUp; WhatsApp handoff when Command can't be reached. `londonNow()` and
    **`priceNow(item)`** moved into content (shared). The header is solid ink on `/christmas` (`LIGHT_HERO` in `App.jsx`, the cream hero would hide
    the ivory nav). What's Up: Christmas is a featured `NOW` item (flyer, "Pre-order now", chips switch from the £219 line to £250 after the sale,
    `until: 2026-12-24`); nav sub-links "Pre-order Christmas trays" (`until 2026-12-17`) + "Past events"; phone menu button until 17 Dec; the live bar
    picks it up. **Past events** = `PAST_EVENTS` in content → `PastEvents` on What's Up (`#past-events`): flyer + details + "See it in our portfolio"
    → `/portfolio#work-<slug of work>`. **Portfolio:** Soulfood Friday 2.0 is the first entry (Pop-ups & Events · Brand-led Pop-up · 20 November 2026)
    with **`video`** → `Film` (poster still, play button, `preload="none"`, native controls once played) and **`photos`** (3 stills under the body).
    Her 107 MB .mov → `site/public/video/soulfood-friday-2.mp4` (720×1280 H.264 CRF 28 veryfast, AAC 112k, faststart, 8.6 MB; Pages limit 25 MiB);
    stills/poster/logo from the video in `site/public/photos/soulfood/`. Terms gain "Christmas tray pre-orders" (refund before close, none after:
    mirrors her pop-up terms, flagged to her); privacy notice covers any order + emailed updates.
  - **Verified:** `scratchpad/test_christmas.py` **59/59** (boot load + idempotent, sale switch at 6 Dec 00:00 London, public price_now, orders priced
    £219/£438/£250, slots/delivery/validation, preview saves nothing, every tray in the summary, slot times saved + public + in the receipt, booking on
    24 Dec, delivery wording, email everyone preview/paid-only/send/owner copy/log, close at 9am 17 Dec, finished 25 Dec, rev bump keeps her
    settings, Clean Dream still £8 + WhatsApp wording). Playwright `e2e/verify_xmas.py` **74/74** desktop 1440 + phone 390 + Command, zero page errors:
    page + Anton + price/sale/closing, real bank orders landing in Command (collection + delivery), preview, offline fixed-clock £250 + closed,
    What's Up featured + past events → portfolio entry in view, film poster/play/controls, stills, no em dashes, live bar, nav, Command slot times
    saved + public, Email everyone peek + send + log, Mark paid. Harness: Command e2e via `e2e/app_e2e.py` (email captured to mail.jsonl, so Email
    everyone doesn't 503); a fresh DB gives the admin an enquiry token only on the SECOND boot; the order endpoint allows 8 orders per IP per 10 min
    (clear `ratelimit._hits` between test sections); nav dropdown text needs `text_content()` (it's visibility-hidden until hover).
  - **For Ellice:** after the deploy the page is on her Pre-orders as "Christmas with The Creatiste Catering". Set the time slots there when decided
    (each collection point has its own), then "Email everyone". Mark paid = accept (sends the confirmation). Optional: "Most boxes to take" caps sets.
  - **Same-day tweaks (her "All good" list):** the What's Up Christmas description ends at "Five trays, each feeding 10 to 15 people." (no tray
    list); the Soulfood film cover is HER seasoning shot (`photos/soulfood/cover.webp`, 900px) and the three video stills are replaced by her
    two photos (`plate.webp`, `plating.webp`; the photo row is 2 columns when there are 2); the film's play circle sits at `video.playY` (76%)
    so it doesn't hide the seasoning falling onto the plate (`Film` in Portfolio.jsx, default 50%); **"East Croydon" now reads "London"
    everywhere on the site** (What's Up, past events, /soulfood, portfolio). Command's own Soulfood record (`SOULFOOD_OFFER`, her saved page)
    still says East Croydon: internal only, the page is finished and `apply_owner_offers` no longer touches it. Playwright 34/34.


### DEPLOYING THE CATERING SITE (Cloudflare Pages — Ellice does this once; ~10 minutes)
1. Cloudflare dashboard (the **jill+quinton** account) → Workers & Pages → Create → Pages → **Connect to Git** → repo
   `ellicenweje1-ux/creatistecommand`, production branch **`main`**.
2. Build settings: framework **None**; **build command** `cd site && npm ci && npm run build`; **build output directory** `site/dist`;
   root directory `/` (leave). Environment variables (Production): **`VITE_API_BASE`** = `https://creatistecommand.onrender.com`,
   **`VITE_ENQUIRY_TOKEN`** = her enquiry token (Command → Settings → App & integrations → the last part of the public enquiry link, or
   shown on the Pre-orders page), `NODE_VERSION` = `20`.
3. Deploy, then **Custom domains → add `thecreatistecatering.com`** (+ `www`): Cloudflare adds the CNAME itself (it's the same account).
   Enquiries land in her Pipeline, reviews under Reviews, Clean Dream orders arrive on WhatsApp.
4. Every later merge to `main` redeploys the site automatically (Render redeploys Command from the same push).
   NB a SPA fallback is built in on Pages (`/enquire` reloads work); no `VITE_ROUTER=hash` needed there.

## Latest session (2026-07-13, twenty-seventh wave — worked-example cards on every module, from the aunt-trial feedback)
- Branch `claude/claude-md-status-rollout-bjd18z` — **merge to `main` to deploy.** Context from Ellice's first
  real onboarding trial (her aunt, comped account): Jitsi was hard for the client (she manually made a Zoom),
  and the walkthrough forced bouncing between modules (Bookings → back to Clients to show the link). Her ask
  this wave: **a simulated example at the top of every chef-facing module** — realistic but generic aliases
  (Jane Doe, 07700 900123 — the Ofcom drama range, example.com emails) — as a reference for how to fill each
  page, dismissible per page once confident. **Phone notifications are now ON** (Ellice set the VAPID vars —
  update the rollout-readiness list accordingly).
- **Built: `frontend/src/examples.jsx`** — an `EXAMPLES` registry (18 modules) + default-export `ExampleCard`
  (`<ExampleCard k="bookings" />`). The card = dashed-copper "EXAMPLE" section under the PageHeader: a mock
  entry styled like a real row, 2–3 usage tips, "nothing here is saved in your account" note, **Got it —
  remove** (per page), **Hide all examples**, and an X. **Purely visual — no DB rows are created**, so
  dashboards/exports/finance totals are never polluted (deliberate design choice over seeding demo rows).
- **Persistence: new additive `users.examples_hidden` JSON column** (list of dismissed page keys; `"all"` =
  everything) — in the `User` model AND `ensure_columns` (single-key entry, no dup-key trap), whitelisted in
  `PUT /auth/me` (fresh-list assign, blanks dropped, 30-char/60-key caps; non-list payloads ignored). Survives
  devices/reinstalls. NB migrated rows read NULL → frontend always `user.examples_hidden || []`.
- **Wired into all 18 module pages** (Dashboard, Bookings, Clients, Tastings, Tasks, Routes, Team(owner view),
  Menus, Recipes, Allergens, Inventory, Shopping, Orders, Suppliers, Packing, Finance, Designs, Ideas) right
  after each `PageHeader` (Dashboard: after the greeting). **Settings → Appearance** gains a **"Worked
  examples"** card — "Show the examples again" clears the list (button disabled-labelled when nothing hidden).
- **FAQ kept current (rule #3):** Support FAQ "What are the 'Example' cards at the top of each page?" (dismiss/
  hide-all/restore path). Public FAQ untouched (in-app operational, per precedent).
- **Verified:** backend TestClient **13/13** (round-trip, hide-all, restore-clears, sanitisation, non-list
  ignored, unrelated saves don't touch it, **existing-table migration drill** — drop column → `ensure_columns`
  → NULL-safe read + write, idempotent re-run). Playwright (system chromium, demo Elite chef) **26/26** — card
  on all 18 pages, per-page dismiss survives reload, others untouched, hide-all, Settings restore round-trip,
  **zero uncaught JS errors**. `npm run build` clean (**87 modules** — examples.jsx added). Temp scripts in the
  scratchpad only.
- **Advice given in-chat (not built, candidates for next wave):** (a) **Zoom instead of Jitsi** — quickest fix
  is setting `MEETING_URL` to her personal Zoom room (zero code, kills the Jitsi pain; Zoom's built-in Request
  remote control gives the "Apple support" experience on desktop — **iOS can only be screen-VIEWED, never
  controlled, by anyone**); full fix = the dormant `ZOOM_*` creds (auto-meetings + recording→transcript→Mise
  summary). (b) **Flow suggestions:** add "+ New client" inline in the New Booking form (the exact backtrack
  she hit — client dropdown is pick-only today), a "New booking" button on each client card, demo-script =
  walk one booking's tabs not the sidebar, and a "Your first event" guided checklist as the bigger follow-up.
  Recommended NOT merging modules — the gap is missing links, not overlap.
- **No version bump** (standing rule — awaiting Ellice's word + her biblical reference).

### Follow-on (same 27th-wave session — rollout begins: founders invite page links to the main site)
Ellice started the **founders rollout** (contacting hand-picked caterers via Instagram DM, email fallback —
outreach copy written in-chat). Her ask: the founders invite page should link to the main site "to read all
the info and watch the video". Added to `pages/Founders.jsx` (offer state, under the hero tagline): a bordered
ghost-style link — play icon + "New here? Read all about the platform & watch the 1-minute intro" → `/` (a
plain `<a>`, full reload; the landing hero carries its own "Watch the intro" button so no fragile `#film` hash
scroll). Verified (Playwright, real invite code from the seeded DB): renders, href `/`, click lands on the
landing with the intro button, zero JS errors. Build clean. **Merged to `main`** (she's mid-rollout — the
button is for the links she's sending now).

### Follow-on (same 27th-wave session — Zoom is now the onboarding call room: `MEETING_URL` SET & VERIFIED)
Ellice set **`MEETING_URL`** on Render to her **personal Zoom room** (PMI link with embedded `?pwd=`) and
**verified it live**: test sign-up → booked a slot → "Join the video call" opened her Zoom room. So the
Jitsi pain from the aunt trial is gone — every onboarding/check-in call booked from now on uses her Zoom room
(sessions booked BEFORE the change keep their stored Jitsi link). Her Zoom **Remote control** setting was to be
enabled (zoom.us → Settings → In Meeting Basic) for the request-control support experience — desktop only;
iOS can only be viewed, never controlled. ⚠️ **Her Zoom is the FREE tier → all meetings cap at 40 min**
(sessions are billed as 45) — keep calls brisk / rejoin, or upgrade to Zoom Pro (~£12/mo), which is also the
prerequisite for the dormant `ZOOM_*` auto-record→transcript→Mise pipeline (still unset). No code changed.

### Follow-on (same 27th-wave session — client CSV import + configurable tax label, from a Dutch prospect's questions)
A prospective founder (Daavis Cuisine, Netherlands) sent 12 questions (reply written in-chat); the two honest
gaps became builds on Ellice's "lets just make those builds now": **(a) client CSV import**, **(b) rename the
invoice/quote tax line** (Tax → VAT/BTW/TVA…). Both verified + **merged to `main`** (she's mid-outreach).
- **Import (frontend-only, `Clients.jsx`):** an **Import** button (header + empty state) → `ImportClientsModal`:
  upload a `.csv` → tiny in-file `parseCsv` (quoted fields, `""` escapes, CRLF, **auto-detects `,` vs `;`** —
  European/Dutch Excel exports use `;`) → headers auto-map via `IMPORT_FIELDS` (EN + NL names: naam/telefoon/
  bedrijf/opmerkingen…; **Name required**, else friendly error) → preview (count, matched columns, first 8) →
  sequential `POST /clients` with **dedupe** (existing name OR email, case-insensitive; the set grows during the
  run so an in-file dupe also skips) → progress + summary toast. Re-running an import is safe (all skipped).
- **Tax label (additive `users.invoice_tax_label`, VARCHAR(20)):** model + `ensure_columns` + `PUT /auth/me`
  (capped 20). **Settings → Invoices → Invoice defaults** gains a "Tax label" input (datalist: VAT/BTW/TVA/
  MwSt/GST/Sales tax; blank = "Tax"). Public invoice + quote endpoints return `business.tax_label`;
  `PublicInvoice`/`PublicQuote` render it (`BTW (21%)`), and both editors' "Tax rate %" field label reads it.
- FAQ (rule #3): new "Can I import my existing clients?" + tax-label line in the invoice-branding FAQ.
- **Verified:** backend TestClient **5/5** (save/round-trip, public invoice + quote carry it, blank→"Tax";
  bootstrap on the existing scratch DB = the migration drill). Playwright **10/10** — comma CSV with quoted
  fields ("Jansen, Maria"; escaped `""` kept), 3 created, re-import skips all, **semicolon+Dutch-header file
  parsed** (1 new + 1 dupe), Settings field, public doc shows "BTW (21%)", zero JS errors. Build clean (87 modules).

### Follow-on (same 27th-wave session — shop reselect fix: datalists can't reselect; new `ComboInput`)
Ellice (live use): with a shop name already in a shopping-list Shop box, the dropdown arrow wouldn't offer the
other shops. Root cause: native `<datalist>` filters its options by the current text — a full value matches
only itself, so "reselect" is impossible without clearing the box first (worse on mobile). **Fix: new
`ComboInput` in `ui.jsx`** — free-text input + a chevron button that opens a real dropdown of ALL options
(synthetic `{target:{value}}` onChange = drop-in for `Input`; outside-click close; current value highlighted).
Swapped in for BOTH Shop fields in `Shopping.jsx` (add-item row + Edit-item modal, datalists removed;
"Anywhere" now an explicit option). Verified Playwright **7/7** (filled box → arrow lists all + Anywhere,
pick swaps value, item groups under the picked shop, edit-modal same, zero JS errors). Build clean.
**LESSON: don't use `<input list=…>`/datalist where reselecting matters — use `ComboInput`.** (Other datalists
remain: menus type, event type, units, tax label — fine for type-ahead, but candidates if the same complaint lands.)

### Follow-on (same 27th-wave session — "Save draft" on the invoice & quote editors)
Ellice: "for invoices or similar forms add save draft button." Built on the same branch (**merge to `main` to
deploy**). Scope = the two document editors (`InvoiceEditorModal` in `Finance.jsx`, `QuoteEditor` in
`Quotes.jsx`) — the long forms built up over sittings; the small quick forms (expenses/bookings/etc.) don't
carry a draft concept. Frontend only.
- **"Save draft" button** in both editors' footers: persists the document exactly as it stands and **keeps the
  modal open** (toast "Draft saved — pick it up any time…"), so a half-built invoice survives an interruption
  without losing your place. On an invoice whose status isn't draft the label reads **"Save & continue"** (it
  never force-reverts a paid/sent status). Quotes' button is always "Save draft" (status isn't edited there).
- **Mechanics: new `savedId` + `savedMidEdit` state** (reset on modal open). Every `persist()` records the id
  → the first save POSTs, **every later save PATCHes the same record**. This also **fixed a latent dupe bug**:
  Preview/Send on a NEW invoice persisted it, but "Create invoice" then POSTed AGAIN → two invoices. Now the
  editor remembers the created id (title flips to "Edit <number>", Delete/Duplicate appear, submit label flips
  to "Save"). **Closing after any mid-edit save calls `onSaved()` instead of `onClose()`** so the parent list
  refreshes (all parents' `onSaved` closes + reloads; plain cancel with nothing saved is unchanged).
- FAQ (rule #3): extended the duplicate/reorder/breaks invoice FAQ with the Save-draft line (covers quotes too).
- **Verified:** Playwright (demo Elite chef) **14/14** — modal stays open + title flips + ONE invoice created,
  second save PATCHes (no dupe) with both lines + status draft, Delete appears, close→list shows the draft,
  **preview-then-save creates ONE invoice (dupe regression)**, quote editor same flow, zero JS errors. Build
  clean (87 modules). NB two test-harness false-fails on the way: Finance defaults to the **Overview tab** (the
  invoice rows aren't on screen until the Invoices tab is clicked), and `get_by_text("Invoices")` matches the
  save-draft TOAST text — click the tab via `locator("button", has_text=...)`.

## Previous session (2026-07-08, twenty-sixth wave — final pre-rollout scan: 5 flow-gap fixes + icon pipeline readied)
- Branch `claude/creative-platform-scan-03hsi4` — **merge to `main` to deploy.** Ellice asked for a final
  platform scan for flow gaps before the **initial rollout**, plus the logo submark updated to her actual icon.
- **Scan method:** `npm run build` clean (86 modules); migration dict audited (no dup-key trap); Playwright
  full-page sweep — **all 47 page loads (38 routes + 8 booking-detail tabs + login) with ZERO uncaught JS
  errors** (only the known Google-Fonts sandbox noise, confirmed via requestfailed URLs); static review of all
  shared-widget seams (PriceBookSearch/MenuItemsMenu/ChargesMenu/BookingPicker/SortableList wiring consistent).
- **5 gaps found & fixed (frontend only, no schema/env changes), all Playwright-verified (13/13 + FAQ render check):**
  1. **Standalone Orders page couldn't link an order to a booking** — `OrderFormModal` now has the same
     `BookingPicker` as New List/Route/Packing (hidden when opened from a booking's Orders tab).
  2. **Invoice editor didn't refresh "Add a menu item" when the linked booking changed mid-edit** (quote editor
     did) — now refetches on `form.booking_id` change.
  3. **Sized dishes duplicated into the booking menu on invoice save** — picker entries carried "Name (32oz)" as
     the sync name, so the course+name match failed and size-suffixed copies were added. `dishEntries` now
     carries the BASE dish name; `syncMenuToBooking` also grows its `have` set while filtering so 32oz+58oz
     lines add the dish once. (Matters for Ellice's meal-prep containers.)
  4. **Solo chefs saw a dead price-book search box** on Shopping/Inventory (all-plan pages) — the suppliers
     router is `min_plan=2` so `/suppliers/prices/search` 403s on Solo and the widget swallowed it.
     `PriceBookSearch` now returns null below `plan_level` 2.
  5. **Stale FAQ (rule #3):** numbering FAQ said Settings → Business; it moved to **Settings → Invoices** in the
     24th wave. Also added the order↔booking link line to the orders/inventory FAQ.
- **Icon submark — ✅ DONE (her actual icon is now the brand mark everywhere).** Ellice attached her real
  icon in chat (gold flame + ivory leaf on black — the refined version of the flame concept). The attachment
  arrives as an inline image only (no bytes on disk), so it was **recreated as a vector trace** — iterated in
  Playwright against her original until matching — and committed as **`brand/submark.svg`** (the source of
  truth, brand gold `#BFA987` + ivory `#FFFBF5`, viewBox `316 10 414 888` crops to the mark). It now drives:
  (a) **all PWA icons + apple-touch** via `scripts/make_icons.py` (which prefers `brand/submark.(svg|png|webp|jpg)`
  and falls back to the old drawn flame byte-identically — data:-URI embed, NB file:// subresources are blocked
  from set_content pages); (b) a real **`/icons/favicon-64.png`** replacing the inline data-URI SVG favicon in
  `frontend/index.html`; (c) the **in-app `Flame` component** in `ui.jsx` (sidebar Brand lockup + intro film) —
  same paths, 1000-space with the cropping viewBox; (d) the **social card** (`make_og.py` + regenerated
  `og-image.png`). The small stroke-style `flame` glyph in the `Icon` PATHS set was left as generic decoration.
  If the mark ever changes: update `brand/submark.svg`, re-run both scripts, and mirror the paths in `ui.jsx`
  (documented in `brand/README.md`). Verified: favicon 200s, sidebar lockup renders her mark, zero JS errors.
- **Rollout readiness (unchanged known items, not blockers):** ~~VAPID keys unset~~ **→ SET (27th wave,
  Ellice): phone notifications are LIVE**; Zoom recording dormant until `ZOOM_*` set; weekly
  backup still emails (cloud-storage destination is the planned upgrade); OG/canonical URLs point at
  `creatistecommand.onrender.com` (update on a custom domain); solicitor review of Terms/Privacy still advised.
- **No version bump** (standing rule — awaiting Ellice's word + her biblical reference).
- **Everything above was MERGED to `main` on Ellice's word (deployed).** Follow-on amend on the same branch:

### Follow-on (same 26th-wave session — invoice-first: pull the booking menu in FROM an invoice)
Ellice: "as I usually do invoices initially for my clients, I need the menu under client booking to be pulled
in from invoice option." The existing invoice→menu sync only catches picker/`Course | Name` lines on SAVE —
her free-typed, made-first invoices never fed the menu. Built + verified on the branch (**merge to `main` to deploy**):
- **`BookingDetail.jsx MenuBuilder`**: a **"Pull the menu in from an invoice…"** dropdown (gated `canInvoice`,
  shown under the saved-menu picker) — this event's invoices listed first (marked "· this event"), then the
  rest newest-first, each labelled number + total. Picking one turns its lines into dish rows: **section
  headings skipped**, **charge lines skipped** (matched against the chef's saved `service_charges` labels +
  `CHARGE_PRESETS`, both raw and `chargeToLine` description forms), `Course | Name` lines keep their course,
  plain lines become uncoursed dishes at their unit price, already-present dishes (course+name) aren't re-added.
  Rows land **unsaved (dirty)** so she reviews/tweaks before "Save menu"; re-pull → friendly "nothing new" toast.
- FAQ (rule #3): extended the invoice-branding FAQ's sync line with the reverse direction.
- **Verified:** Playwright **10/10** (dropdown + this-event marker, 2 dishes pulled with course/price, DAY-1
  section + Service-charge line excluded, saved menu exact, re-pull no-op, zero JS errors). Build clean (86 modules).
- **⚠️ Live feedback fix (same session, merged):** Ellice tested on live — "not pulling in the full complete
  menu breakdown." Her real invoices are **multi-day** (DAY 1/DAY 2 headings) with the **same dish repeated per
  day** and **qty>1 lines**; the first cut deduped repeats, dropped headings, and lost quantities. Reworked:
  **section headings become each dish's `notes`**, **qty folds into the price** (line total, `serves` shows
  `×N`), **repeated typed dishes under different sections stay separate rows** (dedupe key is now
  section|course|name; picker/size lines still collapse to one base dish). Verified 9/9 with a DAY 1/DAY 2 +
  qty-2 + charge invoice: 4 dishes, £64/×2, notes carry days, menu total = food subtotal, re-pull no-op.
  NB rows saved from the FIRST buggy pull carry no day note, so a re-pull re-adds day-tagged copies — delete
  the old rows then re-pull.

## Previous session (2026-07-06, twenty-fifth wave — price book pulls into Online orders + Inventory, shared search extracted)
- Branch `claude/price-book-search-okmf6i` — **merge to `main` to deploy.** Ellice's ask: "for Online orders
  and Inventory list, allow items to be easily searched and pulled in from price book." **Frontend only —
  no backend/schema/env changes** (reuses `GET /suppliers/prices/search`). `npm run build` clean (**86 modules**).
- **New shared `frontend/src/pricebook.jsx`** — `PriceBookSearch` (the debounced type→dropdown→Enter-or-click
  search used everywhere) + `priceQtyUnit(r)` (pack-size text, "2 l"). This was about to be the 3rd and 4th
  copy of the same widget, so **Shopping (`ListEditor`) and Finance (`ExpenseFormModal`) were refactored onto
  it too** — identical markup/behaviour, local q/results state and Finance's local `priceQtyUnit` removed.
- **Online orders (`Orders.jsx OrderFormModal`):** a price-book search above "What's in it" — each pick
  **joins the item summary** ("Zanzibar cream (2 l)", comma-separated), **adds its price to the Cost**
  (rounded 2dp) and **fills Supplier from the price book if empty** (never overwrites a typed one). Also
  benefits the booking Orders tab (same modal via BookingDetail).
- **Inventory (`Inventory.jsx ItemModal`):** a "Pull in from your price book" search at the top of the
  add/edit form — fills item name, quantity, unit, supplier, and **cost per unit = pack price ÷ pack
  quantity** (e.g. 2 l @ £3.50 → £1.75/l — inventory's stock value is qty × cost_per_unit, so dividing is
  the correct semantics; falls back to the raw price when the pack has no quantity). All fields stay
  editable before saving.
- **FAQ kept current (rule #3):** new Support FAQ "Can I pull price-book items into online orders and my
  inventory?". (In-app operational flow — public pre-sign-up FAQ untouched, per prior-wave precedent.)
- **Verified:** Playwright (system chromium, demo Elite chef) **20/20** — orders: search box, result row
  (pack + supplier + price), pick fills summary/cost/supplier, Enter adds top match + appends + sums, typed
  supplier not overwritten, saved order row; inventory: fills name/qty/unit/supplier + per-unit division
  (£1.75), saved stock row; **regressions on the refactored shared component** — shopping list add (qty +
  price + supplier-as-shop group) and expense item line + auto-summed amount both still work; zero uncaught
  JS / app-origin console errors. NB `fmtMoney(3.5)` renders "£3.5" (min 0 fraction digits) — that's the
  app-wide house format, not a bug (a test first asserted "£3.50" and was wrong).
- **No version bump** (standing rule — awaiting Ellice's word + her biblical reference).

## Previous session (2026-07-01, twenty-fourth wave — invoice payment details + customisable footer line)
- Branch `claude/busy-cerf-3k7klg` — **merge to `main` to deploy.** Ellice's ask: (a) a fill-in **payment
  details** option that shows on invoices, and (b) a **customisable footer/thank-you line** on invoices.
  Both are **business-level defaults** (set once, apply to every invoice) — the natural fit alongside the
  existing `invoice_accent` branding, not per-invoice. **Backend: 2 additive `users` columns** via
  `ensure_columns`; no new env/deps. `npm run build` clean (**85 modules**).
- **Backend:** new `users.invoice_payment_details` (Text — bank/how-to-pay) + `users.invoice_footer`
  (VARCHAR(300) — the closing line). Added to the `User` model **and** `ensure_columns` (the model-class
  gotcha: `to_dict`/whitelist is built from `__table__.columns`, so a DB-only column silently wouldn't
  serialize). Whitelisted in `PUT /auth/me` (payment capped 1000, footer 300). The public invoice endpoint
  (`routers/public.py view_invoice`) now returns `business.payment_details` + `business.footer` from the owner.
- **Frontend:** **Settings → Business** gains a **"Payment details & invoice footer"** card (right after
  Invoice branding) — a payment-details `Textarea` + a footer/thank-you `Input`, saved with the business
  profile. **`PublicInvoice.jsx`** renders a bordered **"Payment details"** box (accent left-border,
  `whitespace-pre-line` so multi-line bank details keep their breaks) after the totals, and the footer line
  now reads `business.footer || 'Thank you for your business.'` (blank = the original default). FAQ kept
  current (rule #3): new Support FAQ "Can I show my bank details and a thank-you message on invoices?".
- **Verified:** backend FastAPI TestClient **13/13** (both fields save on `PUT /me` + round-trip on `GET /me`;
  footer capped at 300; public invoice returns both; fresh owner → empty strings so the frontend falls back).
  Playwright (system chromium, demo Elite chef) **11/11** — the Settings card renders + saves + persists across
  reload; the public invoice shows the payment box (bank line + multi-line sort code preserved) and the custom
  footer replacing the default; **zero uncaught JS / app-origin console errors** (only the known blocked-font
  network noise). Screenshots of the public invoice + Settings card confirmed the look. Temp scripts live in
  the scratchpad — nothing left in the tree.
- **No version bump** (standing rule — awaiting Ellice's word + her biblical reference).

### Follow-on (same 24th-wave session — invoice amendments batch, from live use)
Ellice's next batch of invoice pointers, all built + verified on branch `claude/busy-cerf-3k7klg` (**merge to `main`
to deploy**). `npm run build` clean (**85 modules**). **Backend: 8 additive `users` cols + 2 additive `invoices` cols**
via `ensure_columns` + one new endpoint; no new env/deps.
- **Invoice set-up is now its OWN Settings tab** (`/app/settings/invoices`, `SettingsInvoices`, `doc` icon, owner-only) —
  moved every invoice card out of Settings → Business (branding, numbering, service charges, invoice-app) and added the
  new payment/deposit/notes cards here. `SettingsBusiness` trimmed to logo/description/services/contact/socials/gallery/
  feature (its invoice fields + the seqs effect removed).
- **Structured bank presets, not a freeform box** — new `users.bank_account_name/bank_name/bank_sort_code/
  bank_account_number` + an **alternative "pay online" link** (`invoice_payment_link` + `invoice_payment_link_label`, for
  a Stripe/PayPal/SumUp/Monzo link). On the doc they render as a **single payment BAR** (inline `· `-separated, accent
  border) — replacing the earlier stacked "Payment details" box. Legacy `invoice_payment_details` kept as optional
  small-print "anything else". (Full payment-processor integration stays the Stripe-Connect roadmap item; a link is the
  now-solution.)
- **Deposit / pay-in-full** — new per-invoice `invoices.deposit_type` (''=pay in full | 'percent' | 'amount') +
  `deposit_value`; editor "Payment terms" select shows live Deposit·Balance; the doc shows **Deposit due + Balance due**
  under Total. A **default deposit %** (`users.invoice_deposit_percent`) + **default notes** (`users.invoice_notes_default`)
  seed every new invoice from Settings → Invoices.
- **Editor amendments (`Finance.jsx` `InvoiceEditorModal`):** **Duplicate invoice** (footer button → `POST
  /invoices/{id}/duplicate`, fresh draft/number, copies items+deposit, clears sent/paid) · **Duplicate line** (copy icon
  per row) · **Add break** — a section/heading row with no qty/price (stored as `{section:true}` in the items JSON; the
  screenshot's "DAY 1"/"DAY 2" grouping on one invoice) · **notes** bumped to a multi-line box (render `whitespace-pre-line`
  so lines stay separate, not bunched).
- **Confirm-before-send** (replaces the earlier "revoke" idea): "Send to client" now opens a **Preview & send** modal with
  a real `<iframe>` of the invoice + the recipient email + a deliberate **Confirm & send**. Nothing emails on the first click.
- **Menu-item separator** — `menulines.jsx itemLabel` now joins course|item with ` | ` (was ` — `): "Rice | Jollof Rice".
- **Public doc (`PublicInvoice.jsx`):** section rows render as spanning accent headers (skipped from the subtotal); payment
  bar; deposit/balance rows; notes `whitespace-pre-line`. Endpoint returns `business.bank/{payment_link,label}` +
  invoice `deposit_type/value`.
- **Verified:** backend TestClient **19/19** (structured payment + defaults save/round-trip, deposit clamp 0–100, section
  item persists, public returns bank/link/footer + deposit, duplicate = fresh draft copying section+deposit). Playwright
  (system chromium, demo Elite) **23/23** — Invoices tab renders+saves+persists, Business no longer shows the invoice
  cards, pipe separator in the dropdown, add-break/add-line/duplicate-line, deposit Deposit·Balance box (50% of £200 = £100),
  Duplicate button, **Send→Preview modal with the invoice iframe + recipient email**, and the public doc (DAY 1/DAY 2
  headers, payment bar with account no, deposit due + balance due, multi-line notes, pipe). Zero uncaught JS / app console
  errors (only the known blocked-font noise). Screenshot of the finished invoice confirmed the look. FAQ (rule #3) updated:
  reworded "Can I brand my invoices?" (→ Settings → Invoices), added deposit/bank/payment-link + duplicate/break/preview Q&As.
- **No version bump** (standing rule).
- **⚠️ HOTFIX (post-merge, same session) — Finance page 500 on live after deploy.** The `ensure_columns` `wanted`
  dict had **two `"invoices"` keys** (my `deposit_type`/`deposit_value` entry + the existing `file_url/file_name/
  public_token` entry) — in a Python dict literal the **last key wins**, so the deposit-columns migration was silently
  dropped. On a **fresh DB it was invisible** (`create_all` builds the table complete from the model), so all local
  tests passed; on the **live DB** the invoices table predated the columns → every invoices query threw `no such column:
  invoices.deposit_type` → `/finance/summary` + `/invoices` 500 (two "Something went wrong" toasts + stuck spinner;
  Settings fine). Fix: merged both into ONE `"invoices"` entry (+ a comment warning against a duplicate key). **Verified
  the exact live path:** built an old-schema DB (dropped the two columns), confirmed the model query raises the same
  500, ran `bootstrap()`, then `/finance/summary` + `/invoices` + `/expenses` all 200 and existing invoices default to
  `deposit_type=''` (pay in full); migration idempotent on re-run. **LESSON: additive-migration tests must exercise an
  EXISTING table missing the new column (drop-column then `ensure_columns`), not just a fresh `create_all` DB — and never
  duplicate a table key in `wanted`.**
- **Drag-to-reorder invoice line items (follow-on ask):** wired reorder into the `InvoiceEditorModal` line items — a
  grip per row, reorders the flat `items` array (sections + normal lines alike). Loaded items get an `id` backfilled
  (`it.id || uid()`) so drag keys stay stable. Frontend-only. FAQ (rule #3) updated with the reorder note.
  - **⚠️ Ellice found the first cut (shared `DragList`) janky in the modal — "not smooth / doesn't stay put".** `DragList`
    reflows the whole list as you cross midpoints and the grabbed row never follows the cursor; fine for the compact
    single-line Shopping/Packing lists, poor for the tall input rows in a scrollable modal. **Fix: a NEW
    `sortable.jsx SortableList`** (kept `DragList` untouched so Shopping/Packing are unaffected) — the grabbed row **lifts
    and follows the pointer** (translateY), the other rows stay put, and it commits **one clean reorder on drop** (so it
    always stays where you let go), plus **edge auto-scroll** (rAF) for long lists. Finance now imports `SortableList`
    (not `DragList`). Verified 8/8 (Playwright real pointer-drag: row carries a translateY lift mid-drag, drops [CCC,AAA,BBB],
    transform clears after drop = no stuck offset, order persists via API, zero JS errors). She **prefers drag over up/down
    arrows** (offered; declined). **LESSON: the reflow-style `DragList` feels bad for tall rows in a modal — use
    `SortableList` (pointer-follow + drop-commit) there.**

### Follow-on (same 24th-wave session — invoice↔booking sync, price book, expenses, menu sizes)
Ellice's next amendments batch, all built + verified on branch `claude/busy-cerf-3k7klg` (**merge to `main` to deploy**).
`npm run build` clean (**85 modules**). **Backend: 1 additive `supplier_prices` col + 1 additive `expenses` col** via
`ensure_columns` (single-key entries — no dup-key trap); menu sizes are JSON so no schema change. Verified TestClient
**11/11** + Playwright (demo Elite) **13/13**, zero JS/console errors. **Migration re-tested on EXISTING tables**
(drop-column → `ensure_columns` → query 200, per the earlier lesson).
- **Invoice → booking menu sync:** on invoice **save**, its menu-derived lines are merged into the linked booking's
  **Menu** tab (non-destructive — adds dishes not already there by course+name; skips section breaks + charges; a line
  counts as a menu item if it came from the picker or is typed `Course | Name`). Added a **Booking picker** to the
  invoice editor (`Finance.jsx`, shown when not already opened from a booking) so Finance-made invoices can link too;
  `MenuItemsMenu`/`fetchMenuItems` now carry `course`/`name` on each line for the match. `syncMenuToBooking` runs inside
  `persist()` (awaited, best-effort). Avoids entering the menu twice.
- **Price book (`Suppliers.jsx` + `SupplierPrice.quantity`):** split the amount into **quantity + unit** (unit is a
  datalist: g/kg/ml/l/pc/pk/ea/oz…), and a **Duplicate item** copy icon per row. Search results + rows show "2 l".
- **Expenses (`ExpenseFormModal` + `Expense.items` JSON):** a **booking picker** that titles the expense; a **price-book
  search box** (type → Enter adds the top match as an item line); **Add item / Add break** (section rows to group stores);
  **amount auto-sums** from the items (leave items empty to just type a figure — back-compatible). Existing expenses have
  `items=None` → the UI reads `items || []`.
- **Menu multiple serving sizes (`dishrows.jsx` + `menulines.jsx`):** each dish can **"Offer multiple sizes"** —
  `sizes:[{id,label,price}]` in the courses/menu JSON (no backend change). A sized dish expands into **one invoice-picker
  entry per size** ("Course | Name (32oz) — £9"). For Ellice's meal-prep containers (32oz / 58oz).
- FAQ (rule #3) updated: price-book pack size + duplicate, "build an expense from my price book", "menu dish in more than
  one size", and the invoice→booking sync line.
- **No version bump** (standing rule).

### Follow-on (same 24th-wave session — build-invoice-from-menu + quote document mirrors the invoice)
Two more amendments, built + verified on branch `claude/busy-cerf-3k7klg` (**merge to `main` to deploy**). `npm run build`
clean (**85 modules**). Verified Playwright (demo Elite) **13/13**, zero JS/console errors.
- **"Build an invoice from this menu" button** on a booking's Menu card, **next to** "Build a quote from this menu"
  (`BookingDetail.jsx MenuBuilder`, gated `canInvoice` = owner + Pro+). Both now use a shared **`menulines.jsx menuToLines(menu)`**
  (one line per dish or per priced size, carries course/name). New **`prefillItems`** prop on `InvoiceEditorModal` seeds a new
  invoice's lines in the "no initial" branch (so it still fetches the next number). The menu-built invoice is linked to the
  booking → the invoice→booking sync is a no-op re-add (no dupes). `buildQuote` also switched to `menuToLines` (now expands
  sizes + uses the `|` separator).
- **Quote document now mirrors the invoice** (Ellice: "quote format should mimic invoice format"). Rewrote
  **`PublicQuote.jsx`** from the old dark card to the **white, print-perfect invoice layout** — business logo/name/contact
  header, **"QUOTE"** in the business accent, **Prepared for** (client + company + email), the same Description/Qty/Unit/Amount
  table (handles section rows), Subtotal/Discount/Tax/**Total** in accent, notes `whitespace-pre-line`, plus the
  **Approve/Decline** step below (self-contained neutral+accent styling, no theme tokens, so it's white regardless of theme).
  Backend **`public.py view_quote`** now returns the richer `business` object (name/email/phone/logo/accent) + a `client`
  bill-to (same shape as the invoice endpoint; `client_name` kept for back-compat). No payment bar/deposit on a quote (it's a
  proposal). Verified: white doc + QUOTE + prepared-for + item columns + Total + multi-line notes + Approve/Decline; screenshot
  confirms it matches the invoice look.
- FAQ (rule #3) updated: the quote FAQ now notes both build buttons + that the quote shares the invoice's branded layout.
- **No version bump** (standing rule).

### Follow-on (same 24th-wave session — quote editor parity + shopping from price book + IconButton submit fix)
Two more amendments + one bug fix, on branch `claude/busy-cerf-3k7klg` (**merge to `main` to deploy**). `npm run build`
clean (**85 modules**). Verified Playwright (demo Elite) **10/10**, zero JS/console errors.
- **Quote EDITOR now matches the invoice editor** (Ellice: "quote match needs to be from the actual build … match invoice
  format elements when editing"). Brought `QuoteEditor` (`Quotes.jsx`) to parity with `InvoiceEditorModal`'s line-items:
  **drag-to-reorder** (`SortableList` + `GripHandle`), **Add break** (section rows), **Duplicate line** (copy icon), id
  backfill on load, `buildPayload` emits `{section:true}` rows. (Public quote already renders section rows + the invoice
  layout from the prior follow-on.) Notes bumped to a multi-line box.
- **Build a shopping list from the price book** (Ellice: "build shop list also from auto population of items from pricebook").
  `Shopping.jsx ListEditor` gains an **"Add from your price book"** search — type → **Enter** (or click a result) drops the
  item in with its price (→ `est_cost`) and supplier (→ `shop`), plus qty/unit. Same `/suppliers/prices/search` engine as the
  expense builder. Frontend-only.
- **⚠️ Bug fix (latent, affected both editors): `IconButton` had no `type`, so inside a `<form>` it defaulted to
  `type="submit"`** — clicking a line's **Duplicate/Remove** icon *submitted the form* (saved + closed the editor) instead of
  just editing the line. Root-caused while the quote-editor duplicate kept closing the modal. Fix: **`ui.jsx IconButton` now
  defaults to `type="button"`** (pass `type="submit"` explicitly if ever wanted). This also fixes the invoice editor's
  duplicate/remove-line buttons. **LESSON: any `<button>`/icon-button inside a `<form>` needs `type="button"` unless it's the
  submit.**
- FAQ (rule #3) updated: shopping FAQ now covers "Add from your price book".
- **No version bump** (standing rule).

## Previous session (2026-06-25, twenty-third wave — on-the-go amendments: tasks ordering, shopping/checklist UX, drag-to-reorder, phone notifications)
- Branch `claude/optimistic-meitner-yqvl2l` — **merge to `main` to deploy.** Ellice's third feedback batch
  (backlog 17–25, above), from using the live app on her phone. `npm run build` clean (**84 modules**).
- **Backend: 1 new table + 1 additive column + 1 new dep.** New `push_subscriptions` table (`create_all`);
  additive `tasks.due_reminder_for` (`ensure_columns`); **`pywebpush>=2.0`** added to `requirements.txt`
  (pulls in `cryptography`/`py_vapid`). New files: `app/push.py`, `app/routers/push.py`, plus frontend
  `src/sortable.jsx` + `src/push.js`. `PushSubscription` added to the delete-chef `PURGE_MODELS` cascade;
  `/push` added to the offline `NO_QUEUE`.
- **Tasks (#17–19, `pages/Tasks.jsx`):** quick-add bar now has a **priority `<select>` (with a blank "No
  priority")** + a **time** input; tasks **group by date chronologically** (Overdue → Today → Tomorrow → each
  day → No date) and **auto-sort by time within each day** (untimed last). Priority badge only renders for
  low/medium/high. `format.js` gained `addDaysISO()` for the Tomorrow label.
- **Drag-to-reorder (#23, `src/sortable.jsx`):** `<DragList>` + `<GripHandle>` (the new `grip` ⠿ glyph in
  `ui.jsx`). **Pointer Events** (finger *and* mouse), `touch-action:none` on the handle, drag by the grip.
  Reorders within a shop (Shopping) / category (Packing) group; the master JSON array's group positions are
  refilled in the new order so other groups don't move; persists via the existing list PATCH.
  **GOTCHA fixed:** the "keep the dragged order until the save round-trips" clear-logic must key off an
  **id-signature**, not the `items` array identity — Packing rebuilds its groups array every render (not
  memoised like Shopping), so an identity-based effect reset the drag mid-gesture. Verified both lists drag
  + persist across reload.
- **Shopping (#20–22, `pages/Shopping.jsx`):** an **active-bookings strip** in the header (confirmed/in-prep,
  date≥today) with one-tap "List" (seeds `NewListModal` with the booking + a title); an **Edit-item modal**
  (pencil) to amend name/qty/unit/shop/cost/note; **bigger tick boxes on mobile** (`h-7 w-7 sm:h-5`).
  `NewListModal` gained an optional `defaultTitle` (back-compatible — BookingDetail still uses it unchanged).
- **Packing (#22–23):** same bigger tick boxes + drag-to-reorder within category groups.
- **Suppliers (#24, `pages/Suppliers.jsx`):** price-book rows get an inline **edit** form (pencil → save
  stamps `last_checked`=today); list is sorted **A–Z** (label says so) on top of the backend's order.
- **Phone notifications (#25 — the big one): Web Push, INERT until configured** (same pattern as Zoom/Stripe/
  email). `app/push.py` (`push_enabled()`, `notify_user()` with dead-subscription pruning, + a `--gen` CLI for
  the keypair); `routers/push.py` (`GET /push/config`, `POST /push/{subscribe,unsubscribe,test}`); the SW
  (`sw.template.js`) gained `push` + `notificationclick` handlers; `src/push.js` does subscribe/permission;
  **Settings → App & integrations → "Phone notifications"** card has the per-device toggle + "Send a test" +
  the not-configured / iOS-install hints. The **scheduler sweep** now also runs `run_task_reminders()`: pushes
  a heads-up for tasks due within `TASK_REMINDER_LEAD_HOURS` (24) and not done; idempotent + auto-re-arming via
  `tasks.due_reminder_for` (stores the deadline it reminded for, so rescheduling re-arms). Times read in
  `ONBOARDING_TZ` (Europe/London). **Granularity = the scheduler interval (6h default)** — fine for a day-ahead
  nudge; lower `SCHEDULER_INTERVAL_HOURS` for snappier.
  - **⚠️ ACTION for Ellice to turn it on (no code, like the other integrations):** run **`python -m app.push
    --gen`** once (locally or in Render → Shell — it prints the three vars), then set **`VAPID_PUBLIC_KEY`**,
    **`VAPID_PRIVATE_KEY`** and **`VAPID_SUBJECT`** (a `mailto:` — defaults to `SUPPORT_EMAIL`) on Render and
    redeploy. Until then the card shows "not configured" and nothing sends. **iOS rule (not a bug):** web push
    only reaches the app once it's **added to the Home Screen** (installed PWA) — the card spells this out.
  - **What couldn't be verified in-sandbox:** the actual end-to-end *delivery* of a push (needs a real device +
    a push service like FCM). Everything around it was tested (gating, subscribe/unsubscribe de-dupe, the
    reminder selection/idempotency/re-arm, the card states, the SW handlers compiled into `dist/sw.js`).
- **FAQ kept current (rule #3):** Support FAQ — extended the mobile FAQ (bigger tick boxes + drag), added
  "Can I get a reminder before a task is due?", "How are my tasks ordered… leave priority blank?", "Can I edit
  or reorder items on a shopping list?", and a price-book-edit note on the routes/suppliers FAQ. (Public
  pre-sign-up FAQ untouched — these are in-app operational flows.)
- **Verified:** backend FastAPI TestClient **18/18** (blank-priority + due_time persist; push config gating
  on/off; subscribe + de-dupe + 422; reminder fires-once / idempotent / re-arms-on-reschedule / no-op when
  unconfigured; supplier price PATCH). Playwright (system chromium, demo Elite chef) **17/17 desktop**
  (composer priority+time, Today/Tomorrow groups, blank vs high badge, time-order within a day, active-bookings
  strip, shopping item edit, shopping drag, supplier price book A–Z + inline edit, packing drag handles, the
  notifications card configured-state) **+ mobile** (tick box 28px vs 20px desktop) **+ drag 3/3** (shopping +
  packing reorder, persists across reload). Zero app-origin console errors (only the known Google-Fonts noise).
  Temp verify scripts live in the scratchpad — nothing left in the tree.

### Follow-on (same 23rd-wave session — flow/streamlining + booking↔list link, after Ellice clarified #20)
Ellice clarified that "active bookings in the shopping header" meant: **when you click New list, the
"List title" step should have a dropdown of your bookings so the list and the event merge.** Also asked for
**a smoother prep flow** (less bouncing between Shopping/Tasks/Route) and **steps to comp her aunt's account** for a trial.
- **Booking picker in `NewListModal` (`pages/Shopping.jsx`):** a "Link to a booking" `<Select>` (shown only on
  the standalone Shopping page — hidden when a booking is already fixed, e.g. from a booking's own Shopping tab).
  Picking a booking sets `booking_id`, fills the shop date from the event, and auto-fills the title
  (`"<event> — shopping"`, still editable). `NewListModal` gained a `bookings` prop; the page passes its list.
- **"Getting ready" launchpad on the booking Overview (`pages/BookingDetail.jsx` `PrepProgress`):** one card at
  the top of Overview showing Menu + Shopping/Tasks/Route/Packing with live progress (X/Y bought·done·packed) and
  a one-tap row that jumps straight to that tab — so prepping an event happens from one place instead of bouncing
  between top-level pages. (The booking detail was already a per-event hub with those tabs; this makes it the
  obvious cockpit.) Menu row smooth-scrolls to the `#menu-builder` anchor.
- **⚠️ GOTCHA (cost a couple of verify rounds): `npm run build` does NOT catch undefined components** (no ESLint
  in the repo) — I used `<Select>` in the new modal without importing it; the build was green but the Shopping
  page threw `ReferenceError: Select is not defined` **at render of the always-mounted modal** (JSX children are
  `createElement`'d even while `Modal` returns null when closed, so a closed modal still evaluates its `<Select>`).
  Fix: import it. **Lesson: a clean `npm run build` ≠ no runtime ReferenceErrors — always load the changed pages
  in Playwright and watch for `pageerror`.** Verified after fix: Playwright 9/9 functional (picker + auto-fill +
  linked list + launchpad rows + tab-jump), Shopping page renders clean (only the known Google-Fonts network noise).
- **Further flow steps — ✅ ALL BUILT (Ellice: "lets build in all those flow steps"):**
  - **Shared `frontend/src/prep.jsx`** — `BookingPicker` (the "Link to a booking" dropdown), plus `listShops` +
    `stopsFromLists` (extracted from `RoutesPage` so the booking hub and the Routes page share one engine).
  - **Booking picker on ALL three "new" modals** — New List (refactored to use `BookingPicker`), **New Route**
    (auto-fills "<event> — prep run" + date) and **New Packing** ("<event> — packing"). Hidden when the booking is
    already fixed (from a booking's own tab). Each page passes its `bookings`.
  - **"Build from shopping lists" on the booking Route tab** — one tap turns the event's shopping-list shops into
    route stops (addresses from the matching Suppliers), via `stopsFromLists`. Same engine as the Routes-page picker.
  - **"Start prep" on the booking launchpad** (shown only when nothing's set up yet) — spins up a shopping + packing
    list in one tap; when **Mise** is on AND there's a menu, it also drafts the shopping list + prep tasks from the
    menu (falls back to a plain list if Mise errors; everything it makes is editable). Then jumps to Shopping.
  - Verified: Playwright **12/12** (all three pickers + auto-fill, Build-from-lists creates a route with stops,
    Start-prep creates shopping+packing on a fresh booking and is hidden once prep exists), zero JS pageerrors.
    `npm run build` clean (**85 modules** — `prep.jsx` added). Frontend-only — no backend/endpoint changes.
- **No code for the comp trial** — it uses the existing **Admin → Chefs → "Complimentary account"** checkbox
  (sets active + Elite + onboarded, never billed, excluded from MRR). Steps were given to Ellice in chat.
- **No version bump** (standing rule — awaiting Ellice's word + her biblical reference).

## Previous session (2026-06-19, twenty-second wave — LAUNCH: live infra activated (persistent disk + always-on · Stripe live · Mise ON) + password show/hide toggle)
- **The platform is now genuinely launch-ready** — Ellice activated the paid stack (the long-standing
  blocker), walked through live in-chat. Infra needed **no code**; the only code change this session is the
  password toggle (below). **Backlog #1 & #2 — the only items left open — are now DONE.**
- **Persistent disk + always-on (THE #1 operational risk, now CLEARED):** Render service upgraded
  **Free → Starter** (always-on — no more sleep / cold-starts) + a **1 GB disk mounted at `/var/data`** +
  env `DATA_DIR=/var/data`. **Verified live via Render → Shell:** `ls -la /var/data` → `creatiste.db` +
  `.secret_key` + `uploads/`; `df -h /var/data` → `/dev/nvme25n1` as its own mount. So **the SQLite DB now
  survives every deploy** (#2 done) and **`.secret_key` persists → no more surprise logouts on deploy**
  (#1 done). ⚠️ Note: there is **no `SECRET_KEY` env var** — the app uses the auto-generated
  `DATA_DIR/.secret_key`, now stable because the disk persists. (Optional future hardening: set an explicit
  `SECRET_KEY` so tokens don't depend on the disk file.) Starter (~$7/mo + ~$0.25 disk) also ends the
  free-tier wipe/sleep for good.
- **Stripe LIVE:** account in live mode; `STRIPE_SECRET_KEY` (sk_live) + `STRIPE_WEBHOOK_SECRET` (whsec)
  set; webhook at `…/api/billing/webhook` (5 events); **Customer portal configured** (update-card / cancel
  / invoice-history ON; "switch plans" left **OFF** — the app does plan changes itself; portal legal links
  → `/terms` `/privacy`). Told Ellice to **ignore** Stripe's "Set up Connect" / "recurring payments" /
  integration wizards — the app already does Checkout via the API (Connect is the future *deposits* feature,
  not now).
- **Mise AI switched ON (was deferred "until first paying chef"):** `ANTHROPIC_API_KEY` set +
  **`AI_MODEL=claude-sonnet-4-6`** (the cost pick — Sonnet $3/$15 vs Opus 4.8 $5/$25; **the old "~5×
  cheaper" note predates Opus 4.8 pricing — it's now ~40% cheaper**, still the right call for Mise's
  structured-JSON jobs). Live for **Elite** chefs + admin "Summarise with AI" + support chat. Verify:
  public `GET /api/ai/status` → `{enabled:true, model:"claude-sonnet-4-6"}`, then a real **"Draft with
  Mise"** as an Elite/founder (status only proves a key is *present*, not *valid* — the Mise action is the
  real test; a wrong key → 503 "AI key rejected"). **Clarified for Ellice:** `AI_MODEL` is ONE
  platform-wide setting, invisible to users — NOT a per-user model switch (her confusion was with the
  per-chef *plan* switch, which IS user-facing).
- **Email** already live (Resend) — `RESEND_API_KEY` / `SMTP_FROM` / `SUPPORT_EMAIL` confirmed present.
- **External trial-reminder cron deleted:** the cron-job.org job kept failing with **timeout (30s) =
  free-tier cold start**. With the instance now always-on, the **in-process scheduler** (`ENABLE_SCHEDULER=1`,
  default) covers reminders, so the external cron is redundant and was removed. (`CRON_SECRET` can stay or go.)
- **Security — rotate-on-exposure:** during setup Ellice revealed env *values* in a screenshot; she
  **rotated the Stripe live secret key** (the high-risk one). Advised: change the **admin password** if it's
  reused on her personal email; Resend / webhook / cron rotations flagged lower-priority/optional. (Same
  pattern as the 11th-wave on-screen-exposure rotations.) Tip given: to confirm a Render var is set you don't
  need to *reveal* it — the key names alone suffice.
- **Feature shipped (only code change) — show/hide password eye toggle.** Branch
  `claude/festive-tesla-8xs0jo` → **merged to `main`** (fast-forward; live on next build). New reusable
  **`PasswordInput`** in `ui.jsx` (drop-in for `<Input type="password">` + an eye button; `tabIndex={-1}` so
  it doesn't disrupt form tab-flow; defaults hidden) and **`eye`/`eyeOff`** glyphs added to the `PATHS` icon
  set (canonical Feather paths). Wired into **login + register** (`AuthPage`, shared form), **change-password**
  (`Settings → Security`, both fields) and **reset-password** (`ResetPassword`, New + Confirm). `npm run build`
  clean (**78 modules**); rendered eye/eyeOff to PNG to confirm they look right.
- **Brand assets generated for Ellice (delivered as files — NOT committed):** high-res logo PNGs (full
  lockup on near-black + transparent; a **white-background variant** — the white "command" + flame highlight
  recoloured to near-black `#0C0A08`, gold kept) and **flame-only icons** (1024² transparent — white-accent
  for dark bg, dark-accent for white bg). **Brand colours confirmed: gold `#BFA987` (the "copper"/accent
  token — the core brand colour), ivory `#FFFBF5`, near-black `#0C0A08`.** Wordmark = **Playfair Display**
  (web stand-in for "The Seasons"). **Render recipe (fresh container has no chromium/venv):** `pip install
  Pillow cairosvg`; Playfair Display variable fonts pulled from google/fonts GitHub raw
  (`PlayfairDisplay[wght].ttf` + `-Italic`); flame = the two `Flame`/`make_icons` SVG paths flattened to
  polygons + filled; supersample 4× → LANCZOS downscale. (Reusable if regenerating brand assets.)
- **No version bump** (standing rule — awaiting Ellice's word + her biblical reference).

### Follow-on builds (same 22nd-wave session, branch `claude/festive-tesla-8xs0jo`)
After the infra/password work above, three more asks landed and were built on the same branch:
- **Show/hide password eye toggle** — `PasswordInput` in `ui.jsx` (+`eye`/`eyeOff` glyphs); wired into
  login/register (`AuthPage`), change-password (`Settings → Security`) and reset-password (`ResetPassword`).
  **Merged to `main`.** (Also audited all 13 Mise touchpoints — all already present Mise as live/dynamic; only
  stale note was backlog #4, fixed.)
- **Onboarding call auto-record → transcribe → AI-summarise (Zoom):** when `ZOOM_*` creds +
  `ZOOM_WEBHOOK_SECRET_TOKEN` are set, onboarding/check-in calls cloud-record; new signature-verified
  `POST /api/zoom/webhook` (`routers/zoom.py`) pulls the Zoom audio transcript onto the matching
  `OnboardingSession`, saves the recording link, and auto-runs the existing AI key-points summary (extracted
  to `admin.run_onboarding_summary()`). Additive `onboarding_sessions.meeting_id` / `recording_url`;
  `create_meeting` sets `auto_recording=cloud` + returns the meeting id; booking confirmation email gains a
  recording-consent line; admin session modal gets a "Recording" link. **INERT until Zoom is configured**
  (webhook 403s, calls don't record) — behaviour unchanged until Ellice does the Zoom side (Pro plan + cloud
  recording + audio transcript + a Server-to-Server OAuth app + a webhook subscription → set
  `ZOOM_ACCOUNT_ID/CLIENT_ID/CLIENT_SECRET/ZOOM_WEBHOOK_SECRET_TOKEN`). Verified: webhook 7/7.
- **Weekly off-site backup (email) — LIVE:** `app/backup.py` — the in-process scheduler emails a full SQLite
  snapshot to `BACKUP_EMAIL` (defaults to `SUPPORT_EMAIL`) every `BACKUP_INTERVAL_DAYS` (7), via Resend with an
  attachment (new `mailer.send_email_sync` + attachment support on the Resend/SMTP paths). `make_snapshot()`
  shared with the admin Download-backup endpoint; due-state in `DATA_DIR/.last_backup` (a restart won't
  re-backup); no-op until email is configured (never "spends" a week silently). First run fires on the next
  startup (no stamp yet → immediate), then weekly. The snapshot is the WHOLE platform DB (every chef account +
  everything chefs & their clients entered) — keep the inbox secure. New env (safe defaults):
  `BACKUP_INTERVAL_DAYS` (7), `BACKUP_EMAIL`, `ENABLE_BACKUP` (1). Verified: backup 8/8.
  **⚠️ PLANNED UPGRADE (Ellice's explicit note): move the destination from EMAIL → encrypted CLOUD STORAGE
  (Backblaze B2 / S3) — emailing a full DB is the start, not the end.** Also flagged: Render likely already
  takes automatic daily disk snapshots (verify in the Disks tab) — that covers disk failure; this weekly email
  is the independent off-Render copy.
- **Full platform review + "first next steps" delivered in-chat:** (1) run one real end-to-end Stripe
  subscription on her own card; (2) solicitor review of Terms/Privacy + registered business details; (3) turn
  on Render disk snapshots / off-site backup (now part-built); (4) invite the first founder for a real run;
  (5) custom domain + the call-recording path. Medium: error monitoring (Sentry), email deliverability/DMARC.

### Amendments batch (same 22nd-wave session, branch `claude/festive-tesla-8xs0jo`) — data-safety + allergen doc
Ellice's amendments after the review, all built + verified on the same branch (still **merge to `main` to deploy**):
- **Apple Calendar option (already on `main` at `94375ba`):** the Calendar-subscription card (Settings → App &
  integrations) now spells out Apple / Google / Outlook subscribe-by-URL paths (was a generic webcal link).
- **Admin backup & RESTORE button — DONE + drilled:** the admin "Database backup" card (Admin → Overview) gained a
  **Restore from a backup** card. Upload a `.db` → it's validated (SQLite header + integrity + has a `users` table)
  and **staged** next to the live DB; the swap happens on the **next restart** (`backup.apply_pending_restore()`,
  called first thing in `main.bootstrap()` before the DB is opened), keeping the current DB as a timestamped
  `.prerestore-*` copy so it can be undone. New `POST /api/admin/restore` (admin-only, size-capped). Frontend
  `api.postFile()`. Stale free-tier-wipe copy on the download card was refreshed (disk is live now). **Drill passed
  end-to-end via the real HTTP API:** backup → change a setting → upload → restart → data reverted to the snapshot,
  `.prerestore` kept; junk file → clean 400. To actually apply a restore on Render: **Render → Manual Deploy →
  Restart** (or any deploy) — the staged file swaps in on boot.
- **Self-service recycle bin — DONE (backlog-style ask):** chefs can recover their own accidental deletes.
  **Snapshot approach** (not soft-delete columns): the single `crud_router` delete chokepoint now writes a full
  JSON snapshot of the row into a new **`deleted_items`** table before deleting, so existing list/get queries are
  untouched (no risk of a "deleted" row leaking back into views, no per-model schema churn). New `app/recycle.py`:
  a registry of the 14 recoverable crud models, `snapshot_deletion` / `restore_item` / `purge_expired`, and
  `GET /recycle` + `POST /recycle/{id}/restore` + `DELETE /recycle/{id}` + `DELETE /recycle` (empty). **Restore keeps
  the original id when it's still free** (so references survive) and falls back to a fresh id on collision (pre-check
  + `IntegrityError` guard — NB the savepoint/`begin_nested` approach was buggy and was replaced with a clean
  pre-check). Retention **30 days** (`RECYCLE_RETENTION_DAYS`, Ellice's choice), auto-purged by the scheduler sweep +
  opportunistically on read. `DeletedItem` added to the delete-chef `PURGE_MODELS` cascade. `/recycle` added to the
  offline `NO_QUEUE` (recovery needs a connection). Frontend: a new **Settings → Recently deleted** sub-page (nav
  pill, `trash` icon) with a **"How recovery works" instructions card** (Ellice's explicit ask — so chefs understand
  it and don't aim frustration at her), Restore (`replay` icon) + Delete-forever + Empty-bin, days-left countdown.
- **Allergen matrix → FSA-compliant printable table card + export-hub link:** the Allergens page already had a
  14-allergen grid + CSV; now **Print / PDF** yields a proper A4 document for the dining table — a **UK FSA guidance
  template** (the mandatory "speak to a member of staff" allergy statement + a Food Information Regulations 2014 /
  Natasha's Law line + key/legend + cross-contamination disclaimer) and a print-only header (business name, menu
  source, date). New **`@media print`** block in `index.css` + **`print:hidden`** on the app chrome in `App.jsx`
  (sidebar/headers/nav/footer/offline chip/trial banner) so only the document prints (brand ticks kept via
  `print-color-adjust`, header repeats per page, rows don't split). Surfaced from **Settings → App & integrations →
  Export your data** (links to the Allergens page — the matrix is built client-side from recipe sheets).
- **Verified:** backend restore drill (HTTP) + recycle bin (HTTP e2e: create→delete→bin→restore→original-id kept;
  delete-forever; menu/client modules) + unit (purge expired vs fresh; id-collision fallback leaves the occupying row
  intact; free-id preserved). Playwright (system chromium, demo chef): recycle page 9/9 (instructions, item listed,
  Restore clears it, empty-state); allergen doc — FSA statement + Natasha/FIR + all 14 columns + ticks + print-media
  hides the sidebar & shows the doc header + export-hub row. `npm run build` clean (**78 modules**). Only console
  noise = the known Google-Fonts cert failures. Temp verify scripts removed.
- **FAQ kept current (rule #3):** Support FAQ — reworded the allergen entry (Print/PDF + FSA statement) and added
  "I deleted something by accident — can I get it back?" (Settings → Recently deleted, 30-day restore). Public
  pre-sign-up FAQ — added "What if I delete something by mistake?" under the data-safety section.
- **⚠️ STILL PLANNED (Ellice's note, not yet built):** move the **weekly backup destination from EMAIL → encrypted
  cloud storage (Backblaze B2 / S3)**. And the **Zoom call-recording path stays dormant** until Ellice does the Zoom
  side (Pro plan + cloud recording + audio transcript + Server-to-Server OAuth + webhook → set the `ZOOM_*` envs).

### Live-use fixes & menu/quote/numbering batch (still 22nd-wave session, branch `claude/festive-tesla-8xs0jo`, all merged to `main`)
Ellice testing the live app on her iPhone sent a run of pointers; each built, verified (Playwright + API), merged to `main`:
- **Mobile safe-area fix (iPhone 17 Pro Max):** the app is `viewport-fit=cover` + `black-translucent`, but only the
  bottom nav honoured insets — so the top bar and bottom-sheet modals (with their dropdowns) sat under the Dynamic
  Island / home indicator and were unreachable. Added `env(safe-area-inset-top)` to the mobile header and
  `safe-area-inset-bottom` padding to the `Modal` body+footer and the "More" sheet. Pure additive padding (0 on
  desktop/non-notched — no distortion). Verified via CDP `setSafeAreaInsetsOverride`.
- **Allergen PDF → A4 landscape (standardised):** the allergen matrix is the only print surface, so the print CSS now
  forces `@page { size: A4 landscape }` (the 14-allergen table needs the width). Verified the rendered PDF is 297×210mm.
- **Menu builder reworked (shared `frontend/src/dishrows.jsx` — used by booking menu AND saved Menus):** pull dishes in
  from a saved menu (picker on the booking Menu card), **Enter adds the next line**, header **"Course/component"**, and a
  **manual "Serves" (free text, e.g. "10-12") + "Price"** per line — **NO calculation** (Ellice's explicit steer: a tray
  menu reads "Jollof Rice | serves 10-12 | £38"; serves is descriptive). Booking **Menu total = simple sum of line
  prices** (`menuPriceTotal`). **"Build a quote from this menu"** (Elite owners) → each line becomes a quote item at
  **qty 1 @ its price** in the exported `QuoteEditor` (set quantities + send). Serves/price live in the existing
  `menu`/`courses` JSON — no backend change. (NB an earlier serves-aware ceil(guests/serves) tally was built then
  removed per her "no calculation".)
- **Six-pointer batch (this session's last set):**
  1. **Custom invoice/quote number prefixes** — new `users.invoice_prefix` ("INV") / `quote_prefix` ("Q") (additive),
     set in **Settings → Business → "Invoice & quote numbering"**; shared `utils.next_doc_number()` builds
     `PREFIX-YYYY-NNN`; quote + finance + quote→invoice generators all read the **owner's** prefix.
     **Upgraded to full FORMAT TEMPLATES (follow-on, Ellice's ask):** new `users.invoice_format` / `quote_format`
     (additive). `utils.render_doc_number(fmt, seq, today)` renders tokens `{n}/{nn}/{nnn}` (zero-padded sequence) +
     `{DD} {MM} {YY} {YYYY}`; `effective_doc_format(owner, kind)` falls back to the prefix style when no format set.
     So Ellice's "number then date" → format `{nn}{DD}{MM}{YY}` → **23200626** (23rd invoice, 20 Jun 26). Settings
     card now has a token legend, **live preview of the real next number** (endpoints return `seq`), and one-tap
     preset chips (incl. `23200626`). Frontend mirror `format.renderDocNumber()`.
  2/3. **Booking detail tabs reordered:** Overview, **Money**, Shopping, Orders, Tasks, Route, Packing, Designs (Money
     moved up right after the Menu/Overview, per her order).
  4. **Upload-an-invoice** (she invoices in another app): new `invoices.file_url` / `file_name` (additive); a **Money-tab
     "Upload"** button → `UploadInvoiceModal` (PDF via `api.upload` + number/amount/date/status) creates an Invoice with a
     single line item; rows show a **PDF** chip + open link.
  5. **Nav modules reordered chronologically** (`App.jsx NAV_GROUPS`): Operations = Home·Dashboard·Bookings·**Clients**·
     Tastings·Tasks·Routes·Team; Kitchen = Menus·Recipes·Allergens·Inventory·Shopping·Orders·Suppliers·Packing; Business =
     Finance·Designs·My Brain. Bottom nav is now **path-based** (`QUICK_PATHS`) so reorders can't break it.
  6. **Complimentary accounts (mock onboarding / friends & family):** new `users.is_comp` (additive). Admin → Chefs modal
     has a **"Complimentary account"** checkbox → sets the chef **active + Elite + onboarded, never billed**, and **excluded
     from MRR** (`overview.comp_count`). They register/onboard exactly like any user; Ellice just ticks the box.
- **Quote/invoice streamline batch (her live "wall" — quoting for her own clients):** (a) **reusable service charges** —
  new `users.service_charges` JSON (`[{id,label,rate,per}]`) managed in **Settings → Business → "Service charges"**
  (delivery per mile, service fee, etc.); a shared **`ChargesMenu`** (`frontend/src/charges.jsx`, with built-in presets)
  sits beside "Add line" in **both** the `QuoteEditor` (Quotes.jsx) and `InvoiceEditorModal` (Finance.jsx) → one tap adds
  the line (per-unit charges start qty 1, set miles/hours on the line). (b) **One-step quote→invoice** — `QuoteEditor`
  gains **"Save & create invoice"** (saves the quote incl. its charge lines, then `POST /quotes/{id}/to-invoice` → draft
  invoice with the chef's number format). (c) **Invoice-app deep link** — new `users.invoice_app_url`; Settings → Business
  field + a **"My app"** shortcut on the booking Money tab. **Embedding an external invoice app in an iframe is NOT
  possible** (they send X-Frame-Options/CSP) — so it's a new-tab link + the existing upload-PDF-back-as-preview loop. All
  additive columns; `PUT /auth/me` whitelists `service_charges`/`invoice_app_url`. Verified: charges persist; quote
  (£38 + 12mi×£0.45 + £50 = £93.40) → invoice carries all 3 lines; Settings card + quote charges menu + My-app shortcut
  (caught + fixed a missing `IconButton` import in Settings.jsx).
- **Native invoice document — DONE (so Ellice can drop her external invoice app, App Store id1590349103):** new
  `invoices.public_token` (additive) + `POST /invoices/{id}/share?send=` (mints the link, optionally emails the client +
  marks sent) + public `GET /public/invoice/{token}`. New **`pages/PublicInvoice.jsx`** at route **`/i/:token`** — a clean
  **white, portrait, print-perfect** invoice (business logo/name/contact header, Bill-to, line-item table, subtotal/
  discount/tax/Total in brand gold, notes, Download/Print button). `InvoiceEditorModal` (Finance.jsx) gained **"Preview /
  print"** (saves → opens the doc) and **"Send to client"** (saves → shares → emails/copies link). **Print-orientation
  fix:** named `@page`/`page:` aren't honoured by the print-to-PDF engine, so the default `@page` is now **portrait** and
  the **Allergens page renders an inline `<style>@media print{@page{size:A4 landscape}}`** only while mounted (overrides to
  landscape). Verified: invoice PDF 595×842 portrait, allergen PDF 842×595 landscape; public doc renders number/bill-to/
  lines/total £131.40 as a white doc; editor Preview+Send present. **Audience copy broadened** (Support + public FAQ): it's
  for **all food & beverage providers** (bakers, cocktail/drinks, grazing/dessert, supper clubs, food trucks, pop-ups) —
  **not** a full-service restaurant system.
- **Invoice line auto-fill + branding colour (follow-on):** shared **`MenuItemsMenu`** (`frontend/src/menulines.jsx`,
  `fetchMenuItems(bookingId)` flattens the booking's menu + all saved menus' **priced** courses) sits beside Add-line in
  **both** the quote + invoice editors → one tap auto-fills a line with the dish + its price. **Invoice branding colour:**
  new `users.invoice_accent` (additive, default brand gold `#BFA987`), set in **Settings → Business → "Invoice branding"**
  (colour picker + presets + live mini-invoice preview, next to the logo — saves with the business profile); the public invoice endpoint returns `business.accent` and
  `PublicInvoice.jsx` uses it for the INVOICE heading / total / table rule. Verified: accent persists + greens the public
  doc; menu-item dropdown auto-fills "Rice — Jollof Rice" @ £38.
- **⚠️ ROADMAP (Ellice's note, NOT built):** a **"Pop-up" feature** — a chef/caterer takes **pre-orders** for a set
  **location + day/time**; customers order ahead; ideally a **payments/POS integration** for the pop-up day. She named
  **SumUp** (has APIs + hosted checkout + an Orders/online-store product, so a menu+pre-order+payment flow is feasible —
  likely a public per-popup order page like the enquiry/quote public pages, + SumUp for card payment, or Stripe which is
  already wired). Sizeable feature — capture when she's ready to build it.
- **FAQ kept current (rule #3):** added "Can I set my own invoice and quote numbers?" (+ upload-invoice tip) and extended
  the quote-approval FAQ for "Build a quote from this menu".
- **Verified:** backend API (number prefixes → `CC-`/`QT-`; uploaded invoice file persists; comp pending→active/elite/
  onboarded + MRR excluded + workspace access) and Playwright (nav order, booking tab order, upload modal fields, numbering
  card, comp checkbox). `npm run build` clean (**79 modules** — `dishrows.jsx` added).

## Previous session (2026-06-17, twenty-first wave — shop/route wiring, founders-tab persistence, admin email alerts, unsubscribe retention)
- Branch `claude/clever-goodall-te9p07` — **merge to `main` to deploy.** Ellice's second feedback batch
  (backlog 12–16, above). **Backend: NO new columns/tables/env/deps** — just a new `mailer.notify_admin()`
  helper + best-effort notify calls. Frontend-heavy. `npm run build` clean (**78 modules**).
- **#14 Admin email alerts (only real backend change):** `mailer.notify_admin(subject, body)` →
  `SUPPORT_EMAIL`, prefixed `[Creatiste Command]`. Wired at: **sign-up** (`auth_router.register`),
  **first activation/subscribe** (`billing._activate`, placed after the idempotency early-return so a
  webhook+confirm double-fire sends ONE email), **plan change** (`billing.change_plan`, captures
  `old_plan` and labels upgraded/downgraded), **cancel** (`billing.cancel` → `_notify_cancel`, both the
  Stripe cancel-at-period-end and demo paths), and in the **webhook** for `invoice.payment_failed`
  (→ suspended) + `customer.subscription.deleted` (catches Stripe-portal cancels), each **guarded on a
  status transition** so they don't repeat. All no-op until email is configured (Resend/SMTP).
  ⚠️ **Inbox typo:** Ellice asked for `command@creatistecatering.com` (missing "the"); routed to the
  verified `command@thecreatistecatering.com` (= `SUPPORT_EMAIL`). Change the env var if she wants else.
- **#15 Unsubscribe retention (frontend, `pages/Settings.jsx`):** "Cancel subscription" now opens a
  **"Before you go…"** modal that offers the cheaper tier(s) via **"Switch & stay"** (reuses
  `/billing/change-plan` → which also fires the #14 "changed plan" alert, so a save is NOT a "cancel"),
  with "Cancel anyway" / "Never mind". Founders get a lifetime-rate warning (no downgrade — backend
  blocks founder plan-switch); smallest-plan chefs get a gentle goodbye. Replaced the old
  `window.confirm`. New imports: `Modal`. NB the bare `amber` colour token doesn't exist here — the
  warning box uses the default Tailwind `amber-*` palette like the `Badge` amber tone.
- **#16 Shopping list → route stops (frontend, `pages/RoutesPage.jsx`):** the route editor fetches
  `/shopping` too and shows **"Add stops from a shopping list…"** (`Select`); picking one turns each
  distinct shop into a stop, **address auto-filled from the matching Supplier by name**, purpose tagged
  `Shop · <list title>`, skipping "Anywhere"/blank shops and shops already on the route. Reuses
  `/routes` PATCH — no new endpoint.
- **#12 Shop dropdown steered from suppliers (frontend, `pages/Shopping.jsx`):** the item "Shop"
  datalist is now **suppliers-only when the chef has any** (generic starters only until then) + a hint
  linking to Suppliers ("…and feeds your route stops"). This makes #16's name→address match line up.
  Module-level `GENERIC_SHOPS` for the no-suppliers fallback.
- **#13 Founders tab persistence (frontend, `pages/Admin.jsx`):** added a reassurance note in
  `FoundersPanel` — the tab + member list + lifetime-rate editing stay available even once every seat
  is filled or the programme is closed. (No logic change; it was already unconditional.)
- **FAQ kept current (rule #3):** Support FAQ — extended "How do I cancel or change my plan?" with the
  retention/offer-a-smaller-plan step, and added "Can I build a route from a shopping list?" (covers
  #12 + #16). Public pre-sign-up FAQ untouched (these are in-app operational flows).
- **⚠️ Version stamp — DO NOT bump until Ellice says (standing rule, set 2026-06-17).** Version updates
  begin **only once the platform is officially launched**. Ellice will **confirm when she wants the next
  version cut**, and will provide **a new biblical reference** at that point; that release will roll up
  **all amendments shipped since the last version**. Until she gives the word, **do not append a
  `VERSIONS` entry** in `frontend/src/version.jsx` and **never fabricate the scripture**. (When she does:
  append `{ n, ref: '<her reference>', text: '<private verse, not rendered>', updates: [ … ] }` covering
  everything since the previous entry — e.g. for this wave: 'Shopping "Shop" list now driven by your
  Suppliers — and turns into route stops in one tap.', 'Plan a prep-day route straight from a saved
  shopping list, addresses filled in automatically.', 'Thinking of leaving? We now offer a smaller plan
  before you cancel.')
- **Verified:** backend FastAPI TestClient **7/7** (signup/subscribe/plan-up/plan-down notify; subscribe
  idempotent = no dup; same-plan = no notify; cancel notify). Playwright (system chromium, desktop 1280)
  **19/19 + 4/4**: F1 datalist = suppliers only (no generic) + hint; F5 list→stops with supplier address,
  "Anywhere"/already-present skipped, purpose tagged; F4 retention modal + "Switch & stay" + decline
  keeps the sub + **the positive path actually downgrades Elite→Pro and stays subscribed** (then restored
  to Elite); F2 founders persistence copy + editable rate. **Zero app-origin console errors** (only the
  known Google-Fonts noise). Temp verify scripts removed.

## Previous session (2026-06-17, twentieth wave — marketing polish: founders logo wall + testimonials, SEO pack)
- Branch `claude/cool-shannon-yyt4kh` — **merge to `main` to deploy.** Ellice's pick while the persistent disk /
  payments wait: "marketing polish." Builds the **promised founders perk** (logo on site + link as advertising) +
  testimonials, plus an SEO pack. **Backend: 2 additive `users` columns** (`feature_publicly`, `testimonial`) via
  `ensure_columns`; one new public endpoint. No new env/deps. `npm run build` clean (78 modules).
- **Two distinct sections on the landing** (`pages/Landing.jsx`, between Features and How-it-works), both **consent-based**
  and **hidden until there's content** (per Ellice's steer — a scrolling logo bar, then a *separate* testimonial wall):
  (1) a **continuous scrolling logo bar** — `#trusted`, a CSS marquee (`.cc-marquee` in `index.css`; each chip links out
  to the client's site as advertising; pauses on hover, reduced-motion-safe; the duplicate copy that makes it loop is
  `aria-hidden` + untabbable; short lists are padded so the strip still fills), and (2) a **separate testimonial wall** —
  `#loved`, quote cards with a "Founding member" line for founders. Both fed by **`GET /api/public/featured`**
  (`routers/public.py`) — only opted-in chefs' public bits (name, logo, normalised https link, optional testimonial,
  is_founder); leaks nothing private. `_public_link()` turns `@handle`/bare domains into safe absolute URLs (or "").
- **Opt-in lives in Settings → Business** (`SettingsBusiness`): a **"Feature on the Creatiste Command site"** card —
  a `Toggle` (`feature_publicly`) + a testimonial textarea, saved with the business profile (`PUT /auth/me` now
  whitelists `testimonial` + the bool `feature_publicly`). The outbound link reuses the website/first social already on
  the page; turning the toggle on with no logo and/or no link shows an inline nudge to add them. **DECISION (flag for Ellice): the opt-in is open to ALL owners**, not founders-only — broader social proof,
  everyone happy can advertise; founders are still distinguished by the badge. Easy to gate to `is_founder` if she wants
  it exclusive.
- **SEO pack:** `frontend/public/robots.txt` (allow site, disallow `/app` `/api` + token pages, points at the sitemap)
  + `frontend/public/sitemap.xml` (home/register/login/terms/privacy) — both served at root by the SPA catch-all (Vite
  copies `public/` → `dist/`). `index.html` gains a **canonical** link + **JSON-LD** (`Organization` +
  `SoftwareApplication` with an `AggregateOffer`; `lowPrice "39"` mirrors the entry tier — update if it changes). All
  absolute URLs use `creatistecommand.onrender.com` — **update on a custom domain** (same as the OG tags).
- **FAQ kept current (rule #3):** new Support FAQ "Can my business be featured on your site?" → Settings → Business.
- **Follow-on — public pre-sign-up FAQ page (same branch, after Ellice's steer):** the landing footer's "Support &
  FAQs" link pointed at the **logged-in** `/app/support` (useless to a visitor). Added a **public `/faq`** page — `Faq`
  in `pages/Legal.jsx`, reusing `LegalLayout` (same look as Terms/Privacy; `updated` made optional so it has no
  "last updated" line), short pre-sign-up Q&As ending in a "Start your free trial" CTA + support email. Landing footer
  now links to `/faq` (label "FAQs"); the shared Legal/FAQ footer cross-links FAQs · Terms · Privacy · Home; `/faq`
  added to `sitemap.xml`. Detailed help still lives behind login on `/app/support`.
- **Follow-on — listings now go through OWNER APPROVAL (Ellice's steer), no auto-publish:** being featured is no longer
  an instant toggle. A chef sets logo/link/testimonial in Settings → Business and hits **"Submit for review"** →
  `feature_status` goes **pending** (new additive `users` column: none|pending|approved|rejected); it only shows publicly
  once the owner **approves** it in the new **Admin → Showcase** tab (approve can fix spelling first; reject/unpublish
  keeps it off). `GET /public/featured` now also requires `feature_status == 'approved'`. New endpoints:
  `POST /auth/feature-request` + `POST /auth/feature-withdraw` (chef), `GET /admin/feature-requests` +
  `…/{id}/approve|reject` (owner, reuses `public._public_link`). Changing the logo on an *approved* listing auto-sends it
  back to pending (re-review). `PUT /auth/me` no longer touches the feature fields. Also: replaced the fabricated 5-star
  row with a **chef-chosen rating** — a `Stars` input in Settings → Business (new additive `users.testimonial_rating`
  0–5, sent with the feature request, optional/clearable), shown on the public wall + the Admin review card only when set;
  and the wall heading is now **"Loved by Chefs whose kitchens run on it."** Support FAQ updated to describe the review step.
- **Verified:** API (urllib, live server + seed) **14/14** — featured empty→opt-in→1 business→opt-out→empty; website
  normalised to `https://…`; testimonial exposed; **no private fields leaked**; robots/sitemap 200 + content; index.html
  carries JSON-LD + canonical. Playwright (system chromium, desktop) **13/13** — landing `#loved` renders the business +
  testimonial + outbound `target=_blank` link + JSON-LD in DOM; Settings card shows the toggle (ON) + saved testimonial;
  **zero app-origin console errors** (only the known Google-Fonts noise). Temp checks were heredocs — nothing left behind.
- **Still the only real blocker: the persistent disk** (`DATA_DIR=/var/data` + paid Render disk) before real chefs —
  unchanged by this wave.

## Previous session (2026-06-16, nineteenth wave — version stamp + release notes, "Pass"→"event" copy)
- Branch `claude/exciting-bardeen-vcmynn` — **merge to `main` to deploy.** Two of Ellice's asks: (a) a **version
  number** at the base of the platform + a Settings section for it, and (b) reword every written **"Pass"** (the kitchen
  pass) to **"event"**. **Frontend only — no backend, no env, no new deps.** `npm run build` clean (**78 modules**).
- **⚠️ Read this — the brief was REVISED mid-session (final state below):** Ellice first asked for the version to be a
  Christian dedication marked with a **✝ cross**, the scripture explained on the Settings page. She then refined it:
  **the dedication is PERSONAL and must NOT be explained to users anywhere in the UI.** Final design:
  - **The version = a number + a biblical reference, rendered as a lowercase italic dotted/technical string
    `v1.matthew.25:23`** (Ellice's preferred styling — `versionRef` = ``v${n}.`` + `ref.toLowerCase().replace(/\s+/g,'.')``).
    The reference is just the version's name; its meaning is hers and is never spelled out to users. **Each future
    release gets a new biblical reference + the next v-number** (v2, v3 …), in chronological order.
  - **The marker is a plain "circle-with-a-v" glyph** (NOT a cross): `circleV` in `ui.jsx` PATHS
    (`M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM8.5 9.5l3.5 5 3.5-5`, copper). The old `cross` glyph was removed.
  - **Settings → Version is iOS-style RELEASE NOTES** — short "what's new" bullets per release + a "Release history"
    list — **no scripture text, no dedication, no "Jesus", nothing personal** rendered. (Verified absent in tests.)
- **Single source of truth: `frontend/src/version.jsx`** — `VERSIONS` (ordered `{n, ref, text, updates[]}`; `text` is
  Ellice's PRIVATE record of the verse and is **deliberately NOT rendered**), `CURRENT` (= last/highest entry, live),
  `versionLabel` (→ `v1`), `versionRef` (→ `v1.matthew.25:23`, lowercase/italic at the call sites), `<VersionStamp>`
  (footer line: circle-v + the ref; links to Settings → Version in-app, plain span on public pages; tooltip = the ref
  only, no verse), `<VersionNotes>` (one release's what's-new block). **To ship a new version: append one entry with the
  next number, a new reference, and its `updates` bullets — the whole app updates.** (This brand "vN" is separate from
  the semver `1.0.0` in `package.json`/`main.py` — left untouched.)
- **Where the stamp lives** ("base of the platform and required pages"): the **app shell footer** in `App.jsx` (centred
  `<footer>` at the base of `<main>`, on every one of the 30+ app pages, links to Settings → Version) **plus** the
  **Landing**, **Terms/Privacy** (`Legal.jsx`), and **Login/Register** (`AuthPage.jsx`) footers.
- **Settings → Version** (new sub-page): route `path="about"` → `SettingsAbout` (exported from `Settings.jsx`, imported
  in `App.jsx`), new **"Version"** pill in the settings sub-nav (the `circleV` icon). URL `/app/settings/about`.
- **"Pass" → "event" (5 user-facing copy spots, all the kitchen "the pass"):** `Landing.jsx` ×3 (GAP_POINTS "at the
  event"; "Built for the move" feature "at the event…"; gap heading **"You were trained for the event — not the
  paperwork"**), `Home.jsx` ×1 (My-Brain chef's tip "…the second the event allows"), `Support.jsx` ×1 (phone FAQ
  "capture ideas at the event"). **Deliberately NOT touched:** "password"; Python `pass`; `passes`/`passed`; and backend
  `admin.py` "That day has already **passed**" (correct English, not the pass).
- **No voiceover re-render needed:** `vo-script.json` + `introfilm.jsx` contain **no "pass"** (checked).
- **Follow-on copy tweak (same branch):** "the applause" → "the final presentation" — `Landing.jsx` features heading
  ("Everything between the enquiry and the final presentation") + `Bookings.jsx` page subtitle ("Every event from
  enquiry to final presentation"). Only 2 instances; no "applause" elsewhere (incl. voiceover).
- **FAQ kept current (standing rule #3):** Support FAQ "How do I see what's new when the platform updates?" — neutral,
  points at Settings → Version release notes; **no mention of the scripture/dedication**.
- **Verified:** `npm run build` clean (78 modules). Playwright (system chromium, desktop 1280), demo chef — version
  format check **9/9** (on top of the earlier 22/22): stamp shows lowercase italic `v1.matthew.25:23` + circle-v glyph
  (old cross/`V1. Matthew 25:23` gone); tooltip is the ref only; "the pass" gone & "at the event" present; app base
  footer links to settings/about; Settings → Version shows "What's new" + `v1.matthew.25:23` (italic) + the update
  bullets + "Release history" + the Version nav pill, and **contains no "Jesus"/"dedicat"/verse prose**; Support page
  has the neutral updates FAQ. Only console noise = the known harmless Google-Fonts failures (0 app-origin). Temp
  verify scripts removed.

## Latest session (2026-06-16, eighteenth wave — social preview, ICS calendar feed, DB backup, CSV export, trial-reminder email, self-serve plan switching)
- Branch `claude/gracious-newton-tfm2dk` — **merge to `main` to deploy.** Clears the **rest of the 7th-wave review
  item 7** (OG/social tags, ICS feed, CSV export, admin DB-backup download — all now done) **plus two from Ellice's
  list** (trial-ending reminder email, self-serve plan switching). **Backend: 2 additive `users` columns**
  (`calendar_token`, `trial_reminder_sent`) via `ensure_columns`; 5 new files (`app/ics.py`, `app/scheduler.py`,
  routers `calendar_feed.py` / `exports.py` / `cron.py`). **No new runtime deps** (stdlib csv/sqlite3/threading; ICS
  hand-rolled; OG image is a build-time Playwright screenshot, checked in). `npm run build` clean (77 modules).
- **Social preview (OG/Twitter):** `frontend/index.html` now has full Open Graph + Twitter `summary_large_image`
  tags + a 1200×630 brand card at `frontend/public/og-image.png` (regenerate via `scripts/make_og.py`). Absolute URLs
  point at `https://creatistecommand.onrender.com` — **update them if a custom domain is added.** Link-in-bio shares
  now render a card on WhatsApp/Instagram/etc.
- **ICS calendar feed:** private per-chef token (`calendar_token`, minted at register + bootstrap like `enquiry_token`)
  → public `GET /api/calendar/<token>.ics` (`routers/calendar_feed.py` + `app/ics.py`) of bookings + tastings
  (cancelled excluded; timed events use floating local time, dateless ones are all-day). Subscribe link + `webcal://` +
  "From URL" instructions in **Settings → App & integrations → "Calendar subscription"**. Read-only; no rotate-token UI
  yet (resetting the column would invalidate the link).
- **Admin DB backup:** `GET /api/admin/backup` streams a consistent SQLite snapshot (SQLite online-backup API, safe
  while live) → BackgroundTask cleans the temp file. Button + free-tier-wipe warning in **Admin → Overview → "Database
  backup"**. The **interim safety net until the persistent disk is added** (see action items).
- **CSV export:** `routers/exports.py` — `/exports/clients.csv` (Pro+), `/exports/bookings.csv` (all) — plus finance
  `/finance/export/invoices.csv` + `/finance/export/expenses.csv` (owner+Pro, gated on the finance mount). Central hub
  in **Settings → App & integrations → "Export your data"**, quick buttons on **Clients** + **Finance** (invoices/
  expenses tabs), and a **client-side Allergen-matrix CSV** on the Allergens page. New `api.download(path, filename)`
  (raw fetch + bearer, bypasses the offline cache/queue) drives all authenticated downloads; CSVs carry a UTF-8 BOM so
  Excel opens them cleanly.
- **Trial-ending reminder email (day-4):** `app/scheduler.py` — an in-process daemon thread (single worker, same
  pattern as `ratelimit.py`) sweeps every `SCHEDULER_INTERVAL_HOURS` (6) **and once on startup**, emailing trialing
  chefs `TRIAL_REMINDER_DAYS_BEFORE` (1 = day-4 of the 5-day trial) before the trial ends. Idempotent via
  `trial_reminder_sent`; **no-op until email is configured** (a reminder is never "spent" silently before email works);
  skips chefs who already added a card (`stripe_subscription_id`). Free-tier instances sleep, so for guaranteed daily
  sends point an external uptime/cron at `POST /api/cron/trial-reminders` with header `X-Cron-Key: <CRON_SECRET>`
  (`routers/cron.py`).
- **Self-serve plan switching:** `POST /api/billing/change-plan` — demo mode flips the plan instantly; a live Stripe
  subscriber's recurring price is updated via `Subscription.modify(items=[{id, price_data}], proration_behavior=
  "create_prorations")` (the one-time onboarding fee isn't a sub item, so untouched), wrapped so **any Stripe error
  degrades to "manage in the billing portal / contact support"**. Founders are blocked (contact support so the lifetime
  rate is preserved). UI = a **"Change plan"** card in **Settings → Membership** (3 tiers, current marked, switch
  buttons; confirm dialog; refreshes user + billing after). FAQ updated — it's real now, no longer "coming".
- **Bonus latent-bug fix:** new chefs get **both** `enquiry_token` and `calendar_token` **at registration** now
  (previously `enquiry_token` only appeared after the next startup bootstrap).
- **New optional env (all safe defaults — nothing required of Ellice):** `CRON_SECRET` (enables the cron endpoint;
  empty = endpoint 403s), `TRIAL_REMINDER_DAYS_BEFORE` (1), `SCHEDULER_INTERVAL_HOURS` (6), `ENABLE_SCHEDULER` (1).
- **Verified:** backend FastAPI TestClient **29/29** (admin backup = real SQLite + admin-gated; ICS timed/all-day/
  cancelled-excluded/bad-token-404; clients/bookings/invoices/expenses CSV content; change-plan demo + unknown-422 +
  same-plan no-op; cron reminds exactly 1 then 0 (idempotent) + wrong-key 403). Playwright (system chromium, desktop
  1280 + mobile 390) **21/21**: OG tags + og-image 200; calendar + export cards render; **a CSV and the DB backup
  actually download**; **plan switch Elite↔Pro round-trips in the UI**; export buttons on Clients/Finance/Allergens.
  No console errors beyond the known harmless Google-Fonts cert noise. Temp verify scripts removed.
- **⚠️ ACTION for Ellice:** (1) **Persistent disk is still the #1 operational risk** — add `DATA_DIR=/var/data` + a
  paid Render disk before real chefs sign up; the new backup download is only a manual stopgap (and it's also the true
  fix for feedback #1's surprise logouts). (2) For reliable day-4 reminders on the free tier, set `CRON_SECRET` and
  point a free uptime/cron service at `…/api/cron/trial-reminders` (header `X-Cron-Key`). (3) **Confirm the live-Stripe
  plan-switch path with a real test subscription once Stripe is live** — it couldn't be exercised in-sandbox. (4) On a
  custom domain, update the OG URLs in `frontend/index.html` (re-run `make_og.py` only if branding changes).

## Readiness sweep (2026-06-16, pre-soft-rollout) — Mise plan-gating fix
- After the 18th wave, did a full pre-rollout review (live new-chef walk of all 32 pages with every paid service OFF
  → all rendered, **zero app-origin errors / zero uncaught exceptions**, only the known Google-Fonts sandbox noise;
  empty states all friendly; onboarding gate + public enquiry form + Mise-chat-fallback all good). One real issue found
  and fixed:
- **Mise (AI) tools were not plan-gated.** The 5 sous-chef endpoints (`/ai/recipe`, `/ai/shopping-list`, `/ai/prep-plan`,
  `/ai/menu-suggest`, `/ai/idea-polish`) used `require_active`, not `require_plan(3)` — a Solo/Pro chef could call an
  Elite-only feature (revenue leak once the key is on), and **every chef saw "Draft with Mise" buttons that errored**
  with "AI not configured" while the key is off (founders are Elite-level, so the actual soft-rollout users would hit
  dead buttons). Fix: (1) `require_plan(3)` on those 5 endpoints (→ clean 403 upgrade message for non-Elite; `support-chat`
  stays open to all); (2) `enriched_user` now returns `ai_enabled` (= `bool(ANTHROPIC_API_KEY)`); (3) new `miseReady(user)`
  helper (`format.js`) = `ai_enabled && plan_level>=3` gates the Mise UI in **Recipes**, **BookingDetail**, **Ideas**.
  Net: Mise UI is **hidden for everyone while the AI key is off**, and **appears automatically for Elite the moment Ellice
  sets `ANTHROPIC_API_KEY`** (no code change needed). Verified: Solo→403, Elite→503-when-off; UI hidden (AI off, 3/3),
  shown for Elite + hidden for Solo (AI on, 2/2). `npm run build` clean (77 modules).

## Latest session (2026-06-16, seventeenth wave — WhatsApp/email "Contact client" + menu sharing)
- Same branch `claude/determined-brahmagupta-oxnjxp` — **merge to `main` to deploy.** Builds owner
  feedback item **8** (contact client) and completes the current batch. **Backend: 2 additive `users`
  columns** (`contact_channel`, `contact_template`) via `ensure_columns`. No new env/setup. `npm run
  build` clean (77 modules).
- **`frontend/src/contact.jsx` — `<ContactClient client booking? />`**: a "Contact" button → modal
  with the chef's **template message pre-filled** (`fillTemplate` replaces `{client}/{business}/
  {event}/{date}`), **Open in WhatsApp** (`https://wa.me/<digits>?text=…`, phone stripped to digits)
  and **Open in email** (`mailto:?subject&body`). Channels shown respect the chef's preferred-channel
  setting and what the client actually has (phone/email). Returns null if the client has neither.
- **Menu sharing rides here:** the modal has an **"Attach a menu PDF"** picker (menus that have a
  `pdf_url`); choosing one appends `Here's our <title>: <origin>/uploads/…pdf` to the message. `/uploads`
  is a public StaticFiles mount, so the link opens for the client. This is how set menus reach
  **enquired** clients (Ellice's steer — no public pages).
- **Wired in:** Clients page (each client's detail card) and **BookingDetail** (Client card, passes the
  booking for `{event}`/`{date}` context). **Settings → Business** gains a **"Contacting clients"** card:
  preferred channel (both/WhatsApp/email) + the editable message template (placeholder hint). Saved with
  the business profile; `contact_channel`/`contact_template` are overlaid from the **owner** in
  `enriched_user` so staff use the business defaults.
- **Verified:** API — contact prefs persist on `PUT /auth/me`. Playwright (desktop) **10/10**: the
  Settings contact card + saved template, the Contact button on a client, the modal prefilled from the
  template, **menu PDF link appended**, the Email button, and the **WhatsApp deep link**
  `https://wa.me/447911123456?text=…` (captured via a `window.open` shim — "+44 7911 123456" → digits),
  plus the **Contact client** button on the booking detail. No console errors.

## Latest session (2026-06-16, sixteenth wave — Menu master page + booking menu dropdown)
- Same branch `claude/determined-brahmagupta-oxnjxp` — **merge to `main` to deploy.** Builds owner
  feedback item **7** (menu master page). **Backend: new `menus` table** (`create_all` makes it) + one
  additive `bookings.menu_type` column (`ensure_columns`). No new env/setup. `npm run build` clean (76
  modules). All plans (not gated) — menus are recipe-adjacent.
- **Menus page** (`pages/Menus.jsx`; route `/app/menus`; new **"Menus"** item in the Kitchen nav after
  Recipes — `doc` icon): card grid + search + New/Edit modal. Each menu = **title, menu type**
  (datalist of common types), **price/head**, **description**, **courses** (the same `{course,name,
  recipe_id,notes}` rows the booking menu uses — each dish can link a recipe sheet), an **attached
  PDF** (`api.upload`, `.pdf`) shown as an open/download chip, and a **live/archive** toggle. Cards
  show type badge, price, first dishes, the PDF link + dish count.
- **Backend:** `Menu` model (OwnedMixin) + `core.menus = crud_router(Menu, …)` registered at
  `/api/menus`; `Menu` added to admin `PURGE_MODELS` (delete-chef cascade) so no orphans.
- **New-Booking "Menu" dropdown:** `BookingForm` now also fetches `/menus` and offers a **datalist of
  menu titles** on a new "Menu" field, stored on the booking's new **`menu_type`** column (also shown
  in the BookingDetail "Event details" grid). **GOTCHA hit & fixed:** a new model column must be added
  to the **model class**, not only to `ensure_columns` — the generic `crud_router`/`to_dict` whitelist
  is built from `model.__table__.columns`, so a DB-only column silently won't save/serialize. Verified
  by API (`menu_type` came back `None` until the model got the field).
- **Sharing** (the PDF → client) is deferred to **#8**: the WhatsApp/email "Contact client" action
  will be where a menu PDF is sent to clients who've enquired.
- **Verified:** API — menu create (with courses) + list; booking `menu_type` round-trips after the
  model fix. Playwright (desktop + mobile) **11/11**: Menus nav + page, an API-made menu card + type
  badge, **UI create with a PDF attached** (card shows the PDF link), the **New-Booking Menu dropdown
  lists the menus**, and the **mobile bottom nav still shows Shopping** (the inserted nav item shifted
  the Kitchen indices — `mobileMain` updated from `[1].items[2]`→`[1].items[3]`). No console errors.
  (Several Playwright flakes were harness-only — native `<datalist>` popup intercepting clicks, the
  sticky modal header, and `is_visible()` not waiting — each ruled out against direct DOM evidence.)

## Latest session (2026-06-16, fifteenth wave — Business profile (internal) + booking service dropdown)
- Same branch `claude/determined-brahmagupta-oxnjxp` — **merge to `main` to deploy.** Builds owner
  feedback item **9** (business profile). Ellice's steer: **internal only** (chefs keep their own
  public sites/booking — no public page). **Backend: 5 additive `users` columns** (no data loss;
  `ensure_columns` adds them at boot). No new env/setup. `npm run build` clean (75 modules).
- **Settings → Business** (`pages/Settings.jsx` `SettingsBusiness`; route in `App.jsx`; new "Business"
  pill in the settings sub-nav; **owner-only** — staff see a short notice): **logo** (reuses the
  existing `avatar_url` column; saves on upload), **business description**, **services you offer**
  (editable chips), **business contact email**, **social links** (instagram/facebook/tiktok/website/
  x/youtube in a `socials` JSON dict), and a **gallery** (multi-upload → `gallery` JSON list). Logo +
  gallery save immediately on upload; the text/list fields save on the button. An **init-once `useRef`
  guard** stops an upload's `setUser` from wiping in-progress text edits.
- **New-Booking "Event type" is now a dropdown** of the chef's services (`<input list>` + `<datalist>`
  in `BookingForm`), still accepting free text so existing event types keep working. The form reads
  `user.services`, which `/auth/me` + login now overlay from the **owner** (so staff get the
  business's services too). Menu-type dropdown will join it when #7 lands.
- **Backend tidy (fixes a latent bug):** new `auth_router.enriched_user(db, user)` — `/me`, login and
  **`PUT /auth/me`** all return through it, so saving the profile no longer hands back a bare user
  object missing `plan_level`/`is_staff`/`business_name`/`services` (the old Profile save had this gap
  too). JSON fields are assigned as fresh objects on update so SQLAlchemy actually persists them.
- **Data model:** `User` gains `business_description` (Text), `business_email` (str), `services`
  (JSON list), `socials` (JSON dict), `gallery` (JSON list); `avatar_url` reused as the logo.
- **Verified:** API — `PUT`/`GET /auth/me` persists services/socials/description/email and keeps the
  overlays (`plan_level` 3, `is_staff` false). Playwright (desktop + mobile) **17/18** (the miss was a
  non-waiting toast assertion; the save was confirmed via the API — "Buffet service" + logo persisted):
  Business pill in the sub-nav, all four cards render, saved chips show, add-service + save, **logo
  upload renders**, and the **New-Booking event-type dropdown lists the services**. No console errors.

## Latest session (2026-06-16, fourteenth wave — split Settings pages + Bookings enquiry pipeline)
- Branch `claude/determined-brahmagupta-oxnjxp` — **merge to `main` to deploy.** Builds owner
  feedback items **5** (split Settings) and **6** (bookings enquiry pipeline). **Frontend only —
  no backend changes, no new env/setup for Ellice.** `npm run build` clean (75 modules).
- **Settings split into individual pages** (`frontend/src/pages/Settings.jsx` + nested routes in
  `App.jsx`): `/app/settings` is now a layout (PageHeader + a sub-nav rail) with **nested routes**,
  one page each — **Profile** (index, `/app/settings`) · **Security** (`/security`, change password)
  · **Appearance** (`/appearance`, theme) · **Membership** (`/membership`, billing + founders card)
  · **App & integrations** (`/integrations`, install/PWA + Mise status + email status + public
  enquiry link). Sub-nav = horizontal scrollable pills on mobile, a left vertical rail on `lg`
  (NavLink active state). Each sub-page fetches only what it needs (billing/ai/founders) and keeps
  the old conditionals (founders card founders-only; enquiry link non-staff Pro+ with a token;
  cancel/portal hidden for admin). Settings.jsx exports the layout (default) + `SettingsProfile /
  Security / Appearance / Membership / Integrations`; App.jsx imports them for the child routes.
  Sidebar / bottom-nav / "More" links to `/app/settings` still land on Profile (index); deep-links
  and reloads to a sub-page work via the SPA catch-all + SW network-first navigations.
- **Bookings "Pipeline" view** (`frontend/src/pages/Bookings.jsx`): a third view toggle **List ·
  Pipeline · Calendar**. Pipeline = a **4-column lead board** (`enquiry → quoted → confirmed →
  in_prep`; completed/cancelled graduate off it) — 4 cols on `xl`, 2 on `md`, stacked on mobile.
  Each card shows the **rough details the client sent** (title, date + relDays, guests, event type,
  venue, quoted price, and the enquiry `notes` block with contact / budget / message), a full-width
  **"Move to <next>"** one-tap advance button (`Mark complete` at in_prep), and **"Edit details"** →
  the existing `BookingForm` in a modal (fill in / refine as she talks to the client). Advance does
  `PATCH /bookings/{id}` `{status: next}` and updates the list in place with a toast. The **Pipeline
  toggle carries a copper count badge** of new `enquiry`-status leads needing attention. No new
  endpoints — reuses `/bookings` GET + PATCH and the existing `enquiry`-status rows from the public
  form. List view (upcoming / past / all) + Calendar unchanged. NB the public enquiry form already
  feeds these rows in; the board is just a better lens on them.
- **FAQ kept current (standing rule #3):** updated the "public enquiry form" FAQ in `Support.jsx`
  to point at **Settings → App & integrations** (the link moved there in the split) and to mention
  the new Pipeline view. No other feature capability changed, so other FAQ copy still holds.
- **Verified:** Playwright (system chromium, desktop 1280 + mobile 390), demo Elite chef, after a
  DB reseed + a fresh public enquiry → **42/42 checks**: Settings sub-nav (all 5) + each sub-page
  renders (Profile fields, Security password, Appearance theme, Membership status row once billing
  loads, Integrations app+Mise+enquiry cards) + deep-link/reload to a sub-page; Bookings Pipeline
  shows all 4 stage columns + the enquiry lead card with its rough details, the quick-edit modal
  opens, and one-tap advance moves a lead (toast + the enquiry badge clears). No console errors
  beyond the known harmless Google-Fonts cert noise. (Temp verify script removed after.)
- **Follow-on fixes (same branch — owner pointers 10 & 11):** (a) **Tastings icon is now a spoon** —
  added a `spoon` glyph to `ui.jsx` and repointed every Tastings reference (sidebar, Home module
  guide, Landing feature card, Tastings empty state, intro-film montage + app vignette) off `cup`,
  then removed the unused `cup` glyph. (b) **Modals no longer discard input on an accidental
  click-off** — the shared `Modal` dropped its backdrop-click close; it now closes only via the X or
  Escape, so clicking outside a half-filled form can't wipe it. Verified 6/6 with Playwright (spoon
  glyph wired on the Tastings nav; a backdrop click keeps the New-booking modal open *and* the typed
  value; Escape and the X still close). `npm run build` clean (75 modules).

## Latest session (2026-06-16, thirteenth wave — security hardening: SVG uploads, enquiry honeypot + rate-limits, login throttle)
- Branch `claude/wizardly-keller-06hky9` — **merge to `main` to deploy**. Knocks out the
  seventh-wave review's **item 7 security sub-items**: drop `.svg` from uploads, honeypot +
  rate-limit the public enquiry form, and a brute-force throttle on login (plus forgot-password,
  same email-spam class). **No new env vars or setup for Ellice** — works out of the box; all six
  limits are env-tunable if ever needed.
- **`.svg` dropped from `ALLOWED_UPLOAD_EXT`** (`config.py`): SVGs can carry `<script>` and uploads
  are served same-origin from `/uploads`, so a booby-trapped one opened directly = stored XSS. Chefs
  only upload photos (png/jpg/jpeg/webp/gif) + PDF receipts — SVG was never needed. Anyone trying to
  upload `.svg` now gets a friendly 422; raster/PDF unaffected. (NB the Designs studio draws inline
  SVG client-side and saves it as JSON path data — **not** an upload — so it's untouched.)
- **New tiny in-process rate limiter** (`backend/app/ratelimit.py`, stdlib only): a per-key sliding
  window in memory — `client_ip()`, `count(key, window)`, `record(key, window)`, `reset()`. The app
  runs as a single uvicorn worker so this is enough; **if we ever run multiple workers, move the
  store behind Redis** (shared window). `client_ip` reads the first `X-Forwarded-For` entry (Render's
  real client IP) and falls back to the socket peer for local/dev. The read-then-write pair lets each
  caller choose what counts (enquiry counts every accepted submission; login counts only failures).
- **Public enquiry form hardened** (`routers/public.py` + `pages/PublicEnquiry.jsx`): it creates a
  booking *and* emails the chef with **no login**, so it's a spam magnet once the link is in a bio.
  Two layers — (1) a **honeypot**: a hidden off-screen `company` field real users never see; any
  submission that fills it gets a **silent 201** (don't tip the bot off) and **creates nothing**;
  (2) a **per-IP rate limit** (`ENQUIRY_RATE_MAX=5` per `ENQUIRY_RATE_WINDOW=600`s → 429 after).
  Both sit *after* the invalid-token 404, so the costly booking+email path is what's protected.
- **Login brute-force throttle** (`routers/auth_router.py`): **only failed** sign-ins from an IP
  count (`LOGIN_RATE_MAX=10` per `LOGIN_RATE_WINDOW=300`s); once over the cap even a correct password
  is refused with 429 until the window slides — a guesser can't grind past the wall, but a normal
  user (or a shared office IP) who signs in correctly is never penalised.
- **Forgot-password throttle** (same wave, related — same unauthenticated-email-spam class):
  capped per IP (`FORGOT_RATE_MAX=5` per `FORGOT_RATE_WINDOW=900`s, 429 after); the deliberate
  no-account-enumeration generic 200 is preserved for unknown emails.
- **Verified:** backend via FastAPI TestClient — **22 checks** (`.svg` 422 / `.png` 201; honeypot
  silent-201 + no booking, real enquiry creates one; enquiry 5-then-429 + other IP unaffected; login
  10-fails-then-429, correct-pw-on-blocked-IP 429, fresh IP 200, 9-fails-then-correct-pw 200 i.e.
  successes don't count; forgot 5-then-429 + unknown-email generic 200; the ratelimit primitive).
  Playwright (system chromium, demo chef's enquiry link) — **7 checks** (form renders, honeypot input
  + label both parked off-screen, real submit → Thank-you + exactly one new booking, no real console
  errors). `npm run build` clean (75 modules). Only console noise = the known harmless Google-Fonts
  cert error. (Temp verification scripts were removed after — nothing left in the tree.)
- **Review item 7 now partly done** — remaining smaller suggestions: OG/social-preview meta tags,
  ICS calendar feed, CSV export (clients/finance), admin SQLite-backup download. (Item 6 — set
  `AI_MODEL=claude-sonnet-4-6` when Mise goes live — is still the cheap env-only next step.)

## Previous session (2026-06-16, twelfth wave — onboarding timezone + block-out, delete-chef cascade)
- Branch `claude/zen-johnson-y5jrrv` — **merge to `main` to deploy**. Knocks out the seventh-wave
  review's next two items: **3 (call slots: no block-out + BST drift)** and **4 (delete_chef
  orphans)**.
- **Onboarding slots pinned to Europe/London (BST bug fixed):** slot times were treated as naive
  UTC, so a "09:00" label was compared to the 3-hour booking lead as if it were 09:00 UTC — 1h
  off during British Summer Time. Now `routers/onboarding.py` builds each slot as a
  `ZoneInfo(config.ONBOARDING_TZ)`-aware instant (`_slot_instant`) and iterates **local** dates
  (`_today_local`), so labels + lead-time stay correct through the BST/GMT switch. New
  `config.ONBOARDING_TZ` (default `Europe/London`); **`tzdata` added to requirements** so the zone
  is always present regardless of host base image. Zoom meetings now also send `timezone` so the
  created call matches the local slot.
- **Admin block-out controls (holidays / days off / single slots):** new **`BlockedSlot`** model
  (a row with empty `start_time` = whole day off; a `HH:MM` = one slot). New admin endpoints
  (`admin.py`, admin-gated): `GET /admin/availability` (a grid of every business day in the
  horizon with each slot's state open/booked/blocked/past + the future "time off" list),
  `POST /admin/availability/block` `{date, start_time?}`, `DELETE /admin/availability/block/{id}`.
  `available_slots` (the client booking source) now subtracts blocked days/slots, so blocking
  instantly removes them from the booking page; `book_session` re-validates against it (can't book
  a blocked slot). Admin horizon `ONBOARDING_ADMIN_DAYS_AHEAD` (21d) is longer than the client's
  14d so Ellice can plan ahead; a date-picker blocks holidays further out still.
- **Frontend:** new **`AvailabilityPanel`** at the top of **Admin → Onboarding** (`pages/Admin.jsx`):
  a per-day grid of slot chips (click open↔blocked), a "take the whole day off" day toggle, a
  holiday date-picker, and a "Scheduled time off" chip list with remove buttons. On-brand
  (gold/red states, dark theme), mobile-friendly (scrolls). **GOTCHA re-confirmed: the API helper's
  delete method is `api.del(...)`, NOT `api.delete` (undefined)** — bit me once; all four delete
  calls use `api.del`.
- **delete_chef now cascades (no orphans):** `OWNED_MODELS` (14 tables) → **`PURGE_MODELS` (24
  tables)** — adds Appointment, Shift, PackingList, Supplier, SupplierPrice, Quote, ActivityLog,
  OnboardingSession, FounderFeedback, SupportTicket. It now also gathers the chef's **staff
  logins** (`User.owner_id == chef.id`), purges every user-keyed row for the owner *and* their
  staff ids (`user_id.in_(ids)`), then deletes the staff users, then the owner. (`BlockedSlot` is
  platform-level, not per-chef — untouched.)
- **Verified:** backend via FastAPI TestClient — **23 checks** (tz helpers BST/GMT, lead-time
  filters the right slots in summer, availability grid states, block/unblock single slot + whole
  day, blocked slots hidden from client booking, past-date/non-slot-time 422s, delete cascade
  empties all 24 tables + staff + staff-owned tickets while a bystander chef's data survives).
  Playwright (system chromium, desktop) — **12 checks** (panel renders + Europe/London badge, 171
  open slots, block a slot → blocked + time-off chip, reopen → cleared, whole-day off + restore,
  holiday via date-picker persists across reload, remove). `npm run build` clean (75 modules). Only
  console noise = the known harmless Google-Fonts cert errors.
- **No new env/setup for Ellice** — works out of the box. `ONBOARDING_TZ` is overridable but
  defaults to Europe/London; `ONBOARDING_ADMIN_DAYS_AHEAD` tunes the admin grid length.
- **Follow-up tweaks (same session, after Ellice tried it — already merged to `main`):** at her
  request the bookable window was **widened to 08:00–20:00 (8am–8pm)** — 13 slots/day, first 08:00,
  last 20:00 — and the calendar **opened to Mon–Sun** (Sunday added). Both are config defaults in
  `config.py`: `ONBOARDING_DAY_START=8` / `ONBOARDING_DAY_END=21` (range end is exclusive; 21 ⇒
  last slot 20:00) and `ONBOARDING_WEEKDAYS={0..6}`. NB the verification numbers above (171 open
  slots; "Mon–Sat 09:00–17:00" in older notes) predate these — the live grid is now Mon–Sun
  8am–8pm. Commits `a697252` (hours) + `4704ac6` (Sunday) on top of the wave commit `b70cb1f`.

## Previous session (2026-06-14, eleventh wave — password reset + Terms/Privacy pages)
- Branch `claude/pensive-clarke-eirbkc` — **merge to `main` to deploy**. Knocks out the two
  highest-priority gaps from the seventh-wave review: **item 1 (no password reset)** and
  **item 2 (no Terms/Privacy)**.
- **Password reset — two paths (admin-now, email-when-SMTP-on):**
  - **Admin reset (works today, no SMTP needed):** Admin → Chefs → click a chef → new
    **"Reset password"** block in the modal. Type a password *or* hit **Generate** for a
    temporary one; the new password is shown **once** in a copyable box for Ellice to relay,
    then the chef changes it in Settings. Endpoint `POST /admin/chefs/{id}/set-password`
    (admin-only) → `{password, generated}`. This is the locked-out-chef recovery path.
  - **Self-service email flow (lights up once SMTP is set):** login page now has a
    **"Forgot password?"** link → `/forgot-password` → `POST /auth/forgot-password`
    (deliberately generic response — **no account enumeration**; mints a 2-hour token and
    emails `{APP_URL}/reset-password?token=…`). `/reset-password` page → `POST
    /auth/reset-password` (validates token + expiry, **single-use**, clears it).
  - **No-SMTP fallback UX:** with email off, the forgot-password page tells the user to email
    **support** instead of promising a link. Both that page and the legal pages read
    `GET /auth/config` → `{email_enabled, support_email}`.
  - **Data:** new `users.reset_token` / `reset_token_expires` columns (additive
    `ensure_columns` migration, same pattern as prior waves). These are **stripped from every
    User serialization** — `auth_router.USER_EXCLUDE`, `admin.USER_EXCLUDE`,
    `team.STAFF_EXCLUDE` — so tokens never leak in `/auth/me`, `/admin/chefs`, or staff lists.
- **Legal pages:** `/terms` + `/privacy` (new `frontend/src/pages/Legal.jsx`, exports `Terms`
  + `Privacy` off one shared layout). Plain-English, **UK-oriented** (England & Wales law, UK
  GDPR + ICO, Stripe billing, and a **food-safety / allergen / Natasha's-Law disclaimer** that
  the chef stays responsible — important for a catering tool). Contact email is pulled live
  from `/auth/config`. **Linked from the landing footer and the register form** ("By creating
  an account you agree to…"). Copy edits → bump `UPDATED` ("Last updated 14 June 2026") in
  Legal.jsx.
- **⚠️ ACTION for Ellice:**
  1. The ToS/Privacy are solid **templates, not legal advice** — have a solicitor review them
     and add registered business details / a postal address before charging real cards in anger.
  2. The email reset link won't actually send until **SMTP_\* env vars** are set on Render;
     until then use the admin-side reset. Also set **`SUPPORT_EMAIL`** to a monitored inbox
     (it still defaults to `ADMIN_EMAIL`) so the "contact support" fallback reaches someone.
     **(2026-06-15:)** Email is now wired through **Resend** from `command@thecreatistecatering.com`.
     M365 was a dead end (shared mailbox + GoDaddy federation); then Render turned out to **block
     outbound SMTP** (timed out), so `mailer.py` was switched to Resend's **HTTP API** (set
     `RESEND_API_KEY`). Domain verified in Cloudflare. See **"Email & Domain Infrastructure"** for
     the full constraints (Cloudflare account, single-SPF rule, why SMTP can't be used).
     **✅ Verified live 15 Jun** — first password-reset email delivered (landed in junk at first;
     new-domain reputation, will warm up). Added a **DMARC** `v=DMARC1; p=none` TXT at Cloudflare.
     **Rotated** the Stripe live key, Stripe webhook signing secret, `ADMIN_PASSWORD`, and the
     first Resend key (all were briefly visible on-screen during setup).
- New routes are public (outside `/app`); SPA catch-all + SW network-first navigations already
  serve them. `/auth/` and `/admin/` are in the offline `NO_QUEUE`, so these flows fail fast
  offline (correct — they need a connection).
- **Verified:** backend via FastAPI TestClient — 24 checks (config, register hides secrets,
  forgot-password generic + no-enumeration, token persisted/single-use/expired-reject, admin
  generate/set/short-pw/non-admin-403/404, `/auth/me` + chef list hide reset fields) + the
  additive migration adds both columns idempotently. Playwright (system chromium, desktop):
  login "Forgot password?" link, forgot→contact-support fallback + support email, reset
  with/without token, register legal links, Terms (allergen/Natasha + support email) +
  Privacy (ICO/UK GDPR/processor) render, footer links, admin Generate + Set reveal a copyable
  password. Only console noise = the known harmless Google-Fonts cert error. `npm run build`
  clean (78 modules).

## Previous session (2026-06-14, tenth wave — copy reword across film + public site, voiceover re-rendered)
- Branch `claude/inspiring-hopper-tc8hhw` → **merged to `main`** (clean fast-forward; main
  now at `92c2016`). Live on the next Render build from `main`.
- **Wording changes Ellice asked for** (two she chose from options I offered):
  - Intro film **gap scene**: "your prep days" → **"your days of chaos"** (her pick);
    "calm" → **"clear"** ("one clear, beautiful command centre").
  - Intro film **CTA**: "command of your craft" → **"command of your kitchen"**.
  - "calm" → "clear" everywhere else it described the product: intro **app scene**
    ("All clear — all in one screen") + **Dashboard** empty-state ("Nothing pending.
    You're all clear.").
  - **Mise line** (everything scene) expanded: "…your AI sous-chef (as in mise en place,
    **so everything is set up and put into place for you**)" — caption + speech.
  - **Public nav headers** (`pages/Landing.jsx`): "The intro" → **"Intro"**;
    "Why Creatiste" → **"Why Us?"**.
  - Deliberately **left** `Landing.jsx` "Built around real prep days — shop runs, van
    packs…" untouched (different line; "prep day" is used positively across the brand).
- **Single source of truth honoured**: every change edited BOTH `caption` and `speech` in
  `frontend/src/vo-script.json` so captions and audio can't drift; the duplicated visible
  lines in `introfilm.jsx` (SceneGap "Built by a caterer…", SceneCta "Take command of your
  kitchen") were updated to match.
- **Voiceover RE-RENDERED & shipped** (what kept audio == captions): Ellice ran
  `scripts/render_voiceover.py` locally again (Mac; sandbox still can't reach
  `api.elevenlabs.io`), kept the **default Alice** voice (`Xb7hH8MSUJpSbSDYk0k2`,
  `eleven_multilingual_v2`), then uploaded the regenerated **`vo.mp3`** (~1.27 MB, up from
  1.25 MB — narration is longer now) + **`vo.json`** via the GitHub web UI onto the branch;
  I fast-forwarded `main`. **Takeaway: any future caption edit needs a matching re-render**
  (edit `vo-script.json` → run the script on a machine with internet → upload both files).
  This session the key was typed only in Ellice's own Terminal (not pasted in chat).

## Previous session (2026-06-14, ninth wave — intro-film voiceover rendered & shipped)
- Branch `claude/youthful-brahmagupta-9wsed8` → **already merged to `main`** (main at
  `ca01215`); the recorded voiceover goes live with the next Render build from `main`.
- **The eighth wave's awaited step is done — the ElevenLabs render shipped.** Ellice ran
  `scripts/render_voiceover.py` with her key; the produced files are committed in
  `frontend/public/`: **`vo.mp3`** (~1.22 MB, 128 kbps) + **`vo.json`** (7 contiguous cues
  hook1→hook2→welcome→everything→gap→app→cta, `dur` 78.16s). The intro film now runs
  **audio-first** (the Alice voiceover is the master clock); browser TTS stays as the no-file fallback.
  - Voice = **Alice**, ElevenLabs `voiceId Xb7hH8MSUJpSbSDYk0k2`, model `eleven_multilingual_v2`
    (en-GB female — matches the seventh-wave "option B, not her own voice" call). To change the
    voice later: `--list-voices` → set `ELEVENLABS_VOICE_ID`, re-render, re-upload both files.
- **GOTCHA for any future render — the sandbox CANNOT reach `api.elevenlabs.io`**: the
  environment's network egress allowlist blocks it (`403 Host not in allowlist`), exactly as the
  script header warns. So the render must run somewhere with internet. The path used this session:
  Ellice (Mac, no Python) installed python.org Python + ran its "Install Certificates.command",
  downloaded the repo ZIP, ran `python3 scripts/render_voiceover.py`, then **uploaded the two
  files via the GitHub web UI** onto the dev branch — I fast-forwarded `main` to it (clean ff, no
  conflicts). Alternative (not used): add `api.elevenlabs.io` to the env's egress allowlist + start
  a fresh session, then it renders in-sandbox with no local steps.
- **Security:** the ElevenLabs API key was pasted in chat — Ellice advised to rotate it in the
  ElevenLabs dashboard now that the render is done.

## Previous session (2026-06-13, eighth wave — intro film: recorded voiceover + film polish)
- Branch `claude/gallant-ramanujan-vumagq` — merge to `main` to deploy.
- **Acted on last session's review item 5 (the "slideshow + robotic voice" niggle).**
  Ellice chose **option B — a one-time ElevenLabs render** (not her own voice) for
  the ~70s voiceover. The film engine is rebuilt to be **audio-first** while keeping
  browser TTS as a no-file fallback, plus the requested polish.
- **`frontend/src/introfilm.jsx` rebuilt:**
  - When a recording is present (`frontend/public/vo.mp3` + `vo.json` cue points),
    **the audio is the master clock**: a rAF loop reads `audio.currentTime`, advances
    scenes as it crosses each cue, drives the progress-bar fill from real time, and
    ends the film on the audio's `ended`. Seeking sets `audio.currentTime`; pause/
    resume just pause/resume the element (no per-scene restart). Mute toggles
    `audio.muted`.
  - With no recording it falls back to the **exact previous engine** (per-scene
    timers + SpeechSynthesis, "wait for both timer and voice" gating). So the site
    works with or without the render — nothing breaks until Ellice produces the file.
  - **Crossfades + Ken Burns**: scene cuts cross-dissolve via two stacked layers
    (`.if-cross-in`/`.if-cross-out`) and the incoming layer gets a slow `.if-ken`
    drift (CSS in `index.css`, reduced-motion-aware). Applies in both modes.
  - **New 7th scene — app-UI vignette** (`SceneApp`): a stylised mini dashboard
    (brand header, sidebar, stat cards "3 events / 12 tasks / £4.2k", booking rows)
    that animates in, so the line "one command centre" pays off with the real screen.
    Order: hook1, hook2, welcome, everything, gap, **app**, cta (counts now "/ 7").
- **Single source of truth for narration: `frontend/src/vo-script.json`** — every
  scene's `caption` + `speech` + fallback `dur`, keyed. The film imports captions
  from it; the render script reads `speech` from it. So **on-screen captions and the
  recorded audio can never drift apart**. (Edit copy here, not in the component.)
- **`scripts/render_voiceover.py`** — the one-time render (stdlib only, no pip deps):
  reads `vo-script.json`, calls ElevenLabs **with-timestamps**, writes
  `frontend/public/vo.mp3` + `vo.json` (per-scene cues computed from the character
  timestamps). Ellice runs it **locally** (needs internet, not the sandbox):
  `export ELEVENLABS_API_KEY=sk_…` then `python scripts/render_voiceover.py`.
  Optional `ELEVENLABS_VOICE_ID` (default Alice, a warm en-GB female; override with
  her own — `--list-voices` prints account voices + IDs) and `ELEVENLABS_MODEL`.
  `--dry-run` previews the script with no API call. **Then commit both produced
  files.** Delete them to revert to TTS.
- **`frontend/sw.template.js`**: the service worker now **bypasses `.mp3`/range
  requests** so the voiceover streams natively (caching 206 partials breaks media
  seeking). The film is public-marketing, deliberately **not** precached — the
  offline target is the installed `/app`, which never needs it.
- **DO NOT commit a placeholder `vo.mp3`** — it would ship a wrong/silent voice.
  (For verification I generated a synthetic clip into `dist/` only, which is
  gitignored.) Awaiting Ellice running the render with her chosen ElevenLabs voice;
  until then the film uses the TTS fallback exactly as before.
- Verified 15/15 with Playwright (system chromium) against `vite preview` (the film
  is a static landing feature — no backend needed), desktop + 390px: **audio mode**
  (poster shows real 0:13, audio drives all 7 scenes + fill, app vignette renders,
  ends on audio end, seek/pause/resume, Ken Burns layer present) and **fallback mode**
  (recording removed → poster shows 1:21 estimate, `if-fill` timer engine drives
  progress, seek + timer-driven end card), no console errors beyond the expected
  vo.json 404 on the fallback probe (and the known harmless Google-Fonts cert error).

## Previous session (2026-06-13, seventh wave — full platform review + "mise en place" copy)
- Branch `claude/adoring-davinci-9pfah3` — merge to `main` to deploy.
- **Mise now explains its own name at a glance** everywhere it's described (Ellice's
  request): Landing feature card, Home module-guide bubble, Support FAQ ("What is
  Mise?"), Settings card, BookingDetail AI card, intro-film montage caption (speech
  track says it phonetically: "Meez … meez-on-plass"), ai.py SUPPORT_SYSTEM knowledge,
  README. Standard wording: "Named for/after mise en place — everything in its place
  before service." Plan-JSON feature bullets deliberately untouched (they live in the
  DB; a code change wouldn't roll forward and could clobber live pricing edits).
- **Full review delivered in-chat.** Top findings (status as of 16 Jun: 1, 2 ✅ 11th wave;
  3, 4 ✅ 12th wave; 5 ✅ waves 8–10; 7's **security** sub-items ✅ 13th wave — **next unactioned:
  6, then the rest of 7**):
  1. ✅ **DONE (11th wave)** — password reset built: admin set/generate in the chef modal +
     self-service email flow (now sending live via Resend).
  2. ✅ **DONE (11th wave)** — Terms + Privacy live at `/terms` `/privacy`, linked from the
     footer + register form. (Templates — still want a solicitor's review before relying on them.)
  3. ✅ **DONE (12th wave)** — onboarding slots pinned to **Europe/London** (BST drift fixed) +
     admin block-out controls (days off / holidays / single slots) in Admin → Onboarding.
  4. ✅ **DONE (12th wave)** — `delete_chef` now cascades: clears all 24 user-keyed tables +
     the chef's staff logins, no orphans left.
  5. ✅ **DONE (waves 8–10)** — recorded ElevenLabs voiceover shipped, audio-first engine. Orig: keep the React scene
     engine, replace browser TTS with a **recorded ~70s voiceover MP3** (Ellice's own
     voice, or a one-time ElevenLabs render) put in `frontend/public/`, drive scene
     advance/seek from `audio.currentTime`, keep TTS only as no-file fallback; add
     crossfades/Ken Burns drift + an animated app-UI vignette scene. Awaiting Ellice's
     choice of voice source before building.
  6. When Mise goes live, consider `AI_MODEL=claude-sonnet-4-6` (~5x cheaper than Opus,
     fine for Mise's structured-JSON jobs) — it's just an env var.
  7. ✅ **DONE (18th wave)** — smaller suggestions all cleared: ~~OG/social-preview meta
     tags~~, ~~ICS calendar feed of bookings/tastings~~, ~~CSV export (clients/finance)~~,
     ~~admin SQLite-backup download~~ (18th wave), ~~rate-limit/honeypot the public enquiry
     form~~ ✅ 13th wave, ~~drop `.svg` from ALLOWED_UPLOAD_EXT~~ ✅ 13th wave (also added a
     login + forgot-password brute-force/spam throttle). The 18th wave also added a
     trial-ending reminder email + self-serve plan switching (off Ellice's list).

## Previous session (2026-06-12, sixth wave — offline mobile app (PWA) + Stripe hardening)
- Branch `claude/magical-planck-l54gva` — merge to `main` to deploy.
- **The platform is now an installable mobile app (PWA) that works fully offline.**
  No app store needed: chefs install from the browser (Android/desktop: "Install app";
  iOS: Share → Add to Home Screen — instructions + an Install button live in
  Settings → "Use it as an app"). Architecture (three layers):
  - `frontend/sw.template.js` + a tiny inline Vite plugin (`vite.config.js`) emit
    `dist/sw.js` at build time with the hashed asset list inlined → the app shell
    (JS/CSS/icons/manifest) is precached and the app opens with zero connection.
    The SW **never touches `/api/`**; navigations are network-first (so site updates
    flow to the app over the cloud whenever it's online), `/uploads/` + Google Fonts
    are stale-while-revalidate.
  - `frontend/src/offline.js` — the data layer. IndexedDB `gets` store caches every
    GET response (key = API path incl. query string); `outbox` store queues offline
    mutations and replays them FIFO on reconnect (last write wins). Offline writes
    are applied **optimistically** to the cached lists (generic for all crud_router
    shapes: POST append w/ `tmp-…` id, PATCH/PUT merge, DELETE remove, plus the
    shopping/packing `/toggle` fast paths and `/bookings/{id}/workspace.booking`).
    After a queued create syncs, `adoptRealId` rewrites any queued follow-up edits
    + cached copies from the temp id to the server id. Server-rejected items (4xx)
    are dropped with a red toast; network failures stop the replay until next time.
  - `frontend/src/api.js` — same `api.*` surface for every page, now network-first
    with cache fallback (GET) / queue fallback (mutations). `NO_QUEUE` list = flows
    that genuinely need a connection (auth, billing, AI, admin, onboarding slots,
    founders, uploads, public) — they fail fast with a friendly `.offline` error.
  - UX: amber/copper **offline chip** (App.jsx `OfflineChip`) shows offline state +
    pending count + syncing; on sync a toast fires and `<Outlet key={syncEpoch}>`
    remounts the current page so optimistic copies swap for server records. Logout
    warns if unsynced changes exist and clears IDB (shared devices). Login primes
    the `/auth/me` cache so the installed app can boot offline; an offline boot
    no longer clears the token.
  - Assets: `frontend/public/manifest.json` (start_url `/app`, standalone, brand
    black) + icons generated by `scripts/make_icons.py` (flame mark via Playwright
    screenshot — icons are checked in, rerun only if the brand changes). iOS meta
    tags in `index.html`. **Wrap-in-Capacitor later if Ellice wants store listings.**
- **Stripe integration hardened** (`routers/billing.py`):
  - NEW `/billing/confirm` — success_url now carries `session_id={CHECKOUT_SESSION_ID}`;
    Onboarding.jsx confirms the session server-side on return, so activation works
    instantly **even with no webhook configured** (metadata user check + payment_status).
  - Webhook now also handles `invoice.paid` (renewals recorded as Payment rows,
    reactivates suspended accounts; `subscription_create` invoices skipped — checkout
    already recorded those) and `customer.subscription.updated` (past_due/unpaid →
    suspended, canceled → canceled, active → restores). `_activate` is idempotent on
    `Payment.reference` so webhook + confirm can both fire safely.
  - NEW `/billing/portal` (Stripe customer portal: card/invoices/receipts) — button in
    Settings → Membership when `has_stripe_customer` (added to `/billing/status`).
    NOTE: portal needs one-time activation in Stripe Dashboard → Settings → Billing →
    Customer portal, else the endpoint returns Stripe's error.
  - Cancel with Stripe = `cancel_at_period_end` (keeps access until the paid period
    ends; webhook flips status later). Demo mode (no key) unchanged everywhere.
  - **To go live Ellice sets on Render:** `STRIPE_SECRET_KEY` (sk_live_… or sk_test_…
    first) and `STRIPE_WEBHOOK_SECRET` (whsec_… from Dashboard → Developers →
    Webhooks → Add endpoint `https://<domain>/api/billing/webhook`, events:
    `checkout.session.completed`, `invoice.paid`, `invoice.payment_failed`,
    `customer.subscription.updated`, `customer.subscription.deleted`).
- **Mise**: code verified ready — model `claude-opus-4-8` is current, all endpoints
  degrade gracefully (503 with instructions) without the key. Switching it on is
  purely: Render → Environment → add `ANTHROPIC_API_KEY` → save (auto-redeploys).
  Same moment also lights up admin "Summarise with AI" + the support chat helper.
- Verified: 17/17 Playwright offline e2e (login → SW controls page → **server killed
  + offline emulation** → shell boots, recipes from IDB, offline create + shopping
  toggle, chip counts, reconnect → sync toast → exactly one server record, UI swaps
  temp copy); 17/17 Stripe API tests (webhook lifecycle incl. idempotent replay,
  renewal/failed/recovered/deleted, confirm + portal guards, demo-activate blocked
  when live); demo mode + Settings cards (desktop + 390px) + Mise 503s re-verified.
- Offline limits (by design, v1): no file uploads / AI / payments offline; conflict
  policy is last-write-wins; first offline boot needs one prior online login.
- Addendum (same session, after launch-night setup with Ellice): Home module guide
  gained a 22nd bubble — **Mobile app** (Help & housekeeping, new `mobile` icon in
  ui.jsx, every plan, staff included → counts now 22 owner / 20 staff) explaining
  install + offline + sync, CTA → Settings. Ellice completed the live setup herself:
  merged to main (PR #1), created a **dedicated Stripe account "Creatiste Command"**
  under her Stripe Organisation (separate from the Studios/SimplyBook account — its
  sk_live key + webhook + customer portal all configured per the in-chat walkthrough).
  ANTHROPIC_API_KEY deliberately deferred until first paying chef (cost reasons) —
  Mise stays gracefully disabled meanwhile.

## Previous session (2026-06-12, fifth wave — tier comparison table + portal Home guide)
- Branch `claude/determined-carson-cogamv` — merge to `main` to deploy.
- **Tier comparison table** on the public landing page (`pages/Landing.jsx`,
  `#compare` inside the `#pricing` section): tick/✗ matrix so visitors can compare
  memberships at a glance. 24 rows in 4 groups (Plan & run events / Kitchen &
  shopping / Business & money / Team & the edge); each row is `[benefit, min plan
  level]` in the `COMPARE` const — **levels mirror the real server gating** (1 Solo,
  2 Pro, 3 Elite; quotes/team/Mise=3, clients/tastings/orders/routes/suppliers/
  designs/finance/enquiry=2). Plan names/prices/trial copy stay live from
  `/billing/plans`; only the matrix rows are hardcoded — if Ellice changes what a
  tier includes, update `COMPARE` too. Pro column highlighted + "Most popular";
  tfoot = onboarding fee + Choose CTAs; ticks have `sr-only` Included/Not included;
  mobile h-scrolls (min-w 620px table in overflow wrapper).
- **Portal Home — module guide** (`pages/Home.jsx`, now the `/app` index route):
  21 circular module "bubbles" in 4 groups (Run the operation / In the kitchen /
  Grow the business / Help & housekeeping). Hover (or keyboard focus) = floating
  blurb tooltip; click = guide modal: what it is, "Why it earns its place" (3 ticks),
  "How to use it well" (numbered steps), gold "Chef's tip", plan badge + "Open X"
  CTA that navigates. Plan-locked bubbles (below user's level) show a lock chip,
  dimmed icon, and the modal swaps in an upgrade banner + "See membership options"
  → /app/settings (content still visible = upsell). `ownerOnly` modules
  (Finance/Quotes) hidden from staff, mirroring the sidebar. All copy lives in the
  `GROUPS` const in Home.jsx — edit there to reword any module guide. Stagger
  entrance via `.bubble-in` (index.css). Tooltip is `z-[45]` — above the fixed
  sidebar (z-40, was clipping left-column tooltips), below modals (z-50).
- **Dashboard moved** `/app` → `/app/dashboard` (Home took the index). Sidebar:
  Home (icon `home`) then Dashboard (new `pulse` icon in ui.jsx). Mobile bottom nav
  unchanged (Dashboard/Bookings/Tasks/Shopping) — `mobileMain` indices in App.jsx
  updated for the inserted Home item; Home reachable on mobile via brand-logo tap
  (→ /app) and the More sheet. All existing `navigate('/app')` flows (login,
  onboarding success, founders tour first login) now land on the guide — intended.
- Verified with Playwright (desktop + 390px, dark + light): tick matrix counts
  Solo 9 / Pro 19 / Elite 24 of 24, tfoot CTAs, mobile h-scroll; 21 bubbles for
  elite owner / 10 locks on Solo / 19 bubbles for staff; hover tooltip, modal
  content, CTA navigation, locked modal → settings; bottom nav + More sheet; no
  console errors.

## Previous session (2026-06-12, fourth wave — landing intro film + hook sections)
- **Embedded intro film** on the public landing page (`frontend/src/introfilm.jsx`,
  branch `claude/nice-tesla-az74mn`): a 6-scene, ~70s animated brand film that looks
  and behaves like a video player (poster + play button, segmented click-to-seek
  progress, pause/resume, restart, mute) but is pure React/CSS — no video file to
  host, crisp at any size, always on-brand. **Warm female voiceover** via the
  browser's SpeechSynthesis: `pickVoice()` prefers female en-GB voices (Sonia/Libby/
  Kate/"Google UK English Female"…), rate .95/pitch 1.06; speech text spells the
  brand phonetically ("Cree-ay-teest") so every engine pronounces it right, captions
  show the real spelling and run always (graceful fallback where TTS is missing —
  sound icon dims, scenes advance on timers). Scenes: hook questions ("Have you ever
  been in a position where…"), exact welcome line Ellice specified ("…the
  comprehensive management platform and one-stop shop designed for chefs, caterers
  and all culinary professionals"), feature montage, chaos→"one command centre" gap
  story, CTA end-card → /register. Scene timing waits for BOTH the per-scene timer
  AND utterance end (8s safety cap); pause cancels speech and resume restarts the
  current scene so voice/motion stay in sync; `.if-*` keyframes live in index.css.
- **Landing page additions** (`pages/Landing.jsx`): hero now has "Watch the intro ·
  1 min" → `#film` section (dark, framed); new `#why` section = 4 "Have you ever…?"
  hook cards (each pain → how the platform answers it) + "The gap we fill" panel
  ("You were trained for the pass — not the paperwork"); nav links The intro / Why
  Creatiste / Pricing. New icons in ui.jsx: play/pause/replay/sound/soundOff.
- **GOTCHA — never use Tailwind `text-base` in this repo**: the theme defines a
  *colour* token named `base`, so Tailwind emits BOTH font-size and colour rules for
  `text-base` and the colour (= page background!) wins → invisible text. Existing
  uses survive only because an explicit text-colour class happens to sort later.
  Use `text-[16px]` instead. (Bit the film twice via `sm:`/`md:` variants.)
- Verified with Playwright (desktop + 390px mobile, dark + light themes): poster →
  play → captions/scene visuals per scene, seek via segments, pause/resume, mute
  toggle, end-card CTA → /register, hooks/gap/pricing sections render, no console
  errors. NOTE: headless chromium has no TTS voices — voiceover needs a quick
  listen on a real device after deploy (Chrome/Edge/Mac/iOS all ship female voices).

## Previous session (2026-06-12, third wave — onboarding calls, 5-day trial, badges)
- **Verification-first access**: every new account (founder or standard) must book a
  **video onboarding session** and have Ellice mark it complete before the workspace
  opens. Register → status stays `pending` → /onboarding shows a slot picker (Step 1
  of 2) → booked card with join link → on completion (`Admin → Onboarding`) the user
  gets `users.onboarded_at` and the **5-day free trial** starts right then
  (DEFAULT_TRIAL_DAYS=5; boot migrates old 3→5). Gate enforced server-side in
  `auth._owner_active` + client-side in RequireActive; pre-existing active/trialing
  users are grandfathered at boot (onboarded_at = created_at).
- **Booking system** (`routers/onboarding.py`, `frontend/src/booking.jsx`):
  Mon–Sat 09:00–17:00 slots (**now Mon–Sun 08:00–20:00 — see 12th wave**), 45 min, 14-day horizon, 3h lead, global calendar
  (everyone books Ellice), double-book → 409, rebook replaces, cancel endpoint,
  emails to client + SUPPORT_EMAIL. Video link per session: **Zoom** auto-created
  when ZOOM_ACCOUNT_ID/CLIENT_ID/CLIENT_SECRET set (server-to-server OAuth);
  `MEETING_URL` env = fixed personal room; default = unique **Jitsi Meet** room
  (free, zero setup, works in demo).
- **Admin → Onboarding tab**: Ellice's call calendar (upcoming grouped by date +
  past), session modal with join link, Complete (= verify & start trial)/no-show/
  cancel, notes + pasted transcript, **"Summarise with AI"** → Claude key points
  (summary/key points/action items/feature requests/sentiment) stored on the
  session (`ai_summary`); 503 without ANTHROPIC_API_KEY.
- **Founders day-5 = a call now**: check-in modal leads with a slot picker
  (kind=checkin, founders-only) + the 3 written questions as optional prep;
  booking the call or sending the form clears the nag; booked call shown in
  Settings founders card + admin Founders/Onboarding tabs. days_in counts from
  onboarded_at (trial start).
- **Founders invite page badges**: perks are now structured {icon,title,text}
  badge cards ("Founders only" chips) incl. new **Testimonial spotlight** (logo on
  site + direct link to their business as advertising) + "How joining works"
  4-step (call-first). Old string perks migrate at boot. (Logo-wall on the public
  landing page **built in the 20th wave** — opt-in in Settings → Business, served by
  `GET /api/public/featured`; logos reuse `avatar_url`.)
- **Stripe trial billing**: checkout during trial now passes
  `subscription_data.trial_period_days` = remaining trial days → card taken at
  subscribe, first charge lands when the trial ends (auto-renews after). Demo mode
  unchanged. "No card needed" copy everywhere now says *for the trial*.
- Verified end-to-end (API + Playwright): register→pending→402 w/ booking message,
  book slot, 409 double-book, admin completes → trialing w/ +5d trial & workspace
  200, founder day-5 modal books real check-in call, AI summarize 503s gracefully,
  founders activation still £59/waived.

## Previous session (2026-06-12, second session — Founders Membership)
- Built the **Founders Membership**: a private, invite-only launch programme for the
  platform's first chefs. Developed on `claude/vibrant-newton-jah29i` — merge to
  `main` to deploy.
- How it works (all editable live in **Admin → Founders**):
  - Secret invite link `/founders/<code>` (code auto-generated at bootstrap, stored
    in `platform_settings.founders` JSON). Never linked from public pages; wrong
    code and closed programme both 404 identically. Ellice shares it by hand.
  - Limited **founding seats** (default 10). Full Elite access (`plan="founders"`,
    level 3) at a **lifetime rate** (default £59/mo vs £129 Elite) with the
    onboarding fee **waived** (default £0 vs £399). Normal 3-day trial still applies.
  - Register with `founders_code` → numbered seat (`founder_number`), gold badge in
    sidebar/Settings, founders-only activation card on /onboarding (Stripe checkout
    and demo mode both handle plan `founders`).
  - **Walkthrough onboarding**: 5-step welcome tour on first login (persisted via
    `users.tour_done`); last step sets up the day-5 catch-up expectation.
  - **Day-5 check-in** (`CHECK_IN_AFTER_DAYS=5` in routers/founders.py): modal asks
    Ellice's 3 questions (thoughts / how it benefited / what to change) →
    `founder_feedback` table + email to SUPPORT_EMAIL; snoozable per session,
    reappears until sent.
  - **Direct line**: founders' support tickets get "[Founders direct line #N]" in
    the email subject + a priority note on the Support page.
  - **Admin → Founders tab**: seats/pricing editor, copy/regenerate invite link,
    close/reopen programme (closing kills the link for good; existing founders keep
    their rate + number), member list with days-in and check-in answers (click a
    row to read). ChefModal checkbox can grandfather an existing chef in. Overview
    MRR counts founders at the founders rate.
- New files: `backend/app/routers/founders.py`, `frontend/src/founders.jsx`
  (badge + tour + check-in components), `frontend/src/pages/Founders.jsx` (invite
  page). DB: additive columns on users/platform_settings via `ensure_columns`,
  new `founder_feedback` table via `create_all` — existing DBs migrate on boot.
- Verified end-to-end with Playwright (invite → register → tour → activate →
  backdated day-5 check-in → admin reads feedback → close programme kills link).
- **Pick up here:** wire real Stripe keys + webhook (founders checkout already
  builds the right line items); then SMTP so founder check-ins/support actually
  email Ellice.

## Previous session (2026-06-12)
- Moved the project onto the owner's own GitHub + Claude Code account (the only
  thing that was on someone else's account was the old Claude history — code and
  Render were already the owner's). Nothing to "transfer": every session reads
  this file automatically, so context carries over.
- Created **`main`** as the canonical branch (copy of `claude/vigilant-volta-da1cu9`).
  Owner to do the two one-time dropdown flips — see Deployment below. Verify they're
  done before relying on a push to `main` to deploy.
- No app code changed that session — only branch reorg + notes.

## What this is
**The Creatiste Command** — a subscription SaaS platform for private chefs & caterers,
founded by Ellice Nweje (who also runs the namesake catering business, The Creatiste
Catering). Chefs pay a one-time onboarding fee + monthly subscription; Ellice is the
platform admin. Built end-to-end in Claude Code sessions; this file is the continuity
bridge between sessions.

## Deployment (IMPORTANT)
- Hosted on **Render** (web service, native Python runtime, free tier so far).
- **`main` is now the canonical branch** (created 2026-06-12 from
  `claude/vigilant-volta-da1cu9`, identical at creation). Merge/push finished work
  to `main` so the live site updates.
- One-time owner flips (each ~30s, may still be pending): Render → Settings →
  Build & Deploy → Branch → `main`; GitHub → repo Settings → General → Default
  branch → `main`. If a push to `main` doesn't trigger a deploy, the Render flip
  hasn't happened yet and Render is still watching `claude/vigilant-volta-da1cu9`.
- Build command: `pip install -r backend/requirements.txt && cd frontend && npm install && npm run build`
- Start command: `cd backend && uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- **Env vars on Render (LIVE as of 22nd wave, 2026-06-19):** `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `APP_URL`,
  `PYTHON_VERSION=3.11.9`, `DATA_DIR=/var/data` (paid Starter instance + 1 GB disk — DB survives deploys),
  `ANTHROPIC_API_KEY` + `AI_MODEL=claude-sonnet-4-6` (Mise on), `STRIPE_SECRET_KEY` + `STRIPE_WEBHOOK_SECRET`
  (live; + webhook + customer portal), `RESEND_API_KEY` + `SMTP_FROM` + `SUPPORT_EMAIL` (email via Resend),
  `CRON_SECRET` (external cron since removed — built-in scheduler covers reminders). **NB no `SECRET_KEY`
  env var is set** — the app uses the auto-generated `DATA_DIR/.secret_key`, now stable on the persistent
  disk (optional hardening: set an explicit `SECRET_KEY`).
  Optional since the 18th wave (all have safe defaults): `CRON_SECRET` (enables the
  external cron hook for reliable day-4 trial reminders), `TRIAL_REMINDER_DAYS_BEFORE`
  (default 1), `SCHEDULER_INTERVAL_HOURS` (6), `ENABLE_SCHEDULER` (1). Backup/recovery
  (22nd-wave amendments, safe defaults): `BACKUP_INTERVAL_DAYS` (7), `BACKUP_EMAIL`
  (defaults to `SUPPORT_EMAIL`), `ENABLE_BACKUP` (1), `RECYCLE_RETENTION_DAYS` (30).
  Phone notifications / Web Push (23rd wave — **off until set**): `VAPID_PUBLIC_KEY`,
  `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (a `mailto:`; defaults to `SUPPORT_EMAIL`) — generate
  with `python -m app.push --gen`. Tuning (safe defaults): `TASK_REMINDER_LEAD_HOURS` (24),
  `ENABLE_TASK_REMINDERS` (1). Needs the `pywebpush` dependency (now in requirements.txt).

## Email & Domain Infrastructure (IMPORTANT — read before any email work)
> Hard-won constraints for `thecreatistecatering.com` (Ellice supplied these after a
> long investigation). Respect them so future work doesn't redo dead ends.

**Sending app email — do NOT use Microsoft 365 / Exchange SMTP. It cannot work on this
tenant. Use a dedicated transactional email service.**
- **Why M365 SMTP is off-limits here:**
  1. `command@thecreatistecatering.com` is a **shared mailbox** (unlicensed, sign-in
     disabled, shows under `command@NETORGFT20702755.onmicrosoft.com`) → no password,
     so no SMTP credentials.
  2. The tenant is **federated to GoDaddy** (legacy provisioning; tenant id
     `NETORGFT20702755.onmicrosoft.com`) → there is **no Microsoft-side password** to do
     SMTP AUTH with, even for the licensed `enquiries@` account.
  3. Microsoft is **retiring Basic-Auth SMTP** anyway (disabled by default end of 2026,
     OAuth-only after) — password SMTP is a dead end going forward.
  ➡️ A dedicated sending service is the **correct architecture**, not a workaround.
- **Recommended service: Resend** (Brevo / SendGrid / Postmark are fine alternatives).
  - **Send over Resend's HTTP API, NOT SMTP.** Render **blocks outbound SMTP ports** —
    `smtp.resend.com:587` just times out (log: `email to … failed: timed out`). `mailer.py`
    now posts to `https://api.resend.com/emails` over HTTPS (443) when **`RESEND_API_KEY`**
    (the `re_…` key) is set, and falls back to STARTTLS SMTP only when it isn't.
  - ⚠️ **Send a real `User-Agent` header.** Resend's API is behind Cloudflare, which 403s the
    default `Python-urllib/x` UA as a bot (`error code: 1010`). `mailer.py` sets a
    `Mozilla/5.0 (compatible; …)` UA — keep it when touching the mailer.
  - **Required env vars on Render:** `RESEND_API_KEY=re_…`, `SMTP_FROM=The Creatiste Command
    <command@thecreatistecatering.com>` (reused as the API sender), `SUPPORT_EMAIL=command@thecreatistecatering.com`.
    The `SMTP_HOST/USER/PASSWORD/PORT` vars are now redundant (ignored when the API key is set).
  - Store the key as a Render **secret env var** — never hardcode, never a mailbox password.
- **DNS lives at Cloudflare (NOT GoDaddy, NOT Microsoft). Registrar is 123-Reg.**
  - ⚠️ Use the Cloudflare account on nameservers **`jill.ns.cloudflare.com` +
    `quinton.ns.cloudflare.com`**. A *dormant duplicate* Cloudflare account exists on
    `craig.ns.cloudflare.com` + `uma.ns.cloudflare.com` — editing it does NOTHING (cost
    hours). Make ALL changes in the jill+quinton account.
  - ⚠️ **SPF must be a SINGLE `v=spf1` TXT record** — never two. Combine includes. Target
    once a sender is added: `v=spf1 include:spf.protection.outlook.com include:<service-include> -all`.
    Also add the service's **DKIM** records (CNAMEs/TXT they generate). (Resend usually puts
    its SPF/return-path on a `send.` subdomain, so the root SPF may not need editing — follow
    Resend's exact records.)
  - ⚠️ Mail records must be **DNS only (grey cloud)** in Cloudflare, never proxied (orange).
- **Receiving email works today — leave as-is.** `command@` receives via M365 (MX →
  `thecreatistecatering-com.mail.protection.outlook.com`); read/reply by granting the
  licensed `enquiries@` account access to the shared mailbox. The sending service handles
  **outbound app mail only**; inbound still lands in the M365 shared mailbox.
- **Accounts:** `enquiries@…` = licensed user (Exchange Online Essentials), primary admin
  mailbox. `command@…` = shared mailbox (unlicensed), outbound via service / inbound here.
- **Out of scope (separate future project, NOT app work):** "defederating" from GoDaddy to
  take full control of the tenant (forces user password resets + a licensing move). Not
  required for the app to send or receive email.

## Brand (exact spec from Ellice — do not drift)
- Gold `#BFA987`, ivory `#FFFBF5`, true black background. Dark "signature" theme is
  default; light mode toggle in Settings (theme tokens are CSS vars in
  `frontend/src/index.css`; Tailwind maps them in `tailwind.config.js` — `copper`
  is the gold accent token name, kept for history).
- Font: **The Seasons** (Canva premium, not web-licensed) → substituted with
  **Playfair Display**. If Ellice buys the web licence, embed the real file.
- Wordmark: "THE CREATISTE" gold caps + "command" lowercase italic ivory, letters
  justified to the same width (see `Brand` in `frontend/src/ui.jsx`).

## Architecture map
- `backend/` FastAPI + SQLite (SQLAlchemy). One process also serves the built SPA.
  - `app/utils.py` — `crud_router` factory: workspace-scoped CRUD + activity audit
    log + plan gating (`min_plan`). **Workspace scoping**: staff users act on their
    owner's data via `ws_id(user)` — never use `user.id` directly in queries.
  - `app/auth.py` — roles: admin (platform owner) / chef (business owner) / staff
    (has `owner_id`). `require_active` (402 paywall, trial-aware), `require_owner`,
    `require_plan(1|2|3)` (Solo/Pro/Elite tier gates — enforced server-side).
  - Routers: core (recipes/inventory/shopping/packing/tasks/routes/appointments/
    suppliers/designs/ideas/clients), bookings (+`/workspace` aggregate), finance
    (owner-only, Pro+), quotes (owner-only, Elite, public approval links), team
    (staff CRUD, shifts, assignments, activity trail — Elite), public (no-auth
    quote + enquiry endpoints), ai (Mise; model `claude-opus-4-8`), support
    (tickets → Admin tab + SUPPORT_EMAIL), billing (Stripe or demo mode), admin.
  - `database.ensure_columns()` = additive migration for new columns; new tables
    come from `create_all`. Seed: `python -m app.seed` (idempotent, adds v2 extras).
- `frontend/` React 18 + Vite + Tailwind. `src/ui.jsx` is the design system
  (icons, Brand, Button/Card/Modal/Badge/toast). `src/App.jsx` has grouped nav with
  plan locks + staff filtering + trial banner. Public routes: `/q/:token` (quote
  approval), `/enquire/:token` (enquiry form).

## Business model (current state)
- 3-day **no-card free trial** by default (`DEFAULT_TRIAL_DAYS`, editable in
  Admin → Pricing) → then onboarding fee + first month together at activation.
- Tiers: Solo Chef £39/mo+£99, Pro Caterer £69/mo+£199, Elite Kitchen £129/mo+£399
  (all editable live in Admin → Pricing). Quotes/Team/Mise are Elite; clients/
  tastings/orders/routes/designs/suppliers/enquiry/finance are Pro+.
- **Founders Membership** (launch only): invite-only via secret link in Admin →
  Founders; limited seats; full Elite access at a lifetime rate (£59/mo, onboarding
  waived by default). Walkthrough on first login + day-5 feedback check-in. Closing
  the programme removes it permanently; founders keep their rate. See latest
  session notes above for the full mechanics.

## Logins (local/demo; live DB resets on deploy and reseeds nothing automatically —
## bootstrap creates only admin; run seed manually if demo data wanted)
- Platform admin: env `ADMIN_EMAIL`/`ADMIN_PASSWORD` (defaults in config.py).
- Seeded demo: chef@demo.kitchen / demo12345 (Elite), staff@demo.kitchen / demo12345.

## Verification pattern used in every session
Playwright (sync) against `http://127.0.0.1:8000` with the system chromium at
`/opt/pw-browsers/chromium-1194/chrome-linux/chrome` (newer downloads are blocked).
Boot: venv at `backend/.venv`; `setsid nohup .venv/bin/uvicorn app.main:app --host
0.0.0.0 --port 8000 ... & disown`; kill via `fuser -k 8000/tcp` (NOT pkill -f —
it matches the calling shell and kills it).

## Gotchas learned the hard way
- **JSON columns**: never mutate the loaded list/dict in place — SQLAlchemy won't
  detect it and silently won't save. Build new objects and/or `flag_modified`
  (see shopping/packing toggle endpoints in `routers/core.py`).
- Google Fonts are blocked in the dev sandbox (cert errors in console = harmless).
- Render free tier sleeps + wipes SQLite on each deploy; upsell the disk before
  real customers.

## Likely next steps (Ellice's roadmap)
- ✅ Done: Stripe live keys + webhook (6th wave), **email** (Resend HTTP API, 11th wave),
  `SUPPORT_EMAIL` → `command@thecreatistecatering.com`, `main` as the canonical branch,
  onboarding **Europe/London + block-out** and **delete_chef cascade** (12th wave),
  **security hardening** — `.svg` upload drop, enquiry honeypot + rate-limit, login &
  forgot-password throttles (13th wave), **OG/social tags, ICS calendar feed, CSV export,
  admin DB-backup download, trial-ending reminder email, self-serve plan switching** (18th wave).
- ✅ **Item 6 DONE (22nd wave):** `AI_MODEL=claude-sonnet-4-6` set when Mise went live. (Pricing note: vs
  Opus 4.8's current $5/$25 it's ~40% cheaper — not the old "5×", which predated Opus 4.8's pricing.) The
  rest of item 7 is done (18th wave).
- **The big one down the road (Ellice's list):** deposits / client payments via **Stripe
  Connect** — the platform's natural next revenue layer (let chefs take deposits, take a cut).
- ✅ **Mise is ON (22nd wave):** `ANTHROPIC_API_KEY` set + `AI_MODEL=claude-sonnet-4-6` — live for Elite + admin summarise + support chat.
- ✅ **Persistent disk DONE (22nd wave):** `DATA_DIR=/var/data` on a paid Starter instance + 1 GB disk, always-on, DB survives deploys (verified via Render Shell). The free-tier wipe/sleep is gone for good.
- Custom app domain (currently on `creatistecommand.onrender.com`) — update the OG URLs in
  `frontend/index.html` when it changes.
- ✅ Plan switching from the chef dashboard — **DONE (18th wave)**, Settings → Membership.
