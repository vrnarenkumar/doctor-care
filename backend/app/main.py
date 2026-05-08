from contextlib import asynccontextmanager
from typing import Dict, List, Union

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import appointments, auth, history, notifications, prescriptions
from app.bootstrap import ensure_runtime_schema
from app.config import get_settings
from app.database import Base, SessionLocal, engine
from app.seed import seed_demo_data


settings = get_settings()


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(bind=engine)
    session = SessionLocal()
    try:
        ensure_runtime_schema(session)
        seed_demo_data(session)
    finally:
        session.close()
    yield


app = FastAPI(title=settings.app_name, lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_origin_regex=settings.cors_origin_regex,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(appointments.router)
app.include_router(history.router)
app.include_router(notifications.router)
app.include_router(prescriptions.router)


@app.get("/")
def read_root() -> Dict[str, Union[str, List[str]]]:
    return {
        "name": settings.app_name,
        "status": "ok",
        "modules": [
            "patient history",
            "auth",
            "appointments",
            "notifications",
            "prescriptions",
        ],
    }
