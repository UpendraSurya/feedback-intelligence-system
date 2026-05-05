# Feedback Intelligence Web Dashboard — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a full web dashboard (FastAPI + React) that reads from the existing BigQuery `feedback_ds` dataset and presents sentiment analytics across 5 pages with global filters and team login.

**Architecture:** FastAPI backend serves all `/api/*` data endpoints (querying BigQuery directly) and serves the compiled React frontend as static files from `/`. React is a Vite + TypeScript SPA with React Router, Recharts for charts, and a Linear-style dark/light theme. Auth is JWT-based with users stored in a YAML config file.

**Tech Stack:** FastAPI, google-cloud-bigquery, PyJWT, passlib[bcrypt], PyYAML, uvicorn (backend) · React 18, Vite, TypeScript, React Router v6, Recharts, Tailwind CSS (frontend)

**BigQuery project:** `awesome-aurora-488510-k4` · dataset: `feedback_ds`
**Service account:** reuse `feedback-analysis/service_account.json`

---

## File Map

```
dashboard/
├── backend/
│   ├── main.py              # FastAPI app, mounts static, includes routers
│   ├── config.py            # Settings (BQ project, JWT secret, users file path)
│   ├── auth.py              # Login endpoint, JWT create/verify, user lookup
│   ├── users.yaml           # Team credentials (bcrypt hashed passwords)
│   ├── bigquery.py          # BQ client singleton + shared query helper
│   ├── routers/
│   │   ├── overview.py      # GET /api/overview/kpis
│   │   ├── sessions.py      # GET /api/sessions
│   │   ├── instructors.py   # GET /api/instructors
│   │   ├── cohorts.py       # GET /api/cohorts
│   │   └── comments.py      # GET /api/comments
│   ├── requirements.txt
│   └── tests/
│       ├── test_auth.py
│       └── test_routers.py
└── frontend/
    ├── package.json
    ├── vite.config.ts
    ├── tailwind.config.ts
    ├── src/
    │   ├── main.tsx
    │   ├── App.tsx              # Router + auth guard
    │   ├── api/client.ts        # Axios instance with JWT header
    │   ├── context/
    │   │   ├── AuthContext.tsx  # Login state + token
    │   │   └── FilterContext.tsx # Global date/cohort/instructor filters
    │   ├── components/
    │   │   ├── Layout.tsx       # Sidebar + topbar shell
    │   │   ├── StatCard.tsx     # KPI number card
    │   │   ├── FilterBar.tsx    # Global filter strip
    │   │   ├── SentimentBar.tsx # Positive/Neutral/Negative progress bars
    │   │   └── ThemeToggle.tsx  # Dark/light toggle
    │   ├── pages/
    │   │   ├── Login.tsx
    │   │   ├── Overview.tsx
    │   │   ├── Sessions.tsx
    │   │   ├── Instructors.tsx
    │   │   ├── Cohorts.tsx
    │   │   └── Comments.tsx
    │   └── index.css            # Linear CSS variables (dark + light tokens)
```

---

## Task 1: Backend scaffold + config

**Files:**
- Create: `dashboard/backend/requirements.txt`
- Create: `dashboard/backend/config.py`
- Create: `dashboard/backend/users.yaml`

- [ ] **Step 1: Create requirements.txt**

```
fastapi==0.111.0
uvicorn[standard]==0.29.0
google-cloud-bigquery==3.20.1
PyJWT==2.8.0
passlib[bcrypt]==1.7.4
PyYAML==6.0.1
pyarrow==15.0.2
python-multipart==0.0.9
```

- [ ] **Step 2: Create config.py**

```python
import os

BQ_PROJECT = "awesome-aurora-488510-k4"
BQ_DATASET = "feedback_ds"
SERVICE_ACCOUNT_PATH = os.path.join(os.path.dirname(__file__), "../../feedback-analysis/service_account.json")
JWT_SECRET = os.environ.get("JWT_SECRET", "change-me-in-production")
JWT_ALGORITHM = "HS256"
JWT_EXPIRE_MINUTES = 480
USERS_FILE = os.path.join(os.path.dirname(__file__), "users.yaml")
```

- [ ] **Step 3: Create users.yaml with two example users**

```yaml
users:
  - username: admin
    # bcrypt hash of "example-password" — replace in production
    password_hash: "<bcrypt-hash-removed>"
    role: admin
  - username: team
    # bcrypt hash of "team123"
    password_hash: "<bcrypt-hash-removed>"
    role: viewer
```

- [ ] **Step 4: Install dependencies**

```bash
cd 'dashboard/backend'
pip install -r requirements.txt
```

Expected: All packages install without errors.

- [ ] **Step 5: Commit**

```bash
git add dashboard/backend/requirements.txt dashboard/backend/config.py dashboard/backend/users.yaml
git commit -m "feat: backend scaffold — config and user credentials"
```

---

## Task 2: BigQuery client

**Files:**
- Create: `dashboard/backend/bigquery.py`

- [ ] **Step 1: Write the failing test**

Create `dashboard/backend/tests/test_bigquery.py`:

```python
import pytest
from unittest.mock import patch, MagicMock
from bigquery import get_client, run_query

def test_get_client_returns_singleton():
    client1 = get_client()
    client2 = get_client()
    assert client1 is client2

def test_run_query_returns_dataframe():
    with patch("bigquery.get_client") as mock_client:
        mock_job = MagicMock()
        mock_job.to_dataframe.return_value = __import__("pandas").DataFrame({"count": [5]})
        mock_client.return_value.query.return_value = mock_job
        df = run_query("SELECT 5 as count")
        assert df["count"][0] == 5
```

- [ ] **Step 2: Run test to verify it fails**

```bash
cd dashboard/backend
pytest tests/test_bigquery.py -v
```

Expected: FAIL — `bigquery` module not found.

- [ ] **Step 3: Implement bigquery.py**

```python
from google.cloud import bigquery
from google.oauth2.service_account import Credentials
import pandas as pd
from config import BQ_PROJECT, SERVICE_ACCOUNT_PATH

_client = None

def get_client() -> bigquery.Client:
    global _client
    if _client is None:
        creds = Credentials.from_service_account_file(
            SERVICE_ACCOUNT_PATH,
            scopes=["https://www.googleapis.com/auth/bigquery.readonly"]
        )
        _client = bigquery.Client(project=BQ_PROJECT, credentials=creds)
    return _client

def run_query(sql: str) -> pd.DataFrame:
    client = get_client()
    job = client.query(sql)
    return job.to_dataframe()
```

- [ ] **Step 4: Run test to verify it passes**

```bash
pytest tests/test_bigquery.py -v
```

Expected: PASS (both tests green).

- [ ] **Step 5: Commit**

```bash
git add dashboard/backend/bigquery.py dashboard/backend/tests/test_bigquery.py
git commit -m "feat: BigQuery client singleton with query helper"
```

---

## Task 3: Auth system

**Files:**
- Create: `dashboard/backend/auth.py`
- Create: `dashboard/backend/tests/test_auth.py`

- [ ] **Step 1: Write the failing tests**

Create `dashboard/backend/tests/test_auth.py`:

```python
import pytest
from fastapi.testclient import TestClient

def test_login_valid_credentials(client):
    resp = client.post("/api/auth/login", data={"username": "admin", "password": "example-password"})
    assert resp.status_code == 200
    assert "access_token" in resp.json()

def test_login_wrong_password(client):
    resp = client.post("/api/auth/login", data={"username": "admin", "password": "wrong"})
    assert resp.status_code == 401

def test_protected_route_without_token(client):
    resp = client.get("/api/overview/kpis")
    assert resp.status_code == 401

def test_protected_route_with_token(client, auth_token):
    resp = client.get("/api/overview/kpis", headers={"Authorization": f"Bearer {auth_token}"})
    # 200 or 500 (BQ not available in test) — just not 401
    assert resp.status_code != 401
```

Create `dashboard/backend/tests/conftest.py`:

```python
import pytest
from fastapi.testclient import TestClient
from main import app

@pytest.fixture
def client():
    return TestClient(app)

@pytest.fixture
def auth_token(client):
    resp = client.post("/api/auth/login", data={"username": "admin", "password": "example-password"})
    return resp.json()["access_token"]
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
pytest tests/test_auth.py -v
```

Expected: FAIL — `main` module not found.

- [ ] **Step 3: Implement auth.py**

```python
import yaml
import jwt
from datetime import datetime, timedelta
from fastapi import HTTPException, Depends, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from passlib.context import CryptContext
from config import JWT_SECRET, JWT_ALGORITHM, JWT_EXPIRE_MINUTES, USERS_FILE

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")

def _load_users() -> list[dict]:
    with open(USERS_FILE) as f:
        return yaml.safe_load(f)["users"]

def verify_password(plain: str, hashed: str) -> bool:
    return pwd_context.verify(plain, hashed)

def authenticate_user(username: str, password: str) -> dict | None:
    for user in _load_users():
        if user["username"] == username and verify_password(password, user["password_hash"]):
            return user
    return None

def create_token(username: str) -> str:
    payload = {
        "sub": username,
        "exp": datetime.utcnow() + timedelta(minutes=JWT_EXPIRE_MINUTES)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def get_current_user(token: str = Depends(oauth2_scheme)) -> str:
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return payload["sub"]
    except jwt.PyJWTError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
```

- [ ] **Step 4: Create main.py (minimal, enough for auth tests)**

```python
from fastapi import FastAPI, Depends
from fastapi.security import OAuth2PasswordRequestForm
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
import os
from auth import authenticate_user, create_token, get_current_user
from fastapi import HTTPException, status
from routers import overview, sessions, instructors, cohorts, comments

app = FastAPI(title="Feedback Intelligence Dashboard")

@app.post("/api/auth/login")
def login(form: OAuth2PasswordRequestForm = Depends()):
    user = authenticate_user(form.username, form.password)
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Incorrect credentials")
    return {"access_token": create_token(user["username"]), "token_type": "bearer"}

app.include_router(overview.router, prefix="/api/overview", dependencies=[Depends(get_current_user)])
app.include_router(sessions.router, prefix="/api/sessions", dependencies=[Depends(get_current_user)])
app.include_router(instructors.router, prefix="/api/instructors", dependencies=[Depends(get_current_user)])
app.include_router(cohorts.router, prefix="/api/cohorts", dependencies=[Depends(get_current_user)])
app.include_router(comments.router, prefix="/api/comments", dependencies=[Depends(get_current_user)])

STATIC_DIR = os.path.join(os.path.dirname(__file__), "../frontend/dist")
if os.path.exists(STATIC_DIR):
    app.mount("/assets", StaticFiles(directory=f"{STATIC_DIR}/assets"), name="assets")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        return FileResponse(f"{STATIC_DIR}/index.html")
```

Create stub router files so imports don't fail during auth tests:

```bash
mkdir -p dashboard/backend/routers
touch dashboard/backend/routers/__init__.py
```

Create `dashboard/backend/routers/overview.py` (stub):
```python
from fastapi import APIRouter
router = APIRouter()

@router.get("/kpis")
def get_kpis(): return {}
```

Repeat identical stubs for `sessions.py`, `instructors.py`, `cohorts.py`, `comments.py` (same pattern, different router).

- [ ] **Step 5: Run tests to verify they pass**

```bash
pytest tests/test_auth.py -v
```

Expected: PASS all 4 tests.

- [ ] **Step 6: Commit**

```bash
git add dashboard/backend/auth.py dashboard/backend/main.py dashboard/backend/routers/ dashboard/backend/tests/
git commit -m "feat: JWT auth system with YAML user config"
```

---

## Task 4: Overview KPIs endpoint

**Files:**
- Modify: `dashboard/backend/routers/overview.py`

- [ ] **Step 1: Write the failing test**

Add to `dashboard/backend/tests/test_routers.py`:

```python
from unittest.mock import patch
import pandas as pd

def test_overview_kpis_shape(client, auth_token):
    mock_df = pd.DataFrame([{
        "total_responses": 100,
        "avg_session_rating": 4.2,
        "avg_trainer_rating": 4.5,
        "avg_content_rating": 4.1,
        "recommend_rate": 0.91,
        "positive_pct": 0.68,
        "neutral_pct": 0.22,
        "negative_pct": 0.10,
    }])
    with patch("routers.overview.run_query", return_value=mock_df):
        resp = client.get("/api/overview/kpis", headers={"Authorization": f"Bearer {auth_token}"})
    assert resp.status_code == 200
    data = resp.json()
    assert "total_responses" in data
    assert "avg_session_rating" in data
    assert "positive_pct" in data
```

- [ ] **Step 2: Run test to verify it fails**

```bash
pytest tests/test_routers.py::test_overview_kpis_shape -v
```

Expected: FAIL — endpoint returns empty dict `{}`.

- [ ] **Step 3: Implement overview router**

```python
from fastapi import APIRouter, Query
from bigquery import run_query
from config import BQ_DATASET, BQ_PROJECT
from typing import Optional

router = APIRouter()

def _where(date_from: Optional[str], date_to: Optional[str],
           cohort_id: Optional[str], instructor_id: Optional[str]) -> str:
    clauses = []
    if date_from:
        clauses.append(f"f.Timestamp >= '{date_from}'")
    if date_to:
        clauses.append(f"f.Timestamp <= '{date_to}'")
    if cohort_id:
        clauses.append(f"s.Cohort_ID = '{cohort_id}'")
    if instructor_id:
        clauses.append(f"s.Instructor_ID = '{instructor_id}'")
    return "WHERE " + " AND ".join(clauses) if clauses else ""

@router.get("/kpis")
def get_kpis(
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    cohort_id: Optional[str] = Query(None),
    instructor_id: Optional[str] = Query(None),
):
    where = _where(date_from, date_to, cohort_id, instructor_id)
    sql = f"""
    SELECT
      COUNT(*) AS total_responses,
      ROUND(AVG(f.Session_Rating), 2) AS avg_session_rating,
      ROUND(AVG(f.Trainer_Rating), 2) AS avg_trainer_rating,
      ROUND(AVG(f.Content_Rating), 2) AS avg_content_rating,
      ROUND(COUNTIF(f.Recommend = 'Yes') / COUNT(*), 4) AS recommend_rate,
      ROUND(COUNTIF(f.predicted_sentiment = 'Positive') / COUNT(*), 4) AS positive_pct,
      ROUND(COUNTIF(f.predicted_sentiment = 'Neutral') / COUNT(*), 4) AS neutral_pct,
      ROUND(COUNTIF(f.predicted_sentiment = 'Negative') / COUNT(*), 4) AS negative_pct
    FROM `{BQ_PROJECT}.{BQ_DATASET}.feedback_fact` f
    JOIN `{BQ_PROJECT}.{BQ_DATASET}.session_dim` s ON f.Session_ID = s.Session_ID
    {where}
    """
    df = run_query(sql)
    return df.iloc[0].to_dict()
```

Note: the `_where` helper will be duplicated across routers (each router has its own copy). This avoids shared-state complexity for a small app.

- [ ] **Step 4: Run test to verify it passes**

```bash
pytest tests/test_routers.py::test_overview_kpis_shape -v
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add dashboard/backend/routers/overview.py dashboard/backend/tests/test_routers.py
git commit -m "feat: overview KPIs endpoint with filter support"
```

---

## Task 5: Sessions, Instructors, Cohorts, Comments endpoints

**Files:**
- Modify: `dashboard/backend/routers/sessions.py`
- Modify: `dashboard/backend/routers/instructors.py`
- Modify: `dashboard/backend/routers/cohorts.py`
- Modify: `dashboard/backend/routers/comments.py`

- [ ] **Step 1: Implement sessions.py**

```python
from fastapi import APIRouter, Query
from bigquery import run_query
from config import BQ_DATASET, BQ_PROJECT
from typing import Optional

router = APIRouter()

def _where(date_from, date_to, cohort_id, instructor_id):
    clauses = []
    if date_from: clauses.append(f"f.Timestamp >= '{date_from}'")
    if date_to: clauses.append(f"f.Timestamp <= '{date_to}'")
    if cohort_id: clauses.append(f"s.Cohort_ID = '{cohort_id}'")
    if instructor_id: clauses.append(f"s.Instructor_ID = '{instructor_id}'")
    return "WHERE " + " AND ".join(clauses) if clauses else ""

@router.get("")
def get_sessions(
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    cohort_id: Optional[str] = Query(None),
    instructor_id: Optional[str] = Query(None),
):
    where = _where(date_from, date_to, cohort_id, instructor_id)
    sql = f"""
    SELECT
      s.Session_ID,
      s.Topic,
      s.Session_Type,
      s.Session_Date,
      s.Week_Number,
      s.Month,
      COUNT(*) AS response_count,
      ROUND(AVG(f.Session_Rating), 2) AS avg_session_rating,
      ROUND(AVG(f.Trainer_Rating), 2) AS avg_trainer_rating,
      ROUND(AVG(f.Content_Rating), 2) AS avg_content_rating,
      ROUND(COUNTIF(f.predicted_sentiment = 'Positive') / COUNT(*), 4) AS positive_pct,
      ROUND(COUNTIF(f.predicted_sentiment = 'Negative') / COUNT(*), 4) AS negative_pct
    FROM `{BQ_PROJECT}.{BQ_DATASET}.feedback_fact` f
    JOIN `{BQ_PROJECT}.{BQ_DATASET}.session_dim` s ON f.Session_ID = s.Session_ID
    {where}
    GROUP BY s.Session_ID, s.Topic, s.Session_Type, s.Session_Date, s.Week_Number, s.Month
    ORDER BY s.Session_Date
    """
    df = run_query(sql)
    df["Session_Date"] = df["Session_Date"].astype(str)
    return df.to_dict(orient="records")
```

- [ ] **Step 2: Implement instructors.py**

```python
from fastapi import APIRouter, Query
from bigquery import run_query
from config import BQ_DATASET, BQ_PROJECT
from typing import Optional

router = APIRouter()

def _where(date_from, date_to, cohort_id, instructor_id):
    clauses = []
    if date_from: clauses.append(f"f.Timestamp >= '{date_from}'")
    if date_to: clauses.append(f"f.Timestamp <= '{date_to}'")
    if cohort_id: clauses.append(f"s.Cohort_ID = '{cohort_id}'")
    if instructor_id: clauses.append(f"i.Instructor_ID = '{instructor_id}'")
    return "WHERE " + " AND ".join(clauses) if clauses else ""

@router.get("")
def get_instructors(
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    cohort_id: Optional[str] = Query(None),
    instructor_id: Optional[str] = Query(None),
):
    where = _where(date_from, date_to, cohort_id, instructor_id)
    sql = f"""
    SELECT
      i.Instructor_ID,
      i.Instructor_Name,
      i.Expertise,
      i.Instructor_Type,
      i.Experience_Years,
      COUNT(*) AS response_count,
      ROUND(AVG(f.Trainer_Rating), 2) AS avg_trainer_rating,
      ROUND(AVG(f.Session_Rating), 2) AS avg_session_rating,
      ROUND(COUNTIF(f.predicted_sentiment = 'Positive') / COUNT(*), 4) AS positive_pct,
      ROUND(COUNTIF(f.predicted_sentiment = 'Negative') / COUNT(*), 4) AS negative_pct,
      ROUND(COUNTIF(f.Recommend = 'Yes') / COUNT(*), 4) AS recommend_rate
    FROM `{BQ_PROJECT}.{BQ_DATASET}.feedback_fact` f
    JOIN `{BQ_PROJECT}.{BQ_DATASET}.session_dim` s ON f.Session_ID = s.Session_ID
    JOIN `{BQ_PROJECT}.{BQ_DATASET}.instructor_dim` i ON s.Instructor_ID = i.Instructor_ID
    {where}
    GROUP BY i.Instructor_ID, i.Instructor_Name, i.Expertise, i.Instructor_Type, i.Experience_Years
    ORDER BY avg_trainer_rating DESC
    """
    df = run_query(sql)
    return df.to_dict(orient="records")
```

- [ ] **Step 3: Implement cohorts.py**

```python
from fastapi import APIRouter, Query
from bigquery import run_query
from config import BQ_DATASET, BQ_PROJECT
from typing import Optional

router = APIRouter()

def _where(date_from, date_to, cohort_id, instructor_id):
    clauses = []
    if date_from: clauses.append(f"f.Timestamp >= '{date_from}'")
    if date_to: clauses.append(f"f.Timestamp <= '{date_to}'")
    if cohort_id: clauses.append(f"c.Cohort_ID = '{cohort_id}'")
    if instructor_id: clauses.append(f"s.Instructor_ID = '{instructor_id}'")
    return "WHERE " + " AND ".join(clauses) if clauses else ""

@router.get("")
def get_cohorts(
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    cohort_id: Optional[str] = Query(None),
    instructor_id: Optional[str] = Query(None),
):
    where = _where(date_from, date_to, cohort_id, instructor_id)
    sql = f"""
    SELECT
      c.Cohort_ID,
      c.Cohort_Name,
      c.Program,
      c.Mode,
      c.Start_Date,
      COUNT(*) AS response_count,
      ROUND(AVG(f.Session_Rating), 2) AS avg_session_rating,
      ROUND(AVG(f.Trainer_Rating), 2) AS avg_trainer_rating,
      ROUND(AVG(f.Content_Rating), 2) AS avg_content_rating,
      ROUND(COUNTIF(f.predicted_sentiment = 'Positive') / COUNT(*), 4) AS positive_pct,
      ROUND(COUNTIF(f.Recommend = 'Yes') / COUNT(*), 4) AS recommend_rate
    FROM `{BQ_PROJECT}.{BQ_DATASET}.feedback_fact` f
    JOIN `{BQ_PROJECT}.{BQ_DATASET}.session_dim` s ON f.Session_ID = s.Session_ID
    JOIN `{BQ_PROJECT}.{BQ_DATASET}.cohort_dim` c ON s.Cohort_ID = c.Cohort_ID
    {where}
    GROUP BY c.Cohort_ID, c.Cohort_Name, c.Program, c.Mode, c.Start_Date
    ORDER BY c.Start_Date DESC
    """
    df = run_query(sql)
    df["Start_Date"] = df["Start_Date"].astype(str)
    return df.to_dict(orient="records")
```

- [ ] **Step 4: Implement comments.py**

```python
from fastapi import APIRouter, Query
from bigquery import run_query
from config import BQ_DATASET, BQ_PROJECT
from typing import Optional

router = APIRouter()

@router.get("")
def get_comments(
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    cohort_id: Optional[str] = Query(None),
    instructor_id: Optional[str] = Query(None),
    sentiment: Optional[str] = Query(None),
    limit: int = Query(100, le=500),
    offset: int = Query(0),
):
    clauses = ["f.Comment IS NOT NULL", "TRIM(f.Comment) != ''"]
    if date_from: clauses.append(f"f.Timestamp >= '{date_from}'")
    if date_to: clauses.append(f"f.Timestamp <= '{date_to}'")
    if cohort_id: clauses.append(f"s.Cohort_ID = '{cohort_id}'")
    if instructor_id: clauses.append(f"s.Instructor_ID = '{instructor_id}'")
    if sentiment: clauses.append(f"f.predicted_sentiment = '{sentiment}'")
    where = "WHERE " + " AND ".join(clauses)

    sql = f"""
    SELECT
      f.Feedback_ID,
      f.Timestamp,
      f.Comment,
      f.predicted_sentiment,
      f.sentiment_score,
      f.Session_Rating,
      f.Trainer_Rating,
      i.Instructor_Name,
      s.Topic
    FROM `{BQ_PROJECT}.{BQ_DATASET}.feedback_fact` f
    JOIN `{BQ_PROJECT}.{BQ_DATASET}.session_dim` s ON f.Session_ID = s.Session_ID
    JOIN `{BQ_PROJECT}.{BQ_DATASET}.instructor_dim` i ON s.Instructor_ID = i.Instructor_ID
    {where}
    ORDER BY f.Timestamp DESC
    LIMIT {limit} OFFSET {offset}
    """
    df = run_query(sql)
    df["Timestamp"] = df["Timestamp"].astype(str)
    return df.to_dict(orient="records")
```

- [ ] **Step 5: Add filter options endpoint to overview.py**

Append to `dashboard/backend/routers/overview.py`:

```python
@router.get("/filters")
def get_filter_options():
    """Returns all cohorts and instructors for the filter dropdowns."""
    cohorts_sql = f"SELECT Cohort_ID, Cohort_Name FROM `{BQ_PROJECT}.{BQ_DATASET}.cohort_dim` ORDER BY Cohort_Name"
    instructors_sql = f"SELECT Instructor_ID, Instructor_Name FROM `{BQ_PROJECT}.{BQ_DATASET}.instructor_dim` ORDER BY Instructor_Name"
    cohorts = run_query(cohorts_sql).to_dict(orient="records")
    instructors = run_query(instructors_sql).to_dict(orient="records")
    return {"cohorts": cohorts, "instructors": instructors}
```

- [ ] **Step 6: Start backend and verify all endpoints return 200**

```bash
cd dashboard/backend
uvicorn main:app --reload --port 8000
```

Then in another terminal:
```bash
# Get token
TOKEN=$(curl -s -X POST http://localhost:8000/api/auth/login \
  -d "username=admin&password=example-password" | python3 -c "import sys,json; print(json.load(sys.stdin)['access_token'])")

# Test each endpoint
curl -s -H "Authorization: Bearer $TOKEN" http://localhost:8000/api/overview/kpis | python3 -m json.tool
curl -s -H "Authorization: Bearer $TOKEN" http://localhost:8000/api/sessions | python3 -m json.tool
curl -s -H "Authorization: Bearer $TOKEN" http://localhost:8000/api/instructors | python3 -m json.tool
curl -s -H "Authorization: Bearer $TOKEN" http://localhost:8000/api/cohorts | python3 -m json.tool
curl -s -H "Authorization: Bearer $TOKEN" http://localhost:8000/api/comments | python3 -m json.tool
```

Expected: JSON arrays/objects from each endpoint.

- [ ] **Step 7: Commit**

```bash
git add dashboard/backend/routers/
git commit -m "feat: all 5 data API endpoints — sessions, instructors, cohorts, comments, overview"
```

---

## Task 6: Frontend scaffold

**Files:**
- Create: `dashboard/frontend/package.json`
- Create: `dashboard/frontend/vite.config.ts`
- Create: `dashboard/frontend/tailwind.config.ts`
- Create: `dashboard/frontend/src/index.css`

- [ ] **Step 1: Scaffold Vite + React + TypeScript project**

```bash
cd dashboard
npm create vite@latest frontend -- --template react-ts
cd frontend
npm install
npm install react-router-dom axios recharts
npm install -D tailwindcss postcss autoprefixer @types/node
npx tailwindcss init -p
```

- [ ] **Step 2: Configure tailwind.config.ts**

```ts
import type { Config } from 'tailwindcss'

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        surface: 'var(--color-surface)',
        'surface-2': 'var(--color-surface-2)',
        border: 'var(--color-border)',
        accent: 'var(--color-accent)',
        'text-primary': 'var(--color-text-primary)',
        'text-secondary': 'var(--color-text-secondary)',
        positive: '#4CAF8B',
        negative: '#E05C5C',
        warning: '#F0A050',
      },
    },
  },
  plugins: [],
} satisfies Config
```

- [ ] **Step 3: Configure vite.config.ts**

```ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:8000',
    },
  },
  build: {
    outDir: '../backend/../frontend/dist',
  },
})
```

- [ ] **Step 4: Write Linear CSS variables in src/index.css**

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

:root {
  --color-surface: #0F0F13;
  --color-surface-2: #161622;
  --color-border: #2A2A3A;
  --color-accent: #5E6AD2;
  --color-text-primary: #E8E8F0;
  --color-text-secondary: #6B6B7E;
}

.light {
  --color-surface: #FFFFFF;
  --color-surface-2: #F5F5FA;
  --color-border: #E2E2EE;
  --color-accent: #5E6AD2;
  --color-text-primary: #111118;
  --color-text-secondary: #6B6B7E;
}

body {
  background-color: var(--color-surface);
  color: var(--color-text-primary);
  font-family: -apple-system, 'Inter', sans-serif;
}
```

- [ ] **Step 5: Verify dev server starts**

```bash
cd dashboard/frontend
npm run dev
```

Expected: Vite dev server running at `http://localhost:5173`.

- [ ] **Step 6: Commit**

```bash
git add dashboard/frontend/
git commit -m "feat: frontend scaffold — Vite + React + TypeScript + Tailwind + Linear theme vars"
```

---

## Task 7: Auth context + API client + Login page

**Files:**
- Create: `dashboard/frontend/src/context/AuthContext.tsx`
- Create: `dashboard/frontend/src/api/client.ts`
- Create: `dashboard/frontend/src/pages/Login.tsx`
- Create: `dashboard/frontend/src/App.tsx`

- [ ] **Step 1: Create AuthContext.tsx**

```tsx
import { createContext, useContext, useState, ReactNode } from 'react'

interface AuthCtx {
  token: string | null
  login: (token: string) => void
  logout: () => void
}

const AuthContext = createContext<AuthCtx | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'))

  const login = (t: string) => {
    localStorage.setItem('token', t)
    setToken(t)
  }

  const logout = () => {
    localStorage.removeItem('token')
    setToken(null)
  }

  return <AuthContext.Provider value={{ token, login, logout }}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
```

- [ ] **Step 2: Create API client**

Create `dashboard/frontend/src/api/client.ts`:

```ts
import axios from 'axios'

const api = axios.create({ baseURL: '/api' })

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export default api
```

- [ ] **Step 3: Create Login.tsx**

```tsx
import { useState, FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    try {
      const form = new URLSearchParams()
      form.append('username', username)
      form.append('password', password)
      const res = await axios.post('/api/auth/login', form)
      login(res.data.access_token)
      navigate('/')
    } catch {
      setError('Invalid username or password')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--color-surface)' }}>
      <div className="w-full max-w-sm rounded-xl p-8" style={{ background: 'var(--color-surface-2)', border: '1px solid var(--color-border)' }}>
        <div className="flex items-center gap-3 mb-8">
          <div className="w-8 h-8 rounded-lg" style={{ background: 'var(--color-accent)' }} />
          <span className="font-semibold text-lg" style={{ color: 'var(--color-text-primary)' }}>Feedback Intelligence</span>
        </div>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <input
            className="rounded-lg px-4 py-2.5 text-sm outline-none"
            style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', color: 'var(--color-text-primary)' }}
            placeholder="Username"
            value={username}
            onChange={e => setUsername(e.target.value)}
            required
          />
          <input
            type="password"
            className="rounded-lg px-4 py-2.5 text-sm outline-none"
            style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', color: 'var(--color-text-primary)' }}
            placeholder="Password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
          />
          {error && <p className="text-sm" style={{ color: '#E05C5C' }}>{error}</p>}
          <button
            type="submit"
            className="rounded-lg py-2.5 text-sm font-medium mt-2"
            style={{ background: 'var(--color-accent)', color: '#fff' }}
          >
            Sign in
          </button>
        </form>
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Create App.tsx with routing + auth guard**

```tsx
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { FilterProvider } from './context/FilterContext'
import Layout from './components/Layout'
import Login from './pages/Login'
import Overview from './pages/Overview'
import Sessions from './pages/Sessions'
import Instructors from './pages/Instructors'
import Cohorts from './pages/Cohorts'
import Comments from './pages/Comments'

function Protected({ children }: { children: React.ReactNode }) {
  const { token } = useAuth()
  return token ? <>{children}</> : <Navigate to="/login" replace />
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/*" element={
            <Protected>
              <FilterProvider>
                <Layout>
                  <Routes>
                    <Route path="/" element={<Overview />} />
                    <Route path="/sessions" element={<Sessions />} />
                    <Route path="/instructors" element={<Instructors />} />
                    <Route path="/cohorts" element={<Cohorts />} />
                    <Route path="/comments" element={<Comments />} />
                  </Routes>
                </Layout>
              </FilterProvider>
            </Protected>
          } />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
```

- [ ] **Step 5: Update src/main.tsx**

```tsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
```

- [ ] **Step 6: Verify login page renders**

```bash
cd dashboard/frontend && npm run dev
```

Open `http://localhost:5173/login` — should see the dark login form with the accent logo box.

- [ ] **Step 7: Commit**

```bash
git add dashboard/frontend/src/
git commit -m "feat: auth context, API client, login page, app routing"
```

---

## Task 8: Filter context + shared components

**Files:**
- Create: `dashboard/frontend/src/context/FilterContext.tsx`
- Create: `dashboard/frontend/src/components/StatCard.tsx`
- Create: `dashboard/frontend/src/components/SentimentBar.tsx`
- Create: `dashboard/frontend/src/components/FilterBar.tsx`
- Create: `dashboard/frontend/src/components/ThemeToggle.tsx`
- Create: `dashboard/frontend/src/components/Layout.tsx`

- [ ] **Step 1: Create FilterContext.tsx**

```tsx
import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import api from '../api/client'

interface Filters {
  dateFrom: string
  dateTo: string
  cohortId: string
  instructorId: string
}

interface Option { label: string; value: string }

interface FilterCtx {
  filters: Filters
  setFilters: (f: Partial<Filters>) => void
  cohorts: Option[]
  instructors: Option[]
}

const FilterContext = createContext<FilterCtx | null>(null)

export function FilterProvider({ children }: { children: ReactNode }) {
  const [filters, setFiltersState] = useState<Filters>({
    dateFrom: '', dateTo: '', cohortId: '', instructorId: '',
  })
  const [cohorts, setCohorts] = useState<Option[]>([])
  const [instructors, setInstructors] = useState<Option[]>([])

  useEffect(() => {
    api.get('/overview/filters').then(res => {
      setCohorts(res.data.cohorts.map((c: any) => ({ label: c.Cohort_Name, value: c.Cohort_ID })))
      setInstructors(res.data.instructors.map((i: any) => ({ label: i.Instructor_Name, value: i.Instructor_ID })))
    })
  }, [])

  const setFilters = (partial: Partial<Filters>) =>
    setFiltersState(prev => ({ ...prev, ...partial }))

  return (
    <FilterContext.Provider value={{ filters, setFilters, cohorts, instructors }}>
      {children}
    </FilterContext.Provider>
  )
}

export function useFilters() {
  const ctx = useContext(FilterContext)
  if (!ctx) throw new Error('useFilters must be used inside FilterProvider')
  return ctx
}

export function filtersToParams(filters: Filters) {
  const p: Record<string, string> = {}
  if (filters.dateFrom) p.date_from = filters.dateFrom
  if (filters.dateTo) p.date_to = filters.dateTo
  if (filters.cohortId) p.cohort_id = filters.cohortId
  if (filters.instructorId) p.instructor_id = filters.instructorId
  return p
}
```

- [ ] **Step 2: Create StatCard.tsx**

```tsx
interface StatCardProps {
  label: string
  value: string | number
  sub?: string
  subColor?: string
}

export default function StatCard({ label, value, sub, subColor = 'var(--color-text-secondary)' }: StatCardProps) {
  return (
    <div className="rounded-xl p-5 flex flex-col gap-2" style={{ background: 'var(--color-surface-2)', border: '1px solid var(--color-border)' }}>
      <span className="text-xs uppercase tracking-widest font-medium" style={{ color: 'var(--color-text-secondary)' }}>{label}</span>
      <span className="text-3xl font-bold" style={{ color: 'var(--color-text-primary)' }}>{value}</span>
      {sub && <span className="text-xs" style={{ color: subColor }}>{sub}</span>}
    </div>
  )
}
```

- [ ] **Step 3: Create SentimentBar.tsx**

```tsx
interface SentimentBarProps {
  positive: number
  neutral: number
  negative: number
}

export default function SentimentBar({ positive, neutral, negative }: SentimentBarProps) {
  const pct = (v: number) => `${Math.round(v * 100)}%`
  return (
    <div className="flex flex-col gap-3">
      {[
        { label: 'Positive', value: positive, color: '#4CAF8B' },
        { label: 'Neutral', value: neutral, color: 'var(--color-text-secondary)' },
        { label: 'Negative', value: negative, color: '#E05C5C' },
      ].map(({ label, value, color }) => (
        <div key={label}>
          <div className="flex justify-between mb-1">
            <span className="text-xs" style={{ color }}>{label}</span>
            <span className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>{pct(value)}</span>
          </div>
          <div className="h-1.5 rounded-full" style={{ background: 'var(--color-border)' }}>
            <div className="h-full rounded-full transition-all" style={{ width: pct(value), background: color }} />
          </div>
        </div>
      ))}
    </div>
  )
}
```

- [ ] **Step 4: Create ThemeToggle.tsx**

```tsx
import { useEffect, useState } from 'react'

export default function ThemeToggle() {
  const [light, setLight] = useState(() => document.documentElement.classList.contains('light'))

  useEffect(() => {
    document.documentElement.classList.toggle('light', light)
  }, [light])

  return (
    <button
      onClick={() => setLight(l => !l)}
      className="text-xs px-3 py-1.5 rounded-lg transition-colors"
      style={{ background: 'var(--color-surface-2)', border: '1px solid var(--color-border)', color: 'var(--color-text-secondary)' }}
    >
      {light ? '🌙 Dark' : '☀️ Light'}
    </button>
  )
}
```

- [ ] **Step 5: Create FilterBar.tsx**

```tsx
import { useFilters } from '../context/FilterContext'

export default function FilterBar() {
  const { filters, setFilters, cohorts, instructors } = useFilters()

  return (
    <div className="flex flex-wrap gap-3 p-4 rounded-xl mb-6" style={{ background: 'var(--color-surface-2)', border: '1px solid var(--color-border)' }}>
      <input type="date" value={filters.dateFrom} onChange={e => setFilters({ dateFrom: e.target.value })}
        className="text-xs px-3 py-1.5 rounded-lg outline-none"
        style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', color: 'var(--color-text-primary)' }} />
      <input type="date" value={filters.dateTo} onChange={e => setFilters({ dateTo: e.target.value })}
        className="text-xs px-3 py-1.5 rounded-lg outline-none"
        style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', color: 'var(--color-text-primary)' }} />
      <select value={filters.cohortId} onChange={e => setFilters({ cohortId: e.target.value })}
        className="text-xs px-3 py-1.5 rounded-lg outline-none"
        style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', color: 'var(--color-text-primary)' }}>
        <option value="">All Cohorts</option>
        {cohorts.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
      </select>
      <select value={filters.instructorId} onChange={e => setFilters({ instructorId: e.target.value })}
        className="text-xs px-3 py-1.5 rounded-lg outline-none"
        style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', color: 'var(--color-text-primary)' }}>
        <option value="">All Instructors</option>
        {instructors.map(i => <option key={i.value} value={i.value}>{i.label}</option>)}
      </select>
      <button onClick={() => setFilters({ dateFrom: '', dateTo: '', cohortId: '', instructorId: '' })}
        className="text-xs px-3 py-1.5 rounded-lg"
        style={{ color: 'var(--color-text-secondary)' }}>
        Clear
      </button>
    </div>
  )
}
```

- [ ] **Step 6: Create Layout.tsx**

```tsx
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import ThemeToggle from './ThemeToggle'
import { ReactNode } from 'react'

const NAV = [
  { to: '/', label: 'Overview', icon: '⬡' },
  { to: '/sessions', label: 'Sessions', icon: '◈' },
  { to: '/instructors', label: 'Instructors', icon: '◉' },
  { to: '/cohorts', label: 'Cohorts', icon: '◎' },
  { to: '/comments', label: 'Comments', icon: '◇' },
]

export default function Layout({ children }: { children: ReactNode }) {
  const { logout } = useAuth()
  const navigate = useNavigate()

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: 'var(--color-surface)' }}>
      {/* Sidebar */}
      <aside className="w-56 flex-shrink-0 flex flex-col py-6 px-4" style={{ background: 'var(--color-surface-2)', borderRight: '1px solid var(--color-border)' }}>
        <div className="flex items-center gap-2.5 mb-8 px-2">
          <div className="w-6 h-6 rounded-md" style={{ background: 'var(--color-accent)' }} />
          <span className="font-semibold text-sm" style={{ color: 'var(--color-text-primary)' }}>Feedback IQ</span>
        </div>
        <nav className="flex flex-col gap-1 flex-1">
          {NAV.map(({ to, label, icon }) => (
            <NavLink key={to} to={to} end={to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors ${isActive ? 'font-medium' : ''}`
              }
              style={({ isActive }) => ({
                background: isActive ? 'var(--color-surface)' : 'transparent',
                color: isActive ? 'var(--color-accent)' : 'var(--color-text-secondary)',
              })}
            >
              <span className="text-base">{icon}</span> {label}
            </NavLink>
          ))}
        </nav>
        <div className="flex flex-col gap-2 mt-auto">
          <ThemeToggle />
          <button onClick={() => { logout(); navigate('/login') }}
            className="text-xs px-3 py-1.5 rounded-lg text-left"
            style={{ color: 'var(--color-text-secondary)' }}>
            Sign out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto p-8">
        {children}
      </main>
    </div>
  )
}
```

- [ ] **Step 7: Verify layout renders after login**

Start backend (`uvicorn main:app --reload`) and frontend (`npm run dev`). Log in at `http://localhost:5173/login`. Should see sidebar with 5 nav items and a dark shell.

- [ ] **Step 8: Commit**

```bash
git add dashboard/frontend/src/
git commit -m "feat: filter context, shared components — StatCard, SentimentBar, FilterBar, Layout"
```

---

## Task 9: Overview page

**Files:**
- Modify: `dashboard/frontend/src/pages/Overview.tsx`

- [ ] **Step 1: Implement Overview.tsx**

```tsx
import { useEffect, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import api from '../api/client'
import { useFilters, filtersToParams } from '../context/FilterContext'
import StatCard from '../components/StatCard'
import SentimentBar from '../components/SentimentBar'
import FilterBar from '../components/FilterBar'

interface KPIs {
  total_responses: number
  avg_session_rating: number
  avg_trainer_rating: number
  avg_content_rating: number
  recommend_rate: number
  positive_pct: number
  neutral_pct: number
  negative_pct: number
}

export default function Overview() {
  const { filters } = useFilters()
  const [kpis, setKpis] = useState<KPIs | null>(null)
  const [sessions, setSessions] = useState<any[]>([])

  useEffect(() => {
    const params = filtersToParams(filters)
    api.get('/overview/kpis', { params }).then(r => setKpis(r.data))
    api.get('/sessions', { params }).then(r => setSessions(r.data.slice(0, 12)))
  }, [filters])

  const ratingData = sessions.map(s => ({
    name: `W${s.Week_Number}`,
    Session: s.avg_session_rating,
    Trainer: s.avg_trainer_rating,
    Content: s.avg_content_rating,
  }))

  return (
    <div>
      <h1 className="text-2xl font-bold mb-1" style={{ color: 'var(--color-text-primary)' }}>Overview</h1>
      <p className="text-sm mb-6" style={{ color: 'var(--color-text-secondary)' }}>Feedback summary across all sessions</p>
      <FilterBar />
      {kpis && (
        <>
          <div className="grid grid-cols-4 gap-4 mb-6">
            <StatCard label="Responses" value={kpis.total_responses} />
            <StatCard label="Avg Session Rating" value={kpis.avg_session_rating} sub="out of 5" />
            <StatCard label="Avg Trainer Rating" value={kpis.avg_trainer_rating} sub="out of 5" />
            <StatCard label="Recommend Rate" value={`${Math.round(kpis.recommend_rate * 100)}%`}
              sub={kpis.recommend_rate >= 0.8 ? '↑ Strong' : '↓ Needs attention'}
              subColor={kpis.recommend_rate >= 0.8 ? '#4CAF8B' : '#E05C5C'} />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div className="col-span-2 rounded-xl p-5" style={{ background: 'var(--color-surface-2)', border: '1px solid var(--color-border)' }}>
              <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--color-text-primary)' }}>Ratings by Week</h3>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={ratingData}>
                  <XAxis dataKey="name" tick={{ fill: 'var(--color-text-secondary)', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 5]} tick={{ fill: 'var(--color-text-secondary)', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ background: 'var(--color-surface-2)', border: '1px solid var(--color-border)', borderRadius: 8, color: 'var(--color-text-primary)' }} />
                  <Bar dataKey="Session" fill="#5E6AD2" radius={[3,3,0,0]} />
                  <Bar dataKey="Trainer" fill="#4CAF8B" radius={[3,3,0,0]} />
                  <Bar dataKey="Content" fill="#F0A050" radius={[3,3,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="rounded-xl p-5" style={{ background: 'var(--color-surface-2)', border: '1px solid var(--color-border)' }}>
              <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--color-text-primary)' }}>Sentiment Split</h3>
              <SentimentBar positive={kpis.positive_pct} neutral={kpis.neutral_pct} negative={kpis.negative_pct} />
            </div>
          </div>
        </>
      )}
    </div>
  )
}
```

- [ ] **Step 2: Verify Overview page loads data from BigQuery**

With both servers running, navigate to `http://localhost:5173/`. KPI cards and chart should populate.

- [ ] **Step 3: Commit**

```bash
git add dashboard/frontend/src/pages/Overview.tsx
git commit -m "feat: Overview page — KPI cards, ratings bar chart, sentiment split"
```

---

## Task 10: Sessions, Instructors, Cohorts, Comments pages

**Files:**
- Modify: `dashboard/frontend/src/pages/Sessions.tsx`
- Modify: `dashboard/frontend/src/pages/Instructors.tsx`
- Modify: `dashboard/frontend/src/pages/Cohorts.tsx`
- Modify: `dashboard/frontend/src/pages/Comments.tsx`

- [ ] **Step 1: Implement Sessions.tsx**

```tsx
import { useEffect, useState } from 'react'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import api from '../api/client'
import { useFilters, filtersToParams } from '../context/FilterContext'
import FilterBar from '../components/FilterBar'

export default function Sessions() {
  const { filters } = useFilters()
  const [data, setData] = useState<any[]>([])

  useEffect(() => {
    api.get('/sessions', { params: filtersToParams(filters) }).then(r => setData(r.data))
  }, [filters])

  return (
    <div>
      <h1 className="text-2xl font-bold mb-1" style={{ color: 'var(--color-text-primary)' }}>Sessions</h1>
      <p className="text-sm mb-6" style={{ color: 'var(--color-text-secondary)' }}>Rating trends per session</p>
      <FilterBar />
      <div className="rounded-xl p-5 mb-6" style={{ background: 'var(--color-surface-2)', border: '1px solid var(--color-border)' }}>
        <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--color-text-primary)' }}>Session Rating Trend</h3>
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={data}>
            <XAxis dataKey="Week_Number" tickFormatter={v => `W${v}`} tick={{ fill: 'var(--color-text-secondary)', fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis domain={[0, 5]} tick={{ fill: 'var(--color-text-secondary)', fontSize: 11 }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ background: 'var(--color-surface-2)', border: '1px solid var(--color-border)', borderRadius: 8, color: 'var(--color-text-primary)' }} />
            <Line type="monotone" dataKey="avg_session_rating" stroke="#5E6AD2" strokeWidth={2} dot={false} name="Session" />
            <Line type="monotone" dataKey="avg_trainer_rating" stroke="#4CAF8B" strokeWidth={2} dot={false} name="Trainer" />
            <Line type="monotone" dataKey="avg_content_rating" stroke="#F0A050" strokeWidth={2} dot={false} name="Content" />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="rounded-xl overflow-hidden" style={{ border: '1px solid var(--color-border)' }}>
        <table className="w-full text-sm">
          <thead>
            <tr style={{ background: 'var(--color-surface-2)', borderBottom: '1px solid var(--color-border)' }}>
              {['Topic','Type','Week','Session','Trainer','Content','Responses'].map(h => (
                <th key={h} className="text-left px-4 py-3 text-xs uppercase tracking-wider font-medium" style={{ color: 'var(--color-text-secondary)' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((s, i) => (
              <tr key={s.Session_ID} style={{ borderBottom: '1px solid var(--color-border)', background: i % 2 === 0 ? 'var(--color-surface)' : 'var(--color-surface-2)' }}>
                <td className="px-4 py-3" style={{ color: 'var(--color-text-primary)' }}>{s.Topic}</td>
                <td className="px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>{s.Session_Type}</td>
                <td className="px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>W{s.Week_Number}</td>
                <td className="px-4 py-3" style={{ color: 'var(--color-text-primary)', fontWeight: 600 }}>{s.avg_session_rating}</td>
                <td className="px-4 py-3" style={{ color: 'var(--color-text-primary)' }}>{s.avg_trainer_rating}</td>
                <td className="px-4 py-3" style={{ color: 'var(--color-text-primary)' }}>{s.avg_content_rating}</td>
                <td className="px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>{s.response_count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Implement Instructors.tsx**

```tsx
import { useEffect, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import api from '../api/client'
import { useFilters, filtersToParams } from '../context/FilterContext'
import FilterBar from '../components/FilterBar'

export default function Instructors() {
  const { filters } = useFilters()
  const [data, setData] = useState<any[]>([])

  useEffect(() => {
    api.get('/instructors', { params: filtersToParams(filters) }).then(r => setData(r.data))
  }, [filters])

  return (
    <div>
      <h1 className="text-2xl font-bold mb-1" style={{ color: 'var(--color-text-primary)' }}>Instructors</h1>
      <p className="text-sm mb-6" style={{ color: 'var(--color-text-secondary)' }}>Trainer performance ranked by rating</p>
      <FilterBar />
      <div className="rounded-xl p-5 mb-6" style={{ background: 'var(--color-surface-2)', border: '1px solid var(--color-border)' }}>
        <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--color-text-primary)' }}>Trainer Rating Leaderboard</h3>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={data} layout="vertical">
            <XAxis type="number" domain={[0,5]} tick={{ fill: 'var(--color-text-secondary)', fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis type="category" dataKey="Instructor_Name" width={120} tick={{ fill: 'var(--color-text-secondary)', fontSize: 11 }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ background: 'var(--color-surface-2)', border: '1px solid var(--color-border)', borderRadius: 8, color: 'var(--color-text-primary)' }} />
            <Bar dataKey="avg_trainer_rating" fill="#5E6AD2" radius={[0,3,3,0]} name="Trainer Rating" />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="rounded-xl overflow-hidden" style={{ border: '1px solid var(--color-border)' }}>
        <table className="w-full text-sm">
          <thead>
            <tr style={{ background: 'var(--color-surface-2)', borderBottom: '1px solid var(--color-border)' }}>
              {['Instructor','Type','Experience','Trainer Rating','Session Rating','Positive %','Recommend %'].map(h => (
                <th key={h} className="text-left px-4 py-3 text-xs uppercase tracking-wider font-medium" style={{ color: 'var(--color-text-secondary)' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((i, idx) => (
              <tr key={i.Instructor_ID} style={{ borderBottom: '1px solid var(--color-border)', background: idx % 2 === 0 ? 'var(--color-surface)' : 'var(--color-surface-2)' }}>
                <td className="px-4 py-3 font-medium" style={{ color: 'var(--color-text-primary)' }}>{i.Instructor_Name}</td>
                <td className="px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>{i.Instructor_Type}</td>
                <td className="px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>{i.Experience_Years}y</td>
                <td className="px-4 py-3 font-bold" style={{ color: 'var(--color-accent)' }}>{i.avg_trainer_rating}</td>
                <td className="px-4 py-3" style={{ color: 'var(--color-text-primary)' }}>{i.avg_session_rating}</td>
                <td className="px-4 py-3" style={{ color: '#4CAF8B' }}>{Math.round(i.positive_pct * 100)}%</td>
                <td className="px-4 py-3" style={{ color: 'var(--color-text-primary)' }}>{Math.round(i.recommend_rate * 100)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Implement Cohorts.tsx**

```tsx
import { useEffect, useState } from 'react'
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, Tooltip } from 'recharts'
import api from '../api/client'
import { useFilters, filtersToParams } from '../context/FilterContext'
import FilterBar from '../components/FilterBar'
import StatCard from '../components/StatCard'

export default function Cohorts() {
  const { filters } = useFilters()
  const [data, setData] = useState<any[]>([])

  useEffect(() => {
    api.get('/cohorts', { params: filtersToParams(filters) }).then(r => setData(r.data))
  }, [filters])

  const radarData = data.slice(0, 6).map(c => ({
    cohort: c.Cohort_Name,
    Session: c.avg_session_rating,
    Trainer: c.avg_trainer_rating,
    Content: c.avg_content_rating,
  }))

  return (
    <div>
      <h1 className="text-2xl font-bold mb-1" style={{ color: 'var(--color-text-primary)' }}>Cohorts</h1>
      <p className="text-sm mb-6" style={{ color: 'var(--color-text-secondary)' }}>Compare cohort performance side by side</p>
      <FilterBar />
      <div className="grid grid-cols-3 gap-4 mb-6">
        {data.slice(0, 3).map(c => (
          <StatCard key={c.Cohort_ID} label={c.Cohort_Name}
            value={c.avg_session_rating}
            sub={`${c.response_count} responses · ${c.Mode}`} />
        ))}
      </div>
      <div className="rounded-xl overflow-hidden" style={{ border: '1px solid var(--color-border)' }}>
        <table className="w-full text-sm">
          <thead>
            <tr style={{ background: 'var(--color-surface-2)', borderBottom: '1px solid var(--color-border)' }}>
              {['Cohort','Program','Mode','Session','Trainer','Content','Positive %','Recommend %','Responses'].map(h => (
                <th key={h} className="text-left px-4 py-3 text-xs uppercase tracking-wider font-medium" style={{ color: 'var(--color-text-secondary)' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((c, i) => (
              <tr key={c.Cohort_ID} style={{ borderBottom: '1px solid var(--color-border)', background: i % 2 === 0 ? 'var(--color-surface)' : 'var(--color-surface-2)' }}>
                <td className="px-4 py-3 font-medium" style={{ color: 'var(--color-text-primary)' }}>{c.Cohort_Name}</td>
                <td className="px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>{c.Program}</td>
                <td className="px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>{c.Mode}</td>
                <td className="px-4 py-3 font-bold" style={{ color: 'var(--color-accent)' }}>{c.avg_session_rating}</td>
                <td className="px-4 py-3" style={{ color: 'var(--color-text-primary)' }}>{c.avg_trainer_rating}</td>
                <td className="px-4 py-3" style={{ color: 'var(--color-text-primary)' }}>{c.avg_content_rating}</td>
                <td className="px-4 py-3" style={{ color: '#4CAF8B' }}>{Math.round(c.positive_pct * 100)}%</td>
                <td className="px-4 py-3" style={{ color: 'var(--color-text-primary)' }}>{Math.round(c.recommend_rate * 100)}%</td>
                <td className="px-4 py-3" style={{ color: 'var(--color-text-secondary)' }}>{c.response_count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Implement Comments.tsx**

```tsx
import { useEffect, useState } from 'react'
import api from '../api/client'
import { useFilters, filtersToParams } from '../context/FilterContext'
import FilterBar from '../components/FilterBar'

const SENTIMENT_COLOR: Record<string, string> = {
  Positive: '#4CAF8B',
  Neutral: 'var(--color-text-secondary)',
  Negative: '#E05C5C',
}

export default function Comments() {
  const { filters } = useFilters()
  const [data, setData] = useState<any[]>([])
  const [sentiment, setSentiment] = useState('')

  useEffect(() => {
    const params = { ...filtersToParams(filters), ...(sentiment ? { sentiment } : {}) }
    api.get('/comments', { params }).then(r => setData(r.data))
  }, [filters, sentiment])

  return (
    <div>
      <h1 className="text-2xl font-bold mb-1" style={{ color: 'var(--color-text-primary)' }}>Comments</h1>
      <p className="text-sm mb-6" style={{ color: 'var(--color-text-secondary)' }}>Browse student feedback filtered by sentiment</p>
      <FilterBar />
      <div className="flex gap-2 mb-4">
        {['', 'Positive', 'Neutral', 'Negative'].map(s => (
          <button key={s} onClick={() => setSentiment(s)}
            className="text-xs px-3 py-1.5 rounded-lg transition-colors"
            style={{
              background: sentiment === s ? 'var(--color-accent)' : 'var(--color-surface-2)',
              color: sentiment === s ? '#fff' : 'var(--color-text-secondary)',
              border: '1px solid var(--color-border)',
            }}>
            {s || 'All'}
          </button>
        ))}
      </div>
      <div className="flex flex-col gap-3">
        {data.map(c => (
          <div key={c.Feedback_ID} className="rounded-xl p-4" style={{ background: 'var(--color-surface-2)', border: '1px solid var(--color-border)' }}>
            <div className="flex items-center gap-3 mb-2">
              <span className="text-xs font-medium px-2 py-0.5 rounded-full" style={{ background: 'var(--color-surface)', color: SENTIMENT_COLOR[c.predicted_sentiment] }}>
                {c.predicted_sentiment}
              </span>
              <span className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>{c.Instructor_Name} · {c.Topic}</span>
              <span className="ml-auto text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                Session {c.Session_Rating}/5 · Trainer {c.Trainer_Rating}/5
              </span>
            </div>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--color-text-primary)' }}>{c.Comment}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
```

- [ ] **Step 5: Verify all pages load and filter correctly**

With both servers running, navigate through each page and apply filters. Data should update on each filter change.

- [ ] **Step 6: Commit**

```bash
git add dashboard/frontend/src/pages/
git commit -m "feat: all 5 dashboard pages — Sessions, Instructors, Cohorts, Comments, Overview"
```

---

## Task 11: Production build (FastAPI serves React)

**Files:**
- Modify: `dashboard/backend/main.py`
- Create: `dashboard/README.md`

- [ ] **Step 1: Build the React frontend**

```bash
cd dashboard/frontend
npm run build
```

Expected: `dashboard/frontend/dist/` folder created with `index.html` and `assets/`.

- [ ] **Step 2: Update main.py to serve the built frontend**

Replace the static file section at the bottom of `main.py`:

```python
STATIC_DIR = os.path.join(os.path.dirname(__file__), "../frontend/dist")

if os.path.exists(STATIC_DIR):
    app.mount("/assets", StaticFiles(directory=f"{STATIC_DIR}/assets"), name="assets")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        index = os.path.join(STATIC_DIR, "index.html")
        return FileResponse(index)
```

- [ ] **Step 3: Verify production mode — single server, no Vite**

```bash
cd dashboard/backend
uvicorn main:app --host 0.0.0.0 --port 8000
```

Open `http://localhost:8000` — should see the login page, full app working, all API calls going to `/api/*`.

- [ ] **Step 4: Create README.md**

Create `dashboard/README.md`:

```markdown
# Feedback Intelligence Dashboard

Web dashboard for the Feedback Intelligence System. Reads from BigQuery `feedback_ds` dataset.

## Setup

### Backend
```bash
cd backend
pip install -r requirements.txt
```

Edit `users.yaml` to set your team's usernames and bcrypt-hashed passwords.
Generate a hash: `python3 -c "from passlib.context import CryptContext; print(CryptContext(schemes=['bcrypt']).hash('yourpassword'))"`

Set `JWT_SECRET` as an environment variable before running in production.

### Frontend (dev only)
```bash
cd frontend
npm install
npm run dev    # proxy to localhost:8000
```

### Build + run (production)
```bash
cd frontend && npm run build
cd ../backend && uvicorn main:app --host 0.0.0.0 --port 8000
```

### Environment variables
| Variable | Default | Description |
|---|---|---|
| `JWT_SECRET` | `change-me-in-production` | Secret for signing JWT tokens |
| `GOOGLE_APPLICATION_CREDENTIALS` | — | Path to service account JSON (alternative to hardcoded path) |

## Pages
- **/** — Overview KPIs, ratings bar chart, sentiment split
- **/sessions** — Per-session table + rating trend line chart
- **/instructors** — Trainer leaderboard, horizontal bar chart
- **/cohorts** — Cohort comparison table
- **/comments** — Searchable sentiment-filtered feedback comments
```

- [ ] **Step 5: Final commit**

```bash
git add dashboard/
git commit -m "feat: production build — FastAPI serves compiled React, README added"
```

---

## Self-Review

**Spec coverage check:**
- ✅ Linear dark theme + light mode toggle (ThemeToggle, CSS vars in index.css)
- ✅ Team auth — username/password in users.yaml, JWT, login page
- ✅ FastAPI backend querying BigQuery
- ✅ React Vite frontend served by FastAPI in production
- ✅ Overview page with KPI cards + charts
- ✅ Sessions page with trend chart + table
- ✅ Instructors page with leaderboard chart + table
- ✅ Cohorts page with comparison table
- ✅ Comments page with sentiment filter
- ✅ Global filters (date range, cohort, instructor) — FilterContext + FilterBar
- ✅ Filter options loaded from BigQuery (cohorts + instructors dropdown)

**Placeholder scan:** None found.

**Type consistency:** `filtersToParams` used consistently across all pages. `_where` helper duplicated per router as noted. API paths all use `/api/<router>` prefix matching `main.py` router includes.
