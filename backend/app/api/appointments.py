from datetime import datetime
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app import models, schemas
from app.database import get_db
from app.security import get_current_user, require_roles


router = APIRouter(prefix="/appointments", tags=["appointments"])


def _require_role(db: Session, user_id: int, expected_role: str) -> models.User:
    user = db.get(models.User, user_id)
    if user is None or user.role != expected_role:
        raise HTTPException(status_code=404, detail=f"{expected_role.title()} not found")
    return user


@router.post("/", response_model=schemas.AppointmentRead, status_code=status.HTTP_201_CREATED)
def create_appointment(
    payload: schemas.AppointmentCreate,
    current_user: models.User = Depends(require_roles("patient", "admin")),
    db: Session = Depends(get_db),
) -> models.Appointment:
    if current_user.role == "patient" and payload.patient_id != current_user.id:
        raise HTTPException(status_code=403, detail="Patients can only schedule for themselves")

    patient = _require_role(db, payload.patient_id, "patient")
    doctor = _require_role(db, payload.doctor_id, "doctor")
    if patient.primary_doctor_id and patient.primary_doctor_id != doctor.id:
        raise HTTPException(status_code=400, detail="Appointment must be scheduled with the assigned doctor")

    appointment = models.Appointment(
        patient_id=payload.patient_id,
        doctor_id=payload.doctor_id,
        requested_time=payload.requested_time,
        reason=payload.reason,
        status="pending",
    )
    db.add(appointment)
    db.flush()

    db.add(
        models.Notification(
            user_id=doctor.id,
            title="New appointment request",
            message="A patient requested an appointment and is waiting for review.",
            notification_type="appointment_request",
            appointment_id=appointment.id,
        )
    )
    db.commit()
    db.refresh(appointment)
    return appointment


@router.get("/doctor/{doctor_id}", response_model=list[schemas.AppointmentRead])
def list_doctor_appointments(
    doctor_id: int,
    status_filter: Optional[str] = Query(default=None, alias="status"),
    current_user: models.User = Depends(require_roles("doctor", "admin")),
    db: Session = Depends(get_db),
) -> List[models.Appointment]:
    if current_user.role == "doctor" and doctor_id != current_user.id:
        raise HTTPException(status_code=403, detail="Doctors can only view their own appointments")
    _require_role(db, doctor_id, "doctor")

    query = db.query(models.Appointment).filter(models.Appointment.doctor_id == doctor_id)
    if status_filter:
        query = query.filter(models.Appointment.status == status_filter)
    return query.order_by(models.Appointment.requested_time.asc()).all()


@router.post("/{appointment_id}/decision", response_model=schemas.AppointmentRead)
def review_appointment(
    appointment_id: int,
    payload: schemas.AppointmentDecision,
    current_user: models.User = Depends(require_roles("doctor", "admin")),
    db: Session = Depends(get_db),
) -> models.Appointment:
    if payload.status not in {"approved", "rejected"}:
        raise HTTPException(status_code=400, detail="Status must be approved or rejected")

    appointment = db.get(models.Appointment, appointment_id)
    if appointment is None:
        raise HTTPException(status_code=404, detail="Appointment not found")
    if current_user.role == "doctor" and payload.doctor_id != current_user.id:
        raise HTTPException(status_code=403, detail="Doctors can only review with their own account")
    if appointment.doctor_id != payload.doctor_id:
        raise HTTPException(status_code=403, detail="Doctor is not assigned to this appointment")

    _require_role(db, payload.doctor_id, "doctor")

    appointment.status = payload.status
    appointment.review_notes = payload.review_notes
    appointment.reviewed_at = datetime.utcnow()

    db.add(
        models.Notification(
            user_id=appointment.patient_id,
            title=f"Appointment {payload.status}",
            message="Your appointment request has been reviewed by the doctor.",
            notification_type="appointment_status",
            appointment_id=appointment.id,
        )
    )
    db.commit()
    db.refresh(appointment)
    return appointment
