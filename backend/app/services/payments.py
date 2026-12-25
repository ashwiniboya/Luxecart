import hashlib
import hmac
import logging
import uuid
from decimal import Decimal

import httpx
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.exceptions import AppError
from app.models import Payment
from app.repositories import orders as repo
from app.services.orders import add_history, serialize_order
from sqlalchemy import update

from app.models.catalog import Product, ProductVariant

logger = logging.getLogger(__name__)
RAZORPAY_API = "https://api.razorpay.com/v1"


def _credentials() -> tuple[str, str]:
    key_id = settings.RAZORPAY_KEY_ID
    key_secret = settings.RAZORPAY_KEY_SECRET
    if not key_id or not key_secret:
        raise AppError("Payments are not configured yet", 503)
    return key_id, key_secret


def _create_razorpay_order(amount_paise: int, receipt: str) -> str:
    key_id, key_secret = _credentials()
    try:
        res = httpx.post(
            f"{RAZORPAY_API}/orders",
            auth=(key_id, key_secret),
            json={"amount": amount_paise, "currency": "INR", "receipt": receipt},
            timeout=15,
        )
    except httpx.HTTPError:
        raise AppError("Could not reach the payment service. Please try again.", 502)

    if res.status_code != 200:
        logger.warning("Razorpay order failed: %s %s", res.status_code, res.text[:300])
        raise AppError("The payment service rejected the request. Please try again.", 502)
    return res.json()["id"]


def _fetch_method(payment_id: str) -> str | None:
    # Best effort: ask Razorpay whether the customer used card, upi, etc.
    try:
        key_id, key_secret = _credentials()
        res = httpx.get(
            f"{RAZORPAY_API}/payments/{payment_id}", auth=(key_id, key_secret), timeout=10
        )
        if res.status_code == 200:
            return res.json().get("method")
    except (httpx.HTTPError, AppError):
        pass
    return None


def create_payment(db: Session, user, order_id: uuid.UUID) -> dict:
    order = repo.get_order_for_user(db, order_id, user.id)
    if order is None:
        raise AppError("Order not found", 404)
    if order.status != "pending":
        raise AppError("This order cannot be paid", 400)

    payment = repo.get_payment_for_order(db, order.id)
    if payment is not None and payment.status == "paid":
        raise AppError("This order is already paid", 400)

    amount_paise = int((Decimal(order.total) * 100).to_integral_value())

    if payment is None or not payment.provider_order_id:
        razorpay_order_id = _create_razorpay_order(amount_paise, order.order_number)
        payment = Payment(
            order_id=order.id,
            provider="razorpay",
            provider_order_id=razorpay_order_id,
            method="razorpay",
            amount=order.total,
            currency="INR",
            status="created",
        )
        db.add(payment)
        db.commit()

    return {
        "key_id": _credentials()[0],
        "razorpay_order_id": payment.provider_order_id,
        "amount": amount_paise,
        "currency": "INR",
        "order_number": order.order_number,
        "prefill": {
            "name": order.shipping_name,
            "email": user.email,
            "contact": order.shipping_phone,
        },
    }


def verify_payment(
    db: Session,
    user,
    order_id: uuid.UUID,
    razorpay_order_id: str,
    razorpay_payment_id: str,
    razorpay_signature: str,
) -> dict:
    order = repo.get_order_for_user(db, order_id, user.id, lock=True)
    if order is None:
        raise AppError("Order not found", 404)

    payment = repo.get_payment_for_order(db, order.id)
    if payment is None or payment.provider_order_id != razorpay_order_id:
        raise AppError("Payment details do not match this order", 400)

    if order.status == "paid" and payment.status == "paid":
        return serialize_order(db, order)  # already confirmed: safe to repeat

    _, key_secret = _credentials()
    expected = hmac.new(
        key_secret.encode(),
        f"{razorpay_order_id}|{razorpay_payment_id}".encode(),
        hashlib.sha256,
    ).hexdigest()
    if not hmac.compare_digest(expected, razorpay_signature):
        raise AppError("Payment verification failed", 400)

    if order.status == "cancelled":
        raise AppError("This order was cancelled. If you were charged, please contact support.", 409)
    if order.status != "pending":
        raise AppError("This order cannot be paid", 400)

    payment.status = "paid"
    payment.provider_payment_id = razorpay_payment_id
    payment.method = _fetch_method(razorpay_payment_id) or payment.method
    order.status = "paid"
    _count_sales(db, order.id)
    add_history(db, order, "paid", "Payment received")
    db.commit() 
    return serialize_order(db, order)
def _count_sales(db: Session, order_id: uuid.UUID) -> None:
    for item in repo.order_items(db, order_id):
        if not item.variant_id:
            continue
        variant = db.get(ProductVariant, item.variant_id)
        if variant:
            db.execute(
                update(Product)
                .where(Product.id == variant.product_id)
                .values(sales_count=Product.sales_count + item.quantity)
            )