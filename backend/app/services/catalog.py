import math
from decimal import Decimal

from sqlalchemy.orm import Session

from app.core.exceptions import AppError
from app.repositories import catalog as repo


def get_categories(db: Session):
    return repo.list_active_categories(db)


def _final_price(price, discount) -> Decimal:
    return (
        Decimal(price) * (Decimal(100) - Decimal(discount or 0)) / Decimal(100)
    ).quantize(Decimal("0.01"))


def _list_item(p, images: dict, stock: dict, categories: dict) -> dict:
    urls = images.get(p.id, [])
    cat = categories.get(p.category_id)
    return {
        "id": p.id,
        "name": p.name,
        "slug": p.slug,
        "brand": p.brand,
        "base_price": float(Decimal(p.base_price)),
        "discount_percent": float(Decimal(p.discount_percent or 0)),
        "final_price": float(_final_price(p.base_price, p.discount_percent)),
        "category": {"name": cat.name, "slug": cat.slug} if cat else None,
        "primary_image_url": urls[0] if urls else None,
        "secondary_image_url": urls[1] if len(urls) > 1 else None,
        "in_stock": stock.get(p.id, 0) > 0,
        "rating_avg": float(p.rating_avg or 0),
        "review_count": int(p.review_count or 0),
        "is_featured": p.is_featured,
        "is_trending": p.is_trending,
    }


def _build_items(db: Session, products: list) -> list[dict]:
    ids = [p.id for p in products]
    images = repo.image_urls_by_product(db, ids)
    stock = repo.stock_by_product(db, ids)
    categories = repo.categories_by_id(db, [p.category_id for p in products if p.category_id])
    return [_list_item(p, images, stock, categories) for p in products]


def list_products(
    db: Session,
    *,
    q: str | None,
    category: str | None,
    min_price: float | None,
    max_price: float | None,
    sort: str,
    collection: str | None,
    in_stock: bool,
    page: int,
    page_size: int,
) -> dict:
    if min_price is not None and max_price is not None and min_price > max_price:
        raise AppError("min_price cannot be greater than max_price", 400)

    products, total = repo.search_products(
        db,
        q=q,
        category=category,
        min_price=min_price,
        max_price=max_price,
        sort=sort,
        collection=collection,
        in_stock=in_stock,
        page=page,
        page_size=page_size,
    )

    return {
        "items": _build_items(db, products),
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": max(1, math.ceil(total / page_size)),
    }


def get_product_detail(db: Session, slug: str) -> dict:
    product = repo.get_active_product_by_slug(db, slug)
    if product is None:
        raise AppError("Product not found", 404)

    images = repo.images_for_product(db, product.id)
    variants = repo.variants_for_product(db, product.id)

    category = None
    if product.category_id:
        category = repo.categories_by_id(db, [product.category_id]).get(product.category_id)

    variant_items = []
    for v in variants:
        price = v.price_override if v.price_override is not None else product.base_price
        variant_items.append(
            {
                "id": v.id,
                "sku": v.sku,
                "size": v.size,
                "color": v.color,
                "price": float(Decimal(price)),
                "final_price": float(_final_price(price, product.discount_percent)),
                "stock_quantity": int(v.stock_quantity),
            }
        )

    return {
        "id": product.id,
        "name": product.name,
        "slug": product.slug,
        "brand": product.brand,
        "description": product.description,
        "base_price": float(Decimal(product.base_price)),
        "discount_percent": float(Decimal(product.discount_percent or 0)),
        "final_price": float(_final_price(product.base_price, product.discount_percent)),
        "category": {"name": category.name, "slug": category.slug} if category else None,
        "images": [
            {"url": i.url, "alt_text": i.alt_text, "is_primary": i.is_primary} for i in images
        ],
        "variants": variant_items,
        "in_stock": any(v["stock_quantity"] > 0 for v in variant_items),
        "rating_avg": float(product.rating_avg or 0),
        "review_count": int(product.review_count or 0),
        "is_featured": product.is_featured,
        "is_trending": product.is_trending,
        "related": _build_items(db, repo.related_products(db, product)),
    }
def build_product_items(db: Session, products: list) -> list[dict]:
    return _build_items(db, products)


def compute_final_price(price, discount) -> Decimal:
    return _final_price(price, discount)