"""Invoices, expenses and finance reporting."""
import uuid
from datetime import date, datetime
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from .. import config, mailer
from ..auth import require_active
from ..database import get_db
from ..models import Booking, Client, Expense, Invoice, User
from ..utils import crud_router, effective_doc_format, get_owned, log_activity, next_doc_seq, render_doc_number, to_dict, ws_id

invoices = crud_router(
    Invoice, required=(), search_fields=("number", "notes"),
    default_order=lambda m: [m.created_at.desc()],
)
expenses = crud_router(
    Expense, required=("description",), search_fields=("description", "category", "supplier"),
    default_order=lambda m: [m.date.desc()],
)

router = APIRouter()


def invoice_total(inv: Invoice) -> float:
    subtotal = sum((i.get("qty") or 0) * (i.get("unit_price") or 0) for i in (inv.items or []))
    taxed = (subtotal - (inv.discount or 0)) * (1 + (inv.tax_rate or 0) / 100)
    return round(max(taxed, 0), 2)


@router.get("/summary")
def summary(year: int | None = None, db: Session = Depends(get_db), user=Depends(require_active)):
    year = year or date.today().year
    invs = db.query(Invoice).filter(Invoice.user_id == ws_id(user)).all()
    exps = db.query(Expense).filter(Expense.user_id == ws_id(user)).all()

    monthly = [{"month": m, "invoiced": 0.0, "paid": 0.0, "expenses": 0.0} for m in range(1, 13)]
    totals = {"invoiced": 0.0, "paid": 0.0, "outstanding": 0.0, "expenses": 0.0}
    by_category: dict[str, float] = {}

    def month_of(datestr: str):
        try:
            y, m, _ = datestr.split("-")
            return (int(y), int(m))
        except (ValueError, AttributeError):
            return (0, 0)

    for inv in invs:
        if inv.status == "void":
            continue
        total = invoice_total(inv)
        y, m = month_of(inv.issue_date)
        if y == year:
            monthly[m - 1]["invoiced"] += total
        totals["invoiced"] += total
        if inv.status == "paid":
            totals["paid"] += total
            py, pm = month_of(inv.paid_date or inv.issue_date)
            if py == year:
                monthly[pm - 1]["paid"] += total
        elif inv.status in ("sent", "overdue"):
            totals["outstanding"] += total

    for exp in exps:
        totals["expenses"] += exp.amount or 0
        y, m = month_of(exp.date)
        if y == year:
            monthly[m - 1]["expenses"] += exp.amount or 0
        if exp.category:
            by_category[exp.category] = by_category.get(exp.category, 0) + (exp.amount or 0)

    totals = {k: round(v, 2) for k, v in totals.items()}
    totals["profit"] = round(totals["paid"] - totals["expenses"], 2)
    open_invoices = [
        {**to_dict(i), "total": invoice_total(i)}
        for i in invs if i.status in ("sent", "overdue")
    ]
    return {
        "year": year,
        "totals": totals,
        "monthly": [{**m, "invoiced": round(m["invoiced"], 2), "paid": round(m["paid"], 2), "expenses": round(m["expenses"], 2)} for m in monthly],
        "by_category": [{"category": k, "amount": round(v, 2)} for k, v in sorted(by_category.items(), key=lambda kv: -kv[1])],
        "open_invoices": open_invoices,
    }


@invoices.post("/{invoice_id}/share")
def share_invoice(invoice_id: int, send: bool = False, db: Session = Depends(get_db), user=Depends(require_active)):
    """Mint (once) the read-only public link for an in-app invoice. With send=true, also
    emails the client the link and marks the invoice sent."""
    inv = get_owned(db, Invoice, invoice_id, ws_id(user))
    if not inv.public_token:
        inv.public_token = uuid.uuid4().hex
    link = f"{config.APP_URL.rstrip('/')}/i/{inv.public_token}"
    emailed = False
    if send:
        if inv.status == "draft":
            inv.status = "sent"
        owner = db.get(User, ws_id(user))
        client = db.get(Client, inv.client_id) if inv.client_id else None
        if client and client.user_id == ws_id(user) and client.email:
            biz = (owner.business_name or owner.name) if owner else "your caterer"
            mailer.send_email(
                client.email, f"Invoice {inv.number} from {biz}",
                f"Hi {client.name},\n\nYour invoice {inv.number} is ready to view and download here:\n{link}\n\n{biz}",
            )
            emailed = True
        log_activity(db, user, "updated", inv, summary=f"Sent invoice {inv.number or inv.id}")
    db.commit()
    db.refresh(inv)
    return {**to_dict(inv), "public_url": link, "emailed": emailed}


DEFAULT_RECEIPT_EMAIL = (
    "Hi {client},\n\nThank you, your payment of {amount} for invoice {number} has been received on {date}. "
    "This email is your receipt.\n\nYour receipt document is here to keep or print:\n{link}\n\n{business}"
)


def render_receipt(inv: Invoice, owner: User | None, client: Client | None, link: str) -> dict:
    """The receipt-of-payment email for an invoice, with the chef's template (or the built-in one) filled in.
    Pure: nothing sent. `to` is empty when the client has no email on file."""
    total = invoice_total(inv)
    cur = (owner.currency if owner and getattr(owner, "currency", None) else "GBP")
    sym = {"GBP": "£", "EUR": "€", "USD": "$"}.get(cur, "")
    biz = (owner.business_name or owner.name) if owner else "your caterer"
    fill = {"{client}": (client.name if client else "") or "", "{number}": inv.number or str(inv.id), "{amount}": f"{sym}{total:,.2f}",
            "{date}": inv.paid_date or date.today().isoformat(), "{link}": link, "{business}": biz}
    body = (owner.receipt_email_template or "").strip() if owner else ""
    if not body:
        body = DEFAULT_RECEIPT_EMAIL
    for k, v in fill.items():
        body = body.replace(k, v)
    return {"to": (client.email if client else "") or "", "subject": f"Receipt of payment: invoice {inv.number or inv.id} from {biz}", "body": body}


@invoices.get("/{invoice_id}/receipt-preview")
def receipt_preview(invoice_id: int, db: Session = Depends(get_db), user=Depends(require_active)):
    """Exactly what 'Confirm paid + receipt' will email, before it goes. Changes nothing."""
    inv = get_owned(db, Invoice, invoice_id, ws_id(user))
    owner = db.get(User, ws_id(user))
    client = db.get(Client, inv.client_id) if inv.client_id else None
    if client and client.user_id != ws_id(user):
        client = None
    if not inv.public_token:  # the preview shows the real receipt document, so the link has to exist
        inv.public_token = uuid.uuid4().hex
        db.commit()
    link = f"{config.APP_URL.rstrip('/')}/i/{inv.public_token}/receipt"
    return {**render_receipt(inv, owner, client, link), "marks_paid": inv.status != "paid", "status": inv.status,
            "receipt_url": link + ("?preview=1" if inv.status != "paid" else "")}


@invoices.post("/{invoice_id}/receipt")
def send_receipt(invoice_id: int, db: Session = Depends(get_db), user=Depends(require_active)):
    """Confirm an invoice as paid and email the client a receipt of payment (with the invoice link).
    Marks the invoice paid (today) if it isn't already. Returns {emailed, public_url}."""
    inv = get_owned(db, Invoice, invoice_id, ws_id(user))
    owner = db.get(User, ws_id(user))
    client = db.get(Client, inv.client_id) if inv.client_id else None
    if inv.status != "paid":
        inv.status = "paid"
        inv.paid_date = inv.paid_date or date.today().isoformat()
    if not inv.public_token:
        inv.public_token = uuid.uuid4().hex
    link = f"{config.APP_URL.rstrip('/')}/i/{inv.public_token}/receipt"
    emailed = False
    if client and client.user_id == ws_id(user) and client.email:
        mail = render_receipt(inv, owner, client, link)
        mailer.send_email(mail["to"], mail["subject"], mail["body"])
        emailed = True
    log_activity(db, user, "updated", inv, summary=f"Receipt sent for invoice {inv.number or inv.id}" if emailed else f"Marked invoice {inv.number or inv.id} paid")
    db.commit()
    db.refresh(inv)
    return {**to_dict(inv), "public_url": link, "emailed": emailed}


@invoices.post("/{invoice_id}/duplicate")
def duplicate_invoice(invoice_id: int, db: Session = Depends(get_db), user=Depends(require_active)):
    """Copy an invoice into a fresh draft (new number, no sent-link/paid state) — the
    quickest way to raise the next similar invoice."""
    src = get_owned(db, Invoice, invoice_id, ws_id(user))
    owner = db.get(User, ws_id(user))
    seq = next_doc_seq(db, Invoice, ws_id(user))
    fmt = effective_doc_format(owner, "invoice") if owner else "INV-{YYYY}-{nnn}"
    dup = Invoice(
        # An invoice that put its own booking in the Diary isn't linked to it again: the copy gets its own date and booking.
        user_id=ws_id(user), booking_id=None if src.service_date else src.booking_id, client_id=src.client_id, service_type=src.service_type,
        service_package=src.service_package, service_time=src.service_time,
        number=render_doc_number(fmt, seq), status="draft",
        issue_date=date.today().isoformat(), due_date="", paid_date="",
        items=[dict(i) for i in (src.items or [])],
        tax_rate=src.tax_rate, discount=src.discount,
        deposit_type=src.deposit_type, deposit_value=src.deposit_value, notes=src.notes,
    )
    db.add(dup)
    db.commit()
    db.refresh(dup)
    log_activity(db, user, "created", dup, summary=f"Duplicated invoice {src.number or src.id}")
    return to_dict(dup)


@router.get("/next-invoice-number")
def next_invoice_number(db: Session = Depends(get_db), user=Depends(require_active)):
    owner = db.get(User, ws_id(user))  # staff use their owner's format
    seq = next_doc_seq(db, Invoice, ws_id(user))
    fmt = effective_doc_format(owner, "invoice") if owner else "INV-{YYYY}-{nnn}"
    return {"number": render_doc_number(fmt, seq), "seq": seq, "format": fmt}


def _invoice_subtotal(inv: Invoice) -> float:
    return round(sum((i.get("qty") or 0) * (i.get("unit_price") or 0) for i in (inv.items or [])), 2)


@router.get("/export/invoices.csv")
def export_invoices(db: Session = Depends(get_db), user=Depends(require_active)):
    """Invoices as CSV for the accountant. Owner-only + Pro (gated on the router mount)."""
    from .exports import csv_response

    invs = db.query(Invoice).filter(Invoice.user_id == ws_id(user)).order_by(Invoice.issue_date.asc()).all()
    names = {c.id: c.name for c in db.query(Client).filter(Client.user_id == ws_id(user)).all()}
    rows = [
        [
            inv.number, inv.status, inv.issue_date, inv.due_date, inv.paid_date,
            names.get(inv.client_id, ""), _invoice_subtotal(inv), inv.discount,
            inv.tax_rate, invoice_total(inv), inv.notes,
        ]
        for inv in invs
    ]
    return csv_response(
        "creatiste-invoices.csv",
        ["Number", "Status", "Issued", "Due", "Paid on", "Client", "Subtotal",
         "Discount", "Tax %", "Total", "Notes"],
        rows,
    )


@router.get("/export/expenses.csv")
def export_expenses(db: Session = Depends(get_db), user=Depends(require_active)):
    from .exports import csv_response

    exps = db.query(Expense).filter(Expense.user_id == ws_id(user)).order_by(Expense.date.asc()).all()
    rows = [[e.date, e.category, e.description, e.supplier, e.amount] for e in exps]
    return csv_response(
        "creatiste-expenses.csv",
        ["Date", "Category", "Description", "Supplier", "Amount"],
        rows,
    )


@invoices.post("/{invoice_id}/sync-booking")
def sync_booking(invoice_id: int, db: Session = Depends(get_db), user=Depends(require_active)):
    """Invoice-first: an invoice with a client and a service date keeps one booking in step with it, so the Diary,
    capacity, shopping, tasks and deposit credit all see work that was only ever invoiced. Nothing to enter twice:

      * no booking yet  -> one is created (quoted while the invoice is a draft, confirmed once it is sent or paid);
      * a request or pencilled booking for that client and day -> it is adopted, not duplicated;
      * already linked  -> its date, type and price follow the invoice (unless another invoice shares that booking).
    A booking that is further on than the invoice (confirmed, in prep, completed) is never moved back.

    A job with more than one invoice keeps its day, price and service, but the shop / prep days picked on whichever invoice
    is saved still go onto it; an invoice moved to another day leaves that job and becomes (or joins) the job on its day."""
    from .jobs import apply_invoice, apply_invoice_days, job_where, plan_days

    inv = get_owned(db, Invoice, invoice_id, ws_id(user))
    if not inv.client_id:
        return {"ok": False, "reason": "Choose the client to put this job in your Diary."}
    if not inv.service_date:
        return {"ok": False, "reason": "Add the service day to put this job in your Diary."}
    client = db.get(Client, inv.client_id)
    st = (inv.service_type or "").strip()
    total = invoice_total(inv)
    want = "confirmed" if inv.status in ("sent", "paid", "overdue") else "quoted"
    uid = ws_id(user)
    owner = db.get(User, uid)
    bk = db.get(Booking, inv.booking_id) if inv.booking_id else None
    if bk and bk.user_id != uid:
        bk = None
    created = False
    order = {"enquiry": 0, "quoted": 1, "confirmed": 2, "in_prep": 3, "completed": 4, "cancelled": 0}

    def forward(b: Booking) -> None:
        """Further on, never back: a sent or paid invoice confirms the job (an unpaid date request waits for its deposit)."""
        if not (b.date_hold and not b.deposit_paid) and order.get(want, 0) > order.get(b.status, 0):
            b.status = want

    if bk:
        shared = db.query(Invoice.id).filter(Invoice.user_id == uid, Invoice.booking_id == bk.id, Invoice.id != inv.id).first()
        if shared:
            if inv.service_date == bk.date or inv.service_date in plan_days(bk):
                forward(bk)
                apply_invoice_days(db, owner, bk, inv)
                db.commit()
                return {"ok": True, "booking_id": bk.id, "created": False, "shared": True, "where": job_where(db, owner, bk)}
            bk = None   # this invoice is for another day now: it leaves that job (the other invoice keeps it)
    if not bk:
        bk = (db.query(Booking).filter(Booking.user_id == uid, Booking.client_id == inv.client_id, Booking.date == inv.service_date,
                                       Booking.status.in_(["enquiry", "quoted", "confirmed", "in_prep"])).order_by(Booking.id.asc()).first())
    if not bk:
        bk = Booking(user_id=uid, client_id=inv.client_id, title=f"{client.name if client else 'Client'} · {st or 'Booking'}",
                     event_type=st, status=want, date=inv.service_date, quoted_price=total, notes="Created from an invoice.")
        db.add(bk)
        created = True
    else:
        bk.date = inv.service_date
        bk.quoted_price = total
        if st and not bk.date_hold:
            bk.event_type = st
        forward(bk)
    # The job's plan (days, start time, shop / prep steps) follows the invoice's service, package, days and time.
    apply_invoice(db, owner, bk, inv)
    db.flush()
    inv.booking_id = bk.id
    db.commit()
    return {"ok": True, "booking_id": bk.id, "created": created, "where": job_where(db, owner, bk)}


# ───────────── drafts put on the platform owner's own account, once ─────────────
# Ellice, 23 Dec 2026: "Using my invoice system in Creatiste command can you generate the breakdown as follows in the excel
# sheet … And save as draft so I can amend" (her Sheet "Caroline fight camp meal costing", tab Meal prices: five meal sets a
# week, £107.50 a week, £430 for 4 weeks, delivery 65p a mile discounted for a social media collaboration). Each draft is
# added at start-up once: its key goes into job_setup["applied"] (kept by every save of her setup), so a draft she deletes
# never comes back. Numbered, dated and seeded with her default notes and deposit exactly as a new invoice in the editor is.
# Status draft: nothing is sent or emailed, and it has no service day, so nothing goes in the Diary until she gives it one.
OWNER_DRAFTS = (
    {
        "key": "draft-caroline-fight-camp-1",
        "client_first_name": "caroline",   # linked only when exactly one of her clients has this first name
        "items": [
            {"section": True, "description": "Fight camp meal plan · 4 weeks · 10 meals a week"},
            {"description": "Lunch: chicken & brown rice · Mon–Wed (3 a week)", "qty": 12, "unit_price": 10.5},
            {"description": "Lunch: chicken pasta · Thu–Fri (2 a week)", "qty": 8, "unit_price": 9.5},
            {"description": "Dinner: salmon & sweet potato · Mon–Tue (2 a week)", "qty": 8, "unit_price": 10.5},
            {"description": "Dinner: turkey & mash · Wed–Thu (2 a week)", "qty": 8, "unit_price": 9.5},
            {"description": "Dinner: fillet steak & sweet potato · Fri (1 a week)", "qty": 4, "unit_price": 17.0},
        ],
        "notes": "£107.50 a week (10 meals a week) for 4 weeks.\n"
                 "Delivery: 65p per mile, discounted in exchange for social media collaboration.",
    },
)


def add_owner_drafts(db: Session) -> int:
    """Put OWNER_DRAFTS on the platform owner's account (her catering business), each once. Sends nothing."""
    owner = db.query(User).filter(User.email == config.ADMIN_EMAIL.lower(), User.role == "admin").first()
    if not owner or not owner.job_setup:
        return 0   # her setup is loaded first at start-up: without it there is nowhere to note a draft as done
    today = datetime.now(ZoneInfo(config.ONBOARDING_TZ)).date()
    added = 0
    for d in OWNER_DRAFTS:
        applied = list((owner.job_setup or {}).get("applied") or [])
        if d["key"] in applied:
            continue
        first = d.get("client_first_name", "").strip().lower()
        matches = [c.id for c in db.query(Client).filter(Client.user_id == owner.id).all()
                   if first and (c.name or "").strip().lower().split()[:1] == [first]]
        # The number her editor would show next; moved on if an invoice already has it (an old one was deleted).
        fmt = effective_doc_format(owner, "invoice")
        taken = {n for (n,) in db.query(Invoice.number).filter(Invoice.user_id == owner.id).all()}
        seq = next_doc_seq(db, Invoice, owner.id)
        number = render_doc_number(fmt, seq, today)
        for _ in range(100):
            if number not in taken:
                break
            seq += 1
            number = render_doc_number(fmt, seq, today)
        default_notes = (owner.invoice_notes_default or "").strip()
        pct = owner.invoice_deposit_percent or 0
        db.add(Invoice(
            user_id=owner.id, client_id=matches[0] if len(matches) == 1 else None, number=number, status="draft",
            issue_date=today.isoformat(), items=[{"id": uuid.uuid4().hex[:12], **it} for it in d["items"]],
            notes=d["notes"] + (f"\n\n{default_notes}" if default_notes else ""),
            deposit_type="percent" if pct else "", deposit_value=pct,
        ))
        owner.job_setup = {**owner.job_setup, "applied": applied + [d["key"]]}
        db.commit()
        added += 1
    return added
