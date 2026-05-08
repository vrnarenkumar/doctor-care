from datetime import date, datetime
from typing import Dict, List, Optional, Union

from pydantic import BaseModel, ConfigDict, Field


class UserSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    full_name: str
    email: str
    role: str
    primary_doctor_id: Optional[int] = None
    specialization: Optional[str] = None


class LoginRequest(BaseModel):
    email: str
    password: str = Field(min_length=6)
    role: str


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserSummary


class PatientSignupRequest(BaseModel):
    full_name: str
    email: str
    password: str = Field(min_length=6)
    doctor_id: Optional[int] = None


class DoctorSignupRequest(BaseModel):
    full_name: str
    email: str
    password: str = Field(min_length=6)
    specialization: str = Field(min_length=2)


class PatientDoctorSelectionRequest(BaseModel):
    doctor_id: int


class AdminUserCreateRequest(BaseModel):
    full_name: str
    email: str
    password: str = Field(min_length=6)
    role: str
    specialization: Optional[str] = None
    primary_doctor_id: Optional[int] = None


class AppointmentCreate(BaseModel):
    patient_id: int
    doctor_id: int
    requested_time: datetime
    reason: str = Field(min_length=5)


class AppointmentDecision(BaseModel):
    doctor_id: int
    status: str
    review_notes: Optional[str] = None


class AppointmentRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    patient_id: int
    doctor_id: int
    requested_time: datetime
    reason: str
    status: str
    review_notes: Optional[str] = None
    created_at: datetime
    reviewed_at: Optional[datetime] = None


class HistoryEntryCreate(BaseModel):
    patient_id: int
    doctor_id: Optional[int] = None
    entry_type: str
    title: str
    details: str
    occurred_on: date


class HistoryEntryRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    patient_id: int
    doctor_id: Optional[int] = None
    entry_type: str
    title: str
    details: str
    occurred_on: date
    created_at: datetime


class AllergyCreate(BaseModel):
    patient_id: int
    allergen: str
    reaction: str
    severity: str


class AllergyRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    patient_id: int
    allergen: str
    reaction: str
    severity: str
    created_at: datetime


class LabReportCreate(BaseModel):
    patient_id: int
    uploaded_by_id: Optional[int] = None
    file_name: str
    file_url: str
    notes: Optional[str] = None


class LabReportRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    patient_id: int
    uploaded_by_id: Optional[int] = None
    file_name: str
    file_url: str
    notes: Optional[str] = None
    uploaded_at: datetime


class NotificationRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    title: str
    message: str
    notification_type: str
    appointment_id: Optional[int] = None
    is_read: bool
    created_at: datetime


class PrescriptionScheduleRuleCreate(BaseModel):
    day_offset: int = Field(ge=0)
    time_slot: str
    instruction: str


class PrescriptionScheduleRuleRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    day_offset: int
    time_slot: str
    instruction: str


class PrescriptionItemCreate(BaseModel):
    medication_name: str
    dosage: str
    instructions: Optional[str] = None
    frequency_per_day: int = Field(ge=1, le=6)
    schedule_rules: List[PrescriptionScheduleRuleCreate]


class PrescriptionItemRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    medication_name: str
    dosage: str
    instructions: Optional[str] = None
    frequency_per_day: int
    schedule_rules: List[PrescriptionScheduleRuleRead]


class PrescriptionCreate(BaseModel):
    patient_id: int
    doctor_id: int
    notes: Optional[str] = None
    start_date: date
    end_date: date
    items: List[PrescriptionItemCreate]


class PrescriptionRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    patient_id: int
    doctor_id: int
    notes: Optional[str] = None
    start_date: date
    end_date: date
    created_at: datetime
    items: List[PrescriptionItemRead]


class MedicationPlanItem(BaseModel):
    medication_name: str
    dosage: str
    time_slot: str
    instruction: str


class DailyMedicationPlan(BaseModel):
    date: date
    patient_id: int
    items: List[MedicationPlanItem]


class PatientHistoryResponse(BaseModel):
    patient: UserSummary
    entries: List[HistoryEntryRead]
    allergies: List[AllergyRead]
    lab_reports: List[LabReportRead]
    appointments: List[AppointmentRead]
    prescriptions: List[PrescriptionRead]


JsonValue = Union[str, List[str]]
