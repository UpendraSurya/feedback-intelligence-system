import threading
from google.cloud import bigquery as bigquery_client
from google.oauth2.service_account import Credentials
import pandas as pd
import logging
from config import BQ_PROJECT, SERVICE_ACCOUNT_PATH

logger = logging.getLogger(__name__)
_client = None
_lock = threading.Lock()

def get_client() -> bigquery_client.Client:
    global _client
    if _client is None:
        with _lock:
            if _client is None:
                creds = Credentials.from_service_account_file(
                    SERVICE_ACCOUNT_PATH,
                    scopes=["https://www.googleapis.com/auth/bigquery.readonly"]
                )
                _client = bigquery_client.Client(project=BQ_PROJECT, credentials=creds)
    return _client

def run_query(sql: str) -> pd.DataFrame:
    client = get_client()
    try:
        job = client.query(sql)
        return job.to_dataframe()
    except Exception as exc:
        logger.error("BigQuery query failed: %s", exc)
        raise
