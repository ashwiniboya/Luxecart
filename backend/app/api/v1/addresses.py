import uuid

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.schemas.address import AddressIn, AddressOut
from app.services import addresses as service

router = APIRouter(prefix="/addresses", tags=["addresses"])


@router.get("", response_model=list[AddressOut])
def read_addresses(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    return service.list_addresses(db, current_user.id)


@router.post("", response_model=list[AddressOut], status_code=201)
def add_address(
    payload: AddressIn,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return service.create_address(db, current_user.id, payload)


@router.put("/{address_id}", response_model=list[AddressOut])
def edit_address(
    address_id: uuid.UUID,
    payload: AddressIn,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return service.update_address(db, current_user.id, address_id, payload)


@router.post("/{address_id}/default", response_model=list[AddressOut])
def make_default(
    address_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return service.set_default(db, current_user.id, address_id)


@router.delete("/{address_id}", response_model=list[AddressOut])
def remove_address(
    address_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return service.delete_address(db, current_user.id, address_id)