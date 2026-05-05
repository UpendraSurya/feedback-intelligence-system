from fastapi import APIRouter, Query
from bq_client import run_query
from config import BQ_DATASET, BQ_PROJECT
from typing import Optional

router = APIRouter()


def _where(
    date_from: Optional[str],
    date_to: Optional[str],
    cohort_id: Optional[str],
    instructor_id: Optional[str],
) -> str:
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


@router.get("/filters")
def get_filter_options():
    cohorts_sql = (
        f"SELECT Cohort_ID, Cohort_Name FROM `{BQ_PROJECT}.{BQ_DATASET}.cohort_dim`"
        " ORDER BY Cohort_Name"
    )
    instructors_sql = (
        f"SELECT Instructor_ID, Instructor_Name FROM `{BQ_PROJECT}.{BQ_DATASET}.instructor_dim`"
        " ORDER BY Instructor_Name"
    )
    cohorts = run_query(cohorts_sql).to_dict(orient="records")
    instructors = run_query(instructors_sql).to_dict(orient="records")
    return {"cohorts": cohorts, "instructors": instructors}
