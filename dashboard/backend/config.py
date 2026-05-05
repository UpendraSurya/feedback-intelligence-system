import os

BQ_PROJECT = os.environ.get("BQ_PROJECT", "awesome-aurora-488510-k4")
BQ_DATASET = "feedback_ds"
SERVICE_ACCOUNT_PATH = os.path.join(os.path.dirname(__file__), "../../feedback-analysis/service_account.json")
JWT_SECRET = os.environ.get("JWT_SECRET", "change-me-in-production")
JWT_ALGORITHM = "HS256"
JWT_EXPIRE_MINUTES = 480
USERS_FILE = os.path.join(os.path.dirname(__file__), "users.yaml")
