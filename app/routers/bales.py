from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.auth_deps import get_current_user
from app.db.deps import get_db
from app.models.user import User
from app.schemas.bale import BalePostCreate, BalePostRead
from app.services.bale_service import create_bale_post, get_user_bale_posts

router = APIRouter(prefix="/bales", tags=["bales"])


@router.post("", response_model=BalePostRead, status_code=status.HTTP_201_CREATED)
def create_post(
    payload: BalePostCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BalePostRead:
    bale_post = create_bale_post(db, current_user, payload)
    return BalePostRead.model_validate(bale_post)


@router.get("/my", response_model=list[BalePostRead])
def list_my_posts(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[BalePostRead]:
    posts = get_user_bale_posts(db, current_user)
    return [BalePostRead.model_validate(post) for post in posts]
