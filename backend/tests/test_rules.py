import uuid
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from types import SimpleNamespace

import pytest
from pydantic import ValidationError

from app.core.exceptions import AppError
from app.core.rate_limit import RateLimiter
from app.schemas.admin import ProductIn
from app.schemas.order import ShippingAddressIn
from app.services.checkout import _coupon_discount


def make_coupon(**overrides):
    base = dict(
        is_active=True,
        expires_at=None,
        max_uses=None,
        used_count=0,
        min_order_amount=Decimal(0),
        discount_type="percent",
        discount_value=Decimal(10),
    )
    base.update(overrides)
    return SimpleNamespace(**base)


# ---------- coupons ----------
def test_percent_coupon():
    assert _coupon_discount(make_coupon(), Decimal("2000")) == Decimal("200.00")


def test_fixed_coupon_never_exceeds_subtotal():
    coupon = make_coupon(discount_type="fixed", discount_value=Decimal(500))
    assert _coupon_discount(coupon, Decimal("300")) == Decimal("300")


def test_minimum_order_is_enforced():
    with pytest.raises(AppError):
        _coupon_discount(make_coupon(min_order_amount=Decimal(1000)), Decimal("500"))


def test_expired_coupon_is_rejected():
    past = datetime.now(timezone.utc) - timedelta(days=1)
    with pytest.raises(AppError):
        _coupon_discount(make_coupon(expires_at=past), Decimal("2000"))


def test_inactive_missing_and_used_up_coupons_are_rejected():
    with pytest.raises(AppError):
        _coupon_discount(make_coupon(is_active=False), Decimal("2000"))
    with pytest.raises(AppError):
        _coupon_discount(None, Decimal("2000"))
    with pytest.raises(AppError):
        _coupon_discount(make_coupon(max_uses=5, used_count=5), Decimal("2000"))


# ---------- addresses ----------
ADDRESS = dict(
    full_name="Test User",
    phone="9876543210",
    line1="12 MG Road",
    city="Kurnool",
    state="Andhra Pradesh",
    postal_code="518001",
)


def test_phone_is_cleaned():
    address = ShippingAddressIn(**{**ADDRESS, "phone": "+91 98765-43210"})
    assert address.phone == "9876543210"


@pytest.mark.parametrize("phone", ["12345", "5876543210", "abcdefghij"])
def test_bad_phone_is_rejected(phone):
    with pytest.raises(ValidationError):
        ShippingAddressIn(**{**ADDRESS, "phone": phone})


@pytest.mark.parametrize("pin", ["5180", "5180012", "abcdef"])
def test_bad_pin_is_rejected(pin):
    with pytest.raises(ValidationError):
        ShippingAddressIn(**{**ADDRESS, "postal_code": pin})


# ---------- products ----------
def product(**overrides):
    data = dict(
        name="Test Product",
        category_id=uuid.uuid4(),
        base_price=1999,
        variants=[{"sku": "lx-1", "stock_quantity": 5}],
    )
    data.update(overrides)
    return ProductIn(**data)


def test_product_requires_a_category():
    with pytest.raises(ValidationError):
        ProductIn(name="X Product", base_price=10, variants=[{"sku": "a"}])


def test_duplicate_skus_are_rejected_case_insensitively():
    with pytest.raises(ValidationError):
        product(variants=[{"sku": "lx-1"}, {"sku": "LX-1"}])


def test_negative_stock_and_price_are_rejected():
    with pytest.raises(ValidationError):
        product(variants=[{"sku": "lx-1", "stock_quantity": -1}])
    with pytest.raises(ValidationError):
        product(base_price=0)


def test_only_one_primary_image_survives():
    p = product(
        images=[
            {"url": "https://a.example/1.jpg", "is_primary": True},
            {"url": "https://a.example/2.jpg", "is_primary": True},
        ]
    )
    assert [i.is_primary for i in p.images] == [True, False]


# ---------- rate limiter ----------
def test_rate_limiter_blocks_then_recovers():
    limiter = RateLimiter(limit=2, window_seconds=60)
    assert limiter.allow("a", now=0)
    assert limiter.allow("a", now=1)
    assert not limiter.allow("a", now=2)   # third call inside the window
    assert limiter.allow("b", now=2)       # another visitor is unaffected
    assert limiter.allow("a", now=61)      # the window has passed