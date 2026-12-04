from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Response, status
from motor.motor_asyncio import AsyncIOMotorDatabase
from pymongo.errors import DuplicateKeyError

from ..config import settings
from ..database import get_db
from ..dependencies import USER_COLLECTIONS, get_current_user, require_roles
from ..schemas import AdminRegister, LoginRequest, LoginResponse, UserOut
from ..security import create_access_token, hash_password, verify_password
from ..utils import normalize_user, serialize_user

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/login", response_model=LoginResponse)
async def login(
    payload: LoginRequest,
    db: AsyncIOMotorDatabase = Depends(get_db),
) -> dict:
    collection = USER_COLLECTIONS[payload.role]
    identifier = payload.identifier.strip()
    lookup = (
        {"email": identifier.lower()}
        if "@" in identifier
        else {"username": identifier}
    )
    user = await db[collection].find_one(lookup)
    if user is None:
        if payload.role in {"doctor", "patient", "coordinator"}:
            pending = await db.signups.find_one(
                {"role": payload.role, "status": "pending", **lookup}
            )
            if pending is not None:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Your account is pending administrator approval",
                )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid role, username/email or password",
        )
    if not user.get("password_hash") or not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid role, username/email or password",
        )

    token = create_access_token(str(user["_id"]), payload.role)
    return {**serialize_user(normalize_user(user, payload.role)), "token": token}


@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
async def register(
    payload: AdminRegister,
    _: dict = Depends(require_roles("admin")),
    db: AsyncIOMotorDatabase = Depends(get_db),
) -> dict:
    email = payload.email.lower().strip()
    username = payload.username.strip()

    existing = await db.admins.find_one({"$or": [{"email": email}, {"username": username}]})
    if existing is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email or username already registered")

    doc = {
        "role": "admin",
        "first_name": payload.first_name.strip(),
        "last_name": payload.last_name.strip(),
        "email": email,
        "username": username,
        "password_hash": hash_password(payload.password),
        "created_at": datetime.now(timezone.utc),
    }
    try:
        result = await db.admins.insert_one(doc)
    except DuplicateKeyError:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email or username already registered") from None

    doc["_id"] = result.inserted_id
    return serialize_user(normalize_user(doc, "admin"))


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
async def logout(response: Response) -> None:
    response.delete_cookie(key=settings.cookie_name, path="/")


@router.get("/me", response_model=UserOut)
async def me(user: dict = Depends(get_current_user)) -> dict:
    return serialize_user(user)
