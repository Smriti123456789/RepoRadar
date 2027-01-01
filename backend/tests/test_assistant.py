import json
from unittest import TestCase
from unittest.mock import patch

from fastapi.testclient import TestClient

from app.core.config import settings
from app.main import app


class AssistantTest(TestCase):
    def setUp(self):
        self.client = TestClient(app)
        self.enterContext(patch.object(settings, "gemini_api_key", "test-only"))
        self.urlopen = self.enterContext(patch("urllib.request.urlopen"))

    def test_bad_context_stops_before_gemini(self):
        response = self.client.post("/api/v1/repos/ask", json={
            "question": "Explain this project",
            "repo_context": {"full_name": "demo/sample", "flat_files": [None]},
        })
        self.assertEqual(response.status_code, 422)
        self.urlopen.assert_not_called()

    def test_ezra_follow_up_after_long_answer(self):
        self.urlopen.return_value.__enter__.return_value.read.return_value = json.dumps({
            "candidates": [{"content": {"parts": [{"text": "Ready"}]}}]
        }).encode()
        response = self.client.post("/api/v1/ezra/chat", json={
            "message": "Continue", "history": [{"role": "model", "text": "x"*2100}]
        })
        self.assertEqual(response.json()["reply"], "Ready")
        request = self.urlopen.call_args.args[0]
        self.assertNotIn("test-only", request.full_url)
        self.assertEqual(request.get_header("X-goog-api-key"), "test-only")

    def test_timeout_reports_retry(self):
        self.urlopen.side_effect = TimeoutError
        for path, data in [
            ("ezra/chat", {"message": "Hello"}),
            ("repos/ask", {"question": "Explain", "repo_context": {"full_name": "demo/sample"}}),
        ]:
            self.assertEqual(self.client.post("/api/v1/"+path, json=data).status_code, 504)
