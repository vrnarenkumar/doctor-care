from datetime import date, timedelta
from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, selectinload

from app import models, schemas
from app.database import get_db
from app.security import get_current_user, require_roles


router = APIRouter(prefix="/prescriptions", tags=["prescriptions"])


def _get_accessible_patient(db: Session, patient_id: int, current_user: models.User) -> models.User:
    patient = db.get(models.User, patient_id)
    if patient is None or patient.role != "patient":
        raise HTTPException(status_code=404, detail="Patient not found")
    if current_user.role == "admin":
        return patient
    if current_user.role == "patient" and current_user.id == patient_id:
        return patient
    if current_user.role == "doctor" and patient.primary_doctor_id == current_user.id:
        return patient
    raise HTTPException(status_code=403, detail="You do not have access to this patient")


def _ensure_approved_appointment(db: Session, patient_id: int, doctor_id: int) -> None:
    approved_appointment = (
        db.query(models.Appointment)
        .filter(
            models.Appointment.patient_id == patient_id,
            models.Appointment.doctor_id == doctor_id,
            models.Appointment.status == "approved",
        )
        .first()
    )
    if approved_appointment is None:
        raise HTTPException(
            status_code=400,
            detail="A prescription can only be created or edited after an approved appointment.",
        )


def _apply_prescription_payload(prescription: models.Prescription, payload: schemas.PrescriptionCreate) -> None:
    prescription.notes = payload.notes
    prescription.start_date = payload.start_date
    prescription.end_date = payload.end_date
    prescription.items.clear()

    for item_payload in payload.items:
        item = models.PrescriptionItem(
            medication_name=item_payload.medication_name,
            dosage=item_payload.dosage,
            instructions=item_payload.instructions,
            frequency_per_day=item_payload.frequency_per_day,
        )
        for rule_payload in item_payload.schedule_rules:
            item.schedule_rules.append(
                models.PrescriptionScheduleRule(
                    day_offset=rule_payload.day_offset,
                    time_slot=rule_payload.time_slot,
                    instruction=rule_payload.instruction,
                )
            )
        prescription.items.append(item)


def _notify_patient(db: Session, patient_id: int, action: str, prescription_id: int) -> None:
    db.add(
        models.Notification(
            user_id=patient_id,
            title=f"Prescription {action}",
            message=f"Your doctor has {action} your prescription. Open the dashboard to review the latest instructions.",
            notification_type="prescription_update",
            appointment_id=None,
        )
    )


@router.post("/", response_model=schemas.PrescriptionRead, status_code=status.HTTP_201_CREATED)
def create_prescription(
    payload: schemas.PrescriptionCreate,
    current_user: models.User = Depends(require_roles("doctor", "admin")),
    db: Session = Depends(get_db),
) -> models.Prescription:
    if payload.end_date < payload.start_date:
        raise HTTPException(status_code=400, detail="End date must be on or after start date")
    patient = _get_accessible_patient(db, payload.patient_id, current_user)
    if current_user.role == "doctor" and payload.doctor_id != current_user.id:
        raise HTTPException(status_code=403, detail="Doctors can only prescribe from their own account")

    _ensure_approved_appointment(db, patient.id, payload.doctor_id)

    prescription = models.Prescription(
        patient_id=payload.patient_id,
        doctor_id=payload.doctor_id,
    )
    _apply_prescription_payload(prescription, payload)

    db.add(prescription)
    db.flush()
    _notify_patient(db, patient.id, "created", prescription.id)
    db.commit()
    db.refresh(prescription)
    return prescription


@router.put("/{prescription_id}", response_model=schemas.PrescriptionRead)
def update_prescription(
    prescription_id: int,
    payload: schemas.PrescriptionCreate,
    current_user: models.User = Depends(require_roles("doctor", "admin")),
    db: Session = Depends(get_db),
) -> models.Prescription:
    if payload.end_date < payload.start_date:
        raise HTTPException(status_code=400, detail="End date must be on or after start date")

    prescription = (
        db.query(models.Prescription)
        .options(
            selectinload(models.Prescription.items).selectinload(
                models.PrescriptionItem.schedule_rules
            )
        )
        .filter(models.Prescription.id == prescription_id)
        .first()
    )
    if prescription is None:
        raise HTTPException(status_code=404, detail="Prescription not found")

    patient = _get_accessible_patient(db, prescription.patient_id, current_user)
    if current_user.role == "doctor" and prescription.doctor_id != current_user.id:
        raise HTTPException(status_code=403, detail="Doctors can only edit their own prescriptions")
    if payload.patient_id != prescription.patient_id or payload.doctor_id != prescription.doctor_id:
        raise HTTPException(status_code=400, detail="Prescription patient and doctor cannot be changed")

    _ensure_approved_appointment(db, prescription.patient_id, prescription.doctor_id)
    _apply_prescription_payload(prescription, payload)
    _notify_patient(db, patient.id, "updated", prescription.id)
    db.commit()
    db.refresh(prescription)
    return prescription


@router.get("/patient/{patient_id}", response_model=List[schemas.PrescriptionRead])
def list_patient_prescriptions(
    patient_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> List[models.Prescription]:
    _get_accessible_patient(db, patient_id, current_user)
    return (
        db.query(models.Prescription)
        .options(
            selectinload(models.Prescription.items).selectinload(
                models.PrescriptionItem.schedule_rules
            )
        )
        .filter(models.Prescription.patient_id == patient_id)
        .order_by(models.Prescription.created_at.desc())
        .all()
    )


@router.get("/patient/{patient_id}/calendar", response_model=schemas.DailyMedicationPlan)
def get_daily_medication_plan(
    patient_id: int,
    on_date: date = Query(alias="date"),
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> schemas.DailyMedicationPlan:
    _get_accessible_patient(db, patient_id, current_user)
    prescriptions = (
        db.query(models.Prescription)
        .options(
            selectinload(models.Prescription.items).selectinload(
                models.PrescriptionItem.schedule_rules
            )
        )
        .filter(models.Prescription.patient_id == patient_id)
        .all()
    )

    items: List[schemas.MedicationPlanItem] = []
    for prescription in prescriptions:
        if on_date < prescription.start_date or on_date > prescription.end_date:
            continue
        for item in prescription.items:
            for rule in item.schedule_rules:
                scheduled_date = prescription.start_date + timedelta(days=rule.day_offset)
                if scheduled_date == on_date:
                    items.append(
                        schemas.MedicationPlanItem(
                            medication_name=item.medication_name,
                            dosage=item.dosage,
                            time_slot=rule.time_slot,
                            instruction=rule.instruction,
                        )
                    )

    return schemas.DailyMedicationPlan(date=on_date, patient_id=patient_id, items=items)
