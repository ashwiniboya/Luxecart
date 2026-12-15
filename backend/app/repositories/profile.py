import uuid

from sqlalchemy.orm import Session

from app.models import Profile


def get_by_id(db: Session, user_id: uuid.UUID) -> Profile | None:
    return db.get(Profile, user_id)


def save(db: Session, profile: Profile) -> Profile:
    db.add(profile)
    db.commit()
    db.refresh(profile)
    return profile