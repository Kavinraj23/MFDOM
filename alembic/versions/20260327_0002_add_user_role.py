"""add role to users

Revision ID: 20260327_0002
Revises: 20260326_0001
Create Date: 2026-03-27 00:02:00.000000
"""

from collections.abc import Sequence

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = "20260327_0002"
down_revision: str | None = "20260326_0001"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "users",
        sa.Column("role", sa.String(length=20), nullable=False, server_default="farmer"),
    )


def downgrade() -> None:
    op.drop_column("users", "role")
