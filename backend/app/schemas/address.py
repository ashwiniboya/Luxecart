import uuid

from pydantic import BaseModel, ConfigDict

from app.schemas.order import ShippingAddressIn


class AddressIn(ShippingAddressIn):
    is_default: bool = False


class AddressOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    full_name: str
    phone: str
    line1: str
    line2: str | None = None
    city: str
    state: str
    postal_code: str
    country: str
    is_default: bool