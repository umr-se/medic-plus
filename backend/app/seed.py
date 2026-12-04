from datetime import datetime, timezone

from motor.motor_asyncio import AsyncIOMotorDatabase
from pymongo.errors import DuplicateKeyError

from .security import hash_password

DEFAULT_ADMIN = {
    "first_name": "Ahmad",
    "last_name": "Shahi",
    "email": "shahiahmad26@gmail.com",
    "username": "Shahi",
    "password": "123456789",
}

DEFAULT_DOCTORS = [
    {
        "name": "Dr. Zubia Afzal",
        "designation": "consultant gynaecologist and obstetrician",

        "specialization": "Gynaecology",
        "on_time": "08:00",
        "off_time": "12:00",
    },
    {
        "name": "Dr. Saqib Manzoor",
        "designation": "General Physician",

        "specialization": "| MBBS | | FCPS-I (Medicine) | RMP |",
        "on_time": "10:00",
        "off_time": "14:00",
    },
    {
        "name": "Dr. Naeem Akhtar",
        "designation": "Orthopaedic Surgeon",

        "specialization": "Orthopaedic Surgeon",
        "on_time": "12:00",
        "off_time": "18:00",
    },
    {
        "name": "Prof. Dr. Muntazir Mehd",
        "designation": "Psychiatrist",

        "specialization": "MBBS, FCPS (Psychiatry)",
        "on_time": "14:00",
        "off_time": "20:00",
    },
]

DEFAULT_PATIENTS = [
    {
        "patient_name": "Ahmad",
        "category": "Neurology",
        "age": 23,
        "gender": "Male",
        "room": 1,
    }
]

DEFAULT_SERVICES = [
    {"name": "Emergency Care", "type": "Emergency", "detail": "24/7 emergency medical care and triage."},
    {"name": "Cardiology", "type": "Specialty", "detail": "Heart and cardiovascular diagnostics and treatment."},
    {"name": "Orthopaedics", "type": "Specialty", "detail": "Bone, joint and musculoskeletal care."},
    {"name": "Neurology", "type": "Specialty", "detail": "Diagnosis and treatment of neurological disorders."},
    {"name": "Gynaecology", "type": "Specialty", "detail": "Women's health, maternity and obstetric care."},
]


DEFAULT_COORDINATOR = {
    "first_name": "Coordinator",
    "last_name": "One",
    "email": "coordinator@medicplus.com",
    "username": "coordinator",
    "password": "coordinator123",
}


async def _ensure_doctor_credentials(db: AsyncIOMotorDatabase, now: datetime) -> None:
    number = 1
    async for doctor in db.doctors.find({}).sort("_id", 1):
        email = doctor.get("email")
        username = doctor.get("username")
        password_hash = doctor.get("password_hash")
        if email and username and password_hash:
            if "created_at" not in doctor:
                await db.doctors.update_one({"_id": doctor["_id"]}, {"$set": {"created_at": now}})
            continue

        while True:
            candidate_username = username or f"doctor{number}"
            candidate_email = email or f"{candidate_username}@medicplus.com"
            conflict = await db.doctors.find_one(
                {
                    "_id": {"$ne": doctor["_id"]},
                    "$or": [{"email": candidate_email}, {"username": candidate_username}],
                }
            )
            if conflict is None:
                break
            number += 1
            email = None
            username = None

        await db.doctors.update_one(
            {"_id": doctor["_id"]},
            {
                "$set": {
                    "email": candidate_email,
                    "username": candidate_username,
                    "password_hash": password_hash or hash_password("doctor123"),
                    "created_at": doctor.get("created_at", now),
                }
            },
        )
        number += 1


async def _ensure_patient_credentials(db: AsyncIOMotorDatabase, now: datetime) -> None:
    number = 1
    async for patient in db.patients.find({}).sort("_id", 1):
        email = patient.get("email")
        username = patient.get("username")
        password_hash = patient.get("password_hash")
        if email and username and password_hash:
            if "created_at" not in patient:
                await db.patients.update_one({"_id": patient["_id"]}, {"$set": {"created_at": now}})
            continue

        while True:
            candidate_username = username or f"patient{number}"
            candidate_email = email or f"{candidate_username}@medicplus.com"
            conflict = await db.patients.find_one(
                {
                    "_id": {"$ne": patient["_id"]},
                    "$or": [{"email": candidate_email}, {"username": candidate_username}],
                }
            )
            if conflict is None:
                break
            number += 1
            email = None
            username = None

        await db.patients.update_one(
            {"_id": patient["_id"]},
            {
                "$set": {
                    "email": candidate_email,
                    "username": candidate_username,
                    "password_hash": password_hash or hash_password("patient123"),
                    "created_at": patient.get("created_at", now),
                }
            },
        )
        number += 1


async def seed_database(db: AsyncIOMotorDatabase) -> None:
    await db.admins.create_index("email", unique=True)
    await db.admins.create_index("username", unique=True)
    await db.doctors.create_index("email", unique=True, sparse=True)
    await db.doctors.create_index("username", unique=True, sparse=True)
    await db.patients.create_index("email", unique=True, sparse=True)
    await db.patients.create_index("username", unique=True, sparse=True)
    await db.coordinators.create_index("email", unique=True, sparse=True)
    await db.coordinators.create_index("username", unique=True, sparse=True)
    await db.signups.create_index("email", unique=True)
    await db.signups.create_index("username", unique=True)
    await db.signups.create_index([("status", 1), ("created_at", 1)])
    await db.chat_messages.create_index([("user_id", 1), ("created_at", 1)])
    await db.chat_messages.create_index([("created_at", -1)])

    now = datetime.now(timezone.utc)

    if await db.admins.count_documents({}) == 0:
        await db.admins.insert_one(
            {
                "first_name": DEFAULT_ADMIN["first_name"],
                "last_name": DEFAULT_ADMIN["last_name"],
                "email": DEFAULT_ADMIN["email"],
                "username": DEFAULT_ADMIN["username"],
                "password_hash": hash_password(DEFAULT_ADMIN["password"]),
                "created_at": now,
            }
        )

    if await db.doctors.count_documents({}) == 0:
        await db.doctors.insert_many([{**doctor, "created_at": now} for doctor in DEFAULT_DOCTORS])

    await db.doctors.update_many(
        {"image_url": {"$regex": r"^/static/images/doc\d*\.jpg$"}},
        {"$unset": {"image_url": ""}},
    )

    if await db.patients.count_documents({}) == 0:
        await db.patients.insert_many([{**patient, "created_at": now} for patient in DEFAULT_PATIENTS])

    if await db.coordinators.count_documents({}) == 0:
        await db.coordinators.insert_one(
            {
                "first_name": DEFAULT_COORDINATOR["first_name"],
                "last_name": DEFAULT_COORDINATOR["last_name"],
                "email": DEFAULT_COORDINATOR["email"],
                "username": DEFAULT_COORDINATOR["username"],
                "password_hash": hash_password(DEFAULT_COORDINATOR["password"]),
                "created_at": now,
            }
        )

    if await db.services.count_documents({}) == 0:
        await db.services.insert_many(DEFAULT_SERVICES)

    default_admin = await db.admins.find_one(
        {"$or": [{"email": DEFAULT_ADMIN["email"]}, {"username": DEFAULT_ADMIN["username"]}]}
    )
    if default_admin is None:
        try:
            await db.admins.insert_one(
                {
                    "first_name": DEFAULT_ADMIN["first_name"],
                    "last_name": DEFAULT_ADMIN["last_name"],
                    "email": DEFAULT_ADMIN["email"],
                    "username": DEFAULT_ADMIN["username"],
                    "password_hash": hash_password(DEFAULT_ADMIN["password"]),
                    "created_at": now,
                }
            )
        except DuplicateKeyError:
            pass

    await _ensure_doctor_credentials(db, now)
    await _ensure_patient_credentials(db, now)
