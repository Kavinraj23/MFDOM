from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import create_access_token, hash_password, verify_password
from app.models.user import User
from app.schemas.auth import AuthResponse, Token, UserLogin, UserRead, UserRegister


class AuthenticationError(Exception):
    pass


class DuplicateEmailError(Exception):
    pass


def register_user(db: Session, payload: UserRegister) -> AuthResponse:
    existing_user = db.scalar(select(User).where(User.email == payload.email))
    if existing_user:
        raise DuplicateEmailError("Email is already registered")

    user = User(
        name=payload.name,
        email=payload.email,
        role=payload.role,
        password_hash=hash_password(payload.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token(user.id, user.role)
    return AuthResponse(user=UserRead.model_validate(user), token=Token(access_token=token))


def login_user(db: Session, payload: UserLogin) -> AuthResponse:
    user = db.scalar(select(User).where(User.email == payload.email))
    if not user or not verify_password(payload.password, user.password_hash):
        raise AuthenticationError("Invalid email or password")

    token = create_access_token(user.id, user.role)
    return AuthResponse(user=UserRead.model_validate(user), token=Token(access_token=token))
