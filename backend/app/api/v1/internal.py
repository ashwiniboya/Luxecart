import hmac

from fastapi import APIRouter, Depends, Header
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.exceptions import AppError
from app.db.session import get_db
from app.services import maintenance

router = APIRouter(prefix="/internal", tags=["internal"], include_in_schema=False)


@router.post("/expire-orders")
def expire_orders(
    x_cron_secret: str | None = Header(None),
    db: Session = Depends(get_db),
):
    secret = settings.CRON_SECRET
    if not secret or not x_cron_secret or not hmac.compare_digest(
        x_cron_secret.encode(), secret.encode()
    ):
        raise AppError("Not found", 404)
    return {"expired": maintenance.expire_stale_orders(db)}