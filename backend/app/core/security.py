import logging

import httpx
import jwt
from jwt import PyJWKClient

from app.core.config import settings
from app.core.exceptions import AppError

logger = logging.getLogger(__name__)

# Downloads and caches Supabase's public keys (nothing is fetched until first use)
_jwks_client = PyJWKClient(f"{settings.supabase_auth_url}/.well-known/jwks.json")


def _invalid() -> AppError:
    return AppError("Invalid or expired token", status_code=401)


def _verify_with_auth_server(token: str) -> dict:
    """Fallback for legacy HS256 projects: ask Supabase whether the token is valid."""
    try:
        resp = httpx.get(
            f"{settings.supabase_auth_url}/user",
            headers={"apikey": settings.SUPABASE_PUBLISHABLE_KEY, "Authorization": f"Bearer {token}"},
            timeout=10,
        )
    except httpx.HTTPError:
        logger.exception("Could not reach Supabase Auth")
        raise AppError("Authentication service unavailable", status_code=503)
    if resp.status_code != 200:
        raise _invalid()
    user = resp.json()
    return {"sub": user["id"], "email": user.get("email"), "user_metadata": user.get("user_metadata", {})}


def verify_token(token: str) -> dict:
    try:
        alg = jwt.get_unverified_header(token).get("alg")
    except jwt.PyJWTError:
        raise _invalid()

    if alg == "HS256":
        return _verify_with_auth_server(token)

    try:
        signing_key = _jwks_client.get_signing_key_from_jwt(token)
        return jwt.decode(
            token,
            signing_key.key,
            algorithms=["ES256", "RS256"],
            audience="authenticated",
            issuer=settings.supabase_auth_url,
        )
    except jwt.PyJWTError:
        logger.warning("Token verification failed", exc_info=True)
        raise _invalid()