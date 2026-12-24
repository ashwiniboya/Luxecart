import uuid
import math

from sqlalchemy.orm import Session

from app.core.exceptions import AppError
from app.models import OrderStatusHistory
from app.repositories import orders as repo


def add_history(db: Session, order, status: str, note: str | None = None) -> None:
    db.add(OrderStatusHistory(order_id=order.id, status=status, note=note))


def serialize_order(db: Session, order) -> dict:
    items = repo.order_items(db, order.id)
    history = repo.status_history(db, order.id)
    payment = repo.get_payment_for_order(db, order.id)
    coupon = repo.get_coupon(db, order.coupon_id) if order.coupon_id else None
    method = (
        repo.get_shipping_method(db, order.shipping_method_id) if order.shipping_method_id else None
    )

    return {
        "id": order.id,
        "order_number": order.order_number,
        "status": order.status,
        "subtotal": float(order.subtotal),
        "discount_amount": float(order.discount_amount),
        "shipping_amount": float(order.shipping_amount),
        "total": float(order.total),
        "coupon_code": coupon.code if coupon else None,
        "shipping_method": method.name if method else None,
        "created_at": getattr(order, "created_at", None),
        "payment_status": payment.status if payment else None,
        "shipping": {
            "full_name": order.shipping_name,
            "phone": order.shipping_phone,
            "line1": order.shipping_line1,
            "line2": order.shipping_line2,
            "city": order.shipping_city,
            "state": order.shipping_state,
            "postal_code": order.shipping_postal_code,
            "country": order.shipping_country,
        },
        "items": [
            {
                "id": i.id,
                "product_name": i.product_name,
                "variant_label": i.variant_label,
                "sku": i.sku,
                "image_url": i.image_url,
                "unit_price": float(i.unit_price),
                "quantity": i.quantity,
                "line_total": float(i.line_total),
            }
            for i in items
        ],
        "history": [
            {"status": h.status, "note": h.note, "created_at": h.created_at} for h in history
        ],
    }


def get_order(db: Session, user_id: uuid.UUID, order_id: uuid.UUID) -> dict:
    order = repo.get_order_for_user(db, order_id, user_id)
    if order is None:
        raise AppError("Order not found", 404)
    return serialize_order(db, order)
def restore_and_cancel(db: Session, order, note: str) -> None:
    items = repo.order_items(db, order.id)
    variant_ids = [i.variant_id for i in items if i.variant_id]
    if variant_ids:
        variants = {v.id: v for v in repo.lock_variants(db, variant_ids)}
        for item in items:
            variant = variants.get(item.variant_id)
            if variant:
                variant.stock_quantity += item.quantity

    if order.coupon_id:
        coupon = repo.get_coupon(db, order.coupon_id, lock=True)
        if coupon and coupon.used_count > 0:
            coupon.used_count -= 1

    order.status = "cancelled"
    add_history(db, order, "cancelled", note)


def cancel_order(db: Session, user_id: uuid.UUID, order_id: uuid.UUID) -> dict:
    order = repo.get_order_for_user(db, order_id, user_id, lock=True)
    if order is None:
        raise AppError("Order not found", 404)
    if order.status == "cancelled":
        return serialize_order(db, order)
    if order.status != "pending":
        raise AppError("Only unpaid orders can be cancelled here. Please contact support.", 400)

    restore_and_cancel(db, order, "Cancelled by customer")
    db.commit()
    return serialize_order(db, order)



    
def list_orders(db: Session, user_id: uuid.UUID, page: int, page_size: int) -> dict:
    orders, total = repo.list_orders_for_user(db, user_id, page, page_size)
    items = repo.items_for_orders(db, [o.id for o in orders])

    summaries = []
    for o in orders:
        its = items.get(o.id, [])
        summaries.append(
            {
                "id": o.id,
                "order_number": o.order_number,
                "status": o.status,
                "total": float(o.total),
                "created_at": getattr(o, "created_at", None),
                "item_count": sum(i.quantity for i in its),
                "first_item_name": its[0].product_name if its else None,
                "images": [i.image_url for i in its if i.image_url][:3],
            }
        )

    return {
        "items": summaries,
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": max(1, math.ceil(total / page_size)),
    }