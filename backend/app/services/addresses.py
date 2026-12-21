import uuid

from sqlalchemy.orm import Session

from app.core.exceptions import AppError
from app.models import Address
from app.repositories import addresses as repo

MAX_ADDRESSES = 10
FIELDS = {"full_name", "phone", "line1", "line2", "city", "state", "postal_code", "country"}


def list_addresses(db: Session, user_id: uuid.UUID):
    return repo.list_addresses(db, user_id)


def create_address(db: Session, user_id: uuid.UUID, payload):
    existing = repo.list_addresses(db, user_id)
    if len(existing) >= MAX_ADDRESSES:
        raise AppError(f"You can save up to {MAX_ADDRESSES} addresses", 400)

    make_default = payload.is_default or len(existing) == 0
    if make_default:
        repo.clear_default(db, user_id)

    db.add(
        Address(
            user_id=user_id,
            is_default=make_default,
            **payload.model_dump(include=FIELDS),
        )
    )
    db.commit()
    return repo.list_addresses(db, user_id)


def update_address(db: Session, user_id: uuid.UUID, address_id: uuid.UUID, payload):
    address = repo.get_address(db, user_id, address_id)
    if address is None:
        raise AppError("Address not found", 404)

    for key, value in payload.model_dump(include=FIELDS).items():
        setattr(address, key, value)

    if payload.is_default and not address.is_default:
        repo.clear_default(db, user_id)
        address.is_default = True

    db.commit()
    return repo.list_addresses(db, user_id)


def set_default(db: Session, user_id: uuid.UUID, address_id: uuid.UUID):
    address = repo.get_address(db, user_id, address_id)
    if address is None:
        raise AppError("Address not found", 404)
    if not address.is_default:
        repo.clear_default(db, user_id)
        address.is_default = True
        db.commit()
    return repo.list_addresses(db, user_id)


def delete_address(db: Session, user_id: uuid.UUID, address_id: uuid.UUID):
    address = repo.get_address(db, user_id, address_id)
    if address is None:
        raise AppError("Address not found", 404)

    was_default = address.is_default
    db.delete(address)
    db.flush()

    if was_default:
        remaining = repo.list_addresses(db, user_id)
        if remaining:
            remaining[0].is_default = True

    db.commit()
    return repo.list_addresses(db, user_id)