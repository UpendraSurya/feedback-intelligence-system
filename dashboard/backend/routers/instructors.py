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
      i.Instructor_ID, i.Instructor_Name, i.Expertise,
      i.Instructor_Type, i.Experience_Years,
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
