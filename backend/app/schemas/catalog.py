import uuid

from pydantic import BaseModel, ConfigDict


class CategoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    slug: str
    description: str | None = None
    image_url: str | None = None
    parent_id: uuid.UUID | None = None


class CategoryBrief(BaseModel):
    name: str
    slug: str


class ProductListItem(BaseModel):
    id: uuid.UUID
    name: str
    slug: str
    brand: str | None = None
    base_price: float
    discount_percent: float
    final_price: float
    category: CategoryBrief | None = None
    primary_image_url: str | None = None
    secondary_image_url: str | None = None
    in_stock: bool
    rating_avg: float
    review_count: int
    is_featured: bool
    is_trending: bool


class ProductListOut(BaseModel):
    items: list[ProductListItem]
    total: int
    page: int
    page_size: int
    pages: int