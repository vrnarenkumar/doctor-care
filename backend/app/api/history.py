from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, selectinload

from app import models, schemas
from app.database import get_db
from app.security import get_current_user, require_roles


router = APIRouter(prefix="/history", tags=["history"])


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


@router.get("/patient/{patient_id}", response_model=schemas.PatientHistoryResponse)
def get_patient_history(
    patient_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> schemas.PatientHistoryResponse:
    patient = _get_accessible_patient(db, patient_id, current_user)

    entries = (
        db.query(models.PatientHistoryEntry)
        .filter(models.PatientHistoryEntry.patient_id == patient_id)
        .order_by(models.PatientHistoryEntry.occurred_on.desc())
        .all()
    )
    allergies = (
        db.query(models.Allergy)
        .filter(models.Allergy.patient_id == patient_id)
        .order_by(models.Allergy.created_at.desc())
        .all()
    )
    lab_reports = (
        db.query(models.LabReport)
        .filter(models.LabReport.patient_id == patient_id)
        .order_by(models.LabReport.uploaded_at.desc())
        .all()
    )
    appointments = (
        db.query(models.Appointment)
        .filter(models.Appointment.patient_id == patient_id)
        .order_by(models.Appointment.requested_time.desc())
        .all()
    )
    prescriptions = (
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
    return schemas.PatientHistoryResponse(
        patient=patient,
        entries=entries,
        allergies=allergies,
        lab_reports=lab_reports,
        appointments=appointments,
        prescriptions=prescriptions,
    )


@router.post("/entries", response_model=schemas.HistoryEntryRead, status_code=status.HTTP_201_CREATED)
def add_history_entry(
    payload: schemas.HistoryEntryCreate,
    current_user: models.User = Depends(require_roles("doctor", "admin")),
    db: Session = Depends(get_db),
) -> models.PatientHistoryEntry:
    _get_accessible_patient(db, payload.patient_id, current_user)
    entry_data = payload.model_dump()
    if current_user.role == "doctor":
        entry_data["doctor_id"] = current_user.id
    entry = models.PatientHistoryEntry(**entry_data)
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry


@router.post("/allergies", response_model=schemas.AllergyRead, status_code=status.HTTP_201_CREATED)
def add_allergy(
    payload: schemas.AllergyCreate,
    current_user: models.User = Depends(require_roles("doctor", "admin")),
    db: Session = Depends(get_db),
) -> models.Allergy:
    _get_accessible_patient(db, payload.patient_id, current_user)
    allergy = models.Allergy(**payload.model_dump())
    db.add(allergy)
    db.commit()
    db.refresh(allergy)
    return allergy


@router.post("/lab-reports", response_model=schemas.LabReportRead, status_code=status.HTTP_201_CREATED)
def add_lab_report(
    payload: schemas.LabReportCreate,
    current_user: models.User = Depends(require_roles("doctor", "admin")),
    db: Session = Depends(get_db),
) -> models.LabReport:
    _get_accessible_patient(db, payload.patient_id, current_user)
    report_data = payload.model_dump()
    report_data["uploaded_by_id"] = current_user.id
    report = models.LabReport(**report_data)
    db.add(report)
    db.commit()
    db.refresh(report)
    return report
