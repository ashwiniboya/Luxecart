import uuid

from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.models import Address


def list_addresses(db: Session, user_id: uuid.UUID) -> list[Address]:
    stmt = (
        select(Address)
        .where(Address.user_id == user_id)
        .order_by(Address.is_default.desc(), Address.line1)
    )
    return list(db.execute(stmt).scalars().all())


def get_address(db: Session, user_id: uuid.UUID, address_id: uuid.UUID) -> Address | None:
    stmt = select(Address).where(Address.id == address_id, Address.user_id == user_id)
    return db.execute(stmt).scalar_one_or_none()


def clear_default(db: Session, user_id: uuid.UUID) -> None:
    db.execute(
        update(Address)
        .where(Address.user_id == user_id, Address.is_default.is_(True))
        .values(is_default=False)
        .execution_options(synchronize_session=False)
    )