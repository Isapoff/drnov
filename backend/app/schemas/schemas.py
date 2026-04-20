from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import date, datetime
from enum import Enum


class RoleEnum(str, Enum):
    admin = "admin"
    doctor = "doctor"


class AppointmentStatus(str, Enum):
    scheduled = "scheduled"
    in_progress = "in_progress"
    completed = "completed"
    cancelled = "cancelled"


# ─── Auth ──────────────────────────────────────────────────────────
class LoginRequest(BaseModel):
    email: str
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str
    user: "UserOut"


# ─── Branch ────────────────────────────────────────────────────────
class BranchOut(BaseModel):
    id: str
    name: str
    short_name: str
    address: str
    phone: Optional[str]
    hours: Optional[str]
    color: str

    class Config:
        from_attributes = True


# ─── User ──────────────────────────────────────────────────────────
class UserOut(BaseModel):
    id: int
    full_name: str
    email: str
    role: RoleEnum
    branch_id: str
    specialization: Optional[str]
    experience_years: Optional[int]
    branch: Optional[BranchOut]

    class Config:
        from_attributes = True


class UserCreate(BaseModel):
    full_name: str
    email: EmailStr
    password: str
    role: RoleEnum
    branch_id: str
    specialization: Optional[str] = None
    experience_years: Optional[int] = 0


# ─── Patient ───────────────────────────────────────────────────────
class PatientCreate(BaseModel):
    full_name: str
    birth_date: Optional[date] = None
    gender: Optional[str] = None
    phone: str
    email: Optional[str] = None
    address: Optional[str] = None
    allergies: Optional[str] = "—"
    chronic_conditions: Optional[str] = "—"
    registered_by_branch_id: Optional[str] = None


class PatientUpdate(BaseModel):
    phone: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None
    allergies: Optional[str] = None
    chronic_conditions: Optional[str] = None
    blood_pressure: Optional[str] = None
    pulse: Optional[int] = None
    temperature: Optional[float] = None
    weight: Optional[float] = None


class PatientOut(BaseModel):
    id: int
    full_name: str
    birth_date: Optional[date]
    gender: Optional[str]
    phone: str
    email: Optional[str]
    allergies: Optional[str]
    chronic_conditions: Optional[str]
    blood_pressure: Optional[str]
    pulse: Optional[int]
    temperature: Optional[float]
    weight: Optional[float]
    registered_at: Optional[datetime]
    registered_branch: Optional[BranchOut]

    class Config:
        from_attributes = True


# ─── Analysis ──────────────────────────────────────────────────────
class AnalysisCreate(BaseModel):
    name: str
    value: str
    norm: Optional[str] = "—"


class AnalysisOut(BaseModel):
    id: int
    name: str
    value: str
    norm: Optional[str]

    class Config:
        from_attributes = True


# ─── Medical Record ────────────────────────────────────────────────
class MedicalRecordCreate(BaseModel):
    patient_id: int
    branch_id: str
    appointment_id: Optional[int] = None
    visit_date: date
    title: str
    diagnosis: str
    treatment: str
    notes: Optional[str] = None
    blood_pressure: Optional[str] = None
    pulse: Optional[int] = None
    temperature: Optional[float] = None
    weight: Optional[float] = None
    is_cross_branch: Optional[bool] = False
    booked_from_branch_id: Optional[str] = None
    analyses: Optional[List[AnalysisCreate]] = []
    tags: Optional[List[str]] = []


class MedicalRecordUpdate(BaseModel):
    title: Optional[str] = None
    diagnosis: Optional[str] = None
    treatment: Optional[str] = None
    notes: Optional[str] = None
    blood_pressure: Optional[str] = None
    pulse: Optional[int] = None
    temperature: Optional[float] = None
    weight: Optional[float] = None
    analyses: Optional[List[AnalysisCreate]] = None
    tags: Optional[List[str]] = None


class MedicalRecordOut(BaseModel):
    id: int
    patient_id: int
    visit_date: date
    title: str
    diagnosis: str
    treatment: str
    notes: Optional[str]
    blood_pressure: Optional[str]
    pulse: Optional[int]
    temperature: Optional[float]
    weight: Optional[float]
    is_cross_branch: bool
    created_at: Optional[datetime]
    updated_at: Optional[datetime]
    doctor: Optional[UserOut]
    branch: Optional[BranchOut]
    booked_from_branch: Optional[BranchOut]
    analyses: List[AnalysisOut] = []
    tags: List[str] = []

    class Config:
        from_attributes = True


# ─── Appointment ───────────────────────────────────────────────────
class AppointmentCreate(BaseModel):
    patient_id: Optional[int] = None
    patient_name: Optional[str] = None      # if new patient
    patient_phone: Optional[str] = None
    patient_gender: Optional[str] = None
    patient_birth_date: Optional[date] = None
    patient_allergies: Optional[str] = None
    doctor_id: int
    branch_id: str
    appointment_date: date
    appointment_time: str
    reason: Optional[str] = None
    is_cross_branch: Optional[bool] = False
    booked_from_branch_id: Optional[str] = None


class AppointmentUpdate(BaseModel):
    status: Optional[AppointmentStatus] = None
    reason: Optional[str] = None


class AppointmentOut(BaseModel):
    id: int
    appointment_date: date
    appointment_time: str
    reason: Optional[str]
    status: AppointmentStatus
    is_cross_branch: bool
    created_at: Optional[datetime]
    patient: Optional[PatientOut]
    doctor: Optional[UserOut]
    branch: Optional[BranchOut]
    booked_from_branch: Optional[BranchOut]
    booked_by: Optional[UserOut]

    class Config:
        from_attributes = True


# ─── Dashboard ─────────────────────────────────────────────────────
class DashboardStats(BaseModel):
    today_total: int
    total_patients: int
    cross_branch_today: int
    free_slots_today: int
    branch_loads: List[dict]
    recent_appointments: List[AppointmentOut]


Token.model_rebuild()
