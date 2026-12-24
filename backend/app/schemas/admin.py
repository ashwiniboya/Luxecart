import uuid
from datetime import datetime
from decimal import Decimal
from typing import Generic, Literal, TypeVar

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.schemas.order import OrderOut

T = TypeVar("T")


def _blank_to_none(v):
    if isinstance(v, str) and not v.strip():
        return None
    return v


class Page(BaseModel, Generic[T]):
    items: list[T]
    total: int
    page: int
    page_size: int
    pages: int


# ---------- Categories ----------
class CategoryIn(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    name: str = Field(..., min_length=2, max_length=100)
    slug: str | None = Field(None, max_length=120)
    description: str | None = Field(None, max_length=1000)
    image_url: str | None = Field(None, max_length=500, pattern=r"^https?://")
    parent_id: uuid.UUID | None = None
    sort_order: int = Field(0, ge=0, le=10000)
    is_active: bool = True

    @field_validator("slug", "description", "image_url", mode="before")
    @classmethod
    def blank_to_none(cls, v):
        return _blank_to_none(v)


class AdminCategoryOut(BaseModel):
    id: uuid.UUID
    name: str
    slug: str
    description: str | None = None
    image_url: str | None = None
    parent_id: uuid.UUID | None = None
    sort_order: int
    is_active: bool
    product_count: int


# ---------- Products ----------
class VariantIn(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    id: uuid.UUID | None = None
    sku: str = Field(..., min_length=1, max_length=50)
    size: str | None = Field(None, max_length=30)
    color: str | None = Field(None, max_length=30)
    price_override: Decimal | None = Field(None, gt=0, le=Decimal("99999999.99"))
    stock_quantity: int = Field(0, ge=0, le=100000)
    is_active: bool = True

    @field_validator("size", "color", mode="before")
    @classmethod
    def blank_to_none(cls, v):
        return _blank_to_none(v)

    @field_validator("sku")
    @classmethod
    def upper_sku(cls, v: str) -> str:
        return v.upper()


class ImageIn(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    url: str = Field(..., max_length=500, pattern=r"^https?://")
    alt_text: str | None = Field(None, max_length=200)
    is_primary: bool = False

    @field_validator("alt_text", mode="before")
    @classmethod
    def blank_to_none(cls, v):
        return _blank_to_none(v)


class ProductIn(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    name: str = Field(..., min_length=2, max_length=150)
    slug: str | None = Field(None, max_length=150)
    description: str | None = Field(None, max_length=5000)
    brand: str | None = Field(None, max_length=100)
    category_id: uuid.UUID | None = None
    base_price: Decimal = Field(..., gt=0, le=Decimal("99999999.99"))
    discount_percent: Decimal = Field(Decimal(0), ge=0, le=90)
    is_featured: bool = False
    is_trending: bool = False
    is_active: bool = True
    variants: list[VariantIn] = Field(..., min_length=1, max_length=50)
    images: list[ImageIn] = Field(default_factory=list, max_length=10)

    @field_validator("slug", "description", "brand", mode="before")
    @classmethod
    def blank_to_none(cls, v):
        return _blank_to_none(v)

    @field_validator("images")
    @classmethod
    def exactly_one_primary(cls, images):
        if images:
            first = next((i for i, im in enumerate(images) if im.is_primary), 0)
            for i, im in enumerate(images):
                im.is_primary = i == first
        return images

    @model_validator(mode="after")
    def unique_skus(self):
        skus = [v.sku for v in self.variants]
        if len(set(skus)) != len(skus):
            raise ValueError("Each variant needs a different SKU")
        return self


class AdminVariantOut(BaseModel):
    id: uuid.UUID
    sku: str
    size: str | None = None
    color: str | None = None
    price_override: float | None = None
    stock_quantity: int
    is_active: bool


class AdminImageOut(BaseModel):
    url: str
    alt_text: str | None = None
    is_primary: bool


class AdminProductOut(BaseModel):
    id: uuid.UUID
    name: str
    slug: str
    description: str | None = None
    brand: str | None = None
    category_id: uuid.UUID | None = None
    base_price: float
    discount_percent: float
    is_featured: bool
    is_trending: bool
    is_active: bool
    variants: list[AdminVariantOut]
    images: list[AdminImageOut]


class AdminProductRow(BaseModel):
    id: uuid.UUID
    name: str
    slug: str
    category_name: str | None = None
    base_price: float
    discount_percent: float
    is_active: bool
    is_featured: bool
    stock_total: int
    variant_count: int
    image_url: str | None = None


class UploadOut(BaseModel):
    url: str


# ---------- Inventory ----------
class InventoryRow(BaseModel):
    variant_id: uuid.UUID
    product_id: uuid.UUID
    product_name: str
    sku: str
    size: str | None = None
    color: str | None = None
    stock_quantity: int
    is_active: bool


class StockIn(BaseModel):
    stock_quantity: int = Field(..., ge=0, le=100000)


# ---------- Orders ----------
class AdminOrderRow(BaseModel):
    id: uuid.UUID
    order_number: str
    status: str
    total: float
    created_at: datetime | None = None
    customer_name: str | None = None
    customer_email: str | None = None
    item_count: int


class AdminOrderOut(OrderOut):
    customer_email: str | None = None
    allowed_next: list[str]


class OrderStatusIn(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    status: Literal["processing", "shipped", "delivered", "cancelled"]
    note: str | None = Field(None, max_length=200)

    @field_validator("note", mode="before")
    @classmethod
    def blank_to_none(cls, v):
        return _blank_to_none(v)


# ---------- Customers and reviews ----------
class CustomerRow(BaseModel):
    id: uuid.UUID
    email: str | None = None
    full_name: str | None = None
    phone: str | None = None
    role: str
    is_active: bool
    created_at: datetime | None = None
    orders: int
    total_spent: float


class AdminReviewRow(BaseModel):
    id: uuid.UUID
    product_id: uuid.UUID
    product_name: str
    product_slug: str
    author_email: str | None = None
    rating: int
    title: str | None = None
    comment: str | None = None
    is_approved: bool
    created_at: datetime | None = None


class ReviewVisibilityIn(BaseModel):
    is_approved: bool


# ---------- Dashboard ----------
class SalesDay(BaseModel):
    date: str
    total: float


class StatsOut(BaseModel):
    total_sales: float
    total_orders: int
    total_customers: int
    pending_orders: int
    low_stock_variants: int
    orders_by_status: dict[str, int]
    sales_by_day: list[SalesDay]
    recent_orders: list[AdminOrderRow]