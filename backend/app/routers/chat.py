import asyncio
from datetime import datetime, timezone

import httpx
from fastapi import APIRouter, Depends, HTTPException, status
from motor.motor_asyncio import AsyncIOMotorDatabase

from ..config import settings
from ..database import get_db
from ..dependencies import require_roles
from ..schemas import ChatConversationOut, ChatMessageCreate, ChatMessageOut
from ..utils import parse_object_id

router = APIRouter(prefix="/chat", tags=["chat"])


async def _role_context(user: dict, db: AsyncIOMotorDatabase) -> str:
    role = user["role"]

    if role == "patient":
        doctors = await db.doctors.find({}, {"name": 1, "specialization": 1, "on_time": 1, "off_time": 1, "room": 1}).sort("name", 1).to_list(length=None)
        lines = ["Doctors and schedules:"]
        lines.extend(
            f"- {doctor['name']} ({doctor['specialization']}): {doctor['on_time']}–{doctor['off_time']}; room {doctor.get('room') if doctor.get('room') is not None else 'not assigned'}"
            for doctor in doctors
        )
        return "\n".join(lines)

    if role == "doctor":
        doctor = await db.doctors.find_one({"_id": user["profile_id"]})
        if doctor is None:
            return "Your doctor profile could not be found."
        room = doctor.get("room")
        patients = (
            await db.patients.find({"room": room}, {"patient_name": 1, "room": 1, "category": 1}).sort("patient_name", 1).to_list(length=None)
            if room is not None
            else []
        )
        lines = [
            f"Your schedule: {doctor['on_time']}–{doctor['off_time']}.",
            f"Your room: {room if room is not None else 'not assigned'}.",
            "Patients assigned with you:",
        ]
        lines.extend(
            f"- {patient['patient_name']}: room {patient.get('room')}, category {patient['category']}"
            for patient in patients
        )
        if not patients:
            lines.append("- No patients are currently assigned to your room.")
        return "\n".join(lines)

    doctors = await db.doctors.find({"room": {"$gte": 1, "$lte": 10}}, {"room": 1, "name": 1}).to_list(length=None)
    patients = await db.patients.find({"room": {"$gte": 1, "$lte": 10}}, {"room": 1, "patient_name": 1}).to_list(length=None)
    occupants: dict[int, list[str]] = {room: [] for room in range(1, 11)}
    for doctor in doctors:
        occupants[doctor["room"]].append(f"Doctor {doctor['name']}")
    for patient in patients:
        occupants[patient["room"]].append(f"Patient {patient['patient_name']}")

    lines = ["Room status (rooms 1–10):"]
    for room, people in occupants.items():
        lines.append(f"- Room {room}: {'; '.join(people) if people else 'open'}")
    return "\n".join(lines)


async def _ask_model(role: str, context: str, question: str) -> str:
    if not settings.ai_api_key or not settings.ai_model:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="AI chat is not configured. Set AI_API_KEY and AI_MODEL in the root .env file.",
        )

    model = settings.ai_model.removeprefix("models/")
    is_gemini = "generativelanguage.googleapis.com" in settings.ai_base_url
    if is_gemini and model == "gemini-2.5-flash":
        model = "gemini-3.8-flash"

    system_prompt = f"""You are the Medic+ hospital assistant for a {role}.
Answer only from the current database context below. Do not invent records, schedules, room assignments, or availability. Be concise and helpful. You do not diagnose, prescribe, or replace a clinician; direct medical concerns to a qualified healthcare professional.

Current database context:
{context}"""
    try:
        timeout = httpx.Timeout(connect=10.0, read=90.0, write=30.0, pool=10.0)
        async with httpx.AsyncClient(timeout=timeout) as client:
            response: httpx.Response | None = None
            for attempt in range(3):
                if is_gemini:
                    gemini_base_url = settings.ai_base_url.rstrip("/").removesuffix("/openai")
                    response = await client.post(
                        f"{gemini_base_url}/models/{model}:generateContent",
                        headers={"x-goog-api-key": settings.ai_api_key},
                        json={
                            "systemInstruction": {"parts": [{"text": system_prompt}]},
                            "contents": [{"role": "user", "parts": [{"text": question}]}],
                            "generationConfig": {"temperature": 0.2, "maxOutputTokens": 512},
                        },
                    )
                else:
                    response = await client.post(
                        f"{settings.ai_base_url.rstrip('/')}/chat/completions",
                        headers={"Authorization": f"Bearer {settings.ai_api_key}"},
                        json={
                            "model": model,
                            "messages": [
                                {"role": "system", "content": system_prompt},
                                {"role": "user", "content": question},
                            ],
                            "temperature": 0.2,
                        },
                    )
                if response is None:
                    break
                if response.status_code != status.HTTP_503_SERVICE_UNAVAILABLE or attempt == 2:
                    break
                await asyncio.sleep(2 ** attempt)
            if response is None:
                raise HTTPException(
                    status_code=status.HTTP_502_BAD_GATEWAY,
                    detail="Gemini did not return a response.",
                )
            response.raise_for_status()
            payload = response.json()
    except httpx.HTTPStatusError as error:
        try:
            provider_message = _provider_error_message(error.response.json())
        except ValueError:
            provider_message = ""

        if error.response.status_code in {401, 403}:
            detail = "Gemini rejected the API key. Verify AI_API_KEY in the root .env file."
        elif error.response.status_code == 404:
            detail = (
                f"Gemini could not find model '{model}'. Verify AI_MODEL and AI_BASE_URL. "
                "Gemini model IDs may be configured with or without the models/ prefix."
            )
        elif error.response.status_code == 429:
            detail = "Gemini rate limit or quota exceeded. Check your Gemini API quota and try again later."
        elif error.response.status_code == 503:
            detail = "Gemini is temporarily unavailable after three attempts. Please try again shortly."
            if provider_message:
                detail = f"{detail} {provider_message[:500]}"
        else:
            detail = f"Gemini request failed with HTTP {error.response.status_code}."
            if provider_message:
                detail = f"{detail} {provider_message[:500]}"
        response_status = (
            status.HTTP_503_SERVICE_UNAVAILABLE
            if error.response.status_code == status.HTTP_503_SERVICE_UNAVAILABLE
            else status.HTTP_502_BAD_GATEWAY
        )
        raise HTTPException(status_code=response_status, detail=detail) from None
    except httpx.ReadTimeout:
        raise HTTPException(
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            detail="Gemini did not respond within 90 seconds. Please try again later.",
        ) from None
    except httpx.HTTPError:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Unable to reach Gemini. Check AI_BASE_URL and your network connection.",
        ) from None

    try:
        if is_gemini:
            parts = payload["candidates"][0]["content"]["parts"]
            content = "\n".join(part["text"] for part in parts if isinstance(part.get("text"), str)).strip()
        else:
            content = payload["choices"][0]["message"]["content"].strip()
    except (KeyError, IndexError, AttributeError, TypeError):
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="The AI service returned an invalid response.",
        ) from None
    if not content:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="The AI service returned an empty response.")
    return content


def _provider_error_message(payload: object) -> str:
    if isinstance(payload, dict):
        error = payload.get("error")
        if isinstance(error, dict):
            message = error.get("message")
            return message.strip() if isinstance(message, str) else ""
        if isinstance(error, list):
            messages = [
                item.get("message", "").strip()
                for item in error
                if isinstance(item, dict) and isinstance(item.get("message"), str)
            ]
            return " ".join(messages)
        message = payload.get("message")
        return message.strip() if isinstance(message, str) else ""
    if isinstance(payload, list):
        messages = [
            item.get("message", "").strip()
            for item in payload
            if isinstance(item, dict) and isinstance(item.get("message"), str)
        ]
        return " ".join(messages)
    return ""


def _serialize_message(message: dict) -> dict:
    return {
        "id": str(message["_id"]),
        "sender": message["sender"],
        "content": message["content"],
        "created_at": message["created_at"],
    }


@router.get("/messages", response_model=list[ChatMessageOut])
async def my_messages(
    user: dict = Depends(require_roles("doctor", "patient", "coordinator")),
    db: AsyncIOMotorDatabase = Depends(get_db),
) -> list[dict]:
    cursor = db.chat_messages.find({"user_id": user["_id"]}).sort("created_at", 1)
    return [_serialize_message(message) async for message in cursor]


@router.post("/messages", response_model=ChatMessageOut, status_code=status.HTTP_201_CREATED)
async def send_message(
    payload: ChatMessageCreate,
    user: dict = Depends(require_roles("doctor", "patient", "coordinator")),
    db: AsyncIOMotorDatabase = Depends(get_db),
) -> dict:
    question = payload.content.strip()
    now = datetime.now(timezone.utc)
    user_name = f"{user['first_name']} {user['last_name']}".strip()
    await db.chat_messages.insert_one(
        {
            "user_id": user["_id"],
            "role": user["role"],
            "user_name": user_name,
            "sender": "user",
            "content": question,
            "created_at": now,
        }
    )

    answer = await _ask_model(user["role"], await _role_context(user, db), question)
    assistant_message = {
        "user_id": user["_id"],
        "role": user["role"],
        "user_name": user_name,
        "sender": "assistant",
        "content": answer,
        "created_at": datetime.now(timezone.utc),
    }
    result = await db.chat_messages.insert_one(assistant_message)
    assistant_message["_id"] = result.inserted_id
    return _serialize_message(assistant_message)


@router.get("/conversations", response_model=list[ChatConversationOut])
async def list_conversations(
    _: dict = Depends(require_roles("admin")),
    db: AsyncIOMotorDatabase = Depends(get_db),
) -> list[dict]:
    cursor = db.chat_messages.find({"role": {"$in": ["doctor", "patient", "coordinator"]}}).sort("created_at", -1)
    conversations: dict[str, dict] = {}
    async for message in cursor:
        user_id = str(message["user_id"])
        if user_id not in conversations:
            conversations[user_id] = {
                "user_id": user_id,
                "role": message["role"],
                "user_name": message.get("user_name", "Unknown user"),
                "latest_message": message["content"],
                "latest_at": message["created_at"],
            }
    return list(conversations.values())


@router.get("/conversations/{user_id}", response_model=list[ChatMessageOut])
async def conversation_messages(
    user_id: str,
    _: dict = Depends(require_roles("admin")),
    db: AsyncIOMotorDatabase = Depends(get_db),
) -> list[dict]:
    user_oid = parse_object_id(user_id)
    cursor = db.chat_messages.find({"user_id": user_oid}).sort("created_at", 1)
    return [_serialize_message(message) async for message in cursor]
