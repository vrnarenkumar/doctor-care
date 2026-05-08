from datetime import date, datetime, timedelta

from sqlalchemy.orm import Session

from app import models
from app.security import hash_password


def seed_demo_data(session: Session) -> None:
    if session.query(models.User).count() > 0:
        sync_demo_credentials(session)
        return

    doctor = models.User(
        full_name="Dr. Maya Patel",
        email="doctor@example.com",
        password_hash=hash_password("doctor123"),
        role="doctor",
        specialization="Internal Medicine",
    )
    admin = models.User(
        full_name="Avery Admin",
        email="admin@example.com",
        password_hash=hash_password("admin123"),
        role="admin",
    )
    patient = models.User(
        full_name="Jordan Lee",
        email="patient@example.com",
        password_hash=hash_password("patient123"),
        role="patient",
    )
    session.add_all([doctor, admin, patient])
    session.flush()
    patient.primary_doctor_id = doctor.id

    session.add(
        models.PatientHistoryEntry(
            patient_id=patient.id,
            doctor_id=doctor.id,
            entry_type="diagnosis",
            title="Seasonal asthma review",
            details="Patient reports mild wheezing during exercise. Continue inhaler use as needed.",
            occurred_on=date.today() - timedelta(days=10),
        )
    )
    session.add(
        models.Allergy(
            patient_id=patient.id,
            allergen="Penicillin",
            reaction="Skin rash",
            severity="moderate",
        )
    )
    session.add(
        models.LabReport(
            patient_id=patient.id,
            uploaded_by_id=doctor.id,
            file_name="cbc-march-2026.pdf",
            file_url="/files/cbc-march-2026.pdf",
            notes="Routine complete blood count results.",
        )
    )

    prescription = models.Prescription(
        patient_id=patient.id,
        doctor_id=doctor.id,
        notes="Take after meals and hydrate well.",
        start_date=date.today(),
        end_date=date.today() + timedelta(days=6),
    )
    item = models.PrescriptionItem(
        medication_name="Montelukast",
        dosage="10 mg",
        instructions="Once daily in the evening.",
        frequency_per_day=1,
        schedule_rules=[
            models.PrescriptionScheduleRule(
                day_offset=0,
                time_slot="Evening",
                instruction="Take one tablet after dinner.",
            ),
            models.PrescriptionScheduleRule(
                day_offset=1,
                time_slot="Evening",
                instruction="Take one tablet after dinner.",
            ),
        ],
    )
    prescription.items.append(item)
    session.add(prescription)

    session.add(
        models.Appointment(
            patient_id=patient.id,
            doctor_id=doctor.id,
            requested_time=datetime.utcnow() + timedelta(days=2),
            reason="Follow-up for recurring cough and inhaler review.",
            status="pending",
        )
    )
    session.commit()


def sync_demo_credentials(session: Session) -> None:
    demo_passwords = {
        "doctor@example.com": {
            "password": "doctor123",
            "role": "doctor",
            "full_name": "Dr. Maya Patel",
            "specialization": "Internal Medicine",
        },
        "patient@example.com": {
            "password": "patient123",
            "role": "patient",
            "full_name": "Jordan Lee",
            "specialization": None,
        },
        "admin@example.com": {
            "password": "admin123",
            "role": "admin",
            "full_name": "Avery Admin",
            "specialization": None,
        },
    }
    users = (
        session.query(models.User)
        .filter(models.User.email.in_(list(demo_passwords.keys())))
        .all()
    )
    users_by_email = {user.email: user for user in users}
    changed = False
    for email, details in demo_passwords.items():
        if email not in users_by_email:
            user = models.User(
                full_name=details["full_name"],
                email=email,
                password_hash=hash_password(details["password"]),
                role=details["role"],
                specialization=details["specialization"],
            )
            session.add(user)
            session.flush()
            users_by_email[email] = user
            changed = True

    doctor_user = users_by_email.get("doctor@example.com")
    for email, details in demo_passwords.items():
        user = users_by_email[email]
        if not user.password_hash:
            user.password_hash = hash_password(details["password"])
            changed = True
        if user.role == "patient" and user.email == "patient@example.com" and doctor_user and user.primary_doctor_id != doctor_user.id:
            user.primary_doctor_id = doctor_user.id
            changed = True
    if changed:
        session.commit()
