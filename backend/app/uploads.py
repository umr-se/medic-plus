import uuid
from pathlib import Path

from fastapi import HTTPException, UploadFile, status

from .config import settings

UPLOAD_DIR = Path(__file__).resolve().parent.parent / "uploads"
ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp"}


def validate_image(image: UploadFile) -> None:
    extension = Path(image.filename or "").suffix.lower()
    if extension not in ALLOWED_EXTENSIONS or image.content_type not in ALLOWED_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Image must be a JPG, PNG or WebP file",
        )


async def save_image(image: UploadFile) -> str:
    validate_image(image)
    contents = await image.read()
    if len(contents) > settings.max_upload_size:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Image is too large (max 5 MB)",
        )
    if not contents:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Uploaded image is empty")

    extension = Path(image.filename or "").suffix.lower()
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    filename = f"{uuid.uuid4().hex}{extension}"
    (UPLOAD_DIR / filename).write_bytes(contents)
    return f"/uploads/{filename}"


def remove_image(image_url: str | None) -> None:
    if not image_url or not image_url.startswith("/uploads/"):
        return
    filename = image_url.removeprefix("/uploads/")
    if filename and "/" not in filename:
        (UPLOAD_DIR / filename).unlink(missing_ok=True)
