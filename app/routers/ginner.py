from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.auth_deps import require_ginner
from app.db.deps import get_db
from app.models.bale_post import BalePost
from app.models.user import User
from app.schemas.ginner import (
    FieldBreakdownItem,
    GinnerRecentItem,
    GinnerSummary,
    PickupUpdate,
    PickupResponse,
)

router = APIRouter(prefix="/ginner", tags=["ginner"])


def _is_pickup_active(bale_post: BalePost) -> bool:
    return bale_post.status in {"available", "partial"} and bale_post.remaining_bales > 0


@router.get("/summary", response_model=GinnerSummary)
def get_summary(
    _: User = Depends(require_ginner),
    db: Session = Depends(get_db),
) -> GinnerSummary:
    total_bales = db.scalar(
        select(func.coalesce(func.sum(BalePost.bale_count - BalePost.picked_up_bales), 0)).where(
            BalePost.status.in_(["available", "partial"])
        )
    )

    statement = (
        select(BalePost.field_name, func.sum(BalePost.bale_count - BalePost.picked_up_bales))
        .where(BalePost.status.in_(["available", "partial"]))
        .group_by(BalePost.field_name)
        .order_by(func.sum(BalePost.bale_count - BalePost.picked_up_bales).desc())
    )
    rows = db.execute(statement).all()

    field_breakdown = [
        FieldBreakdownItem(
            field_name=field_name or "Unspecified",
            total=int(total),
            loads_required=int((total + 7) // 8),
        )
        for field_name, total in rows
    ]

    total_remaining = int(total_bales or 0)
    return GinnerSummary(
        total_bales=total_remaining,
        total_loads=int((total_remaining + 7) // 8) if total_remaining else 0,
        field_breakdown=field_breakdown,
    )


@router.get("/recent", response_model=list[GinnerRecentItem])
def get_recent(
    _: User = Depends(require_ginner),
    db: Session = Depends(get_db),
) -> list[GinnerRecentItem]:
    statement = (
        select(BalePost, User.name)
        .join(User, User.id == BalePost.user_id)
        .order_by(BalePost.created_at.desc())
        .limit(10)
    )
    rows = db.execute(statement).all()

    return [
        GinnerRecentItem(
            id=post.id,
            bale_count=post.bale_count,
            picked_up_bales=post.picked_up_bales,
            remaining_bales=post.remaining_bales,
            loads_required=post.loads_required,
            field_name=post.field_name,
            farmer_name=farmer_name,
            status=post.status,
            created_at=post.created_at,
        )
        for post, farmer_name in rows
    ]


@router.patch("/bales/{bale_id}/pickup", response_model=PickupResponse)
def mark_pickup(
    bale_id: str,
    payload: PickupUpdate,
    _: User = Depends(require_ginner),
    db: Session = Depends(get_db),
) -> PickupResponse:
    bale_post = db.scalar(select(BalePost).where(BalePost.id == bale_id))
    if not bale_post:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Bale post not found")

    if not _is_pickup_active(bale_post):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="This bale post is not available for pickup")

    if payload.picked_up_bales > bale_post.remaining_bales:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Pickup quantity cannot exceed the remaining bales",
        )

    bale_post.picked_up_bales += payload.picked_up_bales
    bale_post.status = "picked_up" if bale_post.remaining_bales == 0 else "partial"

    db.add(bale_post)
    db.commit()
    db.refresh(bale_post)

    return PickupResponse(id=bale_post.id, status=bale_post.status)
