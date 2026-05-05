from fastapi import APIRouter, Query
from bq_client import run_query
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
      c.Cohort_ID, c.Cohort_Name, c.Program, c.Mode, c.Start_Date,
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
