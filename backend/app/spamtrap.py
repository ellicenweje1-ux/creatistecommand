"""The hidden "leave this box empty" spam trap on the public forms (enquiries, reviews, customer sign-in).

Real people never see the box; a robot that fills in every box fills this one too, and its submission is
quietly dropped (it still gets a normal "thank you", so it learns nothing).

The box used to be called "company". Browsers' autofill (Chrome, Safari) fills a box called Company with
the customer's saved company name, even when the box is hidden off-screen and marked autocomplete=off, so
anyone with a company saved in their browser had their order or enquiry thrown away while the page said it
had been received (a Clean Dream order on 10 Dec 2026). So:

- the trap is now sent as `leave_empty`, from a box whose name and label mean nothing to autofill or to
  password managers;
- the old `company` key is never treated as spam again (a page cached in someone's browser may still send it,
  filled by autofill);
- orders never use a trap at all: an order has to carry bowls built on the page and priced by us, which a
  form-filling robot can't make, and losing a real order costs far more than a stray fake one.
"""
import logging

log = logging.getLogger("spamtrap")

TRAP_KEY = "leave_empty"


def caught(payload: dict, where: str) -> bool:
    """True when the hidden box came back filled in (a robot). Leaves a line in the server log each time,
    so a real person ever being caught can be spotted."""
    if not str((payload or {}).get(TRAP_KEY) or "").strip():
        return False
    log.warning("spam trap caught a %s submission (hidden box filled in)", where)
    return True
