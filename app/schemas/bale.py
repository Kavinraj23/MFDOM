from datetime import datetime, timezone
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, field_validator


class BalePostCreate(BaseModel):
    bale_count: int = Field(gt=0)
    field_name: str | None = Field(default=None, max_length=255)
    status: str = Field(default="available", min_length=1, max_length=50)


class BalePostRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    user_id: str
    bale_count: int
    picked_up_bales: int
    remaining_bales: int
    loads_required: int
    field_name: str | None
    status: str
    created_at: datetime

    @field_validator("created_at", mode="before")
    @classmethod
    def ensure_timezone(cls, value: Any) -> Any:
        if isinstance(value, datetime) and value.tzinfo is None:
            return value.replace(tzinfo=timezone.utc)
        return value
