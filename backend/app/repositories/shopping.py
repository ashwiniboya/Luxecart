import uuid

from sqlalchemy import delete, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.catalog import Product, ProductVariant
from app.models.shopping import Cart, CartItem, WishlistItem


# ---------- Cart ----------
def get_cart(db: Session, user_id: uuid.UUID) -> Cart | None:
    return db.execute(select(Cart).where(Cart.user_id == user_id)).scalar_one_or_none()


def get_or_create_cart(db: Session, user_id: uuid.UUID) -> Cart:
    cart = get_cart(db, user_id)
    if cart:
        return cart
    cart = Cart(user_id=user_id)
    db.add(cart)
    try:
        db.commit()
    except IntegrityError:
        # Two requests created a cart at the same moment: use the one that won
        db.rollback()
        return get_cart(db, user_id)
    db.refresh(cart)
    return cart


def cart_rows(db: Session, cart_id: uuid.UUID):
    stmt = (
        select(CartItem, ProductVariant, Product)
        .join(ProductVariant, CartItem.variant_id == ProductVariant.id)
        .join(Product, ProductVariant.product_id == Product.id)
        .where(CartItem.cart_id == cart_id)
        .order_by(Product.name, ProductVariant.sku)
    )
    return list(db.execute(stmt).all())


def get_item(db: Session, cart_id: uuid.UUID, item_id: uuid.UUID) -> CartItem | None:
    stmt = select(CartItem).where(CartItem.id == item_id, CartItem.cart_id == cart_id)
    return db.execute(stmt).scalar_one_or_none()


def get_item_by_variant(db: Session, cart_id: uuid.UUID, variant_id: uuid.UUID) -> CartItem | None:
    stmt = select(CartItem).where(CartItem.cart_id == cart_id, CartItem.variant_id == variant_id)
    return db.execute(stmt).scalar_one_or_none()


def get_variant_with_product(db: Session, variant_id: uuid.UUID):
    stmt = (
        select(ProductVariant, Product)
        .join(Product, ProductVariant.product_id == Product.id)
        .where(ProductVariant.id == variant_id)
    )
    return db.execute(stmt).first()


# ---------- Wishlist ----------
def wishlist_products(db: Session, user_id: uuid.UUID) -> list[Product]:
    stmt = (
        select(Product)
        .join(WishlistItem, WishlistItem.product_id == Product.id)
        .where(WishlistItem.user_id == user_id, Product.is_active.is_(True))
        .order_by(Product.name)
    )
    return list(db.execute(stmt).scalars().all())


def wishlist_has(db: Session, user_id: uuid.UUID, product_id: uuid.UUID) -> bool:
    stmt = select(WishlistItem.id).where(
        WishlistItem.user_id == user_id, WishlistItem.product_id == product_id
    )
    return db.execute(stmt).first() is not None


def get_active_product(db: Session, product_id: uuid.UUID) -> Product | None:
    stmt = select(Product).where(Product.id == product_id, Product.is_active.is_(True))
    return db.execute(stmt).scalar_one_or_none()


def remove_wishlist_item(db: Session, user_id: uuid.UUID, product_id: uuid.UUID) -> None:
    db.execute(
        delete(WishlistItem).where(
            WishlistItem.user_id == user_id, WishlistItem.product_id == product_id
        )
    )