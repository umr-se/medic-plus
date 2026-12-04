from datetime import datetime, timezone
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from motor.motor_asyncio import AsyncIOMotorDatabase
from pydantic import EmailStr

from ..accounts import credential_fields, ensure_unique_credentials, normalize_credentials
from ..database import get_db
from ..dependencies import get_current_user, require_roles
from ..schemas import PatientOut
from ..uploads import remove_image, save_image
from ..utils import parse_object_id, serialize_patient

router = APIRouter(prefix="/patients", tags=["patients"])


async def _get_patient(db: AsyncIOMotorDatabase, patient_id: str) -> dict:
    patient_oid = parse_object_id(patient_id)
    patient = await db.patients.find_one({"_id": patient_oid})
    if patient is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient not found")
    return patient


def _validate_credentials(email: str | None, username: str | None, password: str | None):
    email_value, username_value, password_value = normalize_credentials(email, username, password)
    if username_value is not None and len(username_value) < 3:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Username must be at least 3 characters")
    if password_value is not None and len(password_value) < 8:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Password must be at least 8 characters")
    return email_value, username_value, password_value


@router.get("", response_model=list[PatientOut])
async def list_patients(
    _: dict = Depends(require_roles("admin")),
    db: AsyncIOMotorDatabase = Depends(get_db),
) -> list[dict]:
    cursor = db.patients.find({}).sort("_id", 1)
    return [serialize_patient(doc) async for doc in cursor]


@router.get("/me", response_model=PatientOut)
async def my_patient_record(
    user: dict = Depends(require_roles("patient")),
    db: AsyncIOMotorDatabase = Depends(get_db),
) -> dict:
    profile_id = user.get("profile_id")
    if profile_id is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient record not found")
    patient = await db.patients.find_one({"_id": profile_id})
    if patient is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient record not found")
    return serialize_patient(patient)


@router.get("/{patient_id}", response_model=PatientOut)
async def get_patient(
    patient_id: str,
    user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db),
) -> dict:
    patient = await _get_patient(db, patient_id)
    if user["role"] == "patient" and user.get("profile_id") != patient["_id"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only view your own record",
        )
    if user["role"] == "doctor":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to view patient records",
        )
    return serialize_patient(patient)


@router.post("", response_model=PatientOut, status_code=status.HTTP_201_CREATED)
async def create_patient(
    patient_name: Annotated[str, Form(min_length=1, max_length=100)],
    category: Annotated[str, Form(min_length=1, max_length=100)],
    age: Annotated[int, Form(ge=0, le=150)],
    gender: Annotated[Literal["Male", "Female", "Other"], Form()],
    room: Annotated[int, Form(ge=0, le=10000)],
    image: Annotated[UploadFile | None, File()] = None,
    email: Annotated[EmailStr | None, Form()] = None,
    username: Annotated[str | None, Form(max_length=100)] = None,
    password: Annotated[str | None, Form(max_length=128)] = None,
    _: dict = Depends(require_roles("admin")),
    db: AsyncIOMotorDatabase = Depends(get_db),
) -> dict:
    email_value, username_value, password_value = _validate_credentials(
        str(email) if email else None, username, password
    )

    image_url: str | None = None
    if image is not None and image.filename:
        image_url = await save_image(image)

    doc = {
        "patient_name": patient_name.strip(),
        "category": category.strip(),
        "age": age,
        "gender": gender,
        "room": room,
        "created_at": datetime.now(timezone.utc),
    }
    if image_url is not None:
        doc["image_url"] = image_url
    if email_value and username_value and password_value:
        await ensure_unique_credentials(db, "patients", email_value, username_value)
        doc.update(credential_fields(email_value, username_value, password_value))

    result = await db.patients.insert_one(doc)
    doc["_id"] = result.inserted_id
    return serialize_patient(doc)


@router.put("/{patient_id}", response_model=PatientOut)
async def update_patient(
    patient_id: str,
    patient_name: Annotated[str, Form(min_length=1, max_length=100)],
    category: Annotated[str, Form(min_length=1, max_length=100)],
    age: Annotated[int, Form(ge=0, le=150)],
    gender: Annotated[Literal["Male", "Female", "Other"], Form()],
    room: Annotated[int, Form(ge=0, le=10000)],
    image: Annotated[UploadFile | None, File()] = None,
    email: Annotated[EmailStr | None, Form()] = None,
    username: Annotated[str | None, Form(max_length=100)] = None,
    password: Annotated[str | None, Form(max_length=128)] = None,
    _: dict = Depends(require_roles("admin")),
    db: AsyncIOMotorDatabase = Depends(get_db),
) -> dict:
    patient = await _get_patient(db, patient_id)
    email_value, username_value, password_value = _validate_credentials(
        str(email) if email else None, username, password
    )

    image_url: str | None = None
    if image is not None and image.filename:
        image_url = await save_image(image)

    updates = {
        "patient_name": patient_name.strip(),
        "category": category.strip(),
        "age": age,
        "gender": gender,
        "room": room,
    }
    if image_url is not None:
        updates["image_url"] = image_url
    if email_value and username_value and password_value:
        await ensure_unique_credentials(
            db, "patients", email_value, username_value, exclude_id=patient["_id"]
        )
        updates.update(credential_fields(email_value, username_value, password_value))

    await db.patients.update_one({"_id": patient["_id"]}, {"$set": updates})
    if image_url is not None:
        remove_image(patient.get("image_url"))
    updated = await db.patients.find_one({"_id": patient["_id"]})
    return serialize_patient(updated)


@router.delete("/{patient_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_patient(
    patient_id: str,
    _: dict = Depends(require_roles("admin")),
    db: AsyncIOMotorDatabase = Depends(get_db),
) -> None:
    patient = await _get_patient(db, patient_id)
    await db.patients.delete_one({"_id": patient["_id"]})
    remove_image(patient.get("image_url"))
