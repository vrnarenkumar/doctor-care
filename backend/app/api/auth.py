from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app import models, schemas
from app.database import get_db
from app.security import create_access_token, get_current_user, hash_password, require_roles, verify_password


router = APIRouter(prefix="/auth", tags=["auth"])


def _ensure_unique_email(db: Session, email: str) -> None:
    if db.query(models.User).filter(models.User.email == email).first() is not None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email is already in use")


def _login_response(user: models.User) -> schemas.LoginResponse:
    return schemas.LoginResponse(access_token=create_access_token(user), user=user)


@router.get("/doctors", response_model=List[schemas.UserSummary])
def list_doctors(db: Session = Depends(get_db)) -> List[models.User]:
    return (
        db.query(models.User)
        .filter(models.User.role == "doctor")
        .order_by(models.User.full_name.asc())
        .all()
    )


@router.get("/me", response_model=schemas.UserSummary)
def me(current_user: models.User = Depends(get_current_user)) -> models.User:
    return current_user


@router.get("/doctor/patients", response_model=List[schemas.UserSummary])
def list_doctor_patients(
    current_user: models.User = Depends(require_roles("doctor", "admin")),
    db: Session = Depends(get_db),
) -> List[models.User]:
    query = db.query(models.User).filter(models.User.role == "patient")
    if current_user.role == "doctor":
        query = query.filter(models.User.primary_doctor_id == current_user.id)
    return query.order_by(models.User.full_name.asc()).all()


@router.post("/login", response_model=schemas.LoginResponse)
def login(payload: schemas.LoginRequest, db: Session = Depends(get_db)) -> schemas.LoginResponse:
    user = (
        db.query(models.User)
        .filter(models.User.email == payload.email, models.User.role == payload.role)
        .first()
    )
    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email, password, or role",
        )

    return _login_response(user)


@router.post("/signup/patient", response_model=schemas.LoginResponse, status_code=status.HTTP_201_CREATED)
def signup_patient(payload: schemas.PatientSignupRequest, db: Session = Depends(get_db)) -> schemas.LoginResponse:
    _ensure_unique_email(db, payload.email)

    doctor_id = None
    if payload.doctor_id is not None:
        doctor = db.get(models.User, payload.doctor_id)
        if doctor is None or doctor.role != "doctor":
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Doctor not found")
        doctor_id = doctor.id

    patient = models.User(
        full_name=payload.full_name,
        email=payload.email,
        password_hash=hash_password(payload.password),
        role="patient",
        primary_doctor_id=doctor_id,
    )
    db.add(patient)
    db.commit()
    db.refresh(patient)
    return _login_response(patient)


@router.post("/patient/doctor", response_model=schemas.UserSummary)
def select_patient_doctor(
    payload: schemas.PatientDoctorSelectionRequest,
    current_user: models.User = Depends(require_roles("patient", "admin")),
    db: Session = Depends(get_db),
) -> models.User:
    patient = db.get(models.User, current_user.id)
    if patient is None or patient.role != "patient":
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient not found")

    doctor = db.get(models.User, payload.doctor_id)
    if doctor is None or doctor.role != "doctor":
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Doctor not found")

    patient.primary_doctor_id = doctor.id
    db.commit()
    db.refresh(patient)
    return patient


@router.post("/signup/doctor", response_model=schemas.LoginResponse, status_code=status.HTTP_201_CREATED)
def signup_doctor(payload: schemas.DoctorSignupRequest, db: Session = Depends(get_db)) -> schemas.LoginResponse:
    _ensure_unique_email(db, payload.email)

    doctor = models.User(
        full_name=payload.full_name,
        email=payload.email,
        password_hash=hash_password(payload.password),
        role="doctor",
        specialization=payload.specialization,
    )
    db.add(doctor)
    db.commit()
    db.refresh(doctor)
    return _login_response(doctor)


@router.post("/users", response_model=schemas.UserSummary, status_code=status.HTTP_201_CREATED)
def create_user(
    payload: schemas.AdminUserCreateRequest,
    current_user: models.User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> models.User:
    del current_user
    if payload.role not in {"doctor", "patient", "admin"}:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Unsupported role")
    _ensure_unique_email(db, payload.email)

    if payload.role == "patient":
        if payload.primary_doctor_id is None:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Patient requires a doctor assignment")
        doctor = db.get(models.User, payload.primary_doctor_id)
        if doctor is None or doctor.role != "doctor":
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assigned doctor not found")

    user = models.User(
        full_name=payload.full_name,
        email=payload.email,
        password_hash=hash_password(payload.password),
        role=payload.role,
        specialization=payload.specialization if payload.role == "doctor" else None,
        primary_doctor_id=payload.primary_doctor_id if payload.role == "patient" else None,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user