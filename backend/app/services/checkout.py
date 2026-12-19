import secrets
import uuid
from datetime import datetime, timezone
from decimal import Decimal

from sqlalchemy import delete
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.exceptions import AppError
from app.models import Order, OrderItem
from app.models.shopping import CartItem
from app.repositories import catalog as catalog_repo
from app.repositories import orders as repo
from app.repositories import shopping as shopping_repo
from app.services import catalog as catalog_service
from app.services.orders import add_history, serialize_order

CENT = Decimal("0.01")


def list_shipping_methods(db: Session):
    return repo.list_shipping_methods(db)


def _coupon_discount(coupon, subtotal: Decimal) -> Decimal:
    if coupon is None or not coupon.is_active:
        raise AppError("This coupon code is not valid", 400)

    if coupon.expires_at is not None:
        expires = coupon.expires_at
        if expires.tzinfo is None:
            expires = expires.replace(tzinfo=timezone.utc)
        if expires <= datetime.now(timezone.utc):
            raise AppError("This coupon has expired", 400)

    if coupon.max_uses is not None and coupon.used_count >= coupon.max_uses:
        raise AppError("This coupon has reached its usage limit", 400)

    minimum = Decimal(coupon.min_order_amount or 0)
    if subtotal < minimum:
        raise AppError(f"This coupon needs a minimum order of Rs.{minimum:,.0f}", 400)

    value = Decimal(coupon.discount_value)
    if coupon.discount_type == "percent":
        discount = (subtotal * value / Decimal(100)).quantize(CENT)
    else:
        discount = value.quantize(CENT)
    return min(discount, subtotal)


def _price_cart(
    db: Session,
    user_id: uuid.UUID,
    shipping_method_id: uuid.UUID,
    coupon_code: str | None,
    *,
    lock: bool,
) -> dict:
    cart = shopping_repo.get_cart(db, user_id)
    if cart is None:
        raise AppError("Your cart is empty", 400)

    if lock:
        # Lock the variants first so stock cannot change while we check it
        first_look = shopping_repo.cart_rows(db, cart.id)
        if first_look:
            repo.lock_variants(db, [variant.id for _, variant, _ in first_look])

    rows = shopping_repo.cart_rows(db, cart.id)
    if not rows:
        raise AppError("Your cart is empty", 400)

    lines = []
    subtotal = Decimal(0)
    for item, variant, product in rows:
        if not (variant.is_active and product.is_active):
            raise AppError(f"{product.name} is no longer available. Please remove it from your cart.", 400)
        stock = int(variant.stock_quantity)
        if stock <= 0:
            raise AppError(f"{product.name} is out of stock. Please remove it from your cart.", 400)
        if stock < item.quantity:
            raise AppError(f"Only {stock} of {product.name} left. Please update your cart.", 400)

        original = Decimal(
            variant.price_override if variant.price_override is not None else product.base_price
        )
        unit = catalog_service.compute_final_price(original, product.discount_percent)
        line_total = (unit * item.quantity).quantize(CENT)
        subtotal += line_total
        lines.append(
            {
                "variant": variant,
                "product": product,
                "quantity": item.quantity,
                "unit_price": unit,
                "line_total": line_total,
            }
        )

    method = repo.get_active_shipping_method(db, shipping_method_id)
    if method is None:
        raise AppError("Please choose a valid delivery method", 400)
    shipping_amount = Decimal(method.price).quantize(CENT)

    coupon = None
    discount = Decimal(0)
    code = (coupon_code or "").strip()
    if code:
        coupon = repo.get_coupon_by_code(db, code, lock=lock)
        discount = _coupon_discount(coupon, subtotal)

    return {
        "cart": cart,
        "lines": lines,
        "item_count": sum(line["quantity"] for line in lines),
        "subtotal": subtotal,
        "discount": discount,
        "shipping_amount": shipping_amount,
        "total": subtotal - discount + shipping_amount,
        "coupon": coupon,
        "method": method,
    }


def quote(db: Session, user_id: uuid.UUID, shipping_method_id: uuid.UUID, coupon_code: str | None) -> dict:
    priced = _price_cart(db, user_id, shipping_method_id, coupon_code, lock=False)
    return {
        "item_count": priced["item_count"],
        "subtotal": float(priced["subtotal"]),
        "discount_amount": float(priced["discount"]),
        "shipping_amount": float(priced["shipping_amount"]),
        "total": float(priced["total"]),
        "coupon_code": priced["coupon"].code if priced["coupon"] else None,
    }


def _order_number() -> str:
    return f"LX-{datetime.now(timezone.utc):%y%m%d}-{secrets.token_hex(3).upper()}"


def create_order(db: Session, user_id: uuid.UUID, payload) -> dict:
    try:
        priced = _price_cart(
            db, user_id, payload.shipping_method_id, payload.coupon_code, lock=True
        )
        address = payload.shipping
        coupon = priced["coupon"]

        order = Order(
            order_number=_order_number(),
            user_id=user_id,
            status="pending",
            subtotal=priced["subtotal"],
            discount_amount=priced["discount"],
            shipping_amount=priced["shipping_amount"],
            total=priced["total"],
            coupon_id=coupon.id if coupon else None,
            shipping_method_id=priced["method"].id,
            shipping_name=address.full_name,
            shipping_phone=address.phone,
            shipping_line1=address.line1,
            shipping_line2=address.line2,
            shipping_city=address.city,
            shipping_state=address.state,
            shipping_postal_code=address.postal_code,
            shipping_country=address.country,
        )
        db.add(order)
        db.flush()

        images = catalog_repo.image_urls_by_product(
            db, list({line["product"].id for line in priced["lines"]})
        )

        for line in priced["lines"]:
            variant = line["variant"]
            product = line["product"]
            urls = images.get(product.id, [])
            label = " / ".join(x for x in [variant.size, variant.color] if x) or "Standard"
            db.add(
                OrderItem(
                    order_id=order.id,
                    variant_id=variant.id,
                    product_name=product.name,
                    variant_label=label,
                    sku=variant.sku,
                    image_url=urls[0] if urls else None,
                    unit_price=line["unit_price"],
                    quantity=line["quantity"],
                    line_total=line["line_total"],
                )
            )
            variant.stock_quantity -= line["quantity"]

        if coupon:
            coupon.used_count += 1

        add_history(db, order, "pending", "Order placed, waiting for payment")
        db.execute(delete(CartItem).where(CartItem.cart_id == priced["cart"].id))
        db.commit()
    except IntegrityError:
        db.rollback()
        raise AppError("We could not place your order. Please try again.", 409)
    except Exception:
        db.rollback()
        raise

    return serialize_order(db, order)