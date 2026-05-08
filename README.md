# Dr Care

Dr Care is a full-stack doctor and patient platform MVP.

Built a full-stack healthcare MVP for doctor and patient workflows using React on the frontend and FastAPI on the backend.
Implemented JWT-based authentication and role-based flows for doctors, patients, and admins, including patient signup and protected API access.
Developed appointment scheduling and doctor approval features, with in-app notification records for new requests and status updates.
Created patient history and prescription modules covering notes, allergies, lab reports, appointments, and day-wise tablet schedules.
Designed relational data models with SQLAlchemy and connected the React UI to REST APIs through a shared frontend service layer.

## Current Scope

- Patient history tracking for notes, diagnoses, allergies, lab reports, appointments, and prescriptions.
- Appointment scheduling with doctor approval.
- In-app notifications for doctors when patients schedule appointments.
- Prescription entry with day-wise tablet scheduling.
- Responsive React frontend and FastAPI backend.
- JWT-based backend authentication with separate doctor and patient login flows.
- Patient self-signup and admin-created user support.

## Project Structure

- `backend/` contains the FastAPI API, database models, and core workflows.
- `frontend/` contains the React user interface.
- `PROJECT_SPEC.md` captures the approved product scope and UX bar.

## Backend Setup

1. Create a virtual environment.
2. Install dependencies from `backend/requirements.txt`.
3. Run `uvicorn app.main:app --reload` from the `backend/` directory.

Or use the backend make target:

- `make -C backend run`

The backend defaults to SQLite for local development and can be pointed at PostgreSQL through `backend/.env`.

### PostgreSQL With pgAdmin

1. Create a PostgreSQL database in pgAdmin, for example `dr_care`.
2. Copy `backend/.env.example` to `backend/.env`.
3. Set `USE_POSTGRES=true`.
4. Fill in `POSTGRES_HOST`, `POSTGRES_PORT`, `POSTGRES_DB`, `POSTGRES_USER`, and `POSTGRES_PASSWORD`.
5. Set a real `JWT_SECRET_KEY`.
6. Run `make backend` again.

If you already have a full SQLAlchemy URL, you can set `DATABASE_URL` directly instead of the individual PostgreSQL fields.

## Frontend Setup

1. Install Node.js and npm.
2. Run `npm install` inside `frontend/`.
3. Run `npm run dev` inside `frontend/`.

Or use the frontend make target:

- `make -C frontend run`

## Demo Data

The backend seeds demo accounts for local development and also backfills them into older local databases when needed.

- Doctor login: `doctor@example.com` / `doctor123`
- Patient login: `patient@example.com` / `patient123`
- Admin login: `admin@example.com` / `admin123`

Doctor and patient login pages are available in the frontend. Patient signup is available in the frontend. Doctor accounts remain admin-created.

## Auth Notes

- The frontend stores a JWT-backed session in local storage for development.
- Protected backend routes now require an `Authorization: Bearer <token>` header.
- Patients can only access their own data.
- Doctors can access data for patients assigned to them.
- Admins can create doctor or patient accounts through the backend API.

Example admin user creation request:

```bash
curl -X POST http://127.0.0.1:8000/auth/users \
	-H "Content-Type: application/json" \
	-H "Authorization: Bearer <admin-token>" \
	-d '{
		"full_name": "Dr. Nina Shah",
		"email": "nina@example.com",
		"password": "doctor123",
		"role": "doctor",
		"specialization": "Dermatology"
	}'
```


## Make Targets

- `make frontend` runs the frontend from the project root.
- `make backend` runs the backend from the project root.
- `make stop-frontend` stops the frontend dev server.
- `make stop-backend` stops the backend dev server.
- `make status` shows which processes are using the dev ports.
- `make -C backend help` shows backend targets.
- `make -C backend run` creates `.venv`, installs requirements, and runs the API.
- `make -C backend backend` is an alias for `make -C backend run`.
- `make -C backend stop` stops the backend server on port `8000`.
- `make -C frontend help` shows frontend targets.
- `make -C frontend run` installs npm packages and runs the Vite dev server.
- `make -C frontend frontend` is an alias for `make -C frontend run`.
- `make -C frontend stop` stops the frontend server on port `5173`.

