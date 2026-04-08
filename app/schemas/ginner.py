from datetime import datetime, timezone
from typing import Any

from pydantic import BaseModel, field_validator


class FieldBreakdownItem(BaseModel):
    field_name: str
    total: int
    loads_required: int


class GinnerSummary(BaseModel):
    total_bales: int
    total_loads: int
    field_breakdown: list[FieldBreakdownItem]


class GinnerRecentItem(BaseModel):
    id: str
    bale_count: int
    picked_up_bales: int
    remaining_bales: int
    loads_required: int
    field_name: str | None
    farmer_name: str
    status: str
    created_at: datetime

    @field_validator("created_at", mode="before")
    @classmethod
    def ensure_timezone(cls, value: Any) -> Any:
        if isinstance(value, datetime) and value.tzinfo is None:
            return value.replace(tzinfo=timezone.utc)
        return value


class PickupResponse(BaseModel):
    id: str
    status: str


class PickupUpdate(BaseModel):
    picked_up_bales: int
