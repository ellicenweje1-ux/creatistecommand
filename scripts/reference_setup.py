"""Fill a fresh database, with the LIVE code, so every screen of the reference has realistic content.
Used for docs/reference/command-classic-2026-12-02 (code at commit 176582b).
Usage: PYTHONPATH=<checkout>/backend python scripts/reference_setup.py <data_dir>   → writes <data_dir>/ref_info.json
Then serve that checkout with DATA_DIR=<data_dir> on port 8001 and run scripts/reference_capture.js."""
import json
import os
import sys
from datetime import date, timedelta

DATA = sys.argv[1]
os.environ.update(DATA_DIR=DATA, ENABLE_SCHEDULER="0", ENABLE_BACKUP="0", RESEND_API_KEY="", SMTP_HOST="")

from fastapi.testclient import TestClient  # noqa: E402

from app import config, seed  # noqa: E402
from app.main import app  # noqa: E402

T = date.today()
D = lambda n: (T + timedelta(days=n)).isoformat()  # noqa: E731
info = {}


def ok(r, soft=False):
    if r.status_code >= 300:
        if soft:
            print("  (skipped)", r.request.url, r.status_code, r.text[:120])
            return None
        raise SystemExit(f"{r.request.url} {r.status_code} {r.text[:300]}")
    return r.json() if r.content else {}


with TestClient(app):
    pass
seed.run()
seed.run()   # second call makes sure the v2 extras (staff, rota, suppliers, tasting, packing, quote) are there

with TestClient(app) as c:   # this boot gives the demo chef its enquiry + calendar links
    def login(email, pw):
        return {"Authorization": "Bearer " + ok(c.post("/api/auth/login", json={"email": email, "password": pw}))["token"]}

    A = login(config.ADMIN_EMAIL, config.ADMIN_PASSWORD)
    H = login("chef@demo.kitchen", "demo12345")
    g = lambda p, h=H: ok(c.get(p, headers=h))  # noqa: E731
    po = lambda p, j=None, h=H, soft=False: ok(c.post(p, json=j or {}, headers=h), soft)  # noqa: E731
    pa = lambda p, j, h=H, soft=False: ok(c.patch(p, json=j, headers=h), soft)  # noqa: E731

    # Her own services (the platform owner's preset) on the demo account, so Calendar and Your services look like hers.
    ok(c.put("/api/jobs/setup", json={"services": g("/api/jobs/setup", A)["services"]}, headers=H))

    clients = g("/api/clients")
    cl = {x["name"].split()[0]: x for x in clients}
    names = [x["name"] for x in clients]
    print("clients:", names)
    c0, c1, c2, c3 = clients[0], clients[1], clients[2], clients[min(3, len(clients) - 1)]

    def invoice(body, sync=True):
        inv = po("/api/invoices", body)
        if sync:
            r = po(f"/api/invoices/{inv['id']}/sync-booking")
            inv["booking_id"] = r.get("booking_id")
        return inv

    wk = T + timedelta(days=7 - T.weekday())   # next Monday
    a = invoice({"status": "paid", "issue_date": D(-3), "paid_date": D(-1), "client_id": c0["id"], "service_date": D(1),
                 "service_type": "Batchfully Made", "service_time": "07:30",
                 "items": [{"id": "a1", "description": "WEEK 1", "section": True},
                           {"id": "a2", "description": "Proteins | Skinless jerk thigh (58oz)", "qty": 1, "unit_price": 14, "course": "Proteins", "name": "Skinless jerk thigh"},
                           {"id": "a3", "description": "Sides | Coconut rice (32oz)", "qty": 2, "unit_price": 6.5, "course": "Sides", "name": "Coconut rice"},
                           {"id": "a4", "description": "Sides | Mac & cheese (17oz foil pack)", "qty": 1, "unit_price": 6},
                           {"id": "a5", "description": "Delivery (per mile)", "qty": 8, "unit_price": 0.65}],
                 "notes": "Delivered labelled and ready to plate.\nReheat instructions on each lid."})
    b = invoice({"status": "sent", "issue_date": D(-1), "due_date": D(5), "client_id": c1["id"], "service_date": wk.isoformat(),
                 "service_days": [(wk + timedelta(days=n)).isoformat() for n in (0, 2, 4)], "service_type": "The Home Edit",
                 "service_package": "The Half Week", "service_time": "10:00",
                 "items": [{"id": "b1", "description": "The Half Week (The Home Edit)", "qty": 1, "unit_price": 276},
                           {"id": "b2", "description": "Groceries (receipt attached)", "qty": 1, "unit_price": 64.2, "receipt_url": "/uploads/receipt.pdf"}],
                 "deposit_type": "percent", "deposit_value": 50})
    cc = invoice({"status": "draft", "issue_date": D(0), "client_id": c2["id"], "service_date": D(16), "service_type": "Corporate Curations",
                  "items": [{"id": "c1", "description": "DAY 1", "section": True},
                            {"id": "c2", "description": "The Loaded Bar · per guest", "qty": 40, "unit_price": 19},
                            {"id": "c3", "description": "Staffing (per hour)", "qty": 6, "unit_price": 18},
                            {"id": "c4", "description": "DAY 2", "section": True},
                            {"id": "c5", "description": "Breakfast grazing table", "qty": 1, "unit_price": 320}],
                  "deposit_type": "percent", "deposit_value": 50, "notes": "50% deposit secures the date.\nBalance due 7 days before the event."})
    info["invoice_paid"] = a["id"]
    info["invoice_draft"] = cc["id"]
    info["job"] = a["booking_id"]
    info["share"] = po(f"/api/invoices/{a['id']}/share")["public_url"].split("/i/")[1]

    # A date request waiting for an answer, a holiday blocked out, a to-do for today.
    po("/api/bookings", {"title": f"Date hold · {c3['name']}", "client_id": c3["id"], "status": "enquiry", "date": D(20),
                         "date_hold": True, "hold_stage": "requested", "event_type": "Personal chef · Batchfully Made"})
    po("/api/diary/blocks", {"kind": "off", "title": "Holiday", "date": D(30), "end_date": D(33), "start_time": "", "end_time": ""})

    # Pre-orders: her Clean Dream page saved on the account, two orders (one paid), and the Soulfood pop-up page.
    me = g("/api/auth/me")
    token = me["enquiry_token"]
    info["enquiry_token"] = token
    tmpl = g("/api/preorders/offer").get("template")
    ok(c.put("/api/preorders/offer", json={"offer": {**tmpl, "pay": "bank"}}, headers=H))
    pub = ok(c.get(f"/api/public/preorder/{token}"))
    day = (pub.get("dates") or [{}])[0].get("date", D(1))
    slot = (pub["offer"].get("slots") or [{}])[0].get("id", "")
    orders = []
    for who, base, prot, tops in (("Marcia Brown", ["Tomato & pepper bulgur"], ["Chicken mince"], ["Avocado", "Feta", "Cherry tomatoes", "Hot honey"]),
                                  ("Kofi Asante", ["Whole sweet potato", "Spring mix"], ["Blackened prawns"], ["Boiled egg", "Pickled pink slaw", "Sriracha"])):
        r = c.post(f"/api/public/preorder/{token}/bank", json={
            "name": who, "email": who.split()[0].lower() + "@example.com", "phone": "07700 900456", "date": day, "fulfilment": "collection",
            "slot_id": slot, "allergies": "No nuts, please" if who.startswith("Kofi") else "",
            "boxes": [{"item_id": "bowl", "for": who.split()[0], "choices": {"base": base, "protein": prot, "toppings": tops}}], "company": ""})
        if r.status_code < 300:
            orders.append(r.json())
        else:
            print("  order skipped", r.status_code, r.text[:200])
    mine = g("/api/preorders")
    rows = mine if isinstance(mine, list) else (mine.get("orders") or [])
    if rows:
        pa(f"/api/preorders/{rows[0]['id']}", {"status": "paid"}, soft=True)
        info["receipt"] = rows[0].get("public_id", "")
    po("/api/preorders/offers", {"template": "soulfood"}, soft=True)

    # A website review waiting for approval, a support question, a feature request for the showcase.
    po(f"/api/public/review/{token}", {"rating": 5, "name": "Grace Mensah", "email": "grace@example.com", "event_name": "Birthday dinner",
                                        "comment": "Every dish arrived labelled and still warm. The jerk thigh was the best I've had in London.", "company": ""}, h={}, soft=True)
    po("/api/support/request", {"subject": "How do I add a second collection point?", "message": "For Clean Dream I'd like W5 and SW15 both listed."}, soft=True)
    po("/api/auth/feature-request", {"testimonial": "Command runs my whole week, from the first enquiry to the last delivery.", "testimonial_rating": 5}, soft=True)

    quotes = g("/api/quotes")
    if quotes:
        q = po(f"/api/quotes/{quotes[0]['id']}/send", soft=True)
        info["quote"] = (q or {}).get("public_url", "").split("/q/")[-1] or g(f"/api/quotes/{quotes[0]['id']}").get("public_token", "")
    bookings = g("/api/bookings")
    seeded = [x for x in bookings if x.get("status") == "in_prep"] or bookings
    info["booking"] = seeded[0]["id"]

    # A new chef waiting for their onboarding call (Admin → Onboarding, and the onboarding screen).
    r = c.post("/api/auth/register", json={"email": "new.chef@example.com", "password": "newchef123", "name": "Jade Owusu",
                                           "business_name": "Owusu Kitchen", "plan": "pro"})
    if r.status_code < 300:
        N = {"Authorization": "Bearer " + r.json()["token"]}
        slots = ok(c.get("/api/onboarding/slots", headers=N), soft=True) or {}
        first = None
        for dd in (slots.get("days") if isinstance(slots, dict) else slots) or []:
            free = [s for s in dd.get("slots", []) if s.get("available", True)]
            if free:
                first = (dd["date"], free[0].get("start_time") or free[0].get("time"))
                break
        if first:
            po("/api/onboarding/book", {"kind": "onboarding", "date": first[0], "start_time": first[1]}, h=N, soft=True)
    info["pending_email"], info["pending_password"] = "new.chef@example.com", "newchef123"
    fz = g("/api/admin/founders", A) if c.get("/api/admin/founders", headers=A).status_code == 200 else {}
    info["founders_code"] = (fz.get("settings") or fz).get("code", "")

json.dump(info, open(os.path.join(DATA, "ref_info.json"), "w"), indent=1)
print(json.dumps(info, indent=1))
