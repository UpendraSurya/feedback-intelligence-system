import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import pytest
from fastapi.testclient import TestClient
import auth
from main import app

@pytest.fixture(autouse=True)
def users_file(tmp_path, monkeypatch):
    """Give the tests their own login file, so no real one is needed."""
    path = tmp_path / "users.yaml"
    hashed = auth.pwd_context.hash("example-password")
    path.write_text(f'users:\n  - username: admin\n    password_hash: "{hashed}"\n    role: admin\n')
    monkeypatch.setattr(auth, "USERS_FILE", str(path))
    auth._load_users.cache_clear()
    yield
    auth._load_users.cache_clear()

@pytest.fixture
def client():
    return TestClient(app)

@pytest.fixture
def auth_token(client):
    resp = client.post("/api/auth/login", data={"username": "admin", "password": "example-password"})
    assert resp.status_code == 200, f"Login failed: {resp.text}"
    return resp.json()["access_token"]
