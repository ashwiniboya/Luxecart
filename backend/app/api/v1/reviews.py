from fastapi import APIRouter, Depends, Path, Query
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.schemas.review import MyReviewOut, ReviewIn, ReviewListOut
from app.services import reviews as service

router = APIRouter(tags=["reviews"])

SlugPath = Path(..., max_length=150)


@router.get("/products/{slug}/reviews", response_model=ReviewListOut)
def read_reviews(
    slug: str = SlugPath,
    page: int = Query(1, ge=1),
    page_size: int = Query(5, ge=1, le=20),
    db: Session = Depends(get_db),
):
    return service.list_reviews(db, slug, page, page_size)


@router.get("/products/{slug}/reviews/mine", response_model=MyReviewOut)
def read_my_review(
    slug: str = SlugPath,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return service.get_my_review(db, current_user, slug)


@router.put("/products/{slug}/reviews/mine", response_model=MyReviewOut)
def save_my_review(
    payload: ReviewIn,
    slug: str = SlugPath,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return service.save_my_review(db, current_user, slug, payload)


@router.delete("/products/{slug}/reviews/mine", response_model=MyReviewOut)
def delete_my_review(
    slug: str = SlugPath,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return service.delete_my_review(db, current_user, slug)