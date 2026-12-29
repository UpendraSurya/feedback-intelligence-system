# Automated Feedback Analytics & Sentiment Intelligence System

A full-stack data engineering project that collects student feedback from Google Sheets, runs automated sentiment analysis, stores enriched data in BigQuery, and serves it through a secured REST API and a React dashboard.

---

## Architecture

```
Google Sheets (raw feedback)
        │
        ▼
┌─────────────────────────┐
│   feedback-analysis/    │  Flask app — deployed on Cloud Run
│                         │
│  1. Fetch sheet data    │  gspread + Google Sheets API
│  2. Sentiment analysis  │  TextBlob (polarity scoring)
│  3. Load to BigQuery    │  Incremental append + dedup
└─────────────────────────┘
        │
        ▼
┌─────────────────────────┐
│   Google BigQuery       │  feedback_ds dataset
│                         │
│  cohort_dim             │  ← TRUNCATE daily
│  student_dim            │  ← TRUNCATE daily
│  instructor_dim         │  ← TRUNCATE daily
│  session_dim            │  ← TRUNCATE daily
│  feedback_fact          │  ← APPEND incremental
└─────────────────────────┘
        │
        ▼
┌─────────────────────────┐
│   dashboard/backend/    │  FastAPI — JWT-secured REST API
│                         │
│  /api/auth/login        │  bcrypt password auth → JWT token
│  /api/overview          │  KPIs and sentiment breakdown
│  /api/sessions          │  Session ratings over time
│  /api/instructors       │  Per-instructor performance
│  /api/cohorts           │  Cohort comparison
│  /api/comments          │  Raw comments with sentiment filter
└─────────────────────────┘
        │
        ▼
┌─────────────────────────┐
│   dashboard/frontend/   │  React + TypeScript + Tailwind
│                         │
│  Login page             │  JWT auth flow
│  Overview               │  KPI cards + sentiment chart
│  Sessions               │  Weekly ratings chart (Recharts)
│  Instructors            │  Instructor leaderboard
│  Cohorts                │  Cohort comparison view
│  Comments               │  Sentiment-filtered comment browser
└─────────────────────────┘
```

---

## Features

- **Automated ingestion** — pulls all dimension tables and feedback from Google Sheets daily
- **Sentiment analysis** — TextBlob classifies every comment as Positive / Neutral / Negative with a polarity score
- **Incremental load** — feedback fact table deduplicates by `Feedback_ID`, only new rows are inserted
- **JWT authentication** — all dashboard API routes are protected; users stored in `users.yaml` with bcrypt-hashed passwords
- **Single-server deployment** — FastAPI serves both the REST API and the built React SPA from one port
- **Containerised pipeline** — `feedback-analysis` ships as a Docker image for Cloud Run

---

## Project Structure

```
.
├── feedback-analysis/              # Data pipeline (Cloud Run service)
│   ├── main.py                     # Flask entrypoint — triggers full pipeline on GET /
│   ├── requirements.txt
│   ├── Dockerfile
│   └── utils/
│       ├── sheets.py               # Google Sheets ingestion via gspread
│       ├── sentiments.py           # TextBlob sentiment classifier
│       └── bigquery.py             # Schemas, load logic, deduplication
│
└── dashboard/
    ├── backend/                    # FastAPI REST API
    │   ├── main.py                 # App entry — routes + static file serving
    │   ├── auth.py                 # JWT creation and verification, bcrypt auth
    │   ├── bq_client.py            # Thread-safe BigQuery singleton client
    │   ├── config.py               # All config via environment variables
    │   ├── users.example.yaml      # Copy to users.yaml and add your own logins
    │   ├── requirements.txt
    │   ├── routers/
    │   │   ├── overview.py         # KPI aggregations endpoint
    │   │   ├── sessions.py         # Session ratings over time
    │   │   ├── instructors.py      # Per-instructor performance
    │   │   ├── cohorts.py          # Cohort comparison
    │   │   └── comments.py         # Comment browser with sentiment filter
    │   └── tests/
    │       ├── test_auth.py
    │       ├── test_bigquery.py
    │       └── test_routers.py
    │
    └── frontend/                   # React + TypeScript dashboard
        ├── src/
        │   ├── App.tsx
        │   ├── main.tsx
        │   ├── api/
        │   │   └── client.ts       # Axios instance with JWT interceptor
        │   ├── context/
        │   │   ├── AuthContext.tsx  # Login state and token management
        │   │   └── FilterContext.tsx# Global cohort/date filter state
        │   ├── components/
        │   │   ├── Layout.tsx      # Sidebar navigation shell
        │   │   ├── StatCard.tsx    # KPI metric card
        │   │   ├── SentimentBar.tsx# Positive/Neutral/Negative bar
        │   │   ├── FilterBar.tsx   # Global filter controls
        │   │   └── ThemeToggle.tsx # Dark/light mode switch
        │   └── pages/
        │       ├── Login.tsx
        │       ├── Overview.tsx
        │       ├── Sessions.tsx
        │       ├── Instructors.tsx
        │       ├── Cohorts.tsx
        │       └── Comments.tsx
        ├── package.json
        ├── vite.config.ts
        ├── tailwind.config.js
        └── tsconfig.json
```

---

## Setup

### Prerequisites

- Python 3.10+
- Node.js 18+
- Google Cloud project with BigQuery and Google Sheets API enabled
- A service account with:
  - `BigQuery Data Editor` role
  - `BigQuery Job User` role
  - Google Sheets API access (shared with the service account email)

### 1. Clone the repo

```bash
git clone https://github.com/YOUR_USERNAME/feedback-intelligence-system.git
cd feedback-intelligence-system
```

### 2. Add your service account key

Download your service account JSON from GCP Console and save it as:

```
feedback-analysis/service_account.json
```

> This file is in `.gitignore` and must never be committed.

### 3. Configure environment variables

```bash
export BQ_PROJECT=your-gcp-project-id
export JWT_SECRET=your-strong-secret-key
```

Or create a `.env` file (also in `.gitignore`).

### 4. Install backend dependencies

```bash
cd dashboard/backend
pip install -r requirements.txt
```

### 5. Install and build the frontend

```bash
cd dashboard/frontend
npm install
npm run build
```

This outputs to `dashboard/frontend/dist/` which FastAPI serves automatically.

### 6. Run the dashboard

```bash
cd dashboard/backend
uvicorn main:app --host 0.0.0.0 --port 5173
```

Open `http://localhost:5173` — the full dashboard loads. Log in with a user you added to `dashboard/backend/users.yaml` (copy `users.example.yaml` to create it).

### 7. Run the data pipeline

```bash
cd feedback-analysis
pip install -r requirements.txt
python main.py
```

---

## API Endpoints

All endpoints except `/api/auth/login` require a `Bearer` token in the `Authorization` header.

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/login` | Login — returns JWT token |
| `GET` | `/api/overview` | KPIs: total feedback, avg ratings, sentiment split |
| `GET` | `/api/sessions` | Session ratings aggregated by week |
| `GET` | `/api/instructors` | Per-instructor avg ratings and feedback count |
| `GET` | `/api/cohorts` | Cohort-level comparison |
| `GET` | `/api/comments` | Paginated comments with sentiment filter |

---

## BigQuery Schema

| Table | Type | Load Mode |
|---|---|---|
| `cohort_dim` | Dimension | TRUNCATE (full replace daily) |
| `student_dim` | Dimension | TRUNCATE (full replace daily) |
| `instructor_dim` | Dimension | TRUNCATE (full replace daily) |
| `session_dim` | Dimension | TRUNCATE (full replace daily) |
| `feedback_fact` | Fact | APPEND (incremental, dedup by `Feedback_ID`) |

---

## Sentiment Analysis

Uses [TextBlob](https://textblob.readthedocs.io/) polarity scoring on the `Comment` field:

| Polarity | Label |
|---|---|
| > 0.1 | Positive |
| -0.1 to 0.1 | Neutral |
| < -0.1 | Negative |

---

## Docker (Cloud Run deployment)

```bash
cd feedback-analysis
docker build -t feedback-analysis .
docker run -p 8080:8080 \
  -v $(pwd)/service_account.json:/app/service_account.json \
  feedback-analysis
```

---

## Running Tests

```bash
cd dashboard/backend
pytest tests/
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| Ingestion | Python, gspread, Google Sheets API |
| Sentiment | TextBlob |
| Data Warehouse | Google BigQuery |
| Pipeline Service | Flask, Docker, Google Cloud Run |
| Backend API | FastAPI, Uvicorn |
| Authentication | JWT (PyJWT), bcrypt (passlib) |
| Frontend | React 19, TypeScript, Tailwind CSS, Recharts |
| Build Tool | Vite |

---

## License

MIT
