"""Private, token-scoped iCalendar (.ics) feeds of a chef's jobs, shop / prep, date requests, tastings and to-dos.

No login — the secret token in the URL is the credential (like the public enquiry link),
so it can be pasted straight into Apple/Google/Outlook calendar "subscribe by URL". The
chef finds the links under Calendar → Phone & notifications.

Two ways in:
  * /api/calendar/<token>.ics            everything in one calendar (the original link; unchanged);
  * /api/calendar/<token>/<type>.ics     one calendar per colour of the Diary's colour code (FEEDS below), because an
                                         iPhone colours whole calendars, never single events. Each says its colour
                                         (X-APPLE-CALENDAR-COLOR) and /api/calendar/<token>/iphone.mobileconfig adds
                                         them all to an iPhone in one go.
"""
import hashlib
import uuid
from datetime import datetime
from xml.sax.saxutils import escape as _xml

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import Response
from sqlalchemy.orm import Session

from .. import config, ics
from ..database import get_db
from ..models import Appointment, Booking, Client, User

router = APIRouter(prefix="/calendar", tags=["calendar"])

# The Diary's colour code, one phone calendar per colour. Keep in step with frontend/src/diarycolours.js.
FEEDS = {
    "paid": ("Jobs, paid", "#BFA987"),
    "unpaid": ("Jobs, not paid yet", "#F4511E"),
    "preorder": ("Pre-orders", "#8E24AA"),
    "shop": ("Shop", "#43A047"),
    "prep": ("Prep", "#1E88E5"),
    "custom": ("Cook & other steps", "#00897B"),
    "held": ("Date requests", "#D81B60"),
    "todo": ("To-dos & appointments", "#8E8E93"),
}

# Map our statuses onto the three iCal event states.
_BOOKING_ICAL = {
    "enquiry": "TENTATIVE", "quoted": "TENTATIVE", "confirmed": "CONFIRMED",
    "in_prep": "CONFIRMED", "completed": "CONFIRMED",
}
_APPT_ICAL = {"scheduled": "TENTATIVE", "completed": "CONFIRMED"}
_APPT_LABEL = {"tasting": "Tasting", "consultation": "Consultation", "site_visit": "Site visit", "call": "Call"}


def device_of(user_agent: str) -> str:
    """Which calendar app is collecting the feed, from its User-Agent (a browser opening the link doesn't count)."""
    ua = (user_agent or "").lower()
    if "dataaccessd" in ua or ua.startswith("ios/") or ua.startswith("ipados/"):
        return "iPhone or iPad"
    if "calendaragent" in ua or ua.startswith("macos/"):
        return "Mac Calendar"
    if "google" in ua:
        return "Google Calendar"
    if "microsoft" in ua or "outlook" in ua:
        return "Outlook"
    if "mozilla" in ua:
        return "browser"
    return "a calendar app"


def _note_fetch(db: Session, owner: User, user_agent: str) -> None:
    """Remember when a calendar app last collected this feed, so the chef can see the link is working."""
    device = device_of(user_agent)
    if device == "browser":
        return
    rules = dict(owner.diary_rules or {})
    feed = dict(rules.get("feed") or {})
    now = datetime.utcnow().replace(microsecond=0)
    try:
        recent = feed.get("last") and (now - datetime.fromisoformat(feed["last"].rstrip("Z"))).total_seconds() < 300
    except ValueError:
        recent = False
    if recent and feed.get("device") == device:
        return
    seen = [d for d in feed.get("devices") or [] if d != device][-3:] + [device]
    rules["feed"] = {"last": now.isoformat() + "Z", "device": device, "devices": seen}
    owner.diary_rules = rules
    db.commit()


def _owner(db: Session, token: str) -> User:
    owner = db.query(User).filter(User.calendar_token == token).first() if token else None
    if not owner or not owner.calendar_token:
        raise HTTPException(404, "This calendar link is invalid or has been reset.")
    return owner


def build_events(db: Session, owner: User) -> list[tuple[str, dict]]:
    """Every entry for the phone, as (colour type, ics.event keyword arguments)."""
    from datetime import date as _date, timedelta
    from ..models import Task
    from .jobs import add_hours, feed_events, pay_states, setup_for

    clients = {c.id: c.name for c in db.query(Client).filter(Client.user_id == owner.id).all()}
    out: list[tuple[str, dict]] = []

    # Planned jobs (the invoice-first calendar): each day of the job plus its shop / prep sessions.
    planned, covered = feed_events(db, owner)
    for e in planned:
        out.append((e["type"], dict(
            uid=f"{e['uid']}@creatistecommand", summary=e["summary"], date_str=e["date"], start_time=e["start"],
            end_time=e["end"], location=e["location"], description=e["desc"], status=e["status"], stamp=e["stamp"],
        )))

    bookings = (
        db.query(Booking)
        .filter(Booking.user_id == owner.id, Booking.status != "cancelled", Booking.date != "")
        .all()
    )
    rest = [b for b in bookings if not (b.id in covered or (b.status == "enquiry" and not b.date_hold))]
    pay = pay_states(db, owner.id, rest)
    for b in rest:  # planned jobs are above; plain website enquiries stay off the phone until they're a job
        client = clients.get(b.client_id)
        desc = " · ".join(filter(None, [
            f"{b.guest_count} guests" if b.guest_count else "",
            client or "",
            (b.event_type or "").strip(),
            f"Status: {b.status.replace('_', ' ')}" if b.status else "",
        ]))
        kind = ("held" if (b.date_hold and b.status == "enquiry") else "preorder" if b.event_type == "Pre-order"
                else pay.get(b.id, "unpaid"))
        out.append((kind, dict(
            uid=f"booking-{b.id}@creatistecommand",
            summary=b.title or "Booking",
            date_str=b.date, start_time=b.start_time, end_time=b.end_time,
            location=(b.venue_name or b.venue_address or "").strip(),
            description=desc, status=_BOOKING_ICAL.get(b.status, "TENTATIVE"),
            stamp=b.updated_at,
        )))

    appts = (
        db.query(Appointment)
        .filter(Appointment.user_id == owner.id, Appointment.status != "cancelled", Appointment.date != "")
        .all()
    )
    for a in appts:
        client = clients.get(a.client_id)
        label = _APPT_LABEL.get(a.kind, "Appointment")
        out.append(("todo", dict(
            uid=f"appointment-{a.id}@creatistecommand",
            summary=f"{label}: {a.title}" if a.title else label,
            date_str=a.date, start_time=a.start_time, end_time=a.end_time,
            location=(a.location or "").strip(),
            description=" · ".join(filter(None, [client or "", (a.notes or "").strip()])),
            status=_APPT_ICAL.get(a.status, "TENTATIVE"),
            stamp=a.updated_at,
        )))

    # Dated to-dos (business and personal), so the phone calendar and the Command calendar say the same thing. The owner can
    # switch this off under Calendar → Phone.
    if setup_for(db, owner).get("todos_in_feed", True):
        lo = (_date.today() - timedelta(days=14)).isoformat()
        for t in db.query(Task).filter(Task.user_id == owner.id, Task.status != "done", Task.due_date >= lo).limit(400).all():
            out.append(("todo", dict(
                uid=f"todo-{t.id}@creatistecommand", summary=f"To-do: {t.title}", date_str=t.due_date, start_time=t.due_time or "",
                end_time=add_hours(t.due_time, 0.5) if t.due_time else "", location="", description=(t.description or "").strip(),
                status="CONFIRMED", stamp=t.updated_at,
            )))
    return out


def _ics_response(body: str, filename: str) -> Response:
    return Response(content=body, media_type="text/calendar; charset=utf-8",
                    headers={"Content-Disposition": f'inline; filename="{filename}"'})


@router.get("/{token}.ics")
def calendar_feed(token: str, request: Request, db: Session = Depends(get_db)):
    owner = _owner(db, token)
    try:
        _note_fetch(db, owner, request.headers.get("user-agent", ""))
    except Exception:  # never let bookkeeping break the feed itself
        db.rollback()
    events = [ics.event(**kw) for _kind, kw in build_events(db, owner)]
    name = f"{owner.business_name or owner.name or 'Creatiste'} — events & tastings"
    return _ics_response(ics.calendar(name, [e for e in events if e]), "creatiste-calendar.ics")


def feed_name(kind: str) -> str:
    return f"Command · {FEEDS[kind][0]}"


@router.get("/{token}/iphone.mobileconfig")
def iphone_profile(token: str, request: Request, db: Session = Depends(get_db)):
    """One download that adds every colour's calendar to an iPhone (an Apple configuration profile of subscribed
    calendars). Installing it again replaces it rather than adding copies (the identifiers are fixed per link)."""
    _owner(db, token)
    base = _base_url(request)
    tag = hashlib.sha1(token.encode()).hexdigest()[:12]
    ident = f"com.creatistecommand.calendars.{tag}"
    items = []
    for kind in FEEDS:
        name = feed_name(kind)
        items.append(f"""    <dict>
      <key>PayloadType</key><string>com.apple.subscribedcalendar.account</string>
      <key>PayloadVersion</key><integer>1</integer>
      <key>PayloadIdentifier</key><string>{ident}.{kind}</string>
      <key>PayloadUUID</key><string>{uuid.uuid5(uuid.NAMESPACE_URL, f"{ident}.{kind}")}</string>
      <key>PayloadDisplayName</key><string>{_xml(name)}</string>
      <key>SubCalAccountDescription</key><string>{_xml(name)}</string>
      <key>SubCalAccountHostName</key><string>{_xml(f"{base}/api/calendar/{token}/{kind}.ics")}</string>
      <key>SubCalAccountUseSSL</key>{"<true/>" if base.startswith("https") else "<false/>"}
    </dict>""")
    body = f"""<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>PayloadContent</key>
  <array>
{chr(10).join(items)}
  </array>
  <key>PayloadDisplayName</key><string>Creatiste Command calendars</string>
  <key>PayloadDescription</key><string>Your Command calendar on this iPhone, one calendar for each colour of your Diary.</string>
  <key>PayloadIdentifier</key><string>{ident}</string>
  <key>PayloadOrganization</key><string>The Creatiste Command</string>
  <key>PayloadType</key><string>Configuration</string>
  <key>PayloadUUID</key><string>{uuid.uuid5(uuid.NAMESPACE_URL, ident)}</string>
  <key>PayloadVersion</key><integer>1</integer>
  <key>PayloadRemovalDisallowed</key><false/>
</dict>
</plist>
"""
    return Response(content=body, media_type="application/x-apple-aspen-config",
                    headers={"Content-Disposition": 'attachment; filename="creatiste-command-calendars.mobileconfig"'})


@router.get("/{token}/{kind}.ics")
def colour_feed(token: str, kind: str, request: Request, db: Session = Depends(get_db)):
    """One colour of the Diary as its own calendar, so an iPhone (which colours whole calendars) can match it."""
    if kind not in FEEDS:
        raise HTTPException(404, "There is no calendar by that name.")
    owner = _owner(db, token)
    try:
        _note_fetch(db, owner, request.headers.get("user-agent", ""))
    except Exception:
        db.rollback()
    events = []
    for k, kw in build_events(db, owner):
        if k == kind:
            # Its own event ids, so keeping the all-in-one calendar as well can't make the phone mix the two up.
            events.append(ics.event(**{**kw, "uid": kw["uid"].replace("@creatistecommand", f"-{kind}@creatistecommand")}))
    body = ics.calendar(feed_name(kind), [e for e in events if e], color=FEEDS[kind][1], refresh_hours=1)
    return _ics_response(body, f"creatiste-{kind}.ics")


def _base_url(request: Request) -> str:
    """The address the phone should fetch from: the public https one behind Render's proxy."""
    proto = (request.headers.get("x-forwarded-proto") or "").split(",")[0].strip()
    host = request.headers.get("x-forwarded-host") or request.headers.get("host") or ""
    if host:
        return f"{proto or request.url.scheme}://{host}".rstrip("/")
    return config.APP_URL.rstrip("/")
