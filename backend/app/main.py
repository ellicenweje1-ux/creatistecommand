import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from . import config
from .auth import hash_password
from .database import Base, SessionLocal, engine, ensure_columns
from .models import PlatformSettings, User
from fastapi import Depends

from . import recycle
from .auth import require_owner, require_plan
from .routers import admin, ai, assistant, auth_router, billing, bookings, calendar_feed, core, cron, customers, dashboard, diary, exports, finance, founders, holds, jobs, nextapp, onboarding, preorders, public, push, quotes, reviews, standing, support, team, today, uploads, zoom

app = FastAPI(title="The Creatiste Command", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

API = "/api"
app.include_router(auth_router.router, prefix=API)
app.include_router(billing.router, prefix=API)
app.include_router(admin.router, prefix=API)
app.include_router(dashboard.router, prefix=API)
app.include_router(ai.router, prefix=API)
app.include_router(uploads.router, prefix=API)
app.include_router(bookings.router, prefix=f"{API}/bookings", tags=["bookings"])
app.include_router(core.recipes, prefix=f"{API}/recipes", tags=["recipes"])
app.include_router(core.menus, prefix=f"{API}/menus", tags=["menus"])
app.include_router(core.inventory, prefix=f"{API}/inventory", tags=["inventory"])
app.include_router(core.clients, prefix=f"{API}/clients", tags=["clients"])
app.include_router(core.ideas, prefix=f"{API}/ideas", tags=["ideas"])
app.include_router(core.designs, prefix=f"{API}/designs", tags=["designs"])
app.include_router(core.orders, prefix=f"{API}/orders", tags=["orders"])
app.include_router(core.shopping, prefix=f"{API}/shopping", tags=["shopping"])
app.include_router(core.tasks, prefix=f"{API}/tasks", tags=["tasks"])
app.include_router(core.routes, prefix=f"{API}/routes", tags=["routes"])
app.include_router(core.appointments, prefix=f"{API}/appointments", tags=["appointments"])
app.include_router(core.packing, prefix=f"{API}/packing", tags=["packing"])
app.include_router(core.suppliers, prefix=f"{API}/suppliers", tags=["suppliers"])
app.include_router(core.supplier_prices, prefix=f"{API}/supplier-prices", tags=["suppliers"])
app.include_router(team.shifts, prefix=f"{API}/shifts", tags=["team"])
app.include_router(team.router, prefix=API)
app.include_router(quotes.router, prefix=f"{API}/quotes", tags=["quotes"])
app.include_router(public.router, prefix=API)
app.include_router(preorders.public_router, prefix=API)
app.include_router(preorders.router, prefix=API)
app.include_router(reviews.public_router, prefix=API)
app.include_router(reviews.router, prefix=API)
app.include_router(diary.public_router, prefix=API)
app.include_router(diary.router, prefix=f"{API}/diary", tags=["diary"])
app.include_router(diary.blocks, prefix=f"{API}/diary/blocks", tags=["diary"])
app.include_router(customers.public_router, prefix=API)
app.include_router(holds.public_router, prefix=API)
app.include_router(holds.router, prefix=API)
app.include_router(founders.router, prefix=API)
app.include_router(onboarding.router, prefix=API)
app.include_router(zoom.router, prefix=API)
app.include_router(support.router, prefix=API)
app.include_router(calendar_feed.router, prefix=API)
app.include_router(today.router, prefix=API)
app.include_router(standing.router, prefix=API)
app.include_router(assistant.router, prefix=API)
app.include_router(jobs.router, prefix=API)
app.include_router(nextapp.router, prefix=API)
app.include_router(core.jots, prefix=f"{API}/jots", tags=["jots"])
app.include_router(exports.router, prefix=API)
app.include_router(cron.router, prefix=API)
app.include_router(push.router, prefix=API)
app.include_router(recycle.router, prefix=API)
# Money is owner-only (staff never see finance) and part of the Pro tier upward
_money = [Depends(require_owner), Depends(require_plan(2))]
app.include_router(finance.invoices, prefix=f"{API}/invoices", tags=["finance"], dependencies=_money)
app.include_router(finance.expenses, prefix=f"{API}/expenses", tags=["finance"], dependencies=_money)
app.include_router(finance.router, prefix=f"{API}/finance", tags=["finance"], dependencies=_money)

app.mount("/uploads", StaticFiles(directory=config.UPLOAD_DIR), name="uploads")


@app.get("/api/health")
def health():
    return {"ok": True, "app": "The Creatiste Command"}


@app.on_event("startup")
def bootstrap():
    import json
    import uuid

    # Apply a staged restore (if any) BEFORE the DB is opened/migrated below.
    from .backup import apply_pending_restore
    apply_pending_restore()

    Base.metadata.create_all(bind=engine)
    ensure_columns()
    db = SessionLocal()
    try:
        settings = db.get(PlatformSettings, 1)
        if not settings:
            settings = PlatformSettings(id=1, currency=config.DEFAULT_CURRENCY, trial_days=config.DEFAULT_TRIAL_DAYS, plans=config.DEFAULT_PLANS)
            db.add(settings)
        elif "Mise" not in json.dumps(settings.plans):
            settings.plans = config.DEFAULT_PLANS  # roll plans forward to v2 feature lists
        if not (settings.founders or {}).get("code"):
            # initialise the founders programme with its secret invite code
            settings.founders = {**config.DEFAULT_FOUNDERS, **(settings.founders or {}), "code": uuid.uuid4().hex[:12]}
        elif any(isinstance(p, str) for p in settings.founders.get("perks") or []):
            # roll plain-string perks forward to the structured badge format
            settings.founders = {**settings.founders, "perks": config.DEFAULT_FOUNDERS["perks"]}
        if settings.trial_days == 3:
            settings.trial_days = 5  # old default → the 5-day trial (still editable in Admin → Pricing)
        for owner in db.query(User).filter(User.role.in_(["chef", "admin"])).all():
            if not owner.enquiry_token:
                owner.enquiry_token = uuid.uuid4().hex
            if not owner.calendar_token:
                owner.calendar_token = uuid.uuid4().hex
            # Verification gate arrived after these accounts: anyone already trialing
            # or active was onboarded the old way — don't lock them out.
            if not owner.onboarded_at and owner.subscription_status in ("trialing", "active"):
                owner.onboarded_at = owner.created_at.strftime("%Y-%m-%d") if owner.created_at else "2026-01-01"
        if not db.query(User).filter(User.email == config.ADMIN_EMAIL.lower()).first():
            db.add(User(
                email=config.ADMIN_EMAIL.lower(),
                password_hash=hash_password(config.ADMIN_PASSWORD),
                name=config.ADMIN_NAME,
                role="admin",
                subscription_status="active",
            ))
        db.commit()
    finally:
        db.close()

    from .routers.jobs import apply_owner_preset  # the platform owner's own service setup, loaded once
    from .routers.nextapp import apply_owner_modules  # one-off changes to her new Command tools
    from .routers.preorders import apply_owner_offers, restore_lost_orders  # her order pages, and orders lost before a fix
    from .routers.finance import add_owner_drafts  # draft invoices she asked for, put on her account once
    pdb = SessionLocal()
    try:
        apply_owner_preset(pdb)
        apply_owner_modules(pdb)
        apply_owner_offers(pdb)
        try:
            restore_lost_orders(pdb)  # never allowed to stop the app starting
        except Exception:
            pdb.rollback()
            logging.getLogger("bootstrap").exception("restoring lost orders failed")
        try:
            add_owner_drafts(pdb)  # never allowed to stop the app starting either
        except Exception:
            pdb.rollback()
            logging.getLogger("bootstrap").exception("adding owner draft invoices failed")
    finally:
        pdb.close()
    from .scheduler import start_scheduler
    start_scheduler()


# --- Serve the built frontend (single-process deploys) -------------------------------------
if config.FRONTEND_DIST.exists():
    assets = config.FRONTEND_DIST / "assets"
    if assets.exists():
        app.mount("/assets", StaticFiles(directory=assets), name="assets")

    # The page itself, the offline worker and the manifest must be re-checked with the server every time:
    # with no Cache-Control a browser may keep using an old copy for hours after a deploy (10% of its age),
    # so a new version wouldn't show. "no-cache" = always ask "has it changed?" (a tiny 304 when it hasn't).
    # The hashed files under /assets never change, so they keep being cached as before.
    ALWAYS_CHECK = {"Cache-Control": "no-cache"}
    ALWAYS_CHECK_FILES = {"index.html", "sw.js", "manifest.json"}

    @app.get("/{full_path:path}", include_in_schema=False)
    def spa(full_path: str):
        if full_path.startswith(("api/", "uploads/")):
            return JSONResponse({"detail": "Not found"}, status_code=404)
        candidate = config.FRONTEND_DIST / full_path
        if full_path and candidate.is_file():
            return FileResponse(candidate, headers=ALWAYS_CHECK if candidate.name in ALWAYS_CHECK_FILES else None)
        return FileResponse(config.FRONTEND_DIST / "index.html", headers=ALWAYS_CHECK)
