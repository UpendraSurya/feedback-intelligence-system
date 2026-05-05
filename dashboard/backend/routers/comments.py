from fastapi import APIRouter, Query
from bq_client import run_query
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
      f.Feedback_ID, f.Timestamp, f.Comment,
      f.predicted_sentiment, f.sentiment_score,
      f.Session_Rating, f.Trainer_Rating,
      i.Instructor_Name, s.Topic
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
