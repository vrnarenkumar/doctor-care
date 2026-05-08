from sqlalchemy import inspect, text
from sqlalchemy.orm import Session

from app.seed import sync_demo_credentials


def ensure_runtime_schema(session: Session) -> None:
    inspector = inspect(session.bind)
    column_names = {column["name"] for column in inspector.get_columns("users")}

    if "password_hash" not in column_names:
        session.execute(text("ALTER TABLE users ADD COLUMN password_hash VARCHAR(255)"))
        session.commit()

    if "primary_doctor_id" not in column_names:
        session.execute(text("ALTER TABLE users ADD COLUMN primary_doctor_id INTEGER"))
        session.commit()

    session.execute(text("CREATE INDEX IF NOT EXISTS ix_users_primary_doctor_id ON users (primary_doctor_id)"))
    session.commit()

    sync_demo_credentials(session)