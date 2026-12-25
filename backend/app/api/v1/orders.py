import uuid

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.schemas.order import CreateOrderIn, OrderListOut, OrderOut
from app.services import checkout as checkout_service
from app.services import orders as orders_service
from app.core.rate_limit import order_limit

router = APIRouter(prefix="/orders", tags=["orders"])


@router.get("", response_model=OrderListOut)
def list_my_orders(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=50),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return orders_service.list_orders(db, current_user.id, page, page_size)


@router.post("", response_model=OrderOut, status_code=201, dependencies=[Depends(order_limit)])
def place_order(
    payload: CreateOrderIn,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return checkout_service.create_order(db, current_user.id, payload)


@router.get("/{order_id}", response_model=OrderOut)
def read_order(
    order_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return orders_service.get_order(db, current_user.id, order_id)


@router.post("/{order_id}/cancel", response_model=OrderOut)
def cancel_order(
    order_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return orders_service.cancel_order(db, current_user.id, order_id)