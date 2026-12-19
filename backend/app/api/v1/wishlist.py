import uuid

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.schemas.catalog import ProductListItem
from app.services import wishlist as wishlist_service

router = APIRouter(prefix="/wishlist", tags=["wishlist"])


@router.get("", response_model=list[ProductListItem])
def read_wishlist(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    return wishlist_service.list_wishlist(db, current_user.id)


@router.post("/{product_id}", response_model=list[ProductListItem])
def add_wishlist_item(
    product_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return wishlist_service.add_to_wishlist(db, current_user.id, product_id)


@router.delete("/{product_id}", response_model=list[ProductListItem])
def delete_wishlist_item(
    product_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return wishlist_service.remove_from_wishlist(db, current_user.id, product_id)