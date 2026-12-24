import logging
import uuid

import httpx
from fastapi import UploadFile

from app.core.config import settings
from app.core.exceptions import AppError

logger = logging.getLogger(__name__)

MAX_BYTES = 5 * 1024 * 1024
EXTENSIONS = {"image/jpeg": "jpg", "image/png": "png", "image/webp": "webp"}


def _detect(data: bytes) -> str | None:
    if data.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "image/webp"
    return None


def upload_product_image(file: UploadFile) -> str:
    key = settings.SUPABASE_SERVICE_ROLE_KEY
    if not key or not settings.SUPABASE_URL:
        raise AppError("Image upload is not configured yet", 503)

    data = file.file.read(MAX_BYTES + 1)
    if not data:
        raise AppError("The file is empty", 400)
    if len(data) > MAX_BYTES:
        raise AppError("The image must be 5 MB or smaller", 400)

    content_type = _detect(data)
    if content_type is None:
        raise AppError("Only JPEG, PNG or WebP images are allowed", 400)

    base = settings.SUPABASE_URL.rstrip("/")
    bucket = settings.SUPABASE_STORAGE_BUCKET
    path = f"products/{uuid.uuid4().hex}.{EXTENSIONS[content_type]}"

    headers = {"apikey": key, "Content-Type": content_type, "x-upsert": "false"}
    if key.startswith("eyJ"):  # legacy JWT-style key
        headers["Authorization"] = f"Bearer {key}"

    try:
        res = httpx.post(
            f"{base}/storage/v1/object/{bucket}/{path}", headers=headers, content=data, timeout=30
        )
    except httpx.HTTPError:
        raise AppError("Could not reach the storage service. Please try again.", 502)

    if res.status_code not in (200, 201):
        logger.warning("Storage upload failed: %s %s", res.status_code, res.text[:300])
        raise AppError("The image could not be stored. Please try again.", 502)

    return f"{base}/storage/v1/object/public/{bucket}/{path}"