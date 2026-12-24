import math
import re
import uuid
from datetime import datetime, timedelta, timezone

from sqlalchemy import delete
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.exceptions import AppError
from app.models import Review
from app.models.catalog import Category, Product, ProductImage, ProductVariant
from app.repositories import admin as repo
from app.repositories import catalog as catalog_repo
from app.repositories import orders as orders_repo
from app.repositories import reviews as reviews_repo
from app.services import orders as orders_service

ALLOWED_NEXT = {
    "pending": ["cancelled"],
    "paid": ["processing"],
    "processing": ["shipped"],
    "shipped": ["delivered"],
}
DEFAULT_NOTES = {
    "processing": "Your order is being prepared",
    "shipped": "Your order has been shipped",
    "delivered": "Your order has been delivered",
    "cancelled": "Cancelled by admin",
}


# ---------- helpers ----------
def _page(items: list, total: int, page: int, page_size: int) -> dict:
    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": max(1, math.ceil(total / page_size)),
    }


def _slugify(text: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return slug[:120] or "item"


def _resolve_slug(db: Session, model, wanted: str | None, name: str, exclude_id=None) -> str:
    if wanted:
        slug = _slugify(wanted)
        if repo.slug_taken(db, model, slug, exclude_id):
            raise AppError("That slug is already used", 409)
        return slug
    base = _slugify(name)
    slug, n = base, 2
    while repo.slug_taken(db, model, slug, exclude_id):
        slug = f"{base}-{n}"
        n += 1
    return slug


def _save(db: Session, message: str) -> None:
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise AppError(message, 409)


# ---------- dashboard ----------
def get_stats(db: Session) -> dict:
    today = datetime.now(timezone.utc).date()
    by_day = repo.sales_by_day(db, 7)
    days = [today - timedelta(days=i) for i in range(6, -1, -1)]
    by_status = repo.orders_by_status(db)
    rows, _ = repo.list_orders(db, None, None, 1, 5)

    return {
        "total_sales": float(repo.total_sales(db)),
        "total_orders": sum(by_status.values()),
        "total_customers": repo.count_customers(db),
        "pending_orders": by_status.get("pending", 0),
        "low_stock_variants": repo.low_stock_count(db),
        "orders_by_status": by_status,
        "sales_by_day": [{"date": d.isoformat(), "total": float(by_day.get(d, 0))} for d in days],
        "recent_orders": _order_rows(db, rows),
    }


# ---------- categories ----------
def _category_dict(c: Category, count: int) -> dict:
    return {
        "id": c.id,
        "name": c.name,
        "slug": c.slug,
        "description": c.description,
        "image_url": c.image_url,
        "parent_id": c.parent_id,
        "sort_order": c.sort_order,
        "is_active": c.is_active,
        "product_count": int(count),
    }


def list_categories(db: Session) -> list[dict]:
    return [_category_dict(c, n) for c, n in repo.list_categories(db)]


def _check_parent(db: Session, parent_id, own_id=None) -> None:
    if parent_id is None:
        return
    if own_id is not None and parent_id == own_id:
        raise AppError("A category cannot be its own parent", 400)
    parent = db.get(Category, parent_id)
    if parent is None:
        raise AppError("The parent category does not exist", 400)
    if parent.parent_id is not None:
        raise AppError("Only one level of sub-categories is supported", 400)
    if own_id is not None and repo.child_count(db, own_id) > 0:
        raise AppError("This category has sub-categories, so it cannot become one itself", 400)


def create_category(db: Session, payload) -> list[dict]:
    _check_parent(db, payload.parent_id)
    slug = _resolve_slug(db, Category, payload.slug, payload.name)
    db.add(
        Category(
            name=payload.name,
            slug=slug,
            description=payload.description,
            image_url=payload.image_url,
            parent_id=payload.parent_id,
            sort_order=payload.sort_order,
            is_active=payload.is_active,
        )
    )
    _save(db, "Could not save the category. The name or slug may already be used.")
    return list_categories(db)


def update_category(db: Session, category_id: uuid.UUID, payload) -> list[dict]:
    category = db.get(Category, category_id)
    if category is None:
        raise AppError("Category not found", 404)
    _check_parent(db, payload.parent_id, category.id)

    if payload.slug:
        category.slug = _resolve_slug(db, Category, payload.slug, payload.name, category.id)
    category.name = payload.name
    category.description = payload.description
    category.image_url = payload.image_url
    category.parent_id = payload.parent_id
    category.sort_order = payload.sort_order
    category.is_active = payload.is_active
    _save(db, "Could not save the category. The name or slug may already be used.")
    return list_categories(db)


def delete_category(db: Session, category_id: uuid.UUID) -> list[dict]:
    category = db.get(Category, category_id)
    if category is None:
        raise AppError("Category not found", 404)
    count = repo.category_product_count(db, category.id)
    if count:
        raise AppError(f"This category still has {count} product(s). Move or archive them first.", 400)
    if repo.child_count(db, category.id):
        raise AppError("This category has sub-categories. Remove or move them first.", 400)
    db.delete(category)
    _save(db, "This category is still in use and cannot be deleted")
    return list_categories(db)


# ---------- products ----------
def _variant_dict(v: ProductVariant) -> dict:
    return {
        "id": v.id,
        "sku": v.sku,
        "size": v.size,
        "color": v.color,
        "price_override": float(v.price_override) if v.price_override is not None else None,
        "stock_quantity": int(v.stock_quantity),
        "is_active": v.is_active,
    }


def _product_dict(db: Session, p: Product) -> dict:
    images = catalog_repo.images_for_product(db, p.id)
    return {
        "id": p.id,
        "name": p.name,
        "slug": p.slug,
        "description": p.description,
        "brand": p.brand,
        "category_id": p.category_id,
        "base_price": float(p.base_price),
        "discount_percent": float(p.discount_percent or 0),
        "is_featured": p.is_featured,
        "is_trending": p.is_trending,
        "is_active": p.is_active,
        "variants": [_variant_dict(v) for v in repo.all_variants(db, p.id)],
        "images": [
            {"url": i.url, "alt_text": i.alt_text, "is_primary": i.is_primary} for i in images
        ],
    }


def list_products(db: Session, q, status, page, page_size) -> dict:
    products, total = repo.list_products(db, q, status, page, page_size)
    ids = [p.id for p in products]
    totals = repo.variant_totals(db, ids)
    images = catalog_repo.image_urls_by_product(db, ids)
    cats = catalog_repo.categories_by_id(db, [p.category_id for p in products if p.category_id])

    rows = []
    for p in products:
        stock, count = totals.get(p.id, (0, 0))
        cat = cats.get(p.category_id)
        urls = images.get(p.id, [])
        rows.append(
            {
                "id": p.id,
                "name": p.name,
                "slug": p.slug,
                "category_name": cat.name if cat else None,
                "base_price": float(p.base_price),
                "discount_percent": float(p.discount_percent or 0),
                "is_active": p.is_active,
                "is_featured": p.is_featured,
                "stock_total": stock,
                "variant_count": count,
                "image_url": urls[0] if urls else None,
            }
        )
    return _page(rows, total, page, page_size)


def get_product(db: Session, product_id: uuid.UUID) -> dict:
    product = db.get(Product, product_id)
    if product is None:
        raise AppError("Product not found", 404)
    return _product_dict(db, product)


def _check_category(db: Session, category_id) -> None:
    if category_id is not None and db.get(Category, category_id) is None:
        raise AppError("The selected category does not exist", 400)


def _check_skus(db: Session, variants) -> None:
    own_ids = {v.id for v in variants if v.id}
    for found in repo.variants_by_skus(db, [v.sku for v in variants]):
        if found.id not in own_ids:
            raise AppError(f"SKU {found.sku} is already used by another product", 409)


def _write_images(db: Session, product: Product, images) -> None:
    db.execute(delete(ProductImage).where(ProductImage.product_id == product.id))
    for i, img in enumerate(images):
        db.add(
            ProductImage(
                product_id=product.id,
                url=img.url,
                alt_text=img.alt_text or product.name,
                sort_order=i,
                is_primary=img.is_primary,
            )
        )


def create_product(db: Session, payload) -> dict:
    _check_category(db, payload.category_id)
    _check_skus(db, payload.variants)
    if any(v.id for v in payload.variants):
        raise AppError("A new product cannot reuse existing variants", 400)

    product = Product(
        name=payload.name,
        slug=_resolve_slug(db, Product, payload.slug, payload.name),
        description=payload.description,
        brand=payload.brand,
        category_id=payload.category_id,
        base_price=payload.base_price,
        discount_percent=payload.discount_percent,
        is_featured=payload.is_featured,
        is_trending=payload.is_trending,
        is_active=payload.is_active,
        sales_count=0,
        rating_avg=0,
        review_count=0,
    )
    db.add(product)
    db.flush()

    for v in payload.variants:
        db.add(
            ProductVariant(
                product_id=product.id,
                sku=v.sku,
                size=v.size,
                color=v.color,
                price_override=v.price_override,
                stock_quantity=v.stock_quantity,
                is_active=v.is_active,
            )
        )
    _write_images(db, product, payload.images)
    _save(db, "Could not save the product. A SKU or slug may already be in use.")
    return _product_dict(db, product)


def update_product(db: Session, product_id: uuid.UUID, payload) -> dict:
    product = db.get(Product, product_id)
    if product is None:
        raise AppError("Product not found", 404)
    _check_category(db, payload.category_id)
    _check_skus(db, payload.variants)

    product.name = payload.name
    if payload.slug:
        product.slug = _resolve_slug(db, Product, payload.slug, payload.name, product.id)
    product.description = payload.description
    product.brand = payload.brand
    product.category_id = payload.category_id
    product.base_price = payload.base_price
    product.discount_percent = payload.discount_percent
    product.is_featured = payload.is_featured
    product.is_trending = payload.is_trending
    product.is_active = payload.is_active

    existing = {v.id: v for v in repo.all_variants(db, product.id)}
    kept: set[uuid.UUID] = set()
    for item in payload.variants:
        data = {
            "sku": item.sku,
            "size": item.size,
            "color": item.color,
            "price_override": item.price_override,
            "stock_quantity": item.stock_quantity,
            "is_active": item.is_active,
        }
        if item.id:
            variant = existing.get(item.id)
            if variant is None:
                raise AppError("A variant does not belong to this product", 400)
            for key, value in data.items():
                setattr(variant, key, value)
            kept.add(item.id)
        else:
            db.add(ProductVariant(product_id=product.id, **data))

    # Removed variants are hidden, not deleted: carts and past orders still point to them
    for variant_id, variant in existing.items():
        if variant_id not in kept:
            variant.is_active = False

    _write_images(db, product, payload.images)
    _save(db, "Could not save the product. A SKU or slug may already be in use.")
    return _product_dict(db, product)


def archive_product(db: Session, product_id: uuid.UUID) -> dict:
    product = db.get(Product, product_id)
    if product is None:
        raise AppError("Product not found", 404)
    product.is_active = False
    db.commit()
    return _product_dict(db, product)


# ---------- inventory ----------
def _inventory_dict(variant: ProductVariant, product_name: str) -> dict:
    return {
        "variant_id": variant.id,
        "product_id": variant.product_id,
        "product_name": product_name,
        "sku": variant.sku,
        "size": variant.size,
        "color": variant.color,
        "stock_quantity": int(variant.stock_quantity),
        "is_active": variant.is_active,
    }


def list_inventory(db: Session, q, low_only, page, page_size) -> dict:
    rows, total = repo.list_inventory(db, q, low_only, page, page_size)
    return _page([_inventory_dict(v, name) for v, name in rows], total, page, page_size)


def update_stock(db: Session, variant_id: uuid.UUID, stock_quantity: int) -> dict:
    variant = repo.get_variant_locked(db, variant_id)
    if variant is None:
        raise AppError("Variant not found", 404)
    variant.stock_quantity = stock_quantity
    product = db.get(Product, variant.product_id)
    db.commit()
    return _inventory_dict(variant, product.name if product else "")


# ---------- orders ----------
def _order_rows(db: Session, rows) -> list[dict]:
    items = orders_repo.items_for_orders(db, [o.id for o, _ in rows])
    return [
        {
            "id": o.id,
            "order_number": o.order_number,
            "status": o.status,
            "total": float(o.total),
            "created_at": getattr(o, "created_at", None),
            "customer_name": o.shipping_name,
            "customer_email": email,
            "item_count": sum(i.quantity for i in items.get(o.id, [])),
        }
        for o, email in rows
    ]


def list_orders(db: Session, status, q, page, page_size) -> dict:
    rows, total = repo.list_orders(db, status, q, page, page_size)
    return _page(_order_rows(db, rows), total, page, page_size)


def _order_detail(db: Session, order) -> dict:
    data = orders_service.serialize_order(db, order)
    data["customer_email"] = repo.customer_email(db, order.user_id)
    data["allowed_next"] = ALLOWED_NEXT.get(order.status, [])
    return data


def get_order(db: Session, order_id: uuid.UUID) -> dict:
    order = db.get(orders_repo.Order, order_id)
    if order is None:
        raise AppError("Order not found", 404)
    return _order_detail(db, order)


def update_order_status(db: Session, order_id: uuid.UUID, new_status: str, note: str | None) -> dict:
    order = repo.get_order_locked(db, order_id)
    if order is None:
        raise AppError("Order not found", 404)
    if new_status not in ALLOWED_NEXT.get(order.status, []):
        raise AppError(f"An order that is {order.status} cannot be moved to {new_status}", 400)

    message = note or DEFAULT_NOTES[new_status]
    if new_status == "cancelled":
        orders_service.restore_and_cancel(db, order, message)
    else:
        order.status = new_status
        orders_service.add_history(db, order, new_status, message)
    db.commit()
    return _order_detail(db, order)


# ---------- customers ----------
def list_customers(db: Session, q, page, page_size) -> dict:
    rows, total = repo.list_customers(db, q, page, page_size)
    items = [
        {
            "id": p.id,
            "email": p.email,
            "full_name": p.full_name,
            "phone": p.phone,
            "role": p.role,
            "is_active": p.is_active,
            "created_at": getattr(p, "created_at", None),
            "orders": int(orders or 0),
            "total_spent": float(spent or 0),
        }
        for p, orders, spent in rows
    ]
    return _page(items, total, page, page_size)


# ---------- reviews ----------
def _review_dict(review, product_name, product_slug, email) -> dict:
    return {
        "id": review.id,
        "product_id": review.product_id,
        "product_name": product_name,
        "product_slug": product_slug,
        "author_email": email,
        "rating": review.rating,
        "title": review.title,
        "comment": review.comment,
        "is_approved": review.is_approved,
        "created_at": getattr(review, "created_at", None),
    }


def list_reviews(db: Session, status, page, page_size) -> dict:
    rows, total = repo.list_reviews(db, status, page, page_size)
    items = [_review_dict(r, name, slug, email) for r, name, slug, email in rows]
    return _page(items, total, page, page_size)


def _get_review(db: Session, review_id: uuid.UUID) -> Review:
    review = db.get(Review, review_id)
    if review is None:
        raise AppError("Review not found", 404)
    return review


def set_review_visibility(db: Session, review_id: uuid.UUID, is_approved: bool) -> dict:
    review = _get_review(db, review_id)
    review.is_approved = is_approved
    product = db.get(Product, review.product_id)
    db.flush()
    reviews_repo.recompute_product_rating(db, product)
    db.commit()
    return _review_dict(review, product.name, product.slug, repo.customer_email(db, review.user_id))


def delete_review(db: Session, review_id: uuid.UUID) -> None:
    review = _get_review(db, review_id)
    product = db.get(Product, review.product_id)
    db.delete(review)
    db.flush()
    reviews_repo.recompute_product_rating(db, product)
    db.commit()