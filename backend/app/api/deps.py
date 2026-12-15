from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.exceptions import AppError
from app.core.security import verify_token
from app.db.session import get_db
from app.models import Profile
from app.services import profile as profile_service

bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> Profile:
    if credentials is None:
        raise AppError("Not authenticated", status_code=401)
    claims = verify_token(credentials.credentials)
    profile = profile_service.get_or_create_profile(db, claims)
    if not profile.is_active:
        raise AppError("This account has been disabled", status_code=403)
    return profile


def require_admin(user: Profile = Depends(get_current_user)) -> Profile:
    if user.role != "admin":
        raise AppError("Admin access required", status_code=403)
    return user