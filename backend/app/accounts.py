from bson import ObjectId
from fastapi import HTTPException, status
from motor.motor_asyncio import AsyncIOMotorDatabase

from .security import hash_password

PROFILE_COLLECTIONS = {"doctor": "doctors", "patient": "patients", "coordinator": "coordinators"}


def normalize_credentials(
    email: str | None, username: str | None, password: str | None
) -> tuple[str | None, str | None, str | None]:
    email = email.strip().lower() if email else None
    username = username.strip() if username else None
    password = password if password else None

    provided = [value is not None for value in (email, username, password)]
    if any(provided) and not all(provided):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email, username and password must be provided together",
        )
    return email, username, password


def credential_fields(email: str, username: str, password: str) -> dict:
    return {
        "email": email,
        "username": username,
        "password_hash": hash_password(password),
    }


async def ensure_unique_credentials(
    db: AsyncIOMotorDatabase,
    collection: str,
    email: str,
    username: str,
    exclude_id: ObjectId | None = None,
) -> None:
    query: dict = {"$or": [{"email": email}, {"username": username}]}
    if exclude_id is not None:
        query["_id"] = {"$ne": exclude_id}

    existing = await db[collection].find_one(query)
    if existing is None:
        return
    if existing.get("email") == email:
        detail = "Email is already in use"
    else:
        detail = "Username is already in use"
    raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=detail)
