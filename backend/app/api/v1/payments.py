from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.schemas.order import OrderOut, PaymentCreateIn, PaymentCreateOut, PaymentVerifyIn
from app.services import payments as payments_service
from app.core.rate_limit import payment_limit
from fastapi import APIRouter, Depends, Request

router = APIRouter(prefix="/payments", tags=["payments"])


@router.post("/razorpay/create", response_model=PaymentCreateOut, dependencies=[Depends(payment_limit)])
def create_razorpay_payment(
    payload: PaymentCreateIn,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return payments_service.create_payment(db, current_user, payload.order_id)


@router.post("/razorpay/verify", response_model=OrderOut, dependencies=[Depends(payment_limit)])
def verify_razorpay_payment(
    payload: PaymentVerifyIn,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return payments_service.verify_payment(
        db,
        current_user,
        payload.order_id,
        payload.razorpay_order_id,
        payload.razorpay_payment_id,
        payload.razorpay_signature,
    )
@router.post("/razorpay/webhook", include_in_schema=False)
async def razorpay_webhook(request: Request, db: Session = Depends(get_db)):
    body = await request.body()
    return payments_service.handle_webhook(
        db, body, request.headers.get("x-razorpay-signature")
    )