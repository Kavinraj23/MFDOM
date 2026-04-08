from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.bale_post import BalePost
from app.models.user import User
from app.schemas.bale import BalePostCreate


def create_bale_post(db: Session, user: User, payload: BalePostCreate) -> BalePost:
    bale_post = BalePost(
        user_id=user.id,
        bale_count=payload.bale_count,
        field_name=payload.field_name,
        status=payload.status,
    )
    db.add(bale_post)
    db.commit()
    db.refresh(bale_post)
    return bale_post


def get_user_bale_posts(db: Session, user: User) -> list[BalePost]:
    statement = select(BalePost).where(BalePost.user_id == user.id).order_by(BalePost.created_at.desc())
    return list(db.scalars(statement).all())
