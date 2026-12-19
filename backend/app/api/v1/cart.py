import uuid

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.schemas.cart import AddCartItemIn, CartOut, UpdateCartItemIn
from app.services import cart as cart_service

router = APIRouter(prefix="/cart", tags=["cart"])


@router.get("", response_model=CartOut)
def read_cart(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    return cart_service.get_cart(db, current_user.id)


@router.post("/items", response_model=CartOut)
def add_cart_item(
    payload: AddCartItemIn,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return cart_service.add_item(db, current_user.id, payload.variant_id, payload.quantity)


@router.patch("/items/{item_id}", response_model=CartOut)
def update_cart_item(
    item_id: uuid.UUID,
    payload: UpdateCartItemIn,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return cart_service.update_item(db, current_user.id, item_id, payload.quantity)


@router.delete("/items/{item_id}", response_model=CartOut)
def delete_cart_item(
    item_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return cart_service.remove_item(db, current_user.id, item_id)