import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import pytest
from fastapi.testclient import TestClient
from main import app

@pytest.fixture
def client():
    return TestClient(app)

@pytest.fixture
def auth_token(client):
    resp = client.post("/api/auth/login", data={"username": "admin", "password": "example-password"})
    assert resp.status_code == 200, f"Login failed: {resp.text}"
    return resp.json()["access_token"]
