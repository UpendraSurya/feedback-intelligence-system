import pytest
from unittest.mock import patch, MagicMock
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

def test_get_client_returns_singleton():
    import bq_client as bq_module
    bq_module._client = None  # reset for clean test
    with patch("bq_client.Credentials") as mock_creds, \
         patch("bq_client.bigquery_client") as mock_bq:
        mock_creds.from_service_account_file.return_value = MagicMock()
        mock_bq.Client.return_value = MagicMock()
        from bq_client import get_client
        bq_module._client = None
        c1 = get_client()
        c2 = get_client()
        assert c1 is c2

def test_run_query_returns_dataframe():
    import pandas as pd
    with patch("bq_client.get_client") as mock_get_client:
        mock_job = MagicMock()
        mock_job.to_dataframe.return_value = pd.DataFrame({"count": [5]})
        mock_get_client.return_value.query.return_value = mock_job
        from bq_client import run_query
        df = run_query("SELECT 5 as count")
        assert df["count"][0] == 5
