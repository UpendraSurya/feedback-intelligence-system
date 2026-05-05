import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import pytest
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
    assert data["total_responses"] == 100

def test_overview_filters_shape(client, auth_token):
    cohorts_df = pd.DataFrame([{"Cohort_ID": "C1", "Cohort_Name": "Batch 1"}])
    instructors_df = pd.DataFrame([{"Instructor_ID": "I1", "Instructor_Name": "Alice"}])
    call_count = [0]
    def mock_run_query(sql):
        call_count[0] += 1
        if "cohort_dim" in sql:
            return cohorts_df
        return instructors_df
    with patch("routers.overview.run_query", side_effect=mock_run_query):
        resp = client.get("/api/overview/filters", headers={"Authorization": f"Bearer {auth_token}"})
    assert resp.status_code == 200
    data = resp.json()
    assert "cohorts" in data
    assert "instructors" in data
    assert data["cohorts"][0]["Cohort_Name"] == "Batch 1"
