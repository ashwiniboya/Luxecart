import logging
from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Order
from app.repositories import admin as admin_repo
from app.services import orders as orders_service

logger = logging.getLogger(__name__)

PENDING_EXPIRY_MINUTES = 120


def expire_stale_orders(db: Session, minutes: int = PENDING_EXPIRY_MINUTES) -> int:
    cutoff = datetime.now(timezone.utc) - timedelta(minutes=minutes)
    ids = (
        db.execute(select(Order.id).where(Order.status == "pending", Order.created_at < cutoff))
        .scalars()
        .all()
    )

    expired = 0
    for order_id in ids:
        try:
            order = admin_repo.get_order_locked(db, order_id)
            if order is None or order.status != "pending":
                db.rollback()  # paid or cancelled in the meantime: leave it alone
                continue
            orders_service.restore_and_cancel(db, order, "Expired: payment was not completed")
            db.commit()
            expired += 1
        except Exception:
            db.rollback()
            logger.exception("Could not expire order %s", order_id)
    return expired