"""The new Command (the redesign Ellice approved as a prototype on 30 November 2026, built from 3 December).

Five places (Today, Enquiries, Diary, Clients, More), one Job page per job and a cook-day running order, all on the same
records the classic screens use: a website enquiry is an enquiry booking, a job is a booking with its plan, money is
invoices, a date request is a held booking. A business chooses its tools and switches between the new and the classic
Command in users.modules; while that is NULL (every account until its owner opts in) nothing changes anywhere."""
import re
from datetime import date as _date, datetime, timedelta, timezone

from fastapi import APIRouter, Body, Depends, HTTPException
from sqlalchemy import or_
from sqlalchemy.orm import Session
from sqlalchemy.orm.attributes import flag_modified

from .. import config
from ..auth import require_active
from ..database import get_db
from ..models import (Booking, Client, ClientReview, CookDay, Invoice, JobPage, Jot, Menu, Recipe, ShoppingList, Supplier,
                      SupplierPrice, User)
from ..utils import get_owned, to_dict, ws_id

router = APIRouter(prefix="/next", tags=["next"])

# ───────────────────────────── tools (modules) ─────────────────────────────
# The four places that are always there, and the tools a business can switch on or off (frontend/src/next/modules.js
# holds the names, descriptions and presets; keep the keys in step).
CORE = ("today", "enquiries", "diary", "clients")
TOOLS = ("requests", "orders", "quotes", "reviews", "tastings",
         "invoices", "standing", "deposits", "receipts", "expenses",
         "days", "shopping", "route", "prep", "packing", "recipes", "menus", "allergens", "stock", "suppliers",
         "phone", "notify", "mise", "todos", "team", "designs", "ideas", "insights")
SITE_PARTS = ("form", "menu", "services", "reserve", "ordering", "reviews")


def _clean_url(v) -> str:
    s = str(v or "").strip()[:200]
    s = re.sub(r"^https?://", "", s, flags=re.I).strip("/")
    return s if re.fullmatch(r"[A-Za-z0-9.-]+\.[A-Za-z]{2,}(/[^\s]*)?", s) else ""


def clean_modules(raw: dict, prev: dict | None) -> dict:
    """What the owner sent, kept to known keys. Keys left out keep what was saved before."""
    prev = dict(prev or {})
    out = dict(prev)
    if "mode" in raw:
        out["mode"] = "new" if raw.get("mode") == "new" else "classic"
    if isinstance(raw.get("on"), list):
        keys: list[str] = []
        for k in raw["on"]:
            k = str(k)
            if k in TOOLS and k not in keys:
                keys.append(k)
        out["on"] = keys
    if "preset" in raw:
        out["preset"] = str(raw.get("preset") or "")[:40]
    if "setup_done" in raw:
        out["setup_done"] = bool(raw.get("setup_done"))
    if isinstance(raw.get("site"), dict):
        site = dict(prev.get("site") or {})
        r = raw["site"]
        if "url" in r:
            site["url"] = _clean_url(r.get("url"))
        if isinstance(r.get("linked"), dict):
            was = site.get("linked") or {}
            site["linked"] = {k: bool(r["linked"].get(k, was.get(k, True))) for k in SITE_PARTS}
        out["site"] = site
    out.setdefault("mode", "classic")
    out.setdefault("on", [])
    return out


# One-off changes to the platform owner's saved tools, each applied once (recorded in modules["applied"], which
# clean_modules keeps) so anything she switches off afterwards stays off.
#   money-1 (8 Dec 2026, "I can't see my total turnover overall or other money elements"): Insights (month by month, by
#   service) and Expenses (spent, profit) on, now that both sit on the Money page.
OWNER_MODULE_UPDATES = {"money-1": ("insights", "expenses")}


def apply_owner_modules(db: Session) -> bool:
    owner = db.query(User).filter(User.email == config.ADMIN_EMAIL.lower(), User.role == "admin").first()
    if not owner or not isinstance(owner.modules, dict):
        return False                        # still on the classic Command: setting up later picks the tools
    mods = dict(owner.modules)
    applied = list(mods.get("applied") or [])
    picked = isinstance(mods.get("on"), list) and bool(mods.get("on"))   # no tools picked yet: setting up uses the preset
    on = list(mods.get("on") or [])
    for key, tools in OWNER_MODULE_UPDATES.items():
        if key in applied:
            continue
        if picked:
            on += [t for t in tools if t in TOOLS and t not in on]
        applied.append(key)
    if applied == list(mods.get("applied") or []):
        return False
    mods["on"], mods["applied"] = on, applied
    owner.modules = mods
    db.commit()
    return True


def public_modules(owner: User) -> dict | None:
    m = owner.modules
    if not isinstance(m, dict):
        return None
    return {"mode": m.get("mode", "classic"), "on": list(m.get("on") or []), "preset": m.get("preset", ""),
            "setup_done": bool(m.get("setup_done")), "site": dict(m.get("site") or {})}


def _owner(db: Session, user: User) -> User:
    return db.get(User, ws_id(user))


def _finance(user: User) -> bool:
    return user.role != "staff" and (user.role == "admin" or getattr(user, "workspace_plan_level", 1) >= 2)


def _names(db: Session, uid: int) -> dict[int, Client]:
    return {c.id: c for c in db.query(Client).filter(Client.user_id == uid).all()}


def _invoice_total(inv: Invoice) -> float:
    from .finance import invoice_total

    return invoice_total(inv)


def _iso(dt) -> str:
    if not dt:
        return ""
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.isoformat()


# ───────────────────────────── enquiries ─────────────────────────────
ENQ_MARK = "received via the public enquiry form"
FIELD_RE = re.compile(r"^([A-Z][^:\n]{0,40}):\s*(.+)$")
LANE_RE = re.compile(r"^\[(.+?)\]\s+via\s+(\S+)")
STATES = ("new", "replied", "held", "invoiced", "booked", "closed")


def parse_enquiry(bk: Booking) -> dict:
    """The website form puts what it has no column for into the booking's notes ("Contact: …", "Budget: …", "Message: …",
    and from thecreatistecatering.com the lane and each answer on its own line). Read it back into parts."""
    contact = budget = message = lane = source = ""
    answers: list[list[str]] = []
    for raw in (bk.notes or "").splitlines():
        s = raw.strip()
        if not s or ENQ_MARK in s:
            continue
        if s.startswith("Contact:") and not contact:
            contact = s[8:].strip()
            continue
        if s.startswith("Budget:") and not budget:
            budget = s[7:].strip()
            continue
        if s.startswith("Message:"):
            body = s[8:].strip()
            m = LANE_RE.match(body)
            if m and not lane:
                lane, source = m.group(1), m.group(2)
                continue
            message = f"{message}\n{body}".strip()
            continue
        m = FIELD_RE.match(s)
        if m:
            answers.append([m.group(1).strip(), m.group(2).strip()])
            continue
        message = f"{message}\n{s}".strip()
    et = (bk.event_type or "").strip()
    parts = [p.strip() for p in et.split("·")] if "·" in et else ([et] if et else [])
    if not lane and len(parts) > 1:
        lane = parts[0]
    service = parts[-1] if len(parts) > 1 else (parts[0] if parts else "")
    return {"contact": contact, "budget": budget, "message": message, "lane": lane, "source": source,
            "service": service, "answers": answers}


def enquiry_state(bk: Booking, invoiced: bool) -> str:
    st = bk.enquiry_state or ""
    if st == "closed" or bk.status == "cancelled":
        return "closed"
    if invoiced or st == "invoiced":
        return "invoiced"
    if bk.date_hold and not bk.deposit_paid:
        return "held"
    if st == "held" or bk.status == "quoted":
        return "held"
    if st == "booked" or bk.status in ("confirmed", "in_prep", "completed"):
        return "booked"
    if st == "replied":
        return "replied"
    return "new"


def _enquiry_query(db: Session, uid: int):
    since = datetime.now(timezone.utc).replace(tzinfo=None) - timedelta(days=400)
    return (db.query(Booking).filter(
        Booking.user_id == uid, Booking.event_type != "Pre-order", Booking.created_at >= since,
        or_(Booking.notes.contains(ENQ_MARK), Booking.enquiry_state != "",
            (Booking.status == "enquiry") & or_(Booking.date_hold == False, Booking.date_hold.is_(None))),  # noqa: E712
    ))


def _invoices_by_booking(db: Session, uid: int, ids: list[int]) -> dict[int, list[Invoice]]:
    out: dict[int, list[Invoice]] = {}
    for n in range(0, len(ids), 500):
        for inv in (db.query(Invoice).filter(Invoice.user_id == uid, Invoice.booking_id.in_(ids[n:n + 500]),
                                             Invoice.status != "void").all()):
            out.setdefault(inv.booking_id, []).append(inv)
    return out


def enquiry_dict(bk: Booking, client: Client | None, invs: list[Invoice]) -> dict:
    p = parse_enquiry(bk)
    name = client.name if client else (p["contact"].split("·")[0].strip() if p["contact"] else re.sub(r"^Enquiry — ", "", bk.title or ""))
    inv = max(invs, key=lambda i: i.id) if invs else None
    return {
        "id": bk.id, "client_id": bk.client_id, "name": name or "Someone",
        "phone": client.phone if client else "", "email": client.email if client else "",
        "lane": p["lane"], "service": p["service"], "date": bk.date or "", "guests": bk.guest_count or 0,
        "area": bk.venue_address or bk.venue_name or "", "budget": p["budget"], "message": p["message"],
        "answers": p["answers"], "received": _iso(bk.created_at), "state": enquiry_state(bk, bool(invs)),
        "status": bk.status, "from_site": ENQ_MARK in (bk.notes or ""), "site": p["source"],
        "deposit_owed": bool(bk.date_hold and not bk.deposit_paid), "deposit_paid": bool(bk.deposit_paid),
        "deposit_amount": bk.deposit_amount or 0,
        "invoice": {"id": inv.id, "number": inv.number, "status": inv.status, "total": _invoice_total(inv)} if inv else None,
    }


def enquiry_list(db: Session, owner: User) -> list[dict]:
    rows = _enquiry_query(db, owner.id).all()
    clients = _names(db, owner.id)
    invs = _invoices_by_booking(db, owner.id, [b.id for b in rows])
    out = [enquiry_dict(b, clients.get(b.client_id), invs.get(b.id, [])) for b in rows]
    today = _date.today().isoformat()
    keep = []
    for e in out:
        # Settled ones stay in view for a while, then drop off the inbox (they live on in Clients and the Diary).
        if e["state"] in ("invoiced", "booked") and e["date"] and e["date"] < (_date.today() - timedelta(days=14)).isoformat():
            continue
        if e["state"] == "closed" and e["received"][:10] < (_date.today() - timedelta(days=90)).isoformat():
            continue
        keep.append(e)
    keep.sort(key=lambda e: (STATES.index(e["state"]) if e["state"] in STATES else 9,
                             "" if e["state"] == "new" else (e["date"] or "9999"),
                             "" if e["state"] != "new" else e["received"]), reverse=False)
    news = [e for e in keep if e["state"] == "new"]
    news.sort(key=lambda e: e["received"], reverse=True)
    rest = [e for e in keep if e["state"] != "new"]
    return news + rest if today else keep


def _enquiry(db: Session, user: User, eid: int) -> tuple[User, Booking]:
    owner = _owner(db, user)
    bk = get_owned(db, Booking, eid, owner.id)
    return owner, bk


@router.get("/enquiries")
def list_enquiries(db: Session = Depends(get_db), user: User = Depends(require_active)):
    owner = _owner(db, user)
    rows = enquiry_list(db, owner)
    return {"enquiries": rows, "new": len([e for e in rows if e["state"] == "new"])}


@router.get("/enquiries/{eid}")
def get_enquiry(eid: int, db: Session = Depends(get_db), user: User = Depends(require_active)):
    owner, bk = _enquiry(db, user, eid)
    client = db.get(Client, bk.client_id) if bk.client_id else None
    invs = _invoices_by_booking(db, owner.id, [bk.id]).get(bk.id, [])
    return enquiry_dict(bk, client, invs)


@router.patch("/enquiries/{eid}")
def set_enquiry_state(eid: int, payload: dict = Body(...), db: Session = Depends(get_db), user: User = Depends(require_active)):
    """{state: new | replied | invoiced | booked | closed}. Closing an open enquiry cancels it ("Not for us"); opening it
    again puts it back."""
    owner, bk = _enquiry(db, user, eid)
    st = str(payload.get("state") or "")
    if st not in ("new", "replied", "invoiced", "booked", "closed"):
        raise HTTPException(422, "Unknown state")
    if st == "closed":
        if bk.deposit_paid:
            raise HTTPException(422, "A deposit has been paid on this one. Cancel the booking from the client instead.")
        if bk.status in ("enquiry", "quoted") or (bk.date_hold and not bk.deposit_paid):
            bk.status, bk.hold_stage, bk.date_hold = "cancelled", "", False
    elif bk.status == "cancelled" and (bk.enquiry_state or "") == "closed":
        bk.status = "enquiry"
    if st == "booked" and bk.status in ("enquiry", "quoted", "cancelled"):
        bk.status = "confirmed"
    bk.enquiry_state = "" if st == "new" else st
    db.commit()
    client = db.get(Client, bk.client_id) if bk.client_id else None
    return enquiry_dict(bk, client, _invoices_by_booking(db, owner.id, [bk.id]).get(bk.id, []))


def _valid_day(s: str) -> bool:
    try:
        _date.fromisoformat(s)
        return len(s) == 10
    except ValueError:
        return False


@router.post("/enquiries/{eid}/hold")
def hold_enquiry_date(eid: int, payload: dict = Body(...), db: Session = Depends(get_db), user: User = Depends(require_active)):
    """Hold the date for an enquiry: {date, service?, deposit: bool, email: bool}. Without a deposit it's pencilled in
    the Diary; with one it goes in as booked with the deposit owed (exactly like an accepted website date request), and
    `email` sends the client the deposit details."""
    owner, bk = _enquiry(db, user, eid)
    return _hold(db, owner, bk, payload)


def _hold(db: Session, owner: User, bk: Booking, payload: dict) -> dict:
    from .holds import _send, confirm_emails

    day = str(payload.get("date") or bk.date or "")[:10]
    if not _valid_day(day):
        raise HTTPException(422, "Pick the date to hold")
    svc = str(payload.get("service") or "").strip()[:80]
    if svc:
        lane = parse_enquiry(bk)["lane"]
        bk.event_type = f"{lane} · {svc}"[:80] if lane and lane.lower() != svc.lower() else svc
    bk.date = day
    if payload.get("deposit"):
        bk.date_hold, bk.hold_stage, bk.hold_expires_at = True, "awaiting_deposit", ""
        bk.deposit_amount = bk.deposit_amount or config.DATE_HOLD_DEPOSIT
        bk.status = "confirmed"
    elif bk.status in ("enquiry", "cancelled"):
        bk.status = "quoted"
    bk.enquiry_state = "held"
    db.commit()
    client = db.get(Client, bk.client_id) if bk.client_id else None
    emailed = False
    if payload.get("deposit") and payload.get("email") and client and client.email:
        _send(confirm_emails(owner, bk, client), "customer")
        emailed = True
    out = enquiry_dict(bk, client, _invoices_by_booking(db, owner.id, [bk.id]).get(bk.id, []))
    return {**out, "emailed": emailed}


@router.post("/holds")
def hold_a_date(payload: dict = Body(...), db: Session = Depends(get_db), user: User = Depends(require_active)):
    """"Hold a date" from Today, the Diary or a client: {client_id, date, service?, deposit, email}. A held date for a
    client who hasn't enquired: a pencilled booking (or booked with a deposit owed)."""
    owner = _owner(db, user)
    cid = payload.get("client_id")
    client = get_owned(db, Client, int(cid), owner.id) if cid else None
    if not client:
        raise HTTPException(422, "Pick the client")
    day = str(payload.get("date") or "")[:10]
    if not _valid_day(day):
        raise HTTPException(422, "Pick the date to hold")
    svc = str(payload.get("service") or "").strip()[:80]
    bk = Booking(user_id=owner.id, client_id=client.id, title=f"Date held · {client.name}"[:200], event_type=svc,
                 status="quoted", date=day, enquiry_state="held")
    db.add(bk)
    db.flush()
    return _hold(db, owner, bk, {**payload, "date": day, "service": svc})


# ───────────────────────────── today ─────────────────────────────
def tick_key(e: dict) -> str:
    return f"{e.get('kind')}|{e.get('label')}|{e.get('day') or ''}"


def apply_ticks(db: Session, owner: User, days: list[dict]) -> list[dict]:
    """Mark each shop / prep / other step on each day as ticked off or not (the Job page keeps the ticks). A batch job's
    prep step is when it's cooked, so it reads "Cook" (as on its Job page and the cook day)."""
    from .jobs import setup_for

    uid = owner.id
    cats = {s["name"]: s.get("category", "") for s in setup_for(db, owner).get("services") or []}
    ids = {e["job_id"] for d in days for e in d["entries"] if e.get("job_id") and e["kind"] not in ("day", "held", "todo")}
    ticks: dict[int, set] = {}
    if ids:
        for pg in db.query(JobPage).filter(JobPage.user_id == uid, JobPage.booking_id.in_(list(ids))).all():
            ticks[pg.booking_id] = set(pg.ticks or [])
    for d in days:
        for e in d["entries"]:
            if e.get("job_id") and e["kind"] not in ("day", "held", "todo"):
                e["day"] = d["date"]
                e["tick"] = tick_key(e)
                e["ticked"] = e["tick"] in ticks.get(e["job_id"], set())
                e["batch"] = cats.get(e.get("sub")) == "delivered"   # batch work is cooked on its cook day, not from a prep list
                if e["kind"] == "prep" and e["batch"]:
                    e["label"] = "Cook"
    return days


def _requests(db: Session, uid: int, clients: dict[int, Client], today: str) -> list[dict]:
    rows = (db.query(Booking).filter(Booking.user_id == uid, Booking.date_hold == True, Booking.status == "enquiry",  # noqa: E712
                                     Booking.hold_stage == "requested", Booking.deposit_paid == False,  # noqa: E712
                                     Booking.date >= today).order_by(Booking.date.asc()).all())
    return [{"id": b.id, "client_id": b.client_id, "client": clients[b.client_id].name if b.client_id in clients else "A client",
             "date": b.date, "service": _service_name(b)} for b in rows]


def _deposits(db: Session, uid: int, clients: dict[int, Client], today: str) -> list[dict]:
    rows = (db.query(Booking).filter(Booking.user_id == uid, Booking.date_hold == True, Booking.deposit_paid == False,  # noqa: E712
                                     or_(Booking.hold_stage == "awaiting_deposit", Booking.status == "enquiry") & (Booking.hold_stage != "requested"),
                                     Booking.status.in_(("enquiry", "confirmed")), Booking.date >= today)
            .order_by(Booking.date.asc()).all())
    return [{"id": b.id, "client_id": b.client_id, "client": clients[b.client_id].name if b.client_id in clients else "A client",
             "date": b.date, "service": _service_name(b), "amount": b.deposit_amount or config.DATE_HOLD_DEPOSIT} for b in rows]


def _service_name(bk: Booking) -> str:
    et = bk.event_type or ""
    return et.split("·", 1)[1].strip() if "·" in et else et


@router.get("/today")
def today_view(db: Session = Depends(get_db), user: User = Depends(require_active)):
    from .. import tidy
    from .assistant import status_for
    from .today import local_today, snapshot, unpaid_invoices

    owner = _owner(db, user)
    t = local_today()
    tidy.run(db, owner, t)
    staff = user.role == "staff"
    finance = _finance(user)
    snap = snapshot(db, owner, today=t, personal=not staff, finance=finance)
    clients = _names(db, owner.id)
    t_iso = t.isoformat()
    enq = [e for e in enquiry_list(db, owner) if e["state"] == "new"]
    first = (user.name or "").split()[0] if user.name else ""
    if first.lower() in ("platform", "admin"):
        first = ""
    return {
        "today": snap["today"], "first_name": first, "days": apply_ticks(db, owner, snap["days"]), "undated": snap["undated"],
        "needs": snap["needs"], "money": snap["money"], "sort": snap["sort"],
        "enquiries": [{"id": e["id"], "name": e["name"], "service": e["service"] or e["lane"]} for e in enq],
        "requests": _requests(db, owner.id, clients, t_iso),
        "deposits": _deposits(db, owner.id, clients, t_iso) if not staff else [],
        "owed": unpaid_invoices(db, owner.id, t) if finance else [],
        "cook": cook_summary(db, owner, t_iso),
        "lists": day_summary(db, owner, t_iso),
        "jots": [{"id": j.id, "text": j.text} for j in db.query(Jot).filter(Jot.user_id == owner.id).order_by(Jot.id.asc()).limit(50)],
        "assistant": status_for(user),
    }


@router.get("/diary")
def diary(from_date: str, to_date: str, db: Session = Depends(get_db), user: User = Depends(require_active)):
    """A stretch of the Diary (a month at most): every day's entries with their ticks, which days have a batch cook,
    and how many date requests are waiting."""
    from .. import tidy
    from .jobs import calendar_days

    owner = _owner(db, user)
    try:
        a, b = _date.fromisoformat(from_date), _date.fromisoformat(to_date)
    except ValueError:
        raise HTTPException(422, "Pick the days")
    if b < a or (b - a).days > 62:
        b = a + timedelta(days=41)
    tidy.run(db, owner, _date.today())
    cal = calendar_days(db, owner, a, b, today=_date.today(), personal=user.role != "staff")
    cooks = cook_days(a.isoformat(), b.isoformat(), db, user)["days"]
    clients = _names(db, owner.id)
    return {"from": a.isoformat(), "to": b.isoformat(), "today": _date.today().isoformat(),
            "days": apply_ticks(db, owner, cal["days"]), "cook_days": cooks,
            "requests": _requests(db, owner.id, clients, _date.today().isoformat())}


@router.get("/upcoming-jobs")
def upcoming_jobs(db: Session = Depends(get_db), user: User = Depends(require_active)):
    from .jobs import JOB_STATUSES

    owner = _owner(db, user)
    today = _date.today()
    clients = _names(db, owner.id)
    rows = (db.query(Booking).filter(Booking.user_id == owner.id, Booking.status.in_(JOB_STATUSES), Booking.date >= today.isoformat(),
                                     Booking.date <= (today + timedelta(days=90)).isoformat(), Booking.event_type != "Pre-order")
            .order_by(Booking.date.asc()).limit(60).all())
    return [{"id": b.id, "date": b.date, "who": clients[b.client_id].name if b.client_id in clients else b.title,
             "service": _service_name(b) or b.event_type} for b in rows]


@router.post("/jobs/{job_id}/tick")
def tick_step(job_id: int, payload: dict = Body(...), db: Session = Depends(get_db), user: User = Depends(require_active)):
    """Tick a shop / prep day off (or back on): {tick: "<kind>|<name>|<day>", on: bool}."""
    owner = _owner(db, user)
    bk = get_owned(db, Booking, job_id, owner.id)
    key = str(payload.get("tick") or "")[:120]
    if key.count("|") != 2:
        raise HTTPException(422, "Unknown step")
    pg = _page(db, owner.id, bk.id, create=True)
    ticks = [t for t in (pg.ticks or []) if t != key]
    if payload.get("on"):
        ticks.append(key)
    pg.ticks = ticks[-200:]
    db.commit()
    return {"ticks": list(pg.ticks)}


# ───────────────────────────── clients ─────────────────────────────
@router.get("/clients")
def list_clients(db: Session = Depends(get_db), user: User = Depends(require_active)):
    from .jobs import JOB_STATUSES

    owner = _owner(db, user)
    uid = owner.id
    today = _date.today().isoformat()
    clients = db.query(Client).filter(Client.user_id == uid).order_by(Client.name.asc()).all()
    nxt: dict[int, Booking] = {}
    for b in (db.query(Booking).filter(Booking.user_id == uid, Booking.status.in_(JOB_STATUSES), Booking.date >= today,
                                       Booking.event_type != "Pre-order").order_by(Booking.date.asc()).all()):
        if b.client_id and b.client_id not in nxt:
            nxt[b.client_id] = b
    asked = {b.client_id for b in db.query(Booking).filter(Booking.user_id == uid, Booking.date_hold == True,  # noqa: E712
                                                            Booking.status == "enquiry", Booking.hold_stage == "requested",
                                                            Booking.deposit_paid == False).all()}  # noqa: E712
    owes = {i.client_id for i in db.query(Invoice).filter(Invoice.user_id == uid, Invoice.status.in_(("sent", "overdue"))).all()} if _finance(user) else set()
    enq = {e["client_id"]: e for e in enquiry_list(db, owner) if e["state"] in ("new", "replied", "held")}
    out = []
    for c in clients:
        b = nxt.get(c.id)
        out.append({"id": c.id, "name": c.name, "company": c.company or "", "phone": c.phone or "", "email": c.email or "",
                    "regular": bool(c.regular), "asked": c.id in asked, "owes": c.id in owes,
                    "next": {"date": b.date, "service": _service_name(b) or b.event_type or b.title, "job_id": b.id} if b else None,
                    "enquiry": {"id": enq[c.id]["id"], "service": enq[c.id]["service"] or enq[c.id]["lane"]} if c.id in enq else None})
    return out


@router.get("/clients/{cid}")
def client_page(cid: int, db: Session = Depends(get_db), user: User = Depends(require_active)):
    from .holds import _lapsed, stage_of
    from .jobs import JOB_STATUSES, pay_states

    owner = _owner(db, user)
    uid = owner.id
    c = get_owned(db, Client, cid, uid)
    finance = _finance(user)
    bks = db.query(Booking).filter(Booking.user_id == uid, Booking.client_id == c.id).order_by(Booking.date.asc()).all()
    holds, requests, jobs = [], [], []
    today = _date.today().isoformat()
    for b in bks:
        if b.date_hold and not b.deposit_paid and b.status in ("enquiry", "confirmed", "cancelled"):
            st = stage_of(b)
            if b.status == "cancelled":
                if _lapsed(b):
                    holds.append({"id": b.id, "date": b.date, "service": _service_name(b), "stage": "lapsed",
                                  "amount": b.deposit_amount or config.DATE_HOLD_DEPOSIT})
                continue
            row = {"id": b.id, "date": b.date, "service": _service_name(b), "stage": st,
                   "amount": b.deposit_amount or config.DATE_HOLD_DEPOSIT}
            (requests if st == "requested" else holds).append(row)
            if st == "requested":
                continue
        if b.status in JOB_STATUSES and b.event_type != "Pre-order":
            jobs.append(b)
    pay = pay_states(db, uid, jobs)
    invs = (db.query(Invoice).filter(Invoice.user_id == uid, Invoice.client_id == c.id, Invoice.status != "void")
            .order_by(Invoice.issue_date.desc(), Invoice.id.desc()).all()) if finance else []
    enq = [e for e in enquiry_list(db, owner) if e["client_id"] == c.id]
    return {
        "client": to_dict(c),
        "requests": requests, "holds": holds,
        "jobs": [{"id": b.id, "date": b.date, "service": _service_name(b) or b.event_type or b.title, "status": b.status,
                  "pay": pay.get(b.id, "unpaid"), "upcoming": (b.date or "") >= today} for b in jobs],
        "invoices": [{"id": i.id, "number": i.number, "status": i.status, "total": _invoice_total(i), "booking_id": i.booking_id,
                      "service_date": i.service_date, "service_type": i.service_type, "issue_date": i.issue_date} for i in invs],
        "enquiries": enq,
    }


# ───────────────────────────── the job page ─────────────────────────────
SIZE_TAIL = re.compile(r"\s*\(?\s*\d{2}\s?oz(?:\s+foil\s+pack)?\s*\)?\s*$", re.I)
PER_TAIL = re.compile(r"\s*·\s*per\s+(guest|head|person|hour|mile)\s*$", re.I)


def dish_of(desc: str) -> str:
    s = (desc or "").split("|")[-1].strip()
    s = SIZE_TAIL.sub("", s)
    s = PER_TAIL.sub("", s)
    return s.strip()


def menu_lines(inv: Invoice | None) -> list[dict]:
    if not inv:
        return []
    out = []
    for it in inv.items or []:
        if it.get("section") or it.get("deposit_credit"):
            continue
        try:
            qty, price = float(it.get("qty") or 0), float(it.get("unit_price") or 0)
        except (TypeError, ValueError):
            continue
        desc = str(it.get("description") or "").strip()
        if not desc or qty <= 0 or price < 0:
            continue
        out.append({"description": desc, "qty": qty, "unit_price": price, "dish": dish_of(desc)})
    return out


def _page(db: Session, uid: int, booking_id: int, create: bool = False) -> JobPage | None:
    pg = db.query(JobPage).filter(JobPage.user_id == uid, JobPage.booking_id == booking_id).first()
    if not pg and create:
        pg = JobPage(user_id=uid, booking_id=booking_id, prep=[], memo="", ticks=[])
        db.add(pg)
        db.flush()
    return pg


def cook_day_of(bk: Booking, svc: dict) -> str:
    """When a batch job is cooked: the day of its cook / prep session; with no such step, the morning it goes out."""
    from .jobs import plan_days

    if svc.get("category") != "delivered":
        return ""
    for st in (bk.job_plan or {}).get("steps") or []:
        if st.get("kind") == "prep" or "cook" in (st.get("name") or "").lower():
            for s in st.get("sessions") or []:
                if s.get("day"):
                    return s["day"]
    days = plan_days(bk)
    return days[0] if days else (bk.date or "")


@router.get("/jobs/{job_id}")
def job_page(job_id: int, db: Session = Depends(get_db), user: User = Depends(require_active)):
    from .jobs import ensure_plan, invoice_for, job_detail, service_of, setup_for

    owner = _owner(db, user)
    bk = get_owned(db, Booking, job_id, owner.id)
    setup = setup_for(db, owner)
    ensure_plan(db, owner, bk, setup)
    detail = job_detail(db, owner, bk, setup)
    svc = service_of(setup, bk)
    inv = invoice_for(db, owner.id, bk) if _finance(user) else None
    lst = (db.query(ShoppingList).filter(ShoppingList.user_id == owner.id, ShoppingList.booking_id == bk.id)
           .order_by(ShoppingList.id.asc()).first())
    pg = _page(db, owner.id, bk.id)
    client = db.get(Client, bk.client_id) if bk.client_id else None
    mates = _mates(db, owner, bk)
    db.commit()
    if not _finance(user):
        detail = {**detail, "invoice": None}
    return {
        "job": detail,
        "mates": mates,
        "lines": menu_lines(inv),
        "shopping": to_dict(lst) if lst else None,
        "page": {"prep": list(pg.prep or []), "memo": pg.memo or "", "ticks": list(pg.ticks or [])} if pg else {"prep": [], "memo": "", "ticks": []},
        "cook_day": cook_day_of(bk, svc),
        "category": svc.get("category", ""),
        "client": to_dict(client) if client else None,
        "venue": bk.venue_address or bk.venue_name or "",
        "notes": bk.notes or "",
    }


@router.patch("/jobs/{job_id}/page")
def save_job_page(job_id: int, payload: dict = Body(...), db: Session = Depends(get_db), user: User = Depends(require_active)):
    owner = _owner(db, user)
    bk = get_owned(db, Booking, job_id, owner.id)
    pg = _page(db, owner.id, bk.id, create=True)
    if isinstance(payload.get("prep"), list):
        prep = []
        for it in payload["prep"][:200]:
            n = str((it or {}).get("n") or "").strip()[:300]
            if n:
                prep.append({"id": str(it.get("id") or "")[:40] or f"p{len(prep)}", "n": n, "done": bool(it.get("done"))})
        pg.prep = prep
    if "memo" in payload:
        pg.memo = str(payload.get("memo") or "")[:5000]
    if isinstance(payload.get("ticks"), list):
        pg.ticks = [str(t)[:120] for t in payload["ticks"][:200] if str(t).strip()]
    db.commit()
    return {"prep": list(pg.prep or []), "memo": pg.memo or "", "ticks": list(pg.ticks or [])}


PREP_ALWAYS = ("Portion & label containers", "Pack cool bags", "Clean down")


@router.get("/jobs/{job_id}/suggest")
def job_suggestions(job_id: int, db: Session = Depends(get_db), user: User = Depends(require_active)):
    """What to put on this job's shopping and prep lists: ingredients from recipes that match the dishes on its invoice,
    things bought before (with the shop they came from), the price book, and prep from earlier jobs."""
    owner = _owner(db, user)
    bk = get_owned(db, Booking, job_id, owner.id)
    return _suggest(db, owner, [bk])


def _suggest(db: Session, owner: User, bks: list[Booking]) -> dict:
    """Suggestions for one job (its Job page) or every job on one day (the day's lists): the dishes on their invoices and
    menus, the ingredients of recipes that match those dishes, things bought before, the price book, prep from earlier
    jobs, and the shops to choose from (supplier prices first, then the shops used on lists before)."""
    from .jobs import invoice_for, service_of, setup_for

    uid = owner.id
    dishes: list[str] = []

    def add_dish(n: str):
        n = (n or "").strip()
        if n and n.lower() not in [d.lower() for d in dishes]:
            dishes.append(n)

    for bk in bks:
        for ln in menu_lines(invoice_for(db, uid, bk)):
            add_dish(ln["dish"])
        for m in bk.menu or []:
            add_dish(str((m or {}).get("name") or ""))
    suppliers = {s.id: s.name for s in db.query(Supplier).filter(Supplier.user_id == uid).all()}
    prices = db.query(SupplierPrice).filter(SupplierPrice.user_id == uid).all()
    shop_of = {}
    for p in prices:
        shop_of.setdefault(p.item_name.strip().lower(), suppliers.get(p.supplier_id, ""))
    # Things bought before, most often first, remembering which shop they came from.
    seen: dict[str, dict] = {}
    shop_count: dict[str, int] = {}
    for lst in db.query(ShoppingList).filter(ShoppingList.user_id == uid).order_by(ShoppingList.id.desc()).limit(80).all():
        for it in lst.items or []:
            s = str(it.get("shop") or "").strip()
            if s and s.lower() != "anywhere":
                shop_count[s] = shop_count.get(s, 0) + 1
            n = str(it.get("name") or "").strip()
            if not n:
                continue
            k = n.lower()
            row = seen.setdefault(k, {"n": n, "s": "", "count": 0})
            row["count"] += 1
            if not row["s"] and (it.get("shop") or "").strip() and it.get("shop") != "Anywhere":
                row["s"] = it["shop"].strip()
    shops: list[str] = []
    low: set[str] = set()
    for s in sorted(suppliers.values(), key=lambda x: (x or "").lower()) + [k for k, _ in sorted(shop_count.items(), key=lambda kv: -kv[1])]:
        s = (s or "").strip()
        if s and s.lower() != "anywhere" and s.lower() not in low:
            low.add(s.lower())
            shops.append(s)
    shop: list[dict] = []
    have = set()

    def add_shop(n: str, s: str, src: str):
        k = n.strip().lower()
        if not k or k in have:
            return
        have.add(k)
        shop.append({"n": n.strip(), "s": s or shop_of.get(k, "") or (seen.get(k) or {}).get("s", ""), "src": src})

    recipes = db.query(Recipe).filter(Recipe.user_id == uid).all()
    for d in dishes:
        dl = d.lower()
        for r in recipes:
            t = (r.title or "").strip().lower()
            if t and (t == dl or t in dl or dl in t):
                for ing in r.ingredients or []:
                    n = str((ing or {}).get("name") or "").strip()
                    if n:
                        add_shop(n, "", f"From your {r.title} recipe")
    for row in sorted(seen.values(), key=lambda r: -r["count"])[:60]:
        add_shop(row["n"], row["s"], "Bought before")
    for p in prices[:200]:
        add_shop(p.item_name, suppliers.get(p.supplier_id, ""), "Price book")
    # Prep: from earlier jobs of the same service (newest first), then the steps every job needs.
    setup = setup_for(db, owner)
    svc_names = {service_of(setup, bk).get("name", "") for bk in bks}
    mine = [bk.id for bk in bks] or [0]
    prep, pseen = [], set()
    others = (db.query(JobPage).filter(JobPage.user_id == uid, JobPage.booking_id.notin_(mine)).order_by(JobPage.id.desc()).limit(40).all())
    obks = {b.id: b for b in db.query(Booking).filter(Booking.user_id == uid, Booking.id.in_([p.booking_id for p in others] or [0])).all()}
    for pg in others:
        ob = obks.get(pg.booking_id)
        same = ob is not None and service_of(setup, ob).get("name", "") in svc_names
        for it in pg.prep or []:
            n = str(it.get("n") or "").strip()
            if n and n.lower() not in pseen:
                pseen.add(n.lower())
                prep.append({"n": n, "src": "From last time" if same else "From another job"})
    for n in PREP_ALWAYS:
        if n.lower() not in pseen:
            pseen.add(n.lower())
            prep.append({"n": n, "src": "Every job"})
    return {"dishes": dishes, "shop": shop[:120], "prep": prep[:60], "shops": shops[:40]}


# ───────────────────────────── one list per day ─────────────────────────────
# When several jobs have their shopping (or prep) on the same day, the day's lists show them as one: the same thing for
# two jobs is one line to tick. Each job keeps its own list underneath (the one on its Job page); things for the day as a
# whole go on that day's own list (a shopping list with the date and no job, which the classic Shopping page shows too).
def _norm(s: str) -> str:
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9£.\s]", " ", (s or "").lower())).strip()


def _day_steps(db: Session, owner: User, lo: _date, hi: _date) -> tuple[list[dict], dict]:
    """Every step day (shop, prep, others) from `lo` to `hi`, with its job: the same jobs the Diary shows for those days
    (its range rule), their plans made if missing."""
    from .jobs import ensure_plan, jobs_touching, setup_for

    setup = setup_for(db, owner)
    a, b = lo.isoformat(), hi.isoformat()
    out = []
    for bk in jobs_touching(db, owner.id, a, b):
        ensure_plan(db, owner, bk, setup)
        for st in (bk.job_plan or {}).get("steps") or []:
            for se in st.get("sessions") or []:
                d = se.get("day") or ""
                if a <= d <= b:
                    out.append({"day": d, "kind": st.get("kind") or "custom", "name": st.get("name") or "",
                                "time": se.get("time") or "", "auto": bool(se.get("auto")), "bk": bk})
    return out, setup


def _standalone(q):
    return q.filter(or_(ShoppingList.booking_id.is_(None), ShoppingList.booking_id == 0))


def _day_data(db: Session, owner: User, day: str) -> dict:
    from .jobs import _names as job_names, plan_days, service_of, who_of

    d = _date.fromisoformat(day)
    steps, setup = _day_steps(db, owner, d, d)
    names = job_names(db, owner.id)
    ids = sorted({s["bk"].id for s in steps}) or [0]
    pages = {pg.booking_id: pg for pg in db.query(JobPage).filter(JobPage.user_id == owner.id, JobPage.booking_id.in_(ids)).all()}
    first_list: dict[int, ShoppingList] = {}
    for lst in (db.query(ShoppingList).filter(ShoppingList.user_id == owner.id, ShoppingList.booking_id.in_(ids))
                .order_by(ShoppingList.id.asc()).all()):
        first_list.setdefault(lst.booking_id, lst)
    jobs: dict[int, dict] = {}
    for s in sorted(steps, key=lambda s: (s["time"] or "99:99", s["bk"].id)):
        bk = s["bk"]
        svc = service_of(setup, bk)
        cat = svc.get("category", "")
        pg = pages.get(bk.id)
        j = jobs.get(bk.id)
        if j is None:
            pd = plan_days(bk)
            lst = first_list.get(bk.id)
            j = jobs[bk.id] = {"id": bk.id, "who": who_of(bk, names), "service": svc.get("name", ""), "category": cat,
                               "date": pd[0] if pd else (bk.date or ""), "day_label": svc.get("day_label", ""),
                               "steps": [], "shop": False, "prep": False, "cook": False,
                               "list": to_dict(lst) if lst else None, "prep_list": list(pg.prep or []) if pg else []}
        key = f"{s['kind']}|{s['name']}|{day}"
        cook = s["kind"] == "prep" and cat == "delivered"
        j["steps"].append({"kind": s["kind"], "label": "Cook" if cook else s["name"], "tick": key,
                           "ticked": bool(pg and key in (pg.ticks or [])), "time": s["time"], "auto": s["auto"]})
        if s["kind"] == "shop":
            j["shop"] = True
        elif cook:
            j["cook"] = True
        elif s["kind"] == "prep" or (s["kind"] == "custom" and cat != "delivered"):
            j["prep"] = True    # a prep day, or a day of your own like "Cook": the job's prep list is for working through then
    day_lists = _standalone(db.query(ShoppingList).filter(ShoppingList.user_id == owner.id, ShoppingList.shop_date == day)).order_by(ShoppingList.id.asc()).all()
    return {"day": day, "jobs": list(jobs.values()), "day_lists": [to_dict(l) for l in day_lists]}


def day_summary(db: Session, owner: User, day: str) -> dict | None:
    """For Today: who the day's shopping and prep are for, and how much is left (the same thing for two jobs counts once,
    as on the day's lists)."""
    data = _day_data(db, owner, day)
    shop = [j for j in data["jobs"] if j["shop"]]
    prep = [j for j in data["jobs"] if j["prep"]]
    loose = [l for l in data["day_lists"] if l.get("items")]
    if not shop and not prep and not loose:
        return None
    left_shop: set = set()
    for items in [(j["list"] or {}).get("items") or [] for j in shop] + [l.get("items") or [] for l in loose]:
        for it in items:
            if not it.get("purchased") and _norm(it.get("name", "")):
                left_shop.add(((it.get("shop") or "").strip().lower() or "anywhere", _norm(it.get("name", ""))))
    left_prep = {_norm(it.get("n", "")) for j in prep for it in j["prep_list"] if not it.get("done") and _norm(it.get("n", ""))}
    return {"day": day, "shop": [j["who"] for j in shop], "prep": [j["who"] for j in prep],
            "to_buy": len(left_shop), "to_prep": len(left_prep)}


@router.get("/day/{day}")
def day_lists(day: str, db: Session = Depends(get_db), user: User = Depends(require_active)):
    """Everything to buy and prep on one day, for every job whose shop or prep day it is, plus the day's own list."""
    owner = _owner(db, user)
    if not _valid_day(day):
        raise HTTPException(422, "Pick a day")
    data = _day_data(db, owner, day)
    data["cook"] = cook_summary(db, owner, day)
    db.commit()
    return data


@router.get("/day/{day}/suggest")
def day_suggestions(day: str, db: Session = Depends(get_db), user: User = Depends(require_active)):
    owner = _owner(db, user)
    if not _valid_day(day):
        raise HTTPException(422, "Pick a day")
    d = _date.fromisoformat(day)
    steps, _ = _day_steps(db, owner, d, d)
    bks = list({s["bk"].id: s["bk"] for s in steps if s["kind"] in ("shop", "prep")}.values())
    out = _suggest(db, owner, bks)
    db.commit()
    return out


def _mates(db: Session, owner: User, bk: Booking) -> dict:
    """The other jobs that share this job's shop (or prep) days, so its page can point at the one list for that day."""
    from .jobs import _names as job_names, service_of, who_of

    mine: dict[str, set] = {"shop": set(), "prep": set()}
    for st in (bk.job_plan or {}).get("steps") or []:
        if st.get("kind") in mine:
            for se in st.get("sessions") or []:
                if _valid_day(se.get("day") or ""):
                    mine[st["kind"]].add(se["day"])
    out: dict[str, list] = {"shop": [], "prep": []}
    days = sorted(mine["shop"] | mine["prep"])
    if not days:
        return out
    lo, hi = _date.fromisoformat(days[0]), _date.fromisoformat(days[-1])
    steps, setup = _day_steps(db, owner, lo, min(hi, lo + timedelta(days=120)))
    names = job_names(db, owner.id)
    for kind in ("shop", "prep"):
        for day in sorted(mine[kind]):
            who: list[str] = []
            for s in steps:
                ob = s["bk"]
                if s["day"] != day or s["kind"] != kind or ob.id == bk.id:
                    continue
                if kind == "prep" and service_of(setup, ob).get("category") == "delivered":
                    continue    # cooked on the cook day, not on a prep list
                n = who_of(ob, names)
                if n not in who:
                    who.append(n)
            if who:
                out[kind].append({"day": day, "who": who})
    return out


# ───────────────────────────── small list changes ─────────────────────────────
# A page changes a list with a few "set this" operations, applied in order and the same way as in the browser
# (frontend/src/next/lists.jsx): add an item (once: the browser makes its id, so a replay adds nothing twice), set its
# fields, or take it off. Lists are named by id, by job (its first list, made on the first item) or by day (that day's
# own list). Something already gone is skipped, so changes made with no signal replay safely later.
def _txt(v, n: int) -> str:
    return ("" if v is None else str(v)).strip()[:n]


def _clean_add(kind: str, a: dict) -> dict:
    from secrets import token_hex

    if kind == "prep":
        return {"id": _txt(a.get("id"), 40) or token_hex(4), "n": _txt(a.get("n"), 300), "done": False}
    it = {"id": _txt(a.get("id"), 40) or token_hex(4), "name": _txt(a.get("name"), 200), "qty": _txt(a.get("qty"), 20),
          "unit": _txt(a.get("unit"), 20), "shop": _txt(a.get("shop"), 80) or "Anywhere", "purchased": False}
    if _txt(a.get("note"), 300):
        it["note"] = _txt(a.get("note"), 300)
    return it


def _clean_set(kind: str, s: dict) -> dict:
    out: dict = {}
    if kind == "prep":
        if "done" in s:
            out["done"] = bool(s["done"])
        if "n" in s and _txt(s["n"], 300):
            out["n"] = _txt(s["n"], 300)
        return out
    if "purchased" in s:
        out["purchased"] = bool(s["purchased"])
    if "name" in s and _txt(s["name"], 200):
        out["name"] = _txt(s["name"], 200)
    if "shop" in s:
        out["shop"] = _txt(s["shop"], 80) or "Anywhere"
    if "qty" in s:
        out["qty"] = _txt(s["qty"], 20)
    if "unit" in s:
        out["unit"] = _txt(s["unit"], 20)
    return out


def apply_list_op(kind: str, items: list | None, op: dict) -> list:
    items = list(items or [])
    if isinstance(op.get("add"), dict):
        it = _clean_add(kind, op["add"])
        if not it.get("n" if kind == "prep" else "name") or any(str(x.get("id")) == it["id"] for x in items):
            return items
        return items + [it]
    ref = _txt(op.get("item"), 40)
    if op.get("remove"):
        return [x for x in items if str(x.get("id")) != ref]
    if isinstance(op.get("set"), dict):
        s = _clean_set(kind, op["set"])
        return [{**x, **s} if str(x.get("id")) == ref else x for x in items]
    return items


@router.post("/list-items")
def list_items(payload: dict = Body(...), db: Session = Depends(get_db), user: User = Depends(require_active)):
    """{ops: [{kind: "shop"|"prep", list|job|day, add: {...} | item + set: {...} | item + remove: true}]}. Returns the
    lists and prep lists it changed."""
    from .jobs import _names as job_names, service_of, setup_for, who_of

    owner = _owner(db, user)
    ops = payload.get("ops")
    if not isinstance(ops, list) or not ops:
        raise HTTPException(422, "Nothing to change")
    if len(ops) > 300:
        raise HTTPException(422, "Too many changes at once")
    bks: dict[int, Booking | None] = {}
    touched: dict[int, ShoppingList] = {}
    pages: dict[int, JobPage] = {}

    def booking(v) -> Booking | None:
        try:
            jid = int(v)
        except (TypeError, ValueError):
            return None
        if jid not in bks:
            b = db.get(Booking, jid)
            bks[jid] = b if b and b.user_id == owner.id else None
        return bks[jid]

    for op in ops:
        if not isinstance(op, dict):
            continue
        adding = isinstance(op.get("add"), dict)
        if op.get("kind") == "prep":
            bk = booking(op.get("job"))
            if not bk:
                continue
            pg = pages.get(bk.id) or _page(db, owner.id, bk.id, create=True)
            pages[bk.id] = pg
            pg.prep = apply_list_op("prep", pg.prep, op)
            flag_modified(pg, "prep")
            continue
        lst = None
        if op.get("list") is not None:
            try:
                lst = db.get(ShoppingList, int(op["list"]))
            except (TypeError, ValueError):
                lst = None
            if lst and lst.user_id != owner.id:
                lst = None
        elif op.get("job") is not None:
            bk = booking(op.get("job"))
            if not bk:
                continue
            lst = (db.query(ShoppingList).filter(ShoppingList.user_id == owner.id, ShoppingList.booking_id == bk.id)
                   .order_by(ShoppingList.id.asc()).first())
            if not lst and adding:
                setup = setup_for(db, owner)
                shop_day = next((se.get("day") for st in (bk.job_plan or {}).get("steps") or [] if st.get("kind") == "shop"
                                 for se in st.get("sessions") or [] if se.get("day")), "")
                who = who_of(bk, job_names(db, owner.id)).split(" ")[0]
                lst = ShoppingList(user_id=owner.id, booking_id=bk.id, title=f"{who} · {service_of(setup, bk).get('name', '')}".strip(" ·")[:200],
                                   shop_date=shop_day or "", items=[])
                db.add(lst)
                db.flush()
        elif op.get("day"):
            day = str(op.get("day"))[:10]
            if not _valid_day(day):
                continue
            lst = _standalone(db.query(ShoppingList).filter(ShoppingList.user_id == owner.id, ShoppingList.shop_date == day)).order_by(ShoppingList.id.asc()).first()
            if not lst and adding:
                dd = _date.fromisoformat(day)
                lst = ShoppingList(user_id=owner.id, booking_id=None, title=f"Shopping · {dd:%a} {dd.day} {dd:%b}", shop_date=day, items=[])
                db.add(lst)
                db.flush()
        if not lst:
            continue
        lst.items = apply_list_op("shop", lst.items, op)
        flag_modified(lst, "items")
        touched[lst.id] = lst
    db.commit()
    return {"lists": [to_dict(l) for l in touched.values()],
            "pages": {str(k): {"prep": list(v.prep or [])} for k, v in pages.items()}}


# ───────────────────────────── cook day ─────────────────────────────
def cook_jobs(db: Session, owner: User, day: str) -> list[Booking]:
    from .jobs import ensure_plan, service_of, setup_for

    try:
        d = _date.fromisoformat(day)
    except ValueError:
        return []
    setup = setup_for(db, owner)
    rows = (db.query(Booking).filter(Booking.user_id == owner.id, Booking.status.in_(("confirmed", "in_prep", "completed")),
                                     Booking.date >= (d - timedelta(days=1)).isoformat(), Booking.date <= (d + timedelta(days=31)).isoformat(),
                                     Booking.event_type != "Pre-order").all())
    out = []
    for bk in rows:
        svc = service_of(setup, bk)
        if svc.get("category") != "delivered":
            continue
        ensure_plan(db, owner, bk, setup)
        if cook_day_of(bk, svc) == day:
            out.append(bk)
    out.sort(key=lambda b: (b.start_time or "99:99", b.id))
    return out


def cook_summary(db: Session, owner: User, day: str) -> dict | None:
    from .jobs import invoice_for

    jobs = cook_jobs(db, owner, day)
    if not jobs:
        return None
    names = _names(db, owner.id)
    pots = 0
    for b in jobs:
        for ln in menu_lines(invoice_for(db, owner.id, b)):
            if SIZE_TAIL.search(ln["description"]):
                pots += int(ln["qty"])
    return {"day": day, "jobs": len(jobs), "clients": [names[b.client_id].name if b.client_id in names else b.title for b in jobs],
            "containers": pots}


@router.get("/cook/{day}")
def cook_day(day: str, db: Session = Depends(get_db), user: User = Depends(require_active)):
    from .jobs import invoice_for, pay_states, service_of, setup_for

    owner = _owner(db, user)
    if not _valid_day(day):
        raise HTTPException(422, "Pick a day")
    jobs = cook_jobs(db, owner, day)
    names = _names(db, owner.id)
    setup = setup_for(db, owner)
    pay = pay_states(db, owner.id, jobs)
    row = db.query(CookDay).filter(CookDay.user_id == owner.id, CookDay.day == day).first()
    db.commit()
    out = []
    for b in jobs:
        inv = invoice_for(db, owner.id, b)
        out.append({"id": b.id, "who": names[b.client_id].name if b.client_id in names else b.title, "service": service_of(setup, b).get("name", ""),
                    "day_label": service_of(setup, b).get("day_label", ""), "date": b.date, "time": b.start_time or "",
                    "pay": pay.get(b.id, "unpaid"), "lines": menu_lines(inv)})
    return {"day": day, "jobs": out, "state": dict(row.state or {}) if row else {}}


def _clean_state(raw: dict) -> dict:
    def flags(v):
        return {str(k)[:160]: True for k, x in (v or {}).items() if x} if isinstance(v, dict) else {}

    edits = {str(k)[:160]: str(x)[:300] for k, x in (raw.get("edits") or {}).items() if str(x).strip()} if isinstance(raw.get("edits"), dict) else {}
    extra = []
    for it in (raw.get("extra") or [])[:80] if isinstance(raw.get("extra"), list) else []:
        if not isinstance(it, dict):
            continue
        key = str(it.get("key") or "")[:40]
        if not key:
            continue
        if it.get("time"):
            extra.append({"key": key, "time": str(it["time"])[:10], "after": str(it.get("after") or "")[:160]})
        elif str(it.get("text") or "").strip():
            extra.append({"key": key, "text": str(it["text"]).strip()[:300], "after": str(it.get("after") or "")[:160]})
    return {"done": flags(raw.get("done")), "edits": edits, "extra": extra, "packed": flags(raw.get("packed"))}


@router.put("/cook/{day}")
def save_cook_day(day: str, payload: dict = Body(...), db: Session = Depends(get_db), user: User = Depends(require_active)):
    owner = _owner(db, user)
    if not _valid_day(day):
        raise HTTPException(422, "Pick a day")
    row = db.query(CookDay).filter(CookDay.user_id == owner.id, CookDay.day == day).first()
    if not row:
        row = CookDay(user_id=owner.id, day=day, state={})
        db.add(row)
    row.state = _clean_state(payload.get("state") if isinstance(payload.get("state"), dict) else payload)
    db.commit()
    return {"day": day, "state": dict(row.state)}


@router.get("/cook-days")
def cook_days(from_date: str, to_date: str, db: Session = Depends(get_db), user: User = Depends(require_active)):
    """Which days in a range have a batch cook (for the Diary's "Open the cook day")."""
    from .jobs import ensure_plan, service_of, setup_for

    owner = _owner(db, user)
    try:
        a, b = _date.fromisoformat(from_date), _date.fromisoformat(to_date)
    except ValueError:
        raise HTTPException(422, "Pick the days")
    if (b - a).days > 62:
        b = a + timedelta(days=62)
    setup = setup_for(db, owner)
    rows = (db.query(Booking).filter(Booking.user_id == owner.id, Booking.status.in_(("confirmed", "in_prep", "completed")),
                                     Booking.date >= a.isoformat(), Booking.date <= (b + timedelta(days=31)).isoformat(),
                                     Booking.event_type != "Pre-order").all())
    days: dict[str, int] = {}
    for bk in rows:
        svc = service_of(setup, bk)
        if svc.get("category") != "delivered":
            continue
        ensure_plan(db, owner, bk, setup)
        cd = cook_day_of(bk, svc)
        if cd and a.isoformat() <= cd <= b.isoformat():
            days[cd] = days.get(cd, 0) + 1
    db.commit()
    return {"days": days}


# ───────────────────────────── money ─────────────────────────────
# Turnover = the money that came in: paid invoices, paid order pages (Clean Dream, pop-ups, Christmas trays: pre-orders have
# no invoice) and paid date-hold deposits (they're taken off the final invoice as a minus line, so without them the
# invoices alone come up short). A day counts from: an invoice's paid date (else its issue date), an order's paid time (else
# its collection day), a deposit's job day (a deposit has no paid date of its own). Spent = expenses; profit = turnover − spent.
ORDER_PAID = ("paid", "collected")


def _ym(day: str) -> tuple[int, int]:
    try:
        y, m = int((day or "")[:4]), int((day or "")[5:7])
    except ValueError:
        return (0, 0)
    return (y, m) if 2000 <= y <= 2100 and 1 <= m <= 12 else (0, 0)


def money_overview(db: Session, uid: int, invoices: list[Invoice], today: _date) -> dict:
    from ..models import Expense, PreOrder
    from ..tidy import MERGED_NOTE

    by_id = {b.id: b for b in db.query(Booking).filter(Booking.user_id == uid).all()}
    entries: list[tuple[str, str, float, str]] = []      # (kind, day, amount, service name)
    for i in invoices:
        if i.status != "paid":
            continue
        bk = by_id.get(i.booking_id)
        plan = bk.job_plan if bk and isinstance(bk.job_plan, dict) else {}
        name = str(i.service_type or plan.get("service") or (bk.event_type if bk else "") or "").strip()
        entries.append(("invoices", i.paid_date or i.issue_date or "", _invoice_total(i), name or "No service set"))
    for o in db.query(PreOrder).filter(PreOrder.user_id == uid, PreOrder.status.in_(ORDER_PAID)).all():
        day = o.paid_at.date().isoformat() if o.paid_at else (o.for_date or "")
        entries.append(("orders", day, round(float(o.subtotal or 0), 2), (o.offer_title or "Order page").strip()))
    for b in by_id.values():
        if b.deposit_paid and (b.deposit_amount or 0) > 0 and MERGED_NOTE not in (b.notes or ""):
            entries.append(("deposits", b.date or "", round(float(b.deposit_amount), 2), "Date deposits"))
    expenses = db.query(Expense).filter(Expense.user_id == uid).all()

    def blank_year() -> dict:
        return {"months": [{"in": 0.0, "invoices": 0.0, "orders": 0.0, "deposits": 0.0, "invoiced": 0.0, "spent": 0.0} for _ in range(12)],
                "services": {}, "categories": {}}

    years: dict[int, dict] = {today.year: blank_year()}
    all_time = {"invoices": 0.0, "orders": 0.0, "deposits": 0.0, "spent": 0.0}
    month_in = 0.0
    for kind, day, amount, name in entries:
        all_time[kind] += amount
        y, m = _ym(day)
        if not y:
            continue
        cell = years.setdefault(y, blank_year())
        cell["months"][m - 1][kind] += amount
        cell["months"][m - 1]["in"] += amount
        key = (kind, name.lower())
        svc = cell["services"].setdefault(key, {"name": name, "kind": kind, "amount": 0.0, "n": 0})
        svc["amount"] += amount
        svc["n"] += 1
        if (y, m) == (today.year, today.month):
            month_in += amount
    for i in invoices:
        y, m = _ym(i.issue_date or "")
        if y and i.status in ("sent", "overdue", "paid"):      # sent out (drafts aren't invoiced yet)
            years.setdefault(y, blank_year())["months"][m - 1]["invoiced"] += _invoice_total(i)
    month_spent = 0.0
    for e in expenses:
        amount = float(e.amount or 0)
        all_time["spent"] += amount
        y, m = _ym(e.date or "")
        if not y:
            continue
        cell = years.setdefault(y, blank_year())
        cell["months"][m - 1]["spent"] += amount
        cat = (e.category or "Other").strip() or "Other"
        cell["categories"][cat] = cell["categories"].get(cat, 0.0) + amount
        if (y, m) == (today.year, today.month):
            month_spent += amount

    def r2(v: float) -> float:
        return round(v + 0.0, 2)

    out_years = {}
    for y, cell in sorted(years.items()):
        months = [{k: r2(v) for k, v in mo.items()} for mo in cell["months"]]
        got, spent = sum(mo["in"] for mo in months), sum(mo["spent"] for mo in months)
        out_years[str(y)] = {
            "months": months, "in": r2(got), "spent": r2(spent), "profit": r2(got - spent),
            "invoiced": r2(sum(mo["invoiced"] for mo in months)),
            "services": sorted(({**s, "amount": r2(s["amount"])} for s in cell["services"].values()), key=lambda s: -s["amount"]),
            "categories": [{"category": c, "amount": r2(a)} for c, a in sorted(cell["categories"].items(), key=lambda kv: -kv[1])],
        }
    turnover = all_time["invoices"] + all_time["orders"] + all_time["deposits"]
    this_year = out_years[str(today.year)]
    return {
        "turnover": r2(turnover), "invoices": r2(all_time["invoices"]), "orders": r2(all_time["orders"]), "deposits": r2(all_time["deposits"]),
        "spent": r2(all_time["spent"]), "profit": r2(turnover - all_time["spent"]),
        "this_year": this_year["in"], "spent_year": this_year["spent"], "profit_year": this_year["profit"],
        "this_month": r2(month_in), "spent_month": r2(month_spent),
        "year": today.year, "years": out_years,
        "expenses": [{"id": e.id, "date": e.date, "description": e.description, "category": e.category, "amount": r2(float(e.amount or 0)),
                      "supplier": e.supplier, "receipt_url": e.receipt_url, "booking_id": e.booking_id}
                     for e in sorted(expenses, key=lambda e: (e.date or "", e.id), reverse=True)],
    }


@router.get("/money")
def money(db: Session = Depends(get_db), user: User = Depends(require_active)):
    if not _finance(user):
        raise HTTPException(403, "Money is for the business owner")
    owner = _owner(db, user)
    uid = owner.id
    clients = _names(db, uid)
    today = _date.today()
    month = today.replace(day=1).isoformat()
    rows = db.query(Invoice).filter(Invoice.user_id == uid, Invoice.status != "void").order_by(Invoice.issue_date.desc(), Invoice.id.desc()).all()

    def row(i: Invoice) -> dict:
        late = i.status == "overdue" or (i.status == "sent" and i.due_date and i.due_date < today.isoformat())
        return {"id": i.id, "number": i.number, "status": "overdue" if late else i.status, "total": _invoice_total(i),
                "client": clients[i.client_id].name if i.client_id in clients else "", "client_id": i.client_id,
                "booking_id": i.booking_id, "service_date": i.service_date, "service_type": i.service_type,
                "issue_date": i.issue_date, "paid_date": i.paid_date, "file": bool(i.file_url),
                "email": bool(i.client_id in clients and clients[i.client_id].email)}

    owed = [row(i) for i in rows if i.status in ("sent", "overdue")]
    drafts = [row(i) for i in rows if i.status == "draft"]
    paid = [row(i) for i in rows if i.status == "paid"]
    paid_month = [p for p in paid if (p["paid_date"] or p["issue_date"] or "") >= month]
    overview = money_overview(db, uid, rows, today)
    overview.update({"owed": round(sum(r["total"] for r in owed), 2), "owed_n": len(owed),
                     "overdue_n": sum(1 for r in owed if r["status"] == "overdue")})
    return {"owed": owed, "drafts": drafts, "paid": paid, "overview": overview,
            "totals": {"owed": round(sum(r["total"] for r in owed), 2), "paid_month": round(sum(r["total"] for r in paid_month), 2),
                       "paid_month_n": len(paid_month)}}


# ───────────────────────────── your website ─────────────────────────────
# Ellice's own site is read from what it publishes: thecreatistecatering.com's Batchfully Made price list (keep in step with
# BATCHFULLY_LIST in site/src/content/site.js; the reading below makes it one saved menu in Command so it's suggested as she
# types an invoice). Other chefs paste their price list instead, until reading any website is built.
OWNER_SITE = "thecreatistecatering.com"
OWNER_SITE_MENU = {
    "title": "Batchfully Made price list",
    "sections": [
        ("Proteins", [("Garlic & herb prawns", 13, 22), ("Salmon bites", 10.5, 17.5), ("Salmon", 10, 16.5), ("Blackened Cajun basa", 9, 15),
                      ("Tuna fishcakes", 9, 15), ("Chicken thigh", 9, 15), ("Chicken wings", 8.5, 14), ("Chicken drumsticks", 8.5, 14),
                      ("Turkey meatballs", 9, 15), ("Beef mince", 9.5, 15.5), ("Lamb koftas", 10, 16.5)]),
        ("Pastas", [("Prawn pasta", 10, 15), ("Creamy Alfredo pasta", 8, 13), ("Chicken pasta", 8, 13), ("Sausage pasta", 8, 13),
                    ("Tuna pasta salad", 8, 13)]),
        ("Baked", [("Mac & cheese", 6, 8.5, ("17oz foil pack", "23oz foil pack"))]),
        ("Sides", [("Creamy red potato mash", 6.5, 10), ("Sweet potato & halloumi hash", 7, 10.5), ("Roast cubed sweet potato", 6, 7.5),
                   ("Whole roasted sweet potato", 5.5, 7.5), ("Baked plantain", 6, 9), ("Fragrant coconut white rice", 6, 9),
                   ("Rice & peas", 6.5, 9.5), ("Tomato & red pepper bulgur", 6, 9), ("Seasoned rice", 5.5, 8.5), ("Boiled eggs", 5.5, 8.5)]),
        ("Vegetables", [("Asparagus & tenderstem broccoli", 6.5, 10), ("Honey glazed carrots", 5.5, 8.5), ("Mixed salad with avocado", 5.5, 8.5),
                        ("Sweetcorn cobettes", 5, 7.5), ("Steamed mixed veg", 5, 7.5), ("Beetroot", 5, 7.5)]),
        ("Sauces & dressings", [("Sweet chilli BBQ sauce", 2), ("Garlic white sauce", 2), ("Hot honey dressing", 0.5),
                                ("Balsamic & honey dressing", 0.5)]),
    ],
}
SITE_MENU_TYPE = "From your website"
PRICE_RE = re.compile(r"^(.*?)[\s:·,-]*£\s?(\d+(?:\.\d{1,2})?)(?:\s*/\s*£?\s?(\d+(?:\.\d{1,2})?))?\s*$")


def owner_site(owner: User) -> bool:
    return owner.role == "admin" and (owner.email or "").lower() == config.ADMIN_EMAIL.lower()


def _courses_from_owner_menu() -> list[dict]:
    courses = []
    for section, items in OWNER_SITE_MENU["sections"]:
        for it in items:
            name = it[0]
            cid = re.sub(r"[^a-z0-9]+", "-", f"{section}-{name}".lower()).strip("-")
            if len(it) >= 3:
                labels = it[3] if len(it) > 3 else ("32oz", "58oz")
                courses.append({"id": cid, "course": section, "name": name, "notes": "", "price": 0,
                                "sizes": [{"id": f"{cid}-s", "label": labels[0], "price": it[1]}, {"id": f"{cid}-l", "label": labels[1], "price": it[2]}]})
            else:
                courses.append({"id": cid, "course": section, "name": name, "notes": "", "price": it[1]})
    return courses


def courses_from_text(text: str) -> list[dict]:
    """A pasted price list, one dish a line: "Jollof rice £38", "Chicken thigh £9 / £15" (two sizes), a line with no
    price is a heading for the lines under it."""
    courses, section = [], ""
    for raw in (text or "").splitlines()[:400]:
        s = raw.strip().strip("•*-").strip()
        if not s:
            continue
        m = PRICE_RE.match(s)
        if not m:
            section = s.rstrip(":")[:60]
            continue
        name = m.group(1).strip(" :·,-")[:120]
        if not name:
            continue
        cid = f"p{len(courses) + 1}"
        if m.group(3):
            courses.append({"id": cid, "course": section, "name": name, "notes": "", "price": 0,
                            "sizes": [{"id": f"{cid}-s", "label": "Small", "price": float(m.group(2))},
                                      {"id": f"{cid}-l", "label": "Large", "price": float(m.group(3))}]})
        else:
            courses.append({"id": cid, "course": section, "name": name, "notes": "", "price": float(m.group(2))})
    return courses


def _site_menu(db: Session, uid: int) -> Menu | None:
    return db.query(Menu).filter(Menu.user_id == uid, Menu.menu_type == SITE_MENU_TYPE).order_by(Menu.id.asc()).first()


def _site_view(db: Session, owner: User) -> dict:
    from .jobs import requestable_setup, setup_for
    from ..models import PreOrder

    uid = owner.id
    mods = owner.modules or {}
    site = dict(mods.get("site") or {})
    linked = {k: bool((site.get("linked") or {}).get(k, True)) for k in SITE_PARTS}
    since = datetime.now(timezone.utc).replace(tzinfo=None) - timedelta(days=90)
    enquiries = db.query(Booking).filter(Booking.user_id == uid, Booking.notes.contains(ENQ_MARK), Booking.created_at >= since).count()
    setup = setup_for(db, owner)
    services = [s["name"] for s in setup.get("services") or []]
    req = [s["name"] for s in requestable_setup(db, owner)]
    offers = [o.get("title") or o.get("slug") for o in ([owner.preorder_offer] if owner.preorder_offer else []) + list(owner.preorder_offers or []) if isinstance(o, dict) and (o.get("title") or o.get("slug"))]
    orders = db.query(PreOrder).filter(PreOrder.user_id == uid, PreOrder.created_at >= since).count()
    reviews = db.query(ClientReview).filter(ClientReview.user_id == uid, ClientReview.source == "public").count()
    menu = _site_menu(db, uid)
    dishes = len(menu.courses or []) if menu else 0
    return {
        "url": site.get("url", ""), "read": bool(site.get("read")), "owner_site": owner_site(owner),
        "enquiry_link": f"/enquire/{owner.enquiry_token}" if owner.enquiry_token else "",
        "menu": {"id": menu.id, "dishes": dishes, "active": bool(menu.active)} if menu else None,
        "parts": [
            {"k": "form", "name": "Enquiry form", "linked": True, "to": "Lands in Enquiries",
             "stat": f"{enquiries} enquir{'y' if enquiries == 1 else 'ies'} in the last 3 months"},
            {"k": "menu", "name": "Menus & price list", "linked": bool(menu and menu.active and linked["menu"]),
             "to": "Suggested as you type invoices", "stat": f"{dishes} dishes" if menu else "Not read yet"},
            {"k": "services", "name": "Services", "linked": True, "to": "Sets each job's shop and prep days",
             "stat": ", ".join(services[:4]) + (f" and {len(services) - 4} more" if len(services) > 4 else "") if services else "None set yet"},
            {"k": "reserve", "name": "Reserve your date", "linked": bool(req), "to": "Lands on the client for you to accept",
             "stat": f"{len(req)} service{'s' if len(req) != 1 else ''} clients can request" if req else "No services open to requests"},
            {"k": "ordering", "name": "Order pages", "linked": bool(offers), "to": "Orders land in your Diary",
             "stat": " · ".join(offers[:3]) + (f" · {orders} orders in 3 months" if orders else "") if offers else "No order pages"},
            {"k": "reviews", "name": "Reviews", "linked": True, "to": "You approve before they show",
             "stat": f"{reviews} from your website" if reviews else "None yet"},
        ],
    }


@router.get("/site")
def site_view(db: Session = Depends(get_db), user: User = Depends(require_active)):
    return _site_view(db, _owner(db, user))


@router.post("/site/read")
def read_site(payload: dict = Body(default={}), db: Session = Depends(get_db), user: User = Depends(require_active)):
    """Link the website: remember its address and bring its price list in as a saved menu (Ellice's own site is read from
    what it publishes; anyone else pastes their price list as `menu_text`)."""
    if user.role == "staff":
        raise HTTPException(403, "Only the business owner can link the website")
    owner = _owner(db, user)
    url = _clean_url(payload.get("url") or (owner.modules or {}).get("site", {}).get("url") or "")
    if not url:
        raise HTTPException(422, "Type your website's address, like yourbusiness.com")
    text = str(payload.get("menu_text") or "")
    courses: list[dict] = []
    title = "Your price list"
    if owner_site(owner) and url.split("/")[0].lower().removeprefix("www.") == OWNER_SITE:
        courses, title = _courses_from_owner_menu(), OWNER_SITE_MENU["title"]
    elif text.strip():
        courses = courses_from_text(text)
        if not courses:
            raise HTTPException(422, "No prices found. Put one dish a line with its price, like “Jollof rice £38”.")
    menu = _site_menu(db, owner.id)
    if courses:
        if not menu:
            menu = Menu(user_id=owner.id, title=title, menu_type=SITE_MENU_TYPE, description=f"From {url}", courses=courses, active=True)
            db.add(menu)
        else:
            menu.title, menu.courses, menu.description, menu.active = title, courses, f"From {url}", True
    mods = dict(owner.modules or {})
    site = dict(mods.get("site") or {})
    site.update(url=url, read=True)
    linked = dict(site.get("linked") or {})
    linked["menu"] = True if courses else linked.get("menu", True)
    site["linked"] = linked
    mods["site"] = site
    mods.setdefault("mode", "classic")
    mods.setdefault("on", [])
    owner.modules = mods
    db.commit()
    out = _site_view(db, owner)
    out["found_menu"] = bool(courses)
    return out


@router.post("/site/menu")
def link_site_menu(payload: dict = Body(...), db: Session = Depends(get_db), user: User = Depends(require_active)):
    """Switch the website's price list on or off as invoice suggestions: {on: bool}."""
    if user.role == "staff":
        raise HTTPException(403, "Only the business owner can change this")
    owner = _owner(db, user)
    menu = _site_menu(db, owner.id)
    if not menu:
        raise HTTPException(404, "Link your website first")
    menu.active = bool(payload.get("on"))
    mods = dict(owner.modules or {})
    site = dict(mods.get("site") or {})
    site["linked"] = {**(site.get("linked") or {}), "menu": menu.active}
    mods["site"] = site
    owner.modules = mods
    db.commit()
    return _site_view(db, owner)


# ───────────────────────────── badges ─────────────────────────────
@router.get("/badges")
def badges(db: Session = Depends(get_db), user: User = Depends(require_active)):
    owner = _owner(db, user)
    new = len([e for e in enquiry_list(db, owner) if e["state"] == "new"])
    return {"enquiries": new}
