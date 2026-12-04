from fastapi import APIRouter, Depends, HTTPException, status
from motor.motor_asyncio import AsyncIOMotorDatabase

from ..database import get_db
from ..dependencies import require_roles
from ..schemas import RoomAssignRequest, RoomAssignmentOut, RoomCandidatesOut, RoomMeOut
from ..utils import parse_object_id, serialize_doctor, serialize_patient

router = APIRouter(prefix="/rooms", tags=["rooms"])


async def _get_doctor(db: AsyncIOMotorDatabase, doctor_id: str) -> dict:
    doctor = await db.doctors.find_one({"_id": parse_object_id(doctor_id)})
    if doctor is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Doctor not found")
    return doctor


async def _get_patient(db: AsyncIOMotorDatabase, patient_id: str) -> dict:
    patient = await db.patients.find_one({"_id": parse_object_id(patient_id)})
    if patient is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient not found")
    return patient


async def _clear_room(db: AsyncIOMotorDatabase, room: int) -> None:
    await db.doctors.update_many({"room": room}, {"$set": {"room": None}})
    await db.patients.update_many({"room": room}, {"$set": {"room": None}})


@router.get("", response_model=list[RoomAssignmentOut])
async def list_rooms(
    _: dict = Depends(require_roles("admin", "coordinator")),
    db: AsyncIOMotorDatabase = Depends(get_db),
) -> list[dict]:
    doctors = await db.doctors.find({"room": {"$ne": None}}).to_list(length=None)
    patients = await db.patients.find({"room": {"$ne": None}}).to_list(length=None)

    rooms: dict[int, dict] = {}
    for doctor in doctors:
        rooms.setdefault(doctor["room"], {})["doctor"] = serialize_doctor(doctor)
    for patient in patients:
        rooms.setdefault(patient["room"], {})["patient"] = serialize_patient(patient)

    return [
        {"room": room, "doctor": data.get("doctor"), "patient": data.get("patient")}
        for room, data in sorted(rooms.items())
    ]


@router.get("/candidates", response_model=RoomCandidatesOut)
async def room_candidates(
    _: dict = Depends(require_roles("admin", "coordinator")),
    db: AsyncIOMotorDatabase = Depends(get_db),
) -> dict:
    cursor = db.patients.find({}, {"patient_name": 1}).sort("_id", 1)
    return {
        "patients": [
            {"id": str(patient["_id"]), "patient_name": patient["patient_name"]}
            async for patient in cursor
        ]
    }


@router.get("/me", response_model=RoomMeOut)
async def my_room(
    user: dict = Depends(require_roles("doctor", "patient")),
    db: AsyncIOMotorDatabase = Depends(get_db),
) -> dict:
    profile_id = user.get("profile_id")
    if profile_id is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found")

    if user["role"] == "doctor":
        doctor = await db.doctors.find_one({"_id": profile_id})
        if doctor is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Doctor profile not found")
        room = doctor.get("room")
        patient = await db.patients.find_one({"room": room}) if room is not None else None
        return {
            "room": room,
            "doctor": serialize_doctor(doctor),
            "patient": serialize_patient(patient) if patient else None,
        }

    patient = await db.patients.find_one({"_id": profile_id})
    if patient is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient record not found")
    room = patient.get("room")
    doctor = await db.doctors.find_one({"room": room}) if room is not None else None
    return {
        "room": room,
        "doctor": serialize_doctor(doctor) if doctor else None,
        "patient": serialize_patient(patient),
    }


@router.post("", response_model=RoomAssignmentOut, status_code=status.HTTP_201_CREATED)
async def assign_room(
    payload: RoomAssignRequest,
    _: dict = Depends(require_roles("admin", "coordinator")),
    db: AsyncIOMotorDatabase = Depends(get_db),
) -> dict:
    doctor = await _get_doctor(db, payload.doctor_id)
    patient = await _get_patient(db, payload.patient_id)
    room = payload.room

    if doctor.get("room") is not None:
        await _clear_room(db, doctor["room"])
    if patient.get("room") is not None:
        await _clear_room(db, patient["room"])
    await _clear_room(db, room)

    await db.doctors.update_one({"_id": doctor["_id"]}, {"$set": {"room": room}})
    await db.patients.update_one({"_id": patient["_id"]}, {"$set": {"room": room}})

    updated_doctor = await db.doctors.find_one({"_id": doctor["_id"]})
    updated_patient = await db.patients.find_one({"_id": patient["_id"]})
    return {
        "room": room,
        "doctor": serialize_doctor(updated_doctor),
        "patient": serialize_patient(updated_patient),
    }


@router.delete("/{room}", status_code=status.HTTP_204_NO_CONTENT)
async def clear_room(
    room: int,
    _: dict = Depends(require_roles("admin", "coordinator")),
    db: AsyncIOMotorDatabase = Depends(get_db),
) -> None:
    await _clear_room(db, room)
