import re
import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator


class ShippingMethodOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    description: str | None = None
    price: float
    estimated_days_min: int | None = None
    estimated_days_max: int | None = None


class QuoteIn(BaseModel):
    shipping_method_id: uuid.UUID
    coupon_code: str | None = Field(None, max_length=50)


class QuoteOut(BaseModel):
    item_count: int
    subtotal: float
    discount_amount: float
    shipping_amount: float
    total: float
    coupon_code: str | None = None


class ShippingAddressIn(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    full_name: str = Field(..., min_length=2, max_length=100)
    phone: str
    line1: str = Field(..., min_length=3, max_length=150)
    line2: str | None = Field(None, max_length=150)
    city: str = Field(..., min_length=2, max_length=80)
    state: str = Field(..., min_length=2, max_length=80)
    postal_code: str = Field(..., pattern=r"^\d{6}$")
    country: Literal["India"] = "India"

    @field_validator("phone")
    @classmethod
    def clean_phone(cls, v: str) -> str:
        digits = re.sub(r"[\s-]", "", v)
        if digits.startswith("+91"):
            digits = digits[3:]
        if not re.fullmatch(r"[6-9]\d{9}", digits):
            raise ValueError("Enter a valid 10-digit mobile number")
        return digits

    @field_validator("line2")
    @classmethod
    def empty_line2_is_none(cls, v: str | None) -> str | None:
        return v or None


class CreateOrderIn(BaseModel):
    shipping: ShippingAddressIn
    shipping_method_id: uuid.UUID
    coupon_code: str | None = Field(None, max_length=50)


class OrderItemOut(BaseModel):
    id: uuid.UUID
    product_name: str
    variant_label: str | None = None
    sku: str | None = None
    image_url: str | None = None
    unit_price: float
    quantity: int
    line_total: float


class OrderShippingOut(BaseModel):
    full_name: str | None = None
    phone: str | None = None
    line1: str | None = None
    line2: str | None = None
    city: str | None = None
    state: str | None = None
    postal_code: str | None = None
    country: str | None = None


class StatusHistoryOut(BaseModel):
    status: str
    note: str | None = None
    created_at: datetime | None = None


class OrderOut(BaseModel):
    id: uuid.UUID
    order_number: str
    status: str
    subtotal: float
    discount_amount: float
    shipping_amount: float
    total: float
    coupon_code: str | None = None
    shipping_method: str | None = None
    created_at: datetime | None = None
    payment_status: str | None = None
    shipping: OrderShippingOut
    items: list[OrderItemOut]
    history: list[StatusHistoryOut]


class PaymentCreateIn(BaseModel):
    order_id: uuid.UUID


class PaymentPrefill(BaseModel):
    name: str | None = None
    email: str | None = None
    contact: str | None = None


class PaymentCreateOut(BaseModel):
    key_id: str
    razorpay_order_id: str
    amount: int
    currency: str
    order_number: str
    prefill: PaymentPrefill


class PaymentVerifyIn(BaseModel):
    order_id: uuid.UUID
    razorpay_order_id: str = Field(..., max_length=100)
    razorpay_payment_id: str = Field(..., max_length=100)
    razorpay_signature: str = Field(..., max_length=200)

class OrderSummaryOut(BaseModel):
    id: uuid.UUID
    order_number: str
    status: str
    total: float
    created_at: datetime | None = None
    item_count: int
    first_item_name: str | None = None
    images: list[str]


class OrderListOut(BaseModel):
    items: list[OrderSummaryOut]
    total: int
    page: int
    page_size: int
    pages: int