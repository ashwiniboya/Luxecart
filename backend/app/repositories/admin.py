import uuid
from datetime import datetime, time, timedelta, timezone

from sqlalchemy import case, func, or_, select
from sqlalchemy.orm import Session

from app.models import Order, Profile, Review
from app.models.catalog import Category, Product, ProductVariant

PAID_STATUSES = ("paid", "processing", "shipped", "delivered")
LOW_STOCK = 5


def _like(value: str) -> str:
    escaped = value.strip().replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
    return f"%{escaped}%"


# ---------- Dashboard ----------
def total_sales(db: Session):
    stmt = select(func.coalesce(func.sum(Order.total), 0)).where(Order.status.in_(PAID_STATUSES))
    return db.execute(stmt).scalar_one()


def orders_by_status(db: Session) -> dict[str, int]:
    rows = db.execute(select(Order.status, func.count(Order.id)).group_by(Order.status)).all()
    return {status: int(count) for status, count in rows}


def count_customers(db: Session) -> int:
    stmt = select(func.count(Profile.id)).where(Profile.role == "customer")
    return db.execute(stmt).scalar_one()


def low_stock_count(db: Session) -> int:
    stmt = select(func.count(ProductVariant.id)).where(
        ProductVariant.is_active.is_(True), ProductVariant.stock_quantity <= LOW_STOCK
    )
    return db.execute(stmt).scalar_one()


def sales_by_day(db: Session, days: int) -> dict:
    today = datetime.now(timezone.utc).date()
    since = datetime.combine(today - timedelta(days=days - 1), time.min, tzinfo=timezone.utc)
    day = func.date(Order.created_at)
    stmt = (
        select(day, func.coalesce(func.sum(Order.total), 0))
        .where(Order.status.in_(PAID_STATUSES), Order.created_at >= since)
        .group_by(day)
    )
    return {d: total for d, total in db.execute(stmt).all()}


# ---------- Slugs ----------
def slug_taken(db: Session, model, slug: str, exclude_id: uuid.UUID | None = None) -> bool:
    stmt = select(model.id).where(model.slug == slug)
    if exclude_id is not None:
        stmt = stmt.where(model.id != exclude_id)
    return db.execute(stmt.limit(1)).first() is not None


# ---------- Categories ----------
def list_categories(db: Session):
    counts = (
        select(Product.category_id, func.count(Product.id).label("n"))
        .group_by(Product.category_id)
        .subquery()
    )
    stmt = (
        select(Category, func.coalesce(counts.c.n, 0))
        .join(counts, counts.c.category_id == Category.id, isouter=True)
        .order_by(Category.sort_order, Category.name)
    )
    return list(db.execute(stmt).all())


def category_product_count(db: Session, category_id: uuid.UUID) -> int:
    stmt = select(func.count(Product.id)).where(Product.category_id == category_id)
    return db.execute(stmt).scalar_one()


def child_count(db: Session, category_id: uuid.UUID) -> int:
    stmt = select(func.count(Category.id)).where(Category.parent_id == category_id)
    return db.execute(stmt).scalar_one()


# ---------- Products ----------
def list_products(db: Session, q: str | None, status: str, page: int, page_size: int):
    conditions = []
    if q:
        p = _like(q)
        conditions.append(
            or_(
                Product.name.ilike(p, escape="\\"),
                Product.brand.ilike(p, escape="\\"),
                Product.slug.ilike(p, escape="\\"),
            )
        )
    if status == "active":
        conditions.append(Product.is_active.is_(True))
    elif status == "archived":
        conditions.append(Product.is_active.is_(False))

    total = db.execute(select(func.count(Product.id)).where(*conditions)).scalar_one()
    stmt = (
        select(Product)
        .where(*conditions)
        .order_by(Product.created_at.desc(), Product.id)
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    return list(db.execute(stmt).scalars().all()), total


def variant_totals(db: Session, product_ids: list[uuid.UUID]) -> dict:
    if not product_ids:
        return {}
    stmt = (
        select(
            ProductVariant.product_id,
            func.coalesce(
                func.sum(
                    case((ProductVariant.is_active.is_(True), ProductVariant.stock_quantity), else_=0)
                ),
                0,
            ),
            func.count(ProductVariant.id),
        )
        .where(ProductVariant.product_id.in_(product_ids))
        .group_by(ProductVariant.product_id)
    )
    return {pid: (int(stock), int(n)) for pid, stock, n in db.execute(stmt).all()}


def all_variants(db: Session, product_id: uuid.UUID) -> list[ProductVariant]:
    stmt = (
        select(ProductVariant)
        .where(ProductVariant.product_id == product_id)
        .order_by(ProductVariant.sku)
    )
    return list(db.execute(stmt).scalars().all())


def variants_by_skus(db: Session, skus: list[str]) -> list[ProductVariant]:
    stmt = select(ProductVariant).where(ProductVariant.sku.in_(skus))
    return list(db.execute(stmt).scalars().all())


# ---------- Inventory ----------
def list_inventory(db: Session, q: str | None, low_only: bool, page: int, page_size: int):
    conditions = []
    if q:
        p = _like(q)
        conditions.append(
            or_(Product.name.ilike(p, escape="\\"), ProductVariant.sku.ilike(p, escape="\\"))
        )
    if low_only:
        conditions.append(ProductVariant.is_active.is_(True))
        conditions.append(ProductVariant.stock_quantity <= LOW_STOCK)

    total = db.execute(
        select(func.count(ProductVariant.id))
        .select_from(ProductVariant)
        .join(Product, Product.id == ProductVariant.product_id)
        .where(*conditions)
    ).scalar_one()
    stmt = (
        select(ProductVariant, Product.name)
        .join(Product, Product.id == ProductVariant.product_id)
        .where(*conditions)
        .order_by(ProductVariant.stock_quantity.asc(), Product.name, ProductVariant.sku)
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    return list(db.execute(stmt).all()), total


def get_variant_locked(db: Session, variant_id: uuid.UUID) -> ProductVariant | None:
    stmt = (
        select(ProductVariant)
        .where(ProductVariant.id == variant_id)
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    return db.execute(stmt).scalar_one_or_none()


# ---------- Orders ----------
def list_orders(db: Session, status: str | None, q: str | None, page: int, page_size: int):
    conditions = []
    if status:
        conditions.append(Order.status == status)
    if q:
        p = _like(q)
        conditions.append(
            or_(
                Order.order_number.ilike(p, escape="\\"),
                Order.shipping_name.ilike(p, escape="\\"),
                Profile.email.ilike(p, escape="\\"),
            )
        )

    total = db.execute(
        select(func.count(Order.id))
        .select_from(Order)
        .join(Profile, Profile.id == Order.user_id, isouter=True)
        .where(*conditions)
    ).scalar_one()
    stmt = (
        select(Order, Profile.email)
        .join(Profile, Profile.id == Order.user_id, isouter=True)
        .where(*conditions)
        .order_by(Order.created_at.desc(), Order.id)
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    return list(db.execute(stmt).all()), total


def get_order_locked(db: Session, order_id: uuid.UUID) -> Order | None:
    stmt = (
        select(Order)
        .where(Order.id == order_id)
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    return db.execute(stmt).scalar_one_or_none()


def customer_email(db: Session, user_id: uuid.UUID) -> str | None:
    return db.execute(select(Profile.email).where(Profile.id == user_id)).scalar_one_or_none()


# ---------- Customers ----------
def list_customers(db: Session, q: str | None, page: int, page_size: int):
    agg = (
        select(
            Order.user_id.label("uid"),
            func.count(Order.id).label("orders"),
            func.coalesce(
                func.sum(case((Order.status.in_(PAID_STATUSES), Order.total), else_=0)), 0
            ).label("spent"),
        )
        .group_by(Order.user_id)
        .subquery()
    )
    conditions = []
    if q:
        p = _like(q)
        conditions.append(
            or_(Profile.email.ilike(p, escape="\\"), Profile.full_name.ilike(p, escape="\\"))
        )

    total = db.execute(select(func.count(Profile.id)).where(*conditions)).scalar_one()
    stmt = (
        select(Profile, agg.c.orders, agg.c.spent)
        .join(agg, agg.c.uid == Profile.id, isouter=True)
        .where(*conditions)
        .order_by(Profile.created_at.desc(), Profile.id)
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    return list(db.execute(stmt).all()), total


# ---------- Reviews ----------
def list_reviews(db: Session, status: str, page: int, page_size: int):
    conditions = []
    if status == "visible":
        conditions.append(Review.is_approved.is_(True))
    elif status == "hidden":
        conditions.append(Review.is_approved.is_(False))

    total = db.execute(select(func.count(Review.id)).where(*conditions)).scalar_one()
    stmt = (
        select(Review, Product.name, Product.slug, Profile.email)
        .join(Product, Product.id == Review.product_id)
        .join(Profile, Profile.id == Review.user_id, isouter=True)
        .where(*conditions)
        .order_by(Review.created_at.desc(), Review.id)
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    return list(db.execute(stmt).all()), total