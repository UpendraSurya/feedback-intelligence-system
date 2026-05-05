from fastapi import APIRouter
router = APIRouter()

@router.get("/kpis")
def get_kpis():
    return {}

@router.get("/filters")
def get_filter_options():
    return {"cohorts": [], "instructors": []}
