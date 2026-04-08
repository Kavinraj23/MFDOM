from datetime import datetime, timezone
from math import ceil
import uuid

from sqlalchemy import DateTime, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base_class import Base


class BalePost(Base):
    __tablename__ = "bale_posts"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    bale_count: Mapped[int] = mapped_column(Integer, nullable=False)
    picked_up_bales: Mapped[int] = mapped_column(Integer, nullable=False, default=0, server_default="0")
    field_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    status: Mapped[str] = mapped_column(String(50), nullable=False, default="available")
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc)
    )

    user = relationship("User", back_populates="bale_posts")

    @property
    def remaining_bales(self) -> int:
        return max(self.bale_count - self.picked_up_bales, 0)

    @property
    def loads_required(self) -> int:
        return ceil(self.remaining_bales / 8) if self.remaining_bales else 0
