"""enable row level security

Revision ID: 7c3dfbf2d9b9
Revises: 2354087f90e8
Create Date: 2026-12-14 13:25:59.077800

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '7c3dfbf2d9b9'
down_revision: Union[str, Sequence[str], None] = '2354087f90e8'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


TABLES = [
    "profiles", "addresses", "categories", "products", "product_images",
    "product_variants", "carts", "cart_items", "wishlist_items", "shipping_methods",
    "coupons", "orders", "order_items", "order_status_history", "payments",
    "reviews", "alembic_version",
]


def upgrade() -> None:
    for table in TABLES:
        op.execute(f'ALTER TABLE public."{table}" ENABLE ROW LEVEL SECURITY')


def downgrade() -> None:
    for table in TABLES:
        op.execute(f'ALTER TABLE public."{table}" DISABLE ROW LEVEL SECURITY')