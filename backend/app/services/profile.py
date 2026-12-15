import uuid

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.exceptions import AppError
from app.models import Profile
from app.repositories import profile as repo
from app.schemas.user import ProfileUpdate


def get_or_create_profile(db: Session, claims: dict) -> Profile:
    user_id = uuid.UUID(claims["sub"])
    profile = repo.get_by_id(db, user_id)
    if profile:
        return profile

    email = claims.get("email")
    if not email:
        raise AppError("Token has no email address", status_code=400)

    metadata = claims.get("user_metadata") or {}
    new_profile = Profile(id=user_id, email=email, full_name=metadata.get("full_name"))
    try:
        return repo.save(db, new_profile)
    except IntegrityError:
        # Two requests created it at the same moment: use the one that won
        db.rollback()
        existing = repo.get_by_id(db, user_id)
        if existing is None:
            raise
        return existing


def update_profile(db: Session, profile: Profile, data: ProfileUpdate) -> Profile:
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(profile, field, value)
    return repo.save(db, profile)