def test_login_valid_credentials(client):
    resp = client.post("/api/auth/login", data={"username": "admin", "password": "example-password"})
    assert resp.status_code == 200
    assert "access_token" in resp.json()
    assert resp.json()["token_type"] == "bearer"

def test_login_wrong_password(client):
    resp = client.post("/api/auth/login", data={"username": "admin", "password": "wrong"})
    assert resp.status_code == 401

def test_login_unknown_user(client):
    resp = client.post("/api/auth/login", data={"username": "nobody", "password": "wrong"})
    assert resp.status_code == 401

def test_protected_route_without_token(client):
    resp = client.get("/api/overview/kpis")
    assert resp.status_code == 401

def test_protected_route_with_token(client, auth_token):
    resp = client.get("/api/overview/kpis", headers={"Authorization": f"Bearer {auth_token}"})
    assert resp.status_code == 200
