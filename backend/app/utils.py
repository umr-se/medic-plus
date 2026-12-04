from datetime import datetime, timezone

from bson import ObjectId
from bson.errors import InvalidId
from fastapi import HTTPException, status


def parse_object_id(value: str) -> ObjectId:
    try:
        return ObjectId(value)
    except (InvalidId, TypeError):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Record not found") from None


def normalize_user(doc: dict, role: str) -> dict:
    if role == "doctor":
        first_name = doc.get("name", "")
        last_name = ""
        profile_id = doc["_id"]
    elif role == "patient":
        first_name = doc.get("patient_name", "")
        last_name = ""
        profile_id = doc["_id"]
    else:
        first_name = doc.get("first_name", "")
        last_name = doc.get("last_name", "")
        profile_id = None

    return {
        "_id": doc["_id"],
        "role": role,
        "email": doc.get("email", ""),
        "username": doc.get("username", ""),
        "first_name": first_name,
        "last_name": last_name,
        "profile_id": profile_id,
    }


def serialize_user(doc: dict) -> dict:
    return {
        "id": str(doc["_id"]),
        "role": doc["role"],
        "email": doc["email"],
        "username": doc["username"],
        "first_name": doc.get("first_name", ""),
        "last_name": doc.get("last_name", ""),
    }


def serialize_doctor(doc: dict) -> dict:
    return {
        "id": str(doc["_id"]),
        "name": doc["name"],
        "designation": doc["designation"],
        "image_url": doc.get("image_url"),
        "specialization": doc["specialization"],
        "on_time": doc["on_time"],
        "off_time": doc["off_time"],
        "room": doc.get("room"),
    }


def serialize_patient(doc: dict) -> dict:
    return {
        "id": str(doc["_id"]),
        "patient_name": doc["patient_name"],
        "category": doc["category"],
        "age": doc["age"],
        "gender": doc["gender"],
        "room": doc.get("room"),
        "image_url": doc.get("image_url"),
    }


def serialize_service(doc: dict) -> dict:
    return {
        "id": str(doc["_id"]),
        "name": doc["name"],
        "type": doc["type"],
        "detail": doc["detail"],
    }


def serialize_signup(doc: dict) -> dict:
    return {
        "id": str(doc["_id"]),
        "role": doc["role"],
        "status": doc.get("status", "pending"),
        "email": doc["email"],
        "username": doc["username"],
        "profile": doc.get("profile", {}),
        "created_at": doc.get("created_at") or datetime.now(timezone.utc),
    }
