"""add picked up bales to bale posts

Revision ID: 20260401_0003
Revises: 20260327_0002
Create Date: 2026-04-01 00:03:00.000000
"""

from collections.abc import Sequence

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = "20260401_0003"
down_revision: str | None = "20260327_0002"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "bale_posts",
        sa.Column("picked_up_bales", sa.Integer(), nullable=False, server_default="0"),
    )


def downgrade() -> None:
    op.drop_column("bale_posts", "picked_up_bales")
