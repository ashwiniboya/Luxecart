import uuid

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.exceptions import AppError
from app.models.shopping import WishlistItem
from app.repositories import shopping as repo
from app.services import catalog as catalog_service


def list_wishlist(db: Session, user_id: uuid.UUID) -> list[dict]:
    products = repo.wishlist_products(db, user_id)
    return catalog_service.build_product_items(db, products)


def add_to_wishlist(db: Session, user_id: uuid.UUID, product_id: uuid.UUID) -> list[dict]:
    if repo.get_active_product(db, product_id) is None:
        raise AppError("Product not found", 404)

    if not repo.wishlist_has(db, user_id, product_id):
        db.add(WishlistItem(user_id=user_id, product_id=product_id))
        try:
            db.commit()
        except IntegrityError:
            db.rollback()  # it was added a moment ago by another request: fine

    return list_wishlist(db, user_id)


def remove_from_wishlist(db: Session, user_id: uuid.UUID, product_id: uuid.UUID) -> list[dict]:
    repo.remove_wishlist_item(db, user_id, product_id)
    db.commit()
    return list_wishlist(db, user_id)