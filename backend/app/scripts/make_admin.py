"""Promote a user to admin.  Usage (from backend/):
    python -m app.scripts.make_admin you@example.com
The user must have signed up and logged in at least once.
"""
import sys

from sqlalchemy import select

from app.db.session import SessionLocal
from app.models import Profile


def main(email: str) -> None:
    with SessionLocal() as db:
        profile = db.scalar(select(Profile).where(Profile.email == email))
        if profile is None:
            print(f"No profile found for {email}. Sign up and log in once first.")
            return
        profile.role = "admin"
        db.commit()
        print(f"{email} is now an admin.")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        print("Usage: python -m app.scripts.make_admin you@example.com")
        sys.exit(1)
    main(sys.argv[1].strip().lower())