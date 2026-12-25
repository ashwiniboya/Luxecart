import uuid
from typing import Literal

from fastapi import APIRouter, Depends, File, Query, UploadFile
from sqlalchemy.orm import Session

from app.api.deps import require_admin
from app.db.session import get_db
from app.schemas import admin as s
from app.services import admin as service
from app.services import admin as service
from app.services import maintenance, storage
router = APIRouter(prefix="/admin", tags=["admin"], dependencies=[Depends(require_admin)])

OrderStatus = Literal[
    "pending", "paid", "processing", "shipped", "delivered", "cancelled", "refunded"
]


# ---------- dashboard ----------
@router.get("/stats", response_model=s.StatsOut)
def stats(db: Session = Depends(get_db)):
    return service.get_stats(db)


# ---------- categories ----------
@router.get("/categories", response_model=list[s.AdminCategoryOut])
def categories(db: Session = Depends(get_db)):
    return service.list_categories(db)


@router.post("/categories", response_model=list[s.AdminCategoryOut], status_code=201)
def add_category(payload: s.CategoryIn, db: Session = Depends(get_db)):
    return service.create_category(db, payload)


@router.put("/categories/{category_id}", response_model=list[s.AdminCategoryOut])
def edit_category(category_id: uuid.UUID, payload: s.CategoryIn, db: Session = Depends(get_db)):
    return service.update_category(db, category_id, payload)


@router.delete("/categories/{category_id}", response_model=list[s.AdminCategoryOut])
def remove_category(category_id: uuid.UUID, db: Session = Depends(get_db)):
    return service.delete_category(db, category_id)


# ---------- products ----------
@router.get("/products", response_model=s.Page[s.AdminProductRow])
def products(
    q: str | None = Query(None, max_length=100),
    status: Literal["all", "active", "archived"] = "all",
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    return service.list_products(db, q, status, page, page_size)


@router.post("/products", response_model=s.AdminProductOut, status_code=201)
def add_product(payload: s.ProductIn, db: Session = Depends(get_db)):
    return service.create_product(db, payload)


@router.get("/products/{product_id}", response_model=s.AdminProductOut)
def read_product(product_id: uuid.UUID, db: Session = Depends(get_db)):
    return service.get_product(db, product_id)


@router.put("/products/{product_id}", response_model=s.AdminProductOut)
def edit_product(product_id: uuid.UUID, payload: s.ProductIn, db: Session = Depends(get_db)):
    return service.update_product(db, product_id, payload)


@router.delete("/products/{product_id}", response_model=s.AdminProductOut)
def archive_product(product_id: uuid.UUID, db: Session = Depends(get_db)):
    return service.archive_product(db, product_id)


@router.post("/uploads/product-image", response_model=s.UploadOut)
def upload_product_image(file: UploadFile = File(...)):
    return {"url": storage.upload_product_image(file)}


# ---------- inventory ----------
@router.get("/inventory", response_model=s.Page[s.InventoryRow])
def inventory(
    q: str | None = Query(None, max_length=100),
    low_stock: bool = False,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    return service.list_inventory(db, q, low_stock, page, page_size)


@router.patch("/inventory/{variant_id}", response_model=s.InventoryRow)
def set_stock(variant_id: uuid.UUID, payload: s.StockIn, db: Session = Depends(get_db)):
    return service.update_stock(db, variant_id, payload.stock_quantity)


# ---------- orders ----------
@router.get("/orders", response_model=s.Page[s.AdminOrderRow])
def orders(
    status: OrderStatus | None = None,
    q: str | None = Query(None, max_length=100),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    return service.list_orders(db, status, q, page, page_size)


@router.get("/orders/{order_id}", response_model=s.AdminOrderOut)
def read_order(order_id: uuid.UUID, db: Session = Depends(get_db)):
    return service.get_order(db, order_id)


@router.patch("/orders/{order_id}/status", response_model=s.AdminOrderOut)
def change_order_status(order_id: uuid.UUID, payload: s.OrderStatusIn, db: Session = Depends(get_db)):
    return service.update_order_status(db, order_id, payload.status, payload.note)


# ---------- customers ----------
@router.get("/customers", response_model=s.Page[s.CustomerRow])
def customers(
    q: str | None = Query(None, max_length=100),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    return service.list_customers(db, q, page, page_size)


# ---------- reviews ----------
@router.get("/reviews", response_model=s.Page[s.AdminReviewRow])
def reviews(
    status: Literal["all", "visible", "hidden"] = "all",
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    return service.list_reviews(db, status, page, page_size)


@router.patch("/reviews/{review_id}", response_model=s.AdminReviewRow)
def review_visibility(review_id: uuid.UUID, payload: s.ReviewVisibilityIn, db: Session = Depends(get_db)):
    return service.set_review_visibility(db, review_id, payload.is_approved)


@router.delete("/reviews/{review_id}", status_code=204)
def remove_review(review_id: uuid.UUID, db: Session = Depends(get_db)):
    service.delete_review(db, review_id)
# ---------- maintenance ----------
@router.post("/maintenance/expire-orders")
def expire_orders(
    minutes: int = Query(maintenance.PENDING_EXPIRY_MINUTES, ge=0, le=10080),
    db: Session = Depends(get_db),
):
    return {"expired": maintenance.expire_stale_orders(db, minutes)}