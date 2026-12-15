import math
from decimal import Decimal

from sqlalchemy.orm import Session

from app.core.exceptions import AppError
from app.repositories import catalog as repo


def get_categories(db: Session):
    return repo.list_active_categories(db)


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

    ids = [p.id for p in products]
    images = repo.image_urls_by_product(db, ids)
    stock = repo.stock_by_product(db, ids)
    categories = repo.categories_by_id(db, [p.category_id for p in products if p.category_id])

    items = []
    for p in products:
        base = Decimal(p.base_price)
        discount = Decimal(p.discount_percent or 0)
        final = (base * (Decimal(100) - discount) / Decimal(100)).quantize(Decimal("0.01"))
        urls = images.get(p.id, [])
        cat = categories.get(p.category_id)
        items.append(
            {
                "id": p.id,
                "name": p.name,
                "slug": p.slug,
                "brand": p.brand,
                "base_price": float(base),
                "discount_percent": float(discount),
                "final_price": float(final),
                "category": {"name": cat.name, "slug": cat.slug} if cat else None,
                "primary_image_url": urls[0] if urls else None,
                "secondary_image_url": urls[1] if len(urls) > 1 else None,
                "in_stock": stock.get(p.id, 0) > 0,
                "rating_avg": float(p.rating_avg or 0),
                "review_count": int(p.review_count or 0),
                "is_featured": p.is_featured,
                "is_trending": p.is_trending,
            }
        )

    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": max(1, math.ceil(total / page_size)),
    }