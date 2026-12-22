import uuid
from decimal import Decimal

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import Order, OrderItem, Profile, Review
from app.models.catalog import Product, ProductVariant

PURCHASED_STATUSES = ("paid", "processing", "shipped", "delivered")


def approved_reviews(db: Session, product_id: uuid.UUID, page: int, page_size: int):
    conditions = (Review.product_id == product_id, Review.is_approved.is_(True))
    total = db.execute(select(func.count(Review.id)).where(*conditions)).scalar_one()
    stmt = (
        select(Review, Profile.full_name)
        .join(Profile, Profile.id == Review.user_id, isouter=True)
        .where(*conditions)
        .order_by(Review.created_at.desc(), Review.id)
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    return list(db.execute(stmt).all()), total


def rating_distribution(db: Session, product_id: uuid.UUID) -> dict[int, int]:
    stmt = (
        select(Review.rating, func.count(Review.id))
        .where(Review.product_id == product_id, Review.is_approved.is_(True))
        .group_by(Review.rating)
    )
    return {int(rating): int(count) for rating, count in db.execute(stmt).all()}


def get_user_review(db: Session, user_id: uuid.UUID, product_id: uuid.UUID) -> Review | None:
    stmt = select(Review).where(Review.user_id == user_id, Review.product_id == product_id)
    return db.execute(stmt).scalar_one_or_none()


def author_name(db: Session, user_id: uuid.UUID) -> str | None:
    return db.execute(select(Profile.full_name).where(Profile.id == user_id)).scalar_one_or_none()


def has_purchased(db: Session, user_id: uuid.UUID, product_id: uuid.UUID) -> bool:
    stmt = (
        select(OrderItem.id)
        .join(Order, Order.id == OrderItem.order_id)
        .join(ProductVariant, ProductVariant.id == OrderItem.variant_id)
        .where(
            Order.user_id == user_id,
            ProductVariant.product_id == product_id,
            Order.status.in_(PURCHASED_STATUSES),
        )
        .limit(1)
    )
    return db.execute(stmt).first() is not None


def recompute_product_rating(db: Session, product: Product) -> None:
    avg, count = db.execute(
        select(func.coalesce(func.avg(Review.rating), 0), func.count(Review.id)).where(
            Review.product_id == product.id, Review.is_approved.is_(True)
        )
    ).one()
    product.rating_avg = Decimal(str(avg)).quantize(Decimal("0.01"))
    product.review_count = int(count)