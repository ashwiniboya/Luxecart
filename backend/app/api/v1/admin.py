from fastapi import APIRouter, Depends

from app.api.deps import require_admin
from app.models import Profile

router = APIRouter(prefix="/admin", tags=["Admin"])


@router.get("/ping")
def admin_ping(admin: Profile = Depends(require_admin)):
    return {"message": f"Welcome, {admin.email}"}