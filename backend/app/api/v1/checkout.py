from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.schemas.order import QuoteIn, QuoteOut, ShippingMethodOut
from app.services import checkout as checkout_service
from app.core.rate_limit import quote_limit

router = APIRouter(prefix="/checkout", tags=["checkout"])


@router.get("/shipping-methods", response_model=list[ShippingMethodOut])
def shipping_methods(db: Session = Depends(get_db)):
    return checkout_service.list_shipping_methods(db)



@router.post("/quote", response_model=QuoteOut, dependencies=[Depends(quote_limit)])
def get_quote(
    payload: QuoteIn,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return checkout_service.quote(db, current_user.id, payload.shipping_method_id, payload.coupon_code)