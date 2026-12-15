from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models import Profile
from app.schemas.user import ProfileOut, ProfileUpdate
from app.services import profile as profile_service

router = APIRouter(prefix="/users", tags=["Users"])


@router.get("/me", response_model=ProfileOut)
def read_me(user: Profile = Depends(get_current_user)):
    return user


@router.patch("/me", response_model=ProfileOut)
def update_me(
    data: ProfileUpdate,
    user: Profile = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return profile_service.update_profile(db, user, data)