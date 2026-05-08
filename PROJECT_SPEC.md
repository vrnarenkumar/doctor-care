# Dr Care MVP Specification

## Product Summary

Dr Care is a doctor and patient platform with a React frontend and a Python backend. The MVP supports patient history management, appointment scheduling with doctor approval, doctor notifications when a patient schedules, and prescription management with day-wise tablet instructions.

## Approved Scope

- Patient history includes notes, diagnoses, prescriptions, appointments, lab reports or files, and allergies.
- Appointment requests are created by patients and must be approved or rejected by doctors.
- Doctors receive in-app notifications when a patient schedules an appointment.
- Doctors can prescribe one or more medicines and define what tablets should be taken on which day.
- Patients can view their daily medication plan.
- AI is not part of the initial release scope. Any future AI features should remain assistive and require doctor oversight.

## UX Requirements

- The UI must feel seamless, modern, and responsive.
- The doctor dashboard should prioritize quick review, actionability, and information density without feeling cluttered.
- The patient dashboard should prioritize clarity, reassurance, and low cognitive load.
- Forms, timelines, tables, notifications, and medication schedules need distinct visual states for loading, empty, pending, approved, rejected, active, and completed states.
- The design system should be implemented from the start instead of being deferred to a later polish phase.

## Architecture

### Frontend

- ReactJS with a Vite-style structure.
- A shared app shell for dashboards, panels, status chips, and metrics.
- A service layer for backend communication.
- Separate patient and doctor views built from reusable components.

### Backend

- FastAPI for the API layer.
- SQLAlchemy models for relational medical data.
- Database configuration that supports PostgreSQL in production and SQLite for local development.
- Database-backed notifications for the MVP.
- JWT-based authentication for protected API access.
- Patient self-signup and admin-created doctor or patient accounts.

## Delivery Phases

1. Project foundation and design system.
2. Auth shell and role separation.
3. Patient history module.
4. Appointment scheduling and doctor approval.
5. In-app doctor notifications.
6. Prescription and day-wise tablet scheduling.
7. File handling, validation, and UX polish.
8. Verification and hardening.

## Initial Implementation Notes

- Use seeded demo doctor and patient records for local development.
- Use a seeded admin account for backend user management in development.
- Build core backend workflows first so the frontend can integrate against stable contracts.
- Keep file uploads simple in the first scaffold and expand to durable object storage later.
- Keep the project ready for later hardening around authentication, audit logs, and production compliance.
