import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator


class ReviewIn(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    rating: int = Field(..., ge=1, le=5)
    title: str | None = Field(None, max_length=100)
    comment: str = Field(..., min_length=10, max_length=2000)

    @field_validator("title")
    @classmethod
    def empty_title_is_none(cls, v: str | None) -> str | None:
        return v or None


class ReviewOut(BaseModel):
    id: uuid.UUID
    rating: int
    title: str | None = None
    comment: str | None = None
    author: str
    created_at: datetime | None = None


class ReviewListOut(BaseModel):
    items: list[ReviewOut]
    total: int
    page: int
    page_size: int
    pages: int
    rating_avg: float
    review_count: int
    distribution: list[int]  # counts for 5, 4, 3, 2, 1 stars


class MyReviewOut(BaseModel):
    can_review: bool
    reason: str | None = None
    review: ReviewOut | None = None
    is_approved: bool | None = None