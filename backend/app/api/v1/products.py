from typing import Literal

from fastapi import APIRouter, Depends, Path, Query
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.catalog import ProductDetailOut, ProductListOut
from app.services import catalog as catalog_service

router = APIRouter(prefix="/products", tags=["products"])


@router.get("", response_model=ProductListOut)
def list_products(
    q: str | None = Query(None, max_length=100),
    category: str | None = Query(None, max_length=100),
    min_price: float | None = Query(None, ge=0),
    max_price: float | None = Query(None, ge=0),
    sort: Literal["newest", "popular", "price_asc", "price_desc"] = "newest",
    collection: Literal["trending", "featured"] | None = None,
    in_stock: bool = False,
    page: int = Query(1, ge=1),
    page_size: int = Query(12, ge=1, le=48),
    db: Session = Depends(get_db),
):
    return catalog_service.list_products(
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


@router.get("/{slug}", response_model=ProductDetailOut)
def get_product(
    slug: str = Path(..., max_length=150),
    db: Session = Depends(get_db),
):
    return catalog_service.get_product_detail(db, slug)