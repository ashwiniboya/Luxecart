import uuid
from decimal import Decimal

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.exceptions import AppError
from app.models.shopping import CartItem
from app.repositories import catalog as catalog_repo
from app.repositories import shopping as repo
from app.services import catalog as catalog_service

MAX_PER_LINE = 10


def _limit(variant) -> int:
    return min(int(variant.stock_quantity), MAX_PER_LINE)


def _variant_label(variant) -> str:
    return " / ".join(x for x in [variant.size, variant.color] if x) or "Standard"


def _build_cart(db: Session, cart) -> dict:
    rows = repo.cart_rows(db, cart.id)
    images = catalog_repo.image_urls_by_product(db, list({p.id for _, _, p in rows}))

    items = []
    subtotal = Decimal(0)
    savings = Decimal(0)
    item_count = 0

    for item, variant, product in rows:
        original = Decimal(
            variant.price_override if variant.price_override is not None else product.base_price
        )
        unit = catalog_service.compute_final_price(original, product.discount_percent)
        line_total = unit * item.quantity
        stock = int(variant.stock_quantity)

        issue = None
        if not (variant.is_active and product.is_active):
            issue = "No longer available"
        elif stock == 0:
            issue = "Out of stock"
        elif stock < item.quantity:
            issue = f"Only {stock} left"
        available = issue is None

        item_count += item.quantity
        if available:
            subtotal += line_total
            savings += (original - unit) * item.quantity

        urls = images.get(product.id, [])
        items.append(
            {
                "id": item.id,
                "variant_id": variant.id,
                "product_id": product.id,
                "slug": product.slug,
                "name": product.name,
                "variant_label": _variant_label(variant),
                "sku": variant.sku,
                "image_url": urls[0] if urls else None,
                "unit_price": float(unit),
                "original_price": float(original),
                "quantity": item.quantity,
                "line_total": float(line_total),
                "stock_quantity": stock,
                "available": available,
                "issue": issue,
            }
        )

    return {
        "items": items,
        "item_count": item_count,
        "subtotal": float(subtotal),
        "savings": float(savings),
    }


def get_cart(db: Session, user_id: uuid.UUID) -> dict:
    cart = repo.get_or_create_cart(db, user_id)
    return _build_cart(db, cart)


def add_item(db: Session, user_id: uuid.UUID, variant_id: uuid.UUID, quantity: int) -> dict:
    row = repo.get_variant_with_product(db, variant_id)
    if row is None:
        raise AppError("Product option not found", 404)
    variant, product = row

    if not (variant.is_active and product.is_active):
        raise AppError("This item is no longer available", 400)
    limit = _limit(variant)
    if limit <= 0:
        raise AppError("This item is out of stock", 400)

    cart = repo.get_or_create_cart(db, user_id)
    item = repo.get_item_by_variant(db, cart.id, variant.id)
    current = item.quantity if item else 0
    new_quantity = min(current + quantity, limit)
    if new_quantity == current:
        raise AppError(f"You already have the maximum available ({limit}) in your cart", 400)

    if item:
        item.quantity = new_quantity
    else:
        db.add(CartItem(cart_id=cart.id, variant_id=variant.id, quantity=new_quantity))

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise AppError("Please try again", 409)

    return _build_cart(db, cart)


def update_item(db: Session, user_id: uuid.UUID, item_id: uuid.UUID, quantity: int) -> dict:
    cart = repo.get_or_create_cart(db, user_id)
    item = repo.get_item(db, cart.id, item_id)
    if item is None:
        raise AppError("Cart item not found", 404)

    row = repo.get_variant_with_product(db, item.variant_id)
    if row is None:
        raise AppError("Product option not found", 404)
    variant, product = row

    limit = _limit(variant)
    if not (variant.is_active and product.is_active) or limit <= 0:
        raise AppError("This item is no longer available", 400)
    if quantity > limit:
        raise AppError(f"Only {limit} available", 400)

    item.quantity = quantity
    db.commit()
    return _build_cart(db, cart)


def remove_item(db: Session, user_id: uuid.UUID, item_id: uuid.UUID) -> dict:
    cart = repo.get_or_create_cart(db, user_id)
    item = repo.get_item(db, cart.id, item_id)
    if item is None:
        raise AppError("Cart item not found", 404)
    db.delete(item)
    db.commit()
    return _build_cart(db, cart)