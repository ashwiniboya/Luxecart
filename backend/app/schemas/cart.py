import uuid

from pydantic import BaseModel, Field


class AddCartItemIn(BaseModel):
    variant_id: uuid.UUID
    quantity: int = Field(1, ge=1, le=10)


class UpdateCartItemIn(BaseModel):
    quantity: int = Field(..., ge=1, le=10)


class CartItemOut(BaseModel):
    id: uuid.UUID
    variant_id: uuid.UUID
    product_id: uuid.UUID
    slug: str
    name: str
    variant_label: str
    sku: str
    image_url: str | None = None
    unit_price: float
    original_price: float
    quantity: int
    line_total: float
    stock_quantity: int
    available: bool
    issue: str | None = None


class CartOut(BaseModel):
    items: list[CartItemOut]
    item_count: int
    subtotal: float
    savings: float