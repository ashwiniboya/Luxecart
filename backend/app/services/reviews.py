import math
import uuid

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.exceptions import AppError
from app.models import Review
from app.repositories import catalog as catalog_repo
from app.repositories import reviews as repo

NOT_BUYER = "Only customers who have bought this product can review it."


def _author(full_name: str | None) -> str:
    parts = (full_name or "").split()
    if not parts:
        return "LuxeCart customer"
    if len(parts) == 1:
        return parts[0]
    return f"{parts[0]} {parts[-1][0].upper()}."


def _review_dict(review, full_name: str | None) -> dict:
    return {
        "id": review.id,
        "rating": review.rating,
        "title": review.title,
        "comment": review.comment,
        "author": _author(full_name),
        "created_at": getattr(review, "created_at", None),
    }


def _product(db: Session, slug: str):
    product = catalog_repo.get_active_product_by_slug(db, slug)
    if product is None:
        raise AppError("Product not found", 404)
    return product


def list_reviews(db: Session, slug: str, page: int, page_size: int) -> dict:
    product = _product(db, slug)
    rows, total = repo.approved_reviews(db, product.id, page, page_size)
    distribution = repo.rating_distribution(db, product.id)

    return {
        "items": [_review_dict(review, name) for review, name in rows],
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": max(1, math.ceil(total / page_size)),
        "rating_avg": float(product.rating_avg or 0),
        "review_count": int(product.review_count or 0),
        "distribution": [distribution.get(stars, 0) for stars in (5, 4, 3, 2, 1)],
    }


def get_my_review(db: Session, user, slug: str) -> dict:
    product = _product(db, slug)
    review = repo.get_user_review(db, user.id, product.id)
    purchased = repo.has_purchased(db, user.id, product.id)

    return {
        "can_review": purchased,
        "reason": None if purchased else NOT_BUYER,
        "review": _review_dict(review, user.full_name) if review else None,
        "is_approved": review.is_approved if review else None,
    }


def save_my_review(db: Session, user, slug: str, payload) -> dict:
    product = _product(db, slug)
    if not repo.has_purchased(db, user.id, product.id):
        raise AppError(NOT_BUYER, 403)

    review = repo.get_user_review(db, user.id, product.id)
    if review:
        review.rating = payload.rating
        review.title = payload.title
        review.comment = payload.comment
    else:
        db.add(
            Review(
                user_id=user.id,
                product_id=product.id,
                rating=payload.rating,
                title=payload.title,
                comment=payload.comment,
                is_approved=True,
            )
        )

    try:
        db.flush()
        repo.recompute_product_rating(db, product)
        db.commit()
    except IntegrityError:
        db.rollback()
        raise AppError("Please try again", 409)

    return get_my_review(db, user, slug)


def delete_my_review(db: Session, user, slug: str) -> dict:
    product = _product(db, slug)
    review = repo.get_user_review(db, user.id, product.id)
    if review is None:
        raise AppError("You have not reviewed this product", 404)

    db.delete(review)
    db.flush()
    repo.recompute_product_rating(db, product)
    db.commit()
    return get_my_review(db, user, slug)