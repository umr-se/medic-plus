from datetime import datetime
from typing import Annotated, Literal

from pydantic import BaseModel, EmailStr, Field

Role = Literal["admin", "doctor", "patient", "coordinator"]
SignupRole = Literal["doctor", "patient", "coordinator"]


class AdminRegister(BaseModel):
    first_name: str = Field(min_length=1, max_length=100)
    last_name: str = Field(min_length=1, max_length=100)
    email: EmailStr
    username: str = Field(min_length=3, max_length=100)
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(BaseModel):
    role: Role
    identifier: str = Field(min_length=1, max_length=254)
    password: str = Field(min_length=1, max_length=128)


class UserOut(BaseModel):
    id: str
    role: Role
    email: str
    username: str
    first_name: str
    last_name: str


class LoginResponse(UserOut):
    token: str


class DoctorOut(BaseModel):
    id: str
    name: str
    designation: str
    image_url: str | None = None
    specialization: str
    on_time: str
    off_time: str
    room: int | None = None


class PatientOut(BaseModel):
    id: str
    patient_name: str
    category: str
    age: int
    gender: Literal["Male", "Female", "Other"]
    room: int | None = None
    image_url: str | None = None


class RoomPatientCandidateOut(BaseModel):
    id: str
    patient_name: str


class RoomCandidatesOut(BaseModel):
    patients: list[RoomPatientCandidateOut]


class RoomAssignRequest(BaseModel):
    doctor_id: str = Field(min_length=1)
    patient_id: str = Field(min_length=1)
    room: int = Field(ge=0, le=10000)


class RoomAssignmentOut(BaseModel):
    room: int
    doctor: DoctorOut | None = None
    patient: PatientOut | None = None


class RoomMeOut(BaseModel):
    room: int | None = None
    doctor: DoctorOut | None = None
    patient: PatientOut | None = None


class ChatMessageCreate(BaseModel):
    content: str = Field(min_length=1, max_length=4000)


class ChatMessageOut(BaseModel):
    id: str
    sender: Literal["user", "assistant"]
    content: str
    created_at: datetime


class ChatConversationOut(BaseModel):
    user_id: str
    role: Literal["doctor", "patient", "coordinator"]
    user_name: str
    latest_message: str
    latest_at: datetime


class ServiceOut(BaseModel):
    id: str
    name: str
    type: str
    detail: str


class DoctorSignupProfile(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    designation: str = Field(min_length=1, max_length=100)
    specialization: str = Field(min_length=1, max_length=200)
    on_time: str = Field(min_length=1, max_length=20)
    off_time: str = Field(min_length=1, max_length=20)


class PatientSignupProfile(BaseModel):
    patient_name: str = Field(min_length=1, max_length=100)
    category: str = Field(min_length=1, max_length=100)
    age: int = Field(ge=0, le=150)
    gender: Literal["Male", "Female", "Other"]
    room: int = Field(ge=0, le=10000)


class CoordinatorSignupProfile(BaseModel):
    first_name: str = Field(min_length=1, max_length=100)
    last_name: str = Field(min_length=1, max_length=100)


class DoctorSignupCreate(BaseModel):
    role: Literal["doctor"] = "doctor"
    email: EmailStr
    username: str = Field(min_length=3, max_length=100)
    password: str = Field(min_length=8, max_length=128)
    profile: DoctorSignupProfile


class PatientSignupCreate(BaseModel):
    role: Literal["patient"] = "patient"
    email: EmailStr
    username: str = Field(min_length=3, max_length=100)
    password: str = Field(min_length=8, max_length=128)
    profile: PatientSignupProfile


class CoordinatorSignupCreate(BaseModel):
    role: Literal["coordinator"] = "coordinator"
    email: EmailStr
    username: str = Field(min_length=3, max_length=100)
    password: str = Field(min_length=8, max_length=128)
    profile: CoordinatorSignupProfile


SignupCreate = Annotated[
    DoctorSignupCreate | PatientSignupCreate | CoordinatorSignupCreate,
    Field(discriminator="role"),
]


class SignupOut(BaseModel):
    id: str
    role: SignupRole
    status: Literal["pending"]
    email: str
    username: str
    profile: dict
    created_at: datetime


class SignupApprovedOut(BaseModel):
    status: Literal["approved"] = "approved"
    role: SignupRole
    id: str
