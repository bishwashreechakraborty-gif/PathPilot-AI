"""Shared Pytest fixtures for PathPilot AI backend tests."""

import os
import sys
import tempfile
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

# Point tests to isolated temporary directory before importing app modules
TEST_TMP = Path(tempfile.mkdtemp(prefix="pathpilot_test_"))
os.environ["DATABASE_URL"] = f"sqlite:///{TEST_TMP / 'test_pathpilot.db'}"
os.environ["CHROMA_PERSIST_DIR"] = str(TEST_TMP / "chroma_db")
os.environ["UPLOAD_DIR"] = str(TEST_TMP / "uploads")
os.environ["JWT_SECRET_KEY"] = "test-secret-key-at-least-32-characters-long"
os.environ["GEMINI_API_KEY"] = ""
os.environ["PATHPILOT_OFFLINE_EMBEDDINGS"] = "1"

BACKEND_DIR = Path(__file__).resolve().parents[1] / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.core.config import get_settings  # noqa: E402

get_settings.cache_clear()

from app.core.rate_limit import limiter  # noqa: E402
from app.db.base import Base  # noqa: E402
from app.db.seed import seed_database  # noqa: E402
from app.db.session import SessionLocal, engine  # noqa: E402
from app.main import create_app  # noqa: E402


@pytest.fixture(scope="session", autouse=True)
def setup_test_db():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield
    Base.metadata.drop_all(bind=engine)


@pytest.fixture()
def client():
    if hasattr(limiter, "_storage") and hasattr(limiter._storage, "reset"):
        limiter._storage.reset()
    app = create_app()
    with TestClient(app) as c:
        yield c


@pytest.fixture()
def db_session():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def register_and_login(client: TestClient, email: str, full_name: str = "Test Student") -> dict:
    res = client.post(
        "/api/auth/register",
        json={
            "email": email,
            "full_name": full_name,
            "password": "StrongPassword123!",
            "degree_program": "B.Tech CSE",
            "current_semester": 6,
        },
    )
    assert res.status_code == 201, res.text
    return res.json()
