import uuid

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.models.catalog import Category, Product, ProductImage, ProductVariant


def _escape_like(value: str) -> str:
    # Stop user-typed % and _ from acting as wildcards
    return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def _final_price_expr():
    return Product.base_price * (100 - func.coalesce(Product.discount_percent, 0)) / 100


def list_active_categories(db: Session) -> list[Category]:
    stmt = (
        select(Category)
        .where(Category.is_active.is_(True))
        .order_by(Category.sort_order, Category.name)
    )
    return list(db.execute(stmt).scalars().all())


def search_products(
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
) -> tuple[list[Product], int]:
    final_price = _final_price_expr()
    conditions = [Product.is_active.is_(True)]

    if q:
        pattern = f"%{_escape_like(q.strip())}%"
        conditions.append(
            or_(
                Product.name.ilike(pattern, escape="\\"),
                Product.brand.ilike(pattern, escape="\\"),
                Product.description.ilike(pattern, escape="\\"),
            )
        )

    if category:
        parent_ids = select(Category.id).where(Category.slug == category)
        category_ids = select(Category.id).where(
            or_(Category.slug == category, Category.parent_id.in_(parent_ids))
        )
        conditions.append(Product.category_id.in_(category_ids))

    if min_price is not None:
        conditions.append(final_price >= min_price)
    if max_price is not None:
        conditions.append(final_price <= max_price)

    if collection == "trending":
        conditions.append(Product.is_trending.is_(True))
    elif collection == "featured":
        conditions.append(Product.is_featured.is_(True))

    if in_stock:
        has_stock = (
            select(ProductVariant.id)
            .where(
                ProductVariant.product_id == Product.id,
                ProductVariant.is_active.is_(True),
                ProductVariant.stock_quantity > 0,
            )
            .exists()
        )
        conditions.append(has_stock)

    order_by = {
        "newest": [Product.created_at.desc(), Product.id],
        "popular": [Product.sales_count.desc(), Product.created_at.desc(), Product.id],
        "price_asc": [final_price.asc(), Product.id],
        "price_desc": [final_price.desc(), Product.id],
    }[sort]

    total = db.execute(select(func.count(Product.id)).where(*conditions)).scalar_one()

    stmt = (
        select(Product)
        .where(*conditions)
        .order_by(*order_by)
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    products = list(db.execute(stmt).scalars().all())
    return products, total


def image_urls_by_product(db: Session, product_ids: list[uuid.UUID]) -> dict[uuid.UUID, list[str]]:
    if not product_ids:
        return {}
    stmt = (
        select(ProductImage)
        .where(ProductImage.product_id.in_(product_ids))
        .order_by(ProductImage.is_primary.desc(), ProductImage.sort_order)
    )
    result: dict[uuid.UUID, list[str]] = {}
    for image in db.execute(stmt).scalars().all():
        result.setdefault(image.product_id, []).append(image.url)
    return result


def stock_by_product(db: Session, product_ids: list[uuid.UUID]) -> dict[uuid.UUID, int]:
    if not product_ids:
        return {}
    stmt = (
        select(ProductVariant.product_id, func.coalesce(func.sum(ProductVariant.stock_quantity), 0))
        .where(ProductVariant.product_id.in_(product_ids), ProductVariant.is_active.is_(True))
        .group_by(ProductVariant.product_id)
    )
    return {pid: int(total) for pid, total in db.execute(stmt).all()}


def categories_by_id(db: Session, category_ids: list[uuid.UUID]) -> dict[uuid.UUID, Category]:
    if not category_ids:
        return {}
    stmt = select(Category).where(Category.id.in_(category_ids))
    return {c.id: c for c in db.execute(stmt).scalars().all()}
def get_active_product_by_slug(db: Session, slug: str) -> Product | None:
    stmt = select(Product).where(Product.slug == slug, Product.is_active.is_(True))
    return db.execute(stmt).scalar_one_or_none()


def images_for_product(db: Session, product_id: uuid.UUID) -> list[ProductImage]:
    stmt = (
        select(ProductImage)
        .where(ProductImage.product_id == product_id)
        .order_by(ProductImage.is_primary.desc(), ProductImage.sort_order)
    )
    return list(db.execute(stmt).scalars().all())


def variants_for_product(db: Session, product_id: uuid.UUID) -> list[ProductVariant]:
    stmt = (
        select(ProductVariant)
        .where(ProductVariant.product_id == product_id, ProductVariant.is_active.is_(True))
        .order_by(ProductVariant.sku)
    )
    return list(db.execute(stmt).scalars().all())


def related_products(db: Session, product: Product, limit: int = 4) -> list[Product]:
    conditions = [Product.is_active.is_(True), Product.id != product.id]
    if product.category_id:
        conditions.append(Product.category_id == product.category_id)
    stmt = (
        select(Product)
        .where(*conditions)
        .order_by(Product.sales_count.desc(), Product.id)
        .limit(limit)
    )
    return list(db.execute(stmt).scalars().all())