from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from . import config


class Base(DeclarativeBase):
    pass


engine = create_engine(
    config.DATABASE_URL,
    connect_args={"check_same_thread": False} if config.DATABASE_URL.startswith("sqlite") else {},
)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def ensure_columns():
    """Additive migration: add columns introduced after v1 to existing databases."""
    import sqlalchemy as sa

    wanted = {
        "users": {
            "owner_id": "INTEGER", "job_title": "VARCHAR(120) DEFAULT ''",
            "enquiry_token": "VARCHAR(64) DEFAULT ''",
            "calendar_token": "VARCHAR(64) DEFAULT ''",
            "trial_reminder_sent": "BOOLEAN DEFAULT 0",
            "is_founder": "BOOLEAN DEFAULT 0", "founder_number": "INTEGER",
            "founder_since": "VARCHAR(10) DEFAULT ''", "tour_done": "BOOLEAN DEFAULT 0",
            "onboarded_at": "VARCHAR(10) DEFAULT ''",
            "reset_token": "VARCHAR(64) DEFAULT ''", "reset_token_expires": "VARCHAR(40) DEFAULT ''",
            "business_description": "TEXT DEFAULT ''", "business_email": "VARCHAR(255) DEFAULT ''",
            "services": "JSON", "socials": "JSON", "gallery": "JSON",
            "contact_channel": "VARCHAR(10) DEFAULT 'both'", "contact_template": "TEXT DEFAULT ''",
            "feature_publicly": "BOOLEAN DEFAULT 0", "testimonial": "TEXT DEFAULT ''",
            "feature_status": "VARCHAR(10) DEFAULT 'none'", "testimonial_rating": "INTEGER DEFAULT 0",
            "invoice_prefix": "VARCHAR(12) DEFAULT 'INV'", "quote_prefix": "VARCHAR(12) DEFAULT 'Q'",
            "invoice_format": "VARCHAR(40) DEFAULT ''", "quote_format": "VARCHAR(40) DEFAULT ''",
            "service_charges": "JSON", "invoice_app_url": "VARCHAR(500) DEFAULT ''",
            "invoice_accent": "VARCHAR(20) DEFAULT ''",
            "invoice_payment_details": "TEXT DEFAULT ''", "invoice_footer": "VARCHAR(300) DEFAULT ''",
            "receipt_email_template": "TEXT DEFAULT ''", "receipt_whatsapp_template": "TEXT DEFAULT ''",
            "bank_account_name": "VARCHAR(160) DEFAULT ''", "bank_name": "VARCHAR(120) DEFAULT ''",
            "bank_sort_code": "VARCHAR(20) DEFAULT ''", "bank_account_number": "VARCHAR(40) DEFAULT ''",
            "invoice_payment_link": "VARCHAR(500) DEFAULT ''", "invoice_payment_link_label": "VARCHAR(80) DEFAULT ''",
            "invoice_notes_default": "TEXT DEFAULT ''", "invoice_deposit_percent": "INTEGER DEFAULT 0",
            "is_comp": "BOOLEAN DEFAULT 0",
            "examples_hidden": "JSON", "nav_hidden": "JSON",
            "preorder_offer": "JSON", "preorder_offers": "JSON", "diary_rules": "JSON",
            "invoice_tax_label": "VARCHAR(20) DEFAULT ''",
            "job_setup": "JSON", "notify_prefs": "JSON", "modules": "JSON",
        },
        "platform_settings": {"founders": "JSON"},
        "tasks": {"assignee_id": "INTEGER", "due_reminder_for": "VARCHAR(20) DEFAULT ''"},
        "bookings": {
            "menu_type": "VARCHAR(80) DEFAULT ''",
            "date_hold": "BOOLEAN DEFAULT 0", "hold_expires_at": "VARCHAR(19) DEFAULT ''",
            "deposit_amount": "FLOAT DEFAULT 0", "deposit_applied": "BOOLEAN DEFAULT 0",
            "hold_stage": "VARCHAR(16) DEFAULT ''", "day_load": "FLOAT DEFAULT 0",
            "job_plan": "JSON", "no_invoice": "BOOLEAN DEFAULT 0", "enquiry_state": "VARCHAR(12) DEFAULT ''",
        },
        "clients": {"regular": "BOOLEAN DEFAULT 0"},
        "diary_blocks": {"source": "VARCHAR(16) DEFAULT ''", "ext_uid": "VARCHAR(200) DEFAULT ''"},
        "preorders": {"pay_method": "VARCHAR(20) DEFAULT 'stripe'", "via": "VARCHAR(16) DEFAULT ''"},
        "supplier_prices": {"quantity": "FLOAT DEFAULT 0"},
        "client_reviews": {
            "source": "VARCHAR(16) DEFAULT 'chef'", "status": "VARCHAR(16) DEFAULT ''",
            "reviewer_name": "VARCHAR(160) DEFAULT ''", "event_name": "VARCHAR(200) DEFAULT ''", "email": "VARCHAR(255) DEFAULT ''",
            "featured": "BOOLEAN DEFAULT 0",
        },
        "expenses": {"items": "JSON"},
        "onboarding_sessions": {
            "meeting_id": "VARCHAR(40) DEFAULT ''", "recording_url": "VARCHAR(500) DEFAULT ''",
        },
        # NB: keep every invoices column in this ONE entry — a second "invoices" key would
        # overwrite this one (dict literal: last key wins) and silently drop the migration.
        "invoices": {
            "file_url": "VARCHAR(500) DEFAULT ''", "file_name": "VARCHAR(255) DEFAULT ''",
            "public_token": "VARCHAR(64) DEFAULT ''",
            "deposit_type": "VARCHAR(10) DEFAULT ''", "deposit_value": "FLOAT DEFAULT 0",
            "service_date": "VARCHAR(10) DEFAULT ''", "service_type": "VARCHAR(80) DEFAULT ''",
            "service_time": "VARCHAR(5) DEFAULT ''", "service_package": "VARCHAR(80) DEFAULT ''", "service_days": "JSON",
            "no_date": "BOOLEAN DEFAULT 0", "service_steps": "JSON",
        },
    }
    inspector = sa.inspect(engine)
    with engine.begin() as conn:
        for table, cols in wanted.items():
            if table not in inspector.get_table_names():
                continue
            existing = {c["name"] for c in inspector.get_columns(table)}
            for name, ddl in cols.items():
                if name not in existing:
                    conn.exec_driver_sql(f"ALTER TABLE {table} ADD COLUMN {name} {ddl}")
