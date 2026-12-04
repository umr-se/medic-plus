from datetime import datetime, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from motor.motor_asyncio import AsyncIOMotorDatabase
from pydantic import EmailStr

from ..accounts import credential_fields, ensure_unique_credentials, normalize_credentials
from ..database import get_db
from ..dependencies import get_current_user, require_roles
from ..schemas import DoctorOut
from ..uploads import remove_image, save_image
from ..utils import parse_object_id, serialize_doctor

router = APIRouter(prefix="/doctors", tags=["doctors"])


async def _get_doctor(db: AsyncIOMotorDatabase, doctor_id: str) -> dict:
    doctor_oid = parse_object_id(doctor_id)
    doctor = await db.doctors.find_one({"_id": doctor_oid})
    if doctor is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Doctor not found")
    return doctor


@router.get("", response_model=list[DoctorOut])
async def list_doctors(
    _: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db),
) -> list[dict]:
    cursor = db.doctors.find({}).sort("_id", 1)
    return [serialize_doctor(doc) async for doc in cursor]


@router.get("/me", response_model=DoctorOut)
async def my_doctor_profile(
    user: dict = Depends(require_roles("doctor")),
    db: AsyncIOMotorDatabase = Depends(get_db),
) -> dict:
    profile_id = user.get("profile_id")
    if profile_id is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Doctor profile not found")
    doctor = await db.doctors.find_one({"_id": profile_id})
    if doctor is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Doctor profile not found")
    return serialize_doctor(doctor)


@router.put("/me/image", response_model=DoctorOut)
async def update_my_doctor_image(
    image: Annotated[UploadFile, File()],
    user: dict = Depends(require_roles("doctor")),
    db: AsyncIOMotorDatabase = Depends(get_db),
) -> dict:
    profile_id = user.get("profile_id")
    if profile_id is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Doctor profile not found")

    doctor = await db.doctors.find_one({"_id": profile_id})
    if doctor is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Doctor profile not found")

    image_url = await save_image(image)
    await db.doctors.update_one({"_id": doctor["_id"]}, {"$set": {"image_url": image_url}})
    remove_image(doctor.get("image_url"))
    updated = await db.doctors.find_one({"_id": doctor["_id"]})
    return serialize_doctor(updated)


@router.delete("/me/image", response_model=DoctorOut)
async def clear_my_doctor_image(
    user: dict = Depends(require_roles("doctor")),
    db: AsyncIOMotorDatabase = Depends(get_db),
) -> dict:
    profile_id = user.get("profile_id")
    if profile_id is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Doctor profile not found")

    doctor = await db.doctors.find_one({"_id": profile_id})
    if doctor is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Doctor profile not found")

    await db.doctors.update_one({"_id": doctor["_id"]}, {"$unset": {"image_url": ""}})
    remove_image(doctor.get("image_url"))
    updated = await db.doctors.find_one({"_id": doctor["_id"]})
    return serialize_doctor(updated)


@router.get("/{doctor_id}", response_model=DoctorOut)
async def get_doctor(
    doctor_id: str,
    _: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db),
) -> dict:
    return serialize_doctor(await _get_doctor(db, doctor_id))


@router.post("", response_model=DoctorOut, status_code=status.HTTP_201_CREATED)
async def create_doctor(
    name: Annotated[str, Form(min_length=1, max_length=100)],
    designation: Annotated[str, Form(min_length=1, max_length=100)],
    specialization: Annotated[str, Form(min_length=1, max_length=200)],
    on_time: Annotated[str, Form(min_length=1, max_length=20)],
    off_time: Annotated[str, Form(min_length=1, max_length=20)],
    image: Annotated[UploadFile | None, File()] = None,
    email: Annotated[EmailStr | None, Form()] = None,
    username: Annotated[str | None, Form(max_length=100)] = None,
    password: Annotated[str | None, Form(max_length=128)] = None,
    _: dict = Depends(require_roles("admin")),
    db: AsyncIOMotorDatabase = Depends(get_db),
) -> dict:
    email_value, username_value, password_value = normalize_credentials(
        str(email) if email else None, username, password
    )
    if username_value is not None and len(username_value) < 3:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Username must be at least 3 characters")
    if password_value is not None and len(password_value) < 8:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Password must be at least 8 characters")

    if email_value and username_value:
        await ensure_unique_credentials(db, "doctors", email_value, username_value)

    image_url = await save_image(image) if image is not None and image.filename else None
    doc = {
        "name": name.strip(),
        "designation": designation.strip(),
        "specialization": specialization.strip(),
        "on_time": on_time.strip(),
        "off_time": off_time.strip(),
        "created_at": datetime.now(timezone.utc),
    }
    if image_url is not None:
        doc["image_url"] = image_url
    if email_value and username_value and password_value:
        doc.update(credential_fields(email_value, username_value, password_value))

    result = await db.doctors.insert_one(doc)
    doc["_id"] = result.inserted_id
    return serialize_doctor(doc)


@router.put("/{doctor_id}", response_model=DoctorOut)
async def update_doctor(
    doctor_id: str,
    name: Annotated[str, Form(min_length=1, max_length=100)],
    designation: Annotated[str, Form(min_length=1, max_length=100)],
    specialization: Annotated[str, Form(min_length=1, max_length=200)],
    on_time: Annotated[str, Form(min_length=1, max_length=20)],
    off_time: Annotated[str, Form(min_length=1, max_length=20)],
    image: Annotated[UploadFile | None, File()] = None,
    email: Annotated[EmailStr | None, Form()] = None,
    username: Annotated[str | None, Form(max_length=100)] = None,
    password: Annotated[str | None, Form(max_length=128)] = None,
    _: dict = Depends(require_roles("admin")),
    db: AsyncIOMotorDatabase = Depends(get_db),
) -> dict:
    doctor = await _get_doctor(db, doctor_id)
    email_value, username_value, password_value = normalize_credentials(
        str(email) if email else None, username, password
    )
    if email_value and username_value:
        await ensure_unique_credentials(
            db, "doctors", email_value, username_value, exclude_id=doctor["_id"]
        )

    image_url: str | None = None
    if image is not None and image.filename:
        image_url = await save_image(image)

    updates = {
        "name": name.strip(),
        "designation": designation.strip(),
        "specialization": specialization.strip(),
        "on_time": on_time.strip(),
        "off_time": off_time.strip(),
    }
    if image_url is not None:
        updates["image_url"] = image_url
    if email_value and username_value and password_value:
        updates.update(credential_fields(email_value, username_value, password_value))

    await db.doctors.update_one({"_id": doctor["_id"]}, {"$set": updates})
    if image_url is not None:
        remove_image(doctor.get("image_url"))

    updated = await db.doctors.find_one({"_id": doctor["_id"]})
    return serialize_doctor(updated)


@router.delete("/{doctor_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_doctor(
    doctor_id: str,
    _: dict = Depends(require_roles("admin")),
    db: AsyncIOMotorDatabase = Depends(get_db),
) -> None:
    doctor = await _get_doctor(db, doctor_id)
    await db.doctors.delete_one({"_id": doctor["_id"]})
    remove_image(doctor.get("image_url"))
