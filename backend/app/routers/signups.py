from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from motor.motor_asyncio import AsyncIOMotorDatabase
from pymongo.errors import DuplicateKeyError

from ..accounts import PROFILE_COLLECTIONS, ensure_unique_credentials
from ..database import get_db
from ..dependencies import require_roles
from ..schemas import SignupApprovedOut, SignupCreate, SignupOut
from ..security import hash_password
from ..utils import parse_object_id, serialize_signup

router = APIRouter(prefix="/signups", tags=["signups"])


async def _get_pending_signup(db: AsyncIOMotorDatabase, signup_id: str) -> dict:
    signup_oid = parse_object_id(signup_id)
    signup = await db.signups.find_one({"_id": signup_oid, "status": "pending"})
    if signup is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Signup request not found")
    return signup


@router.post("", response_model=SignupOut, status_code=status.HTTP_201_CREATED)
async def create_signup(
    payload: SignupCreate,
    db: AsyncIOMotorDatabase = Depends(get_db),
) -> dict:
    collection = PROFILE_COLLECTIONS[payload.role]
    email = str(payload.email).lower().strip()
    username = payload.username.strip()

    existing_account = await db[collection].find_one(
        {"$or": [{"email": email}, {"username": username}]}
    )
    if existing_account is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email or username already exists",
        )

    existing_signup = await db.signups.find_one(
        {"$or": [{"email": email}, {"username": username}]}
    )
    if existing_signup is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A signup request with this email or username is already pending",
        )

    doc = {
        "role": payload.role,
        "status": "pending",
        "email": email,
        "username": username,
        "password_hash": hash_password(payload.password),
        "profile": payload.profile.model_dump(),
        "created_at": datetime.now(timezone.utc),
    }
    try:
        result = await db.signups.insert_one(doc)
    except DuplicateKeyError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A signup request with this email or username is already pending",
        ) from None

    doc["_id"] = result.inserted_id
    return serialize_signup(doc)


@router.get("", response_model=list[SignupOut])
async def list_signups(
    _: dict = Depends(require_roles("admin")),
    db: AsyncIOMotorDatabase = Depends(get_db),
) -> list[dict]:
    cursor = db.signups.find({"status": "pending"}).sort("created_at", 1)
    return [serialize_signup(doc) async for doc in cursor]


@router.post("/{signup_id}/approve", response_model=SignupApprovedOut)
async def approve_signup(
    signup_id: str,
    _: dict = Depends(require_roles("admin")),
    db: AsyncIOMotorDatabase = Depends(get_db),
) -> dict:
    signup = await _get_pending_signup(db, signup_id)
    role = signup["role"]
    collection = PROFILE_COLLECTIONS[role]
    profile = signup["profile"]

    await ensure_unique_credentials(db, collection, signup["email"], signup["username"])

    now = datetime.now(timezone.utc)
    if role == "doctor":
        doc = {
            "name": profile["name"].strip(),
            "designation": profile["designation"].strip(),

            "specialization": profile["specialization"].strip(),
            "on_time": profile["on_time"].strip(),
            "off_time": profile["off_time"].strip(),
            "email": signup["email"],
            "username": signup["username"],
            "password_hash": signup["password_hash"],
            "created_at": now,
        }
    elif role == "coordinator":
        doc = {
            "first_name": profile["first_name"].strip(),
            "last_name": profile["last_name"].strip(),
            "email": signup["email"],
            "username": signup["username"],
            "password_hash": signup["password_hash"],
            "created_at": now,
        }
    else:
        doc = {
            "patient_name": profile["patient_name"].strip(),
            "category": profile["category"].strip(),
            "age": profile["age"],
            "gender": profile["gender"],
            "room": profile["room"],
            "email": signup["email"],
            "username": signup["username"],
            "password_hash": signup["password_hash"],
            "created_at": now,
        }

    try:
        result = await db[collection].insert_one(doc)
    except DuplicateKeyError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email or username already exists",
        ) from None

    await db.signups.delete_one({"_id": signup["_id"]})
    return {"status": "approved", "role": role, "id": str(result.inserted_id)}


@router.post("/{signup_id}/reject", status_code=status.HTTP_204_NO_CONTENT)
async def reject_signup(
    signup_id: str,
    _: dict = Depends(require_roles("admin")),
    db: AsyncIOMotorDatabase = Depends(get_db),
) -> None:
    signup = await _get_pending_signup(db, signup_id)
    await db.signups.delete_one({"_id": signup["_id"]})
