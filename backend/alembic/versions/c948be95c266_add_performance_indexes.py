"""add performance indexes

Revision ID: c948be95c266
Revises: 7c3dfbf2d9b9
Create Date: 2026-12-25 09:27:41.715129

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'c948be95c266'
down_revision: Union[str, Sequence[str], None] = '7c3dfbf2d9b9'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("CREATE INDEX IF NOT EXISTS ix_orders_user_created ON orders (user_id, created_at DESC)")
    op.execute("CREATE INDEX IF NOT EXISTS ix_orders_status_created ON orders (status, created_at)")
    op.execute("CREATE INDEX IF NOT EXISTS ix_order_items_order ON order_items (order_id)")
    op.execute("CREATE INDEX IF NOT EXISTS ix_products_category ON products (category_id)")
    op.execute("CREATE INDEX IF NOT EXISTS ix_variants_product ON product_variants (product_id)")
    op.execute("CREATE INDEX IF NOT EXISTS ix_images_product ON product_images (product_id, sort_order)")
    op.execute("CREATE INDEX IF NOT EXISTS ix_addresses_user ON addresses (user_id)")


def downgrade() -> None:
    for name in (
        "ix_orders_user_created",
        "ix_orders_status_created",
        "ix_order_items_order",
        "ix_products_category",
        "ix_variants_product",
        "ix_images_product",
        "ix_addresses_user",
    ):
        op.execute(f"DROP INDEX IF EXISTS {name}")