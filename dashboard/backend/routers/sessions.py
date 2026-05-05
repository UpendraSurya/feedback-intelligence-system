from fastapi import APIRouter, Query
from bq_client import run_query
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
      s.Session_ID, s.Topic, s.Session_Type, s.Session_Date,
      s.Week_Number, s.Month,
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
