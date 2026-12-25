import uuid

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import Coupon, Order, OrderItem, OrderStatusHistory, Payment, ShippingMethod
from app.models.catalog import ProductVariant


def list_shipping_methods(db: Session) -> list[ShippingMethod]:
    stmt = (
        select(ShippingMethod)
        .where(ShippingMethod.is_active.is_(True))
        .order_by(ShippingMethod.price, ShippingMethod.name)
    )
    return list(db.execute(stmt).scalars().all())


def get_active_shipping_method(db: Session, method_id: uuid.UUID) -> ShippingMethod | None:
    stmt = select(ShippingMethod).where(
        ShippingMethod.id == method_id, ShippingMethod.is_active.is_(True)
    )
    return db.execute(stmt).scalar_one_or_none()


def get_shipping_method(db: Session, method_id: uuid.UUID) -> ShippingMethod | None:
    return db.get(ShippingMethod, method_id)


def get_coupon_by_code(db: Session, code: str, lock: bool = False) -> Coupon | None:
    stmt = select(Coupon).where(func.upper(Coupon.code) == code.upper())
    if lock:
        stmt = stmt.with_for_update()
    return db.execute(stmt).scalar_one_or_none()


def get_coupon(db: Session, coupon_id: uuid.UUID, lock: bool = False) -> Coupon | None:
    stmt = select(Coupon).where(Coupon.id == coupon_id)
    if lock:
        stmt = stmt.with_for_update()
    return db.execute(stmt).scalar_one_or_none()


def lock_variants(db: Session, variant_ids: list[uuid.UUID]) -> list[ProductVariant]:
    # Locks the rows and re-reads fresh stock values
    stmt = (
        select(ProductVariant)
        .where(ProductVariant.id.in_(variant_ids))
        .order_by(ProductVariant.id)
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    return list(db.execute(stmt).scalars().all())


def get_order_for_user(
    db: Session, order_id: uuid.UUID, user_id: uuid.UUID, lock: bool = False
) -> Order | None:
    stmt = select(Order).where(Order.id == order_id, Order.user_id == user_id)
    if lock:
        stmt = stmt.with_for_update().execution_options(populate_existing=True)
    return db.execute(stmt).scalar_one_or_none()


def order_items(db: Session, order_id: uuid.UUID) -> list[OrderItem]:
    stmt = (
        select(OrderItem)
        .where(OrderItem.order_id == order_id)
        .order_by(OrderItem.product_name, OrderItem.sku)
    )
    return list(db.execute(stmt).scalars().all())


def status_history(db: Session, order_id: uuid.UUID) -> list[OrderStatusHistory]:
    stmt = (
        select(OrderStatusHistory)
        .where(OrderStatusHistory.order_id == order_id)
        .order_by(OrderStatusHistory.created_at)
    )
    return list(db.execute(stmt).scalars().all())


def get_payment_for_order(db: Session, order_id: uuid.UUID) -> Payment | None:
    stmt = select(Payment).where(Payment.order_id == order_id).limit(1)
    return db.execute(stmt).scalars().first()
def list_orders_for_user(db: Session, user_id: uuid.UUID, page: int, page_size: int):
    total = db.execute(
        select(func.count(Order.id)).where(Order.user_id == user_id)
    ).scalar_one()
    stmt = (
        select(Order)
        .where(Order.user_id == user_id)
        .order_by(Order.created_at.desc(), Order.id)
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    return list(db.execute(stmt).scalars().all()), total


def items_for_orders(db: Session, order_ids: list[uuid.UUID]) -> dict:
    if not order_ids:
        return {}
    stmt = (
        select(OrderItem)
        .where(OrderItem.order_id.in_(order_ids))
        .order_by(OrderItem.product_name)
    )
    result: dict = {}
    for item in db.execute(stmt).scalars().all():
        result.setdefault(item.order_id, []).append(item)
    return result
def get_payment_by_provider_order(db: Session, provider_order_id: str) -> Payment | None:
    stmt = select(Payment).where(Payment.provider_order_id == provider_order_id).limit(1)
    return db.execute(stmt).scalars().first()